<h1 align="center">Calc991 Desktop</h1>

<p align="center">An offline scientific calculator for Windows with editable math, interactive graphs and a programmable notebook.</p>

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

## What you can do

**Start with a lightweight keypad.** The Windows app handles everyday arithmetic, powers and trigonometry in one process. Choose a tool such as Graph or insert a fraction to load the full editor on demand. The current expression and answer carry over. Press **AC** and leave the line empty for 2.5 seconds to release the editor, or use **F9** to switch manually.

**Write equations the way they look on paper.** Build a fraction, put a square root in the numerator, then jump to the denominator with the arrow keys. You can leave a box empty and come back to it later. Press **S⇔D** to switch between fractions and decimals.

**Explore a graph.** Plot Cartesian, polar, parametric or implicit curves. Drag to pan, scroll to zoom, and use the graph tools to trace a point, find roots or draw a tangent. Save the plot as a PNG.

**Keep calculations together.** The notebook lets you define a value once and reuse it across lines. Change the value and run the page again. Search up to 5,000 previous calculations and export your history as CSV.

| Tool | What it does |
| --- | --- |
| Equation solver | Solve polynomials through degree five and systems of linear equations. |
| Scientific modes | Work with complex numbers, matrices, vectors, statistics and probability distributions. |
| Calculus and algebra | Differentiate, integrate, factor or expand expressions. |
| Reference library | Look up formulas and constants, browse the periodic table and balance chemical equations. |
| Unit converter | Evaluate an expression as the input, swap units and save frequent conversions. |
| Windows input | Read printed math from an image or camera, or write a symbol with a pen or mouse. |

## Build and run

> These steps build the older WebView2 edition on `main`. For the current Windows app, [download the installer](https://github.com/juiceweird/calc991/releases/latest) or [build the native edition](https://github.com/juiceweird/calc991/tree/native-windows#build-and-run).

Use **Windows 10 or 11 x64** with Python 3.10+, .NET Framework 4.6.2 or later, and the Microsoft Edge WebView2 Runtime. The repository includes the JavaScript libraries and WebView2 bindings. The build runs offline.

From the repository root in PowerShell, run

```powershell
.\Build.ps1
.\dist\Calc991\Calc991.exe
```

Keep the **entire** `dist\Calc991` folder together when moving the app. The executable loads `Calculator.html` and the WebView2 DLLs beside it.

For the browser version, run `python scripts/bundle.py` and open `dist/Calc991/Calculator.html` in a Chromium browser. Windows OCR, camera capture and handwriting recognition require the desktop app.

## Try the graph above

1. Open **Menu → Graph** and enter `x^2-4`.
2. Choose **Add function** and enter `4-x^2`.
3. Choose **Tools → Intersection**. The yellow markers show where the two curves meet at **(−2, 0)** and **(2, 0)**.

The [user guide](docs/guide.md) covers keyboard shortcuts, notebook examples, desktop controls and numerical limits.

## Project layout

| Directory | Contents |
| --- | --- |
| [src/desktop](src/desktop) | Windows keypad, expression evaluator, window sizing, OCR and ink recognition |
| [src/web](src/web) | Calculator interface, expression editor, graphing and computation worker |
| [assets](assets) | Application icon and keypad artwork |
| [scripts](scripts) | Python builders for the native keypad resources and offline HTML |
| [vendor](vendor) | JavaScript libraries and WebView2 binaries |
| [docs](docs) | User guide and screenshots |

## How it was built

The [native Windows edition](https://github.com/juiceweird/calc991/tree/native-windows) uses two views that share the same keypad. A small C# calculator handles everyday arithmetic. The full editor loads on demand for structured expressions, graphs and other tools.

### Fitting the keypad to a desktop window

The CalcES reference image was 1080 × 2400 pixels. Cropping out the status bar, ad banner and navigation strip left **1080 × 2094**, or **180∶349**. The [Windows host](https://github.com/juiceweird/calc991/blob/native-windows/src/desktop/Calc.cs) keeps that ratio for the calculator area, with the title bar and borders outside it. [QuickPad](https://github.com/juiceweird/calc991/blob/native-windows/src/desktop/QuickPad.cs) scales the artwork to the window and maps each click back to the original coordinates. That keeps the clickable area aligned with the key as the window changes size.

### What happens when you press a key

[QuickMath](https://github.com/juiceweird/calc991/blob/native-windows/src/desktop/QuickMath.cs) evaluates everyday expressions in C#. For example, it evaluates `2 + 3 × 4` as `14` without starting the full math engine. Insert a fraction or open Graph and [NativePad](https://github.com/juiceweird/calc991/blob/native-windows/src/desktop/NativePad.cs) picks up the expression, cursor selection, last answer and recent history.

The earlier Windows edition used WebView2 for the full editor. The native version runs the shared JavaScript logic inside the calculator process with [QuickJS-NG](https://github.com/juiceweird/calc991/blob/native-windows/src/desktop/Engine.cs). Windows Forms handles input and GDI+ draws the controls. That let the project keep its editor and calculation libraries while removing the browser runtime.

The [resource builder](https://github.com/juiceweird/calc991/blob/native-windows/scripts/native.py) bundles the editor and tool definitions for the Windows build. The repository includes a prebuilt QuickJS-NG library and a [script to rebuild it](https://github.com/juiceweird/calc991/blob/native-windows/scripts/rebuild-engine.ps1) from a verified source archive.

The app asks Windows for a **68 MB working set** during use and **29 MB** after six idle seconds on the basic keypad. These targets cover the pages Windows keeps in physical memory. Total memory committed by the process can be higher.

### Drawing editable math and graphs

Try putting a square root in the numerator of a fraction and leaving the denominator empty. The [editor](https://github.com/juiceweird/calc991/blob/native-windows/src/web/fields.js) tracks where each field belongs in the expression. The [layout code](https://github.com/juiceweird/calc991/blob/native-windows/src/engine/layout.js) measures the fraction, stretches the surrounding parentheses to fit and draws a `□` where the missing value goes. Click that box and the cursor lands in the denominator.

The [graph view](https://github.com/juiceweird/calc991/blob/native-windows/src/desktop/Plot.cs) caches the plotted curves as a bitmap. Pressing a key on the mini keyboard can redraw the key highlight without redrawing every curve. When the plot changes, the view rebuilds the bitmap.

For numerical work, Calc991 uses math.js. Symbolic algebra uses Nerdamer. [High-precision and symbolic calculations](https://github.com/juiceweird/calc991/blob/native-windows/src/web/worker.js) run on a background thread in a separate engine that Calc991 releases when the calculation finishes.

### Shipping a single Windows installer

[WiX packages](https://github.com/juiceweird/calc991/blob/native-windows/scripts/package-windows.ps1) the app, calculation engine and third-party notices into one setup EXE. Setup installs for the current Windows account and adds a Start menu shortcut. History, notebooks and skins live in the user profile so an upgrade can replace the program files without touching saved work.

Starting with v2.3.0, the [updater](https://github.com/juiceweird/calc991/blob/native-windows/src/desktop/Updates.cs) checks the release signature against an embedded public key. It verifies the version and installer contents after download, then checks them again after the calculator closes, just before setup runs. Users can choose notifications or manual checks under **… → Windows options**.

---

Calc991 is an independent desktop implementation. Some keypad artwork and icons come from CalcES. Review permissions for that artwork and branding before redistribution. Bundled components are covered by their [third-party notices](THIRD-PARTY-NOTICES.txt).
