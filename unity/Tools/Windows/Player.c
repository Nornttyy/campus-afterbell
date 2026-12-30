// Unity Web player for Windows. Only maps the shipped game folder. No listener,
// remote shell, native message bridge, download step or file:// permission.
#define WIN32_LEAN_AND_MEAN
#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define _WIN32_WINNT 0x0a00
#define COBJMACROS
#include <windows.h>
#include <ole2.h>
#include <shlobj.h>
#include <strsafe.h>
#include "WebView2.h"

static HWND window;
static ICoreWebView2Controller *controller;
static ICoreWebView2 *browser;
static WCHAR root[32768],storage[32768],binary[32768];
static WINDOWPLACEMENT position={sizeof(WINDOWPLACEMENT)};
static LONG normalStyle;
static BOOL full;
static const WCHAR origin[]=L"https://campus-afterbell.example/";
static const GUID web3={0xA0D6DF20,0x3B92,0x416D,{0xAA,0x0C,0x43,0x7A,0x9C,0x72,0x78,0x57}};

static void report(HRESULT code,PCWSTR what){
    WCHAR message[512];
    StringCchPrintfW(message,512,L"%ls\n\n请确认游戏目录完整，并已安装 Microsoft Edge WebView2 运行时。\n错误代码 0x%08X",what,(unsigned int)code);
    MessageBoxW(window,message,L"Campus Afterbell",MB_OK|MB_ICONERROR);
    PostQuitMessage(1);
}

static void resize(void){
    if(controller){
        RECT r;
        if(GetClientRect(window,&r))ICoreWebView2Controller_put_Bounds(controller,r);
    }
}

static void fullscreen(BOOL enable){
    if(enable==full)return;
    full=enable;
    if(enable){
        normalStyle=GetWindowLongW(window,GWL_STYLE);
        GetWindowPlacement(window,&position);
        MONITORINFO mi={sizeof(mi)};
        GetMonitorInfoW(MonitorFromWindow(window,MONITOR_DEFAULTTONEAREST),&mi);
        RECT r=mi.rcMonitor;
        SetWindowLongW(window,GWL_STYLE,normalStyle&~WS_OVERLAPPEDWINDOW);
        SetWindowPos(window,HWND_TOP,r.left,r.top,r.right-r.left,r.bottom-r.top,SWP_NOOWNERZORDER|SWP_FRAMECHANGED);
    }else{
        SetWindowLongW(window,GWL_STYLE,normalStyle);
        SetWindowPlacement(window,&position);
        SetWindowPos(window,NULL,0,0,0,0,SWP_NOMOVE|SWP_NOSIZE|SWP_NOZORDER|SWP_FRAMECHANGED);
    }
}

static LRESULT CALLBACK handler(HWND h,UINT m,WPARAM w,LPARAM l){
    switch(m){
      case WM_SIZE:resize();return 0;
      case WM_DPICHANGED:{
          RECT *r=(RECT*)l;
          SetWindowPos(h,NULL,r->left,r->top,r->right-r->left,r->bottom-r->top,SWP_NOZORDER|SWP_NOACTIVATE);
          return 0;
      }
      case WM_MOVE:if(controller)ICoreWebView2Controller_NotifyParentWindowPositionChanged(controller);break;
      case WM_SETFOCUS:if(controller)ICoreWebView2Controller_MoveFocus(controller,COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);break;
      case WM_GETMINMAXINFO:{
          MINMAXINFO *min=(MINMAXINFO*)l;min->ptMinTrackSize.x=640;min->ptMinTrackSize.y=396;return 0;
      }
      case WM_DESTROY:PostQuitMessage(0);return 0;
    }
    return DefWindowProcW(h,m,w,l);
}

