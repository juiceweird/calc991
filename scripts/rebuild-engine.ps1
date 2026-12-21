# Optional. The offline build uses the DLL already in vendor/quickjs.
# Requires Zig 0.14.1 on PATH. This script only builds the x64 Windows engine.
param([string]$Zig = 'zig')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$stage = Join-Path $root 'dist\quickjs-0.18.0'
New-Item -ItemType Directory -Force -Path $stage | Out-Null
$file = Join-Path $stage 'quickjs-amalgam.zip'
if (!(Test-Path -LiteralPath $file)) {
    Invoke-WebRequest 'https://github.com/quickjs-ng/quickjs/releases/download/v0.18.0/quickjs-amalgam.zip' -OutFile $file
}
if ((Get-FileHash -LiteralPath $file).Hash -ne '6C05066A6B62B483E2BA0F83D7A16688C6958182B214BFD693529434CEF84A9E') {
    throw 'Unexpected QuickJS-NG archive hash.'
}
Expand-Archive -LiteralPath $file -DestinationPath $stage -Force
Push-Location $stage
try {
    & $Zig cc -target x86_64-windows-gnu -shared -O2 -DNDEBUG -DQJS_BUILDING -I. quickjs-amalgam.c "$root\src\engine\engine.c" -o CalcEngine.dll -s
    if ($LASTEXITCODE) { throw 'Engine build failed.' }
    Copy-Item -LiteralPath .\CalcEngine.dll -Destination "$root\vendor\quickjs\CalcEngine.dll" -Force
} finally {
    Pop-Location
}
