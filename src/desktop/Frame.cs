using System;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;
using System.Runtime.InteropServices;

partial class Calc {
    // Only the caption and outside resize margin belong to the form.
    int edge=4,bar=32,hot=-1,heldButton=-1;
    bool compact,pinned;
    double normalDip;
    bool wasFit;
    readonly ToolTip hints=new ToolTip{InitialDelay=380,ReshowDelay=120};
    static readonly string[] titles={"Desktop tools","Always on top","Compact window","Minimize","Fit / restore","Close"};
    static readonly string[] commands={"Always on top","Compact window","Calculation history","Copy expression","Copy LaTeX","Copy equation image","Graph","Settings","Calculator skins","Fit / restore"};
    static readonly Keys[] defaults={Keys.Control|Keys.Shift|Keys.T,Keys.Control|Keys.Shift|Keys.M,Keys.Control|Keys.H,
        Keys.Control|Keys.Shift|Keys.C,Keys.Control|Keys.Shift|Keys.L,Keys.Control|Keys.Shift|Keys.I,
        Keys.Control|Keys.G,Keys.Control|Keys.Oemcomma,Keys.Control|Keys.Shift|Keys.S,Keys.F11};
    Keys[] bindings=(Keys[])defaults.Clone();
    static readonly Color frameColor=Color.FromArgb(29,32,40),accent=Color.FromArgb(197,167,255);
    string DesktopFile {get{return Path.Combine(Path.GetDirectoryName(PreferenceFile()),"desktop.txt");}}
    static string Chord(Keys key){return key==Keys.None?"":new KeysConverter().ConvertToString(key).Replace("Oemcomma",",");}
    void LoadDesktop(){
        try{
            if(!File.Exists(DesktopFile))return;
            string[] items=File.ReadAllLines(DesktopFile);
            pinned=items.Length>0&&items[0]=="1";
            for(int i=0;i<bindings.Length&&i+1<items.Length;i++){
                int k;if(int.TryParse(items[i+1],out k)&&Allowed((Keys)k))bindings[i]=(Keys)k;
            }
            TopMost=pinned;
        }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    void SaveDesktop(){
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(DesktopFile));
            File.WriteAllLines(DesktopFile,new[]{pinned?"1":"0"}.Concat(bindings.Select(k=>((int)k).ToString())));
        }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    void SetupFrame(){
        FormBorderStyle=FormBorderStyle.None;
        SetStyle(ControlStyles.OptimizedDoubleBuffer|ControlStyles.ResizeRedraw|ControlStyles.UserPaint,true);
        BackColor=frameColor;FrameDpi(96);LoadDesktop();
        Disposed+=delegate{hints.Dispose();hoverTimer.Dispose();};
    }
    void FrameDpi(int d){
        edge=Math.Max(4,Round(4*d/96.0));bar=Round((compact?26:32)*d/96.0);
        Padding=new Padding(edge,bar,edge,edge);Invalidate();
    }
    protected override CreateParams CreateParams {
        get{var cp=base.CreateParams;if(FormBorderStyle==FormBorderStyle.None)cp.Style|=0x20000|0x40000|0x80000;return cp;}
    }
    Rectangle CaptionBox(int i){
        int w=Math.Min(bar+3,(ClientSize.Width-edge*2)/7);
        return new Rectangle(i==0?edge:ClientSize.Width-edge-(6-i)*w,edge,w,bar-edge);
    }
    int CaptionAt(Point pt){for(int i=0;i<6;i++)if(CaptionBox(i).Contains(pt))return i;return -1;}
    protected override void OnPaint(PaintEventArgs e){
        base.OnPaint(e);
        Graphics g=e.Graphics;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        using(var pen=new Pen(Color.FromArgb(63,66,79)))g.DrawRectangle(pen,0,0,ClientSize.Width-1,ClientSize.Height-1);
        int left=CaptionBox(0).Right+2;
        var title=new Rectangle(left,edge,CaptionBox(1).Left-left,bar-edge);
        if(title.Width>bar*1.8f)using(var f=new Font("Segoe UI Semibold",bar*.39f,GraphicsUnit.Pixel))
            TextRenderer.DrawText(g,"Calc 991",f,title,Color.FromArgb(226,227,236),TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine|TextFormatFlags.EndEllipsis);
        for(int i=0;i<6;i++){
            Rectangle r=CaptionBox(i);
            bool on=(i==1&&pinned)||(i==2&&compact);
            if(hot==i||on)Finish.Block(g,r,bar*.2f,hot==i&&i==5?Color.FromArgb(182,52,77):Color.FromArgb(heldButton==i?75:hot==i?45:25,accent));
            Color c=on||i==0?accent:Color.FromArgb(223,225,236);
            var state=g.Save();g.TranslateTransform(r.Left+r.Width*.5f,r.Top+r.Height*.48f);
            float s=bar/32f;g.ScaleTransform(s,s);
            switch(i){
                case 0:for(int j=-1;j<=1;j++)Finish.Dot(g,c,j*5,0,1.45f);break;
                case 1: g.RotateTransform(35);Finish.Line(g,c,1.35f,-4,-7,4,-7,3,-6,3,-1,6,2,-6,2,-3,-1,-3,-6,-4,-7);Finish.Line(g,c,1.35f,0,2,0,8);break;
                case 2: Finish.Edge(g,new RectangleF(-7,-5,14,10),1.4f,1.35f,c);Finish.Block(g,new RectangleF(0,0,5,3.4f),.5f,c);break;
                case 3: Finish.Line(g,c,1.3f,-5,0,5,0);break;
                case 4: if(fitMode)Finish.Line(g,c,1.25f,-2,-5.5f,5.5f,-5.5f,5.5f,2);
                    Finish.Edge(g,fitMode?new RectangleF(-5,-3,8,8):new RectangleF(-5,-5,10,10),.8f,1.2f,c);break;
                case 5: Finish.Icon(g,8,0,0,18,c);break;
            }
            g.Restore(state);
        }
    }
    bool FrameHit(ref Message m){
        if(m.Msg!=0x84||WindowState!=FormWindowState.Normal)return false;
        long xy=m.LParam.ToInt64();Point p=PointToClient(new Point((short)xy,(short)(xy>>16)));
        int x=p.X<edge?1:p.X>=ClientSize.Width-edge?2:0;
        int y=p.Y<edge?1:p.Y>=ClientSize.Height-edge?2:0;
        int hit=y==1?12+x:y==2?15+x:x>0?9+x:p.Y<bar&&CaptionAt(p)<0?2:1;
        m.Result=(IntPtr)hit;return true;
    }
    int hotTarget=-1;
    readonly Timer hoverTimer=new Timer{Interval=55};
    void SetupHoverTimer(){hoverTimer.Tick+=delegate{hoverTimer.Stop();hot=hotTarget;hotTarget=-1;hints.SetToolTip(this,hot<0?"":titles[hot]);Invalidate();};}
    void RequestHot(int n){if(n!=hot){hotTarget=n;hoverTimer.Start();}}
    protected override void OnMouseMove(MouseEventArgs e){
        base.OnMouseMove(e);RequestHot(CaptionAt(e.Location));
    }
    protected override void OnMouseLeave(EventArgs e){base.OnMouseLeave(e);RequestHot(-1);}
    protected override void OnMouseDown(MouseEventArgs e){
        base.OnMouseDown(e);if(e.Button==MouseButtons.Left)heldButton=CaptionAt(e.Location);Invalidate();
    }
    protected override void OnMouseUp(MouseEventArgs e){
        base.OnMouseUp(e);int n=heldButton;heldButton=-1;Invalidate();
        if(n<0||e.Button!=MouseButtons.Left||CaptionAt(e.Location)!=n)return;
        if(n==0)DesktopMenu();else if(n<3)Execute(n-1);else if(n==3)WindowState=FormWindowState.Minimized;
        else if(n==4)Execute(9);else Close();
    }
    void DesktopMenu(){
        Activity();
        var menu=new ContextMenuStrip{ShowImageMargin=false,BackColor=frameColor,ForeColor=Color.WhiteSmoke,Renderer=new DeskRenderer(),Padding=new Padding(4)};
        for(int i=0;i<commands.Length;i++){
            int id=i;
            var item=new ToolStripMenuItem(((id==0&&pinned)||(id==1&&compact)?"✓  ":"")+commands[i]){ShortcutKeyDisplayString=Chord(bindings[i]),Padding=new Padding(6,5,6,5)};
            item.Click+=delegate{BeginInvoke((Action)(()=>Execute(id)));};menu.Items.Add(item);
        }
        menu.Items.Add("Keyboard shortcuts…",null,delegate{BeginInvoke((Action)Shortcuts);}).Padding=new Padding(6,6,6,6);
        ExtraMenu(menu);
        menu.Closed+=delegate{if(IsHandleCreated&&!Disposing)BeginInvoke((Action)menu.Dispose);else menu.Dispose();};
        menu.Show(this,new Point(edge,bar));
    }
    sealed class DeskRenderer:ToolStripSystemRenderer{
        protected override void OnRenderMenuItemBackground(ToolStripItemRenderEventArgs e){
            if(e.Item.Selected)Finish.Block(e.Graphics,new RectangleF(0,0,e.Item.Width,e.Item.Height),5,Color.FromArgb(65,55,86));
        }
        protected override void OnRenderToolStripBorder(ToolStripRenderEventArgs e){
            using(var p=new Pen(Color.FromArgb(78,78,94)))e.Graphics.DrawRectangle(p,0,0,e.ToolStrip.Width-1,e.ToolStrip.Height-1);
        }
        protected override void OnRenderArrow(ToolStripArrowRenderEventArgs e){e.ArrowColor=accent;base.OnRenderArrow(e);}
        protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e){e.TextColor=e.Item.Selected?accent:Color.WhiteSmoke;base.OnRenderItemText(e);}
    }
    void Execute(int id){
        Activity();
        if(id==0){pinned=!pinned;TopMost=pinned||compact;SaveDesktop();}
        else if(id==1){
            if(!compact){normalDip=heightDip;wasFit=fitMode;fitMode=false;heightDip=510;}
            else{heightDip=normalDip;fitMode=wasFit;}
            compact=!compact;TopMost=compact||pinned;
            FrameDpi(CurrentDpi());ResizeOn(Screen.FromHandle(Handle),Bounds,true);
        }else if(id==9){SizeCommand("fit");}
        else{
            if(id==3&&basic!=null){
                if(basic.Expression.Length>0)try{Clipboard.SetText(basic.Expression);}catch(ExternalException){MessageBox.Show(this,"Clipboard busy.");}
                return;
            }
            OpenFull();if(pad!=null)pad.Desktop(id);
        }
        Invalidate();
    }
    protected override bool ProcessCmdKey(ref Message m,Keys key){return Shortcut(key)||base.ProcessCmdKey(ref m,key);}
    internal bool Shortcut(Keys key){
        if(key==(Keys.Control|Keys.Shift|Keys.K)){Activity();Shortcuts();return true;}
        if(key==(Keys.Alt|Keys.Space)){DesktopMenu();return true;}
        int id=Array.IndexOf(bindings,key);
        if(key!=Keys.None&&id>=0){Execute(id);return true;}
        return false;
    }
    static bool Allowed(Keys k){
        Keys code=k&Keys.KeyCode;
        if(k==Keys.None)return true;
        if(code==Keys.LControlKey||code==Keys.RControlKey||code==Keys.LShiftKey||code==Keys.RShiftKey)return false;
        if(code<Keys.Space||code==Keys.LWin||code==Keys.RWin||code==Keys.F9||k==(Keys.Control|Keys.Shift|Keys.K))return false;
        if(code>=Keys.F1&&code<=Keys.F12&&k==code)return true;
        bool printable=code>=Keys.D0&&code<=Keys.Z||code>=Keys.NumPad0&&code<=Keys.Divide||code>=Keys.OemSemicolon&&code<=Keys.OemBackslash;
        return (k&Keys.Control)!=0&&(k&Keys.Alt)==0&&printable&&
            !new[]{Keys.Control|Keys.C,Keys.Control|Keys.V,Keys.Control|Keys.X,Keys.Control|Keys.Z,Keys.Control|Keys.A,
                Keys.Control|Keys.Add,Keys.Control|Keys.Subtract,Keys.Control|Keys.Oemplus,Keys.Control|Keys.OemMinus,Keys.Control|Keys.D0}.Contains(k);
    }
    void Shortcuts(){
        var draft=(Keys[])bindings.Clone();
        using(var dlg=new Form{Text="Keyboard shortcuts",StartPosition=FormStartPosition.CenterParent,FormBorderStyle=FormBorderStyle.FixedDialog,
            MinimizeBox=false,MaximizeBox=false,ShowInTaskbar=false,BackColor=frameColor,ForeColor=Color.WhiteSmoke,AutoScaleMode=AutoScaleMode.None})
        using(var font=new Font("Segoe UI",10)){
            float scale=Math.Min(CurrentDpi()/96f,Screen.FromHandle(Handle).WorkingArea.Height/530f);
            dlg.Font=font;dlg.ClientSize=new Size(400,467);
            var info=new Label{Text="Use Ctrl + a key or F1–F12 (except F9). Delete clears a key.",ForeColor=accent,Bounds=new Rectangle(16,9,370,44)};
            dlg.Controls.Add(info);
            var boxes=new TextBox[commands.Length];
            for(int i=0;i<commands.Length;i++){
                int id=i;int y=54+i*35;
                dlg.Controls.Add(new Label{Text=commands[i],Bounds=new Rectangle(18,y,175,26),TextAlign=ContentAlignment.MiddleLeft});
                var box=boxes[i]=new TextBox{ReadOnly=true,ShortcutsEnabled=false,Text=Chord(draft[i]),BackColor=Color.FromArgb(53,55,66),ForeColor=Color.White,BorderStyle=BorderStyle.FixedSingle,Bounds=new Rectangle(198,y,182,27)};
                box.KeyDown+=delegate(object o,KeyEventArgs e){
                    Keys key=e.KeyData;
                    if(e.KeyCode==Keys.Tab||e.KeyCode==Keys.Escape)return;
                    e.SuppressKeyPress=true;
                    if(e.KeyCode==Keys.ControlKey||e.KeyCode==Keys.ShiftKey)return;
                    if(key==Keys.Delete)key=Keys.None;
                    if(!Allowed(key)){info.Text="Choose a Ctrl combination or an unused function key.";return;}
                    if(key!=Keys.None&&draft.Contains(key)&&draft[id]!=key){info.Text="Already assigned to "+commands[Array.IndexOf(draft,key)]+".";return;}
                    draft[id]=key;box.Text=Chord(key);info.Text="Select Save to apply your shortcuts.";
                };
                dlg.Controls.Add(box);
            }
            var reset=new Button{Text="Defaults",Bounds=new Rectangle(16,416,96,34)};
            reset.Click+=delegate{for(int i=0;i<draft.Length;i++)boxes[i].Text=Chord(draft[i]=defaults[i]);};
            var cancel=new Button{Text="Cancel",DialogResult=DialogResult.Cancel,Bounds=new Rectangle(184,416,92,34)};
            var apply=new Button{Text="Save",DialogResult=DialogResult.OK,Bounds=new Rectangle(286,416,96,34),BackColor=accent,ForeColor=frameColor};
            foreach(Button b in new[]{reset,cancel,apply}){b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderColor=Color.FromArgb(70,72,88);dlg.Controls.Add(b);}
            dlg.CancelButton=cancel;dlg.Scale(new SizeF(scale,scale));
            if(dlg.ShowDialog(this)==DialogResult.OK){bindings=draft;SaveDesktop();}
        }
    }
}
