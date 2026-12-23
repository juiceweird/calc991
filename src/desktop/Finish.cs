using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Collections.Generic;

// All dimensions are in the original 1080 x 2094 keypad coordinate system.
// The two calculators share the same outlines, typography and lighting.
internal static class Finish {
    static readonly Color Gold=Rgb(0xffd258), Violet=Rgb(0xbf9aff), Ink=Rgb(0x191622), White=Rgb(0xf6f6fb);
    public static readonly Color Lcd=Rgb(0xd9e8e5), LcdInk=Rgb(0x182526);
    static Color Rgb(int rgb){return Color.FromArgb(255,Color.FromArgb(rgb));}
    static Color WhiteAt(int alpha){return Color.FromArgb(alpha,255,255,255);}
    static Color BlackAt(int alpha){return Color.FromArgb(alpha,2,4,10);}
    static Color Blend(Color a,Color b,float t){
        return Color.FromArgb((int)(a.R+(b.R-a.R)*t),(int)(a.G+(b.G-a.G)*t),(int)(a.B+(b.B-a.B)*t));
    }
    static RectangleF Expand(RectangleF r,float x){r.Inflate(x,x);return r;}
    static RectangleF Move(RectangleF r,float dy){r.Offset(0,dy);return r;}
    public static GraphicsPath Round(RectangleF r,float radius) {
        var p=new GraphicsPath();
        float d=Math.Max(.1f,Math.Min(Math.Min(r.Width,r.Height),2*radius));
        p.AddArc(r.X,r.Y,d,d,180,90);p.AddArc(r.Right-d,r.Y,d,d,270,90);
        p.AddArc(r.Right-d,r.Bottom-d,d,d,0,90);p.AddArc(r.X,r.Bottom-d,d,d,90,90);
        p.CloseFigure();return p;
    }
    public static void Block(Graphics g,RectangleF r,float rad,Color fill){
        using(var p=Round(r,rad))using(var b=new SolidBrush(fill))g.FillPath(b,p);
    }
    public static void Edge(Graphics g,RectangleF r,float radius,float width,Color ink){
        using(var p=Round(r,radius))using(var pen=new Pen(ink,width))g.DrawPath(pen,p);
    }
    public static void Fade(Graphics g,RectangleF r,float radius,Color start,Color end){
        using(var p=Round(r,radius))using(var brush=new LinearGradientBrush(Expand(r,1),start,end,90f))g.FillPath(brush,p);
    }
    public static void Line(Graphics g,Color c,float w,params float[] points){
        using(var p=new Pen(c,w)){
            p.LineJoin=LineJoin.Round;p.StartCap=p.EndCap=LineCap.Round;
            var line=new PointF[points.Length/2];
            for(int i=0;i<line.Length;i++)line[i]=new PointF(points[i*2],points[2*i+1]);
            g.DrawLines(p,line);
        }
    }
    static void Polygon(Graphics g,Color c,params float[] points){
        using(var b=new SolidBrush(c)){
            PointF[] path=new PointF[points.Length/2];
            for(int i=0;i<path.Length;i++)path[i]=new PointF(points[i*2],points[2*i+1]);
            g.FillPolygon(b,path);
        }
    }
    public static void Ring(Graphics g,Color c,float x,float y,float r,float w){
        using(var p=new Pen(c,w))g.DrawEllipse(p,x-r,y-r,r*2,r*2);
    }
    public static void Dot(Graphics g,Color c,float x,float y,float r){
        using(var b=new SolidBrush(c))g.FillEllipse(b,x-r,y-r,r*2,r*2);
    }
    // Centre on the actual type outline. This also aligns symbols from different fonts.
    // Reuse outlines at any monitor DPI. Only fixed key legends and icon
    // glyphs pass through this cache, never user-entered expressions.
    static readonly Dictionary<string,GraphicsPath> outlines=new Dictionary<string,GraphicsPath>();
    static void Label(Graphics g,string text,float x,float y,float size,float maxWidth,Color ink,string family="Segoe UI Semibold",FontStyle style=FontStyle.Regular){
        if(String.IsNullOrEmpty(text))return;
        string key=family+(int)style+text;
        GraphicsPath path;
        if(!outlines.TryGetValue(key,out path)){
            if(outlines.Count>=256){
                foreach(var item in outlines.Values)item.Dispose();
                outlines.Clear();
            }
            path=new GraphicsPath();
            using(var face=new FontFamily(family))
            using(var fmt=new StringFormat(StringFormat.GenericTypographic))
                path.AddString(text,face,(int)style,100,PointF.Empty,fmt);
            outlines.Add(key,path);
        }
        var r=path.GetBounds();
        if(r.Width<=0)return;
        float scale=Math.Min(size/100,maxWidth/r.Width);
        var saved=g.Save();
        g.TranslateTransform(x-scale*(r.X+r.Width/2),y-scale*(r.Y+r.Height/2));
        g.ScaleTransform(scale,scale);
        using(var brush=new SolidBrush(ink))g.FillPath(brush,path);
        g.Restore(saved);
    }
    static void KeySurface(Graphics g,RectangleF r,float radius,Color c,bool bright,int material=0){
        // An inset well, a small lower lip and a highlight along the upper rim.
        Block(g,Expand(Move(r,4),5),radius+5,BlackAt(38));
        Block(g,Expand(Move(r,2),3.5f),radius+4,BlackAt(122));
        Block(g,Move(r,3.5f),radius,Blend(c,Color.Black,.53f));
        // A shallow dished face with a narrow reflected band at the lower edge.
        float shine=material==1?.14f:material==3?.19f:material==2?.055f:.095f;
        using(var face=Round(r,radius))
        using(var light=new LinearGradientBrush(Expand(r,1),Color.White,Color.Black,material==1?108f:91f)){
            light.InterpolationColors=new ColorBlend{
                Colors=new[]{Blend(c,Color.White,shine),Blend(c,Color.White,shine*.42f),
                    Blend(c,Color.Black,bright?.05f:.115f),Blend(c,Color.White,shine*.36f)},
                Positions=new[]{0f,.19f,.79f,1f}};
            g.FillPath(light,face);
        }
        Edge(g,Expand(r,-4),radius-4,2,BlackAt(bright?11:23));
        Edge(g,Expand(r,-1.3f),radius-1.3f,2.3f,WhiteAt(bright?70:25));
        var saved=g.Save();
        g.SetClip(new RectangleF(r.X-2,r.Y-2,r.Width+4,r.Height*.2f),CombineMode.Intersect);
        Edge(g,Expand(r,-1.3f),radius-1.3f,2,WhiteAt(bright?75:49));
        g.Restore(saved);
    }
    static void Case(Graphics g,int w,int h,Color top,Color bottom,int material,int theme){
        using(var b=new LinearGradientBrush(new Rectangle(-1,-1,w+2,h+2),top,bottom,105))g.FillRectangle(b,0,0,w,h);
        if(material==1||material==2){
            int width=Math.Max(96,w/2);
            var grain=new Random(613+theme);
            using(var tile=new Bitmap(width,96,PixelFormat.Format32bppPArgb)){
                using(var t=Graphics.FromImage(tile)){
                    for(int i=0;i<width*2;i++){
                        int x=grain.Next(width),y=grain.Next(96);
                        int len=material==1?grain.Next(4,30):grain.Next(1,3);
                        using(var pen=new Pen(i%2==0?WhiteAt(grain.Next(2,8)):BlackAt(grain.Next(2,9))))
                            t.DrawLine(pen,x,y,x+len,y);
                    }
                }
                using(var brush=new TextureBrush(tile))g.FillRectangle(brush,0,0,w,h);
            }
            return;
        }
        if(material==3){
            using(var gloss=new LinearGradientBrush(new Rectangle(-1,-1,w+2,h+2),WhiteAt(29),BlackAt(10),36f+theme))
                g.FillRectangle(gloss,0,0,w,h);
            return;
        }
        // Tile the fine graphite stipple at device resolution to prevent moire.
        int dot=Math.Max(4,(int)Math.Round(w/94f));
        using(var tile=new Bitmap(dot*2,dot*2,PixelFormat.Format32bppPArgb)){
            using(var t=Graphics.FromImage(tile)){
                t.SmoothingMode=SmoothingMode.AntiAlias;
                for(int j=0;j<2;j++){
                    float x=(j+.5f)*dot;
                    Dot(t,WhiteAt(13),x,x+.65f,dot*.186f);
                    Dot(t,BlackAt(108),x,x,dot*.185f);
                }
            }
            using(var brush=new TextureBrush(tile))g.FillRectangle(brush,0,0,w,h);
        }
    }
    static Color Tone(int hue,float s,float l){
        s/=100;l/=100;
        Func<int,int> f=n=>{float k=(n+hue/30f)%12;return (int)Math.Round(255*(l-s*Math.Min(l,1-l)*Math.Max(-1,Math.Min(Math.Min(k-3,9-k),1))));};
        return Color.FromArgb(f(0),f(8),f(4));
    }
    static Color Contrast(Color c){
        Func<float,double> linear=v=>v<=.04045?v/12.92:Math.Pow((v+.055)/1.055,2.4);
        return .2126*linear(c.R/255f)+.7152*linear(c.G/255f)+.0722*linear(c.B/255f)>.18?Ink:White;
    }
    internal static Bitmap Draw(int w,int h,Rectangle[] boxes,bool second,bool pocket,bool demo,string angle,Color lcd,
                                int theme=0,int hue=0,bool light=false,bool gradient=false,int level=0,Color[] custom=null,int finish=0){
        bool plain=theme==0;
        Color top=plain?Rgb(0x252930):Tone(hue,light?22:gradient?70:40,level);
        Color bottom=plain?Rgb(0x101217):gradient?Tone(hue,50,6):Blend(top,Color.Black,.05f);
        Color fn=plain?Rgb(0x504d59):light?Tone(hue,22,96):Tone(hue,56,gradient?17:28);
        Color num=plain?Rgb(0x2a2e36):light?Tone(hue,37,83):Tone(hue,51,gradient?10:20);
        Color letters=plain?White:light?Rgb(0x191b21):Tone(hue,69,94);
        var image=new Bitmap(w,h,PixelFormat.Format32bppPArgb);
        using(var g=Graphics.FromImage(image)){
            // Carbon, brushed metal, satin and gloss share the original palettes.
            int material=plain?0:gradient?3:light?2:theme%3==1?1:theme%3==2?3:0;
            if(custom!=null){
                top=custom[0];bottom=Blend(top,Color.Black,.14f);fn=custom[1];num=custom[2];material=finish;
            }
            Case(g,w,h,top,bottom,material,theme);
            g.ScaleTransform(w/1080f,h/2094f);
            g.SmoothingMode=SmoothingMode.AntiAlias;
            var screen=new RectangleF(15,43,1050,pocket?1126:478);
            Block(g,Expand(Move(screen,2),4),24,WhiteAt(29));
            Block(g,Expand(screen,4),24,BlackAt(215));
            Block(g,screen,20,lcd);
            using(var p=Round(screen,20)){
                var origin=g.Save();g.SetClip(p,CombineMode.Intersect);
                Fade(g,new RectangleF(15,43,1050,15),0,BlackAt(54),BlackAt(0));
                Edge(g,Expand(screen,-3),17,5,BlackAt(20));
                Fade(g,new RectangleF(15,screen.Bottom-76,1050,76),0,WhiteAt(0),WhiteAt(19));
                // The entry control sits on the solid base tint.
                using(var glint=new LinearGradientBrush(new RectangleF(15,43,1050,screen.Height),WhiteAt(0),WhiteAt(14),87f))
                    g.FillPolygon(glint,new[]{new PointF(400,screen.Bottom),new PointF(1065,screen.Top+150),new PointF(1065,screen.Bottom)});
                g.Restore(origin);
            }
            if(!demo)for(int i=46;i<56;i++){
                if(i==53)continue;
                Rectangle r=boxes[i];if(pocket)r.Y+=682;
                Tool(g,i,r,angle);
            }
            if(!second&&!pocket)Pad(g,fn,custom==null?light:Contrast(fn)==Ink);
            for(int i=second?61:pocket?26:0;i<(second?106:46);i++){
                int k=second?i-61:i;
                var cap=Cap(boxes[i],i);
                bool big=second?k>=29&&i!=105:k>=26,erase=second?k==30||k==31:k==29||k==30;
                Color c=k==0?Rgb(0xffc332):k==1?Rgb(0x7868b3):erase?Rgb(0xf49451):big?num:fn;
                Color label=k==0||erase?Ink:k==1?White:letters;
                if(custom!=null){
                    if(k==0||k==1||erase)c=custom[erase?5:k+3];
                    label=Contrast(c);
                }
                KeySurface(g,cap,big?24:21,c,erase||k==0||light,material);
                if(i==105)continue;
                if(k>=(second?5:4))Legend(g,k,cap,second,light);
                Caption(g,k,cap,second,big,label);
            }
        }
        return image;
    }
    public static RectangleF Cap(Rectangle b,int i){
        bool alt=i>=61;
        int k=alt?i-61:i;
        if(i>=46&&i<=55)return new RectangleF(b.X+7,b.Y+10,b.Width-14,76);
        bool large=alt?k>=29&&i!=105:k>=26;
        float y=k<(alt?5:4)||i==105?10:large?51:48;
        return new RectangleF(b.X+13,b.Y+y,b.Width-26,large?116:100);
    }
    public static void Status(Graphics g,int mode,int digits,string format,bool light=false){
        var ink=light?Rgb(0x262538):Rgb(0xc6cad6);
        var dim=light?BlackAt(100):WhiteAt(88);
        Label(g,"S",23,20,23,22,mode==1?(light?Rgb(0x86520e):Gold):dim);
        Label(g,"A",57,20,23,24,mode==2?(light?Rgb(0x59317e):Violet):dim);
        Label(g,"STO    RCL",136,20,21,116,dim);
        string name=format=="Fix"||format=="Sci"?format.ToUpperInvariant():"NORM";
        Label(g,name+"-"+digits+"      MATH      "+(format=="Fraction"?"FRAC":"DEC"),363,20,22,293,ink);
    }

