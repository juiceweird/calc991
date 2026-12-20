using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Windows.Media.Ocr;
using Windows.Graphics.Imaging;
using Windows.Storage;
using Windows.UI.Input.Inking;
using Windows.Storage.Streams;
using System.Collections.Generic;
using System.Reflection;
[assembly:AssemblyTitle("Calc 991 Desktop")]
[assembly:AssemblyDescription("Offline scientific calculator")]
[assembly:AssemblyProduct("Calc 991 Desktop")]
[assembly:AssemblyVersion("1.3.0.0")]
[assembly:AssemblyFileVersion("1.3.0.0")]
partial class Calc : Form {
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 [STAThread] static void Main(){
 try{if(!SetProcessDpiAwarenessContext(new IntPtr(-4)))SetProcessDPIAware();}
 catch(EntryPointNotFoundException){SetProcessDPIAware();}
 Application.EnableVisualStyles();Application.Run(new Calc());}

 static System.Threading.Tasks.Task<T> ReadOperation<T>(Windows.Foundation.IAsyncOperation<T> operation){
 var tcs=new System.Threading.Tasks.TaskCompletionSource<T>();
 operation.Completed=(op,status)=>{try{tcs.SetResult(op.GetResults());}catch(Exception ex){tcs.SetException(ex);}};
 return tcs.Task;
 }

