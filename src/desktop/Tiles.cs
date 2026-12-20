using System;
using System.IO;
using System.Reflection;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Linq;

internal sealed partial class NativePad {
    const int Joy=56, Texture=57, Signal=58, LeftKey=70,RightKey=71,UpKey=72,DownKey=73,Center=74;
    Rectangle[] boxes;
    long[] offsets;
    int[] lengths;
    BinaryReader art;
    Bitmap surface,sample;
    string signature="",sampleId="";
    void ReadArt(){
        art=new BinaryReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("keypad.bin"));
        int n=art.ReadInt32();
        boxes=new Rectangle[n];offsets=new long[n];lengths=new int[n];
        for(int i=0;i<n;i++){
            boxes[i]=new Rectangle(art.ReadInt16(),art.ReadInt16(),art.ReadInt16(),art.ReadInt16());
            lengths[i]=art.ReadInt32();offsets[i]=art.BaseStream.Position;art.BaseStream.Seek(lengths[i],SeekOrigin.Current);
        }
    }
    void ReleaseSurface(){if(surface!=null)surface.Dispose();if(sample!=null)sample.Dispose();surface=sample=null;}
    Bitmap Decode(int index){
        art.BaseStream.Position=offsets[index];
        using(var data=new MemoryStream(art.ReadBytes(lengths[index])))
        using(var image=Image.FromStream(data))return new Bitmap(image);
    }
    static Color Hsl(int hue,float s,float l){
        s/=100;l/=100;
        Func<int,int> f=n=>{float k=(n+hue/30f)%12;return (int)Math.Round(255*(l-s*Math.Min(l,1-l)*Math.Max(-1,Math.Min(Math.Min(k-3,9-k),1))));};
        return Color.FromArgb(f(0),f(8),f(4));
    }
    // Apply the same tonal thresholds to the original 1080-unit key art.
    unsafe void Tint(Bitmap image,int idx,int i,int hue,bool light,bool grad,int level){
        Rectangle r=boxes[idx];
        int y0=r.Y+270;
        bool special=(r.X<360&&y0==894)||(y0==1652&&r.X>=640);
        int white=light?Color.FromArgb(25,27,33).ToArgb():Hsl(hue,69,94).ToArgb();
        int fn=light?Hsl(hue,22,96).ToArgb():Hsl(hue,56,grad?17:28).ToArgb();
        int num=light?Hsl(hue,37,83).ToArgb():Hsl(hue,51,grad?10:20).ToArgb();
        int border=Hsl(hue,50,light?39:64).ToArgb();
        var map=image.LockBits(new Rectangle(0,0,image.Width,image.Height),ImageLockMode.ReadWrite,PixelFormat.Format32bppArgb);
        try{
            for(int y=0;y<map.Height;y++){
                int bg=Hsl(hue,light?22:grad?70:40,level+(grad?(6-level)*(y+r.Y)/2094f:0)).ToArgb();
                int* line=(int*)((byte*)map.Scan0+map.Stride*y);
                for(int x=0;x<map.Width;x++){
                    int value=line[x],red=(value>>16)&255,g=(value>>8)&255,b=value&255,hi=Math.Max(red,Math.Max(g,b)),lo=Math.Min(red,Math.Min(g,b));
                    bool hot=special&&(y0==894?y>12&&y<107:y>52&&y<map.Height-12)&&x>19&&x<map.Width-19;
                    int v;
                    if(hot&&hi<12)v=0x07060a;
                    else if(hi-lo>32){
                        if(light&&!hot&&red>160&&g>110&&b<90)v=0x86520e;
                        else if(light&&!hot&&b>red)v=0x59317e;
                        else continue;
                    }else v=hi<13?(hi<3?bg:border):hi<34?bg:hi>155?(hot?0xf9f9fa:white):hi>99?border:y0>=1652&&y0<2364&&r.Width>=200&&i<36?num:fn;
                    line[x]=(value&unchecked((int)0xff000000))|(v&0xffffff);
                }
            }
        }finally{image.UnlockBits(map);}
    }
    static GraphicsPath RoundRect(float x,float y,float w,float h,float radius){
        GraphicsPath path=new GraphicsPath();float d=Math.Max(.1f,Math.Min(Math.Min(w,h),radius*2));
        path.AddArc(x,y,d,d,180,90);path.AddArc(x+w-d,y,d,d,270,90);
        path.AddArc(x+w-d,y+h-d,d,d,0,90);path.AddArc(x,y+h-d,d,d,90,90);
        path.CloseFigure();return path;
    }
    void Fill(Graphics g,RectangleF r,Color c,float radius=0){
        if(r.Width<=0||r.Height<=0)return;
        using(var brush=new SolidBrush(c)){
            if(radius<=0)g.FillRectangle(brush,r);
            else using(var p=RoundRect(r.X,r.Y,r.Width,r.Height,radius))g.FillPath(brush,p);
        }
    }
    RectangleF TileRect(int i,bool pocket){
        var r=boxes[i];if(pocket&&i>=46&&i<=55)r.Y+=682;
        return new RectangleF(r.X/Unit,r.Y/Unit,r.Width/Unit,r.Height/Unit);
    }
    bool Active(int i,bool second,bool pocket,bool demo){
        if(i<46)return !second&&(!pocket||i>=26);
        if(i<56)return !demo;
        if(i==Joy)return !second&&!pocket;
        return second&&i>=61&&i<106;
    }
    Bitmap Compose(int w,int h,string[] a,int offset,bool second,bool pocket,bool demo){
        int i=I(a[offset]),hue=I(a[offset+3]),level=I(a[offset+6]);bool light=a[offset+4]=="1",grad=a[offset+5]=="1";
        var bmp=new Bitmap(w,h,PixelFormat.Format32bppPArgb);
        using(var g=Graphics.FromImage(bmp)){
            g.ScaleTransform(w/400f,h/(2094f/Unit));g.SmoothingMode=SmoothingMode.AntiAlias;
            g.InterpolationMode=InterpolationMode.HighQualityBilinear;g.PixelOffsetMode=PixelOffsetMode.Half;
            if(i==0){
                using(var texture=Decode(Texture))
                using(var bg=new TextureBrush(texture)){bg.ScaleTransform(1/Unit,1/Unit);g.FillRectangle(bg,0,0,400,776);}
            }else{
                Color bg=Hsl(hue,light?22:grad?70:40,level);
                using(var fill=new LinearGradientBrush(new Point(0,0),new Point(0,776),bg,grad?Hsl(hue,50,6):bg))g.FillRectangle(fill,0,0,400,776);
            }
            for(int j=0;j<=105;j++){
                if(!Active(j,second,pocket,demo))continue;
                using(var tile=Decode(j)){
                    if(i!=0&&(j<46||j>=56))Tint(tile,j,i,hue,light,grad,level);
                    var b=TileRect(j,pocket);
                    g.DrawImage(tile,b);
                }
            }
            Fill(g,new RectangleF(5.56f,15.93f,388.88f,pocket?417:177.04f),C(a[offset+1]),7.4f);
            if(!demo&&state[4]!="DEG"){
                Fill(g,new RectangleF(356,198,39,29),C("#282a2c"),13);
                TextAt(g,state[4].Substring(0,3),new RectangleF(356,198,39,29),12,Color.White,true);
            }
        }
        return bmp;
    }
    void Sample(Graphics g,RectangleF r,string[] a){
        if(sampleId!=a[6]||sample==null){
            if(sample!=null)sample.Dispose();
            sample=Compose(380,737,a,6,false,false,true);sampleId=a[6];
        }
        g.DrawImage(sample,r);
        TextAt(g,"S     A     RCL     NORM     MATH     FRAC",new RectangleF(r.X+6,r.Y,r.Width-12,11),7,Color.Silver);
        TextAt(g,"√2 / 2 + √(2 + √(2 + √2))",new RectangleF(r.X+10,r.Y+18,r.Width-20,24),13,C(a[8]));
        TextAt(g,"2.697476235",new RectangleF(r.Right-96,r.Y+42,84,22),13,C(a[8]),true);
    }
    void Keypad(Graphics g){
        bool second=state[1]=="1",pocket=state[2]=="1";
        string id=String.Join("|",state.Take(7).Concat(new[]{state[9]}).Where((t,i)=>i!=3));
        int w=Math.Max(1,Math.Min(1300,Width)),h=Math.Max(1,(int)(w*2094/1080f));
        if(surface==null||id!=signature||(!resizing&&w!=surface.Width)){
            if(surface!=null)surface.Dispose();
            surface=Compose(w,h,state,9,second,pocket,false);signature=id;
        }
        g.DrawImage(surface,0,0,400,2094f/Unit);
        if(state[9]=="0"&&state[5]=="Fraction"&&state[6]=="11"){
            int j=Signal+I(state[3]);using(var tile=Decode(j))g.DrawImage(tile,TileRect(j,false));
        }else TextAt(g,(state[3]=="1"?"S":state[3]=="2"?"A":" ")+"    STO    RCL   "+(state[5]=="Fix"||state[5]=="Sci"?state[5].ToUpper():"NORM")+"-"+state[6]+"   MATH   "+(state[5]=="Fraction"?"FRAC":"DEC"),new RectangleF(4,0,390,14),9,Color.Silver);
        if(page>=0)return;
        for(int j=0;j<=105;j++){
            if(!Active(j,second,pocket,false)||j==53||j==105)continue;
            int key=j<61?j:j+45;
            var r=TileRect(j,pocket);Mark(r,key,j==Joy?"joy":"key");
            if(j!=Joy&&(pressed==key||hover==key)){
                r.Inflate(-4,-4);if(j>=4&&j<46){r.Y+=14;r.Height-=14;}
                Fill(g,r,Color.FromArgb(pressed==key?62:33,Color.White),8);
            }
        }
        int k=pressed>=0?pressed:hover;
        if(!second&&!pocket&&k>=70&&k<=74){
            var backup=g.Save();g.ScaleTransform(1/Unit,1/Unit);Shade(g,k,pressed==k);g.Restore(backup);
        }
    }
    void Shade(Graphics g,int k,bool down) {
        if(k<0||k>Center)return;
        using(var brush=new SolidBrush(Color.FromArgb(down?112:51,k==Center?Color.White:Color.Black))){
            if(k==Center){g.FillEllipse(brush,511.5f,736,57,57);return;}
            if(k>=LeftKey){
                var a=new PointF(369,640);var b=new PointF(711,640);
                var c=new PointF(711,889);var d=new PointF(369,889);
                var center=new PointF(540,764.5f);
                var save=g.Save();
                using(var boundary=RoundRect(369,640,342,249,77))
                using(var hole=new GraphicsPath()){
                    hole.AddEllipse(511.5f,736,57,57);
                    g.SetClip(boundary);
                    g.SetClip(hole,CombineMode.Exclude);
                    g.FillPolygon(brush,new[]{center,k==LeftKey?a:k==RightKey?b:k==UpKey?a:d,
                        k==LeftKey?d:k==RightKey?c:k==UpKey?b:c});
                }
                g.Restore(save);
                return;
            }
            Rectangle r=boxes[k];
            bool toolbar=k>=46,num=k>=26;
            int inset=toolbar?5:13,top=toolbar?9:k<4?11:num?52:49;
            using(var shape=RoundRect(r.X+inset,r.Y+top,r.Width-2*inset,toolbar?76:num?117:101,toolbar?34:21))
                g.FillPath(brush,shape);
        }
    }
}
