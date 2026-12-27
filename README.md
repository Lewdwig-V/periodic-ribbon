# periodic-ribbon

The periodic table as one unbroken 3D ribbon. Each s, p, d and f block is a loop, and every loop is tangent to the same vertical spine, so atomic number runs continuously and groups stack vertically.

![The ribbon with neodymium selected, tiles shaded by chemical similarity](docs/screenshot.png)

Open `index.html` in a browser. It is one file with no build step or runtime dependencies (the web font is optional). It needs WebGL.

## How to read it

- **Path:** start at H, at the top, and follow the ribbon down in atomic-number order to Og.
- **Families:** in Column view, tapping a tile highlights the elements stacked in line with it. Which elements those are depends on the layout.
- **Colour:** red is the s block, blue is p, yellow is d and magenta is f. Darker tiles are the inside of the ribbon, seen on the far side of a loop.
- **Shading:** in Similarity and Pettifor views, stronger colour means closer to the selected element, which has a solid outline. The element it is being compared with has a dashed one. In Property view, one blue scale replaces the block colours. Hatched tiles have no usable data.
- **Dot beside the atomic number:** the element's accepted ground state differs from idealised filling.
- **Dotted outline:** ribbon that carries no element.

## Geometry

- **Loop size is block capacity.** Tiles have equal width *w*, so a block of 2(2l+1) tiles closes into a loop of radius (2l+1)w/π: ratios 1:3:5:7.
- **One shared tangent.** Loops meet the spine with the same heading, so any block can follow any other without a kink in plan. The ribbon's slope can still change between blocks.
- **Paired lobes.** s and d curl one way, p and f the other, so at most two loops nest. The cost is that the two sides read in opposite directions.
- **Pitch.** By default each block drops H/4. Ribbon height must stay under H/4, or turns collide where a four-block period crosses the spine.

Four other layouts are included for comparison. Tiles readable out of 118, with H = 2.8 and height = 0.6 tile widths:

| Layout | Best angle | Average over a turn, camera 26° up | Stacked similarity |
|---|---|---|---|
| Paired lobes | 83 | 59 | 63 |
| All loops on one side | 61 | 48 | 63 |
| Concentric | 65 | 38 | 63 |
| Schaltenbrand 1920 | 59 | 46 | 64 |
| Crookes 1898 | 104 | 55 | 43 |

![The Crookes layout at its best angle](docs/crookes.png)

*The Crookes layout at its best angle. The ribbon traces a figure-eight, seven elements to a lobe. Noble gases sit alone where it crosses itself, and the long diagonals carry triads such as Fe, Co, Ni. The dotted arcs at lower left are blanks that keep Hf and Rf in the right column.*

"Stacked similarity" is how alike elements directly above one another are, out of 100, using the Similarity score below at even balance. Random pairs average 28. "Readable" means the tile's central area is unblocked and it faces within about 70° of the camera, from inside or outside the loop.

## Highlighting

- **Column:** same block, same position in it.
- **Similarity:** distance over three axes, balanced by dragging a dot in a triangle. *Bonding* is valence (signed electron count from the nearest closed shell) and common oxidation states. *Electron hold* is Pauling electronegativity and first ionisation energy. *Size* is ionic radius. The triangle is coloured by which element is closest at each balance.
- **Pettifor:** distance along Pettifor's chemical scale, elements 1 to 103.
- **Property:** electronegativity, ionic radius, ionisation energy or highest common oxidation state, coloured by rank so that small trends such as the lanthanide contraction stay visible.

In Similarity and Pettifor views, picking a second element shows both sets of values and which gaps account for the score.

With a tile selected, "Best angle" guarantees that tile is readable where any angle allows it, then shows as many of its closest elements as it can.

## Limits

- The ribbon follows idealised Madelung filling. The 20 elements whose accepted ground states differ are marked with a dot.
- Helium sits over beryllium, and lutetium under yttrium. The geometry forces both.
- Similarity scores are a ranking, not a measurement. The scale factors, the falloff and the list of common oxidation states are judgement calls. They sit in `parts`, `val` and `alike` in `index.html`.
- Ionic radii are compared at the charges two elements share. If they share none, each uses its usual charge (`CHARGE` in `tools/build_table.py`), so an anion can end up measured against a cation.
- Electronegativity and ionisation energy are near-duplicates (r = 0.91 over the 82 elements with full data), so they share a weight. Full Mahalanobis whitening was rejected: it would scale their small residual difference up to the same importance as everything else.
- Second-row elements still score low against their own columns. F/Cl is 22 at even balance, against 83 on the Pettifor scale.
- Diagonal relationships such as Li/Mg and Be/Al score modestly, because their valences and oxidation states differ, even where their sizes match.
- Elements past 103 are left unknown.

## Development

```sh
node --test                          # geometry, layouts, visibility and similarity
python tools/build_table.py --check  # embedded data matches data/
```

To refresh the data, run `tools/fetch_data.py`, then `tools/build_table.py`.

## Sources and prior art

Element data comes from the [mendeleev](https://github.com/lmmentel/mendeleev) Python package (MIT), version 1.4.0, with overrides for Lu, Ra and No noted in `tools/build_table.py`.

Helical tables are old. Both historical layouts here are idealised reconstructions extended to 118 elements, not facsimiles.

- **Schaltenbrand 1920** follows [his figure](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=78): four nested eccentric coils holding 2, 6, 10 and 14 elements, cut by family instead of by orbital. Helium sits over neon. The exact tangencies are ours; his drawing is looser.
- **Crookes 1898** follows [his paper](https://www.scientificamerican.com/article/on-the-position-of-helium-argon-and/) and the [1888 model](https://collection.sciencemuseumgroup.org.uk/objects/co13105/crookes-spiral-periodic-system-model): a figure-eight with seven elements per lobe, and noble gases at the crossing. He left one division at the crossing and spaced heights by atomic weight. Here the crossing is three tiles wide, so the transition triads fit, and height falls equally per step. The placement of hydrogen, the lanthanides, the actinides and the blanks is our extension.
