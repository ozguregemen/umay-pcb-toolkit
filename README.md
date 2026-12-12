# Umay PCB Toolkit

Open-source PCB and electronics calculators for hardware design engineers, based on IPC rules and running entirely in the browser.

**Live:** https://ozguregemen.github.io/umay-pcb-toolkit/

## Calculators

| Area | Calculator | Method |
|---|---|---|
| Learn | **Learning path** | 38 lessons for beginners (design flow & IPC, stack-up, traces, spacing, vias, footprints and libraries, setting up design rules in the CAD tool, placement and routing strategy, circuit basics, passive components as they really are (ceramic classes and ageing, electrolytic life, tantalum derating, resistor limits and error budget, inductor current ratings, ferrite beads), driving loads (low- and high-side switches, BJT and MOSFET, flyback diodes, relays, motors and PWM), the analog measurement chain from sensor to ADC, clock sources (accuracy in ppm, internal RC, resonator, crystal and packaged oscillator; load capacitors, gain margin, drive level, the 32.768 kHz watch crystal, jitter, layout), impedance, signal integrity, routing high-speed interfaces, field buses (CAN, RS-485 and I²C: topology, termination, fail-safe biasing, ground differences and isolation), PCB antennas & NFC coils, power architecture (rail list and power budget, LDO or switching regulator per rail, sequencing and reset, inrush and hot plugging, the input protection chain, hold-up), PDN, thermal, power-supply layout, battery-powered and low-power design (energy budget, choosing a cell, internal resistance and pulse current, regulator quiescent current, sleep leakage, Li-ion charging rules, measuring microamps), grounding and return paths, EMI (sources of noise, coupling paths, how much a loop and a cable radiate), EMC (standards, limits, tests, designing to comply, pre-compliance), ESD & protection, USB-C (the pins of the connector, source and sink roles, the Rp and Rd resistors on the CC pins, up to 3 A at 5 V, USB Power Delivery, protecting VBUS and CC), schematic review, DFM, mechanical integration (outline and 3D model exchange, fabrication tolerances and the tolerance chain, mounting holes, thermal expansion, board flex and capacitor cracks, the enclosure), design for assembly and test, measuring correctly with an oscilloscope and probes (bandwidth and rise time, probe loading and compensation, the ground lead, ripple measurement, the ground clip and safety), board bring-up, a complete example project from requirements to bring-up, a first look at HDI, flex, derating and safety distances, a gallery of ten common layout mistakes drawn next to their fix, glossary) with worked examples that open the calculators, quizzes, figures and progress tracking. |
| PCB & IPC | **Trace width & current** | IPC-2152 baseline-chart fit with copper, board-thickness and plane modifiers; IPC-2221. Solves width, current or temperature rise; etch factor, plating, current density, AC resistance; DC losses; side-by-side comparison. |
| | **Conductor spacing** | IPC-2221 Table 6-1 in both revisions: IPC-2221C (2023; B1–B5, A6–A8; the default) and IPC-2221B (B1–B4, A5–A7), with the value of the other revision next to each result. > 500 V rule, inverse (spacing → voltage), mains-safety warning. Links made for the old table keep their category. |
| | **Via** | DC resistance, IPC-2221 current capacity, thermal resistance, parallel vias, Johnson L/C, impedance and rise-time degradation. |
| | **Pad & annular ring** | IPC-2221 land = a + 2b + c, IPC-2222 lead-to-hole rules, IPC-6012 class checks. |
| | **IPC-7351 land pattern** | Z, G and X of a surface-mount land pattern from the min/max dimensions of the part, the toe, heel and side fillet goals of five terminal families at density levels A/B/C, and the fabrication and placement tolerances (root-sum-square). Land size, centre spacing, courtyard and the fillet left at the extreme parts. With its defaults it gives the KiCad library's 0603 resistor and SOIC-8 footprints. |
| | **Embedded resistor** | Resistance of a buried thin-film resistor from the sheet resistance and the drawn length and width (R = R<sub>s</sub>·L/W, number of squares), or the length for a target value; worst-case and root-sum-square tolerance window from the sheet-resistance and dimensional tolerances, and which of them dominates; power density against the supplier's limit; resistance after a temperature change (TCR); to-scale drawing divided into its squares. |
| | **Panel yield** | Boards per panel at 0° and 90° from panel size, rails, gap and board-to-rail spacing; used area, the leftover strips and how little the board must shrink for one more column or row; panels needed for an order with a yield; to-scale drawing. |
| | **Stencil area ratio** | Area ratio and aspect ratio of a rectangular or round paste aperture against editable limits (IPC-7525 guideline values), paste volume, the thickest foil that still releases and the same aperture in the common foil thicknesses, aperture-to-pad ratio, five-particle rule for the paste type; top view and cross-section. |
| | **Fusing current** | Onderdonk (adiabatic) and Preece; trace or via; I²t. |
| | **IPC rules reference** | Classes, producibility levels, annular ring, plating, defects, copper thickness, bow & twist, dielectric. |
| | **Fabrication notes generator** | Asks what the Gerber files do not say (class, material, copper, finish, mask and legend, holes and via protection, controlled impedance, outline, test, marking, data format) and writes the numbered notes for the fabrication drawing in English or Turkish, with a list of things still to settle; copy or download as text. |
| | **Layer stack-up** | 2–10 layers from generic and published fabricator stack-ups (JLCPCB, PCBWay); total thickness vs target, symmetry, reference planes, impedance and target widths per signal layer, to-scale cross-section. |
| | **Fab capability check** | JLCPCB, PCBWay, Eurocircuits and a generic IPC Level B preset; trace, via, pad, fan-out, spacing and stack-up pages check the design against the chosen fab's minimums. |
| Signal integrity | **Impedance** | Hammerstad–Jensen microstrip, Wheeler stripline, asymmetric stripline, embedded microstrip, CPWG, differential pairs (AN-905); synthesis (target Z → width), loss, delay; IPC-2141 comparison. Tolerance analysis: how much trace width (etching), dielectric thickness, εr and copper thickness move the impedance, each one's share, exact worst case and RSS, checked against the target window. |
| | **Interface design rules** | USB 2.0/3.x, PCIe Gen1–5, SATA, HDMI, MIPI D-PHY, LVDS, Ethernet (MDI, RGMII), DDR3/4/5, CAN, RS-485, I²C/SPI: impedance, skew and group matching, vias, reference planes, AC caps, termination — each value with its source (standards and vendor layout guides); skew ⇄ length converter; opens the impedance calculator with the target. |
| | **SI basics** | Bandwidth, knee frequency, critical length, wavelength, skin depth, skew. |
| | **Termination and timing budget** | Does the trace need termination (one-way delay against t<sub>r</sub>/6); series, parallel (to ground or V<sub>TT</sub>), Thévenin and AC termination with E-series values, reflection coefficient, logic levels at the receiver, driver current and power (exact RC solution for the AC case); setup and hold margin of a synchronous link for common-clock and returned-data (SPI read) clocking, same or opposite capture edge, highest clock frequency, with a timing diagram. |
| | **Differential via** | Differential impedance and effective dielectric constant of a via pair from drill diameter, via pitch and the plane opening (round, oval per via, or one shared oval), with the laminate's in-plane anisotropy: twin-rod inductance and elliptic-coax capacitance after Simonovich, Bogatin and Cao (IEEE Trans. CPMT, 2011), the equations Saturn PCB Toolkit uses. Shown next to the twin-rod limit a board with few planes moves towards; check against a target, the opening that would meet it, delay, stub resonance and the stub-length rule; to-scale top view. Reproduces the paper's table and its worked example. |
| | **Crosstalk** | Johnson / Brooks NEXT estimate, stripline, length factor, 3W rule, required gap. |
| Power & thermal | **Power path voltage drop** | A list of the elements the supply current passes (traces, pours, vias, connector contacts, fuse or MOSFET, cable; feed and return): resistance, drop and loss of each and of the whole path, voltage at the load, drop budget, IPC-2152 temperature rise of traces and IPC-2221 via capacity, drawn as the voltage along the path. |
| | **Power tree and budget** | Source → regulators (LDO, buck, boost, buck-boost, load switch) → loads: current, loss, efficiency and junction temperature of every regulator in a typical and a worst-case scenario, warnings (dropout, overload, wrong topology), a drawing of the tree. |
| | **PDN & decoupling** | Target impedance, bulk capacitance, R-L-C capacitor bank impedance plot, plane capacitance. |
| | **Thermal** | Junction temperature, θ chain, required heatsink, LDO dissipation. |
| | **Thermal via array and copper area** | Exposed-pad parts: via array in parallel with the laminate, copper area as an annular fin (exact Bessel solution, heat-transfer coefficient as input), junction temperature and the copper area needed; cross-section with the θ chain. |
| | **Routing between pads** | Traces between BGA/connector pads, diagonal channel, dog-bone via size. |
| Signal integrity (more) | **Reflection & VSWR**, **RF attenuator** (Pi/T/bridged-T with standard values) | — |
| RF & antennas | **Planar spiral inductor** | Mohan 1999 (square, hex, octagon, circle), to-scale drawing; NFC/RFID/wireless-power resonance: tuning capacitor, skin-effect AC resistance, coil Q, damping resistor for a target Q. |
| | **RF link budget** | Free-space (Friis) or log-distance path loss, EIRP, received power, link margin against a required fade margin, range at the required and at zero margin, receiver sensitivity entered or estimated from bandwidth, noise figure and SNR, first Fresnel zone; level diagram. |
| | **PCB antenna** | Microstrip patch (Balanis transmission-line model: W, L, inset feed for 50 Ω, bandwidth, ground size) and quarter-wave monopole / IFA arm, with to-scale layout drawings. |
| | **Impedance matching** | L (all solutions), π and T networks for complex source and load (Bowick, Pozar), E12/E24 rounding with the resulting return loss, bandwidth sweep, Smith-chart path. |
| | **EMC helpers** | Stitching-via spacing (λ/20), slot resonance and rough shielding, LC / ferrite-bead filter with damping and response plot. Radiated-emission estimate: the maximum field of a cable's common-mode current (as read by a current clamp) or of a current loop on the board (C. R. Paul's expressions, with or without the ground reflection of a test site), compared with the FCC Part 15 or CISPR 32 Class A/B limit at the chosen distance; margin, largest current that passes, validity checks (electrically short, far field). |
| Power (more) | **DC-DC buck/boost** | Inductor, output capacitor, duty, peak current (TI SLVA477/372). |
| | **MOSFET losses** | Conduction with Rds(on)(Tj), gate-charge switching (TI SLUP169), Coss, Qrr, dead time, gate drive; junction temperature with thermal iteration. |
| | **RC snubber** | Parasitic L/C from the ringing frequency with a test capacitor, damping resistor and capacitor, power (Nexperia AN11160, TI). |
| | **Inrush & soft-start** | Hot-plug RLC peak, soft-start current and pass-element energy, gate-capacitor ramp, NTC limiter sizing. |
| | **Cable voltage drop** | Drop, loss and load voltage for copper or aluminium by cross-section or AWG, one way or out and back, with conductor temperature; the smallest standard cross-section and AWG size for an allowed drop; current density for information only (no ampacity ratings). |
| | **Hold-up capacitor** | Capacitance for a hold-up time, or the time a given capacitor provides, for a constant-power (converter) or constant-current load; lowest capacitance after tolerance and ageing, next E6 value, ESR including the loss in it (closed form), usable share of the stored energy; discharge curve. |
| | **Protection part selection** | A datasheet cross-check for the parts at the edge of the board: TVS / ESD diode against an IEC 61000-4-2 contact discharge, an IEC 61000-4-5 surge (2 / 12 / 42 Ω) or a given peak current (clamp voltage from the dynamic resistance against the pin's absolute maximum, stand-off voltage, peak-current rating, connection-inductance overshoot, line loading by the capacitance); fuse (derated rating, pulse I²t with pulse factors, voltage rating, breaking capacity, fault current); resettable PTC fuse (hold and trip current at temperature, drop, tripped-state current); reverse polarity (series Schottky against a P-channel MOSFET: loss, junction temperature, gate drive and zener clamp). |
| | **Battery life** | Duty-cycled sleep/active/burst profile, derating and self-discharge, presets for common cells. |
| Circuit basics | **Ohm's law**, **voltage divider** (incl. regulator feedback and tolerance analysis), **LED resistor**, **RC/RL/LC**, **E-series finder**, **colour & SMD codes**, **series/parallel**, **crystal load & PPM**, **555 timer** | Standard formulas with E-series value selection. |
| | **Crystal oscillator gain margin** | Pierce oscillator start-up check after ST AN2867: critical transconductance, gain margin (or comparison with a datasheet G<sub>m,crit,max</sub>), largest ESR and series resistor that keep the margin, starting value for the series resistor, drive level from a measured voltage; schematic with the values. |
| | **I²C pull-up** | Rp window from bus capacitance and speed mode (NXP UM10204), recommended E-series value, rise curve. |
| | **UART baud rate & error budget** | Divider setting for a clock and a target baud rate, with 16 or 8 samples per bit and an integer or a fractional divider (steps of 1/8 to 1/64): the closest match rather than the rounded divider, the actual rate and its error (Microchip ATmega324PB, ATmega8A and tinyAVR 1-series datasheets, TI TL16C550C). The range of rates the receiver accepts for the frame (Microchip, “Asynchronous Operational Range”) and both directions of the link with the clock tolerance of this end and the total error of the other one, in exact ratios; the standard baud rates in one table with the rows the Microchip tables highlight; one frame drawn with the receiver's sample points. |
| | **CAN bit timing** | Classical CAN: prescaler, time quantum and the four segments of the bit for a clock, a bit rate and a bus length. Every bit time from 8 to 25 quanta is tried with its closest prescaler (TI SPRAC35); Prop_Seg covers the round trip 2 · (bus delay + node delay) (Bosch, “The Configuration of the CAN Bit Timing”; NXP AN1798); the segments are chosen for the largest oscillator tolerance, or for a target sample point; the tolerance is the smallest of the two conditions of the Bosch paper and the 1.58 % the paper gives as the largest possible value, less the bit rate error. Configurations that give the bit rate exactly rank first. Segment limits as an option: Prop_Seg and Phase_Seg1 up to 8 tq each (the ranges the sources tabulate), or their sum TSEG1 up to 16 tq as controllers with the two-byte register layout are programmed, which lets Prop_Seg cover long buses. Sample point, SJW, the two register bytes of the classic layout, a clock-tolerance check, a table of every bit time with the reason for those that do not work, and the bit drawn to scale with the propagation time under Prop_Seg. The data phase of CAN FD is not covered. |
| | **Transistor switch** | BJT base resistor with forced β; MOSFET gate drive, Rds(on) loss, turn-on time, gate pull-down; flyback diode. |
| | **Op-amp & active filter** | Inverting / non-inverting / difference gain with GBW bandwidth; unity-gain Sallen-Key low/high-pass (Butterworth, Bessel, Chebyshev) with standard values and GBW effect. |
| | **Comparator hysteresis & UVLO divider** | Resistors for wanted thresholds, or the thresholds of given resistors: inverting and non-inverting comparator with a push-pull or open-drain output (TI TIDU020A, SNOA997A, SBOA313A), and a divider on an EN/UVLO pin with fixed thresholds or with a hysteresis current (TI TPS54360 datasheet). Nearest E-series values and the thresholds they actually give, worst case over every corner of resistor, reference and (for a pin with a hysteresis current) pin-current tolerance, pin voltage at the highest input voltage against the pin's absolute maximum; schematic with the values and the hysteresis loop. |
| | **NTC thermistor** | Beta and Steinhart–Hart (incl. three-point fit), divider design, ADC resolution in °C/LSB, self-heating. |
| | **Current-sense shunt** | Shunt value, power and derating, ADC resolution, error budget (tolerance, TCR, gain, offset). |
| | **ADC resolution** | LSB, quantisation noise, ideal SNR, ENOB, averaging gain, input scaling. |
| Tools | **KiCad rule export** | A KiCad custom design rules file (`.kicad_dru`) from fabricator minimums (presets from the app's fabricator data) and up to four net classes: track widths per layer, holes, annular rings, hole-to-hole, board edge, differential pair width, gap, uncoupled length and skew, following the KiCad 8, 9 and 10 manuals. Clearances are deliberately left out of the file, with a list of the values to enter in Board Setup by hand. |
| | **Screws and drills** | Mounting hole for a metric screw (ISO 273 fine, medium and coarse series) with the diameter of the head, washer or nut that sits on the board, the keep-out circle and the bearing ring; clearance hole for inch (UNC/UNF) screws from the major diameter and a chosen clearance; the nearest drill below and above a diameter in metric, fractional-inch and number/letter gauge sizes; to-scale top view. |
| | **Unit converter** | Length, copper weight, temperature, dBm/W/V, dB, AWG, complex numbers (rectangular ↔ polar, with conjugate and reciprocal). |

See [docs/karsilastirma.md](docs/karsilastirma.md) for a comparison with Saturn PCB Toolkit, KiCad, Sierra Circuits, Polar, Rogers and others.

Every result shows its formula, sources and validity warnings. Every calculator shows the **calculation step by step** right under the result: the formula in symbols, the same formula with your numbers, and the value it gives, set as real mathematics (native MathML, no library); pointing at a symbol marks the input it comes from. Under the steps, 29 calculators answer **"where does this formula come from?"**: the law or measurement behind the main formula, the step that leads to it, and where it stops being valid. 27 calculators can **plot one output against one input** over a range, with the current operating point marked, to show how sensitive a result is; the chart opens larger like a diagram. Under a result, **next-step cards** open the calculator the value is usually taken to next with the values already filled in (trace width → fusing current, DC-DC → MOSFET losses, inrush → fuse pulse check, crystal → oscillator gain margin, …). Most calculators draw a live schematic or to-scale cross-section that follows the inputs (click or tap it to enlarge). Inputs live in the URL, so any calculation can be shared as a link, copied as a text summary or printed as a report. Tools can be starred as favourites, and a calculation can be saved under a name and a project and reopened later (kept in the browser; export and import as a JSON file). The saved calculations of a project open as one printable **design report**: project details, a table of contents and, for every calculation, its inputs, result, diagram and calculation steps. `Ctrl K` searches the calculators, the text of every lesson, the glossary terms and the saved calculations. Turkish/English UI, light/dark theme, mm/mil preference, mobile layout. After the first visit the whole app works offline (service worker, network first; installable as a PWA). Numbers are shown without thousands separators, so "3950" is never mistaken for 3.95.

See [docs/muhendislik-analizi.md](docs/muhendislik-analizi.md) for the engineering review: what was wrong in earlier versions, the methods used now, how they were validated, and known limitations.

> Results are engineering estimates. For critical designs, rely on the official IPC standards and your fabricator's rules.

## Project layout

```
index.html              App shell (no build step)
sw.js                   Service worker: network first, cache as offline fallback
assets/                 Stylesheet, icons and the social preview image
src/app.js              Router (lazy-loads pages), collapsible sidebar, preferences
src/offline.js          Registers sw.js and fills the offline cache in the background
src/saved.js            Favourites and saved calculations (browser storage, JSON export/import)
src/learn/              Learning path: lesson catalogue, Markdown renderer, lessons, figures, full-text search
src/registry.js         Tool catalogue: ids, categories, search keywords
src/engine/             Pure calculation engine (no DOM) — easy to test and reuse
src/pages/              One module per calculator: strings (tr/en), fields, compute, render
src/ui/                 Form framework, calculation steps and formula notation (math.js), formatting, icons, search palette, SVG chart
src/i18n.js             Core Turkish / English strings
tests/cases/            Engine, diagram and integrity tests (shared by Node and the browser runner)
docs/                   Engineering notes
tools/                  Scripts: draw the PNG icons, print a calculator's steps as text (not deployed)
CONTRIBUTING.md         How to report a wrong result and how to add a calculator or lesson
.github/workflows/      Test + deploy to GitHub Pages
```

There is deliberately **no build step and no runtime dependency**: the site is plain HTML, CSS and native ES modules.

## Run locally

ES modules must be served over HTTP (opening `index.html` from disk will not work):

```sh
npm start                 # npx http-server on http://localhost:8080
# or
python -m http.server 8080
```

## Tests

```sh
npm test                  # Node ≥ 18, no dependencies
```

Or open `/tests/` in the browser. Besides the engine values, `tests/cases/diagrams.js` renders every calculator diagram (defaults and every mode) and every lesson figure in Turkish and English, and fails on NaN, a thrown error, or a locale-formatted number (Turkish decimal comma) in SVG geometry. `tests/cases/integrity.js` checks the catalogue: every tool and lesson has names in both languages, Turkish and English define the same keys, every lesson button opens a calculator with parameters that exist, and every default result cites a source. `tests/cases/math.js` checks the formula notation and that every calculator renders complete calculation steps (no missing value) in every mode and both languages; `tests/cases/arith.js` evaluates the numbers of every step independently of the engine and fails when they do not give the result shown, so a formula written in a page cannot drift from the one the engine uses; `tests/cases/tolerance.js` checks the impedance tolerance analysis against direct recalculations. `tests/cases/search.js` checks the lesson search (every indexed section is a real anchor on the page) and the validation of saved and imported calculations. CI runs the tests on every push and pull request; the site is only deployed when they pass.

## Adding a calculator

1. `src/engine/<name>.js` — pure functions with JSDoc, units in the names (`widthMm`, `currentA`).
2. `tests/cases/<area>.js` — reference values computed by hand, with the arithmetic in a comment.
3. `src/pages/<name>.js` — `export default { id, strings: { tr, en }, sections, compute, render, diagram? }`; draw diagrams with `src/ui/svg.js` (plain numbers in geometry, display formatters only in labels); see `src/pages/spacing.js` and the field reference at the top of `src/ui/calculator.js`.
4. Register it in `src/registry.js` and add `tool_<id>` / `tool_<id>_desc` to `src/i18n.js`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the ground rules (cited sources, no copyrighted material, both languages) and for adding a lesson.

## Deploy

GitHub Pages via Actions (**Settings → Pages → Source: GitHub Actions**). Every push to `main` runs the tests, then deploys. Hash routing and relative paths make it work under `/<repo>/` without configuration. Cloudflare Pages also works (no build command, output directory `/`).

---

## Türkçe

Umay PCB Toolkit; IPC kurallarına dayalı PCB hesaplarını (iz genişliği/akım, iletken aralığı, via, pad ve halka, eritme akımı, IPC kural özeti), sinyal bütünlüğü (empedans, temel SI, karışma), güç ve termal (PDN, bağlantı sıcaklığı) ve temel devre araçlarını tarayıcıda sunan açık kaynak bir araçtır. Her sonuçla formülü, kaynağı ve geçerlilik uyarıları gösterilir; girdiler bağlantıda saklanır, özet olarak kopyalanabilir veya rapor olarak yazdırılabilir. Araçlar sık kullanılanlara eklenebilir, hesaplar adıyla ve projesiyle kaydedilebilir; arama (`Ctrl K`) hesaplayıcıların yanında ders metinlerini ve sözlük terimlerini de tarar.

Yanlış bir sonuç bildirmek ya da katkıda bulunmak için: [CONTRIBUTING.md](CONTRIBUTING.md).

Hesap mantığının denetimi, eski sürümlerdeki hatalar ve kullanılan yöntemler için: [docs/muhendislik-analizi.md](docs/muhendislik-analizi.md).

## License

[MIT](LICENSE)
