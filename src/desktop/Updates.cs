using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

internal static class Updates {
    const string Product="Calc991";
    const long MaxSize=48L*1024*1024;
    static readonly string Local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    static readonly string Home=Path.Combine(Local,"Calc991Desktop");
    static readonly string Folder=Path.Combine(Home,"Updates");
    static readonly string InstalledExe=Path.Combine(Local,"Programs",Product,"Calc991.exe");
    static readonly string Pending=Path.Combine(Folder,"pending.txt");
    static readonly string Failed=Path.Combine(Folder,"failed.txt");

    static string Setup(Version v){return Path.Combine(Folder,"Calc991-v"+v+"-Setup-x64.exe");}
    static bool Registered(){
        string dir=Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\juiceweird\"+Product,"InstallDir",null) as string;
        return dir!=null&&String.Equals(Path.GetDirectoryName(InstalledExe),dir.TrimEnd('\\'),StringComparison.OrdinalIgnoreCase);
    }
    static FileStream Lock(){
        Directory.CreateDirectory(Folder);
        return File.Open(Path.Combine(Folder,"update.lock"),FileMode.OpenOrCreate,FileAccess.Write,FileShare.None);
    }
    static void Remove(string path){
        try{File.Delete(path);}catch(IOException){}catch(UnauthorizedAccessException){}
    }
    static Version ReadPending(out string signature){
        var lines=File.ReadAllLines(Pending);
        if(lines.Length!=2)throw new InvalidDataException();
        var v=new Version(lines[0]);
        if(v.Build<0||v.Revision>=0)throw new InvalidDataException();
        signature=lines[1];
        return v;
    }
    // Authenticate the platform, release tag and the exact bytes of the setup EXE.
    internal static bool Verify(Stream input,Version version,string signature){
        if(input.Length<1||input.Length>MaxSize)return false;
        using(var resource=Assembly.GetExecutingAssembly().GetManifestResourceStream("update-public.txt"))
        using(var reader=new StreamReader(resource))
        using(var key=CngKey.Import(Convert.FromBase64String(reader.ReadToEnd()),CngKeyBlobFormat.EccPublicBlob))
        using(var verifier=new ECDsaCng(key))
        using(var sha=SHA256.Create()){
            verifier.HashAlgorithm=CngAlgorithm.Sha256;
            string hash=BitConverter.ToString(sha.ComputeHash(input)).Replace("-","").ToLowerInvariant();
            var data=Encoding.ASCII.GetBytes("Calc991 Windows x64\nv"+version+"\n"+hash+"\n");
            byte[] sig=Convert.FromBase64String(signature);
            return sig.Length==64&&verifier.VerifyData(data,sig);
        }
    }

#if UPDATE_AGENT
    static bool Enabled(){
        var lines=File.ReadAllLines(Path.Combine(Home,"integration.txt"));
        return lines.Length>=4&&lines[0]=="1"&&lines[3]=="1";
    }
    static bool Running(){
        foreach(var app in Process.GetProcessesByName("Calc991")){
            using(app){
                try{
                    if(String.Equals(app.MainModule.FileName,InstalledExe,StringComparison.OrdinalIgnoreCase))return true;
                }catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){return true;}
            }
        }
        return false;
    }
    static int Main(string[] args){
        try{
            int pid;
            if(args.Length!=1||!int.TryParse(args[0],out pid)||pid<=0)return 1;
            try{
                using(var parent=Process.GetProcessById(pid))if(!parent.WaitForExit(30000))return 2;
            }catch(ArgumentException){} // The parent may have already exited.
            using(Lock()){
                if(!File.Exists(Pending)||!Registered()||!Enabled()||Running())return 0;
                string signature;
                var v=ReadPending(out signature);
                if(v<=AssemblyName.GetAssemblyName(InstalledExe).Version)return 0;
                string path=Setup(v);
                bool success=false,deferred=false;
                try{
                    // Deny concurrent writes and replacement through process creation.
                    using(var stream=File.OpenRead(path)){
                        if(!Verify(stream,v,signature))return 3;
                        if(!Enabled()||Running()){deferred=true;return 0;}
                        var start=new ProcessStartInfo(path,"/install /quiet /norestart"){
                            UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,WorkingDirectory=Folder
                        };
                        using(var process=Process.Start(start)){
                            process.WaitForExit();
                            success=(process.ExitCode==0||process.ExitCode==3010)&&AssemblyName.GetAssemblyName(InstalledExe).Version>=v;
                        }
                    }
                }finally{
                    if(!deferred){
                        Remove(Pending);
                        Remove(path);
                        if(!success)File.WriteAllText(Failed,v.ToString());
                    }
                }
                return success?0:4;
            }
        }catch(Exception){return 5;}
    }
