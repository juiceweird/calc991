using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Windows.Media.Capture;
using Windows.Media.Capture.Frames;
using Windows.Media.MediaProperties;
using Windows.Graphics.Imaging;
using Windows.Storage.Streams;

internal sealed partial class NativePad {
    // Open only on Camera. Keep one downscaled live frame in memory.
    MediaCapture capture;
    MediaFrameReader reader;
    Bitmap live;
    readonly Timer preview=new Timer{Interval=125};
    static Task<T> AwaitResult<T>(Windows.Foundation.IAsyncOperation<T> op){
        var task=new TaskCompletionSource<T>();
        op.Completed=(o,s)=>{try{task.SetResult(o.GetResults());}catch(Exception ex){task.SetException(ex);}};
        return task.Task;
    }
    static Task AwaitAction(Windows.Foundation.IAsyncAction op){
        var task=new TaskCompletionSource<bool>();
        op.Completed=(o,s)=>{try{o.GetResults();task.SetResult(true);}catch(Exception ex){task.SetException(ex);}};
        return task.Task;
    }
    async Task StartCamera(){
        StopCamera();
        var active=capture=new MediaCapture();
        try{
            await AwaitAction(active.InitializeAsync(new MediaCaptureInitializationSettings{
                StreamingCaptureMode=StreamingCaptureMode.Video,MemoryPreference=MediaCaptureMemoryPreference.Cpu,
                SharingMode=MediaCaptureSharingMode.SharedReadOnly
            }));
            if(active!=capture)return;
            var source=active.FrameSources.Values.FirstOrDefault(f=>f.Info.SourceKind==MediaFrameSourceKind.Color);
            if(source==null)throw new Exception("No color camera found.");
            var frameReader=await AwaitResult(active.CreateFrameReaderAsync(source,MediaEncodingSubtypes.Bgra8,new Windows.Graphics.Imaging.BitmapSize{Width=960,Height=540}));
            if(active!=capture){frameReader.Dispose();return;}
            reader=frameReader;
            var status=await AwaitResult(reader.StartAsync());
            if(active!=capture)return;
            if(status!=MediaFrameReaderStartStatus.Success)throw new Exception("Camera unavailable.");
            preview.Tick+=Frame;preview.Start();
            Call("camera","true");
        }catch{StopCamera();throw;}
    }
    void StopCamera(){
        frameData=null;preview.Stop();preview.Tick-=Frame;
        if(reader!=null){reader.Dispose();reader=null;}
        if(capture!=null){capture.Dispose();capture=null;}
        if(live!=null){live.Dispose();live=null;}
    }
    byte[] frameData;
    void Frame(object sender,EventArgs args){
        if(reader==null)return;
        try{
            using(var frame=reader.TryAcquireLatestFrame()){
                if(frame==null||frame.VideoMediaFrame==null)return;
                using(var src=frame.VideoMediaFrame.SoftwareBitmap){
                    if(src==null)return;
                    int w=src.PixelWidth,h=src.PixelHeight,length=checked(w*h*4);
                    if(w>1280||h>960)throw new Exception("Camera resolution too large.");
                    if(frameData==null||frameData.Length!=length)frameData=new byte[length];
                    var data=new Windows.Storage.Streams.Buffer((uint)length);
                    src.CopyToBuffer(data);
                    using(var read=DataReader.FromBuffer(data))read.ReadBytes(frameData);
                    if(live==null)live=new Bitmap(w,h,PixelFormat.Format32bppRgb);
                    var bits=live.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppRgb);
                    try{Marshal.Copy(frameData,0,bits.Scan0,length);}finally{live.UnlockBits(bits);}
                    Invalidate();
                }
            }
        }catch(Exception ex){StopCamera();Call("camera","false");Warn(ex.Message);}
    }
    async Task<string> ReadCamera(){
        if(live==null)throw new Exception("Wait for a camera frame.");
        using(var file=new MemoryStream()){
            live.Save(file,ImageFormat.Png);StopCamera();Call("camera","false");
            return await host.Ocr(file.ToArray());
        }
    }
}
