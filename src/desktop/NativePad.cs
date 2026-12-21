using System;
using System.Text;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Reflection;
using System.IO;
using System.Windows.Forms;
using System.Linq;
using System.Threading.Tasks;

partial class Calc {
    internal NativePad pad;
    [DllImport("kernel32.dll",SetLastError=true)]
    static extern bool SetProcessWorkingSetSizeEx(IntPtr process,UIntPtr min,UIntPtr max,uint flags);
    readonly Timer idleBudget=new Timer{Interval=6000};
    bool resting;
    // The operating system controls residency. Neither limit changes the
    // process commit or forces a garbage collection on the UI thread.
    bool Budget(uint bytes){
        using(var process=System.Diagnostics.Process.GetCurrentProcess())
            return SetProcessWorkingSetSizeEx(process.Handle,(UIntPtr)1048576,(UIntPtr)bytes,4);
    }
    internal void Activity(){
        idleBudget.Stop();
        if(resting){Budget(68000000);resting=false;}
        if(basic!=null&&pad==null)idleBudget.Start();
    }
    void StartPad(){
        if(!Budget(68000000))Text="Calc 991 · Working set limit unavailable";
        idleBudget.Tick+=delegate{
            idleBudget.Stop();
            if(basic!=null&&pad==null&&!dragging)resting=Budget(29000000);
        };
        Disposed+=delegate{idleBudget.Dispose();};
        Launch();
        Shown+=delegate{Activity();};
    }
    QuickPad basic;
    DesktopState state;
    string folder,statePath;
    public void SaveState(){
        try{state.Write(statePath);}catch(IOException){}catch(UnauthorizedAccessException){}
    }
    void Launch(){
        folder=Path.Combine(Path.GetDirectoryName(PreferenceFile()),"Native");
        statePath=Path.Combine(folder,"keypad.bin");
        string legacy=Path.Combine(Path.GetDirectoryName(PreferenceFile()),"keypad.bin");
        state=DesktopState.Read(File.Exists(statePath)?statePath:legacy);
        basic=new QuickPad(this,state);
        Controls.Add(basic);
        Shown+=delegate{
            basic.FocusEntry();
            if(state.Advanced||Environment.GetCommandLineArgs().Contains("--full"))OpenFull();
        };
    }
    public void BackToKeys(NativePad source){
        if(source!=pad||state.Advanced||IsDisposed)return;
        basic=new QuickPad(this,state);Controls.Add(basic);
        basic.BringToFront();basic.FocusEntry();pad=null;
        Controls.Remove(source);source.Dispose();Activity();
    }
    public void OpenFull(bool pin=false){
        if(pad!=null)return;
        try{
            Activity();idleBudget.Stop();basic.ReleaseSurface();
            pad=new NativePad(this,folder);
            Controls.Add(pad);
            pad.Pin=pin;
            pad.Start(state,basic);
            if(pad.LastError!="")throw new InvalidOperationException(pad.LastError);
            basic.Hide();Controls.Remove(basic);basic.Dispose();basic=null;
            pad.BringToFront();pad.Focus();
        }catch(Exception ex){
            if(pad!=null){Controls.Remove(pad);pad.Dispose();pad=null;}
            if(basic!=null){basic.Queue.Clear();basic.Invalidate();basic.FocusEntry();}
            MessageBox.Show(this,ex.Message,"Calculator");
        }
    }
    public void StoreSettings(string[] a){
        state.Angle=a[1];state.Digits=int.Parse(a[2]);state.Font=a[3];
        state.Size=float.Parse(a[4],CultureInfo.InvariantCulture);
        state.Fraction=a[5]=="1";state.HideDecimal=a[6]=="1";state.Advanced=a[7]=="1";
        double number;
        if(double.TryParse(a[8],NumberStyles.Float,CultureInfo.InvariantCulture,out number))state.Ans=number;
        if(a[9]==state.Batch){state.Pending.Clear();state.Batch=Guid.NewGuid().ToString("N");}
        SaveState();
    }

