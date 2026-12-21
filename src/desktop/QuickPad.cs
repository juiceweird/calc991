using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

internal sealed class QuickPad : Panel {
    // First 46 entries match assets/art.json. Null entries hand off to the
    // original button (including its modifiers) before changing the expression.
    static readonly string[] TextKeys = {
        null,null,null,null, null,null,null,null,
        null,null,"²",null,"log(","ln(","−",null,null,"sin(","cos(","tan(",
        null,null,"(",")",null,null,
        "7","8","9",null,null,"4","5","6","×","÷","1","2","3","+","−","0",".",null,"Ans",null
    };
    const int Joy=56;
    const int LeftKey=70,RightKey=71,UpKey=72,DownKey=73,Center=74, Dots=75,Result=76;
    static readonly Color ScreenColor=Finish.Lcd;
    readonly TextBox input=new TextBox();
    readonly Rectangle[] boxes=new Rectangle[61];
    readonly Calc owner;
    readonly Motion motion;
    readonly DesktopState state;
    Bitmap surface;
    Font displayFont;
    int hover=-1,pressed=-1,mode,historyIndex=-1;
    bool done,flip,updating,resizing;
    double number;
    string display="";
    string[] ratio;
    public readonly List<string> Queue=new List<string>();
    public bool Loading;
    public string Expression {get{return input.Text;}}
    public int Start {get{return input.SelectionStart;}}
    public int End {get{return Start+input.SelectionLength;}}
    public bool Done {get{return done;}}
    public int Mode {get{return mode;}}
    public int HistoryIndex {get{return historyIndex;}}
    public bool Flip {get{return flip;}}

