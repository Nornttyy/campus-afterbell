mergeInto(LibraryManager.library,{
    campus_sound_begin__deps:['$WEBAudio'],
    campus_sound_begin:function(){
        if(globalThis.CampusFoley)globalThis.CampusFoley.attach(WEBAudio.audioContext);
    },
    campus_sound_level:function(v){
        if(globalThis.CampusFoley)globalThis.CampusFoley.volume(v);
    },
    campus_sound_event:function(p,gain){
        if(globalThis.CampusFoley)globalThis.CampusFoley.effect(UTF8ToString(p),gain);
    },
    campus_sound_bite:function(hold,t,complete){
        return globalThis.CampusFoley?globalThis.CampusFoley.bite(hold,t,complete):0;
    },
    campus_sound_clear:function(){
        if(globalThis.CampusFoley)globalThis.CampusFoley.clear();
    }
});
