$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# Build from any working directory. Only dist/ contains generated files.
Push-Location -LiteralPath $PSScriptRoot
try {
    $output = 'dist\Calc991-Native'
    $framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
    $compiler = Join-Path $framework 'csc.exe'
    $metadata = Join-Path $env:WINDIR 'System32\WinMetadata'
    if (!(Test-Path -LiteralPath $compiler)) {
        throw 'The 64-bit .NET Framework C# compiler was not found.'
    }

    New-Item -ItemType Directory -Path $output -Force | Out-Null
    Copy-Item -LiteralPath 'vendor\quickjs\CalcEngine.dll','THIRD-PARTY-NOTICES.txt' -Destination $output -Force
    python scripts\native.py
    if ($LASTEXITCODE -ne 0) { throw 'Could not build native resources.' }
    $references = Get-ChildItem -LiteralPath $metadata -Filter '*.winmd' |
        ForEach-Object { '/reference:' + $_.FullName }
    $pin = '/resource:assets\update-public.txt,update-public.txt'
    & $compiler /nologo /optimize+ /target:winexe /platform:x64 /define:UPDATE_AGENT /codepage:65001 $pin /out:dist\UpdateAgent.exe src\desktop\Updates.cs
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the update helper.' }
    $options = @(
        $pin, '/resource:dist\UpdateAgent.exe,UpdateAgent.exe', '/resource:assets\calc.ico,calc.ico',
        '/nologo', '/reference:System.IO.Compression.dll', '/codepage:65001', '/optimize+', '/resource:dist\keypad.bin,keypad.bin', '/target:winexe', '/platform:x64',
        '/win32icon:assets\calc.ico', "/out:$output\Calc991.exe",
        '/resource:dist\program.js,program.js', '/resource:vendor\js\math.js,math.js',
        '/resource:vendor\js\nerdamer.js,nerdamer.js', '/resource:src\web\worker.js,worker.js',
        "/reference:$framework\System.Runtime.WindowsRuntime.dll",
        "/reference:$framework\System.Runtime.dll",
        "/reference:$framework\System.Threading.Tasks.dll"
    )
    $sources = @('Calc','QuickMath','QuickPad','DesktopState','Engine','NativePad','Paint','Camera','Finish','Menus','Frame','Equation','Motion','Plot','Integration','Backup','Updates','Tiles') | ForEach-Object { "src\desktop\$_.cs" }
    & $compiler @options @references @sources
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the Windows host.' }
    Write-Output "Ready in $output\Calc991.exe"
} finally {
    Pop-Location
}
