#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#import "ApplePayload.h"
#include <string.h>
#define API __attribute__((visibility("default")))

// Only transport callbacks are processed on the WebKit thread. Gameplay
// never waits for permission, DNS, JS evaluation or rendering on that thread.
@interface ABRoomClient : NSObject<WKScriptMessageHandler,WKNavigationDelegate,WKUIDelegate>
@property(nonatomic,strong) WKWebView *context;
@property(nonatomic,strong) NSMutableArray<NSString *> *pending;
@property(nonatomic,strong) NSMutableArray<NSData *> *output;
@property(nonatomic) NSUInteger bytes;
@property(nonatomic) BOOL ready,closed;
@property(nonatomic) NSTimeInterval allowVoiceUntil;
@end
static ABRoomClient *current;
static NSData *returnMessage;
static void performMain(dispatch_block_t block){
    if(NSThread.isMainThread)block();
    else dispatch_async(dispatch_get_main_queue(),block);
}
@implementation ABRoomClient
- (instancetype)init{
    if((self=[super init])){
        _pending=[NSMutableArray array];_output=[NSMutableArray array];
    }
    return self;
}
- (void)queue:(NSString *)text{
    if(![text isKindOfClass:NSString.class]||!text.length||self.closed)return;
    NSData *data=[text dataUsingEncoding:NSUTF8StringEncoding];
    @synchronized(self){
        if(data.length>8*1024*1024||self.output.count>=128||self.bytes+data.length>12*1024*1024){
            [self.output removeAllObjects];self.bytes=0;
            data=[@"E同步积压，请重新进入房间。" dataUsingEncoding:NSUTF8StringEncoding];
        }
        [self.output addObject:data];self.bytes+=data.length;
    }
}
- (void)start:(int)testPort{
    if(self.closed)return;
    NSString *program=[NSString stringWithUTF8String:(const char *)trustedClient];
    NSString *policy=@"default-src 'none'; worker-src blob:; media-src blob:; connect-src https: wss:;";
#ifdef CAMPUS_TESTS
    if(testPort>=1024&&testPort<=65535){
        // Test builds register a private signaling fixture on loopback and
        // disable public signaling, room discovery outside this host and STUN.
        policy=[NSString stringWithFormat:@"default-src 'none'; worker-src blob:; media-src blob:; connect-src ws://127.0.0.1:%d;",testPort];
        NSString *mock=[NSString stringWithFormat:@"(()=>{let Peer;Object.defineProperty(window,'Peer',{configurable:true,get(){return Peer},set(T){Peer=class extends T{constructor(id,o){super(id,{...o,host:'127.0.0.1',port:%d,secure:false,path:'/',config:{iceServers:[{urls:'turn:127.0.0.1:%d',username:'class',credential:'loop-test'}]}})}}}})})();\n",testPort,testPort];
        NSString *probe=@"(()=>{const t=s=>webkit.messageHandlers.campus.postMessage('T'+s);t('RTC '+!!window.RTCPeerConnection+' secure='+isSecureContext+' visible='+document.visibilityState+' origin='+origin);let Native=window.RTCPeerConnection;if(!Native)return;window.RTCPeerConnection=class extends Native{constructor(o){super(o);for(const name of ['icegatheringstatechange','iceconnectionstatechange','connectionstatechange','icecandidateerror','icecandidate'])this.addEventListener(name,e=>t(name+' '+this.iceGatheringState+' '+this.iceConnectionState+' '+(e.candidate?.type||e.errorCode||'')));}}})();";
        program=[[mock stringByAppendingString:probe] stringByAppendingString:program];
    }
#endif
    WKWebViewConfiguration *configuration=[WKWebViewConfiguration new];
    configuration.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeNone;
    configuration.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
    if(@available(macOS 14.0,*))configuration.preferences.inactiveSchedulingPolicy=WKInactiveSchedulingPolicyNone;
    [configuration.userContentController addScriptMessageHandler:self name:@"campus"];
    WKUserScript *programScript=[[WKUserScript alloc] initWithSource:program injectionTime:WKUserScriptInjectionTimeAtDocumentEnd forMainFrameOnly:YES];
    [configuration.userContentController addUserScript:programScript];
    self.context=[[WKWebView alloc] initWithFrame:NSMakeRect(0,0,1,1) configuration:configuration];
    self.context.navigationDelegate=self;
    self.context.UIDelegate=self;
    NSString *html=[NSString stringWithFormat:@"<!doctype html><meta charset=utf-8><meta http-equiv=\"Content-Security-Policy\" content=\"%@\"><title>Campus</title><body></body>",policy];
    [self.context loadHTMLString:html baseURL:[NSURL URLWithString:@"http://127.0.0.1/"]];
}
- (void)send:(NSString *)text{
    if(self.closed||!text.length)return;
    if(!self.ready){
        if(self.pending.count<16)[self.pending addObject:text];
        return;
    }
    if([text isEqualToString:@"M"])self.allowVoiceUntil=NSProcessInfo.processInfo.systemUptime+12;
    [self.context callAsyncJavaScript:@"globalThis.campusFromUnity(packet);"
        arguments:@{@"packet":text} inFrame:nil inContentWorld:WKContentWorld.pageWorld
        completionHandler:^(id value,NSError *error){if(error)[self queue:@"E房间数据传送失败。"];}];
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message{
    if(message.webView!=self.context||!message.frameInfo.isMainFrame||![message.body isKindOfClass:NSString.class]||self.closed)return;
    if([message.body isEqualToString:@"R"]){
        self.ready=YES;
        for(NSString *text in self.pending)[self send:text];
        [self.pending removeAllObjects];
    }else [self queue:message.body];
}
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))handler{
    NSString *address=action.request.URL.absoluteString;
    BOOL local=[address isEqualToString:@"about:blank"]||[address isEqualToString:@"http://127.0.0.1/"];
    handler(!self.ready&&local?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
- (void)webView:(WKWebView *)webView requestMediaCapturePermissionForOrigin:(WKSecurityOrigin *)origin initiatedByFrame:(WKFrameInfo *)frame type:(WKMediaCaptureType)type decisionHandler:(void (^)(WKPermissionDecision))handler API_AVAILABLE(macos(12.0)){
    BOOL allow=frame.isMainFrame&&type==WKMediaCaptureTypeMicrophone&&NSProcessInfo.processInfo.systemUptime<self.allowVoiceUntil;
    self.allowVoiceUntil=0;
    handler(allow?WKPermissionDecisionPrompt:WKPermissionDecisionDeny);
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView{[self queue:@"E联机进程已关闭，请重新连接。"];}
- (void)close{
    if(self.ready)[self send:@"X"];
    self.closed=YES;
    [self.context.configuration.userContentController removeScriptMessageHandlerForName:@"campus"];
    [self.context.configuration.userContentController removeAllUserScripts];
    self.context.navigationDelegate=nil;self.context.UIDelegate=nil;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,350*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
        [self.context stopLoading];self.context=nil;
    });
}
@end

API void campus_relay_close(void){
    @autoreleasepool {
        ABRoomClient *old=current;current=nil;returnMessage=nil;
        if(old)performMain(^{[old close];});
    }
}
// Prevent a test runner from silently connecting to live signaling.
#ifdef CAMPUS_TESTS
API const char afterbell_private_test_build[]="Afterbell.PrivateFixture.1";
#else
API const char afterbell_game_build[]="Afterbell.Player.1";
#endif
API int campus_relay_fixture(void){
#ifdef CAMPUS_TESTS
    return 1;
#else
    return 0;
#endif
}
API void campus_relay_open(int testPort){
    if((campus_relay_fixture() && (testPort<1024||testPort>65535))||
       (!campus_relay_fixture() && testPort!=0))return;
    @autoreleasepool {
        campus_relay_close();
        ABRoomClient *client=[ABRoomClient new];current=client;
        performMain(^{[client start:testPort];});
    }
}
API void campus_relay_send(const char *utf8){
    @autoreleasepool {
        ABRoomClient *client=current;
        if(!client||!utf8)return;
        NSString *text=[NSString stringWithUTF8String:utf8];
        if(text)performMain(^{[client send:text];});
    }
}
API const void *campus_relay_fetch(int *size){
    @autoreleasepool {
        ABRoomClient *client=current;
        if(!size)return NULL;
        *size=0;
        @synchronized(client){
            returnMessage=client.output.firstObject;
            if(!returnMessage)return NULL;
            [client.output removeObjectAtIndex:0];
            client.bytes-=returnMessage.length;
            *size=(int)returnMessage.length;
            return returnMessage.bytes;
        }
    }
}