#else
    internal static bool Installed {
        get{
            try{return String.Equals(Assembly.GetExecutingAssembly().Location,InstalledExe,StringComparison.OrdinalIgnoreCase)&&Registered();}
            catch(Exception){return false;}
        }
    }
    internal static string Signature(string json){
        var matches=Regex.Matches(json,@"Calc991-Signature-v1 ([A-Za-z0-9+/]{86}==)");
        return matches.Count==1?matches[0].Groups[1].Value:null;
    }
    static void Download(Version v,Stream output,CancellationToken token){
        var uri=new Uri("https://github.com/juiceweird/calc991/releases/download/v"+v+"/"+Path.GetFileName(Setup(v)));
        var elapsed=Stopwatch.StartNew();
        for(int hop=0;hop<4;hop++){
            token.ThrowIfCancellationRequested();
            if(uri.Scheme!="https"||!uri.IsDefaultPort||(uri.Host!="github.com"&&uri.Host!="release-assets.githubusercontent.com"&&uri.Host!="objects.githubusercontent.com"))
                throw new InvalidDataException();
            var req=(HttpWebRequest)WebRequest.Create(uri);
            req.AllowAutoRedirect=false;
            req.UserAgent="Calc991 Windows";
            req.Timeout=req.ReadWriteTimeout=20000;
            using(token.Register(req.Abort))
            using(var response=(HttpWebResponse)req.GetResponse()){
                if((int)response.StatusCode>=300&&(int)response.StatusCode<400){
                    uri=new Uri(uri,response.Headers["Location"]);
                    continue;
                }
                if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>MaxSize)throw new InvalidDataException();
                using(var stream=response.GetResponseStream()){
                    var bytes=new byte[65536];int n;
                    while((n=stream.Read(bytes,0,bytes.Length))!=0){
                        token.ThrowIfCancellationRequested();
                        if(output.Length+n>MaxSize||elapsed.Elapsed.TotalMinutes>3)throw new InvalidDataException();
                        output.Write(bytes,0,n);
                    }
                }
                return;
            }
        }
        throw new InvalidDataException();
    }
    internal static void Stage(Version v,string signature,CancellationToken token){
        if(!Installed||v<=Assembly.GetExecutingAssembly().GetName().Version||signature==null)throw new InvalidDataException();
        using(Lock()){
            string path=Setup(v),temp=path+".part";
            try{
                Remove(temp);
                using(var file=new FileStream(temp,FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None)){
                    Download(v,file,token);
                    file.Position=0;
                    if(!Verify(file,v,signature))throw new InvalidDataException();
                }
                token.ThrowIfCancellationRequested();
                Remove(path);
                File.Move(temp,path);
                File.WriteAllLines(Pending,new[]{v.ToString(),signature});
                if(token.IsCancellationRequested){Remove(Pending);Remove(path);token.ThrowIfCancellationRequested();}
                Remove(Failed);
            }finally{Remove(temp);}
        }
    }
    internal static Version Resume(bool enabled,out bool failed){
        failed=false;
        try{
            using(Lock()){
                foreach(string file in Directory.GetFiles(Folder,"agent-*.exe"))Remove(file);
                foreach(string file in Directory.GetFiles(Folder,"Calc991-v*-Setup-x64.exe.part"))Remove(file);
                failed=enabled&&File.Exists(Failed);
                Remove(Failed);
                Version pending=null;
                if(enabled&&File.Exists(Pending)){
                    try{
                        string signature;
                        var v=ReadPending(out signature);
                        if(v>Assembly.GetExecutingAssembly().GetName().Version&&File.Exists(Setup(v)))pending=v;
                    }catch(Exception){failed=true;}
                }
                if(pending==null)Remove(Pending);
                foreach(string file in Directory.GetFiles(Folder,"Calc991-v*-Setup-x64.exe"))
                    if(pending==null||file!=Setup(pending))Remove(file);
                return pending;
            }
        }catch(Exception){return null;}
    }
    internal static void Finish(){
        try{
            if(!File.Exists(Pending)||!Installed)return;
            string agent=Path.Combine(Folder,"agent-"+Guid.NewGuid().ToString("N")+".exe");
            using(var source=Assembly.GetExecutingAssembly().GetManifestResourceStream("UpdateAgent.exe"))
            using(var file=new FileStream(agent,FileMode.CreateNew,FileAccess.Write,FileShare.None))source.CopyTo(file);
            using(var file=File.OpenRead(agent))
            using(var source=Assembly.GetExecutingAssembly().GetManifestResourceStream("UpdateAgent.exe"))
            using(var sha=SHA256.Create()){
                if(!Convert.ToBase64String(sha.ComputeHash(file)).Equals(Convert.ToBase64String(sha.ComputeHash(source))))return;
                using(var parent=Process.GetCurrentProcess())
                using(var child=Process.Start(new ProcessStartInfo(agent,parent.Id.ToString()){
                    UseShellExecute=false,CreateNoWindow=true,WorkingDirectory=Folder
                })){}
            }
        }catch(Exception){} // A pending update can be retried at the next normal exit.
    }
#endif
}
