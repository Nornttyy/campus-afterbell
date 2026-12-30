// JavaScriptCore executes the embedded, immutable game logic only. No DOM,
// network, file access or WebKit process is needed for a local round.
#include <JavaScriptCore/JavaScript.h>
#include <stdlib.h>
#include <string.h>
#define API __attribute__((visibility("default")))
typedef struct {
    JSGlobalContextRef context;
    JSObjectRef step;
    size_t capacity;
    char *reply;
} Campus;
static const char *copy(Campus *s,JSValueRef result,int failure){
    JSContextRef ctx=s->context;
    if(!result)return "!Missing simulation response";
    JSStringRef text=JSValueToStringCopy(ctx,result,NULL);
    if(!text)return "!Invalid simulation response";
    size_t cap=JSStringGetMaximumUTF8CStringSize(text)+1;
    if(cap>s->capacity){
        char *replacement=cap<=64*1024*1024?realloc(s->reply,cap):NULL;
        if(!replacement){JSStringRelease(text);return "!Simulation response exceeds memory budget";}
        s->reply=replacement;s->capacity=cap;
    }
    if(failure)s->reply[0]='!';
    size_t n=JSStringGetUTF8CString(text,s->reply+failure,s->capacity-failure);
    JSStringRelease(text);
    return n?s->reply:"!Failed to encode simulation message";
}
API Campus *campus_new(void){
    Campus *s=calloc(1,sizeof(*s));
    if(!s)return NULL;
    s->context=JSGlobalContextCreate(NULL);
    if(!s->context){free(s);return NULL;}
    return s;
}
API const char *campus_init(Campus *s,const char *source){
    if(!s||!source||s->step)return "!Invalid simulation initialization";
    JSGlobalContextRef ctx=s->context;
    // Early macOS 12 releases shipped pre-ES2022 WebKit.
    JSValueRef preflight=NULL;
    JSStringRef init=JSStringCreateWithUTF8CString(
        "if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{value:(o,k)=>Object.prototype.hasOwnProperty.call(o,k)});"
        "for(const t of [Array,String,Uint8Array,Float32Array,Uint32Array])"
        "if(!t.prototype.at)Object.defineProperty(t.prototype,'at',{value:function(i){"
        "i=Math.trunc(Number(i))||0;const n=this.length;if(i<0)i+=n;return i>=0&&i<n?this[i]:undefined}});");
    JSEvaluateScript(ctx,init,NULL,NULL,1,&preflight);JSStringRelease(init);
    if(preflight)return copy(s,preflight,1);
    JSStringRef body=JSStringCreateWithUTF8CString(source);
    if(!body)return "!Bad rule source";
    JSStringRef file=JSStringCreateWithUTF8CString("campus.rules");
    JSValueRef err=NULL;
    JSEvaluateScript(ctx,body,NULL,file,1,&err);
    JSStringRelease(body);JSStringRelease(file);
    if(err)return copy(s,err,1);
    JSStringRef key=JSStringCreateWithUTF8CString("campusStep");
    JSValueRef value=JSObjectGetProperty(ctx,JSContextGetGlobalObject(ctx),key,&err);
    JSStringRelease(key);
    if(err)return copy(s,err,1);
    if(!value||!JSValueIsObject(ctx,value))return "!Missing campusStep";
    JSObjectRef fn=JSValueToObject(ctx,value,&err);
    if(err||!fn||!JSObjectIsFunction(ctx,fn))return "!Invalid campusStep";
    JSValueProtect(ctx,fn);
    s->step=fn;
    return "";
}
API const char *campus_step(Campus *s,const char *input){
    if(!s||!s->step||!input)return "!Invalid simulation state";
    JSGlobalContextRef ctx=s->context;
    JSStringRef text=JSStringCreateWithUTF8CString(input);
    if(!text)return "!Invalid command";
    JSValueRef arg=JSValueMakeString(ctx,text),err=NULL;
    JSStringRelease(text);
    JSValueRef result=JSObjectCallAsFunction(ctx,s->step,NULL,1,&arg,&err);
    return err?copy(s,err,1):copy(s,result,0);
}
API void campus_drop(Campus *s){
    if(!s)return;
    if(s->step)JSValueUnprotect(s->context,s->step);
    JSGlobalContextRelease(s->context);
    free(s->reply);free(s);
}

