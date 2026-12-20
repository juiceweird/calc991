// Build against QuickJS-NG v0.18.0 (without quickjs-libc or module loaders).
#include "quickjs.h"
#include <windows.h>
#include <stdlib.h>
#include <string.h>
#define API __declspec(dllexport)
typedef struct {
    JSRuntime *rt;
    JSContext *ctx;
    ULONGLONG until;
    const char *result;
} Machine;
static int expired(JSContext *ctx, void *p) {
    return GetTickCount64() >= ((Machine*)p)->until;
}
API Machine *machine_new(size_t mb) {
    Machine *m = calloc(1,sizeof(*m));
    if(!m)return NULL;
    m->rt=JS_NewRuntime();
    if(!m->rt){free(m);return NULL;}
    JS_SetMemoryLimit(m->rt,mb*1024*1024);
    JS_SetMaxStackSize(m->rt,512*1024);
    m->ctx=JS_NewContext(m->rt);
    if(!m->ctx){JS_FreeRuntime(m->rt);free(m);return NULL;}
    JS_SetInterruptHandler(m->rt,expired,m);
    return m;
}
API int machine_eval(Machine *m,const char *src,int ms,const char **out,int *len) {
    JSContext *c=m->ctx;
    if(m->result){JS_FreeCString(c,m->result);m->result=NULL;}
    m->until=GetTickCount64()+ms;
    JS_UpdateStackTop(m->rt);
    JSValue v=JS_Eval(c,src,strlen(src),"calculator",JS_EVAL_TYPE_GLOBAL);
    int failed=JS_IsException(v);
    if(failed){
        v=JS_GetException(c);
        JSValue stack=JS_GetPropertyStr(c,v,"stack");
        if(JS_IsString(stack)){
            JSValue msg=JS_ToString(c,v);
            const char *a=JS_ToCString(c,msg),*b=JS_ToCString(c,stack);
            if(a && b){
                char temp[1024];
                snprintf(temp,sizeof(temp),"%s\n%s",a,b);
                JS_FreeValue(c,v);
                v=JS_NewString(c,temp);
            }
            JS_FreeCString(c,a);JS_FreeCString(c,b);JS_FreeValue(c,msg);
        }
        JS_FreeValue(c,stack);
    }
    size_t n=0;
    *out=m->result=JS_ToCStringLen(c,&n,v);
    *len=(int)n;
    JS_FreeValue(c,v);
    return failed||!*out;
}
API void machine_free(Machine *m) {
    if(!m)return;
    if(m->result)JS_FreeCString(m->ctx,m->result);
    JS_FreeContext(m->ctx);
    JS_FreeRuntime(m->rt);
    free(m);
}
