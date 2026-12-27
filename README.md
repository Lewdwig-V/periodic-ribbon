# periodic-ribbon

The periodic table as one unbroken 3D ribbon. Each s, p, d and f block is a loop, and every loop is tangent to the same vertical spine, so atomic number runs continuously and groups stack vertically.

**[Open the live version](https://lewdwig-v.github.io/periodic-ribbon/)**

[![The ribbon with neodymium selected, tiles shaded by chemical similarity](docs/screenshot.png)](https://lewdwig-v.github.io/periodic-ribbon/)

## Running it

Use the [live version](https://lewdwig-v.github.io/periodic-ribbon/), or download [`index.html`](index.html) ("Download raw file" on GitHub) and open your copy in a browser. It is one file with no build step or runtime dependencies (the web font is optional). It needs WebGL.

## How to read it

- **Path:** start at H, at the top, and follow the ribbon down in atomic-number order to Og.
- **Layout:** pick one of the seven from the menu above the ribbon, or step through them with the arrows. The sections beside or below it each control one thing, and say what they affect.
- **Families:** with colours set to Column, tapping a tile highlights the elements stacked in line with it. Which elements those are depends on the layout.
- **Colour:** red is the s block, blue is p, yellow is d and magenta is f. Darker tiles are the inside of the ribbon, seen on the far side of a loop.
- **Shading:** in Similarity and Pettifor views, stronger colour means closer to the selected element, which has a solid outline. The element it is being compared with has a dashed one. In Property view, one blue scale replaces the block colours. Hatched tiles have no usable data.
- **Dot beside the atomic number:** the element's accepted ground state differs from idealised filling.
- **Dotted outline:** ribbon that carries no element.

## Geometry

- **Loop size is block capacity.** Tiles have equal width *w*, so a block of 2(2l+1) tiles closes into a loop of radius (2l+1)w/π: ratios 1:3:5:7.
- **One shared tangent.** Loops meet the spine with the same heading, so any block can follow any other without a kink in plan. The ribbon's slope can still change between blocks.
- **Paired lobes.** s and d curl one way, p and f the other, so at most two loops nest. The cost is that the two sides read in opposite directions.
- **Pitch.** By default each block drops H/4. Ribbon height must stay under H/4, or turns collide where a four-block period crosses the spine.

Six other layouts are included for comparison. Tiles readable out of 118, with H = 2.8 and height = 0.6 tile widths:

| Layout | Best angle | Average over a turn, camera 26° up | Stacked similarity |
|---|---|---|---|
| Paired lobes | 83 | 59 | 85 |
| Three lobes | 68 | 57 | 86 |
| Four lobes | 72 | 56 | 85 |
| All loops on one side | 61 | 48 | 85 |
| Concentric | 65 | 38 | 85 |
| Schaltenbrand 1920 | 59 | 46 | 86 |
| Crookes 1898 | 104 | 55 | 67 |

![The three-lobe layout on the left and the four-lobe layout on the right](docs/lobes.png)

*Three lobes (left) and four (right). Both work like a cloverleaf junction: every lobe touches a small central ring, so the ribbon can run round the ring to any lobe without a kink. The dotted stretches are the ring.*

- **Three lobes** are the main group, transition metals and f block. The s block joins p in a loop of eight, so each noble gas runs straight into the next alkali metal, and H and He sit over F and Ne. Loop size no longer equals block capacity.
- **Four lobes** give each block its own lobe. The s tiles are twice as wide so that they stay readable.

![The Crookes layout at its best angle](docs/crookes.png)

*The Crookes layout at its best angle. The ribbon traces a figure-eight, seven elements to a lobe. Noble gases sit alone where it crosses itself, and the long diagonals carry triads such as Fe, Co, Ni. The dotted arcs at lower left are blanks that keep Hf and Rf in the right column.*

"Stacked similarity" is the average Similarity score, described below, of elements directly above one another, at even balance. Chance would be 50. "Readable" means the tile's central area is unblocked and it faces within about 70° of the camera, from inside or outside the loop.

## Highlighting

- **Column:** same block, same position in it.
- **Similarity:** distance over three axes, balanced by dragging a dot in a triangle. *Bonding* is valence (signed electron count from the nearest closed shell) and common oxidation states. *Electron hold* is Pauling electronegativity and first ionisation energy. *Size* is ionic radius, compared by ratio. The triangle works like a colour gamut chart: each corner is one axis, the white point is an even balance, and the dot shows the closest element for that mix. Lines mark where the closest element changes.
- **Pettifor:** distance along [Pettifor's chemical scale](https://doi.org/10.1016/0038-1098(84)90765-8) (1984), elements 1 to 103. He ordered the elements empirically so that AB compounds with the same crystal structure group together.
- **Property:** electronegativity, ionic radius, ionisation energy or highest common oxidation state, coloured by rank so that small trends such as the lanthanide contraction stay visible.

Similarity and Pettifor scores are percentiles: 88 means closer than 88% of all comparable pairs. Shading exaggerates the top of that scale so close matches stand out.

"Compare two elements" shows both scores for any pair, the values behind them and which gaps account for the result. Where they differ by 30 or more, a note says why.

Similarity and Pettifor answer different questions, and neither is the reference for the other. Similarity asks whether two atoms are alike in themselves. Pettifor asks whether they form compounds with the same structures. F and Cl score 58 on the first and 95 on the second: the atoms differ a good deal, but they do similar jobs in crystals.

With a tile selected, "Best angle" guarantees that tile is readable where any angle allows it, then shows as many of its closest elements as it can.

## What Pettifor's line separates

A single line gives each element only two immediate neighbours, so it has to separate some similar pairs. The ring under "Pettifor's line" shows which.

![Pettifor's line as an open ring, with the link from rubidium to thallium highlighted](docs/ring.png)

- The line is bent into a circle and left open between its ends, He and H. They are 102 steps apart, so they shouldn't look like neighbours.
- Each link joins a close pair by running along the line, never across the opening. Its length and depth both grow with every step. Straight chords can't do that: they get shorter again past halfway round.
- A link has no direction, so A to B and B to A are the same.
- Dark links span more than 25 steps.

By default the links are the strongest 15% of the same-charge substitutions used by the benchmark below: 91 pairs, of which 16 are long. Many are well-known chemistry, such as Tl⁺ standing in for the alkali metals, Ba/Pb and Li/Ag. The links can also come from Similarity, using the closest 5% of pairs at the current balance.

## Limits

- The ribbon follows idealised Madelung filling. The 20 elements whose accepted ground states differ are marked with a dot.
- In the layouts with a separate s loop, helium sits over beryllium. The three-lobe and Schaltenbrand layouts put it over neon instead. Lutetium sits under yttrium wherever the f loop holds La to Yb.
- Similarity scores are a ranking, not a measurement. The scale factors, the even balance and the list of common oxidation states are judgement calls, checked in the next section. They sit in `parts`, `val` and `S.w` in `index.html`.
- Ionic radii are compared at the charges two elements share. If they share none, each uses its usual charge (`CHARGE` in `tools/build_table.py`), so an anion can end up measured against a cation.
- Electronegativity and ionisation energy are near-duplicates (r = 0.91 over the 82 elements with full data), so they share a weight. Full Mahalanobis whitening was rejected: it would scale their small residual difference up to the same importance as everything else.
- Two kinds of odd result come from the data, not the chemistry. N/P scores 23 mostly because N³⁺ and N⁵⁺ have tiny, notional radii. Hydrogen and astatine have no radius in the source, so a typical size gap is filled in, which is partly why hydrogen comes out as carbon's closest match.
- Elements past 103 are left unknown, because too little has been measured.

## Checking the scores

`tools/benchmark.py` compares Similarity with how readily elements replace each other in real crystals, using substitution strengths mined from the ICSD by [Hautier et al. (2011)](https://doi.org/10.1021/ic102031h) and shipped with pymatgen. On 607 pairs of same-charge ions:

| Score | Rank correlation |
|---|---|
| Similarity, even balance | 0.58 |
| Similarity, radii compared by difference | 0.51 |
| Pettifor | 0.43 |

Fitting the three weights to this data did not help on held-out elements (0.57 against 0.58), so even balance stays the default. Radii were switched from differences to ratios because of this test, so the 0.58 is not a fully independent check.

Similarity and Pettifor's scale agree moderately: 0.50 over all 4,851 pairs, mostly through the electron hold axis (0.58). They are shown side by side rather than blended, for two reasons. The best blend gave no real gain on held-out elements (0.58 against 0.57), and Pettifor's scale was itself tuned on crystal structures, so crystal data can't judge the blend fairly.

Substitution is one kind of similarity, and a strict one about size: Be/Mg is in its bottom tenth. The benchmark checks the score; it does not define it.

## Development

```sh
node --test                          # geometry, layouts, visibility and similarity
python tools/build_table.py --check  # embedded data matches data/
python tools/benchmark.py            # needs pymatgen and scipy
```

To refresh the data, run `tools/fetch_data.py` and `tools/fetch_links.py` (needs pymatgen), then `tools/build_table.py`.

## Sources and prior art

Element data comes from the [mendeleev](https://github.com/lmmentel/mendeleev) Python package (MIT), version 1.4.0, with overrides for Lu, Ra and No noted in `tools/build_table.py`.

The crystal links come from [Hautier et al. (2011)](https://doi.org/10.1021/ic102031h), as shipped with [pymatgen](https://github.com/materialsproject/pymatgen) (MIT).

Helical tables are old. Both historical layouts here are idealised reconstructions extended to 118 elements, not facsimiles.

- **Schaltenbrand 1920** follows [his figure](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=78): four nested eccentric coils holding 2, 6, 10 and 14 elements, cut by family instead of by orbital. Helium sits over neon. The exact tangencies are ours; his drawing is looser.
- **Crookes 1898** follows [his paper](https://www.scientificamerican.com/article/on-the-position-of-helium-argon-and/) and the [1888 model](https://collection.sciencemuseumgroup.org.uk/objects/co13105/crookes-spiral-periodic-system-model): a figure-eight with seven elements per lobe, and noble gases at the crossing. He left one division at the crossing and spaced heights by atomic weight. Here the crossing is three tiles wide, so the transition triads fit, and height falls equally per step. The placement of hydrogen, the lanthanides, the actinides and the blanks is our extension.
