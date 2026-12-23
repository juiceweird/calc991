param(
    [string]$Wix = 'wix.exe',
    [string]$Bal = 'WixToolset.Bal.wixext',
    [string]$Payload = 'dist\Calc991-Native',
    [switch]$TestPackage,
    [string]$TestVersion,
    [string]$Publisher,
    [string]$CertificateThumbprint,
    [string]$AzureMetadata,
    [string]$AzureDlib,
    [string]$SignTool = 'signtool.exe'
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
# Signing is optional for development. A requested signed build must never
# fall back to an unsigned installer, even if a provider is unavailable.
$signing = $Publisher -or $CertificateThumbprint -or $AzureMetadata -or $AzureDlib
if ($signing) {
    if (!$Publisher) { throw 'Set -Publisher to the verified certificate name.' }
    if ($CertificateThumbprint) {
        if ($AzureMetadata -or $AzureDlib -or $CertificateThumbprint -notmatch '^[0-9a-f]{40}$') {
            throw 'Specify either one certificate thumbprint or the two Azure signing options.'
        }
        $identity = @('/sha1', $CertificateThumbprint)
        $timestamp = 'http://timestamp.digicert.com'
    } else {
        if (!$AzureMetadata -or !$AzureDlib) { throw 'Provide -CertificateThumbprint or both -AzureMetadata and -AzureDlib.' }
        $identity = @('/dlib', (Resolve-Path -LiteralPath $AzureDlib).Path, '/dmdf', (Resolve-Path -LiteralPath $AzureMetadata).Path)
        $timestamp = 'http://timestamp.acs.microsoft.com'
    }
    $SignTool = (Get-Command -Name $SignTool -CommandType Application -ErrorAction Stop).Source
}
function Set-PublisherSignature([string]$Path) {
    & $SignTool sign /fd SHA256 /tr $timestamp /td SHA256 @identity $Path
    if ($LASTEXITCODE) { throw "Signing failed for $Path" }
    & $SignTool verify /pa /all /tw $Path
    if ($LASTEXITCODE) { throw "Windows verification failed for $Path" }
    $signature = Get-AuthenticodeSignature -LiteralPath $Path
    if ($signature.Status -ne 'Valid' -or !$signature.TimeStamperCertificate -or
        $signature.SignerCertificate.GetNameInfo('SimpleName',$false) -cne $Publisher) {
        throw "Expected a valid timestamped signature from $Publisher on $Path"
    }
}
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    $files = 'Calc991.exe','CalcEngine.dll','THIRD-PARTY-NOTICES.txt'
    foreach ($file in $files) {
        if (!(Test-Path -LiteralPath (Join-Path $Payload $file) -PathType Leaf)) {
            throw "Missing $file. Run Build.ps1 first."
        }
    }
    $info = (Get-Item -LiteralPath (Join-Path $Payload 'Calc991.exe')).VersionInfo
    $version = '{0}.{1}.{2}' -f $info.FileMajorPart,$info.FileMinorPart,$info.FileBuildPart
    $app = 'Calc991'
    $upgrade = '102DB23B-1D31-4BD4-B822-C024EFAB9715'
    $filesGuid = '9D5876E8-CDC8-4311-828F-6D424926AB21'
    $linkGuid = 'CF8AC2A9-CF16-4F32-B892-612FF50547D0'
    $bundleUpgrade = 'DC3BDDE7-5304-4D16-A320-9C73732F1F9A'
    $output = 'dist\installer'
    if ($TestPackage) {
        $app = 'Calc991-Test-0B25C6'
        $upgrade = 'AB116C5A-06EE-49E3-87BE-9197B69B92D1'
        $filesGuid = '17846C54-F73D-44F2-BB2A-AEA56964C3FA'
        $linkGuid = '706F535F-8729-4006-8FC4-9CDB1AA379E7'
        $bundleUpgrade = 'D5756D0B-00CB-494A-AE15-27FB2F1CA8D8'
        $output = 'dist\installer-test'
        if ($TestVersion) { $version = [version]::Parse($TestVersion).ToString(3) }
    } elseif ($TestVersion) { throw 'Version overrides are only available for test packages.' }

    # Preserve product identity for a given version, including rebuilds.
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        $bytes = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes("$upgrade/$version"))
        $product = [guid]::new([byte[]]$bytes[0..15]).ToString('D').ToUpperInvariant()
    } finally { $sha.Dispose() }

    if ($signing) { $output += '-signed' }
    $out = (New-Item -ItemType Directory -Force -Path $output).FullName
    $work = (New-Item -ItemType Directory -Force -Path (Join-Path $out "intermediate\$version")).FullName
    $msi = Join-Path $work "$app.msi"
    $exe = Join-Path $out "$app-v$version-Setup-x64.exe"
    if ($signing) {
        $staging = (New-Item -ItemType Directory -Force -Path "$work\payload").FullName
        foreach ($file in $files) {
            Copy-Item -LiteralPath (Join-Path $Payload $file) -Destination $staging -Force
        }
        $Payload = $staging
        Set-PublisherSignature "$staging\Calc991.exe"
        Set-PublisherSignature "$staging\CalcEngine.dll"
    }
    $options = @(
        'build', 'scripts\Calc991.wxs', '-arch', 'x64', '-pdbtype', 'none',
        '-d', "AppName=$app", '-d', "Version=$version", '-d', "Payload=$Payload",
        '-d', "ProductCode=$product", '-d', "UpgradeCode=$upgrade",
        '-d', "FilesGuid=$filesGuid", '-d', "LinkGuid=$linkGuid", '-o', $msi
    )
    & $Wix @options
    if ($LASTEXITCODE) { throw 'Windows Installer build failed.' }

    if ($signing) { Set-PublisherSignature $msi }

    # Feed the standard setup wizard a PNG rendition of the app's own icon.
    Add-Type -AssemblyName System.Drawing
    $logo = Join-Path $work 'calculator.png'
    $icon = [Drawing.Icon]::new((Resolve-Path 'assets\calc.ico').Path, 64, 64)
    try {
        $bitmap = $icon.ToBitmap()
        try { $bitmap.Save($logo, [Drawing.Imaging.ImageFormat]::Png) }
        finally { $bitmap.Dispose() }
    } finally { $icon.Dispose() }

    $bundlePath = if ($signing) { "$work\unsigned.exe" } else { $exe }
    $bundle = @(
        'build', 'scripts\Setup.wxs', '-arch', 'x64', '-ext', $Bal, '-pdbtype', 'none',
        '-d', "AppName=$app", '-d', "Version=$version", '-d', "Installer=$msi",
        '-d', "Logo=$logo", '-d', "BundleUpgrade=$bundleUpgrade", '-o', $bundlePath
    )
    & $Wix @bundle
    if ($LASTEXITCODE) { throw 'Setup EXE build failed.' }
    if ($signing) {
        # Burn caches the embedded engine separately for repair and uninstall.
        $engine = "$work\engine.exe"
        $candidate = "$work\setup.exe"
        & $Wix burn detach $bundlePath -engine $engine
        if ($LASTEXITCODE) { throw 'Could not extract the setup engine.' }
        Set-PublisherSignature $engine
        & $Wix burn reattach $bundlePath -engine $engine -o $candidate
        if ($LASTEXITCODE) { throw 'Could not reattach the signed setup engine.' }
        Set-PublisherSignature $candidate
        Copy-Item -LiteralPath $candidate -Destination $exe -Force
    }
    Get-FileHash -LiteralPath $exe -Algorithm SHA256 | Format-List Path,Hash
} finally {
    Pop-Location
}
