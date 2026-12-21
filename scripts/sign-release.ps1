[CmdletBinding(DefaultParameterSetName='Sign')]
param(
    [Parameter(Mandatory,ParameterSetName='Initialize')][switch]$Initialize,
    [Parameter(Mandatory,ParameterSetName='Sign')][string]$Installer
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$name = 'juiceweird.Calc991.Windows.Release.v1'
$pin = Join-Path $PSScriptRoot '..\assets\update-public.txt'
if ($Initialize -and (Test-Path -LiteralPath $pin)) {
    throw 'A public key already exists. Refusing to replace it.'
}
if ([Security.Cryptography.CngKey]::Exists($name)) {
    $key = [Security.Cryptography.CngKey]::Open($name)
} elseif ($Initialize) {
    $options = [Security.Cryptography.CngKeyCreationParameters]::new()
    $options.ExportPolicy = [Security.Cryptography.CngExportPolicies]::None
    $options.KeyUsage = [Security.Cryptography.CngKeyUsages]::Signing
    $key = [Security.Cryptography.CngKey]::Create([Security.Cryptography.CngAlgorithm]::ECDsaP256,$name,$options)
} else {
    throw 'The release key is missing. Sign on the original Windows account.'
}
try {
    $public = [Convert]::ToBase64String($key.Export([Security.Cryptography.CngKeyBlobFormat]::EccPublicBlob))
    if ($Initialize) {
        [IO.File]::WriteAllText($pin,$public+[Environment]::NewLine,[Text.Encoding]::ASCII)
        Write-Output 'Created the public verification key.'
        return
    }
    if ((Get-Content -LiteralPath $pin -Raw).Trim() -cne $public) { throw 'Release key mismatch.' }
    $file = Get-Item -LiteralPath $Installer
    $version = $file.VersionInfo.FileVersion
    if ($version -notmatch '^[0-9]+\.[0-9]+\.[0-9]+$' -or $file.Name -cne "Calc991-v$version-Setup-x64.exe") {
        throw 'Expected the production x64 installer with a matching version.'
    }
    $hash = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    $message = [Text.Encoding]::ASCII.GetBytes(("Calc991 Windows x64{0}v{1}{0}{2}{0}" -f [char]10,$version,$hash))
    $signer = [Security.Cryptography.ECDsaCng]::new($key)
    try {
        $signer.HashAlgorithm = [Security.Cryptography.CngAlgorithm]::Sha256
        $signature = $signer.SignData($message)
        if (!$signer.VerifyData($message,$signature)) { throw 'Signature verification failed.' }
        Write-Output ('Calc991-Signature-v1 ' + [Convert]::ToBase64String($signature))
    } finally { $signer.Dispose() }
} finally { $key.Dispose() }