 static async System.Threading.Tasks.Task<string> ReadImage(byte[] bytes){
 if(bytes.Length>7500000)throw new Exception("Choose a smaller image.");
 using(var stream=new InMemoryRandomAccessStream()){
 using(var writer=new DataWriter(stream)){
 writer.WriteBytes(bytes);await ReadOperation(writer.StoreAsync());writer.DetachStream();
 }
 stream.Seek(0);
 var dec=await ReadOperation(BitmapDecoder.CreateAsync(stream));
 if(dec.PixelWidth>OcrEngine.MaxImageDimension||dec.PixelHeight>OcrEngine.MaxImageDimension)throw new Exception("Please crop the expression.");
 var engine=OcrEngine.TryCreateFromUserProfileLanguages();
 if(engine==null)throw new Exception("Install a Windows OCR language.");
 using(var img=await ReadOperation(dec.GetSoftwareBitmapAsync(BitmapPixelFormat.Bgra8,BitmapAlphaMode.Premultiplied))){
 var result=await ReadOperation(engine.RecognizeAsync(img));return result.Text;
 }}
 }
 static async System.Threading.Tasks.Task<string> ReadInk(string data){
 var engine=new InkRecognizerContainer();
 if(engine.GetRecognizers().Count==0)throw new Exception("No Windows handwriting language installed. Use the symbol pad instead.");
 var builder=new InkStrokeBuilder();
 var strokes=new InkStrokeContainer();
 foreach(string part in data.Split('|')){
 var points=new List<Windows.Foundation.Point>();
 foreach(string pair in part.Split(';')){
 string[] xy=pair.Split(',');
 points.Add(new Windows.Foundation.Point(Int32.Parse(xy[0]),Int32.Parse(xy[1])));
 }
 if(points.Count>1)strokes.AddStroke(builder.CreateStroke(points));
 }
 var result=await ReadOperation(engine.RecognizeAsync(strokes,InkRecognitionTarget.All));
 var pieces=new List<string>();
 foreach(var item in result){var candidates=item.GetTextCandidates();if(candidates.Count>0)pieces.Add(candidates[0]);}
 return String.Join("",pieces);
 }
// Size is specified for the client area. Windows owns the title bar and frame.
 // Android capture: columns 0..1079, rows 270..2363. Excludes system and advertising space.
 const double Aspect=1080.0/2094.0;
 const int DefaultHeight=875;
 const int WM_SIZING=0x214, WM_ENTERSIZEMOVE=0x231, WM_EXITSIZEMOVE=0x232,
   WM_DPICHANGED=0x02E0, WM_DISPLAYCHANGE=0x7E, WM_SETTINGCHANGE=0x1A,
   WM_SYSCOMMAND=0x112, WM_WINDOWPOSCHANGING=0x46, WM_NCLBUTTONDBLCLK=0xA3;
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr wnd);
 [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr wnd);
 [StructLayout(LayoutKind.Sequential)] struct Rect {
   public int L,T,R,B;
   public Rectangle Box {get{return Rectangle.FromLTRB(L,T,R,B);}}
   public Rect(Rectangle b){ L=b.Left;T=b.Top;R=b.Right;B=b.Bottom; }
 }
 [StructLayout(LayoutKind.Sequential)] struct WindowPos {
   public IntPtr hwnd,after;
   public int x,y,cx,cy;
   public uint flags;
 }
 static int Round(double v){return (int)Math.Round(v,MidpointRounding.AwayFromZero);}
 static int Limit(int value,int min,int max){return Math.Min(max,Math.Max(min,value));}
 bool ready,internalMove,dragging,dragSized,queued,fitMode;
 double heightDip=DefaultHeight,restoreDip=DefaultHeight;
 Rectangle dragStart;
 string device="";
 int dpi=96;
 int CurrentDpi(){
   try{return Math.Max(96,(int)GetDpiForWindow(Handle));}
   catch(EntryPointNotFoundException){using(Graphics g=CreateGraphics())return Round(g.DpiY);}
 }
 Size Trim(){return new Size(Math.Max(0,Width-ClientSize.Width),Math.Max(0,Height-ClientSize.Height));}
 static int Usable(Rectangle area,Size frame){
   return Math.Max(1,Math.Min(area.Height-frame.Height,(int)((area.Width-frame.Width)/Aspect)));
 }
 static Size RatioSize(double h,Rectangle area,Size frame,int d){
   int max=Usable(area,frame),min=Math.Min(max,Round(568*d/96.0));
   int height=Limit(Round(h),min,max);
   return new Size(Round(height*Aspect)+frame.Width,height+frame.Height);
 }
 static Rectangle Contain(Rectangle box,Rectangle area){
   return new Rectangle(Limit(box.X,area.Left,area.Right-box.Width),Limit(box.Y,area.Top,area.Bottom-box.Height),box.Width,box.Height);
 }
 // Anchor the opposite corner. When one edge is dragged, center the perpendicular pair.
 static Rectangle DragRect(Rectangle start,Rectangle raw,int edge,Rectangle area,Size frame,int d){
   bool left=edge==1||edge==4||edge==7, top=edge==3||edge==4||edge==5;
   int w=raw.Width-frame.Width,h=raw.Height-frame.Height;
   bool horizontal=edge==1||edge==2, vertical=edge==3||edge==6;
   double wanted=horizontal?w/Aspect:vertical?h:(w*Aspect+h)/(1+Aspect*Aspect);
   Size sz=RatioSize(wanted,area,frame,d);
   int x=vertical?start.X+(start.Width-sz.Width)/2:left?start.Right-sz.Width:start.Left;
   int y=horizontal?start.Y+(start.Height-sz.Height)/2:top?start.Bottom-sz.Height:start.Top;
   return Contain(new Rectangle(x,y,sz.Width,sz.Height),area);
 }
 void ResizeOn(Screen screen,Rectangle hint,bool center){
   if(!ready||internalMove||WindowState!=FormWindowState.Normal||IsDisposed)return;
   Rectangle work=screen.WorkingArea;
   int scale=CurrentDpi();
   Size trim=Trim();
   Size sz=RatioSize(fitMode?Usable(work,trim):heightDip*scale/96,work,trim,scale);
   Rectangle box=new Rectangle(hint.Location,sz);
   if(center)box.Offset((hint.Width-sz.Width)/2,(hint.Height-sz.Height)/2);
   // During a cross-monitor drag let the caption follow the pointer until release.
   if(!dragging)box=Contain(box,work);
   device=screen.DeviceName;dpi=scale;
   if(box!=Bounds){
    internalMove=true;
    try{Bounds=box;}finally{internalMove=false;}
   }
 }
 void QueueFit(){
   if(!ready||queued||!IsHandleCreated||IsDisposed)return;
   queued=true;BeginInvoke((MethodInvoker)delegate{
    queued=false;
    if(ready&&!dragging&&!internalMove&&!IsDisposed&&WindowState==FormWindowState.Normal)
      ResizeOn(Screen.FromHandle(Handle),Bounds,false);
   });
 }
 void SizeCommand(string cmd){
   if(WindowState!=FormWindowState.Normal)return;
   var s=Screen.FromHandle(Handle);
   if(cmd=="fit"){
     if(!fitMode)restoreDip=heightDip;
     fitMode=!fitMode;
     if(!fitMode)heightDip=restoreDip;
   }else{
     fitMode=false;
     int d=CurrentDpi();
     int target=cmd=="reset"?Round(DefaultHeight*d/96.0):Round(ClientSize.Height*(cmd=="larger"?1.1:1/1.1));
     heightDip=cmd=="reset"?DefaultHeight:(RatioSize(target,s.WorkingArea,Trim(),d).Height-Trim().Height)*96.0/d;
   }
   ResizeOn(s,Bounds,true);
 }
 void LoadPlacement(){
   // Start on the display containing the pointer. Size preference is stored in logical pixels.
   Screen screen=Screen.FromPoint(Cursor.Position);
   try{
    int saved;
    if(int.TryParse(File.ReadAllText(PreferenceFile()),out saved)&&saved>=300&&saved<12000)heightDip=saved;
   }catch(IOException){}catch(UnauthorizedAccessException){}
   ready=true;ResizeOn(screen,screen.WorkingArea,true);
   ResizeOn(screen,screen.WorkingArea,true);
 }
 string PreferenceFile(){
   return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Calc991Desktop","window-height.txt");
 }
 protected override void OnFormClosed(FormClosedEventArgs e){
   ready=false;
   try{string p=PreferenceFile();Directory.CreateDirectory(Path.GetDirectoryName(p));File.WriteAllText(p,Round(heightDip).ToString());}
   catch(IOException){}catch(UnauthorizedAccessException){}
   base.OnFormClosed(e);
 }
 protected override void OnLocationChanged(EventArgs e){
   base.OnLocationChanged(e);
   if(ready&&!dragging&&!internalMove&&IsHandleCreated&&WindowState==FormWindowState.Normal){
    var s=Screen.FromHandle(Handle);
    if(device!=s.DeviceName||CurrentDpi()!=dpi||!s.WorkingArea.Contains(Bounds))QueueFit();
   }
 }
 protected override void WndProc(ref Message msg){
   if(!ready){base.WndProc(ref msg);return;}
   int code=msg.Msg;
   if((code==WM_SYSCOMMAND&&((long)msg.WParam&0xfff0)==0xf030)||
     (code==WM_NCLBUTTONDBLCLK&&msg.WParam.ToInt64()==2)){
     SizeCommand("fit");msg.Result=IntPtr.Zero;return;
   }
   if(code==WM_ENTERSIZEMOVE){dragging=true;dragSized=false;dragStart=Bounds;}
   if(code==WM_SIZING&&msg.LParam!=IntPtr.Zero){
     var raw=((Rect)Marshal.PtrToStructure(msg.LParam,typeof(Rect))).Box;
     if(!dragging)dragStart=Bounds;
     var screen=Screen.FromHandle(Handle);
     var next=DragRect(dragStart,raw,msg.WParam.ToInt32(),screen.WorkingArea,Trim(),CurrentDpi());
     Marshal.StructureToPtr(new Rect(next),msg.LParam,false);dragSized=true;fitMode=false;
     msg.Result=(IntPtr)1;return;
   }
   if(code==WM_DPICHANGED&&msg.LParam!=IntPtr.Zero){
     // The suggested rectangle is in destination pixels. Let Windows update the frame, then measure it again.
     var hint=((Rect)Marshal.PtrToStructure(msg.LParam,typeof(Rect))).Box;
     if(!internalMove){
      internalMove=true;
      try{Bounds=hint;}finally{internalMove=false;}
      ResizeOn(Screen.FromRectangle(hint),Bounds,false);
      if(dragging)dragStart=Bounds;
     }
     QueueFit();msg.Result=IntPtr.Zero;return;
   }
   if(code==WM_WINDOWPOSCHANGING&&!dragging&&!internalMove&&msg.LParam!=IntPtr.Zero&&WindowState==FormWindowState.Normal){
     base.WndProc(ref msg);
     var p=(WindowPos)Marshal.PtrToStructure(msg.LParam,typeof(WindowPos));
     if((p.flags&1)==0&&p.cx>120&&p.cy>120&&!IsZoomed(Handle)){
       var area=Screen.FromRectangle(new Rectangle((p.flags&2)==0?p.x:Left,(p.flags&2)==0?p.y:Top,p.cx,p.cy)).WorkingArea;
       var frame=Trim();
       if(Math.Abs((p.cx-frame.Width)-(p.cy-frame.Height)*Aspect)>1){
        var sz=RatioSize(Math.Min(p.cy-frame.Height,(p.cx-frame.Width)/Aspect),area,frame,CurrentDpi());
        p.cx=sz.Width;p.cy=sz.Height;
        Marshal.StructureToPtr(p,msg.LParam,false);
       }
     }
     return;
   }
   base.WndProc(ref msg);
   if(code==WM_EXITSIZEMOVE){
     dragging=false;
     if(dragSized)heightDip=ClientSize.Height*96.0/CurrentDpi();
     ResizeOn(Screen.FromHandle(Handle),Bounds,false);
   }
   if(code==WM_DISPLAYCHANGE||code==WM_SETTINGCHANGE)QueueFit();
   if(code==5&&!internalMove&&msg.WParam.ToInt64()==2&&IsHandleCreated){
    BeginInvoke((MethodInvoker)delegate{
      if(ready&&WindowState==FormWindowState.Maximized){
        WindowState=FormWindowState.Normal;
        if(!fitMode)SizeCommand("fit");
        else QueueFit();
      }
    });
   }
   if(code==5&&!internalMove&&!dragging&&msg.WParam.ToInt64()==0&&ClientSize.Height>100&&
     Math.Abs(ClientSize.Width-ClientSize.Height*Aspect)>1)QueueFit();
 }

 Calc(){
 Text="Calc 991 · Desktop";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
 AutoScaleMode=AutoScaleMode.None;
 StartPosition=FormStartPosition.Manual;
 var home=Screen.FromPoint(Cursor.Position).WorkingArea;
 ClientSize=new Size(Round(700*Aspect),700);
 Location=new Point(home.Left+(home.Width-Width)/2,home.Top+(home.Height-Height)/2);
 Load+=delegate{LoadPlacement();};
 BackColor=Color.FromArgb(22,25,28);
 StartPad();
 }
 public async void OpenFull(bool pin=false){
 if(pad.Loading||view!=null)return;
 pad.Loading=true;
 pad.Invalidate();
 view=new WebView2();
 view.Dock=DockStyle.Fill;
 Controls.Add(view);view.SendToBack();
 try{
 var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Calc991Desktop","Browser"));
 if(IsDisposed)return;
 await view.EnsureCoreWebView2Async(env);
 if(IsDisposed)return;
 var core=view.CoreWebView2;
 core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.AreDevToolsEnabled=false;core.Settings.IsStatusBarEnabled=false;core.Settings.IsZoomControlEnabled=false;core.Settings.IsPinchZoomEnabled=false;
 string uri=new Uri(Path.Combine(Application.StartupPath,"Calculator.html")).AbsoluteUri;
 core.NavigationStarting+=(s,e)=>{if(e.Uri!=uri)e.Cancel=true;};
 core.NewWindowRequested+=(s,e)=>e.Handled=true;
 core.WebMessageReceived+=async (s,e)=>{
 if(e.Source!=uri||view==null||view.CoreWebView2!=core)return;
 string msg=e.TryGetWebMessageAsString();
 if(msg==null||msg.Length>10000000)return;
 if(msg.StartsWith("state:")){ReceiveState(msg.Substring(6));return;}
 if(msg=="native"){BeginInvoke((MethodInvoker)LeaveWeb);return;}
 if(msg=="larger"||msg=="smaller"||msg=="reset"||msg=="fit"){SizeCommand(msg);return;}
 if(msg.StartsWith("frame:")||msg.StartsWith("ink:")){
 try{
 string reply=msg.StartsWith("frame:")?await ReadImage(Convert.FromBase64String(msg.Substring(6))):await ReadInk(msg.Substring(4));
 core.PostWebMessageAsString(reply);
 }catch(Exception ex){core.PostWebMessageAsString("ERROR "+ex.Message);}
 return;
 }
 if(msg!="scan")return;
 using(var dlg=new OpenFileDialog{Filter="Image|*.png;*.jpg;*.jpeg;*.bmp;*.tif;*.tiff"}){
 if(dlg.ShowDialog(this)!=DialogResult.OK)return;
 try{
 var ocr=OcrEngine.TryCreateFromUserProfileLanguages();if(ocr==null)throw new Exception("Install a Windows OCR language pack.");
 var file=await ReadOperation(StorageFile.GetFileFromPathAsync(dlg.FileName));
 using(var stream=await ReadOperation(file.OpenReadAsync())){
 var dec=await ReadOperation(BitmapDecoder.CreateAsync(stream));
 if(dec.PixelWidth>OcrEngine.MaxImageDimension||dec.PixelHeight>OcrEngine.MaxImageDimension)throw new Exception("Crop the image to the expression and try again.");
 using(var img=await ReadOperation(dec.GetSoftwareBitmapAsync(BitmapPixelFormat.Bgra8,BitmapAlphaMode.Premultiplied))){
 var result=await ReadOperation(ocr.RecognizeAsync(img));core.PostWebMessageAsString(result.Text);
 }}
 }catch(Exception ex){MessageBox.Show(this,ex.Message,"Image recognition");}
 }};
 core.NavigationCompleted+=async (sender,args)=>{
   try{
     if(!args.IsSuccess)throw new IOException("Unable to load Calculator.html.");
     if(pad.Loading)await InitializePage(core,pin);
   }catch(Exception ex){StartupError(ex);}
 };
 core.Navigate(uri);
 }catch(Exception ex){StartupError(ex);}
 }
}


