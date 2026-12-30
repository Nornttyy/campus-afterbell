// A local QuickJS context for the shipped classroom rules. No browser,
// file loader, network API or eval of input packets is exposed to the game.
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include "quickjs.h"
#ifdef _WIN32
#define API __declspec(dllexport)
#else
#define API __attribute__((visibility("default")))
#endif
typedef struct {
    JSRuntime *rt;
    JSContext *ctx;
    JSValue entry;
    const char *reply;
} Campus;
static const char *record_error(Campus *s) {
    JSValue err=JS_GetException(s->ctx);
    JSValue trace=JS_GetPropertyStr(s->ctx,err,"stack");
    const char *msg=JS_ToCString(s->ctx,err);
    const char *stack=JS_ToCString(s->ctx,trace);
    char detail[2048];
    snprintf(detail,sizeof detail,"!%s\n%s",msg?msg:"Script error",stack?stack:"");
    JS_FreeCString(s->ctx,msg);
    JS_FreeCString(s->ctx,stack);
    JS_FreeValue(s->ctx,err);
    JS_FreeValue(s->ctx,trace);
    JSValue text=JS_NewString(s->ctx,detail);
    s->reply=JS_ToCString(s->ctx,text);
    JS_FreeValue(s->ctx,text);
    return s->reply;
}
API Campus *campus_new(void) {
    Campus *s=calloc(1,sizeof *s);
    if(!s) return NULL;
    s->entry=JS_UNDEFINED;
    s->rt=JS_NewRuntime();
    if(!s->rt) {free(s);return NULL;}
    JS_SetMemoryLimit(s->rt,160*1024*1024);
    JS_SetMaxStackSize(s->rt,1024*1024);
    s->ctx=JS_NewContext(s->rt);
    if(!s->ctx){JS_FreeRuntime(s->rt);free(s);return NULL;}
    return s;
}
API const char *campus_init(Campus *s,const char *source) {
    JS_UpdateStackTop(s->rt);
    JSContext *ctx=s->ctx;
    JSValue v=JS_Eval(ctx,source,strlen(source),"campus.rules",JS_EVAL_TYPE_GLOBAL);
    if(JS_IsException(v))return record_error(s);
    JS_FreeValue(ctx,v);
    JSValue root=JS_GetGlobalObject(ctx);
    s->entry=JS_GetPropertyStr(ctx,root,"campusStep");
    JS_FreeValue(ctx,root);
    return JS_IsFunction(ctx,s->entry)?"":"!campusStep unavailable";
}
API const char *campus_step(Campus *s,const char *input) {
    JS_UpdateStackTop(s->rt);
    JSContext *ctx=s->ctx;
    if(s->reply) {JS_FreeCString(ctx,s->reply);s->reply=NULL;}
    JSValue cmd=JS_NewString(ctx,input);
    JSValue v=JS_Call(ctx,s->entry,JS_UNDEFINED,1,&cmd);
    JS_FreeValue(ctx,cmd);
    if(JS_IsException(v))return record_error(s);
    s->reply=JS_ToCString(ctx,v);
    JS_FreeValue(ctx,v);
    return s->reply;
}
API void campus_drop(Campus *s) {
    if(!s)return;
    if(s->reply)JS_FreeCString(s->ctx,s->reply);
    JS_FreeValue(s->ctx,s->entry);
    JS_FreeContext(s->ctx);
    JS_FreeRuntime(s->rt);
    free(s);
}
