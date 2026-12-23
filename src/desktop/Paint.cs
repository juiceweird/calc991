using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Linq;
using System.Windows.Forms;
internal sealed partial class NativePad {
    Font Face(string family,float size){
        size=Math.Max(5,Math.Min(126,(float)Math.Round(size*2)/2));if(family==""||family=="Cambria Math")family="Cambria";
        string key=family+F(size);Font f;
        if(!fonts.TryGetValue(key,out f))fonts[key]=f=new Font(family,size,FontStyle.Regular,GraphicsUnit.Pixel);
        return f;
    }
    static Color C(string hex){
        if(hex=="white")return Color.White;
        if(hex=="black")return Color.Black;
        if(hex.Length==4&&hex[0]=='#')hex="#"+hex[1]+hex[1]+hex[2]+hex[2]+hex[3]+hex[3];
        if(hex.Length<7||hex[0]!='#')return Color.Gainsboro;
        int rgb;if(!int.TryParse(hex.Substring(1,6),System.Globalization.NumberStyles.HexNumber,US,out rgb))return Color.Gainsboro;
        return Color.FromArgb(hex.Length==9?Convert.ToInt32(hex.Substring(7),16):255,Color.FromArgb(rgb));
    }
    void TextAt(Graphics g,string s,RectangleF rect,float size,Color c,bool center=false,string family="Segoe UI",bool wrap=false){
        if(s.Length==0||rect.Width<=0||rect.Height<=0)return;
        using(var fmt=new StringFormat(StringFormat.GenericTypographic))
        using(var b=new SolidBrush(c)){
            fmt.LineAlignment=StringAlignment.Center;fmt.Alignment=center?StringAlignment.Center:StringAlignment.Near;fmt.Trimming=StringTrimming.EllipsisCharacter;
            if(!wrap)fmt.FormatFlags|=StringFormatFlags.NoWrap;
            if(!wrap&&s.Length>2&&s.Length*size*.72f>rect.Width){
                float measured=g.MeasureString(s,Face(family,size),10000,fmt).Width;
                if(measured>rect.Width)size=Math.Max(Math.Min(9,size),size*(rect.Width-1)/measured);
            }
            g.DrawString(s,Face(family,size),b,rect,fmt);
        }
    }
    void Rule(Graphics g,Color c,float width,float x,float y,float end,float bottom){
        using(var pen=new Pen(c,width))g.DrawLine(pen,x,y,end,bottom);
    }
    void Display(Graphics g){
        Color color=C(state[11]);float f=N(state[7]);string font=state[8];
        float origin=12,top=22,height=f*1.5f;
        var clip=g.Save();g.SetClip(new RectangleF(9,17,365,state[2]=="1"?412:172));
        int formula=Array.FindIndex(ops,a=>a[0]=="formula");
        float typeset=formula<0?0:DrawFormula(g,ops,formula,new RectangleF(12,top,356,76),color,f*1.2f,false);
        if(typeset>0){
            height=Math.Max(height,typeset+4);
            if(page<0)Mark(new RectangleF(10,top,360,height),state[16].Length,"glyph");
        }else{
        foreach(var a in ops)if(a[0]=="glyph"&&(a[7]=="caret"||a[7]=="sel"))origin=Math.Min(10,371-N(a[1])-N(a[3]));
        foreach(var a in ops){
            if(a[0]=="raw"){
                int caret=I(a[2]);float x=10;
                using(var fmt=new StringFormat(StringFormat.GenericTypographic)){
                    var face=Face(font,f);
                    Func<string,float> measure=z=>z.Length==0?0:g.MeasureString(z,face,10000,fmt).Width;
                    float cx=measure(a[1].Substring(0,caret<0?a[1].Length:Math.Min(caret,a[1].Length)));
                    x=Math.Min(10,371-cx);
                    if(caret>=0&&I(a[3])>caret)Fill(g,new RectangleF(x+cx,top,measure(a[1].Substring(caret,I(a[3])-caret)),f*1.2f),Color.LightBlue);
                    using(var b=new SolidBrush(color))g.DrawString(a[1],face,b,x,top,fmt);
                    if(caret>=0)Rule(g,C("#7954cf"),1.25f,x+cx,top,x+cx,top+f*1.2f);
                    if(page<0){
                        float pos=x;
                        for(int j=0;j<a[1].Length;j++){
                            float w=measure(a[1][j].ToString());Mark(new RectangleF(pos,top,w,f*1.3f),j,"glyph");pos+=w;
                        }
                    }
                }
            }else if(a[0]=="paren"){
                float x=origin+N(a[1]),y=top+N(a[2]),w=N(a[3]),h=Math.Min(N(a[4]),30);
                height=Math.Max(height,y+h-top);
                Parenthesis(g,x,y,w,h,a[5]=="(",a[7]=="match"?C("#8051ff"):color);
                if(page<0&&I(a[6])>=0)Mark(new RectangleF(x,y,w,h),I(a[6]),"glyph");
            }else if(a[0]=="glyph"){
                float x=origin+N(a[1]),y=top+N(a[2]),w=N(a[3]),fs=N(a[4]);var r=new RectangleF(x,y,w,fs*1.3f);height=Math.Max(height,r.Bottom-top);
                if(a[7]=="caret")Rule(g,C("#8252ea"),1,x,y,x,r.Bottom);
                else{
                    if(a[7]=="sel")Fill(g,r,Color.FromArgb(95,139,97,255),1);
                    if(a[7]=="box"||a[5]=="□"){
                        using(var pen=new Pen(a[7]=="sel"?C("#8455d9"):color,1))g.DrawRectangle(pen,x+1,y+fs*.16f,w-2,fs*.95f);
                    }else TextAt(g,a[5],new RectangleF(x-3,y-2,w+6,fs*1.7f),fs,a[7]=="match"?C("#8051ff"):color,true,font);
                }
                if(I(a[6])>=0&&page<0)Mark(r,I(a[6]),"glyph");
            }else if(a[0]=="line")Rule(g,color,1,origin+N(a[1]),top+N(a[2]),origin+N(a[1])+N(a[3]),top+N(a[2]));
            else if(a[0]=="radical"){
                float x=origin+N(a[1]),y=top+N(a[2]),w=N(a[3]),h=N(a[4]),u=N(a[5]);
                using(var pen=new Pen(color,1.1f))g.DrawLines(pen,new[]{new PointF(x,y+h*.6f),new PointF(x+u*.2f,y+h*.55f),new PointF(x+u*.44f,y+h),new PointF(x+u*.7f,y+1),new PointF(x+w,y+1)});
            }
        }
        }
        g.Restore(clip);
        Finish.Icon(g,19,380,32,16,Color.FromArgb(176,color));
        if(page<0)Mark(new RectangleF(365,18,27,26),75,"key");
        var t=ops.First(a=>a[0]=="answer");
        if(t[1]==""&&t[2]=="")return;
        float ry=top+height+4;
        Finish.Icon(g,19,21,ry+9,16,Color.FromArgb(176,color));
        if(page<0)Mark(new RectangleF(9,ry,380,Math.Max(20,186-ry)),76,"key");
        int result=Array.FindIndex(ops,a=>a[0]=="matrixResult");
        if(result>=0&&DrawFormula(g,ops,result,new RectangleF(32,ry,354,186-ry),color,f*1.1f,true)>0)return;
        if(t[2].Length>0){
            float w=Math.Max(t[2].Length,t[3].Length)*f*.64f+5;
            TextAt(g,t[2],new RectangleF(388-w,ry,w,f*1.45f),f,color,true,font);
            ry+=f*1.45f;Rule(g,color,1,388-w,ry,388,ry);
            TextAt(g,t[3],new RectangleF(388-w,ry,w,f*1.45f),f,color,true,font);ry+=f*1.55f;
        }
        using(var fmt=new StringFormat(StringFormat.GenericTypographic)){fmt.Alignment=StringAlignment.Far;
            using(var b=new SolidBrush(t[1]==""?Color.DimGray:color))
                g.DrawString(t[1]==""?t[4]:t[1],Face(font,f),b,new RectangleF(28,ry,360,Math.Max(f*1.5f,190-ry)),fmt);
        }
    }
    void GraphPart(Graphics g,string[] a){
        switch(a[0]){
        case "path":case "poly":
            string[] s=a[3].Split(' ');List<PointF> pts=new List<PointF>();
            using(var pen=new Pen(C(a[1]),Math.Max(.6f,N(a[2])))){
                for(int j=0;j+2<s.Length;j+=3){
                    if(s[j]=="M"){if(pts.Count>1)g.DrawLines(pen,pts.ToArray());pts.Clear();}
                    pts.Add(new PointF(N(s[j+1])/10,56+N(s[j+2])/10));
                }
                if(a[0]=="poly"&&pts.Count>2){using(var b=new SolidBrush(pen.Color))g.FillPolygon(b,pts.ToArray());}
                else if(pts.Count>1)g.DrawLines(pen,pts.ToArray());
            }break;
        case "label":TextAt(g,a[1],new RectangleF(N(a[2]),N(a[3])+41,90,18),13,C("#e4e8f0"));break;
        case "pixel":Fill(g,new RectangleF(N(a[2]),56+N(a[3]),N(a[4]),N(a[5])),C(a[1]));break;
        case "dot":float r=N(a[4]);Fill(g,new RectangleF(N(a[2])-r,N(a[3])+56-r,r*2,r*2),C(a[1]),r);break;
        }
    }
    void SaveChart(string path){
        using(var bmp=new Bitmap(800,plotHeight*2))
        using(var g=Graphics.FromImage(bmp)){
            g.Clear(C("#0f182a"));g.SmoothingMode=SmoothingMode.AntiAlias;
            g.ScaleTransform(2,2);g.TranslateTransform(0,-56);
            foreach(var a in scene)GraphPart(g,a);
            bmp.Save(path,ImageFormat.Png);
        }
    }

