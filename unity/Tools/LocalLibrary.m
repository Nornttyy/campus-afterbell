// macOS keeps local audio outside the distributable. Host-provided paths
// are only file URLs inside a folder chosen/indexed by the local user.
#import <AppKit/AppKit.h>
#import <AVFoundation/AVFoundation.h>
#include <string.h>
#define API __attribute__((visibility("default")))
static AVAudioPlayer *radio;
static NSString *previous;
API void campus_audio_clear(void){
    @autoreleasepool {
        [radio stop]; radio=nil; previous=nil;
    }
}
API double campus_audio(const char *path,double clock,float volume,int run,int restart){
    @autoreleasepool {
        NSString *file=path?[NSString stringWithUTF8String:path]:nil;
        if(!file.length){campus_audio_clear();return -1;}
        if(![previous isEqualToString:file]){
            campus_audio_clear();
            previous=file;
            if(!file.isAbsolutePath)return -1;
            NSURL *url=[NSURL fileURLWithPath:file isDirectory:NO];
            radio=[[AVAudioPlayer alloc] initWithContentsOfURL:url error:NULL];
            radio.numberOfLoops=-1;
            [radio prepareToPlay];
        }
        if(!radio||radio.duration<=0)return -1;
        double position=fmod(MAX(0,clock),radio.duration);
        if(restart||fabs(position-radio.currentTime)>.75)radio.currentTime=position;
        radio.volume=MAX(0,MIN(1,volume));
        if(!run||volume<=0){if(radio.playing)[radio pause];}
        else if(!radio.playing)[radio play];
        return radio.currentTime;
    }
}
API int campus_library_folder(unsigned char *output,int capacity){
    if(!output||capacity<2||![NSThread isMainThread])return 0;
    @autoreleasepool {
        NSOpenPanel *dialog=[NSOpenPanel openPanel];
        dialog.title=@"选择本机广播音频文件夹";
        dialog.canChooseDirectories=YES;dialog.canChooseFiles=NO;
        dialog.allowsMultipleSelection=NO;dialog.canCreateDirectories=NO;
        if([dialog runModal]!=NSModalResponseOK)return 0;
        const char *p=dialog.URL.path.UTF8String;
        if(!p||strlen(p)>=(size_t)capacity)return 0;
        memcpy(output,p,strlen(p)+1);return (int)strlen(p);
    }
}