    public void ScaleWindow(string cmd){SizeCommand(cmd);}
    public Task<string> Ocr(byte[] b){return ReadImage(b);}
    public Task<string> Ink(string b){return ReadInk(b);}
}
internal sealed partial class NativePad : Panel {
    static readonly CultureInfo US=CultureInfo.InvariantCulture;
    const float Unit=2.7f;
    readonly Calc host;
    readonly Motion motion;
    readonly string dir;
    readonly Engine js=new Engine(24);
    readonly Dictionary<int,Timer> clocks=new Dictionary<int,Timer>();
    readonly Dictionary<int,Control> editors=new Dictionary<int,Control>();
    readonly Dictionary<string,Font> fonts=new Dictionary<string,Font>();
    readonly Dictionary<int,float> strips=new Dictionary<int,float>();
    readonly List<List<PointF>> ink=new List<List<PointF>>();
    string[][] ops=new string[0][];
    string[] state;
    int page=-1,hover=-1,pressed=-1;
    float scroll,extent;
    bool updating,locked,chart,resizing,started;
    string message="";
    readonly Timer errorClock=new Timer{Interval=3800};
    public string LastError="";
    public NativePad(Calc owner,string path){
        host=owner;dir=path;motion=new Motion(Invalidate);
        Dock=DockStyle.Fill;DoubleBuffered=true;ResizeRedraw=true;
        SetStyle(ControlStyles.Selectable,true);TabStop=true;
        BackColor=Color.FromArgb(22,25,28);
        owner.ResizeBegin+=BeginSizing;
        owner.ResizeEnd+=EndSizing;
        errorClock.Tick+=delegate{message="";errorClock.Stop();Invalidate();};
        ReadArt();
    }
    void BeginSizing(object sender,EventArgs args){resizing=true;}
    void EndSizing(object sender,EventArgs args){resizing=false;Invalidate();}
    static string Q(string s){return Engine.Quote(s);}
    static string Decode(string s){return s.Replace("%09","\t").Replace("%0A","\n").Replace("%0D","\r").Replace("%25","%");}
    static float N(string s){float v;return float.TryParse(s,NumberStyles.Float,US,out v)&&!float.IsNaN(v)&&!float.IsInfinity(v)?Math.Min(50000,Math.Max(-50000,v)):0;}
    static int I(string s){return (int)N(s);}
    static string F(float n){return n.ToString("0.###",US);}
    public void Start(DesktopState previous,QuickPad old){
        try{
            Directory.CreateDirectory(dir);
            js.Eval("var saved=Object.create(null)");
            foreach(var f in Directory.GetFiles(dir,"991.*.json")){
                if(new FileInfo(f).Length>6000000)continue;
                string k=Path.GetFileNameWithoutExtension(f);
                js.Eval("saved["+Q(k)+"]="+Q(File.ReadAllText(f))+";true");
            }
            if(old.Expression!=""||previous.Advanced||old.Done||
               old.Queue.Any(k=>k!="nav:0"&&k!="nav:2"&&k!="nav:4"))LoadMath();
            js.Load("program.js");
            Func<bool,string> flag=b=>b?"true":"false";
            string opts="{angle:"+Q(previous.Angle)+",digits:"+previous.Digits+",size:"+F(previous.Size)+",font:"+Q(previous.Font)+",format:"+Q(previous.Fraction?"Fraction":"Auto")+",hideDec:"+flag(previous.HideDecimal)+"}";
            string rows="["+String.Join(",",previous.Pending.Select(r=>"["+Q(r[0])+","+Q(r[1])+"]"))+"]";
            string queue="["+String.Join(",",old.Queue.Select(Q))+"]";
            string prior=previous.Ans.HasValue?previous.Ans.Value.ToString("R",US):"null";
            js.Eval("enterTools("+String.Join(",",new[]{Q(old.Expression),old.Start.ToString(),old.End.ToString(),flag(old.Done),old.Mode.ToString(),flag(old.Flip),old.HistoryIndex.ToString(),Q(previous.Batch),rows,prior,opts,queue})+")");
            started=true;
            Call("init");
            Focus();
        }catch(Exception ex){LastError=message=ex.Message;Invalidate();}
    }
    protected override void Dispose(bool disposing){
        if(disposing){
            host.ResizeBegin-=BeginSizing;host.ResizeEnd-=EndSizing;
            foreach(var t in clocks.Values)t.Dispose();
            foreach(var f in fonts.Values)f.Dispose();
            if(plotImage!=null)plotImage.Dispose();
            StopCamera();motion.Dispose();preview.Dispose();errorClock.Dispose();js.Dispose();ReleaseSurface();
        }
        base.Dispose(disposing);
    }
    public string Test(string expr){LoadMath();return js.Eval(expr);}
    public void Call(string kind,string args=""){
        if(!started||IsDisposed||locked)return;
        try{
            locked=true;
            bool wasPanel=page>=0;
            if(!mathReady&&kind!="init"&&kind!="update"&&kind!="close"&&kind!="skin"&&
               !(kind=="desktop"&&args!="6")&&!(kind=="field"&&js.Eval("screen")=="Calculation history"))LoadMath();
            if(kind!="timer"&&kind!="update")Cancel(-1);
            var lines=js.Eval("dispatch("+Q(kind)+(args==""?"":","+args)+")",8000).Split('\n');
            ops=lines.Select(line=>line.Split('\t').Select(Decode).ToArray()).ToArray();
            state=ops.First(a=>a[0]=="state");
            var p=ops.FirstOrDefault(a=>a[0]=="panel");
            int id=p==null?-1:int.Parse(p[1]);
            if(page!=id){motion.Page();pressed=hover=-1;if(capture!=null)StopCamera();scroll=0;strips.Clear();ink.Clear();page=id;}
            extent=p==null?0:Math.Max(0,N(p[7])+N(p[6])-N(p[5]));
            scroll=Math.Min(extent,scroll);
            if(chart||p!=null&&p[8].Contains("graph"))UpdateScene();
            chart=p!=null&&p[8].Contains("graph");
            foreach(string[] a in ops){
                switch(a[0]){
                 case "timer":Schedule(int.Parse(a[1]),Math.Max(1,I(a[2])));break;
                 case "cancel":Cancel(int.Parse(a[1]));break;
                 case "preferences":host.StoreSettings(a);break;
                 case "save":
                    if(!System.Text.RegularExpressions.Regex.IsMatch(a[1],@"^991\.[\w-]+$"))break;
                    var path=Path.Combine(dir,a[1]+".json");
                    File.WriteAllText(path+".tmp",a[2],new UTF8Encoding(false));
                    if(File.Exists(path))File.Replace(path+".tmp",path,null);else File.Move(path+".tmp",path);
                    break;
                 case "size":host.ScaleWindow(a[1]);break;
                 case "beep":System.Media.SystemSounds.Asterisk.Play();break;
                 case "copy":if(a[1]!="")Clipboard.SetText(a[1]);break;
                 case "fault":Warn(a[1]);break;
                 case "ratesRequest":case "skinColor":case "file":case "png":case "photo":case "strokes":case "job":case "paste":case "zone":case "zones":
                    string[] work=a;BeginInvoke((Action)(()=>Service(work,id)));break;
                }
            }
            if(page<0&&!ContainsFocus)Focus();
            LayoutControls();Invalidate();
            if(!Pin&&page<0&&state[16]==""&&(wasPanel||kind=="btn"&&args=="30"||kind=="key"&&args==Q("Escape")))Schedule(-1,2500);
        }catch(Exception ex){Warn(ex.Message);}
        finally{locked=false;}
    }
    void Warn(string error){message=LastError=error;errorClock.Stop();errorClock.Start();Invalidate();}
    void Cancel(int id){Timer t;if(clocks.TryGetValue(id,out t)){t.Dispose();clocks.Remove(id);}}
    void Schedule(int id,int delay){
        Timer t=new Timer{Interval=delay};
        clocks[id]=t;
        t.Tick+=delegate{Cancel(id);if(id==-1)ReturnToKeys();else Call("timer",id.ToString());};t.Start();
    }
    public bool Pin;
    bool working;
    void ReturnToKeys(){
        if(IsDisposed||page>=0||working||state[16]!=""||state[1]=="1"||state[2]=="1"||state[3]!="0")return;
        host.BackToKeys(this);
    }
    async void Service(string[] a,int id){
        if(IsDisposed)return;
        try{
            if(a[0]=="ratesRequest"){FetchRates();return;}
            if(a[0]=="skinColor"&&page==id){
                using(var picker=new ColorDialog{FullOpen=true,Color=C(a[2])}){
                    if(picker.ShowDialog(host)==DialogResult.OK&&page==id)
                        Call("setColor",a[1]+","+Q("#"+(picker.Color.ToArgb()&0xffffff).ToString("x6")));
                }
                return;
            }
            if(a[0]=="paste"){Call("key",Q(Clipboard.GetText()));return;}
            if(a[0]=="file"||a[0]=="png"){
                using(var d=new SaveFileDialog{FileName=a[0]=="png"?"Graph1.png":Path.GetFileName(a[1])}){
                    if(d.ShowDialog(host)!=DialogResult.OK)return;
                    if(a[0]=="png")SaveChart(d.FileName);
                    else File.WriteAllText(d.FileName,a[2],Encoding.UTF8);
                }
                return;
            }
            if(a[0]=="job"){
                if(working){Warn("Finish the previous calculation first.");return;}
                working=true;
                try{
                    string answer=await Task.Run(delegate{
                        using(var worker=new Engine(20)){
                            worker.Eval("var self=globalThis,result;self.postMessage=function(v){result=v}");
                            if(a[3]=="big"||a[3]=="Solve")worker.Load("math.js");
                            if(a[3]!="big")worker.Load("nerdamer.js");
                            worker.Load("worker.js");
                            return worker.Eval("self.onmessage({data:"+a[2]+"}); JSON.stringify(result)",8000);
                        }
                    });
                    if(!IsDisposed&&id==page)Call("job",a[1]+","+answer);
                }finally{working=false;}
                return;
            }
            if(id!=page)return;
            if(a[0]=="zones"){
                var zones=TimeZoneInfo.GetSystemTimeZones().Select(z=>Q(z.Id));
                Call("zones","["+String.Join(",",zones)+"],"+Q(DateTime.Now.ToString("yyyy-MM-dd HH:mm")));return;
            }
            if(a[0]=="zone"){
                var t=DateTime.Parse(a[1],CultureInfo.CurrentCulture);
                Call("zone",Q(TimeZoneInfo.ConvertTimeBySystemTimeZoneId(t,a[2]).ToString("F")+" "+a[2]));return;
            }
            string text="";
            if(a[0]=="strokes"){
                if(a[1]=="clear")ink.Clear();
                if(a[1]=="undo"&&ink.Count>0)ink.RemoveAt(ink.Count-1);
                if(a[1]!="read"){SendInk();return;}
                if(ink.Count==0)return;
                text=await host.Ink(String.Join("|",ink.Select(s=>String.Join(";",s.Select(p=>(int)(p.X*3)+","+(int)(p.Y*3))))));
            }
            if(a[0]=="photo"){
                if(a[1]=="choose"){
                    using(var d=new OpenFileDialog{Filter="Image|*.jpg;*.jpeg;*.png;*.bmp;*.tif;*.tiff;*.gif"}){
                        if(d.ShowDialog(host)!=DialogResult.OK)return;
                        if(new FileInfo(d.FileName).Length>7500000)throw new Exception("Crop the image first.");
                        text=await host.Ocr(File.ReadAllBytes(d.FileName));
                    }
                }else if(a[1]=="paste"){
                    using(var image=Clipboard.GetImage())
                    using(var file=new MemoryStream()){
                        if(image==null)throw new Exception("Copy an image first.");
                        image.Save(file,ImageFormat.Png);text=await host.Ocr(file.ToArray());
                    }
                }else if(a[1]=="capture")text=await ReadCamera();
                else if(a[1]=="stop"||capture!=null){StopCamera();Call("camera","false");return;}
                else {await StartCamera();return;}
            }
            if(page==id)Call("photo",Q(text));
        }catch(Exception ex){if(!IsDisposed)Warn(ex.Message);}
    }
    void SendInk(){
        Call("ink","["+String.Join(",",ink.Select(s=>"["+String.Join(",",s.Select(p=>"["+F(p.X*2.7f)+","+F(p.Y*2.7f)+"]"))+"]"))+"]");
    }


