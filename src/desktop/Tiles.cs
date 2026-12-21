using System;
using System.IO;
using System.Reflection;
using System.Drawing;
using System.Linq;

internal sealed partial class NativePad {
    const int Joy=56;
    Rectangle[] boxes;
    Bitmap surface,sample;
    string signature="",sampleId="";
    void ReadArt(){
        using(var art=new BinaryReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("keypad.bin"))){
            boxes=new Rectangle[art.ReadInt32()];
            for(int i=0;i<boxes.Length;i++)
                boxes[i]=new Rectangle(art.ReadInt16(),art.ReadInt16(),art.ReadInt16(),art.ReadInt16());
        }
    }
    void ReleaseSurface(){if(surface!=null)surface.Dispose();if(sample!=null)sample.Dispose();surface=sample=null;}
    void Fill(Graphics g,RectangleF r,Color c,float radius=0){
        if(r.Width<=0||r.Height<=0)return;
        using(var brush=new SolidBrush(c)){
            if(radius<=0)g.FillRectangle(brush,r);
            else using(var p=Finish.Round(r,radius))g.FillPath(brush,p);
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
        int extra=demo?13:18;
        Color[] colors=a.Length>=extra+8?a.Skip(extra).Take(7).Select(C).ToArray():null;
        return Finish.Draw(w,h,boxes,second,pocket,demo,state[4],I(a[offset])==0?Finish.Lcd:C(a[offset+1]),
            I(a[offset]),I(a[offset+3]),a[offset+4]=="1",a[offset+5]=="1",I(a[offset+6]),colors,colors==null?0:I(a[extra+7]));
    }
    void Sample(Graphics g,RectangleF r,string[] a){
        int width=Math.Max(1,Px(r.Width));
        string key=String.Join("|",a.Skip(6));
        if(sampleId!=key||sample==null||(!resizing&&sample.Width!=width)){
            if(sample!=null)sample.Dispose();
            sample=Compose(width,Px(r.Height),a,6,false,false,true);sampleId=key;
        }
        if(resizing)g.DrawImage(sample,r);
        else{
            var saved=g.Save();g.ResetTransform();
            g.DrawImageUnscaled(sample,Px(r.X),Px(r.Y));g.Restore(saved);
        }
        TextAt(g,"S     A     RCL     NORM     MATH     FRAC",new RectangleF(r.X+6,r.Y,r.Width-12,11),7,a[10]=="1"?C("#514f59"):Color.Silver);
        TextAt(g,"√2 / 2 + √(2 + √(2 + √2))",new RectangleF(r.X+10,r.Y+18,r.Width-20,24),13,C(a[8]));
        TextAt(g,"2.697476235",new RectangleF(r.Right-96,r.Y+42,84,22),13,C(a[8]),true);
    }
    void Keypad(Graphics g){
        bool second=state[1]=="1",pocket=state[2]=="1";
        string id=String.Join("|",state.Take(7).Concat(new[]{state[9]}).Concat(state.Skip(18)).Where((t,i)=>i!=3));
        int w=Math.Max(1,Math.Min(1300,Width)),h=w==Width?Height:Math.Max(1,(int)(w*2094/1080f));
        if(surface==null||id!=signature||(!resizing&&(surface.Width!=w||surface.Height!=h))){
            if(surface!=null)surface.Dispose();
            surface=Compose(w,h,state,9,second,pocket,false);signature=id;
        }
        var snap=g.Save();g.ResetTransform();
        if(surface.Size==ClientSize)g.DrawImageUnscaled(surface,0,0);
        else g.DrawImage(surface,ClientRectangle);
        g.ScaleTransform(Width/1080f,Height/2094f);
        Finish.Status(g,I(state[3]),I(state[6]),state[5],state[13]=="1");
        if(page<0&&pressed<0)Finish.Feedback(g,motion.Released,true,boxes,pocket,motion.Strength);
        if(page<0)Finish.Feedback(g,pressed>=0?pressed:hover,pressed>=0,boxes,pocket);
        g.Restore(snap);
        if(page>=0)return;
        for(int j=0;j<=105;j++){
            if(!Active(j,second,pocket,false)||j==53||j==105)continue;
            int key=j<61?j:j+45;
            var r=TileRect(j,pocket);Mark(r,key,j==Joy?"joy":"key");
        }
    }
}
