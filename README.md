# Heat Cycle Lab · v0.9 Beta

**[Launch Heat Cycle Lab](https://jfernsle.github.io/heat-cycle-lab/)** · [Report a problem or suggest an improvement](https://github.com/jfernsle/heat-cycle-lab/issues/new)

Heat Cycle Lab is an interactive simulation for undergraduate thermodynamics. It accompanies an ongoing research project on the efficiency of ideal gas cycles, the entropy they produce, and the conditions under which they can operate. Feedback from instructors and students is welcome.

## Try it in class

Open the lab on a phone or computer. In **Explore**, build a heat engine, refrigerator or heat pump and follow the energy and entropy changes through each stroke. Choose **Predict first** to test your reasoning before seeing the results, or **New challenge** for a fresh setup.

Try lowering the hot reservoir to 500 K on the default cycle. Can a cycle satisfy the Carnot bound and still require heat to flow from a colder body to a hotter one?

**[Classroom investigations](#three-classroom-investigations)** · [Adjustable β](#adjustable-polytrope) · [Model assumptions](#assumptions)

## Offline use

Download and extract the repository, then open **index.html** in a browser. Keep the CSS and JavaScript files beside it. The lab runs offline without installation.

## Phone preview

For everyday use, open the [live simulation](https://jfernsle.github.io/heat-cycle-lab/) in your phone browser. For a temporary preview from your local copy on a Mac, connect both devices to the same trusted private Wi-Fi network and double-click **Phone Preview.command** in Finder. Scan the QR code with your phone camera and open the link. Keep the Terminal window open. Press Control-C to stop, or wait 30 minutes. If the code does not appear, use the temporary link printed in Terminal. A new launch creates a new link.

The launcher uses Python 3 and optionally Swift via the Mac command line tools for the QR image. It serves a snapshot of the simulation only over local HTTP at a random address path. Anyone with the link and network access can open it while active. Guest networks and some campus networks isolate devices. The launcher does not publish the project to GitHub Pages.

## Adjustable polytrope

Load **Adjustable β** under Other examples. Try β = 1.25 and follow stroke 1 → 2. Compare the signs of Q, W and ΔT. Switch to **Other solution** to reverse expansion and compression while preserving clockwise operation. In the log diagram the slope is −β. Try β = 1 and β = γ, then move above γ. The β = γ button tracks the gas selection exactly. All adjustable strokes share one index from 1 through 2.20. The linear stroke remains p ∝ V.

## Building cycles

Select three or four strokes. Choose each process from its menu, drag a tile to a slot, or tap the tiles in sequence after clearing the slots. Drag the dotted handles to swap strokes. **Other solution** reflects the loop in log coordinates, keeping its orientation. Try Cycle 4 and compare the two efficiencies. Which strokes absorb heat in each case?

Classic cycles appear first. The eight numbered examples follow the accompanying research project’s cycle numbering. The gas has constant molar heat capacities and no regenerator. See **How the model works** in the app for dimensions and scaling. By default the reservoirs follow the gas extrema. Moving a reservoir slider unlinks them. The Carnot limit always uses reservoir temperatures. Refrigerator and heat pump modes traverse the same loop in reverse, starting at state 1. The table and editor show the current running order.

## Three classroom investigations

1. **Can a cycle pass the Carnot test and still fail?** Reset to Cycle 4. Lower only the hot reservoir to 500 K. The gas still reaches 600 K. The proposed entropy balance is positive (about 3.985 J/K), yet the last part of stroke 2 → 3 requires heat input above 500 K. Play to see the pause, then trace the rest of the proposed loop. Which region of the cumulative entropy graph slopes down?
2. **Which temperatures matter for refrigeration?** Select **Refrigerator**, then **Try a working refrigerator**. This reversed Brayton example uses gas extrema of 240 and 390 K with reservoirs at 270 and 300 K. Change to heat pump mode and explain the difference of one between the COPs. Match the reservoirs to the gas extrema and identify the first forbidden contact. Repeat with Carnot.
3. **Can a less efficient engine produce less total entropy?** Reset and save the engine. Choose a different cycle at the same reservoir temperatures. Compare total entropy per cycle and entropy per joule supplied. Explain why only the latter ranks efficiency unambiguously. Each mode stores its own comparison until cleared or the page reloads.

## Comparing devices

The demo button loads an idealized closed Brayton engine, a reversed Brayton refrigerator or a reversed Brayton heat pump for the selected mode. The engine uses a 1100 K heat source and a 300 K sink. The refrigerator cools a 270 K space and rejects heat at a 300 K reservoir. The pump draws heat from a 280 K source to heat a 320 K reservoir. These are model cycles, with no claim of measured hardware performance.

Save a feasible device, then change the gas or reservoir temperatures, ratio or process order. Each comparison includes the performance, the corresponding Carnot limit and entropy produced per joule of heat supplied (engine), removed (refrigerator) or delivered (heat pump). The performance and limit share a numerical scale. Other quantities have individual zero-based scales shared by each pair. Smaller pairs identify changed numerical parameters.

Different bath temperatures are allowed. With ΔS for the universe and positive heat magnitudes, the engine obeys ΔS/Qin = (ηCarnot − η)/Tc. For refrigerators ΔS/Qcold = (1/COP − 1/COPCarnot)/Th. For heat pumps ΔS/Qhot = (1/COP − 1/COPCarnot)/Tc. Changing the baths changes these benchmarks.

## Assumptions

One mole of monatomic or diatomic ideal gas undergoes internally reversible strokes with one passive thermal contact per nonadiabatic stroke. The selected device determines which reservoir supplies heat. Heat Q is positive into the gas, work W positive out. No regeneration or auxiliary work drives a contact. Equality of gas and reservoir temperatures represents the quasistatic reversible limit. Negative entropy increments describe a forbidden proposal.

For a partial stroke, ΔS(universe) = ΔS(gas) − Q/T(bath), where ΔS(gas) = Cᵥ ln(T/T₀) + R ln(V/V₀). Gas temperature varies monotonically or remains constant, so an endpoint test and an analytic crossing locate the entire forbidden interval. Adiabats have no contact. Playback uses equal time per stroke with linear interpolation of log pressure and log volume. It is a schematic piston, with no combustion, heat-transfer rates or mechanical dynamics.

The minimum gas volume is 10 L. Temperature controls maintain ordered pairs and a gas temperature ratio no larger than 3 for readability. For four strokes, a dimensionless slider position selects from sampled closed shapes sorted by the displayed ratio. Slider values are illustrative and do not exhaust all geometries. Three strokes have no independent ratio after fixing temperature extrema.

## Computation

In (ln V, ln p), each polytrope is a line with slope −β or a vertical line at fixed volume. The solver sets one signed length for triangles or samples signed length ratios for quadrilaterals and solves for the last two lengths. It rejects crossings, repeated adjacent processes (including across the seam), zero lengths and counterclockwise loops. The score favors large areas with similar edge lengths in log coordinates. The shape is illustrative and generally nonunique.

Work uses the exact integral of pressure against volume in kPa L = J. Heat follows from the first law. The plotting code samples curves separately from the thermodynamics.

## Checks

Run `node test.cjs` for the exhaustive order and energy checks. The optional UI smoke test `node browser-test.cjs` requires Playwright and Google Chrome. Run both from the project directory.

## Entropy comparison exercise

Reset, choose Cycle 5 (isothermal, isobaric, isochoric), save the engine, then choose **Other solution**. Switch **Compare entropy** between the three bases without resaving. The alternate engine produces more entropy per cycle but less per joule of heat absorbed and per joule of work produced. The animation always displays cumulative entropy in J/K. For refrigeration the heat denominator is cooling supplied, for heating it is heat delivered, and for either the work denominator is positive work input.

## Which cycles can refrigerate?

Reset, select Refrigerator, load Otto, move the volume ratio fully right, and set the cold and hot reservoirs to 400 K and 450 K. The cold contact ends at about 385.49 K and the hot contact ends at about 466.94 K. Both transfers are allowed. Heat pump mode uses the same contacts.

With the app's two fixed baths, continuous gas temperature, one passive contact per heat-transfer stroke and no regeneration, the warmest gas absorbing heat must be at or below the cold bath. The coolest gas rejecting heat must be at or above the hot bath. Therefore each change between absorption and rejection needs an intervening adiabatic stroke. With four strokes the two adiabats alternate with the two contacts. The test suite finds a working setting for every such order (32 counting rotations) at gas extrema of 300 and 600 K.

For reversed Brayton, set a = (pmax/pmin)^((γ−1)/γ). The cold contact runs from Tmin to Tmax/a and the hot contact from Tmax to a Tmin. Thus some distinct pair of ordered baths can work if Tmax/a < a Tmin, with a < Tmax/Tmin for nonzero heat exchange. For γ = 5/3 this gives a lower pressure-ratio boundary of (Tmax/Tmin)^(5/4). A preset bath pair also requires Tmax/a ≤ Tc and a Tmin ≥ Th. The finite slider grid may exclude narrow intervals.

## Classroom views

The Cal Poly theme is the default. Use **Original theme** in the header to switch without resetting the experiment. Both entry points use the same offline simulation. The default uses Poly Green and Mustang Gold from the [Cal Poly color guidelines](https://ucm.calpoly.edu/color-guidelines). It is an independent classroom design.

- Compare monatomic and diatomic ideal gases. The effective molar heat capacities are constant with three or five active quadratic degrees of freedom. Changing gas recomputes adiabats, so holding the shape slider position need not hold the pressure or volume ratio fixed. The working Brayton demos use slightly different slider positions for the two gases.
- In refrigerator or heat pump mode, drag the two markers on the contact temperature bands. Blue marks absorption, orange rejection. The green interval can contain both ordered reservoirs. Pink means the limiting temperatures are reversed. An isothermal contact is shown as a narrow tick. Try lowering the pressure ratio until no pair works. The 5 K slider grid is coarser than the continuous theoretical criterion.
- Switch to T–S during playback. Entropy is relative to the initial gas state. A rightward stroke absorbs heat. A leftward stroke rejects heat. The cumulative entropy graph tracks the gas plus both reservoirs. Ask students why one trace can move left while the other cannot fall during an allowed process.
- Turn off **Show device illustration** to hide the reservoir pictograms. These give examples of applications and do not add chemical reactions or phase changes to the closed gas model.

## Predict first

Choose **Predict first** to set up a cycle yourself, or **New challenge** to draw one of ten setups with the selected gas. Use the state temperatures and either diagram to decide whether every contact is allowed. If predicting a violation, try identifying its first stroke. **Check prediction** displays feedback and unlocks playback, comparisons, numerical results and the parameter plot. Changing the setup asks a fresh question. Written explanations are for reflection, are not graded and are not sent anywhere.

For a classroom demonstration, reset to Cycle 4, choose **Predict first**, lower the hot bath to 500 K and ask for a show of hands. After revealing, pause near the end of stroke 2 → 3 and examine the signs of the three entropy changes.

## Entropy and parameter plots

The dashed gas curve shows entropy relative to the starting state. The dotted reservoir curve sums both external baths. The universe curve is their sum, highlighted in crimson wherever it decreases. The vertical scale is shared. Clear **Show all three** to magnify the universe curve alone.

In **Explore a parameter**, choose the two axes. Inspect samples by clicking the plot or using its slider. Only **Use this point** changes the cycle. Temperature-ratio and performance sweeps vary the gas maximum at fixed minimum and log-space shape. Shape sweeps hold the gas extrema fixed. Reservoir sweeps hold the path fixed and unlink the baths. Each point uses the same thermodynamic tests as the main animation. Curves and shading interpolate between discrete samples, so read boundaries as approximate.

Try a working refrigerator with pressure ratio on the horizontal axis and available ΔT on the vertical axis. Moving from large to small pressure ratios, find where the chosen reservoirs cease to work. Continue until no distinct pair can work. The amber interval corresponds to a theoretically possible alternative bath pair, even if the 5 K control grid cannot accommodate it.

## Logarithmic coordinates

Choose **ln p vs ln V** to plot x = ln(V/V₁) and y = ln(p/p₁) with equal scale on both axes. Nonvertical polytropes have slope −β. Isochores are vertical. Each reservoir isotherm obeys x + y = ln(Tbath/T₁). The area in these coordinates does not give work.

Compare Cycles 7 and 8 at the same gas extrema. Why does a slope of +1 in Cycle 7 force ln(rp) = ln(rV)? Can the rectangle in Cycle 8 change shape while keeping ln(rp) + ln(rV) fixed? Return to P–V to compare work.
