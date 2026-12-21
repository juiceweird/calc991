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

Calc991 uses two views that share the same keypad. A small C# calculator handles everyday arithmetic. The full editor loads on demand for structured expressions, graphs and other tools.

### Fitting the keypad to a desktop window

The CalcES reference image was 1080 × 2400 pixels. Cropping out the status bar, ad banner and navigation strip left **1080 × 2094**, or **180∶349**. The [Windows host](src/desktop/Calc.cs) keeps that ratio for the calculator area, with the title bar and borders outside it. [QuickPad](src/desktop/QuickPad.cs) scales the artwork to the window and maps each click back to the original coordinates. That keeps the clickable area aligned with the key as the window changes size.

### What happens when you press a key

[QuickMath](src/desktop/QuickMath.cs) evaluates everyday expressions in C#. For example, it evaluates `2 + 3 × 4` as `14` without starting the full math engine. Insert a fraction or open Graph and [NativePad](src/desktop/NativePad.cs) picks up the expression, cursor selection, last answer and recent history.

The earlier Windows edition used WebView2 for the full editor. The native version runs the shared JavaScript logic inside the calculator process with [QuickJS-NG](src/desktop/Engine.cs). Windows Forms handles input and GDI+ draws the controls. That let the project keep its editor and calculation libraries while removing the browser runtime.

The [resource builder](scripts/native.py) bundles the editor and tool definitions for the Windows build. The repository includes a prebuilt QuickJS-NG library and a [script to rebuild it](scripts/rebuild-engine.ps1) from a verified source archive.

The app asks Windows for a **68 MB working set** during use and **29 MB** after six idle seconds on the basic keypad. These targets cover the pages Windows keeps in physical memory. Total memory committed by the process can be higher.

### Drawing editable math and graphs

Try putting a square root in the numerator of a fraction and leaving the denominator empty. The [editor](src/web/fields.js) tracks where each field belongs in the expression. The [layout code](src/engine/layout.js) measures the fraction, stretches the surrounding parentheses to fit and draws a `□` where the missing value goes. Click that box and the cursor lands in the denominator.

The [graph view](src/desktop/Plot.cs) caches the plotted curves as a bitmap. Pressing a key on the mini keyboard can redraw the key highlight without redrawing every curve. When the plot changes, the view rebuilds the bitmap.

For numerical work, Calc991 uses math.js. Symbolic algebra uses Nerdamer. [High-precision and symbolic calculations](src/web/worker.js) run on a background thread in a separate engine that Calc991 releases when the calculation finishes.

### Shipping a single Windows installer

[WiX packages](scripts/package-windows.ps1) the app, calculation engine and third-party notices into one setup EXE. Setup installs for the current Windows account and adds a Start menu shortcut. History, notebooks and skins live in the user profile so an upgrade can replace the program files without touching saved work.

Starting with v2.3.0, the [updater](src/desktop/Updates.cs) checks the release signature against an embedded public key. It verifies the version and installer contents after download, then checks them again after the calculator closes, just before setup runs. Users can choose notifications or manual checks under **… → Windows options**.

---

Calc991 is an independent desktop implementation. Some keypad artwork and icons come from CalcES. Review permissions for that artwork and branding before redistribution. Bundled components are covered by their [third-party notices](THIRD-PARTY-NOTICES.txt).
