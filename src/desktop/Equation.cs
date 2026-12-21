using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Linq;
using System.Windows.Forms;

internal sealed partial class NativePad {
    // Stretch the stroke along the full row while keeping the ends narrow.
    void Parenthesis(Graphics g,float x,float y,float w,float h,bool left,Color color){
        float outside=x+w*(left?.18f:.82f),inside=x+w*(left?.84f:.16f);
        using(var pen=new Pen(color,Math.Max(.9f,w*.151f))){
            pen.StartCap=pen.EndCap=LineCap.Round;
            using(var line=new GraphicsPath()){
                line.AddBezier(inside,y+h*.04f,outside,y+h*.16f,outside,y+h*.35f,outside,y+h*.5f);
                line.AddBezier(outside,y+h*.5f,outside,y+h*.65f,outside,y+h*.84f,inside,y+h*.96f);
                g.DrawPath(pen,line);
            }
        }
    }
    bool mathReady;
    void LoadMath(){
        if(mathReady)return;
        js.Load("math.js");mathReady=true;
    }
    // Use the same display list for clipboard images and completed expressions.
    float DrawFormula(Graphics g,string[][] items,int start,RectangleF area,Color ink,float em,bool right){
        string[] head=items[start];
        float width=N(head[1]),above=N(head[2]),height=above+N(head[3]);
        if(width<=0||height<=0)return 0;
        float scale=Math.Min(em,Math.Min(area.Width/width,area.Height/height));
        if(scale<5)return 0;
        float x=area.X+(right?area.Width-scale*width:0),y=area.Y+above*scale;
        for(int i=start+1;i<items.Length;i++){
            var a=items[i];if(a[0]=="endpaper")break;
            float px=x+scale*N(a[1]),py=y+scale*N(a[2]);
            if(a[0]=="bracket")Parenthesis(g,px,py,scale*N(a[3]),scale*N(a[4]),a[5]=="(",ink);
            if(a[0]=="rule")Rule(g,ink,Math.Max(.85f,scale*.055f),px,py,x+scale*N(a[3]),y+scale*N(a[4]));
            if(a[0]=="word"){
                float f=scale*N(a[4]);
                TextAt(g,a[5],new RectangleF(px-f*.12f,py-f*.82f,scale*N(a[3])+f*.24f,f*1.64f),f,ink,true,state[8]);
            }
        }
        return height*scale;
    }
    internal Bitmap EquationImage(){
        LoadMath();
        string data=js.Eval("exportPaper()");
        if(data=="")throw new InvalidOperationException("Complete a supported expression first.");
        var items=data.Split('\n').Select(l=>l.Split('\t').Select(Decode).ToArray()).ToArray();
        var a=items[0];float w=N(a[1]),h=N(a[2])+N(a[3]);
        float unit=Math.Min(52,Math.Min(3000/w,1450/h));
        if(unit<9)throw new InvalidOperationException("Expression too long for an image. Copy as text instead.");
        var bmp=new Bitmap((int)Math.Ceiling(w*unit)+64,(int)Math.Ceiling(h*unit)+64,PixelFormat.Format24bppRgb);
        try{
            using(var g=Graphics.FromImage(bmp)){
                g.Clear(Color.White);g.SmoothingMode=SmoothingMode.AntiAlias;
                g.TextRenderingHint=System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
                DrawFormula(g,items,0,new RectangleF(32,32,bmp.Width-64,bmp.Height-64),Finish.LcdInk,unit,false);
            }
            return bmp;
        }catch{bmp.Dispose();throw;}
    }
    public void Desktop(int id){
        Cancel(-1);
        try{
            if(id<3||id>5){Call("desktop",id.ToString());return;}
            if(id==5){using(var image=EquationImage())Clipboard.SetImage(image);}
            else{
                if(id==4)LoadMath();
                string t=js.Eval(id==3?"expressionSource()":"equationTex()");
                if(t.Length==0)throw new InvalidOperationException("Enter an expression first.");
                Clipboard.SetText(t);
            }
            message=id==5?"Equation image copied":id==4?"LaTeX copied":"Expression copied";
        }catch(Exception ex){message=ex.Message;}
        errorClock.Stop();errorClock.Start();Invalidate();
    }
}