    static void Pad(Graphics g,Color fn,bool light){
        var r=new RectangleF(369,640,342,249);
        var c=Blend(fn,Color.White,.06f);
        KeySurface(g,r,77,c,light);
        var saved=g.Save();
        using(var outline=Round(r,77)){
            g.SetClip(outline,CombineMode.Intersect);
            for(int i=-1;i<=1;i+=2){
                Line(g,WhiteAt(38),3,369,767-124*i,711,767+124*i);
                Line(g,BlackAt(191),5,369,764.5f-124*i,711,764.5f+124*i);
            }
        }
        g.Restore(saved);
        for(int k=0;k<4;k++){
            saved=g.Save();
            g.TranslateTransform(540,764.5f);g.RotateTransform(k*90);
            float d=(k%2==0)?86:123;
            Polygon(g,BlackAt(70),0,-d-16,-17,-d+19,0,-d+13,17,-d+19);
            Polygon(g,light?Ink:Rgb(0xd4d3dd),0,-d-18,-17,-d+17,0,-d+11,17,-d+17);
            g.Restore(saved);
        }
        Dot(g,BlackAt(228),540,764.5f,30);
        Fade(g,new RectangleF(514,738.5f,52,52),26,Rgb(0x302d35),Rgb(0x15131a));
        Ring(g,WhiteAt(35),540,764.5f,25,2);
    }
    static void Tool(Graphics g,int i,Rectangle rect,string angle){
        var r=Cap(rect,i);float x=r.X+r.Width/2,y=r.Y+r.Height/2;
        bool pro=i==47;
        if(i>=48&&i<=52)r=new RectangleF(x-37,y-37,74,74);
        Fade(g,r,38,pro?Rgb(0xc9abff):Rgb(0x393b44),pro?Rgb(0xa57bee):Rgb(0x23252d));
        Edge(g,r,38,i==54?4:2,i==54?Violet:WhiteAt(57));
        if(i==54||i==55){Label(g,i==54?"More":angle.Substring(0,3),x,y,33,r.Width-20,i==54?Violet:White);return;}
        if(pro)Label(g,"PRO",x+27,y,34,80,Ink);
        Icon(g,i-46,x-(pro?46:0),y,i==46?58:48,pro?Ink:White);
    }
    // Stroke icons use one 24-unit grid in the toolbar and menu.
    public static void Icon(Graphics g,int i,float x,float y,float size,Color c){
        var saved=g.Save();g.TranslateTransform(x-size/2,y-size/2);g.ScaleTransform(size/24,size/24);
        const float p=1.85f;
        switch(i){
        case 0:for(int j=5;j<=19;j+=7)Line(g,c,p,2,j,22,j);break;
        case 1:Line(g,c,p,2,9,6,4,18,4,22,9,12,21,2,9,22,9);Line(g,c,1.45f,12,21,8,9,12,4,16,9,12,21);break;
        case 2:
            using(var a=new GraphicsPath())using(var pen=new Pen(c,p)){
                a.AddBezier(12,22,5,22,2,17,2,12);a.AddBezier(2,12,2,6,7,2,12,2);
                a.AddBezier(12,2,18,2,22,6,22,12);a.AddBezier(22,12,22,19,13,13,14,18);
                a.AddBezier(14,18,15,21,14,22,12,22);g.DrawPath(pen,a);
            }
            Dot(g,c,6.5f,12,1.5f);Dot(g,c,9,7.5f,1.5f);Dot(g,c,14,6.8f,1.5f);Dot(g,c,17.8f,10,1.5f);break;
        case 3:Line(g,c,2,19,4,5,4,12,12,5,20,19,20);break;
        case 4:
            Ring(g,c,12,12,3.6f,p);
            var teeth=new float[66];
            for(int n=0;n<=32;n++){
                double rad=n*Math.PI/16+Math.PI/32;float r=n%4<2?10.6f:8.2f;
                teeth[2*n]=12+(float)Math.Cos(rad)*r;teeth[2*n+1]=12+(float)Math.Sin(rad)*r;
            }
            Line(g,c,1.65f,teeth);break;
        case 5:Line(g,c,p,4,20,20,4);Line(g,c,p,7,2,7,10);Line(g,c,p,3,6,11,6);Line(g,c,p,13,18,21,18);break;
        case 6:Line(g,c,p,2,7,7,7,9,4,15,4,17,7,22,7,22,20,2,20,2,7);Ring(g,c,12,13,4,p);break;
        case 7:Ring(g,c,10.5f,10.5f,7.5f,p);Line(g,c,p,16,16,22,22);break;
        case 8:Line(g,c,p,6,6,18,18);Line(g,c,p,6,18,18,6);break;
        case 9:Line(g,c,p,15,4,7,12,15,20);break;
        case 10:Line(g,c,p,9,5,16,12,9,19);break;
        case 11:Ring(g,c,12,12,9,p);Line(g,c,p,12,6,12,12,16,14);break;
        case 12:Line(g,c,p,3,9,7,9,12,4,12,20,7,15,3,15,3,9);
            using(var pen=new Pen(c,p)){g.DrawArc(pen,7,6,12,12,-50,100);g.DrawArc(pen,3,2,20,20,-45,90);}break;
        case 13:Line(g,c,p,3,18,3,21,21,21,21,18);Line(g,c,p,12,15,12,3);Line(g,c,p,6,9,12,3,18,9);break;
        case 14:Ring(g,c,12,12,9.5f,p);Label(g,"?",12,12,16,11,c);break;
        case 15:Edge(g,new RectangleF(3,3,18,18),4,p,c);
            for(int j=0;j<2;j++)for(int k=0;k<2;k++)Block(g,new RectangleF(6+j*7,6+k*7,5,5),1,c);break;
        case 16:Line(g,c,p,4,15,16,3,21,8,9,20,3,21,4,15);Line(g,c,p,13,6,18,11);break;
        case 17:Edge(g,new RectangleF(8,8,13,13),2,p,c);Line(g,c,p,5,16,3,16,3,3,16,3,16,5);break;
        case 18:Line(g,c,2.2f,4,12,10,18,20,6);break;
        case 19:for(int j=5;j<=19;j+=7)Dot(g,c,12,j,1.6f);break;
        case 20:Line(g,c,p,3,10,7,10,7,20,17,20,17,10,21,10);Line(g,c,p,12,15,12,3);Line(g,c,p,8,7,12,3,16,7);break;
        case 44: // Clipboard
            Line(g,c,p,8,5,4,5,4,22,20,22,20,5,16,5);
            Edge(g,new RectangleF(8,2,8,5),1.5f,p,c);
            Line(g,c,p,8,12,16,12);Line(g,c,p,8,16,13,16);break;
        case 45: // Source text
            Line(g,c,p,7,7,2,12,7,17);Line(g,c,p,17,7,22,12,17,17);Line(g,c,p,14,4,10,20);break;
        case 30:Icon(g,11,12,12,24,c);break;
        case 31:Label(g,"x",9,13,23,14,c,"Cambria",FontStyle.Italic);Label(g,"y",18,8,13,8,c,"Cambria",FontStyle.Italic);break;
        case 32:Icon(g,2,12,12,24,c);break;
        case 33:Icon(g,4,12,12,24,c);break;
        case 34:Icon(g,14,12,12,24,c);break;
        case 35:
            Line(g,c,p,3,3,3,21,22,21);
            using(var pen=new Pen(c,p))g.DrawBezier(pen,3,17,10,17,10,4,22,4);
            Dot(g,c,14,8,2);break;
        case 36:
            Edge(g,new RectangleF(5,2,16,20),3,p,c);
            for(int j=6;j<20;j+=6)Line(g,c,p,2,j,7,j);
            Line(g,c,p,11,8,17,8);Line(g,c,p,11,13,15,13);break;
        case 37:Line(g,c,p,3,7,20,7,16,3);Line(g,c,p,21,17,4,17,8,21);break;
        case 38:Edge(g,new RectangleF(1.5f,5,21,14),3,p,c);Ring(g,c,12,12,3.3f,p);Dot(g,c,5,12,1);Dot(g,c,19,12,1);break;
        case 39:
            Dot(g,c,12,12,2.1f);
            for(int j=0;j<3;j++){
                using(var pen=new Pen(c,1.45f))g.DrawEllipse(pen,1,8,22,8);
                g.TranslateTransform(12,12);g.RotateTransform(60);g.TranslateTransform(-12,-12);
            }break;
        case 40:Icon(g,3,12,12,24,c);break;
        case 41:Line(g,c,p,8,3,16,3);Line(g,c,p,9,3,9,10,3,19,4,21,20,21,21,19,15,10,15,3);
            Line(g,c,1.6f,7,14,11,14,14,16,18,16);break;
        case 42:
            Line(g,c,p,7,8,15,7,18,15,10,18,7,8);Dot(g,c,7,8,3.3f);Dot(g,c,15,7,2.7f);
            Dot(g,c,18,15,3.2f);Dot(g,c,10,18,2.4f);break;
        case 43:
            for(int row=0;row<3;row++)for(int col=0;col<4;col++){
                if(row==0&&(col==1||col==2))continue;
                Block(g,new RectangleF(1+col*5.7f,3+row*6.2f,4.5f,5),1,c);
            }break;
        case 21:Edge(g,new RectangleF(2,2,20,20),4,p,c);Dot(g,c,7,7,1.6f);Dot(g,c,17,17,1.6f);Dot(g,c,12,12,1.6f);Dot(g,c,17,7,1.6f);Dot(g,c,7,17,1.6f);break;
        }
        g.Restore(saved);
    }
    // Each entry follows the conversion catalog, after Favorites and History.
    static readonly string[] Units={
        "","","","","","","","","","Pa","kg","N·m","m/s","m/s²","rad/s","L/s","Hz",
        "g/L","Pa·s","cSt","ppm","KB","J","W","°C","C","A","Ω","V","F","dB",
        "nit","lx","Gy","Bq","T","∠","½","μ","AU","pt"
    };
    public static void Symbol(Graphics g,int id,bool mode,float x,float y,float size,Color c){
        var saved=g.Save();g.TranslateTransform(x-size/2,y-size/2);g.ScaleTransform(size/24,size/24);
        const float p=1.8f;
        if(mode)switch(id){
            case 0:Line(g,c,p,2,13,5,12,8,20,12,4,22,4);Label(g,"x",17,14,16,10,c,"Cambria",FontStyle.Italic);break;
            case 1:Line(g,c,p,3,2,3,21,22,21);Line(g,c,p,3,8,16,8,16,21);Dot(g,c,16,8,2.6f);break;
            case 2:Line(g,c,3,5,20,5,11);Line(g,c,3,12,20,12,3);Line(g,c,3,19,20,19,7);break;
            case 3:Label(g,"01",12,12,19,21,c);break;
            case 4:Edge(g,new RectangleF(3,3,18,18),2,p,c);
                Line(g,c,p,3,9,21,9);Line(g,c,p,10,9,10,21);Line(g,c,p,10,15,21,15);break;
            case 5:Line(g,c,p,7,2,3,2,3,22,7,22);Line(g,c,p,17,2,21,2,21,22,17,22);
                for(int i=8;i<19;i+=8)for(int j=9;j<18;j+=6)Dot(g,c,j,i,1.4f);break;
            case 6:Line(g,c,p,4,20,20,4,20,14);Line(g,c,p,20,4,10,4);Dot(g,c,4,20,2.2f);break;
            case 7:case 8:case 9:case 10:
                Line(g,c,1.2f,1,13,23,13);
                using(var pen=new Pen(c,p)){
                    if(id==7)g.DrawBezier(pen,2,3,9,26,15,26,22,3);
                    else if(id==8)g.DrawBezier(pen,2,22,9,-18,15,41,22,2);
                    else{
                        var points=new PointF[41];
                        for(int i=0;i<=40;i++)points[i]=new PointF(2+i*.5f,12-8*(float)Math.Cos((id==9?4:5)*Math.PI*i/40));
                        g.DrawLines(pen,points);
                    }
                }break;
            default:Line(g,c,p,3,5,20,18);Line(g,c,p,3,19,20,6);Dot(g,c,12,12,2.3f);break;
        }
        else switch(id){
            case 0:Line(g,c,p,5,2,19,2,19,22,12,16,5,22,5,2);break;
            case 1:Icon(g,11,12,12,24,c);break;
            case 2:Line(g,c,p,2,6,2,18);Line(g,c,p,22,6,22,18);Line(g,c,p,2,12,22,12);
                Line(g,c,p,7,8,3,12,7,16);Line(g,c,p,17,8,21,12,17,16);break;
            case 3:Edge(g,new RectangleF(3,3,18,18),2,p,c);
                for(int i=9;i<21;i+=6){Line(g,c,1.4f,3,i,21,i);Line(g,c,1.4f,i,3,i,21);}break;
            case 4:Line(g,c,p,4,3,20,3,18,21,6,21,4,3);Line(g,c,p,5,12,19,12);break;
            case 5:Icon(g,38,12,12,24,c);break;
            case 6:using(var pen=new Pen(c,p)){
                g.DrawBezier(pen,12,2,-11,28,35,28,12,2);
            }break;
            case 7:Line(g,c,p,5,3,19,3,5,21,19,21,5,3);break;
            case 8:Ring(g,c,12,12,10,p);Line(g,c,p,2,12,22,12);
                using(var pen=new Pen(c,1.4f))g.DrawEllipse(pen,8,2,8,20);break;
            default:if(id<Units.Length)Label(g,Units[id],12,12,16,24,c);break;
        }
        g.Restore(saved);
    }
    static readonly string[] Keys={
        "SHIFT","ALPHA","MODE","2nd","CALC","∫dx","","","","","","","Log","Ln",
        "(−)","°′″","hyp","Sin","Cos","Tan","RCL","ENG","(",")","S ⇄ D","M+",
        "7","8","9","","AC","4","5","6","×","÷","1","2","3","+","−","0",".","Exp","Ans","="
    };
    static readonly string[] Second={
        "SHIFT","ALPHA","◀","▶","1st","FACTOR","EXPAND","SIMPLY","GRAPH","","",
        "t","x","y","{","}",",","=","<",">","True","→",":=","[∷]","•","Det","Rank","[ ]⁻¹","EiValues", "","","CLR",
        "arith","algebra","solver","calculus","list","linear\nalgebra","combinatorics","stat dist","number","boolean","special","others"
    };
    static readonly string[] Secondary={
        "","","","","SOLVE|=","d/dx|;","■!|><=","Σ|Π","■/■|÷R","³√■|mod","■³|▔","■√■","10ⁿ","eⁿ|t",
        "∠|a","FACT|b","|x|c","Sin⁻¹|d","Cos⁻¹|e","Tan⁻¹|f","STO|CLRv","i|Cot","%|Cot⁻¹",",|x","■→■|y","M−|m",
        "CONST","CONV|SI","Limit|∞","","CLR ALL","MATRIX|∷","VECTOR","FUNC|HELP","nPr|GCD","nCr|LCM",
        "STAT","CMPLX","DISTR","Pol|Ceil","Rec|Floor","COPY|PASTE","Ran#|RanInt","π|e","|PreAns","History"
    };
    static readonly string[] AltLabels={
        "","","","","","","","","","","","s|r","v|w","u|z","(",")","","≠|and","≤|or","≥|xor","False|¬","∈|∉",":",
        "v²|v³","Cross","Transpose","Trace","RowReduce","EiVectors","","","","constant","domain","","","","clustering","","random","","predicate","",""
    };
    static void Legend(Graphics g,int k,RectangleF r,bool alt,bool light){
        string words=(alt?AltLabels:Secondary)[k];
        if(words=="")return;
        var parts=words.Split('|');
        float mid=r.X+r.Width/2,y=r.Y-24;
        Color gold=light?Rgb(0x86520e):Gold,violet=light?Rgb(0x59317e):Violet;
        float max=r.Width+7;
        if(!alt&&k==16)parts=new[]{"|■|","c"};
        if(!alt&&k==31){
            Label(g,"MATRIX",mid-23,y,31,max-54,gold);
            for(int j=0;j<2;j++)for(int i=0;i<2;i++)Block(g,new RectangleF(mid+51+i*17,y-12+j*15,11,11),2,violet);
            return;
        }
        if(!alt&&(k==12||k==13)){
            float dx=k==13?-32:0;
            Label(g,k==12?"10":"e",mid+dx-7,y+3,30,43,gold);
            Slot(g,mid+dx+(k==12?19:11),y-6,12,gold);
            if(k==13)Label(g,"t",mid+40,y,31,25,violet);
            return;
        }
        if(!alt&&k==11){Label(g,"√",mid-3,y,32,24,gold,"Cambria");Slot(g,mid-19,y-6,10,gold);Slot(g,mid+13,y+2,13,gold);return;}
        if(!alt&&k==10){
            Slot(g,mid-46,y+2,14,gold);Label(g,"3",mid-27,y-5,21,15,gold);
            Slot(g,mid+40,y+3,14,violet);Line(g,violet,2.5f,mid+30,y-11,mid+50,y-11);return;
        }
        if(!alt&&k==24){
            for(int j=0;j<2;j++){
                float u=mid-61+j*68;
                Slot(g,u,y-9,8,gold);Slot(g,u,y+9,8,gold);Line(g,gold,2,u-9,y,u+9,y);
            }
            Label(g,"→",mid-36,y,30,27,gold);Slot(g,mid-12,y,11,gold);
            Label(g,"y",mid+49,y,31,28,violet);return;
        }
        if(!alt&&k==8){
            Slot(g,mid-55,y,10,gold);Slot(g,mid-35,y-9,8,gold);Slot(g,mid-35,y+9,8,gold);
            Line(g,gold,2.5f,mid-44,y,mid-26,y);Label(g,"÷R",mid+39,y,31,51,violet);return;
        }
        if(parts.Length==1){Label(g,parts[0],mid,y,31,max,gold);return;}
        if(parts[0].Length==0){Label(g,parts[1],mid,y,31,max,violet);return;}
        float ratio=(float)parts[0].Length/(parts[0].Length+parts[1].Length);
        ratio=Math.Min(.77f,Math.Max(.29f,ratio));
        float left=max*ratio,right=max-left;
        Label(g,parts[0],mid-right/2,y,31,left-6,gold);
        Label(g,parts[1],mid+left/2,y,31,right-6,violet);
    }

