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

### From a phone layout to a desktop window

The starting point was a 1080 × 2400 screenshot of CalcES. Removing the phone status area, banner and navigation strip left a calculator measuring 1080 × 2094 pixels. That reduces to **180∶349**, the aspect ratio the Windows host maintains as you resize it. The title bar and borders sit outside that area.

The main and alternate keypads use artwork cropped from the reference app. Each key has its own button and input handler. Positions are stored relative to the calculator area so the controls scale with the window.

### Keeping the keypad lightweight

[QuickPad](src/desktop/QuickPad.cs) draws the keypad from a single bitmap sized to the current window. [QuickMath](src/desktop/QuickMath.cs) evaluates a limited set of real expressions. When a calculation needs more than that, the [desktop bridge](src/web/desktop.js) transfers the expression, selection and recent history to the full editor. It also replays any keys pressed while the editor was opening. Returning to the keypad disposes the WebView2 control.

### From an editable expression to a result

The [expression editor](src/web/fields.js) maps visual fields back to ranges in a text expression. That lets a click inside a denominator move the cursor to the right place even when the fraction contains a nested root. An empty field stays visible until you fill it in. Pressing Enter takes you to a missing value before evaluation.

The calculator uses **math.js** for numerical work, **Nerdamer** for symbolic algebra and **KaTeX** for mathematical typesetting. Symbolic and high-precision calculations run in a [Web Worker](src/web/worker.js) so the interface can keep responding.

### Packaging for Windows

The [bundler](scripts/bundle.py) embeds the interface, key artwork, libraries and worker in one HTML file. A [C# WinForms host](src/desktop/Calc.cs) loads it in WebView2 and connects it to Windows OCR and ink services. The calculator needs no local server or connected phone.

---

Calc991 is an independent desktop implementation. Some keypad artwork and icons come from CalcES. Review permissions for that artwork and branding before redistribution. Bundled components are covered by their [third-party notices](THIRD-PARTY-NOTICES.txt).
