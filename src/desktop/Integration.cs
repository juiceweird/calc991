using System;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Diagnostics;
using System.Drawing;
using System.Runtime.InteropServices;

partial class Calc {
    const int ShowApp=0x991;
    [DllImport("user32.dll")]static extern bool RegisterHotKey(IntPtr handle,int id,uint modifiers,uint vk);
    [DllImport("user32.dll")]static extern bool UnregisterHotKey(IntPtr handle,int id);
    readonly Timer updateTimer=new Timer{Interval=12000};
    NotifyIcon tray;
    bool automatic=true,checking,hotkey=true,registered,updateReady;
    string lastCheck="";
    static readonly Version Current=typeof(Calc).Assembly.GetName().Version;
    const string Releases="https://github.com/juiceweird/calc991/releases/latest";
    string IntegrationPath{get{return Path.Combine(Path.GetDirectoryName(PreferenceFile()),"integration.txt");}}
    static string Today{get{return DateTime.UtcNow.ToString("yyyyMMdd");}}
    void SaveIntegration(){
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(IntegrationPath));
            File.WriteAllLines(IntegrationPath,new[]{automatic?"1":"0",hotkey?"1":"0",lastCheck});
        }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    void RegisterToggle(){
        if(registered)UnregisterHotKey(Handle,ShowApp);
        registered=hotkey&&RegisterHotKey(Handle,ShowApp,0x4003,(uint)Keys.K);
    }
    void InitializeIntegration(){
        try{
            if(File.Exists(IntegrationPath)){
                var a=File.ReadAllLines(IntegrationPath);
                if(a.Length>=3){automatic=a[0]=="1";hotkey=a[1]=="1";lastCheck=a[2];}
            }
        }catch(IOException){}catch(UnauthorizedAccessException){}
        RegisterToggle();
        var menu=new ContextMenuStrip{Renderer=new DeskRenderer(),BackColor=frameColor,ForeColor=Color.WhiteSmoke,ShowImageMargin=false};
        menu.Items.Add("Show Calc991",null,delegate{Reveal();});
        menu.Items.Add("Check for updates",null,delegate{Reveal();CheckNow(true);});
        menu.Items.Add("Exit",null,delegate{Close();});
        tray=new NotifyIcon{Text="Calc991 "+Current.ToString(3),Icon=Icon,Visible=true,ContextMenuStrip=menu};
        tray.MouseClick+=delegate(object sender,MouseEventArgs e){if(e.Button==MouseButtons.Left)ToggleVisibility();};
        tray.BalloonTipClicked+=delegate{if(updateReady)OpenRelease();};
        updateTimer.Tick+=delegate{
            updateTimer.Interval=3600000;
            if(automatic&&Today!=lastCheck)CheckNow(false);
        };
        updateTimer.Start();
    }
    void EndIntegration(){
        if(registered&&IsHandleCreated)UnregisterHotKey(Handle,ShowApp);
        registered=false;updateTimer.Dispose();
        if(tray!=null){tray.Visible=false;tray.ContextMenuStrip.Dispose();tray.Dispose();tray=null;}
    }
    void Reveal(){
        Show();if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
        Activate();QueueFit();
    }
    void ToggleVisibility(){
        if(!Enabled)return;
        if(Visible&&WindowState==FormWindowState.Normal&&ContainsFocus)Hide();else Reveal();
    }
    void ExtraMenu(ContextMenuStrip menu){
        var system=new ToolStripMenuItem("Windows options");
        system.DropDown.BackColor=frameColor;
        system.DropDown.Renderer=new DeskRenderer();
        system.DropDownItems.Add("Hide in system tray",null,delegate{Hide();});
        system.DropDownItems.Add((registered?"✓  ":"")+"Global shortcut    Ctrl+Alt+K"+(hotkey&&!registered?" (busy)":""),null,delegate{
            hotkey=!hotkey;RegisterToggle();SaveIntegration();
            if(hotkey&&!registered)MessageBox.Show(this,"Another app is using Ctrl+Alt+K.","Calc991");
        });
        system.DropDownItems.Add((automatic?"✓  ":"")+"Automatic update alerts",null,delegate{automatic=!automatic;SaveIntegration();});
        menu.Items.Add(system);
        menu.Items.Add("Back up data…",null,delegate{BeginInvoke((Action)(()=>BackupDialog(false)));});
        menu.Items.Add("Restore backup…",null,delegate{BeginInvoke((Action)(()=>BackupDialog(true)));});
        menu.Items.Add(updateReady?"Update available…":"Check for updates    v"+Current.ToString(3),null,delegate{BeginInvoke((Action)(()=>CheckNow(true)));});
        foreach(ToolStripItem i in menu.Items)i.Padding=new Padding(6,4,6,4);
    }
    internal static string Download(bool rates){
        // Use TLS 1.2 in the standalone .NET Framework host.
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        string link=rates?"https://api.coinbase.com/v2/exchange-rates?currency=USD":"https://api.github.com/repos/juiceweird/calc991/releases/latest";
        var request=(HttpWebRequest)WebRequest.Create(link);
        request.UserAgent="Calc991/"+Current.ToString(3);
        request.Timeout=request.ReadWriteTimeout=12000;
        request.Accept="application/json";
        request.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
        using(var reply=request.GetResponse())
        using(var input=reply.GetResponseStream())
        using(var buffer=new MemoryStream()){
            var b=new byte[8192];int n;
            while((n=input.Read(b,0,b.Length))>0){
                if(buffer.Length+n>512000)throw new InvalidDataException();
                buffer.Write(b,0,n);
            }
            return Encoding.UTF8.GetString(buffer.GetBuffer(),0,(int)buffer.Length);
        }
    }
    internal static Version ParseRelease(string json){
        Match tag=Regex.Match(json,"\"tag_name\"\\s*:\\s*\"v?(\\d+\\.\\d+\\.\\d+)\"");
        if(!tag.Success)throw new InvalidDataException();
        return new Version(tag.Groups[1].Value);
    }
    void OpenRelease(){
        try{Process.Start(new ProcessStartInfo(Releases){UseShellExecute=true});}
        catch(Exception){MessageBox.Show(this,Releases,"Calc991 downloads");}
    }
    async void CheckNow(bool manual){
        if(checking)return;
        checking=true;
        try{
            var latest=await Task.Run(()=>ParseRelease(Download(false)));
            if(IsDisposed||tray==null)return;
            if(restoring)return;
            lastCheck=Today;SaveIntegration();updateReady=latest>Current;
            string body="Calc991 "+latest+" is available.";
            if(manual){
                if(!updateReady)MessageBox.Show(this,"Your version is "+Current.ToString(3)+". No newer stable release was found.","Calc991");
                else if(MessageBox.Show(this,body+" Open the GitHub release?","Calc991",MessageBoxButtons.YesNo)==DialogResult.Yes)OpenRelease();
            }else if(automatic&&updateReady)tray.ShowBalloonTip(8000,"Calc991 update",body+" Click to view on GitHub.",ToolTipIcon.Info);
        }catch(Exception){
            if(manual&&!IsDisposed)MessageBox.Show(this,"Could not reach GitHub. Check your connection and try again.","Calc991");
        }finally{checking=false;}
    }
}
internal sealed partial class NativePad {
    bool fetchingRates;
    async void FetchRates(){
        if(fetchingRates)return;
        fetchingRates=true;
        string json="";
        try{json=await Task.Run(()=>Calc.Download(true));}catch(Exception){}
        fetchingRates=false;
        if(!IsDisposed)Call("rates",Q(json)+","+Q(DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm 'UTC'")));
    }
}
