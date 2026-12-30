mergeInto(LibraryManager.library,{
    $CampusBridge:{buffer:0,cap:0,
        reply:function(text){
            var n=lengthBytesUTF8(text)+1;
            if(n>CampusBridge.cap){
                if(CampusBridge.buffer)_free(CampusBridge.buffer);
                CampusBridge.cap=Math.ceil(n/16384)*16384;
                CampusBridge.buffer=_malloc(CampusBridge.cap);
            }
            stringToUTF8(text,CampusBridge.buffer,CampusBridge.cap);
            return CampusBridge.buffer;
        }
    },
    campus_prime:function(url){
        if(globalThis.CampusStreams)globalThis.CampusStreams.prime(UTF8ToString(url));
    },
    campus_fetch_size:function(url){
        return globalThis.CampusStreams?globalThis.CampusStreams.size(UTF8ToString(url)):-1;
    },
    campus_fetch_take:function(url,p,n){
        return globalThis.CampusStreams.take(UTF8ToString(url),HEAPU8,p,n);
    },
    campus_fetch_done:function(){
        if(globalThis.CampusStreams)globalThis.CampusStreams.done();
    },
    campus_mouse_init:function(){
        if(globalThis.afterbellInput)return;
        var input=globalThis.afterbellInput={x:0,y:0,down:{}};
        var reset=function(){input.x=input.y=0;input.down={};};
        document.addEventListener("pointerlockchange",reset);
        window.addEventListener("blur",reset);
        document.addEventListener("mousemove",function(e){
            if(!document.pointerLockElement)return;
            input.x+=Math.min(800,Math.max(-800,e.movementX||0));
            input.y+=Math.min(800,Math.max(-800,e.movementY||0));
        },true);
        document.addEventListener("keydown",function(e){
            if(!document.pointerLockElement||e.repeat)return;
            var c=e.code.length===4&&e.code.slice(0,3)==="Key"?e.code.toLowerCase().charCodeAt(3):
                 /^Digit[0-9]$/.test(e.code)?e.code.charCodeAt(5):e.code==="Space"?32:e.code==="ShiftLeft"?304:e.code==="ShiftRight"?303:0;
            if(c)input.down[c]=1;
        },true);
        document.addEventListener("mousedown",function(e){
            if(document.pointerLockElement)input.down[e.button===0?323:e.button===2?324:325]=1;
        },true);
    },
    campus_captured:function(){return document.pointerLockElement===Module.canvas?1:0;},
    campus_motion:function(index){
        var m=globalThis.afterbellInput;if(!m)return 0;
        var key=index?"y":"x",value=m[key];m[key]=0;return value;
    },
    campus_touch:function(){
        return window.matchMedia("(pointer:coarse)").matches&&navigator.maxTouchPoints>0?1:0;
    },
    campus_edge:function(index){
        var m=globalThis.afterbellInput;if(!m)return 0;
        if(index<0){m.down={};return 0;}
        var v=m.down[index];if(v)delete m.down[index];return v||0;
    },
    campus_join:function(data,url){globalThis.CampusPeers.join(UTF8ToString(data),UTF8ToString(url));},
    campus_browse:function(){globalThis.CampusPeers.browse();},
    campus_leave:function(){globalThis.CampusPeers.leave();},
    campus_room__deps:['$CampusBridge'],
    campus_room:function(){return CampusBridge.reply(globalThis.CampusPeers.read());},
    campus_audio:function(key,clock,volume,run,restart){return globalThis.CampusLibrary.apply(UTF8ToString(key),clock,volume,run,restart);},
    campus_audio_clear:function(){globalThis.CampusLibrary.reset();},
    campus_library_open:function(names){globalThis.CampusLibrary.open(UTF8ToString(names));},
    campus_library_count:function(){return globalThis.CampusLibrary.count();},
    campus_library_reset:function(){globalThis.CampusLibrary.clear();},
    campus_new:function(){return 1;},
    campus_init__deps:['$CampusBridge'],
    campus_init:function(vm,p){
        return CampusBridge.reply(typeof globalThis.campusStep==='function'?'':'!No rules bundle in WebGL page');
    },
    campus_step__deps:['$CampusBridge'],
    campus_step:function(vm,p){
        try {
            return CampusBridge.reply(globalThis.campusStep(UTF8ToString(p)));
        } catch(e) { return CampusBridge.reply('!'+String(e)+'\n'+(e.stack||'')); }
    },
    campus_drop__deps:['$CampusBridge'],
    campus_drop:function(vm){
        if(globalThis.campusDispose)globalThis.campusDispose();
        if(CampusBridge.buffer)_free(CampusBridge.buffer);
        CampusBridge.buffer=0;
        CampusBridge.cap=0;
    }
});