// All callbacks have static storage for the life of this process.
#define CALLBACK_OBJECT(name,interface,...) \
static const GUID name##_guid={__VA_ARGS__}; \
static ULONG STDMETHODCALLTYPE name##_ref(interface *self){(void)self;return 2;} \
static ULONG STDMETHODCALLTYPE name##_release(interface *self){(void)self;return 1;} \
static HRESULT STDMETHODCALLTYPE name##_query(interface *self,REFIID iid,void **out){ \
    if(!out)return E_POINTER;*out=NULL; \
    if(IsEqualGUID(iid,&IID_IUnknown)||IsEqualGUID(iid,&name##_guid)){*out=self;name##_ref(self);return S_OK;} \
    return E_NOINTERFACE; \
} \
static interface##Vtbl name##_methods={name##_query,name##_ref,name##_release,name##_invoke}; \
static interface name={&name##_methods}

static HRESULT STDMETHODCALLTYPE navigation_invoke(ICoreWebView2NavigationStartingEventHandler *self,ICoreWebView2 *web,ICoreWebView2NavigationStartingEventArgs *args){
    LPWSTR url=NULL;
    HRESULT hr=ICoreWebView2NavigationStartingEventArgs_get_Uri(args,&url);
    if(FAILED(hr)||!url||wcsncmp(url,origin,ARRAYSIZE(origin)-1))
        ICoreWebView2NavigationStartingEventArgs_put_Cancel(args,TRUE);
    CoTaskMemFree(url);return S_OK;
}
CALLBACK_OBJECT(navigation,ICoreWebView2NavigationStartingEventHandler,0x9adbe429,0xf36d,0x432b,{0x9d,0xdc,0xf8,0x88,0x1f,0xbd,0x76,0xe3});

static HRESULT STDMETHODCALLTYPE screen_invoke(ICoreWebView2ContainsFullScreenElementChangedEventHandler *self,ICoreWebView2 *web,IUnknown *args){
    BOOL active=FALSE;
    if(SUCCEEDED(ICoreWebView2_get_ContainsFullScreenElement(web,&active)))fullscreen(active);
    return S_OK;
}
CALLBACK_OBJECT(screen,ICoreWebView2ContainsFullScreenElementChangedEventHandler,0xe45d98b1,0xafef,0x45be,{0x8b,0xaf,0x6c,0x77,0x28,0x86,0x7f,0x73});

static HRESULT STDMETHODCALLTYPE control_invoke(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *self,HRESULT hr,ICoreWebView2Controller *ctrl){
    if(FAILED(hr)||!ctrl){report(hr,L"无法创建游戏窗口。");return S_OK;}
    controller=ctrl;ICoreWebView2Controller_AddRef(ctrl);
    hr=ICoreWebView2Controller_get_CoreWebView2(ctrl,&browser);
    if(FAILED(hr)||!browser){report(hr,L"无法创建浏览器视图。");return S_OK;}
    ICoreWebView2_3 *web=NULL;
    hr=ICoreWebView2_QueryInterface(browser,&web3,(void**)&web);
    if(FAILED(hr)||!web){report(hr,L"需要较新的 WebView2 运行时。");return S_OK;}
    hr=ICoreWebView2_3_SetVirtualHostNameToFolderMapping(web,L"campus-afterbell.example",root,COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_DENY);
    ICoreWebView2_3_Release(web);
    if(FAILED(hr)){report(hr,L"无法打开游戏文件夹。");return S_OK;}
    ICoreWebView2Settings *options=NULL;
    if(SUCCEEDED(ICoreWebView2_get_Settings(browser,&options))&&options){
        ICoreWebView2Settings_put_AreDefaultContextMenusEnabled(options,FALSE);
        ICoreWebView2Settings_put_IsZoomControlEnabled(options,FALSE);
        ICoreWebView2Settings_put_AreHostObjectsAllowed(options,FALSE);
        ICoreWebView2Settings_Release(options);
    }
    EventRegistrationToken navToken,screenToken;
    ICoreWebView2_add_NavigationStarting(browser,&navigation,&navToken);
    ICoreWebView2_add_ContainsFullScreenElementChanged(browser,&screen,&screenToken);
    resize();ICoreWebView2Controller_put_IsVisible(controller,TRUE);
    ICoreWebView2Controller_MoveFocus(controller,COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
    hr=ICoreWebView2_Navigate(browser,L"https://campus-afterbell.example/index.html");
    if(FAILED(hr))report(hr,L"无法进入游戏。");
    return S_OK;
}
CALLBACK_OBJECT(control,ICoreWebView2CreateCoreWebView2ControllerCompletedHandler,0x6c4819f3,0xc9b7,0x4260,{0x81,0x27,0xc9,0xf5,0xbd,0xe7,0xf6,0x8c});

static HRESULT STDMETHODCALLTYPE environment_invoke(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *self,HRESULT hr,ICoreWebView2Environment *env){
    if(FAILED(hr)||!env){report(hr,L"WebView2 运行时未就绪。");return S_OK;}
    hr=ICoreWebView2Environment_CreateCoreWebView2Controller(env,window,&control);
    if(FAILED(hr))report(hr,L"无法初始化游戏视图。");
    return S_OK;
}
CALLBACK_OBJECT(environment,ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler,0x4e8a3389,0xc9d8,0x4bd2,{0xb6,0xb5,0x12,0x4f,0xee,0x6c,0xc1,0x4d});

int WINAPI wWinMain(HINSTANCE h,HINSTANCE prev,LPWSTR cmd,int show){
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    SetDefaultDllDirectories(LOAD_LIBRARY_SEARCH_SYSTEM32|LOAD_LIBRARY_SEARCH_APPLICATION_DIR);
    HRESULT hr=CoInitializeEx(NULL,COINIT_APARTMENTTHREADED);
    if(FAILED(hr))return 1;
    DWORD len=GetModuleFileNameW(NULL,binary,ARRAYSIZE(binary));
    if(!len||len>=ARRAYSIZE(binary))return 1;
    WCHAR *end=wcsrchr(binary,L'\\');if(!end)return 1;*end=0;
    if(FAILED(StringCchPrintfW(root,ARRAYSIZE(root),L"%ls\\CampusWeb",binary))||
       FAILED(StringCchCatW(binary,ARRAYSIZE(binary),L"\\WebView2Loader.dll")))return 1;
    if(GetFileAttributesW(root)==INVALID_FILE_ATTRIBUTES){report(E_FAIL,L"游戏文件夹 CampusWeb 不存在。请完整解压。");return 1;}
    if(FAILED(SHGetFolderPathW(NULL,CSIDL_LOCAL_APPDATA|CSIDL_FLAG_CREATE,NULL,0,storage)))return 1;
    if(FAILED(StringCchCatW(storage,ARRAYSIZE(storage),L"\\CampusAfterbell")))return 1;
    CreateDirectoryW(storage,NULL);
    HMODULE loader=LoadLibraryExW(binary,NULL,LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR|LOAD_LIBRARY_SEARCH_SYSTEM32);
    if(!loader){report(HRESULT_FROM_WIN32(GetLastError()),L"缺少 WebView2Loader.dll。");return 1;}
    typedef HRESULT (STDAPICALLTYPE *Create)(PCWSTR,PCWSTR,ICoreWebView2EnvironmentOptions*,ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler*);
    Create create=(Create)GetProcAddress(loader,"CreateCoreWebView2EnvironmentWithOptions");
    if(!create){report(E_FAIL,L"无法初始化 WebView2。");return 1;}
    WNDCLASSW wc={0};wc.lpfnWndProc=handler;wc.hInstance=h;
    wc.lpszClassName=L"AfterbellUnity";wc.hCursor=LoadCursorW(NULL,IDC_ARROW);
    wc.hbrBackground=(HBRUSH)GetStockObject(BLACK_BRUSH);wc.hIcon=LoadIconW(h,MAKEINTRESOURCEW(1));
    if(!RegisterClassW(&wc))return 1;
    RECT work;SystemParametersInfoW(SPI_GETWORKAREA,0,&work,0);
    int width=min(work.right-work.left-40,1440);
    int height=min(work.bottom-work.top-52,width*9/16+38);
    window=CreateWindowW(wc.lpszClassName,L"我带过的最差一届 · Campus Afterbell",WS_OVERLAPPEDWINDOW,
      work.left+(work.right-work.left-width)/2,work.top+(work.bottom-work.top-height)/2,width,height,NULL,NULL,h,NULL);
    if(!window)return 1;
    ShowWindow(window,show);UpdateWindow(window);
    hr=create(NULL,storage,NULL,&environment);
    if(FAILED(hr))report(hr,L"无法打开本地 Unity 网页版。");
    MSG msg={0};
    while(GetMessageW(&msg,NULL,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
    if(browser)ICoreWebView2_Release(browser);
    if(controller){ICoreWebView2Controller_Close(controller);ICoreWebView2Controller_Release(controller);}
    FreeLibrary(loader);CoUninitialize();return (int)msg.wParam;
}
