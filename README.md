# Ride the periodic table

All 118 elements on one unbroken 3D ribbon, coiled so that similar ones sit above each other. Ride it like a roller coaster, turn it in your hand, or tap an element to see what it's most like.

**[Open the live version](https://lewdwig-v.github.io/periodic-ribbon/)**

[![The ribbon with neodymium selected, tiles shaded by chemical similarity](docs/screenshot.png)](https://lewdwig-v.github.io/periodic-ribbon/)

## Running it

Use the [live version](https://lewdwig-v.github.io/periodic-ribbon/), or download [`index.html`](index.html) ("Download raw file" on GitHub) and open it in a browser. It's one file with nothing to install. All it needs is WebGL.

## How to read it

Start at H, at the top, and follow the ribbon down to Og. The atomic numbers run in order all the way. Red tiles are the s block, blue p, yellow d and magenta f. Darker ones are the inside of the ribbon, seen on the far side of a loop. A dot beside the number means the atom's electrons don't follow the simple filling rule. Dotted ribbon carries no element.

Drag to turn it, and scroll or pinch to zoom. To move it, hold Shift, or drag with the right button or two fingers. Tap a tile to select it, or find it by name or in the flat table. If it's out of sight, the ribbon turns to show it. The little map in the corner shows which tiles you can see from where you are.

There are seven layouts, each named for its shape, and the caption says what each one does best. "Colour by" is the only thing that changes the colours. It starts on Column: tap a tile, and whatever is stacked in line with it lights up.

The buttons in the ribbon's frame also change the background, fill the screen (on an iPhone just the browser's window, because Safari there allows no more) and share. Share gives you a link to what you see, angle included, but not the zoom, the position or the ribbon's proportions. Press it during a ride and the link starts a ride.

## The ride

"Take a ride" puts you on the ribbon like a roller coaster. Select lead first and the button says "Ride from Pb", and that's where you board. Otherwise you get one of six favourites: hydrogen, carbon, iron, erbium, gold or uranium. Pick another element by name on the way and you change trains. Tap a tile and you get off there.

You skim the outside of the tiny s loops, brake for the tight bends, and roll under the ribbon's edge to hang upside down at the far side of the big ones. The rolls start early and wind up slowly, so nobody gets hurt. Concentric rings don't join up, so there you slide across the gaps. The train goes whichever way has more track, and everybody is off by lawrencium. You can board at any of the 118 elements in any layout, for a ride of 24 to 36 seconds, unless you've packed the ribbon too tightly. Tests fly every layout to check that the camera misses the ribbon.

Then the show goes on: an orbit, a look straight down, a dolly zoom that stretches the ribbon into a shaft, a fall through the middle, a spiral back up, a barrel roll, and another ride. It loops every minute and a half. Leave the page alone for 45 seconds and it starts by itself, like any arcade machine, unless your device asks for reduced motion.

"Save a picture or video" keeps a souvenir: an 8-megapixel PNG of what you see, or a film of the ride or the whole show. Films are 720p at 60 frames a second, loop without a visible join, and fit under Discord's 20 MB limit for free accounts. The whole show leaves out the background's grid, because thin moving lines eat up so much of the file that the ribbon blurs. It's all made in your browser, and nothing is uploaded. Pictures work anywhere. Films need Chrome, Edge, or Safari 16.4 or later, though Firefox may manage on some desktops.

## Geometry

Each s, p, d and f block is a loop, and every loop touches the same vertical spine. That keeps the atomic numbers in one run and stacks the groups vertically. All tiles are equally wide, so a loop is as long as its block, and circles of 2(2l+1) tiles of width *w* have a radius of (2l+1)w/π, in the ratios 1:3:5:7. By default each block drops a quarter of the period pitch H, and the ribbon has to be shorter than that, or its turns collide.

Circles all meet the spine heading the same way, so any block can follow any other without a kink. They aren't perfectly smooth, though: the curvature jumps where loop sizes change, and the slope can too. Paired lobes and Nested loops can be drawn with circles or with something smoother, under "For chemists", "Ribbon shape". Paired lobes starts with the smoother kind, because you can read more of it. Nested loops starts with circles, because that's what Janet drew.

The smoother kind began as a joke that got out of hand. Each loop is a stalled dive loop, borrowed from modern roller coasters: you hang upside down over the top before you dive out. Its curvature climbs from zero at the spine and returns to zero there, so nothing jumps. There are two shapes:

- **Teardrops** in Paired lobes, where the ribbon runs straight across the spine at 35° from a loop on one side to a loop on the other, like a figure of eight. We worked the shape out as if the ribbon were track and everything were pulled towards the axis, equally hard at any distance. What the riders feel climbs from nothing to 2.2 g in the pull-up, then lets go, and over the top quarter of the loop they are in free fall.
- **Arches** in Nested loops, where everything is on the same side, so the loops have to lie along the spine. A teardrop can't: a loop that leaves and comes back along the same line has to be as tight in its bottom half as in its top half, whatever the gravity. So the arch has a clothoid pull-up, an upright leg and a round top with a parabola across it, and it's a little taller than it is wide. The price is a pair of bends at the base about 2.4 times as tight as the circle's.

Paired lobes has one snag. s and d share a side, so at three of its 18 joins (1s to 2s, 4s to 3d and 5s to 4d) there's nothing to cross over to. There the ribbon rounds the corner instead, a twentieth of a tile short of the spine. Everywhere else those loops follow the same teardrop as the rest of their block, so the middle of every tile is within about a fiftieth of a tile of the ones above and below it.

On the ride, the train slows as it climbs a loop and is fastest through the spine, and you hang upside down around the top. The chemistry scores stay the same. The best angle in Paired lobes shows 103 readable tiles, against 89 with circles, because one loop's flat side runs on into the next. In Nested loops it shows 74, against 68.

Paired lobes, the layout you start with, curls s and d one way and p and f the other, so at most two loops nest. The price is that the two sides read in opposite directions. Concentric rings centres the loops instead, so distance from the axis tells you the block. Each block holds four more elements than the last, which spaces the rings evenly, 2*w*/π apart. But they never touch, so the ribbon has to jump between them, and the outer ones hide the inner ones.

The other five follow historical designs. Here is how many of the 118 tiles you can read in each of the seven, with the loops each one starts with, H = 2.8 and a ribbon 0.6 tiles high:

| Layout | Best angle | Average over a turn, camera 26° up | Stacked similarity | Same, without Bonding |
|---|---|---|---|---|
| Paired lobes | 103 | 74 | 85 | 79 |
| Concentric rings | 80 | 67 | 85 | 79 |
| Figure of eight (Crookes, 1898) | 104 | 76 | 67 | 63 |
| Family coils (Schaltenbrand, 1920) | 80 | 62 | 86 | 80 |
| Nested loops (Janet, 1928) | 68 | 63 | 85 | 79 |
| Four lobes (Janet, 1928) | 79 | 71 | 85 | 79 |
| Three lobes (Mazurs, 1974) | 83 | 70 | 87 | 81 |

A tile counts as readable if at least three quarters of its symbol is unblocked and it faces within about 73° of the camera, from inside or outside the loop. We set those limits by reading three pictures by eye, and they match our own count to within two tiles in each. "Best angle" prefers tiles in plain view to the last few slivers, so it isn't always the angle with the most readable tiles. If you've selected an element, it makes sure you can read that one first, wherever any angle allows it.

"Stacked similarity" is the average Similarity score, explained below, of elements directly above one another. Chance would be 50. It's partly circular, because the Bonding axis includes outer electrons, which come from an element's place in the table. The last column leaves that axis out.

![Mazurs' three-lobe layout on the left and Janet's four-lobe layout on the right](docs/lobes.png)

*Mazurs' three lobes (left) and Janet's four (right), given height. Both work like a cloverleaf junction: every lobe touches a small central ring, the dotted stretches, so the ribbon can reach any lobe without a kink.*

Three lobes puts s and p together in a loop of eight, so each noble gas runs straight into the next alkali metal, and H and He sit over F and Ne. Four lobes gives each block its own, with the s tiles twice as wide so that you can read them.

![The Crookes layout at its best angle](docs/crookes.png)

*The Crookes layout is a figure of eight, seven elements to a lobe. Noble gases sit alone where it crosses itself, and the long diagonals carry triads such as Fe, Co, Ni. The dotted arcs at lower left are blanks that keep Hf and Rf in the right column.*

## Highlighting

"Colour by" has ten choices. The first three are about the selected element. Column lights up the ones stacked in line with it. Which ones those are depends on the layout.

Similarity measures the distance between two atoms on three axes. *Bonding* is outer electrons (counted from the nearest closed shell, so bismuth is 3 short of full) and common oxidation states. *Electron hold* is Pauling electronegativity and first ionisation energy. *Size* is ionic radius, compared by ratio. You choose the balance by dragging a dot in a triangle: each corner is one axis, the white point is an even mix, and the dot shows the closest element for that mix.

Pettifor's line is distance along [Pettifor's chemical scale](https://doi.org/10.1016/0038-1098(84)90765-8) (1984), which covers elements 1 to 103. It has [its own section](#pettifors-line) below.

The other seven are properties: electronegativity, ionic radius, growth from above, ionisation energy, polarisability, s–p gap and highest common oxidation state. They share one blue scale, coloured by rank so that small trends stay visible.

Similarity and Pettifor scores are percentiles: 88 means closer than 88% of all comparable pairs. Stronger colour means closer, and hatching means there's no usable data. The shading exaggerates the top of the scale, more for some elements than others, so compare shades within one selection and percentages between selections. Thin outlines mark the closest eight, because brightness alone is hard to judge. Matches under 30% don't get one, and if more than half the table ties for eighth place, nobody does. In dark mode, faded yellow looks brown, because that's what dark yellow is.

"What is it like?" lists the closest eight and compares the selected element with any other, the tile with the dashed outline: both scores, the values behind them, and which gaps made the difference. Elements that usually carry different charges score lower on Similarity, even close relatives. Silver isn't among gold's closest eight.

The two scores answer different questions, and neither is the right answer to the other's. Similarity asks whether two atoms are alike in themselves. Pettifor asks whether they form compounds with the same structures. F and Cl score 58 on the first and 95 on the second: quite different atoms, doing similar jobs in crystals.

## The lanthanide contraction

*Growth from above* compares each ion's radius with the element one period up in the same block, at the charges they share. The 5d row turns pale straight after the f loop, with nothing tuned to make it happen:

| Step | Average growth | Without group 3 |
|---|---|---|
| 3d to 4d | 20% | 20% |
| 4d to 5d | 0.2% | 0.8% |

Each average covers nine pairs. Group 3 is shown separately because it depends on whether you put Lu or La under Y. Gold is blank: its common charge here is +3 and silver's is +1, so there's nothing fair to compare.

The contraction is only part of what makes period 6 odd. Gold's colour, mercury's low melting point and lead's inert pair are mostly put down to relativity, which also accounts for roughly 10 to 30% of the contraction itself ([Laerdahl et al., 1998](https://doi.org/10.1063/1.477686)). The *s–p gap* colour shows that side. In NIST's tables, the gap for [lead](https://math.nist.gov/DFTdata/atomdata/tables/82Pb.html) is 5.9 eV without relativity and 8.6 eV with it. For [tin](https://math.nist.gov/DFTdata/atomdata/tables/50Sn.html) it is 6.1 and 6.9.

## Pettifor's line

In 1984 David Pettifor put the elements in a single line, so that neighbours tend to form compounds with the same crystal structure. The order is empirical, not worked out from theory. It starts at helium, runs through the metals and ends at hydrogen. "How alike are these two?" becomes a simple count of the steps between them.

But can one line keep all similar elements together? Each element has only two immediate neighbours, so some similar pairs have to end up apart. The ring under "Pettifor's line" shows which.

![Pettifor's line as an open ring, with the link from rubidium to thallium highlighted](docs/ring.png)

The ring is the line, bent round and left open between its two ends. Each link joins two elements that are alike. A short link means the line keeps them close, and a long, bold one that it pulls them more than 25 steps apart. You choose what counts as alike: "Crystals" takes the 91 pairs that swap most readily in real crystals (the strongest 15% of the same-charge substitutions in the benchmark below), and "Our score" the closest 5% of pairs by Similarity.

By the crystal pairs, the line does well: it keeps 75 of the 91 within 25 steps, and 53 of those within 5. The other 16 show what a single line can't express. Thallium sits beside indium, from its own group. But as Tl⁺ it also stands in for the alkali metals, and rubidium, highlighted above, is 69 steps away. One place on a line can't show both. Ba/Pb and Li/Ag are split up the same way.

Links never cross the opening, because helium and hydrogen are 102 steps apart and shouldn't look like neighbours. They follow the line instead of cutting straight across, because straight chords get shorter again past halfway round.

## Limits

The ribbon follows the idealised (Madelung) filling order. The 20 elements that break it get a dot, and their accepted ground state comes first. Lawrencium's is calculated, not measured. Helium sits over beryllium in the layouts with a separate s loop, and with the other noble gases in Crookes, Schaltenbrand and Mazurs. Lutetium sits under yttrium, except in Schaltenbrand and Crookes, where it's lanthanum. We're not taking sides on group 3.

Similarity is a ranking, not a measurement. The scale factors, the even balance and the list of common oxidation states are judgement calls. To argue with them, see `parts` (`similarity.js`), `val` (`elements.js`) and `D.w` (`state.js`), all in `src/model`. Electronegativity and ionisation energy say nearly the same thing (r = 0.92 over the 82 elements with full data), so they share a weight. Full Mahalanobis whitening would blow up the small difference between them until it mattered as much as everything else, so we left it out. And the f block is crowded: 78% of the closest 5% of pairs are two lanthanides or actinides, counting lutetium and lawrencium, so a high score means less there.

Some odd results come from the data, not the chemistry. N/P scores 23 mostly because N³⁺ and N⁵⁺ have tiny, notional radii. Hydrogen and astatine have no radius in the source, so a typical gap is filled in, which is partly why carbon's closest match is hydrogen. The comparison hatches a gap like that and says why. Outer electrons jump between groups 10 and 11 (Ni 10, Cu 1), which holds Ni/Cu, Pd/Ag and Pt/Au down to 77, 63 and 75. And radii are compared at a charge both elements have, but if there isn't one, each uses its usual charge (`CHARGE` in `tools/build_table.py`), so an anion can end up against a cation.

Sources disagree, so here is what we picked. Electronegativities are the revised Pauling values, such as Au 2.54 and W 2.36, not the older ones in the CRC Handbook (2.4 and 1.7). Lead gets its Pb(II) value, 1.87. None of that makes a real difference to the benchmark. Radii are Shannon's effective ones, which are 0.14 Å smaller for cations, and larger for anions, than his crystal radii. Pettifor's numbers are from his 1984 paper, and all 103 match the order printed in [Glawe et al. (2016)](https://doi.org/10.1088/1367-2630/18/9/093011), table 1. Later versions move yttrium, and shift a few transition metals and lanthanides by a place.

We calculated the s–p gap ourselves, for free atoms: spherically averaged, scalar-relativistic LDA, no spin-orbit splitting. It matches NIST's values for [tin](https://math.nist.gov/DFTdata/atomdata/tables/50Sn.html) and [lead](https://math.nist.gov/DFTdata/atomdata/tables/82Pb.html) to 0.03 eV (outermost s to p in the ScRLDA column, which is in hartrees). Elements past 103 are left unknown, because too little has been measured.

## Checking the scores

`tools/benchmark.py` compares Similarity with how readily elements replace each other in real crystals, using substitution strengths mined from the ICSD by [Hautier et al. (2011)](https://doi.org/10.1021/ic102031h) and shipped with pymatgen. On 607 pairs of same-charge ions:

| Score | Rank correlation |
|---|---|
| Similarity, even balance | 0.58 |
| Similarity, radii compared by difference | 0.52 |
| Pettifor | 0.43 |

Fitting the three weights to this data didn't help on held-out elements (0.57 against 0.58), so even balance stays the default. We did switch radii from differences to ratios because of this test, so the 0.58 isn't a fully independent check.

Similarity and Pettifor's scale agree moderately: 0.50 over all 4,851 pairs, mostly through the electron hold axis (0.57). We show them side by side instead of blending them. The best blend gained nothing on held-out elements (0.58 for both), and Pettifor's scale was itself tuned on crystal structures, so crystal data can't judge the blend fairly.

Substitution is one kind of similarity, and a strict one about size: Be/Mg is in its bottom tenth. The benchmark checks the score. It doesn't define it.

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

Element data comes from the [mendeleev](https://github.com/lmmentel/mendeleev) Python package (MIT), version 1.4.0, with overrides for Ra, No and eleven electronegativities noted in `tools/build_table.py`. The crystal links come from Hautier et al., as shipped with [pymatgen](https://github.com/materialsproject/pymatgen) (MIT).

There is no new chemistry here, and little new geometry. Winding the elements into a helix goes back to de Chancourtois in 1862, and most of these layouts have a direct ancestor. Ours are idealised and extended to 118 elements, not facsimiles.

Charles Janet gets two. Nested loops is his 1928 [helix on four nested cylinders](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=289), which touch along one line; he drew them lying down, and we stood them on end. Four lobes is his [flat version of the same idea](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=305), which Edward Mazurs called Janet's lemniscate. The height, the central ring and the wider s tiles are ours. Three lobes is [Mazurs' own redrawing of Janet](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=260), from 1974. Roy Alexander's [3D table](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=21) of 1965 also loops the d and f blocks out from an unbroken main sequence.

Family coils is from [Schaltenbrand's figure](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=78) of 1920: four nested eccentric coils of 2, 6, 10 and 14 elements, cut by family instead of by orbital, with helium over neon. His drawing is looser; the exact tangencies are ours.

Figure of eight is from [Crookes' 1898 paper](https://www.scientificamerican.com/article/on-the-position-of-helium-argon-and/) and his [1888 model](https://collection.sciencemuseumgroup.org.uk/objects/co13105/crookes-spiral-periodic-system-model). He left one division at the crossing and spaced heights by atomic weight. Ours is three tiles wide there, so that the transition triads fit, and falls equally per step. Where hydrogen, the lanthanides, the actinides and the blanks go is our extension.

We looked for an earlier periodic table you can ride like a roller coaster, and for an ancestor of Paired lobes, and found neither. We didn't search exhaustively, so tell us if you know better. The ride's nearest relatives are flat: [John D. Clark's chart](https://en.wikipedia.org/wiki/John_Drury_Clark) of 1933, which *Life* magazine redrew in 1949 and which looks a lot like a racetrack, and Mark Lorch's [Underground Map of the Elements](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=611) of 2013.

## Licence

[MIT](LICENSE). The data taken from mendeleev and pymatgen is also MIT; their notices are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
