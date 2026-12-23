<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/calc991-still.webp">
    <img src="docs/images/calc991.webp" width="100%" alt="Calc991 Desktop Calculator for Windows. Ctrl + Alt + K shows or hides the keypad. Moving the slider changes the frequency of a sine wave.">
  </picture>
</p>

<p align="center">
  <strong>Paste a screenshot of a formula. Edit the math. Copy it as LaTeX.</strong><br>
  Calc991 combines a scientific keypad, interactive graphs and a notebook. All three work offline.
</p>

<p align="center">
  <a href="https://github.com/juiceweird/calc991-desktop-calculator/releases/download/v2.3.0/Calc991-v2.3.0-Setup-x64.exe"><img src="docs/images/download-windows.svg" width="266" alt="Download Calc991 for Windows"></a><br>
  <sub>Free · Windows 10 &amp; 11 x64 · 1.85 MB installer · <a href="https://github.com/juiceweird/calc991-desktop-calculator/releases/tag/v2.3.0">v2.3.0</a></sub>
</p>

<p align="center">
  <a href="https://juiceweird.github.io/calc991-desktop-calculator/">Website</a> &nbsp; · &nbsp;
  <a href="docs/guide.md">User guide</a> &nbsp; · &nbsp;
  <a href="#how-it-was-built">How it was built</a>
</p>

## Make the wave move

To recreate the demo, select **RAD** and press <kbd>Ctrl</kbd> + <kbd>G</kbd>. Enter `2*sin(a*x)`, open **Sliders** and drag **a** from `1` to `2`. Twice as many waves fit on the screen, and the peaks still reach `2`.

## From a PDF to your notes

1. **Grab a formula.** Snip one line of printed math. In Calc991, choose **Camera → Paste image**. Check the recognized expression and select **Use expression**.
2. **Edit it on the keypad.** Click inside a root or fraction to change a single value. Press **S⇔D** to switch between exact and decimal results.
3. **Paste it into your work.** Copy the expression as LaTeX with `Ctrl+Shift+L` or as a typeset image with `Ctrl+Shift+I`.

**Working beside another app?** Press `Ctrl+Shift+M` for a compact keypad and `Ctrl+Shift+T` to pin it above your notes. Use `Ctrl+Alt+K` to hide it or bring it back.

<details>
<summary><strong>What happens to a circle’s area when you double its radius?</strong> Try it in the notebook.</summary>

Open **Menu → Notebook &amp; Programming**, paste these three lines and choose **Run**.

```text
r = 3
area = pi*r^2
2*pi*r
```

Change `r` to `6` and run it again. The circumference doubles. The area quadruples. The notebook saves your work on this PC. Outside the notebook, press `Ctrl+H` to search up to 5,000 history entries, pin a calculation or export a CSV.

</details>

<details>
<summary><strong>Explore the math tools and 43 skins</strong></summary>

- **Algebra and calculus** — Solve systems and polynomials through degree five. Differentiate, integrate, factor and expand expressions.
- **Graphs** — Plot Cartesian, polar, parametric and implicit curves. Trace points, find intersections and export a PNG.
- **Scientific modes** — Work with matrices, vectors, complex numbers, statistics and distributions.
- **Reference tools** — Convert units, look up physical constants, browse the periodic table and balance chemical equations.
- **Appearance** — Press `Ctrl+Shift+S` to pick a skin or build one with seven colors and four surface finishes.

<p align="center">
  <img src="docs/images/graph.png" width="31%" alt="Two parabolas intersecting at negative two and positive two on the x-axis">
  <img src="docs/images/library.png" width="31%" alt="Reference library with math, physics and chemistry tools">
  <img src="docs/images/skin-editor.png" width="31%" alt="Custom calculator skin with editable colors and finishes">
</p>

To recreate the graph, plot `x^2-4`, choose **Add function**, enter `4-x^2` and select **Tools → Intersection**. The two curves meet at **(−2, 0)** and **(2, 0)**.

</details>

