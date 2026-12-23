using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

internal sealed partial class NativePad {
    static readonly Color PanelInk=C("#f2f2f8"), Muted=C("#b9bccb"), Lilac=C("#c4a6ff"), PanelEdge=C("#3a3e4a");
    const string Strong="Segoe UI Semibold";
    void MenuFrame(Graphics g,RectangleF card,string classes){
        bool full=classes.Contains("full"),drawer=classes.Contains("drawer");
        bool modal=!full&&!drawer;
        float rad=classes.Contains("expressionMenu")?10:modal?16:0;
        if(modal){
            RectangleF shadow=card;shadow.Offset(0,4);shadow.Inflate(2,2);
            Fill(g,shadow,Color.FromArgb(66,0,0,0),rad+2);
        }
        Finish.Fade(g,card,rad,chart?C("#0f182a"):C("#20222b"),chart?C("#0f182a"):C("#15171e"));
        if(modal)Finish.Edge(g,card,rad,.9f,C("#484956"));
        if(drawer)Rule(g,PanelEdge,.8f,card.Right,0,card.Right,card.Bottom);
        if(!drawer&&!chart&&clipTop>card.Top){
            Rule(g,PanelEdge,.7f,card.X+12,clipTop-1,card.Right-12,clipTop-1);
        }
    }
    void MenuTools(Graphics g,RectangleF r,string caption,bool bottom){
        string text=caption.Substring(1).Trim();
        int id;
        switch(text){
            case "Features":id=15;break;
            case "Sound":id=12;break;
            case "History":case "Calc":id=11;break;
            case "Share":id=13;break;
            case "Help":id=14;break;
            case "Zoom":id=7;break;
            case "Tools":id=15;break;
            default:id=0;break;
        }
        if(bottom){
            Finish.Icon(g,id,r.Left+18,r.Top+r.Height/2,17,Lilac);
            TextAt(g,text,new RectangleF(r.Left+31,r.Top,r.Width-32,r.Height),13,PanelInk,false,Strong);
        }else{
            Finish.Icon(g,id,r.Left+r.Width/2,r.Top+14,20,Lilac);
            TextAt(g,text,new RectangleF(r.Left,r.Top+26,r.Width,20),10.5f,PanelInk,true,Strong);
        }
    }
    void MenuItem(Graphics g,RectangleF r,string text,int icon,bool over){
        float y=r.Top+r.Height/2;
        var accent=icon>=9?C("#b3c8f8"):icon>=5?C("#92d4ca"):Lilac;
        Color plate=Color.FromArgb(over?42:22,accent);
        Fill(g,new RectangleF(r.X+1,y-15,30,30),plate,9);
        Finish.Icon(g,icon==9?40:icon==10?39:30+icon,r.X+16,y,19,accent);
        var title=new RectangleF(r.X+42,r.Y,r.Width-62,r.Height);
        if(icon==2){
            text=text.Replace("NEW","").Trim();
            var badge=new RectangleF(r.Right-58,y-8,35,16);
            Fill(g,badge,Color.FromArgb(36,Lilac),6);
            TextAt(g,"NEW",badge,9,Lilac,true,Strong);
            title.Width-=41;
        }
        TextAt(g,text,title,14,PanelInk,false,"Segoe UI");
        Finish.Icon(g,10,r.Right-8,y,13,C("#898e9f"));
    }
    void ExpressionAction(Graphics g,RectangleF row,string title,string action,float size,bool over,bool down){
        float x=row.Left+15,y=row.Top+row.Height/2;
        if(over)Fill(g,row,Color.FromArgb(down?54:29,Lilac),6);
        // At compact window widths, trade redundant words for legible labels.
        float font=Math.Min(17f,Math.Max(size,11.5f/ScaleFactor));
        bool small=font>13;
        int icon;
        switch(action){
            case "expr-details":icon=3;if(small)title="Expression details";break;
            case "expr-paste":icon=44;break;
            case "expr-image":icon=6;break;
            case "expr-copy":icon=17;break;
            case "expr-latex":icon=45;break;
            case "expr-share":icon=13;break;
            case "expr-function":icon=16;if(small)title="Create function";break;
            case "expr-currency":icon=38;if(small)title="Currency converter";break;
            case "expr-units":icon=37;if(small)title="Unit converter";break;
            default:icon=-1;break;
        }
        if(icon>=0)Finish.Icon(g,icon,x,y,font+2.5f,Lilac);
        bool opens=action=="expr-details"||action=="expr-function"||action=="expr-currency"||action=="expr-units";
        if(opens)Finish.Icon(g,10,row.Right-10,y,12,Muted);
        TextAt(g,title,new RectangleF(row.Left+30,row.Top,row.Width-(opens?49:38),row.Height),font,PanelInk,false,"Segoe UI");
    }
    void MenuButton(Graphics g,RectangleF r,string[] a,string classes,bool over,bool down){
        string title=a[6],sub=a[7],cls=a.Length>11?a[11]:"",bg=a[10];
        if(classes.Contains("expressionMenu")){
            ExpressionAction(g,r,title,cls,N(a[9]),over,down);
            return;
        }
        int image=I(a[8]);
        bool tab=a[0]=="tab",chosen=bg=="#ac83ef"||tab&&bg!="",seg=cls.Contains("segChild");
        bool drawer=classes.Contains("drawer"),category=cls.Contains("category");
        bool flat=tab||drawer&&!seg||classes.Contains("modes")||chart&&r.Height<=41||cls.Contains("item")||cls.Contains("matrixLine");
        bool round=cls.Contains("round");
        if(chart&&cls.Contains("add")&&title.Contains("Add function")){
            Fill(g,r,over?C("#424657"):C("#282e3f"),12);
            Finish.Edge(g,r,12,.8f,C("#464d61"));
            float x=r.X+17,y=r.Y+r.Height/2;
            Finish.Line(g,Lilac,1.7f,x-5,y,x+5,y);Finish.Line(g,Lilac,1.7f,x,y-5,x,y+5);
            r.X+=29;r.Width-=30;
            TextAt(g,"Add function",r,13,PanelInk,false,Strong);
            return;
        }
        float radius=round?18:seg?8:category?13:9;
        var fg=tab?(chosen?Lilac:Muted):chosen||bg=="#2cc798"||bg=="#ffb229"?C("#1b102c"):PanelInk;
        if(cls.Contains("swatch")){
            var color=C(bg);
            Fill(g,r,C("#313541"),9);
            var chip=new RectangleF(r.X+10,r.Y+12,28,28);
            Fill(g,chip,color,8);Finish.Edge(g,chip,8,1,Color.FromArgb(90,Color.White));
            TextAt(g,title,new RectangleF(r.X+48,r.Y,r.Width-52,r.Height),14,PanelInk,false,Strong);
            if(over)Finish.Edge(g,r,9,1,Lilac);
            return;
        }
        if(tab){
            if(over)Fill(g,r,Color.FromArgb(down?36:15,Lilac),8);
            if(chosen)Fill(g,new RectangleF(r.Left+8,r.Bottom-2.5f,r.Width-16,2.5f),Lilac,1.25f);
        }else if(chosen){
            Finish.Fade(g,r,radius,C("#ccb3ff"),C("#b695f6"));
            Finish.Edge(g,r,radius,.7f,Color.FromArgb(68,Color.White));
        }else if(!flat||round||bg!=""){
            var high=bg==""?C(seg?"#343742":"#393d49"):C(bg);
            var low=bg==""?C(seg?"#30333e":"#2f323d"):Color.FromArgb(high.R*9/10,high.G*9/10,high.B*9/10);
            Finish.Fade(g,r,radius,high,low);
            Finish.Edge(g,r,radius,.8f,Color.FromArgb(28,Color.White));
        }
        if(!tab&&over)Fill(g,r,down?Color.FromArgb(49,0,0,0):Color.FromArgb(21,Color.White),radius);
        if(cls.Contains("toolsChild")||cls.Contains("bottomChild")){MenuTools(g,r,title,cls.Contains("bottomChild"));return;}
        if(drawer&&image>=118&&image<132){MenuItem(g,r,title,image-118,over);return;}
        if(cls.Contains("skinChoice")){
            int icon=title.Contains("Random")?21:title.Contains("Select")?18:title=="◀"?9:10;
            if(icon>=18){
                Finish.Icon(g,icon,r.X+r.Width*(icon==21?.2f:.3f),r.Y+r.Height/2,16,fg);
                r.X+=15;r.Width-=13;
                TextAt(g,icon==21?"Random":"Select",r,13,fg,true,Strong);
            }else Finish.Icon(g,icon,r.X+r.Width/2,r.Y+r.Height/2,18,fg);
            return;
        }
        if(title.StartsWith("›")){
            title=title.Substring(1).Trim();
            Finish.Icon(g,10,r.Right-10,r.Top+r.Height/2,16,Muted);
            r.Width-=18;
        }
        if(image>=106&&image<boxes.Length){
            float w=category?47:Math.Min(31,r.Height*.65f);
            if(category){
                Finish.Icon(g,new[]{3,39,43,42,41}[image-132],r.Left+34,r.Y+r.Height/2,34,fg);
                w=54;
            }else{
                bool mode=image<118;
                Color tint=mode?Lilac:C("#97d9cf");
                float y=r.Y+r.Height/2;
                Fill(g,new RectangleF(r.X+5,y-w/2,w,w),Color.FromArgb(26,tint),8);
                Finish.Symbol(g,mode?image-106:image-137,mode,r.X+5+w/2,y,w*.77f,tint);
            }
            r.X+=w+13;r.Width-=w+13;
        }
        if(cls.Contains("historyEntry"))r.Inflate(-9,0);
        bool center=a[8]==""&&!cls.Contains("item")&&sub=="";
        r.Inflate(-3,0);
        if(cls.Contains("item")&&(title.StartsWith("◉")||title.StartsWith("○"))){
            float y=r.Y+r.Height/2;
            Finish.Ring(g,fg,r.X+12,y,7,1.35f);
            if(title.StartsWith("◉"))Finish.Dot(g,fg,r.X+12,y,4);
            title=title.Substring(1).TrimStart();
            r.X+=30;r.Width-=30;
        }
        if(sub!=""){
            var detail=r;detail.Y+=r.Height*.46f;detail.Height*=.54f;r.Height*=.52f;
            TextAt(g,sub,detail,11.5f,chosen?C("#403051"):Muted,false,"Segoe UI",true);
        }
        if(title=="⋮"||title=="⚙"||title=="‹"){
            Finish.Icon(g,title=="⋮"?19:title=="‹"?9:4,r.Left+r.Width/2,r.Top+r.Height/2,20,fg);return;
        }
        float f=seg?13:N(a[9]);
        TextAt(g,title,r,f,fg,center,tab&&!chosen?"Segoe UI":Strong,!tab&&!seg&&r.Height>=f*2.45f);
    }
    // A native drop-down retains keyboard navigation and the platform popup.
    sealed class ChoiceBox : ComboBox {
        public ChoiceBox(){DrawMode=DrawMode.OwnerDrawFixed;DropDownStyle=ComboBoxStyle.DropDownList;FlatStyle=FlatStyle.Flat;}
        protected override void OnDrawItem(DrawItemEventArgs e){
            if(e.Index<0)return;
            bool hot=(e.State&DrawItemState.Selected)!=0&&(e.State&DrawItemState.ComboBoxEdit)==0;
            using(var b=new SolidBrush(hot?Color.FromArgb(71,57,99):BackColor))e.Graphics.FillRectangle(b,e.Bounds);
            var r=e.Bounds;r.X+=4;r.Width-=6;
            TextRenderer.DrawText(e.Graphics,GetItemText(Items[e.Index]),Font,r,ForeColor,TextFormatFlags.VerticalCenter|TextFormatFlags.NoPrefix|TextFormatFlags.EndEllipsis|TextFormatFlags.SingleLine);
        }
        protected override void OnFontChanged(EventArgs e){
            base.OnFontChanged(e);ItemHeight=Math.Max(12,Font.Height+1);
        }
        protected override void WndProc(ref Message m){
            base.WndProc(ref m);
            if((m.Msg!=15&&m.Msg!=0x318)||m.Msg==0x318&&m.WParam==IntPtr.Zero||!IsHandleCreated||Width<4||Height<4)return;
            using(var g=m.Msg==15?CreateGraphics():Graphics.FromHdc(m.WParam)){
                g.SmoothingMode=SmoothingMode.AntiAlias;
                int size=Math.Min(Width/2,Math.Max(SystemInformation.VerticalScrollBarWidth+3,Height));
                using(var b=new SolidBrush(BackColor))g.FillRectangle(b,Width-size,0,size,Height);
                using(var pen=new Pen(BackColor,4))g.DrawRectangle(pen,0,0,Width-1,Height-1);
                float x=Width-size*.5f,y=Height*.5f,w=size*.15f;
                Finish.Line(g,Lilac,Math.Max(1.4f,size*.065f),x-w,y-w*.38f,x,y+w*.55f,x+w,y-w*.38f);
            }
        }
    }
}
