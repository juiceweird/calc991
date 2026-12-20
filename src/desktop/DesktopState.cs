using System;
using System.Collections.Generic;
using System.IO;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

// Native state is intentionally small. The browser profile remains authoritative
// for its settings, notebooks, variables and history. Only unsynced rows are queued.
internal sealed class DesktopState {
    public string Angle="DEG", Font="", Batch=Guid.NewGuid().ToString("N");
    public int Digits=11;
    public float Size=1;
    public bool Fraction=true, HideDecimal, NeedsWeb;
    public double? Ans;
    public List<string[]> Pending=new List<string[]>();

    public static DesktopState Read(string path){
        try{
            using(var f=new BinaryReader(File.OpenRead(path))){
                if(f.ReadInt32()!=1)return new DesktopState();
                var s=new DesktopState();
                s.Angle=f.ReadString();s.Digits=f.ReadInt32();
                s.Size=f.ReadSingle();s.Font=f.ReadString();
                s.Fraction=f.ReadBoolean();s.HideDecimal=f.ReadBoolean();s.NeedsWeb=f.ReadBoolean();
                if(f.ReadBoolean())s.Ans=f.ReadDouble();
                s.Batch=f.ReadString();
                int count=f.ReadInt32();
                if(count<0||count>5000||s.Digits<1||s.Digits>15||!(s.Size>=.6f&&s.Size<=2.5f))
                    return new DesktopState();
                for(int i=0;i<count;i++)s.Pending.Add(new[]{f.ReadString(),f.ReadString()});
                return s;
            }
        }catch(IOException){}catch(UnauthorizedAccessException){}catch(FormatException){}
        return new DesktopState();
    }
    public void Write(string path){
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        string temp;
        using(var self=System.Diagnostics.Process.GetCurrentProcess())temp=path+"."+self.Id+".tmp";
        using(var f=new BinaryWriter(File.Create(temp))){
            f.Write(1);f.Write(Angle);f.Write(Digits);f.Write(Size);f.Write(Font);
            f.Write(Fraction);f.Write(HideDecimal);f.Write(NeedsWeb);
            f.Write(Ans.HasValue);if(Ans.HasValue)f.Write(Ans.Value);
            f.Write(Batch);f.Write(Pending.Count);
            foreach(var row in Pending){f.Write(row[0]);f.Write(row[1]);}
        }
        if(File.Exists(path))File.Replace(temp,path,null);
        else File.Move(temp,path);
    }
}

partial class Calc {
    QuickPad pad;
    DesktopState state;
    WebView2 view;
    string statePath;
    public void ScaleWindow(string command){SizeCommand(command);}
    public void SaveState(){
        try{state.Write(statePath);}catch(IOException){}catch(UnauthorizedAccessException){}
    }
    void StartPad(){
        statePath=Path.Combine(Path.GetDirectoryName(PreferenceFile()),"keypad.bin");
        state=DesktopState.Read(statePath);
        pad=new QuickPad(this,state);
        Controls.Add(pad);
        Text="Calc 991 · Native";
        Shown+=delegate{
            pad.FocusEntry();
            string[] args=Environment.GetCommandLineArgs();
            if(Array.IndexOf(args,"--full")>=0 || (state.NeedsWeb&&Array.IndexOf(args,"--native")<0))OpenFull(Array.IndexOf(args,"--full")>=0);
        };
    }
    static JavaScriptSerializer BridgeSerializer(){
        return new JavaScriptSerializer{MaxJsonLength=8000000};
    }
    async System.Threading.Tasks.Task InitializePage(CoreWebView2 core,bool pin){
        var payload=new {
            state.Pending,state.Batch,state.Ans,Pin=pin,
            pad.Expression,pad.Start,pad.End,pad.Done,pad.Mode,pad.Flip,pad.HistoryIndex
        };
        string data=BridgeSerializer().Serialize(payload);
        if(await core.ExecuteScriptAsync("window.activateDesktop("+data+")")!="true")
            throw new InvalidOperationException("Calculator.html and the executable must come from the same build.");
        while(pad.Queue.Count>0){
            string keys=BridgeSerializer().Serialize(pad.Queue.ToArray());
            pad.Queue.Clear();
            if(await core.ExecuteScriptAsync("window.replayDesktop("+keys+")")!="true")
                throw new InvalidOperationException("Unable to restore the pending keys.");
        }
        if(view==null||IsDisposed)return;
        pad.Loading=false;
        pad.Hide();pad.ReleaseSurface();
        view.BringToFront();view.Focus();
        Text="Calc 991 · Desktop";
    }
    void ReceiveState(string message){
        try{
            var next=BridgeSerializer().Deserialize<DesktopState>(message);
            if(next==null||next.Digits<1||next.Digits>15||next.Font==null||
               !(next.Size>=.6f&&next.Size<=2.5f))return;
            if(next.Angle!="DEG" && next.Angle!="RAD" && next.Angle!="GRAD")return;
            state.Angle=next.Angle;state.Digits=next.Digits;
            state.Size=next.Size;state.Font=next.Font;
            state.Fraction=next.Fraction;state.HideDecimal=next.HideDecimal;
            state.Ans=next.Ans;state.NeedsWeb=next.NeedsWeb;
            if(next.Batch==state.Batch){
                state.Pending.Clear();
                state.Batch=Guid.NewGuid().ToString("N");
            }
            SaveState();
        }catch(ArgumentException){}catch(InvalidOperationException){}
    }
    void LeaveWeb(){
        if(IsDisposed||view==null)return;
        var old=view;view=null;
        Controls.Remove(old);
        old.Dispose();
        pad.Restore();
        Text="Calc 991 · Native";
    }
    void StartupError(Exception error){
        if(IsDisposed)return;
        if(view!=null){
            var old=view;view=null;
            Controls.Remove(old);
            old.Dispose();
        }
        pad.Loading=false;
        pad.Queue.Clear();
        pad.Show();pad.BringToFront();pad.Invalidate();pad.FocusEntry();
        MessageBox.Show(this,"The full calculator could not start. The native keypad is still available.\n\n"+error.Message,"Calc 991");
    }
}
