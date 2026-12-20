# Using Calc991

[Back to the project](../README.md)

## Native keypad and full editor

The window title shows **Native** when the lightweight Windows keypad is active. Type an expression such as `2+3*4` and press Enter. Choosing a tool, inserting a structured field or evaluating an expression the keypad cannot handle opens the full editor. The title changes to **Desktop**.

- After an automatic switch, close any panels, press **AC** and wait 2.5 seconds without typing or clicking. The app releases WebView2 and returns to the native keypad. **Ans** still holds the last numerical answer.
- To keep the full editor open, press **F9** from the native keypad or launch `Calc991.exe --full`. To switch back manually, close panels, clear the expression and press **F9**.
- Custom skins, user functions and some calculation settings require the full editor. The app remembers this preference. Launch with `--native` to start on the default keypad for one session.
- When upgrading from an older version, open the full editor once with **F9** before calculating to pick up your existing settings and last answer. Until then the native keypad uses its defaults.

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
- **Menu → Unit Converter** opens the measurement categories. Try converting 26.2 miles to kilometers. The result is 42.1648128 km. Currency conversions use a rate you enter yourself.
- **Camera** accepts an image, a pasted crop or handwritten input. For printed math, crop to one line and check the recognized expression before using it. Windows handwriting support depends on the installed language packs.

## Customize the window

Drag any edge or corner to resize. Double-click the title bar to fit the current screen, then double-click again to return. The app remembers the preferred height and adjusts to the available space when moved between displays.

Open the palette to preview one of 43 skins. Scroll horizontally with the mouse wheel or drag the list sideways. Choose **Select** to apply the preview. The side menu switches between the full and pocket keyboards.

## Saved data and precision

The desktop app stores settings, notebook text, favorites, variables and calculation history locally under `%LOCALAPPDATA%\Calc991Desktop`. The native keypad saves its preferences, answer and pending history in `keypad.bin` in this folder. Opening the full editor merges those rows into the searchable history. The browser and desktop versions use separate storage. Moving the app can affect which WebView data is available. Export important history as CSV before moving it.

Ordinary calculations use floating-point arithmetic. For more significant digits, open **PRO → High precision**. High-precision and symbolic calculations use radians. Graph intersections and extrema are numerical estimates within the visible range. Near a discontinuity, zoom in and check the function values on both sides.
