$framework='C:\Windows\Microsoft.NET\Framework64\v4.0.30319'
$refs=Get-ChildItem C:\Windows\System32\WinMetadata\*.winmd | ForEach-Object { '/reference:'+$_.FullName }
& "$framework\csc.exe" /nologo /target:winexe /platform:x64 /win32icon:calc.ico /out:Calc991\Calc991.exe /reference:Calc991\Microsoft.Web.WebView2.Core.dll /reference:Calc991\Microsoft.Web.WebView2.WinForms.dll "/reference:$framework\System.Runtime.WindowsRuntime.dll" "/reference:$framework\System.Runtime.dll" "/reference:$framework\System.Threading.Tasks.dll" $refs Calc.cs
