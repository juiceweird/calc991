# Using Calc991

[Back to the project](../README.md)

## Installing and removing Calc991

For v2.2.0 and later, run the **Setup-x64.exe** download. Choose **Install**. Setup adds **Calc991** to the Start menu for your Windows account. Press the Windows key and search for **Calc991**. You can right-click the result to pin it to Start.

Run the same setup again to **Repair** missing files and shortcuts or **Uninstall** the app. Windows Settings also offers Uninstall in the installed apps list. Setup leaves your history, preferences and notebooks in `%LOCALAPPDATA%\Calc991Desktop`.

If you used a portable version, setup leaves that folder unchanged. For the v2.1.0 ZIP, extract all three files together and launch `Calc991.exe`.

Enter `2+3*4` and press Enter to test the lightweight keypad. Choose a tool or insert a fraction to open the advanced editor in the same window.

- Close any panels and press **AC**. If you opened the tools automatically, the app can release their resources after 2.5 seconds of inactivity. **Ans** retains the last numeric answer.
- Press **F9** from the keypad or start with `Calc991.exe --full` to keep the advanced editor loaded. Close panels and clear the line before pressing **F9** again. Some settings, including custom skins and user-defined functions, keep the editor active.
- Saved data from an older browser profile stays in that profile. The app can read the previous native keypad's pending rows and answer on first launch. Keep the previous version available for older notebooks, history and preferences.

## Desktop controls

Open the **…** menu at the top left or press **Alt + Space**. The pin keeps the window above other apps. Compact mode floats a smaller calculator and restores your previous window size and pin preference when you leave it. Double-click the title bar or press **F11** to fit the calculator to the current display. Drag an edge to resize it while keeping the keypad proportions.

Use **Ctrl + Shift + K** to edit shortcuts. Click an action's shortcut field, press a Ctrl combination or an available function key, then choose **Save**. **Delete** clears a binding and **Defaults** restores the original set.

| Default shortcut | Action |
| --- | --- |
| Ctrl + Shift + T | Toggle always on top |
| Ctrl + Shift + M | Toggle compact mode |
| Ctrl + H | Search calculation history |
| Ctrl + Shift + C | Copy the expression as plain text |
| Ctrl + Shift + L | Copy LaTeX |
| Ctrl + Shift + I | Copy a typeset image |
| Ctrl + G | Open the graph |
| Ctrl + comma | Open settings |
| Ctrl + Shift + S | Choose a skin |
| F11 | Fit or restore |

The copy commands use the keypad expression or the current definite integral. Finish any empty fields before copying LaTeX or an image. For long expressions that won't fit into one image, use plain text or LaTeX.

In **Calculation history**, type part of the expression or result to filter entries. Choose **Pin** to save a calculation at the top, **Pinned** to show only saved entries, or click the expression to recall it. Pins survive the rolling 5,000-entry history limit. Clearing history removes the pins too.

Scroll horizontally over tabs and the periodic table with the mouse wheel, or drag sideways. The calculator respects the Windows menu animation preference.

### Tray and updates

Use **Ctrl + Alt + K** while Calc991 is running to show the calculator or hide it when it has focus. Right-click the tray icon to show Calc991, check for updates or exit. The title bar close button exits. The **… → Windows options** submenu lets you disable the system-wide shortcut and automatic update alerts.

Calc991 checks GitHub for a new stable release at startup if a daily check is due. A failed check can retry later. **… → Check for updates** also shows your version. Opening a release page and installing the new EXE are manual steps.

## Enter a calculation

Click a key or type an expression. The yellow **SHIFT** and violet **ALPHA** buttons select the matching label above the next key. Press **2nd** for the alternate keypad and **1st** to return.

To reproduce the fraction in the [calculator screenshot](images/calculator.png), press the fraction key, then **√** and **8 1**. Press **Right** to leave the root. Enter **+ 2**, press the power key, and enter **3**. Press **Right** to leave the exponent, then **Down** to reach the denominator. Enter **6** and press **Equals**. The exact result is **17/6**, or about **2.8333**.

| Shortcut | Action |
| --- | --- |
| Enter | Evaluate the expression or find an empty field |
| Shift + Enter | Insert an equals sign for an equation |
| Tab / Shift + Tab | Move forward or backward between fields |
| ↑ / ↓ | Switch fraction rows or recall history outside a field |
| → | Step out of a field at its end |
| Esc | Close the open panel or clear the current line |
| Ctrl + mouse wheel | Resize the window |
| Ctrl + plus / minus | Increase or decrease the window size |
| Ctrl + 0 | Restore the default size |

