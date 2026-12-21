using System;
using System.Windows.Forms;
using System.Diagnostics;

// No timer runs while the pointer and the calculator are idle.
internal sealed class Motion : IDisposable {
    readonly Timer timer=new Timer{Interval=15};
    readonly Stopwatch age=new Stopwatch();
    readonly Action invalidate;
    Action<float> slide;
    long pressAt=-200,slideAt,openAt=-200;
    int last=-1,track=-2;
    float endpoint;
    static bool Enabled {get{return SystemInformation.IsMenuAnimationEnabled&&!SystemInformation.HighContrast;}}
    public Motion(Action paint){
        invalidate=paint;age.Start();
        timer.Tick+=delegate{
            long now=age.ElapsedMilliseconds;
            if(slide!=null){
                float t=Remaining(now-slideAt,132);
                slide(1-t*t*t);
                if(t==0)StopScroll();
            }
            if(now-pressAt<115||now-openAt<115||last>=0){
                if(now-pressAt>=115)last=-1;
                invalidate();
            }
            if(slide==null&&last<0&&now-openAt>=115){timer.Stop();invalidate();}
        };
    }
    static float Remaining(long elapsed,int ms){return Math.Max(0,1-elapsed/(float)ms);}
    public void Page(){
        StopScroll();last=-1;
        if(Enabled){openAt=age.ElapsedMilliseconds;timer.Start();}
    }
    public float Veil {get{return Remaining(age.ElapsedMilliseconds-openAt,110);}}
    public void Release(int key){
        if(key<0||!Enabled)return;
        last=key;pressAt=age.ElapsedMilliseconds;timer.Start();
    }
    public int Released {get{return last;}}
    public float Strength {get{return Remaining(age.ElapsedMilliseconds-pressAt,110);}}
    public void StopScroll(){slide=null;track=-2;}
    public void Scroll(int key,float from,float delta,float max,Action<float> update){
        endpoint=Math.Max(0,Math.Min(max,(track==key?endpoint:from)+delta));
        if(!Enabled){StopScroll();update(endpoint);return;}
        track=key;slideAt=age.ElapsedMilliseconds;float to=endpoint;
        slide=t=>update(from+(to-from)*t);timer.Start();
    }
    public void Dispose(){timer.Dispose();}
}
