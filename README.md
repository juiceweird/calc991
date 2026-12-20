# Calc991 Desktop

Offline scientific calculator for Windows x64. The Windows host uses WebView2 for the calculator UI and Windows APIs for handwriting and printed math recognition.

## Build and run

Use Windows 10 or 11 with Python 3.10 or newer, .NET Framework 4.6.2 or newer, Windows PowerShell and the Microsoft Edge WebView2 runtime.

From the repository root in PowerShell, run the following commands.

```powershell
.\Build.ps1
.\Calc991\Calc991.exe
```

Keep the generated HTML, the WebView2 DLLs and the executable together. You can also open the generated HTML in a Chromium browser. Camera, OCR and ink recognition require the Windows host.

## UI tests

After building, install Node.js and run the following commands from the repository root.

```powershell
npm install
npx playwright install chromium
npm test
```

To test with an existing Chromium browser, set the CALC991_BROWSER environment variable to its executable path. Test screenshots go into the ignored checks folder.

See [the user guide](Readme.txt) for shortcuts and limitations, [build notes](Build.txt) for source layout and [third-party notices](Calc991/Third%20party%20notices.txt) for bundled components.

## Distribution

For private evaluation. Some controls use captured CalcES artwork. Review rights to the artwork and branding before distribution. This repository contains the independent Windows implementation and no Android APK.
