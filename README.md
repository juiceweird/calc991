<h1 align="center">Calc991 Desktop</h1>

<p align="center">A native scientific calculator for Windows with editable math, interactive graphs and a programmable notebook.</p>

<p align="center">
  <a href="#build-and-run">Build and run</a> &nbsp;·&nbsp;
  <a href="docs/guide.md">User guide</a> &nbsp;·&nbsp;
  <a href="#how-it-was-built">How it was built</a>
</p>

<p align="center">
  <img src="docs/images/calculator.png" width="31%" alt="Scientific keypad showing the square root of 81 plus two cubed, all divided by six, with the result 17/6">
  <img src="docs/images/graph.png" width="31%" alt="Two parabolas intersecting at negative two and positive two on the x-axis">
  <img src="docs/images/library.png" width="31%" alt="Reference library with math, physics and chemistry tools">
</p>

## Install on Windows

Download the **Setup-x64.exe** asset from [Releases](https://github.com/juiceweird/calc991/releases) for v2.3.0 or newer. Run it, choose **Install**, then press the Windows key and type **Calc991**. Right-click the result and choose **Pin to Start** if you want a pinned icon. Windows 10 or 11 x64 and .NET Framework 4.8 are required.

Run the same setup again to repair or uninstall Calc991. You can also use **Settings → Apps → Installed apps → Calc991 → Uninstall**. History, notebooks and preferences stay in your user profile.

**Automatic updates.** If you have v2.2.0 or earlier, run the new installer once. Starting with v2.3.0, installed copies can download verified releases in the background and apply them when you exit. Choose **… → Windows options** to switch to notifications or manual checks. [Update settings and troubleshooting](docs/guide.md#tray-and-updates).

## What you can do

**Native Windows app.** The keypad, editor, tools and graphs use Windows Forms and GDI+. A small C# evaluator handles common calculations. The app loads its offline scripting engine on demand for advanced tools. Native versions use their own data folder. Keep your previous version if you need access to older browser data.

**Write equations the way they look on paper.** Build a fraction, put a square root in the numerator, then jump to the denominator with the arrow keys. You can leave a box empty and come back to it later. Press **S⇔D** to switch between fractions and decimals.

**Explore a graph.** Plot Cartesian, polar, parametric or implicit curves. Open **Math keys** to enter a function without a physical keyboard. Try `a*x^2+b*x+c` and drag the **Sliders** to see how the curve changes. Drag to pan, scroll to zoom, and use the graph tools to trace a point, find roots or draw a tangent. Save the plot as a PNG.

**Keep calculations together.** The notebook lets you define a value once and reuse it across lines. Change the value and run the page again. Search up to 5,000 previous calculations, pin frequently used results and export your history as CSV.

**Personalize your calculator.** Choose one of 43 skins or create your own with seven colors and four surface finishes. The title bar menu lets you back up and restore history, settings, notebooks and customizations.

**Work beside another app.** Press **Ctrl + Alt + K** to bring Calc991 forward or hide it in the system tray while it's running. Press **Ctrl + Shift + M** for a compact floating calculator. Copy an expression as text, LaTeX or an image from the title bar menu. Press **Ctrl + Shift + K** to customize the shortcuts.

| Tool | What it does |
| --- | --- |
| Equation solver | Solve polynomials through degree five and systems of linear equations. |
| Scientific modes | Work with complex numbers, matrices, vectors, statistics and probability distributions. |
| Calculus and algebra | Differentiate, integrate, factor or expand expressions. |
| Reference library | Look up formulas and constants, browse the periodic table and balance chemical equations. |
| Unit converter | Evaluate an expression as the input, swap units and save frequent conversions. |
| Windows input | Read printed math from an image or camera, or write a symbol with a pen or mouse. |

<p align="center">
  <img src="docs/images/graph-keys.png" width="31%" alt="Graph showing the math keyboard">
  <img src="docs/images/graph-sliders.png" width="31%" alt="Three adjustable graph parameters">
  <img src="docs/images/skin-editor.png" width="31%" alt="Custom skin live preview and swatches">
</p>

## Build and run

Use **Windows 10 or 11 x64** with Python 3.10+ and .NET Framework 4.8. The repository contains the x64 engine and the calculation libraries. The calculator runs locally without WebView2. Opening the currency converter requests current exchange rates from [Coinbase](https://docs.cdp.coinbase.com/coinbase-app/track-apis/exchange-rates). The last successful rates and manual rate entry work offline. The default daily update check uses GitHub Releases. Portable builds offer notifications and manual downloads.

From the repository root in PowerShell, run

```powershell
.\Build.ps1
.\dist\Calc991-Native\Calc991.exe
```

To package the single-file installer, install WiX Toolset 4 and the matching WiX Bal extension on the build machine. This build was tested with version 4.0.6.

```powershell
wix extension add -g WixToolset.Bal.wixext/4.0.6
.\scripts\package-windows.ps1
```

Publish only the setup EXE in `dist/installer`. The internal package under `intermediate` is embedded in the EXE. Use `-TestPackage` for an isolated installation with a separate identity and Start menu entry.

For a portable build, keep `Calc991.exe`, `CalcEngine.dll` and `THIRD-PARTY-NOTICES.txt` together. For the separate browser edition, run `python scripts/bundle.py` and open `dist/Browser/Calculator.html`.

## Try the graph above

1. Open **Menu → Graph** and enter `x^2-4`.
2. Choose **Add function** and enter `4-x^2`.
3. Choose **Tools → Intersection**. The yellow markers show where the two curves meet at **(−2, 0)** and **(2, 0)**.

The [user guide](docs/guide.md) covers keyboard shortcuts, notebook examples, desktop controls and numerical limits.

## Project layout

| Directory | Contents |
| --- | --- |
| [src/desktop](src/desktop) | Windows keypad, drawing, controls, camera, OCR and ink recognition |
| [src/engine](src/engine) | Embedded runtime bridge and native layout instructions |
| [src/web](src/web) | Calculator interface, expression editor, graphing and computation worker |
| [assets](assets) | Application icon and keypad artwork |
| [scripts](scripts) | Python builders for the native keypad resources and offline HTML |
| [vendor](vendor) | Calculation libraries and QuickJS-NG for Windows |
| [docs](docs) | User guide and screenshots |

### Signing updates

On the Windows account that owns the release key, sign the **final** setup file. For example, run this command for v2.3.0.

```powershell
.\scripts\sign-release.ps1 -Installer .\dist\installer\Calc991-v2.3.0-Setup-x64.exe
```

Copy the entire `Calc991-Signature-v1` line into the GitHub release body once. Use the matching `vX.Y.Z` tag and upload the unchanged `Calc991-vX.Y.Z-Setup-x64.exe`. Rebuilding or modifying the installer requires a new signature.

Calc991 checks an ECDSA P-256 signature over the platform, version and SHA-256 hash using the [embedded public key](assets/update-public.txt). This signature is for the updater. Windows publisher verification uses a separate Authenticode certificate. The private signing key stays in the Windows user key store. The `-Initialize` option is for the initial creation of a key when no public key exists. Keep access to the signing account. Losing its key requires users to manually install a new build that trusts a replacement key.

## How it was built

### From a phone layout to a desktop window

The starting point was a 1080 × 2400 screenshot of CalcES. Removing the phone status area, banner and navigation strip left a calculator measuring 1080 × 2094 pixels. That reduces to **180∶349**, the aspect ratio the Windows host maintains as you resize it. The title bar and borders sit outside that area.

The main and alternate keypads use artwork cropped from the reference app. Each key has its own button and input handler. Positions are stored relative to the calculator area so the controls scale with the window.

### Native Windows rendering

[QuickPad](src/desktop/QuickPad.cs) handles the standard keys with [QuickMath](src/desktop/QuickMath.cs). The first structured field or tool passes the expression, selection, answer and pending history to [NativePad](src/desktop/NativePad.cs). Both views use [the same renderer](src/desktop/Finish.cs) for textured surfaces, keycaps and cached type outlines. The LCD and clipboard images share [one formula layout](src/engine/desktop.js). The Windows host requests a 68,000,000-byte maximum resident working set. After six seconds of inactivity on the lightweight keypad, it requests a 29 MB resident budget until input resumes. These budgets are separate from private committed memory. Windows can page out data to meet them.

The [resource builder](scripts/native.py) embeds the shared field editor, calculation functions and panel definitions. [QuickJS-NG](https://github.com/quickjs-ng/quickjs/releases/tag/v0.18.0) runs this logic in process, without its standard host library. The [layout code](src/engine/layout.js) produces drawing commands. Windows Forms handles text entry, keyboard and pointer events. GDI+ draws formulas, graphs, menus and skins. Some fonts, typesetting and panel spacing still differ from the browser edition.

Math.js handles numerical evaluation. A separate context runs high-precision calculations and symbolic algebra with Nerdamer on a background thread. The app releases that context after each request. The optional [DLL rebuild script](scripts/rebuild-engine.ps1) uses Zig 0.14.1 and verifies the pinned source archive.

---

Calc991 is an independent desktop implementation. Some keypad artwork and icons come from CalcES. Review permissions for that artwork and branding before redistribution. Bundled components are covered by their [third-party notices](THIRD-PARTY-NOTICES.txt).
