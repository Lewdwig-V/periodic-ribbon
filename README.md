# Ride the periodic table

All 118 elements on one unbroken 3D ribbon, coiled so that similar ones sit above each other. Take a ride along it like a roller coaster, turn it in your hand, or tap an element to see what it is most like.

**[Open the live version](https://lewdwig-v.github.io/periodic-ribbon/)**

[![The ribbon with neodymium selected, tiles shaded by chemical similarity](docs/screenshot.png)](https://lewdwig-v.github.io/periodic-ribbon/)

## Running it

Use the [live version](https://lewdwig-v.github.io/periodic-ribbon/), or download [`index.html`](index.html) ("Download raw file" on GitHub) and open your copy in a browser. It is one file with no runtime dependencies (the web font is optional). It needs WebGL.

## How to read it

- **Path:** start at H, at the top, and follow the ribbon down in atomic-number order to Og.
- **Layout:** pick one of the seven from the menu above the ribbon, or step through them with the arrows. Each is named by its shape, and its caption starts with what it shows best. "What is it like?" compares elements, and the specialist parts are together under "For chemists".
- **Colours:** the "Colour by" menu under the ribbon is the only thing that changes how it is coloured. The "Colours" section says what the colours mean and holds their settings, if they have any. The flat table always has the ribbon's colours.
- **Moving it:** drag or use the arrow keys to turn the ribbon. Hold Shift, or drag with the right button or two fingers, to move it. Scroll or pinch to zoom.
- **Finding an element:** tap its tile, choose it by name, or tap it in the flat table, which is the usual 18-column one. If its tile is out of sight, the ribbon turns to show it.
- **In sight:** the small map in the corner of the ribbon's frame is the flat table in miniature. Dark cells are the tiles you can see from here. The faint ones face away, or are covered or off the edge. A ring marks the selected element, filled only while it is in sight. The map fades out while the ribbon is behind it.
- **Background:** the grid button in the ribbon's frame chooses what is behind it: the page's own colour with a faint grid, plain light or dark, or one of four tinted grids. It doesn't depend on whether the page is light or dark, and it changes nothing about the ribbon's colours, except what they fade towards.
- **Full screen:** the button with four corners in the ribbon's frame, with a button of its own for the ride. Press it again or Escape to leave. iPhones don't allow it, so the button isn't there.
- **Sharing:** the button with an arrow in the ribbon's frame copies a link to what you see: the layout, the selected element, the colours, the background, the similarity mix and the viewing angle. On a phone or tablet it opens the share menu. During a ride the link starts a ride instead, unless the person who opens it has asked their system for less motion. The ribbon's shape, the zoom and the position aren't in it. The page's address keeps the same things, except the angle and the ride.
- **Families:** coloured by column, as at the start, tapping a tile highlights the elements stacked in line with it. Which elements those are depends on the layout.
- **Blocks:** red is the s block, blue is p, yellow is d and magenta is f. Darker tiles are the inside of the ribbon, seen on the far side of a loop.
- **Shading:** coloured by similarity or by Pettifor's line, stronger colour means closer to the selected element. Coloured by a property, one blue scale replaces the block colours. Hatched tiles have no usable data.
- **Outlines:** a thick outline marks the selected element, and a dashed one the element it is being compared with. Coloured by similarity or by Pettifor's line, a thin outline marks the rest of its eight closest relatives, because brightness alone is hard to judge. Matches under 30% aren't outlined, which at the default balance only affects helium and neon. With one weight turned right up, many elements can tie for eighth place. Then all of them are outlined, unless that is more than half the table: hydrogen has no ionic radius, so by size alone 92 elements tie for closest to it, and none of them is outlined.
- **Brightness is not the raw score.** Coloured by similarity, for an element with a crowd of close relatives, such as lead, the score is cubed so the nearest stand out. For one with few, such as fluorine, the curve eases towards a straight line, or chlorine and bromine would all but vanish. So compare brightness within one selection, and percentages between selections. Pettifor's scale is evenly spaced, so there the score is always cubed. In dark mode, faded yellow tiles look brown, because that is what dark yellow is.
- **Dot beside the atomic number:** the element's accepted ground state differs from idealised filling.
- **Dotted outline:** ribbon that carries no element.

## The ride

"Take a ride", in the introduction and under the ribbon, flies straight to the ribbon and rides it like a roller coaster. Then the show goes on: it orbits, looks straight down, does a dolly zoom that stretches the ribbon into a shaft, falls through the middle, spirals back up past the outside, does a barrel roll and rides again, on a loop of a minute and a half. Each time round it boards somewhere else, taking six hand-picked elements in shuffled order: hydrogen, carbon, iron, erbium, gold and uranium. With an element selected the button reads "Ride from Pb", say, and the ride boards there. Choosing another element by name on the way changes trains. Tapping a tile gets off there: the ride lands with that tile selected and in view.

The ride treats the ribbon's face as the track. It takes the tiny s loops on the outside, since there is no room inside them, and brakes for tight bends. At the far side of a big loop, where there is room, it rolls under the bottom edge to the other face, hanging upside down on the way. In Concentric rings, which don't join, it slides across the gaps. Everybody is off by lawrencium. The train runs whichever way has more track, so anyone boarding beyond about tellurium goes back up the line. All 118 elements can be boarded in every layout at the default proportions, for a ride of 24 to 36 seconds; if you pack the ribbon too tightly for that, it may only visit the tile. The camera is the only thing that moves, and tests fly every layout to check that it misses the ribbon. Layout, colours and selection can be changed while it runs. After 45 seconds on a page nobody has touched it starts itself, like any arcade machine, with the orbit first, unless the device asks for reduced motion.

"Save a picture or video" has three buttons. "Picture" saves what the ribbon's frame shows, even in mid-ride, as a PNG of about 8 megapixels, without the buttons and the map. It works in any browser.

The other two film either the ride, from the selected element, or the whole show, in the current layout, colours and background. The whole show leaves out the background's grid, because thin moving lines take up so much of the file that the ribbon would blur. You get a 720p MP4 at 60 frames a second, kept under Discord's 20 MB limit for free accounts, and it loops without a visible join. Each frame is drawn and encoded in the browser, so none is dropped and nothing is uploaded. It needs a browser that can encode H.264: Chrome, Edge, or Safari 16.4 or later. Firefox may manage it on some desktops.

## Geometry

Each s, p, d and f block is a loop, and every loop is tangent to the same vertical spine, so atomic number runs continuously and groups stack vertically.

- **Loop size is block capacity.** Tiles have equal width *w*, so a block of 2(2l+1) tiles closes into a loop of radius (2l+1)w/π: ratios 1:3:5:7.
- **One shared tangent.** Loops meet the spine with the same heading, so any block can follow any other without a kink in plan. The join is tangent-continuous (G1), not smooth: curvature jumps where loop sizes change, and the ribbon's slope can change between blocks. The clothoid option removes both.
- **Paired lobes.** s and d curl one way, p and f the other, so at most two loops nest. The cost is that the two sides read in opposite directions.
- **Clothoids, optional.** Under "For chemists", "Ribbon shape", Paired lobes and Nested loops can swap circles for loops made of clothoids, the easement curves used on railways and roller coasters. Curvature climbs steadily from zero and returns to zero on every loop, and the slope eases as well, so neither jumps at a join. A single tight spot can't work, because a smooth closed curve needs at least four curvature extremes (the four-vertex theorem), so the loops come out apple-shaped, with their tightest bends 44% tighter than the circle's. Tiles keep their width and column, so the chemistry scores don't change. The cost is readability: the best angle in Paired lobes shows 81 readable tiles instead of 89.
- **Concentric rings.** Centring the loops makes distance from the axis stand for the block: s innermost, then p, d and f. Each block holds four more elements than the last, so the rings are evenly spaced, 2*w*/π apart. The cost is that they never touch, so the ribbon has to jump between them, and the outer rings hide the inner ones.
- **Pitch.** By default each block drops H/4. Ribbon height must stay under H/4, or turns collide where a four-block period crosses the spine.

Six other layouts are included, five of them after historical designs. Tiles readable out of 118, with H = 2.8 and height = 0.6 tile widths:

| Layout | Best angle | Average over a turn, camera 26° up | Stacked similarity | Same, without Bonding |
|---|---|---|---|---|
| Paired lobes | 89 | 71 | 85 | 79 |
| Concentric rings | 80 | 67 | 85 | 79 |
| Figure of eight (Crookes, 1898) | 104 | 76 | 67 | 63 |
| Family coils (Schaltenbrand, 1920) | 80 | 62 | 86 | 80 |
| Nested loops (Janet, 1928) | 68 | 63 | 85 | 79 |
| Four lobes (Janet, 1928) | 79 | 71 | 85 | 79 |
| Three lobes (Mazurs, 1974) | 83 | 70 | 87 | 81 |

![Mazurs' three-lobe layout on the left and Janet's four-lobe layout on the right](docs/lobes.png)

*Mazurs' three lobes (left) and Janet's four (right), given height. Both are built here like a cloverleaf junction: every lobe touches a small central ring, so the ribbon can run round the ring to any lobe without a kink. The dotted stretches are the ring.*

- **Three lobes** has one each for the main group, d block and f block. The s block joins p in a loop of eight, so each noble gas runs straight into the next alkali metal, and H and He sit over F and Ne. Loop size no longer equals block capacity.
- **Four lobes** gives each block its own lobe. The s tiles are twice as wide so that they stay readable.

![The Crookes layout at its best angle](docs/crookes.png)

*The Crookes layout at its best angle. The ribbon traces a figure-eight, seven elements to a lobe. Noble gases sit alone where it crosses itself, and the long diagonals carry triads such as Fe, Co, Ni. The dotted arcs at lower left are blanks that keep Hf and Rf in the right column.*

"Stacked similarity" is the average Similarity score, described below, of elements directly above one another, at even balance. Chance would be 50. It is partly circular, because the Bonding axis includes outer electrons, which are worked out from an element's place in the table. The last column leaves that axis out. "Readable" means at least three quarters of the tile's symbol is unblocked and it faces within about 73° of the camera, from inside or outside the loop. Those limits were set by reading three pictures by eye, and agree with that to within two tiles in each. "Best angle" isn't quite the angle with the most readable tiles: tiles in plain view count double, because chasing the last few slivers makes for a crowded view.

## Highlighting

The "Colour by" menu has ten choices: Column, Similarity, and for chemists Pettifor's line and seven properties. The first three are about the selected element, so the menu names it: "Similarity to gold". Selecting another element never changes the choice.

- **Column:** same block, same position in it.
- **Similarity:** distance over three axes, balanced by dragging a dot in a triangle. That is in the "Colours" section, once the ribbon is coloured by similarity to an element that has scores. *Bonding* is outer electrons (counted from the nearest closed shell, so bismuth is 3 short of full) and common oxidation states. *Electron hold* is Pauling electronegativity and first ionisation energy. *Size* is ionic radius, compared by ratio. The triangle works like a colour gamut chart: each corner is one axis, the white point is an even balance, and the dot shows the closest element for that mix. Lines mark where the closest element changes.
- **Pettifor's line:** distance along [Pettifor's chemical scale](https://doi.org/10.1016/0038-1098(84)90765-8) (1984), elements 1 to 103. He ordered the elements empirically so that AB compounds with the same crystal structure group together.
- **A property:** electronegativity, ionic radius, growth from above, ionisation energy, polarisability, s–p gap or highest common oxidation state, coloured by rank so that small trends stay visible.

Similarity and Pettifor scores are percentiles: 88 means closer than 88% of all comparable pairs. Shading exaggerates the top of that scale so close matches stand out.

"What is it like?" lists the eight elements closest to the selected one, and compares it with any other: both scores, with Pettifor's as a second opinion, the values behind them and which gaps account for the result. Where the scores differ by 30 or more, a note says why. Elements that usually carry different charges score lower on Similarity, even close relatives: silver isn't among gold's closest eight.

Similarity and Pettifor answer different questions, and neither is the reference for the other. Similarity asks whether two atoms are alike in themselves. Pettifor asks whether they form compounds with the same structures. F and Cl score 58 on the first and 95 on the second: the atoms differ a good deal, but they do similar jobs in crystals.

With a tile selected, "Best angle" guarantees that tile is readable where any angle allows it, then shows as many of its closest elements as it can.

Concentric rings also has a "Top view", which looks straight down on its plan. Only the uppermost turn of each loop shows from there, and labels can't be read.

## The lanthanide contraction

*Growth from above*, one of the properties to colour by, compares each ion's radius with the element one period up in the same block, at the charges they share. The 5d row turns pale straight after the f loop, with nothing tuned to make it happen:

| Step | Average growth | Without group 3 |
|---|---|---|
| 3d to 4d | 20% | 20% |
| 4d to 5d | 0.2% | 0.8% |

Each average covers nine pairs. Group 3 is shown separately because the result there depends on whether Lu or La sits under Y. Gold is blank: its common charge here is +3 and silver's is +1, so there is no like-for-like comparison.

The contraction is only part of what makes period 6 odd. Gold's colour, mercury's low melting point and lead's inert pair are mostly put down to relativity, which also accounts for roughly 10 to 30% of the contraction itself ([Laerdahl et al., 1998](https://doi.org/10.1063/1.477686)). The *s–p gap* colour shows that side. In NIST's tables, the gap for [lead](https://math.nist.gov/DFTdata/atomdata/tables/82Pb.html) is 5.9 eV without relativity and 8.6 eV with it. For [tin](https://math.nist.gov/DFTdata/atomdata/tables/50Sn.html) it is 6.1 and 6.9.

## Pettifor's line

In 1984 David Pettifor put the elements in a single line, so that neighbours tend to form compounds with the same crystal structure. It starts at helium, runs through the metals and ends at hydrogen. "How alike are these two?" becomes a simple count of the steps between them.

But can one line keep all similar elements together? Each element has only two immediate neighbours, so some similar pairs have to end up apart. The ring under "Pettifor's line" shows which.

![Pettifor's line as an open ring, with the link from rubidium to thallium highlighted](docs/ring.png)

- **The ring is the line**, bent round and left open between its two ends.
- **Each link joins two elements that are alike.** A short link means the line keeps them close. A long, bold one means it pulls them more than 25 steps apart.
- **You choose what counts as alike.** "Crystals" takes the 91 pairs that swap most readily in real crystals, the strongest 15% of the same-charge substitutions used by the benchmark below. "Our score" takes the closest 5% of pairs by Similarity, at the current balance.

By the crystal pairs, the line does well: it keeps 75 of the 91 within 25 steps, and 53 of those within 5. The 16 it separates show what a single line can't express. Thallium sits beside indium, from its own group. But as Tl⁺ it also stands in for the alkali metals, and rubidium, highlighted above, is 69 steps away. One place on a line can't show both. Ba/Pb and Li/Ag are other well-known pairs that it separates.

Links follow the line and never cross the opening, because helium and hydrogen are 102 steps apart and shouldn't look like neighbours. A link gets longer and deeper with every step. Straight chords can't do that: they get shorter again past halfway round. Links have no direction, so A to B and B to A are the same.

## Limits

- The ribbon follows idealised Madelung filling. The 20 elements whose accepted ground states differ are marked with a dot, and their accepted one is given first. Lawrencium's is calculated, not measured.
- In the layouts with a separate s loop, helium sits over beryllium. The Crookes, Schaltenbrand and Mazurs layouts group it with the other noble gases. Lutetium sits under yttrium wherever the f loop holds La to Yb; the Schaltenbrand and Crookes layouts put lanthanum there instead. Neither choice is meant as a ruling on group 3.
- Similarity scores are a ranking, not a measurement. The scale factors, the even balance and the list of common oxidation states are judgement calls, checked in the next section. They sit in `parts` (`similarity.js`), `val` (`elements.js`) and `D.w` (`state.js`), all in `src/model`.
- Ionic radii are compared at the charges two elements share. If they share none, each uses its usual charge (`CHARGE` in `tools/build_table.py`), so an anion can end up measured against a cation.
- Electronegativity and ionisation energy are near-duplicates (r = 0.92 over the 82 elements with full data), so they share a weight. Full Mahalanobis whitening was rejected: it would scale their small residual difference up to the same importance as everything else.
- Two kinds of odd result come from the data, not the chemistry. N/P scores 23 mostly because N³⁺ and N⁵⁺ have tiny, notional radii. Hydrogen and astatine have no radius in the source, so a typical size gap is filled in, which is partly why hydrogen comes out as carbon's closest match. In the comparison under "What is it like?", a gap that stands in for a missing value is hatched, and a sentence says why.
- Outer electrons are a signed count from the nearest closed shell, so they jump between groups 10 and 11 (Ni 10, Cu 1). That holds Ni/Cu, Pd/Ag and Pt/Au down to 77, 63 and 75.
- Scores are percentiles over all pairs, and the f block is crowded: 78% of the closest 5% of pairs are two lanthanides or actinides, counting lutetium and lawrencium. A high score means less there than elsewhere.
- Pauling electronegativity has two versions in circulation. This uses the revised values, such as Au 2.54 and W 2.36, not the older ones in the CRC Handbook (2.4 and 1.7). For lead it uses the Pb(II) value, 1.87. The choice makes no real difference to the benchmark.
- Ionic radii are Shannon's effective radii, which are 0.14 Å smaller for cations, and larger for anions, than his crystal radii.
- Pettifor numbers are from his 1984 paper, and all 103 match the order printed in [Glawe et al. (2016)](https://doi.org/10.1088/1367-2630/18/9/093011), table 1. Later versions move yttrium and shift a few transition metals and lanthanides by a place.
- The s–p gap is calculated here, for free atoms: spherically averaged, scalar-relativistic LDA, no spin-orbit splitting. It matches NIST's reference values to 0.03 eV for [tin](https://math.nist.gov/DFTdata/atomdata/tables/50Sn.html) and [lead](https://math.nist.gov/DFTdata/atomdata/tables/82Pb.html) (outermost s to p in the ScRLDA column, which is in hartrees).
- Elements past 103 are left unknown, because too little has been measured.

## Checking the scores

`tools/benchmark.py` compares Similarity with how readily elements replace each other in real crystals, using substitution strengths mined from the ICSD by [Hautier et al. (2011)](https://doi.org/10.1021/ic102031h) and shipped with pymatgen. On 607 pairs of same-charge ions:

| Score | Rank correlation |
|---|---|
| Similarity, even balance | 0.58 |
| Similarity, radii compared by difference | 0.52 |
| Pettifor | 0.43 |

Fitting the three weights to this data did not help on held-out elements (0.57 against 0.58), so even balance stays the default. Radii were switched from differences to ratios because of this test, so the 0.58 is not a fully independent check.

Similarity and Pettifor's scale agree moderately: 0.50 over all 4,851 pairs, mostly through the electron hold axis (0.57). They are shown side by side rather than blended, for two reasons. The best blend gave no gain on held-out elements (0.58 for both), and Pettifor's scale was itself tuned on crystal structures, so crystal data can't judge the blend fairly.

Substitution is one kind of similarity, and a strict one about size: Be/Mg is in its bottom tenth. The benchmark checks the score; it does not define it.

## Development

The code is in `src/`, and `index.html` is built from it. Building needs Node.

```sh
npm install                          # once, for esbuild
npm run build                        # src/ to index.html
node --test                          # geometry, layouts, visibility and similarity, then the page itself in Chrome or Edge
python tools/build_table.py --check  # src/model/data.js and elements.csv match data/
python tools/benchmark.py            # needs pymatgen and scipy
```

To refresh the data, run `tools/fetch_data.py`, `tools/fetch_links.py` (needs pymatgen) and `tools/compute_sp_gap.py` (needs PySCF), then `tools/build_table.py` and `npm run build`.

## Sources and prior art

Every element value the page starts from is in [`data/elements.csv`](data/elements.csv). To check one against its source:

| Data | Source | Free to read |
|---|---|---|
| Electronegativity | Pauling scale, revised values | [Table of both versions](https://en.wikipedia.org/wiki/Electronegativities_of_the_elements_(data_page)) |
| Ionic radius, growth from above | [Shannon (1976)](https://doi.org/10.1107/S0567739476001551), effective radii | [Table](https://en.wikipedia.org/wiki/Ionic_radius#Tables) (use the "effective" one) |
| Ionisation energy | NIST Atomic Spectra Database | [Search form](https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html) (enter, say, `Cs I`) |
| Polarisability | Schwerdtfeger and Nagle, 2023 update | [2018 edition](https://digitalcommons.bowdoin.edu/chemistry-faculty-publications/20), so a few values differ |
| s–p gap | Calculated by [`tools/compute_sp_gap.py`](tools/compute_sp_gap.py) | [NIST reference values](https://math.nist.gov/DFTdata/atomdata/tables/82Pb.html) for comparison |
| Common oxidation states | Wikipedia, by way of mendeleev | [List](https://en.wikipedia.org/wiki/Oxidation_state) |
| Pettifor's scale | [Pettifor (1984)](https://doi.org/10.1016/0038-1098(84)90765-8) | [Glawe et al. (2016)](https://doi.org/10.1088/1367-2630/18/9/093011), table 1 |
| Crystal substitutions | [Hautier et al. (2011)](https://doi.org/10.1021/ic102031h) | [Raw data in pymatgen](https://github.com/materialsproject/pymatgen-core/blob/v2026.12.15/src/pymatgen/core/structure_prediction/data/lambda.json) |

Element data comes from the [mendeleev](https://github.com/lmmentel/mendeleev) Python package (MIT), version 1.4.0, with overrides for Ra, No and eleven electronegativities noted in `tools/build_table.py`.

The crystal links come from [Hautier et al. (2011)](https://doi.org/10.1021/ic102031h), as shipped with [pymatgen](https://github.com/materialsproject/pymatgen) (MIT).

There is no new chemistry here, and little new geometry. Winding the elements into a helix goes back to de Chancourtois in 1862, and most of these layouts have a direct ancestor. The versions here are idealised, extended to 118 elements and not facsimiles.

- **Nested loops (Janet, 1928)** follow Charles Janet's [helix on four nested cylinders](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=289), which touch along one line. He drew them lying down; here they stand on end.
- **Four lobes (Janet, 1928)** follows his [flat version of the same idea](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=305), with one lobe per block. Edward Mazurs called it Janet's lemniscate. The height, the central ring and the wider s tiles are ours.
- **Three lobes (Mazurs, 1974)** follows [Mazurs' redrawing of Janet](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=260), with s and p in one loop. Roy Alexander's [3D table](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=21) of 1965 also loops the d and f blocks out from an unbroken main sequence.
- **Family coils (Schaltenbrand, 1920)** follows [his figure](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=78): four nested eccentric coils holding 2, 6, 10 and 14 elements, cut by family instead of by orbital. Helium sits over neon. The exact tangencies are ours; his drawing is looser.
- **Figure of eight (Crookes, 1898)** follows [his paper](https://www.scientificamerican.com/article/on-the-position-of-helium-argon-and/) and the [1888 model](https://collection.sciencemuseumgroup.org.uk/objects/co13105/crookes-spiral-periodic-system-model): a figure-eight with seven elements per lobe, and noble gases at the crossing. He left one division at the crossing and spaced heights by atomic weight. Here the crossing is three tiles wide, so the transition triads fit, and height falls equally per step. The placement of hydrogen, the lanthanides, the actinides and the blanks is our extension.
- **The ride.** We looked for an earlier periodic table you can ride like a roller coaster, and didn't find one. That was a handful of web searches, so tell us if you know better. The nearest relatives are flat: [John D. Clark's chart](https://en.wikipedia.org/wiki/John_Drury_Clark) of 1933, which *Life* magazine redrew in 1949 and which looks a lot like a racetrack, and Mark Lorch's [Underground Map of the Elements](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=611) of 2013.
- **Paired lobes** may well have an ancestor too. We haven't found one, but we haven't searched exhaustively either, so tell us if you know of it.

## Licence

[MIT](LICENSE). The data taken from mendeleev and pymatgen is also MIT; their notices are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