If Calc991 earns a spot on your desktop, **give it a star**. [Report a bug or suggest a tool](https://github.com/juiceweird/calc991-desktop-calculator/issues).

## Install on Windows

[Download the Windows installer](https://github.com/juiceweird/calc991-desktop-calculator/releases/download/v2.3.0/Calc991-v2.3.0-Setup-x64.exe), choose **Install**, then search for **Calc991** in Start. Requires Windows 10 or 11 x64 and .NET Framework 4.8.

**Windows may show “Unknown Publisher.”** The v2.3.0 EXE is unsigned. See the [code signing policy and SHA-256 checksum](https://juiceweird.github.io/calc991-desktop-calculator/#code-signing-policy).

<details>
<summary>Updates, offline use and uninstalling</summary>

- **Updates.** If you’re on v2.2.0 or earlier, install the new EXE once. Installed copies check GitHub daily by default and verify a separate project signature before applying updates on exit. For notifications or manual checks, open **… → Windows options**. [Update settings](docs/guide.md#tray-and-updates)
- **Offline use.** Calculations, plots and notebooks run locally. The currency converter requests rates from [Coinbase](https://docs.cdp.coinbase.com/coinbase-app/track-apis/exchange-rates) when opened or refreshed. Cached rates and manual entry work offline.
- **Repair or uninstall.** Run setup again or uninstall through Windows Settings. Your native history, notebooks and preferences stay in your profile. Older browser data remains in the browser profile.

</details>

## Build and run

Use **Windows 10 or 11 x64** with Python 3.10+ and .NET Framework 4.8. The repository includes the math libraries and native x64 engine. The Windows build runs without WebView2.

Run these commands in PowerShell from the repository root.

```powershell
.\Build.ps1
.\dist\Calc991-Native\Calc991.exe
```

For a portable build, keep `Calc991.exe`, `CalcEngine.dll` and `THIRD-PARTY-NOTICES.txt` together. For the separate browser edition, run `python scripts/bundle.py` and open `dist/Browser/Calculator.html`.

<details>
<summary>Project layout</summary>

| Directory | Contents |
| --- | --- |
| [src/desktop](src/desktop) | Windows keypad, drawing, controls, camera, OCR and ink recognition |
| [src/engine](src/engine) | Embedded runtime bridge and native layout instructions |
| [src/web](src/web) | Calculator interface, expression editor, graphing and computation worker |
| [assets](assets) | Application icon and keypad artwork |
| [scripts](scripts) | Resource builders, Windows installer and update signing tools |
| [vendor](vendor) | Calculation libraries and QuickJS-NG for Windows |
| [docs](docs) | User guide and screenshots |

</details>

<details>
<summary>Package the installer and sign updates</summary>

To package the single-file installer, install WiX Toolset 4 and the matching WiX Bal extension on the build machine. This build was tested with version 4.0.6.

```powershell
wix extension add -g WixToolset.Bal.wixext/4.0.6
.\scripts\package-windows.ps1
```

Publish only the setup EXE in `dist/installer`. The internal package under `intermediate` is embedded in the EXE. Use `-TestPackage` for an isolated installation with a separate identity and Start menu entry.

### Windows publisher verification

Windows displays the identity on a trusted Authenticode certificate. Confirm the exact publisher name with the provider before ordering. [Microsoft Artifact Signing](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart) supports public identity validation for eligible developers and organizations. Use a **Public Trust** profile for public downloads.

To create a signed installer, start with a fresh build and the Windows SDK [SignTool](https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool) on your path. Set `$publisher` to the exact verified name. Choose one of these commands.

```powershell
# Certificate in the current user's Windows certificate store
.\scripts\package-windows.ps1 -Publisher $publisher -CertificateThumbprint $thumbprint

# Azure Artifact Signing with the x64 client library and profile metadata
.\scripts\package-windows.ps1 -Publisher $publisher -AzureDlib $dlibPath -AzureMetadata $metadataPath
```

Follow the [Azure signing setup](https://learn.microsoft.com/en-us/azure/artifact-signing/how-to-signing-integrations) for the client and metadata file. Keep credentials outside the repository. The build signs and timestamps the calculator, engine DLL, MSI, setup engine and final bundle. It checks the publisher and signature on each file. The resulting setup EXE goes to `dist/installer-signed`. Builds without signing options still use `dist/installer`.

### Signing updates

On the Windows account that owns the release key, sign the **final** setup file. For a publisher-signed release, use the file from `dist/installer-signed` in the command below after all Windows signing steps finish. For example, run this command for v2.3.0.

```powershell
.\scripts\sign-release.ps1 -Installer .\dist\installer\Calc991-v2.3.0-Setup-x64.exe
```

Copy the entire `Calc991-Signature-v1` line into the GitHub release body once. Use the matching `vX.Y.Z` tag and upload the unchanged `Calc991-vX.Y.Z-Setup-x64.exe`. Rebuilding or modifying the installer requires a new signature.

Calc991 checks an ECDSA P-256 signature over the platform, version and SHA-256 hash using the [embedded public key](assets/update-public.txt). This signature is for the updater. Windows publisher verification uses a separate Authenticode certificate. The private signing key stays in the Windows user key store. The `-Initialize` option is for the initial creation of a key when no public key exists. Keep access to the signing account. Losing its key requires users to manually install a new build that trusts a replacement key.

</details>

## How it was built

Why load a graphing engine to multiply two numbers? Calc991 starts with a small C# keypad and loads the full editor when you need it. Both views share your expression and answer.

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
