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

**Native Windows preview.** The keypad, editor, tools and graphs use Windows Forms and GDI+. A small C# evaluator handles common calculations. The app loads its offline scripting engine on demand for advanced tools. This preview uses a separate data folder. Keep your previous version if you need access to older browser data.

**Write equations the way they look on paper.** Build a fraction, put a square root in the numerator, then jump to the denominator with the arrow keys. You can leave a box empty and come back to it later. Press **S⇔D** to switch between fractions and decimals.

**Explore a graph.** Plot Cartesian, polar, parametric or implicit curves. Drag to pan, scroll to zoom, and use the graph tools to trace a point, find roots or draw a tangent. Save the plot as a PNG.

**Keep calculations together.** The notebook lets you define a value once and reuse it across lines. Change the value and run the page again. Search up to 5,000 previous calculations, pin frequently used results and export your history as CSV.

**Work beside another app.** Press **Ctrl + Shift + M** for a compact floating calculator. Copy an expression as text, LaTeX or an image from the title bar menu. Press **Ctrl + Shift + K** to customize the shortcuts.

| Tool | What it does |
| --- | --- |
| Equation solver | Solve polynomials through degree five and systems of linear equations. |
| Scientific modes | Work with complex numbers, matrices, vectors, statistics and probability distributions. |
| Calculus and algebra | Differentiate, integrate, factor or expand expressions. |
| Reference library | Look up formulas and constants, browse the periodic table and balance chemical equations. |
| Unit converter | Evaluate an expression as the input, swap units and save frequent conversions. |
| Windows input | Read printed math from an image or camera, or write a symbol with a pen or mouse. |

## Build and run

Use **Windows 10 or 11 x64** with Python 3.10+ and .NET Framework 4.8. The repository contains the x64 engine and the calculation libraries. Building and running the desktop app requires no browser runtime or network connection.

From the repository root in PowerShell, run

```powershell
.\Build.ps1
.\dist\Calc991-Native\Calc991.exe
```

Keep `Calc991.exe`, `CalcEngine.dll` and `THIRD-PARTY-NOTICES.txt` together. For the separate browser edition, run `python scripts/bundle.py` and open `dist/Browser/Calculator.html`.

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