    void Panels(Graphics g){
        GraphicsState panel=null,stripState=null,chartState=null;
        float slide=0;string classes="";
        X0=Y0=0;
        foreach(string[] a in ops){
            Shift(a);
            switch(a[0]){
            case "panel":{
                classes=a[8];var card=new RectangleF(N(a[2]),N(a[3]),N(a[4]),N(a[5]));
                var outer=new RectangleF(0,0,400,776);
                Fill(g,outer,Color.FromArgb(161,4,5,10));Mark(outer,-2,"outside");Mark(card,-1,"empty");
                MenuFrame(g,card,classes);
                panel=g.Save();g.SetClip(new RectangleF(X0,clipTop,card.Width,card.Bottom-clipTop));
                int integral=Array.FindIndex(ops,v=>v[0]=="integralPreview");
                if(integral>=0)DrawFormula(g,ops,integral,new RectangleF(X0+18,Y0+4,340,58),Lilac,17,false);
                break;
            }
            case "endpanel":
                g.Restore(panel);clipTop=0;clipBottom=776;break;
            case "pane":Fill(g,new RectangleF(5,Y0-5,390,718-Y0),C("#272c37"),11);break;
            case "chart":Fill(g,new RectangleF(0,0,400,56),C("#21262b"));
                Fill(g,new RectangleF(0,721,400,55),C("#21262b"));
                chartState=g.Save();var area=new RectangleF(0,56,400,plotHeight);g.SetClip(area);Mark(area,-3,"chart");Plot(g);break;
            case "chartEnd":g.Restore(chartState);break;
            case "path":case "poly":case "pixel":case "dot":case "label":break;
            case "plotTabs":
                PlotButton(g,40,new RectangleF(55,10,88,33),"Math keys",a[1]=="1");
                PlotButton(g,41,new RectangleF(149,10,87,33),"Sliders",a[1]=="2");break;
            case "plotDock":PlotDock(g,a);break;
            case "strip":{
                int k=int.Parse(a[1]);var r=BoundsOf(a);float max=Math.Max(0,N(a[6])-r.Width);
                if(!strips.TryGetValue(k,out slide))strips[k]=slide=Math.Min(max,Math.Max(0,N(a[7])-r.Width/2));
                stripState=g.Save();g.SetClip(r,CombineMode.Intersect);Mark(r,k,"strip",max);X0-=slide;break;
            }
            case "endstrip":X0+=slide;g.Restore(stripState);break;
            case "heading":{
                var h=new RectangleF(N(a[1])+(a[6]=="1"?52:14),N(a[2]),N(a[3])-103,N(a[4]));
                TextAt(g,a[5],h,19,PanelInk,false,Strong);break;
            }
            case "fxCard":{
                var rect=BoundsOf(a);
                Finish.Fade(g,rect,14,C("#353145"),C("#262432"));
                Finish.Edge(g,rect,14,.8f,C("#4e4563"));
                rect.Inflate(-15,0);
                TextAt(g,"Converted amount",new RectangleF(rect.X,rect.Y+7,rect.Width,21),12,Lilac,false,Strong);
                TextAt(g,a[6],new RectangleF(rect.X,rect.Y+25,rect.Width,44),24,PanelInk,false,Strong);
                TextAt(g,a[7],new RectangleF(rect.X,rect.Y+67,rect.Width,25),13,Muted);
                break;
            }
            case "feed":if(live!=null)g.DrawImage(live,BoundsOf(a));break;
            case "cv":Fill(g,BoundsOf(a),Finish.Lcd,6);break;
            case "graphrow":var row=BoundsOf(a);Fill(g,row,Color.FromArgb(224,C("#21262b")));Fill(g,new RectangleF(row.Left+39,row.Top+10,17,19),C(a[6]),3);break;
            case "header":case "group":case "button":case "text":case "tab":case "sample":case "tile":case "ink":case "input":case "textarea":case "select":{
                int k=int.Parse(a[1]);var r=BoundsOf(a);string type=a[0];
                if(r.Bottom<clipTop||r.Y>=clipBottom)break;
                if(type=="group"){
                    Finish.Fade(g,r,14,C("#2b2e38"),C("#252831"));Finish.Edge(g,r,14,.8f,PanelEdge);
                    break;
                }
                if(type=="sample"){Sample(g,r,a);Mark(r,k,"sample");break;}
                if(type=="ink"){
                    Fill(g,r,Color.WhiteSmoke,7);Mark(r,k,"ink");
                    using(var pen=new Pen(Color.Black,2)){
                        foreach(var path in ink)if(path.Count>1)g.DrawLines(pen,path.Select(p=>new PointF(p.X+r.X,p.Y+r.Y)).ToArray());
                    }break;
                }
                if(type=="select"||type=="input"||type=="textarea"){if(a[12]!="cv"){
                        Fill(g,r,C(a[13]=="grow"?"#21262b":"#191c24"),8);
                        Control ctl;bool focused=editors.TryGetValue(k,out ctl)&&ctl.Focused;
                        Finish.Edge(g,r,8,focused?1.3f:.85f,focused?Lilac:C("#424652"));
                    }break;}
                if(type=="text"){
                    bool label=a.Length>11&&a[11].Contains("sectionLabel");
                    bool section=a[10]=="#b589ff";
                    TextAt(g,a[6],r,section?13:N(a[9]),section?Lilac:label?PanelInk:a[10]==""?C("#dce0eb"):C(a[10]),false,label||section?Strong:"Segoe UI",true);break;
                }
                var hit=r;hit.Intersect(new RectangleF(0,clipTop,400,clipBottom-clipTop));
                Mark(hit,k,"button");
                if(type=="tile"){Finish.ConverterKey(g,r,I(a[6])-178,k==hover||k==pressed,k==pressed);break;}
                bool over=k==hover||k==pressed;
                if(type=="header"){
                    if(over)Fill(g,r,Color.FromArgb(28,Color.White),20);
                    int ico=a[6]=="‹"?9:a[6]=="×"?8:a[6]=="⌕"?7:a[6]=="✎"?16:a[6]=="▤"?17:-1;
                    if(ico<0)TextAt(g,a[6],r,22,Lilac,true);
                    else Finish.Icon(g,ico,r.X+r.Width/2,r.Y+r.Height/2,ico>=16?17:22,PanelInk);
                    break;
                }
                MenuButton(g,r,a,classes,over,k==pressed);
                break;
            }}
        }
    }
    protected override void OnPaint(PaintEventArgs e){
        if(Width<2||Height<2)return;
        var g=e.Graphics;g.TextRenderingHint=System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;g.ScaleTransform(ScaleFactor,ScaleFactor);g.SmoothingMode=SmoothingMode.AntiAlias;
        targets.Clear();
        try{
            if(state!=null){
                if(page<0||!ops.Any(a=>a[0]=="panel"&&a[8].Contains("full"))){Keypad(g);Display(g);}
                if(page>=0){
                    Panels(g);
                    if(motion.Veil>0)Fill(g,new RectangleF(0,0,400,776),Color.FromArgb((int)(52*motion.Veil),10,10,18));
                }
            }
            string text=message!=""?message:ops.Where(a=>a[0]=="toast").Select(a=>a[1]).FirstOrDefault();
            if(!String.IsNullOrEmpty(text)){
                var r=new RectangleF(19,646,362,64);
                Fill(g,r,C("#121317"),14);r.Inflate(-9,0);TextAt(g,text,r,14,Color.White,true,"Segoe UI",true);
            }
        }catch(Exception error){LastError=error.ToString();g.ResetClip();TextAt(g,error.Message,new RectangleF(4,20,390,140),14,Color.OrangeRed,false,"Segoe UI",true);}
    }
}
