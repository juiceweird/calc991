using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Windows.Forms;

partial class Calc {
    bool restoring;
    const int MaxProfile=32*1024*1024;
    const string Format="Calc991-profile-v1";
    string DataHome{get{return Path.GetDirectoryName(PreferenceFile());}}
    static readonly string[] DeskFiles={"desktop.txt","integration.txt","window-height.txt"};
    static bool ProfileEntry(string name){
        return DeskFiles.Contains(name)||name=="Native/keypad.bin"||
            Regex.IsMatch(name,@"\ANative/991\.[a-zA-Z0-9_-]+\.json\z");
    }
    IEnumerable<string> DataFiles(){
        foreach(string name in DeskFiles)if(File.Exists(Path.Combine(DataHome,name)))yield return name;
        if(File.Exists(statePath))yield return "Native/keypad.bin";
        if(Directory.Exists(folder))foreach(string path in Directory.GetFiles(folder,"991.*.json")){
            string name="Native/"+Path.GetFileName(path);
            if(ProfileEntry(name))yield return name;
        }
    }
    void WriteArchive(string path){
        state.Write(statePath);
        SaveDesktop();SaveIntegration();
        File.WriteAllText(PreferenceFile(),Round(compact?normalDip:heightDip).ToString());
        long length=0;
        string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        try{
            using(var file=new FileStream(temp,FileMode.CreateNew))
            using(var archive=new ZipArchive(file,ZipArchiveMode.Create)){
                archive.CreateEntry(Format);
                foreach(string name in DataFiles()){
                    using(var input=File.OpenRead(Path.Combine(DataHome,name)))
                    using(var target=archive.CreateEntry(name).Open()){
                        length+=input.Length;
                        if(length>MaxProfile||input.Length>6000000)throw new InvalidDataException("Profile is too large to back up.");
                        input.CopyTo(target);
                    }
                }
            }
            if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);
        }finally{if(File.Exists(temp))File.Delete(temp);}
    }
    static Dictionary<string,byte[]> ReadArchive(string path){
        var entries=new Dictionary<string,byte[]>(StringComparer.OrdinalIgnoreCase);
        if(new FileInfo(path).Length>MaxProfile+65536)throw new InvalidDataException("Backup is too large.");
        using(var stream=File.OpenRead(path))
        using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
            if(stream.Length>MaxProfile+65536||zip.Entries.Count>128||zip.GetEntry(Format)==null||zip.GetEntry("Native/keypad.bin")==null)
                throw new InvalidDataException("Select a Calc991 backup.");
            int total=0;
            foreach(var e in zip.Entries){
                var name=e.FullName;
                if(name==Format)continue;
                if(!ProfileEntry(name)||entries.ContainsKey(name)||e.Length>6000000||(total+=(int)e.Length)>MaxProfile)
                    throw new InvalidDataException("Unexpected backup entry.");
                using(var input=e.Open()){
                    byte[] data=new byte[(int)e.Length];int pos=0;
                    while(pos<data.Length){
                        int n=input.Read(data,pos,data.Length-pos);if(n==0)throw new EndOfStreamException();
                        pos+=n;
                    }
                    if(input.ReadByte()!=-1)throw new InvalidDataException();
                    entries.Add(name,data);
                }
            }
        }
        using(var validator=new Engine(18)){
            foreach(var pair in entries.Where(x=>x.Key.EndsWith(".json"))){
                string json=new UTF8Encoding(false,true).GetString(pair.Value);
                if(validator.Eval("JSON.parse("+Engine.Quote(json)+");true")!="true")throw new InvalidDataException();
            }
        }
        var binary=entries["Native/keypad.bin"];
        if(binary.Length<40||BitConverter.ToInt32(binary,0)!=1)throw new InvalidDataException("Unknown keypad format.");
        return entries;
    }
    void ApplyArchive(Dictionary<string,byte[]> entries){
        Directory.CreateDirectory(folder);
        foreach(var item in entries){
            if(!ProfileEntry(item.Key))throw new InvalidDataException();
            string path=Path.Combine(DataHome,item.Key);
            string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
            File.WriteAllBytes(temp,item.Value);
            if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);
        }
        foreach(string old in DataFiles().Where(n=>!entries.ContainsKey(n)).ToArray())File.Delete(Path.Combine(DataHome,old));
    }
    string RecoverProfile(string path){
        var incoming=ReadArchive(path);
        string undo=Path.Combine(DataHome,"Before restore "+DateTime.Now.ToString("yyyy-MM-dd HHmmssfff")+".zip");
        WriteArchive(undo);
        try{ApplyArchive(incoming);}catch{ApplyArchive(ReadArchive(undo));throw;}
        return undo;
    }
    void BackupDialog(bool restore){
        using(FileDialog d=restore?(FileDialog)new OpenFileDialog():new SaveFileDialog{FileName="Calc991 "+DateTime.Now.ToString("yyyy-MM-dd")+".zip"}){
            d.Title=restore?"Restore a Calc991 backup":"Back up Calc991";
            d.Filter="Calc991 backup (*.zip)|*.zip";
            if(d.ShowDialog(this)!=DialogResult.OK)return;
            try{
                if(!restore){WriteArchive(d.FileName);MessageBox.Show(this,"Backup saved. Keep it private because it contains your history and notebooks.","Calc991");return;}
                if(MessageBox.Show(this,"Replace the saved history, notebooks and preferences on this PC? Choose a backup you trust. Calc991 will save a recovery copy and restart. Unsaved input will be lost.","Restore Calc991",MessageBoxButtons.OKCancel,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.OK)return;
                string undo=RecoverProfile(d.FileName);restoring=true;
                MessageBox.Show(this,"Restored. The previous profile is saved in "+undo,"Calc991");
                Application.Restart();
            }catch(Exception ex){MessageBox.Show(this,ex.Message,"Calc991 backup",MessageBoxButtons.OK,MessageBoxIcon.Warning);}
        }
    }
}
