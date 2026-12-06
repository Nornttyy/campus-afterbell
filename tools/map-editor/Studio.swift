import AppKit
import WebKit
import Network
import UniformTypeIdentifiers

// WKWebView uses localhost so module loading, WebGL textures and local file
// imports have a normal origin. Only the two bundled resource directories are served.
final class Resources {
    private let root: URL
    private let listener: NWListener
    private let queue = DispatchQueue(label: "campus.studio.resources", qos: .userInitiated)
    private static let types = ["js":"text/javascript", "html":"text/html; charset=utf-8", "css":"text/css", "json":"application/json", "wasm":"application/wasm", "png":"image/png", "webp":"image/webp", "jpg":"image/jpeg", "jpeg":"image/jpeg", "svg":"image/svg+xml", "woff2":"font/woff2", "glb":"model/gltf-binary"]
    init(_ root: URL) throws {
        self.root = root.resolvingSymlinksInPath()
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: .any)
        listener = try NWListener(using: parameters)
    }
    func start(_ ready: @escaping (Result<URL, Error>)->Void) {
        listener.stateUpdateHandler = { [weak self] state in
            switch state {
            case .ready:
                if let port = self?.listener.port, let url = URL(string:"http://127.0.0.1:"+String(port.rawValue)+"/studio/index.html") {
                    DispatchQueue.main.async { ready(.success(url)) }
                }
            case .failed(let error): DispatchQueue.main.async { ready(.failure(error)) }
            default: break
            }
        }
        listener.newConnectionHandler = { [weak self] c in
            guard let self = self else { return }
            c.start(queue:self.queue); self.read(c, Data())
        }
        listener.start(queue:queue)
    }
    private func read(_ c:NWConnection, _ previous:Data) {
        c.receive(minimumIncompleteLength:1, maximumLength:16384) { [weak self] bytes, _, ended, error in
            guard let self = self, error == nil, let bytes = bytes else { c.cancel();return }
            var request=previous;request.append(bytes)
            if request.count>32768 { c.cancel();return }
            guard request.range(of:Data([13,10,13,10])) != nil else { if ended { c.cancel() } else { self.read(c,request) };return }
            guard let line=String(data:request,encoding:.utf8)?.components(separatedBy:"\r\n").first else { c.cancel();return }
            let fields=line.split(separator:" ")
            guard fields.count==3,fields[0]=="GET" || fields[0]=="HEAD",
                  let path=String(fields[1]).components(separatedBy:"?").first?.removingPercentEncoding,
                  path.hasPrefix("/game/") || path.hasPrefix("/studio/") else { self.respond(c,404);return }
            let file=self.root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL.resolvingSymlinksInPath()
            guard file.path.hasPrefix(self.root.path+"/game/") || file.path.hasPrefix(self.root.path+"/studio/"),
                  let data=try? Data(contentsOf:file,options:.mappedIfSafe) else { self.respond(c,404);return }
            self.respond(c,200,data,Resources.types[file.pathExtension.lowercased()] ?? "application/octet-stream",fields[0]=="HEAD")
        }
    }
    private func respond(_ c:NWConnection,_ status:Int,_ data:Data=Data(),_ type:String="text/plain",_ head:Bool=false) {
        let label=status==200 ? "OK" : "Not Found"
        let policy="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'"
        let headers="HTTP/1.1 \(status) \(label)\r\nContent-Type: \(type)\r\nContent-Length: \(data.count)\r\nConnection: close\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: \(policy)\r\n\r\n"
        c.send(content:Data(headers.utf8),completion:.contentProcessed { error in
            if error != nil || head || data.isEmpty { c.cancel();return }
            c.send(content:data,isComplete:true,completion:.contentProcessed {_ in c.cancel()})
        })
    }
}
final class Studio: NSObject,NSApplicationDelegate,NSWindowDelegate,WKNavigationDelegate,WKUIDelegate,WKDownloadDelegate,WKScriptMessageHandlerWithReply {
    var window:NSWindow!,view:WKWebView!,server:Resources!,origin:URL?
    var dirty=false
    func applicationDidFinishLaunching(_ note:Notification) {
        let config=WKWebViewConfiguration();config.websiteDataStore = .nonPersistent()
        config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:"files")
        view=WKWebView(frame:.zero,configuration:config);view.uiDelegate=self;view.navigationDelegate=self
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:1220,height:785),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title="校园地图编辑器";window.minSize=NSSize(width:830,height:500);window.contentView=view;window.delegate=self;window.center()
        window.makeKeyAndOrderFront(nil);NSApp.activate(ignoringOtherApps:true)
        menus()
        do {
            server=try Resources(Bundle.main.resourceURL!)
            server.start { result in switch result {
            case .success(let url):self.origin=url;self.view.load(URLRequest(url:url))
            case .failure(let error):self.show(error.localizedDescription)
            }}
        }catch{show(error.localizedDescription)}
    }
    private func show(_ message:String){ let a=NSAlert();a.messageText=message;a.runModal() }
    func menus(){
        let bar=NSMenu();NSApp.mainMenu=bar
        func menu(_ name:String)->NSMenu{let item=NSMenuItem();bar.addItem(item);let m=NSMenu(title:name);item.submenu=m;return m}
        let app=menu("校园地图编辑器");app.addItem(withTitle:"退出地图编辑器",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let files=menu("工程");for (name,key,act) in [("打开工程…","o","open"),("保存工程…","s","save")]{let i=files.addItem(withTitle:name,action:#selector(fileAction(_:)),keyEquivalent:key);i.target=self;i.representedObject=act}
        let edit=menu("编辑");for (name,key,action) in [("剪切","x","cut:"),("复制","c","copy:"),("粘贴","v","paste:"),("全选","a","selectAll:")]{edit.addItem(withTitle:name,action:Selector(action),keyEquivalent:key)}
    }
    @objc func fileAction(_ sender:NSMenuItem){if let act=sender.representedObject as? String{view.evaluateJavaScript("window.campusFileAction?.('"+act+"')")}}
    func webView(_ webView:WKWebView,decidePolicyFor navigation:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        let url=navigation.request.url
        if navigation.shouldPerformDownload && url?.scheme=="blob" && navigation.sourceFrame.securityOrigin.host=="127.0.0.1" && navigation.sourceFrame.securityOrigin.port==origin?.port {
            decisionHandler(.download);return
        }
        decisionHandler(url?.host=="127.0.0.1" && url?.port==origin?.port ? .allow:.cancel)
    }
    func webView(_ webView:WKWebView,navigationAction:WKNavigationAction,didBecome download:WKDownload){download.delegate=self}
    func download(_ download:WKDownload,decideDestinationUsing response:URLResponse,suggestedFilename:String,completionHandler:@escaping(URL?)->Void){
        let p=NSSavePanel();p.nameFieldStringValue=suggestedFilename;p.allowedContentTypes=[UTType(filenameExtension:"glb") ?? .data]
        p.beginSheetModal(for:window){completionHandler($0 == .OK ? p.url:nil)}
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage,replyHandler reply:@escaping(Any?,String?)->Void){
        guard message.frameInfo.isMainFrame,message.frameInfo.securityOrigin.host=="127.0.0.1",message.frameInfo.securityOrigin.port==origin?.port,let v=message.body as? [String:Any],let action=v["action"] as? String else{reply(nil,"无效请求");return}
        switch action {
        case "dirty":dirty=v["value"] as? Bool ?? false;window.isDocumentEdited=dirty;reply(true,nil)
        case "open":
            let p=NSOpenPanel();p.allowedContentTypes=[UTType(filenameExtension:"campusmap") ?? .json,.json];p.canChooseDirectories=false
            p.beginSheetModal(for:window){response in guard response == .OK,let url=p.url else{reply(NSNull(),nil);return}
                do {reply(["name":url.lastPathComponent,"text":try String(contentsOf:url,encoding:.utf8)],nil)}catch{reply(nil,error.localizedDescription)}}
        case "save":
            guard let text=v["text"] as? String else {reply(nil,"空工程");return}
            let p=NSSavePanel();p.nameFieldStringValue=(v["name"] as? String ?? "校园地图.campusmap");p.allowedContentTypes=[UTType(filenameExtension:"campusmap") ?? .data]
            p.beginSheetModal(for:window){response in guard response == .OK,let url=p.url else{reply(NSNull(),nil);return}
                do {try text.write(to:url,atomically:true,encoding:.utf8);reply(url.lastPathComponent,nil)}catch{reply(nil,error.localizedDescription)}}
        default:reply(nil,"未知操作")
        }
    }
    func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping([URL]?)->Void){
        let p=NSOpenPanel();p.canChooseDirectories=false;p.allowsMultipleSelection=parameters.allowsMultipleSelection;p.beginSheetModal(for:window){completionHandler($0 == .OK ? p.urls:nil)}
    }
    func webView(_ webView:WKWebView,runJavaScriptConfirmPanelWithMessage text:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void){
        let a=NSAlert();a.messageText=text;a.addButton(withTitle:"继续");a.addButton(withTitle:"取消");a.beginSheetModal(for:window){completionHandler($0 == .alertFirstButtonReturn)}
    }
    func discard()->Bool{
        if !dirty{return true};let a=NSAlert();a.messageText="关闭工程并舍弃未保存的修改？";a.addButton(withTitle:"取消");a.addButton(withTitle:"舍弃修改");return a.runModal() == .alertSecondButtonReturn
    }
    func windowShouldClose(_ sender:NSWindow)->Bool{let yes=discard();if yes{dirty=false};return yes}
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply{discard() ? .terminateNow:.terminateCancel}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
}
let app=NSApplication.shared
let delegate=Studio();app.delegate=delegate;app.setActivationPolicy(.regular);app.run()
