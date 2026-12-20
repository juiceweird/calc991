$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
python assemble.py
if ($LASTEXITCODE -ne 0) { throw 'HTML build failed' }
& .\compile.ps1
if ($LASTEXITCODE -ne 0) { throw 'Windows compilation failed' }
Write-Output 'Ready in Calc991\Calc991.exe'
} finally { Pop-Location }