    float ScaleFactor{get{return Width/400f;}}
    int Px(float f){return (int)Math.Round(f*ScaleFactor);}
    float X0,Y0,clipTop,clipBottom;
    void Shift(string[] a){
        switch(a[0]){
        case "panel":X0=N(a[2]);clipTop=N(a[3])+N(a[6]);clipBottom=N(a[3])+N(a[5]);Y0=clipTop-scroll;break;
        case "pane":Y0=N(a[1]);break;
        case "endpane":case "endpanel":X0=Y0=0;break;
        }
    }
    RectangleF BoundsOf(string[] a){return new RectangleF(N(a[2])+X0,N(a[3])+Y0,N(a[4]),N(a[5]));}
    protected override void OnSizeChanged(EventArgs e){base.OnSizeChanged(e);if(started&&Width>0)LayoutControls();}
    void LayoutControls(){
        if(updating)return;
        updating=true;
        float left=0,top=0,lo=0,hi=776;
        try{
            var visible=new HashSet<int>();
            foreach(var a in ops){
                if(a[0]=="panel"){left=N(a[2]);lo=N(a[3])+N(a[6]);hi=N(a[3])+N(a[5]);top=lo-scroll;}
                if(a[0]=="pane")top=N(a[1]);
                if(a[0]=="endpane")top=0;
                if(a[0]!="select"&&a[0]!="input"&&a[0]!="textarea")continue;
                int k=int.Parse(a[1]);var r=new RectangleF(left+N(a[2]),top+N(a[3]),N(a[4]),N(a[5]));
                if(r.Bottom<lo||r.Top>=hi)continue;
                visible.Add(k);
                bool combo=a[0]=="select",multi=a[0]=="textarea";
                Control box;
                if(!editors.TryGetValue(k,out box)){
                    if(combo){
                        var cb=new ChoiceBox{DropDownWidth=Math.Max(Px(r.Width),Px(230))};
                        string[] choices=a[7].Split('\u001f');
                        foreach(var option in choices)cb.Items.Add(option.Split('\u001e').Last());
                        cb.SelectionChangeCommitted+=delegate{if(!updating&&cb.SelectedIndex>=0)Call("field",k+","+Q(choices[cb.SelectedIndex].Split('\u001e')[0])+",0,0");};
                        box=cb;
                    }else{
                        var tb=new TextBox{Multiline=multi,AcceptsReturn=multi,AutoSize=false,BorderStyle=BorderStyle.None,MaxLength=multi?100000:2000,ScrollBars=multi?ScrollBars.Vertical:ScrollBars.None};
                        tb.TextChanged+=delegate{if(!updating)Call("field",k+","+Q(tb.Text)+","+tb.SelectionStart+","+(tb.SelectionStart+tb.SelectionLength));};
                        tb.MouseUp+=delegate{if(!updating)Call("focus",k+","+tb.SelectionStart+","+(tb.SelectionStart+tb.SelectionLength));};
                        tb.KeyDown+=delegate(object s,KeyEventArgs e){if(!multi&&e.KeyCode==Keys.Enter){e.SuppressKeyPress=true;Call("return",k.ToString());}};
                        box=tb;
                    }
                    box.Enter+=delegate{Invalidate();};box.Leave+=delegate{Invalidate();};
                    box.ForeColor=a[12]=="cv"?Finish.LcdInk:Color.White;
                    box.BackColor=a[12]=="cv"?Finish.Lcd:C(a[13]=="grow"?"#21262b":"#191c24");
                    editors[k]=box;Controls.Add(box);
                }
                box.Font=Face("Segoe UI",Math.Max(10,Px(14)));
                box.Bounds=new Rectangle(Px(r.Left+6),Px(r.Top+7),Math.Max(Px(r.Width-12),12),Px(r.Height-12));
                box.Visible=r.Top>=lo-3&&r.Bottom<=hi+4;
                if(combo)((ComboBox)box).SelectedIndex=Array.FindIndex(a[7].Split('\u001f'),t=>t.Split('\u001e')[0]==a[6]);
                else if(box.Text.Replace("\r\n","\n")!=a[6].Replace("\r\n","\n")||a[10]=="1"){
                    var tb=(TextBox)box;tb.Text=multi?a[6].Replace("\r\n","\n").Replace("\n","\r\n"):a[6];tb.Select(I(a[8]),Math.Max(0,I(a[9])-I(a[8])));
                }
                if(a[10]=="1"&&box.Visible)box.Focus();
            }
            foreach(int key in editors.Keys.Where(k=>!visible.Contains(k)).ToArray()){editors[key].Dispose();editors.Remove(key);}
            if(page<0&&!Focused)Focus();
        }finally{updating=false;}
    }
    static string KeyName(Keys k){
        switch(k){
         case Keys.Left:case Keys.Up:case Keys.Right:case Keys.Down:return "Arrow"+k;
         case Keys.Enter:return "Enter";case Keys.Back:return "Backspace";
         case Keys.Home:case Keys.End:case Keys.Tab:case Keys.Delete:case Keys.Escape:return k.ToString();
         default:return null;
        }
    }
    protected override bool ProcessCmdKey(ref Message msg,Keys key){
        if(host.Shortcut(key))return true;
        Keys k=key&Keys.KeyCode;
        if((key&Keys.Control)!=0){
            if(k==Keys.Oemplus||k==Keys.Add||k==Keys.Subtract||k==Keys.OemMinus||k==Keys.D0){
                host.ScaleWindow(k==Keys.D0?"reset":k==Keys.Oemplus||k==Keys.Add?"larger":"smaller");return true;
            }
            if(page<0){
                if(k==Keys.C){Call("copy");return true;}
                if(k==Keys.V){Call("key",Q(Clipboard.GetText()));return true;}
                if(k==Keys.A){Call("selectall");return true;}
            }
        }
        if(k==Keys.F9){
            if(page>=0||state[16]!="")Warn("Close panels and clear the expression first.");
            else BeginInvoke((Action)ReturnToKeys);
            return true;
        }
        if(k==Keys.Escape||Focused){
            var name=KeyName(k);
            if(name!=null){Call("key",Q(name)+","+((key&Keys.Shift)!=0?"true":"false"));return true;}
        }
        return base.ProcessCmdKey(ref msg,key);
    }
    protected override void OnKeyPress(KeyPressEventArgs e){
        if(!Char.IsControl(e.KeyChar)){Call("key",Q(e.KeyChar.ToString()));e.Handled=true;}
        base.OnKeyPress(e);
    }
    struct Target {
        public RectangleF rect;
        public int key;
        public string type;
        public float max;
    }
    readonly List<Target> targets=new List<Target>();
    Target held;
    PointF downAt;
    bool moved;
    float startScroll,startX;
    int strip=-1;
    void Mark(RectangleF rect,int key,string type,float max=0){targets.Add(new Target{rect=rect,key=key,type=type,max=max});}
    Target Find(PointF at,string type=null){
        for(int i=targets.Count-1;i>=0;i--){
            Target t=targets[i];if(type!=null&&t.type!=type||!t.rect.Contains(at))continue;
            if(t.type=="joy"){
                float dx=at.X*Unit-540,dy=at.Y*Unit-764.5f;
                t.key=dx*dx+dy*dy<29*29?74:Math.Abs(dy)*171>Math.Abs(dx)*124.5?(dy<0?72:73):(dx<0?70:71);
            }
            return t;
        }
        return new Target{key=-1,type=""};
    }
    PointF At(MouseEventArgs e){return new PointF(e.X/ScaleFactor,e.Y/ScaleFactor);}
    void Graph(string action,PointF p,float delta=0){Call("graph",Q(action)+","+F(p.X)+","+F(p.Y-56)+","+F(delta));}
    void ScrollPage(float to){scroll=Math.Max(0,Math.Min(extent,to));LayoutControls();Invalidate();}
    void Pan(Target t,float to){strips[t.key]=Math.Max(0,Math.Min(t.max,to));Invalidate();}
    protected override void OnMouseWheel(MouseEventArgs e){
        var p=At(e);var t=Find(p,"strip");
        if((ModifierKeys&Keys.Control)!=0)host.ScaleWindow(e.Delta>0?"larger":"smaller");
        else if(t.key>=0)motion.Scroll(t.key,strips[t.key],-e.Delta*.85f,t.max,v=>Pan(t,v));
        else if(Find(p,"sample").key>=0&&ops.Any(a=>a[0]=="panel"&&a[8].Contains("skins")))Call("skin",e.Delta>0?"-1":"1");
        else if(chart)Graph("wheel",p,-e.Delta);
        else if(extent>0)motion.Scroll(-1,scroll,-e.Delta*.72f,extent,ScrollPage);
    }
    protected override void OnMouseDown(MouseEventArgs e){
        base.OnMouseDown(e);if(e.Button!=MouseButtons.Left)return;
        if(chart)GrabGraphSelection();
        motion.StopScroll();Cancel(-1);Focus();Capture=true;downAt=At(e);held=Find(downAt);pressed=held.type=="glyph"?-1:held.key;moved=false;startScroll=scroll;
        Target row=Find(downAt,"strip");strip=row.key;if(strip>=0)startX=strips[strip];
        if(held.type=="plotSlider")SlideGraph(downAt.X,false);
        if(held.type=="chart")Graph("pointerdown",downAt);
        if(held.type=="ink"){ink.Add(new List<PointF>());AddPoint(downAt);}
        Invalidate();
    }
    void AddPoint(PointF p){if(ink.Count>0&&held.rect.Contains(p))ink.Last().Add(new PointF(p.X-held.rect.X,p.Y-held.rect.Y));Invalidate();}
    protected override void OnMouseMove(MouseEventArgs e){
        var p=At(e);var t=Find(p);
        if(Capture&&e.Button==MouseButtons.Left){
            float dx=p.X-downAt.X,dy=p.Y-downAt.Y;
            moved|=Math.Abs(dx)>5||Math.Abs(dy)>5;
            if(held.type=="plotSlider")SlideGraph(p.X,false);
            else if(held.type=="chart")Graph("pointermove",p);
            else if(held.type=="ink")AddPoint(p);
            else if(moved&&strip>=0)Pan(targets.FirstOrDefault(a=>a.type=="strip"&&a.key==strip),startX-dx);
            else if(moved&&page>=0&&held.type!="sample")ScrollPage(startScroll-dy);
        }
        int hot=t.type=="glyph"?-1:t.key;
        Cursor=t.type=="glyph"?Cursors.IBeam:hot<0?Cursors.Default:Cursors.Hand;
        if(hover!=hot){hover=hot;Invalidate();}
    }
    protected override void OnMouseLeave(EventArgs e){hover=-1;Invalidate();}
    protected override void OnMouseUp(MouseEventArgs e){
        var p=At(e);var t=Find(p);if(page<0)motion.Release(pressed);Capture=false;pressed=-1;Invalidate();
        if(e.Button!=MouseButtons.Left)return;
        if(held.type=="plotSlider"){SlideGraph(p.X,true);return;}
        if(held.type=="chart"){Graph("lostpointercapture",p);return;}
        if(held.type=="ink"){SendInk();return;}
        if(moved&&held.type=="sample"&&ops.Any(a=>a[0]=="panel"&&a[8].Contains("skins"))){Call("skin",p.X>downAt.X?"-1":"1");return;}
        if(t.key!=held.key||moved&&page>=0)return;
        if(t.type=="plotKey")PressPlot(t.key-GraphKeys);
        else if(t.type=="button")Call("click",t.key.ToString());
        else if(t.type=="key"||t.type=="joy")Call("btn",t.key.ToString());
        else if(t.type=="glyph")Call("cursor",(t.key+(t.key<state[16].Length&&p.X>t.rect.Left+t.rect.Width/2&&state[16].ElementAtOrDefault(t.key)!='□'?1:0)).ToString());
        else if(t.type=="outside")Call("close");
    }
}
