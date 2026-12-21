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
    readonly bool installed=Updates.Installed;
    bool install=true;
    Version staged;
    System.Threading.CancellationTokenSource transfer;
    bool AutoInstall{get{return installed&&automatic&&install;}}
    void SetUpdates(bool checks,bool apply){
        automatic=checks;install=apply;lastCheck="";
        SaveIntegration();
        if(transfer!=null)transfer.Cancel();
        if(installed&&!AutoInstall){
            bool ignored;
            staged=Updates.Resume(false,out ignored);
        }
    }
    static readonly Version Current=typeof(Calc).Assembly.GetName().Version;
    const string Releases="https://github.com/juiceweird/calc991/releases/latest";
    string IntegrationPath{get{return Path.Combine(Path.GetDirectoryName(PreferenceFile()),"integration.txt");}}
    static string Today{get{return DateTime.UtcNow.ToString("yyyyMMdd");}}
    void SaveIntegration(){
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(IntegrationPath));
            File.WriteAllLines(IntegrationPath,new[]{automatic?"1":"0",hotkey?"1":"0",lastCheck,install?"1":"0"});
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
                if(a.Length>=3){automatic=a[0]=="1";hotkey=a[1]=="1";lastCheck=a[2];install=a.Length<4||a[3]=="1";}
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
        if(installed){
            bool failed;
            staged=Updates.Resume(AutoInstall,out failed);
            updateReady=staged!=null||failed;
            if(failed){
                lastCheck=Today;SaveIntegration();
                tray.ShowBalloonTip(10000,"Calc991 update","Installation failed. Check for updates to retry or click to view the release.",ToolTipIcon.Warning);
            }
        }
        updateTimer.Start();
    }
    void EndIntegration(){
        if(registered&&IsHandleCreated)UnregisterHotKey(Handle,ShowApp);
        if(transfer!=null)transfer.Cancel();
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
        system.DropDownItems.Add(new ToolStripSeparator());
        if(installed)system.DropDownItems.Add((AutoInstall?"✓  ":"")+"Install updates on exit",null,delegate{SetUpdates(true,true);});
        system.DropDownItems.Add((automatic&&!AutoInstall?"✓  ":"")+"Notify me about updates",null,delegate{SetUpdates(true,false);});
        system.DropDownItems.Add((!automatic?"✓  ":"")+"Manual updates only",null,delegate{SetUpdates(false,false);});
        menu.Items.Add(system);
        menu.Items.Add("Back up data…",null,delegate{BeginInvoke((Action)(()=>BackupDialog(false)));});
        menu.Items.Add("Restore backup…",null,delegate{BeginInvoke((Action)(()=>BackupDialog(true)));});
        menu.Items.Add(staged!=null?"Install v"+staged+" on exit…":checking?"Checking for updates…":updateReady?"Update available…":"Check for updates    v"+Current.ToString(3),null,delegate{BeginInvoke((Action)(()=>CheckNow(true)));});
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
        if(checking||restoring)return;
        if(staged!=null){
            if(manual)MessageBox.Show(this,"Version "+staged+" will install when you exit Calc991. Change Windows options to cancel.","Calc991");
            return;
        }
        checking=true;
        var cancel=transfer=new System.Threading.CancellationTokenSource();
        try{
            string json=await Task.Run(()=>Download(false));
            if(IsDisposed||tray==null||restoring||cancel.IsCancellationRequested)return;
            Version latest=ParseRelease(json);
            updateReady=latest>Current;
            if(!updateReady){
                lastCheck=Today;SaveIntegration();
                if(manual)MessageBox.Show(this,"Your version is "+Current.ToString(3)+". No newer stable release was found.","Calc991");
                return;
            }
            string body="Calc991 "+latest+" is available.";
            if(AutoInstall){
                string signature=Updates.Signature(json);
                try{
                    await Task.Run(()=>Updates.Stage(latest,signature,cancel.Token));
                    if(IsDisposed||tray==null||restoring||cancel.IsCancellationRequested)return;
                    staged=latest;lastCheck=Today;SaveIntegration();
                    body="Version "+latest+" is ready. Exit Calc991 to install it.";
                    if(manual)MessageBox.Show(this,body,"Calc991");
                    else tray.ShowBalloonTip(8000,"Calc991 update",body,ToolTipIcon.Info);
                    return;
                }catch(Exception){
                    if(IsDisposed||tray==null||restoring||cancel.IsCancellationRequested)return;
                    body+=" Could not download or verify the installer. Nothing will be installed automatically.";
                }
            }
            lastCheck=Today;SaveIntegration();
            if(manual){
                if(MessageBox.Show(this,body+" Open the GitHub release?","Calc991",MessageBoxButtons.YesNo)==DialogResult.Yes)OpenRelease();
            }else if(automatic)tray.ShowBalloonTip(8000,"Calc991 update",body+" Click to view on GitHub.",ToolTipIcon.Info);
        }catch(Exception){
            if(manual&&!IsDisposed&&!cancel.IsCancellationRequested)MessageBox.Show(this,"Could not reach GitHub. Check your connection and try again.","Calc991");
        }finally{checking=false;transfer=null;cancel.Dispose();}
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