    static void Slot(Graphics g,float x,float y,float w,Color c){
        Block(g,new RectangleF(x-w/2,y-w*.675f,w,w*1.35f),w*.14f,c);
    }
    static void Caption(Graphics g,int k,RectangleF r,bool alt,bool big,Color c){
        float x=r.X+r.Width/2,y=r.Y+r.Height/2;
        string t=(alt?Second:Keys)[k];
        float width=r.Width-19;
        if((!alt&&k==29)||(alt&&k==30)){
            Polygon(g,c,x-34,y,x-16,y-23,x+30,y-23,x+30,y+23,x-16,y+23);
            Color mark=c==Ink?Rgb(0xfa9955):Ink;
            Line(g,mark,5,x-7,y-10,x+13,y+10);Line(g,mark,5,x-7,y+10,x+13,y-10);
            return;
        }
        if(alt){
            if(k==29){Icon(g,7,x,y,52,c);return;}
            if(k==9){Label(g,"∫",x-48,y,68,29,c,"Cambria");Slot(g,x-11,y,23,c);Label(g,"dx",x+34,y,42,58,c);return;}
            if(k==10){Label(g,"d",x-17,y-20,32,45,c);Line(g,c,3,x-44,y,x+9,y);Label(g,"dx",x-17,y+20,32,47,c);Slot(g,x+37,y,22,c);return;}
            if(k>4){Label(g,t,x,y,k==31?60:t.Contains("\n")?35:big?47:k<9?34:45,width,c);return;}
        }else switch(k){
        case 6:Slot(g,x-21,y+10,27,c);Label(g,"−1",x+24,y-15,39,57,c);return;
        case 7:Label(g,"Log",x-33,y,41,70,c);Slot(g,x+22,y+17,16,c);Slot(g,x+49,y-6,21,c);return;
        case 8:Slot(g,x,y-23,21,c);Slot(g,x,y+23,21,c);Line(g,c,3.8f,x-19,y,x+19,y);return;
        case 9:Line(g,c,5,x-38,y+1,x-29,y-2,x-19,y+27,x-5,y-28,x+40,y-28);Slot(g,x+18,y+5,25,c);return;
        case 10:Slot(g,x-14,y+10,29,c);Label(g,"2",x+19,y-17,39,33,c);return;
        case 11:Slot(g,x-17,y+10,28,c);Slot(g,x+20,y-15,23,c);return;
        case 34:Line(g,c,7,x-15,y-15,x+15,y+15);Line(g,c,7,x-15,y+15,x+15,y-15);return;
        case 35:Line(g,c,7,x-20,y,x+20,y);Dot(g,c,x,y-17,4.5f);Dot(g,c,x,y+17,4.5f);return;
        case 39:Line(g,c,7,x-20,y,x+20,y);Line(g,c,7,x,y-20,x,y+20);return;
        case 40:Line(g,c,7,x-20,y,x+20,y);return;
        case 42:Dot(g,c,x,y+19,6);return;
        case 45:Line(g,c,7,x-20,y-8,x+20,y-8);Line(g,c,7,x-20,y+8,x+20,y+8);return;
        }
        bool ordinal=alt?k==4:k==3;
        Label(g,t,x,y,big?k==43||k==44?62:70:k==24?41:45,width,c,ordinal?"Segoe UI":"Segoe UI Semibold",ordinal?FontStyle.Italic:FontStyle.Regular);
    }
    // Converter cells follow the same order as unitCalc. Negative entries
    // have converter-specific captions instead of a primary keypad legend.
    static readonly int[] ConverterKeys={
        6,-1,-1,29,30, 8,11,9,10,-1, 22,23,-1,-1,7,
        26,27,28,35, 31,32,33,34, 36,37,38,40, -1,41,42,39, -1,43,44,45
    };
    public static void ConverterKey(Graphics g,RectangleF cell,int index,bool over,bool down){
        var saved=g.Save();
        g.TranslateTransform(cell.X+cell.Width/2,cell.Y+cell.Height/2);
        g.ScaleTransform(1/2.7f,1/2.7f);
        bool big=index>=15,erase=index==3||index==4;
        Color c=erase?Ink:White;
        float w=cell.Width*2.7f-26,h=cell.Height*2.7f-37;
        var r=new RectangleF(-w/2,-h/2,w,h);
        KeySurface(g,r,24,erase?Rgb(0xf49451):big?Rgb(0x2a2e36):Rgb(0x504d59),erase);
        if(over)Block(g,r,24,down?BlackAt(61):WhiteAt(29));
        if(!big)g.ScaleTransform(1.12f,1.12f);
        switch(index){
            case 1:case 2:Icon(g,index+8,0,0,55,c);break;
            case 9:Slot(g,0,0,26,c);Line(g,c,4,-27,-26,-27,26);Line(g,c,4,27,-26,27,26);break;
            case 12:Slot(g,-40,-22,17,c);Caption(g,9,r,false,false,c);break;
            case 13:Slot(g,-10,0,26,c);Label(g,"!",21,0,53,25,c);break;
            case 27:case 31:Label(g,index==27?"%":"ALL",0,0,65,w-20,c);break;
            default:Caption(g,ConverterKeys[index],r,false,big,c);break;
        }
        g.Restore(saved);
    }
    public static void Feedback(Graphics g,int index,bool down,Rectangle[] boxes,bool pocket,float strength=1){
        if(index<0||strength<=0)return;
        Color feedback=down?BlackAt((int)(64*strength)):WhiteAt(29);
        if(index>=70&&index<=74){
            if(index==74){Dot(g,WhiteAt(down?(int)(97*strength):47),540,764.5f,28.5f);return;}
            var snap=g.Save();
            using(var border=Round(new RectangleF(369,640,342,249),77))
            using(var hole=new GraphicsPath()){
                g.SetClip(border,CombineMode.Intersect);
                hole.AddEllipse(511.5f,736,57,57);g.SetClip(hole,CombineMode.Exclude);
                bool left=index==70,right=index==71,up=index==72;
                Polygon(g,down?BlackAt((int)(112*strength)):BlackAt(51),540,764.5f,right?711:369,index==73?889:640,left?369:711,up?640:889);
            }
            g.Restore(snap);return;
        }
        int i=index>=106?index-45:index;
        if(i>=boxes.Length||i>=56&&i<61||index==75||index==76)return;
        var r=Cap(boxes[i],i);
        if(pocket&&i>=46&&i<=55)r.Y+=682;
        if(i>=48&&i<=52)r=new RectangleF(r.X+(r.Width-74)/2,r.Y+1,74,74);
        float radius=i>=46&&i<=55?38:r.Height>110?24:21;
        Block(g,r,radius,feedback);
        if(down){
            Edge(g,Expand(r,-2),radius-2,4,BlackAt((int)(109*strength)));
            var saved=g.Save();
            g.SetClip(new RectangleF(r.X,r.Y,r.Width,r.Height*.38f),CombineMode.Intersect);
            Edge(g,Expand(r,-5),radius-4,6,BlackAt((int)(60*strength)));
            g.Restore(saved);
        }
    }
}
