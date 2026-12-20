$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# Build from any working directory. Only dist/ contains generated files.
Push-Location -LiteralPath $PSScriptRoot
try {
    $output = 'dist\Calc991'
    $framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
    $compiler = Join-Path $framework 'csc.exe'
    $metadata = Join-Path $env:WINDIR 'System32\WinMetadata'
    if (!(Test-Path -LiteralPath $compiler)) {
        throw 'The 64-bit .NET Framework C# compiler was not found.'
    }

    New-Item -ItemType Directory -Path $output -Force | Out-Null
    python scripts\bundle.py
    if ($LASTEXITCODE -ne 0) { throw 'Could not bundle the calculator.' }

    Copy-Item -Path 'vendor\webview2\*.dll' -Destination $output -Force
    Copy-Item -LiteralPath 'THIRD-PARTY-NOTICES.txt' -Destination $output -Force
    python scripts\keypad.py
    if ($LASTEXITCODE -ne 0) { throw 'Could not build the native keypad.' }
    $references = Get-ChildItem -LiteralPath $metadata -Filter '*.winmd' |
        ForEach-Object { '/reference:' + $_.FullName }
    $options = @(
        '/nologo', '/codepage:65001', '/optimize+', '/resource:dist\keypad.bin,keypad.bin', '/reference:System.Web.Extensions.dll', '/target:winexe', '/platform:x64',
        '/win32icon:assets\calc.ico', "/out:$output\Calc991.exe",
        "/reference:$output\Microsoft.Web.WebView2.Core.dll",
        "/reference:$output\Microsoft.Web.WebView2.WinForms.dll",
        "/reference:$framework\System.Runtime.WindowsRuntime.dll",
        "/reference:$framework\System.Runtime.dll",
        "/reference:$framework\System.Threading.Tasks.dll"
    )
    $sources = Get-ChildItem -LiteralPath 'src\desktop' -Filter '*.cs' | ForEach-Object { $_.FullName }
    & $compiler @options @references @sources
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the Windows host.' }
    Write-Output "Ready in $output\Calc991.exe"
} finally {
    Pop-Location
}
