using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Linq;
using System.Windows.Forms;

internal sealed partial class NativePad {
    string[][] scene=new string[0][];
    Bitmap plotImage;
    int plotHeight=665;
    const int GraphKeys=500000;
    static readonly string[] MathKeys={
        "x","t","a","b","c","π","e","⌫",
        "sin","cos","tan","√","7","8","9","÷",
        "x²","xʸ","(",")","4","5","6","×",
        "ln","log","abs","^","1","2","3","−",
        "←","→",",","Clear","0",".","+","Done"
    };
    void UpdateScene(){
        int i=Array.FindIndex(ops,a=>a[0]=="chart");
        if(i>=0&&ops[i][1]=="0")return;
        plotHeight=i<0?665:I(ops[i][2]);
        if(plotImage!=null){plotImage.Dispose();plotImage=null;}
        scene=i<0?new string[0][]:ops.Skip(i+1).TakeWhile(a=>a[0]!="chartEnd").ToArray();
    }
    void Plot(Graphics g){
        int w=Math.Min(1250,Math.Max(20,Width));
        if(plotImage==null||(!resizing&&plotImage.Width!=w)){
            if(plotImage!=null)plotImage.Dispose();
            plotImage=new Bitmap(w,(int)Math.Ceiling(w*plotHeight/400f),PixelFormat.Format32bppPArgb);
            using(var p=Graphics.FromImage(plotImage)){
                p.Clear(C("#0f182a"));p.SmoothingMode=SmoothingMode.AntiAlias;
                p.TextRenderingHint=System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
                p.ScaleTransform(w/400f,w/400f);p.TranslateTransform(0,-56);
                foreach(var item in scene)GraphPart(p,item);
            }
        }
        if(w==Width&&plotImage.Width==w){
            var save=g.Save();g.ResetTransform();g.DrawImageUnscaled(plotImage,0,Px(56));g.Restore(save);
        }else g.DrawImage(plotImage,new RectangleF(0,56,400,plotHeight));
    }
    void PlotButton(Graphics g,int id,RectangleF r,string title,bool selected,bool function=false){
        int k=GraphKeys+id;
        Color fill=selected?Lilac:pressed==k?C("#51436a"):hover==k?C("#474661"):function?C("#333955"):C("#2b303e");
        Fill(g,r,fill,7);
        Finish.Edge(g,r,7,.7f,Color.FromArgb(24,Color.White));
        TextAt(g,title,r,title.Length>3?12:title.Length>1?13:16,selected?C("#191327"):function?Lilac:PanelInk,true,Strong);
        Mark(r,k,"plotKey");
    }
    void PlotDock(Graphics g,string[] args){
        int mode=I(args[1]);
        float y=mode==1?490:513;
        var panel=new RectangleF(5,y,390,717-y);
        Fill(g,panel,C("#191d29"),14);Finish.Edge(g,panel,14,.8f,PanelEdge);
        Mark(panel,-1,"empty");
        if(mode==1){
            for(int i=0;i<MathKeys.Length;i++){
                var rect=new RectangleF(12+(i%8)*47.5f,y+8+i/8*43,44,39);
                PlotButton(g,i,rect,MathKeys[i],i==39,i<8||i%8<4);
            }
            return;
        }
        TextAt(g,"Try  a·x² + b·x + c",new RectangleF(20,y+6,250,30),13,PanelInk,false,Strong);
        PlotButton(g,42,new RectangleF(313,y+7,68,26),"Reset",false);
        for(int i=0;i<3;i++){
            float mid=y+58+i*50,v=N(args[i+2]),x=52+Math.Max(0,Math.Min(20,v+10))*13;
            Color ink=i==0?Lilac:i==1?C("#87d8c6"):C("#ffbf7e");
            TextAt(g,"abc"[i].ToString(),new RectangleF(15,mid-16,27,32),18,ink,true,"Cambria");
            Finish.Line(g,PanelEdge,5,52,mid,312,mid);
            if(x>52)Finish.Line(g,ink,4,52,mid,x,mid);
            Finish.Line(g,Muted,1,182,mid-5,182,mid+5);
            Finish.Dot(g,ink,x,mid,8);Finish.Dot(g,PanelInk,x,mid,3);
            TextAt(g,F(v),new RectangleF(320,mid-14,60,28),14,PanelInk,true,Strong);
            Mark(new RectangleF(40,mid-20,285,40),GraphKeys+50+i,"plotSlider");
        }
    }
    int lastSlide=int.MinValue;
    void SlideGraph(float x,bool final){
        int step=Math.Min(100,Math.Max(-100,(int)Math.Round((x-182)/1.3f)));
        if(!final&&lastSlide==step)return;
        lastSlide=final?int.MinValue:step;
        Call("plotControl",Q("slide")+","+(held.key-GraphKeys-50)+","+F(step*.1f)+","+(final?"true":"false"));
    }
    int selStart=-1,selEnd=-1;
    void GrabGraphSelection(){
        selStart=selEnd=-1;
        foreach(var c in editors.Values){
            var box=c as TextBox;
            if(box!=null&&box.Focused){selStart=box.SelectionStart;selEnd=selStart+box.SelectionLength;break;}
        }
    }
    void PressPlot(int id){
        if(id==42){Call("plotControl",Q("reset"));return;}
        if(id>=39){Call("plotControl",Q("tab")+","+(id==41?2:1));return;}
        Call("plotControl",Q("edit")+","+Q(MathKeys[id])+","+selStart+","+selEnd);
    }
}
