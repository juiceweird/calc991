using System;
using System.IO;
using System.Text;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Collections.Generic;

internal sealed class Engine : IDisposable {
    [DllImport("CalcEngine.dll")] static extern IntPtr machine_new(UIntPtr megabytes);
    [DllImport("CalcEngine.dll")] static extern int machine_eval(IntPtr machine,byte[] data,int timeout,out IntPtr result,out int size);
    [DllImport("CalcEngine.dll")] static extern void machine_free(IntPtr machine);
    IntPtr machine;
    public Engine(uint mb) {
        machine=machine_new((UIntPtr)mb);
        if(machine==IntPtr.Zero)throw new OutOfMemoryException();
    }
    public static string Quote(string s) {
        var b=new StringBuilder("\"");
        foreach(char c in s){
            if(c=='"'||c=='\\')b.Append('\\').Append(c);
            else if(c<32||c=='\u2028'||c=='\u2029'||char.IsSurrogate(c))b.Append("\\u").Append(((int)c).ToString("x4"));
            else b.Append(c);
        }
        return b.Append('"').ToString();
    }
    public static string Read(string name){
        using(var file=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var r=new StreamReader(file,Encoding.UTF8))return r.ReadToEnd();
    }
    public string Eval(string code,int timeout=4000) {
        return Run(Encoding.UTF8.GetBytes(code+"\0"),timeout);
    }
    string Run(byte[] source,int timeout) {
        if(machine==IntPtr.Zero)throw new ObjectDisposedException("Engine");
        IntPtr p;int n;
        int error=machine_eval(machine,source,timeout,out p,out n);
        if(p==IntPtr.Zero||n>8000000)throw new InvalidOperationException("Calculation exceeded its memory budget.");
        byte[] bytes=new byte[n];
        Marshal.Copy(p,bytes,0,n);
        string result=Encoding.UTF8.GetString(bytes);
        if(error!=0)throw new InvalidOperationException(result);
        return result;
    }
    // QuickJS accepts UTF-8 directly. Avoid constructing several large UTF-16
    // strings when loading a library, particularly in a short-lived worker.
    public void Load(string name){
        using(var file=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)){
            byte[] suffix=Encoding.UTF8.GetBytes("\n;true\0");
            int size=checked((int)file.Length);
            byte[] bytes=new byte[size+suffix.Length];
            int at=0;
            while(at<size){
                int count=file.Read(bytes,at,size-at);
                if(count==0)throw new EndOfStreamException(name);
                at+=count;
            }
            Buffer.BlockCopy(suffix,0,bytes,size,suffix.Length);
            Run(bytes,8000);
        }
    }
    public void Dispose(){if(machine!=IntPtr.Zero){machine_free(machine);machine=IntPtr.Zero;}}
}