The **DEG** control changes the angle unit. Use **S⇔D** to change how the result is displayed. Choose **More** for details.

## Graph with the mini keyboard

Open **Menu → Graph** and select an expression. **Math keys** opens a dock with digits, variables and functions. Use **Clear** to start over. Tap **sin** then **x** to insert `sin(x)`. Use the arrows to move the cursor outside a function. Trigonometric plots follow the calculator's angle unit. Choose radians for the familiar sine wave.

Try `a*x^2+b*x+c`. Select **Sliders** and drag **a** to change the curvature, **b** to move the vertex and **c** to change the y-intercept. Each parameter ranges from −10 to 10 in steps of 0.1. **Reset** returns them to 1, 0 and 0. The parameters are saved with the plot. Tap the active dock button again to hide it.

[Parentheses](images/nested.png) follow the height of stacked fractions, nested roots and exponents in the math editor and copied images.

## Currency rates

The converter requests [USD-based rates from Coinbase](https://docs.cdp.coinbase.com/coinbase-app/track-apis/exchange-rates) when opened or refreshed. Amounts stay on your PC. The displayed UTC time records retrieval. Rates are indicative and can differ from the amount a bank charges. If the request fails, the app identifies cached rates or offers manual conversion.

## Reuse values in a notebook

Open **Menu → Notebook & Programming**. Enter one expression per line and choose **Run**.

```text
r = 3
area = pi*r^2
2*pi*r
```

The second line calculates the area of a circle and the third calculates its circumference. Change the first line to `r = 6` and run it again. The area quadruples and the circumference doubles.

## Find a tool

- **MODE** opens calculation modes, polynomial solvers and simultaneous equations.
- **SHIFT → 4** opens matrix functions. **SHIFT → 7** opens scientific constants.
- **Σ** opens the formula and chemistry library.
- **Menu → Graph** opens the plotter. The gear changes plot type. Use **Tools** to find roots and intersections, and **Table** to inspect values.
- **Menu → Unit Converter** opens the measurement categories. Try converting 26.2 miles to kilometers. The result is 42.1648128 km. Open **Currency converter** to fetch current rates or choose **Enter a rate manually**.
- **Camera** accepts an image, a pasted crop or handwritten input. For printed math, crop to one line and check the recognized expression before using it. Windows handwriting support depends on the installed language packs.

## Create a skin

Open **Calculator skin → Customize skin**. Select a swatch to change the case, function keys, number keys, Shift, Alpha, clear keys or display. Choose Carbon, Brushed, Satin or Gloss. **Save and use** updates the Custom slot. **Reset** only changes the preview until you save. The built-in skins remain available.

## Customize the window

Drag any edge or corner to resize. Double-click the title bar to fit the current screen, then double-click again to return. The app remembers the preferred height and adjusts to the available space when moved between displays.

Open the palette to preview one of 43 skins. Scroll horizontally with the mouse wheel or drag the list sideways. Choose **Select** to apply the preview. The side menu switches between the full and pocket keyboards.

## Backup and restore

Choose **… → Back up data** to save a private ZIP containing saved calculator data, desktop preferences, shortcuts and customizations. Finish edits and close other Calc991 windows first. Store this archive somewhere private.

Choose **… → Restore backup** and select a trusted Calc991 archive. Confirm to replace saved data and restart. Calc991 saves a recovery ZIP in `%LOCALAPPDATA%\Calc991Desktop` before replacing the current profile. Use the same Restore command to load the recovery copy. The backup excludes unsaved input.

## Saved data and precision

The desktop app stores advanced settings, history, graphs and the notebook in JSON files under `%LOCALAPPDATA%\Calc991Desktop\Native`. The lightweight keypad stores its settings, pending history and numerical answer in `keypad.bin` there. Close the app before backing up this folder. The browser edition has separate storage.

Ordinary calculations use floating-point arithmetic. For more significant digits, open **PRO → High precision**. High-precision and symbolic calculations use radians. Graph intersections and extrema are numerical estimates within the visible range. Near a discontinuity, zoom in and check the function values on both sides.
