// Pack the actual fixed-timestep camera captures, in order. No audio or interpolation.
// clang -O2 -fobjc-arc -framework AVFoundation -framework Foundation -framework CoreMedia -framework CoreVideo -framework ImageIO -framework CoreGraphics movie.m -o movie
#import <AVFoundation/AVFoundation.h>
#import <ImageIO/ImageIO.h>
#import <CoreGraphics/CoreGraphics.h>
#include <stdio.h>
#include <unistd.h>
int main(int argc,const char **argv){
 @autoreleasepool {
    if(argc<3)return 1;
    NSError *err=nil;
    NSURL *output=[NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
    AVAssetWriter *writer=[[AVAssetWriter alloc]initWithURL:output fileType:AVFileTypeMPEG4 error:&err];
    if(!writer){NSLog(@"%@",err);return 2;}
    const int w=1280,h=720;
    NSDictionary *cfg=@{
        AVVideoCodecKey:AVVideoCodecTypeH264,AVVideoWidthKey:@(w),AVVideoHeightKey:@(h),
        AVVideoCompressionPropertiesKey:@{AVVideoAverageBitRateKey:@8400000, AVVideoMaxKeyFrameIntervalKey:@30,
        AVVideoExpectedSourceFrameRateKey:@30,AVVideoAllowFrameReorderingKey:@NO}
    };
    AVAssetWriterInput *video=[AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:cfg];
    AVAssetWriterInputPixelBufferAdaptor *frames=[AVAssetWriterInputPixelBufferAdaptor
       assetWriterInputPixelBufferAdaptorWithAssetWriterInput:video sourcePixelBufferAttributes:@{
       (id)kCVPixelBufferPixelFormatTypeKey:@(kCVPixelFormatType_32BGRA),(id)kCVPixelBufferWidthKey:@(w),
       (id)kCVPixelBufferHeightKey:@(h),(id)kCVPixelBufferCGImageCompatibilityKey:@YES,(id)kCVPixelBufferCGBitmapContextCompatibilityKey:@YES}];
    [writer addInput:video];writer.shouldOptimizeForNetworkUse=YES;
    if(![writer startWriting]){NSLog(@"%@",writer.error);return 3;}
    [writer startSessionAtSourceTime:kCMTimeZero];
    CGColorSpaceRef colors=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    int index=0;
    for(int n=2;n<argc;n++){
       NSString *dir=[NSString stringWithUTF8String:argv[n]];
       NSArray *files=[[[NSFileManager defaultManager] contentsOfDirectoryAtPath:dir error:&err] sortedArrayUsingSelector:@selector(compare:)];
       if(!files.count){NSLog(@"No captures %@",dir);return 4;}
       int i=0;
       for(NSString *name in files)@autoreleasepool{
          if(![name hasSuffix:@".jpg"])continue;
          if(![name isEqualToString:[NSString stringWithFormat:@"%04d.jpg",i++]])return 5;
          NSURL *url=[NSURL fileURLWithPath:[dir stringByAppendingPathComponent:name]];
          CGImageSourceRef src=CGImageSourceCreateWithURL((__bridge CFURLRef)url,NULL);
          CGImageRef img=src?CGImageSourceCreateImageAtIndex(src,0,NULL):NULL;
          if(!img||CGImageGetWidth(img)!=w||CGImageGetHeight(img)!=h)return 6;
          while(!video.readyForMoreMediaData){
             if(writer.status!=AVAssetWriterStatusWriting){NSLog(@"%@",writer.error);return 7;}
             usleep(5000);
          }
          CVPixelBufferRef buffer;
          if(CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault,frames.pixelBufferPool,&buffer)!=kCVReturnSuccess)return 8;
          CVPixelBufferLockBaseAddress(buffer,0);
          CGContextRef ctx=CGBitmapContextCreate(CVPixelBufferGetBaseAddress(buffer),w,h,8,CVPixelBufferGetBytesPerRow(buffer),colors,kCGBitmapByteOrder32Little|kCGImageAlphaPremultipliedFirst);
          if(!ctx)return 9;
          CGContextDrawImage(ctx,CGRectMake(0,0,w,h),img);
          CGContextRelease(ctx);CVPixelBufferUnlockBaseAddress(buffer,0);
          CGImageRelease(img);CFRelease(src);
          if(![frames appendPixelBuffer:buffer withPresentationTime:CMTimeMake(index++,30)]){NSLog(@"%@",writer.error);return 10;}
          CVPixelBufferRelease(buffer);
       }
       printf("%s  %d frames\n",argv[n],i);
    }
    CGColorSpaceRelease(colors);
    [writer endSessionAtSourceTime:CMTimeMake(index,30)];
    [video markAsFinished];
    dispatch_semaphore_t done=dispatch_semaphore_create(0);
    [writer finishWritingWithCompletionHandler:^{dispatch_semaphore_signal(done);}];
    if(dispatch_semaphore_wait(done,dispatch_time(DISPATCH_TIME_NOW,30LL*NSEC_PER_SEC))!=0||writer.status!=AVAssetWriterStatusCompleted){NSLog(@"%@",writer.error);return 11;}
    printf("Total %d, %.2fs\n",index,index/30.0);
 }
 return 0;
}

