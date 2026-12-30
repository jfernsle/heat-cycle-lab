# Heat Cycle Lab

Open **index.html** directly in a browser. No server, network connection or installation is needed. Keep the CSS and JavaScript files beside it.

Select three or four strokes. Choose each process from its menu, drag a tile to a slot, or tap the tiles in sequence after clearing the slots. Drag the dotted handles to swap strokes. **Other solution** reflects the loop in log coordinates, keeping its orientation. Try Cycle 4 and compare the two efficiencies. Which strokes absorb heat in each case?

The first eight examples follow the paper's numbering. The remaining presets are Carnot, Stirling, Otto and Brayton. The gas has constant molar heat capacities and no regenerator. See **How the model works** in the app for dimensions and scaling. Reservoir temperatures for the Carnot comparison equal the gas extrema. This version models engines only.

## Computation

In (ln V, ln p), each polytrope is a line with slope −β or a vertical line at fixed volume. The solver sets one signed length for triangles or samples signed length ratios for quadrilaterals and solves for the last two lengths. It rejects crossings, repeated adjacent processes (including across the seam), zero lengths and counterclockwise loops. The score favors large areas with similar edge lengths in log coordinates. The shape is illustrative and generally nonunique.

Work uses the exact integral of pressure against volume in kPa L = J. Heat follows from the first law. The plotting code samples curves separately from the thermodynamics.

## Checks

Run `node test.cjs` for the exhaustive order and energy checks. The optional UI smoke test `node browser-test.cjs` requires Playwright and Google Chrome. Run both from the project directory.
