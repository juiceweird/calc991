using System;
using System.Collections.Generic;
using System.IO;

// Native state is intentionally small. The browser profile remains authoritative
// for its settings, notebooks, variables and history. Only unsynced rows are queued.
internal sealed class DesktopState {
    public string Angle="DEG", Font="", Batch=Guid.NewGuid().ToString("N");
    public int Digits=11;
    public float Size=1;
    public bool Fraction=true, HideDecimal, Advanced;
    public double? Ans;
    public List<string[]> Pending=new List<string[]>();

    public static DesktopState Read(string path){
        try{
            using(var f=new BinaryReader(File.OpenRead(path))){
                if(f.ReadInt32()!=1)return new DesktopState();
                var s=new DesktopState();
                s.Angle=f.ReadString();s.Digits=f.ReadInt32();
                s.Size=f.ReadSingle();s.Font=f.ReadString();
                s.Fraction=f.ReadBoolean();s.HideDecimal=f.ReadBoolean();s.Advanced=f.ReadBoolean();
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
            f.Write(Fraction);f.Write(HideDecimal);f.Write(Advanced);
            f.Write(Ans.HasValue);if(Ans.HasValue)f.Write(Ans.Value);
            f.Write(Batch);f.Write(Pending.Count);
            foreach(var row in Pending){f.Write(row[0]);f.Write(row[1]);}
        }
        if(File.Exists(path))File.Replace(temp,path,null);
        else File.Move(temp,path);
    }
}