    public QuickPad(Calc host,DesktopState current) {
        owner=host;
        state=current;motion=new Motion(Invalidate);
        Dock=DockStyle.Fill;
        DoubleBuffered=true;
        ResizeRedraw=true;
        BackColor=Color.FromArgb(22,25,28);
        using(var art=new BinaryReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("keypad.bin"))){
            if(art.ReadInt32()<boxes.Length)throw new InvalidDataException("Missing keypad layout");
            for(int i=0;i<boxes.Length;i++){
                boxes[i]=new Rectangle(art.ReadInt16(),art.ReadInt16(),art.ReadInt16(),art.ReadInt16());
            }
        }
        input.BorderStyle=BorderStyle.None;
        input.AutoSize=false;
        input.BackColor=ScreenColor;
        input.ForeColor=Finish.LcdInk;
        input.MaxLength=1000;
        input.AccessibleName="Expression";
        input.TextChanged+=delegate{if(!updating){done=flip=false;historyIndex=-1;RefreshValue();}};
        input.MouseDown+=delegate{if(done){done=false;RefreshValue();}};
        input.KeyDown+=OnInputKey;
        input.KeyPress+=OnInputChar;
        input.MouseWheel+=delegate(object s,MouseEventArgs e){Zoom(e.Delta);};
        Controls.Add(input);
        // Reuse the current bitmap during interactive resizing. Draw the
        // artwork once at the new resolution when the user releases the edge.
        host.ResizeBegin+=BeginSizing;host.ResizeEnd+=EndSizing;
    }
    void BeginSizing(object sender,EventArgs e){owner.Activity();resizing=true;}
    void EndSizing(object sender,EventArgs e){
        resizing=false;owner.Activity();
        if(surface!=null && surface.Size!=ClientSize){ReleaseSurface();Invalidate();}
    }
    public void FocusEntry(){input.Focus();}
    public void ReleaseSurface(){
        if(surface!=null){surface.Dispose();surface=null;}
    }
    protected override void Dispose(bool disposing) {
        if(disposing){
            motion.Dispose();ReleaseSurface();
            if(displayFont!=null)displayFont.Dispose();
            owner.ResizeBegin-=BeginSizing;owner.ResizeEnd-=EndSizing;
        }
        base.Dispose(disposing);
    }
    void LayoutEntry() {
        if(input==null || state==null || Width<2)return;
        float unit=Width/1080f;
        Font old=displayFont;
        // The Win32 edit control clips Cambria Math's large vertical metrics.
        displayFont=new Font(String.IsNullOrEmpty(state.Font)||state.Font=="Cambria Math"?"Cambria":state.Font,
            Math.Max(8f,unit*39.5f*state.Size),FontStyle.Regular,GraphicsUnit.Pixel);
        input.Font=displayFont;
        if(old!=null)old.Dispose();
        input.Bounds=new Rectangle((int)Math.Round(33*unit),(int)Math.Round(58*unit),
            Math.Max(1,(int)(960*unit)),displayFont.Height+4);
    }
    protected override void OnSizeChanged(EventArgs e) {
        base.OnSizeChanged(e);
        if(!resizing)ReleaseSurface();
        LayoutEntry();
    }
    void CacheSurface(){
        surface=Finish.Draw(Width,Height,boxes,false,false,false,state.Angle,ScreenColor);
    }
    int Hit(int px,int py) {
        int x=(int)(px*1080.0/Width),y=(int)(py*2094.0/Height);
        if(boxes[Joy].Contains(x,y)){
            double dx=x-540,dy=y-764.5;
            if(dx*dx+dy*dy<29*29)return Center;
            if(Math.Abs(dx)>171||Math.Abs(dy)>124.5)return -1;
            if(Math.Abs(dy)*171>Math.Abs(dx)*124.5)return dy<0?UpKey:DownKey;
            return dx<0?LeftKey:RightKey;
        }
        if(x>975&&y>43&&y<120)return Dots;
        if(y>115&&y<500&&display.Length>0)return Result;
        for(int i=0;i<Joy;i++)if(i!=53&&boxes[i].Contains(x,y))return i;
        return -1;
    }
    protected override void OnPaint(PaintEventArgs e){
        if(Width<2||Height<2)return;
        if(surface==null)CacheSurface();
        if(displayFont==null)LayoutEntry();
        Graphics g=e.Graphics;
        if(surface.Size==ClientSize)g.DrawImageUnscaled(surface,0,0);
        else g.DrawImage(surface,ClientRectangle);
        g.TextRenderingHint=System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
        var save=g.Save();
        g.ScaleTransform(Width/1080f,Height/2094f);
        g.SmoothingMode=SmoothingMode.AntiAlias;
        Finish.Status(g,mode,state.Digits,state.Fraction?"Fraction":"Auto");
        if(pressed<0)Finish.Feedback(g,motion.Released,true,boxes,false,motion.Strength);
        Finish.Feedback(g,pressed>=0?pressed:hover,pressed>=0,boxes,false);
        Finish.Icon(g,19,1026,86,43,Color.FromArgb(176,Finish.LcdInk));
        if(display.Length!=0)Finish.Icon(g,19,57,142,43,Color.FromArgb(176,Finish.LcdInk));
        g.Restore(save);
        using(var sf=new StringFormat(StringFormat.GenericTypographic)){
            sf.Alignment=StringAlignment.Far;
            float y=input.Bottom+Width*.012f,right=Width*.972f;
            if(ratio!=null){
                float w=Math.Max(g.MeasureString(ratio[0],displayFont).Width,g.MeasureString(ratio[1],displayFont).Width);
                sf.Alignment=StringAlignment.Center;
                g.DrawString(ratio[0],displayFont,Brushes.Black,right-w/2,y,sf);
                y+=displayFont.Height;
                g.DrawLine(Pens.Black,right-w,y,right,y);
                g.DrawString(ratio[1],displayFont,Brushes.Black,right-w/2,y+1,sf);
                y+=displayFont.Height+3;
                sf.Alignment=StringAlignment.Far;
            }
            if(ratio==null||!state.HideDecimal)
                g.DrawString((ratio==null?"":"≈ ")+display,displayFont,ratio==null?Brushes.Black:Brushes.DimGray,right,y,sf);
            if(Loading)g.DrawString("Opening full calculator…",displayFont,Brushes.DimGray,right,Height*.215f,sf);
        }
    }
    protected override void OnMouseMove(MouseEventArgs e){
        base.OnMouseMove(e);
        int next=Hit(e.X,e.Y);
        if(next!=hover){hover=next;Cursor=next<0?Cursors.Default:Cursors.Hand;Invalidate();}
    }
    protected override void OnMouseLeave(EventArgs e){base.OnMouseLeave(e);hover=-1;Invalidate();}
    protected override void OnMouseDown(MouseEventArgs e){
        base.OnMouseDown(e);
        if(e.Button!=MouseButtons.Left)return;
        owner.Activity();pressed=Hit(e.X,e.Y);Capture=true;Invalidate();Update();
    }
    protected override void OnMouseUp(MouseEventArgs e){
        base.OnMouseUp(e);
        int key=pressed;motion.Release(key);pressed=-1;Capture=false;Invalidate();
        if(key>=0&&key==Hit(e.X,e.Y))Press(key);
    }
    protected override void OnMouseCaptureChanged(EventArgs e){
        base.OnMouseCaptureChanged(e);
        if(!Capture&&pressed>=0){pressed=-1;Invalidate();}
    }
    void Zoom(int delta){if((ModifierKeys&Keys.Control)!=0)owner.ScaleWindow(delta>0?"larger":"smaller");}
    protected override void OnMouseWheel(MouseEventArgs e){Zoom(e.Delta);base.OnMouseWheel(e);}

    void Full(string action) {
        if(action!=null)Queue.Add(action);
        if(!Loading)owner.OpenFull(action==null);
    }
    string ActionFor(int k) {
        if(k==Dots)return "@dots";
        if(k==Result)return "@more";
        if(k>=LeftKey)return "@"+new[]{"left","right","up","down","equal"}[k-LeftKey];
        return (k<46?"key:"+k:"nav:"+(k-46));
    }
    public void Press(int k) {
        if(k<0||k>=Joy&&k<LeftKey||k>Result)return;
        if(Loading){Full(ActionFor(k));return;}
        FocusEntry();
        if(k==0||k==1){mode=mode==k+1?0:k+1;Invalidate();return;}
        if(mode!=0&&k<46){
            if(mode==1 && (k==6||k==10||k==43||k>=17&&k<=19)){
                mode=0;
                Insert(k==6?"!":k==10?"³":k==43?"π":"a"+TextKeys[k]);
            }else Full(ActionFor(k));
            return;
        }
        switch(k){
            case 29:Backspace();break;
            case 30:Clear();break;
            case 45:case Center:Evaluate();break;
            case 24:flip=!flip;RefreshValue();break;
            case LeftKey:case RightKey:
                done=false;
                input.Select(Math.Max(0,Math.Min(input.TextLength,Start+(k==LeftKey?-1:1))),0);
                input.ScrollToCaret();break;
            case UpKey:case DownKey:
                int idx=historyIndex+(k==UpKey?1:-1);
                if(idx>=state.Pending.Count){Full("@up");break;}
                historyIndex=Math.Max(-1,idx);
                SetLine(historyIndex<0?"":state.Pending[historyIndex][0],false);break;
            default:
                if(k>=46||TextKeys[k]==null||k==44&&!state.Ans.HasValue||k==10&&input.TextLength==0)
                    Full(ActionFor(k));
                else Insert(TextKeys[k]);
                break;
        }
    }
    public void SetLine(string s,bool finished) {
        updating=true;input.Text=s;updating=false;
        input.Select(s.Length,0);input.ScrollToCaret();
        done=finished;flip=false;RefreshValue();
    }
    void Clear(){mode=0;historyIndex=-1;SetLine("",false);}
    void Backspace(){
        if(Start>0&&input.SelectionLength==0)input.Select(Start-1,1);
        input.SelectedText="";
    }
    void Insert(string t){
        if(Loading){Full("text:"+t);return;}
        if(done)SetLine("+-−×÷*/^!%²³".Contains(t.Substring(0,1))?"Ans":"",false);
        if(Start>0&&Start==input.TextLength && (t=="π"||t=="("||t=="Ans"||t.EndsWith("(")) &&
           "0123456789²³)π".IndexOf(input.Text[Start-1])>=0)t="×"+t;
        if(input.TextLength-input.SelectionLength+t.Length>1000)return;
        input.SelectedText=t;input.ScrollToCaret();
    }
    string Balanced(){
        string s=input.Text;
        int n=0;
        foreach(char c in s){if(c=='(')n++;if(c==')')n--;}
        return n>0&&n<128?s+new string(')',n):s;
    }
    void RefreshValue(){
        ratio=null;display="";
        if((done && state.Ans.HasValue) || QuickMath.Try(Balanced(),state.Angle,state.Ans,out number)){
            if(done&&state.Ans.HasValue)number=state.Ans.Value;
            display=QuickMath.Format(number,state.Digits);
            if(state.Fraction!=flip)ratio=QuickMath.Ratio(number);
        }
        Invalidate();
    }
    void Evaluate(){
        if(done||input.TextLength==0)return;
        string formula=Balanced();
        if(formula.Contains("^")||formula.Contains("√")||formula.Contains("sqrt(")||
           !QuickMath.Try(formula,state.Angle,state.Ans,out number)){
            Full("@equal");return;
        }
        state.Ans=number;
        SetLine(formula,true);
        historyIndex=-1;
        state.Pending.Insert(0,new[]{formula,display});
        if(state.Pending.Count>5000)state.Pending.RemoveAt(state.Pending.Count-1);
        owner.SaveState();
    }
    void OnInputKey(object sender,KeyEventArgs e){
        owner.Activity();
        if(owner.Shortcut(e.KeyData)){e.SuppressKeyPress=true;return;}
        Keys k=e.KeyCode;
        if(k==Keys.F9){e.SuppressKeyPress=true;Full(null);return;}
        if(e.Control){
            if(k==Keys.Oemplus||k==Keys.Add||k==Keys.Subtract||k==Keys.OemMinus||k==Keys.D0){
                owner.ScaleWindow(k==Keys.D0?"reset":k==Keys.Oemplus||k==Keys.Add?"larger":"smaller");
                e.SuppressKeyPress=true;
            }else if(k==Keys.C && done && input.SelectionLength==0){
                try{Clipboard.SetText(display);}catch(System.Runtime.InteropServices.ExternalException){}
                e.SuppressKeyPress=true;
            }else if(k==Keys.V&&done)Clear();
            return;
        }
        if(k==Keys.Escape){
            if(Loading)Full("escape");
            else if(mode!=0){mode=0;Invalidate();}
            else Clear();
        }else if(k==Keys.Enter){if(e.Shift)Insert("=");else Press(Center);}
        else if(k==Keys.Up||k==Keys.Down)Press(k==Keys.Up?UpKey:DownKey);
        else if(k==Keys.Left||k==Keys.Right){
            if(!Loading){done=false;return;}
            Press(k==Keys.Left?LeftKey:RightKey);
        }else if(k==Keys.Back&&Loading)Full("@del");
        else return;
        e.SuppressKeyPress=true;
    }
    void OnInputChar(object sender,KeyPressEventArgs e){
        if(Char.IsControl(e.KeyChar))return;
        e.Handled=true;
        if(e.KeyChar=='='){
            if(input.Text.IndexOf('x')>=0&&!input.Text.Contains("="))Insert("=");
            else Press(Center);
        }else if(!Loading&&done)Insert(e.KeyChar.ToString());
        else if(Loading)Full("text:"+e.KeyChar);
        else e.Handled=false;
    }
    public void Restore(){
        Loading=false;Queue.Clear();mode=0;historyIndex=-1;
        ReleaseSurface();LayoutEntry();SetLine("",false);Show();BringToFront();FocusEntry();
    }
}
