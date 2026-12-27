# periodic-ribbon

The periodic table as one unbroken 3D ribbon. Each s, p, d and f block is a loop, and every loop is tangent to the same vertical spine, so atomic number runs continuously and groups stack vertically.

![The ribbon with neodymium selected, tiles shaded by chemical similarity](docs/screenshot.png)

Open `index.html` in a browser. It is one file with no build step or runtime dependencies (the web font is optional). It needs WebGL.

## Geometry

- **Loop size is block capacity.** Tiles have equal width *w*, so a block of 2(2l+1) tiles closes into a loop of radius (2l+1)w/π: ratios 1:3:5:7.
- **One shared tangent.** Loops meet the spine with the same heading, so any block can follow any other without a kink in plan. The ribbon's slope can still change between blocks.
- **Paired lobes.** s and d curl one way, p and f the other, so at most two loops nest. The cost is that the two sides read in opposite directions.
- **Pitch.** By default each block drops H/4. Ribbon height must stay under H/4, or turns collide where a four-block period crosses the spine.

Two other layouts are included for comparison. Tiles readable at the best angle, out of 118, with H = 2.8 and height = 0.6 tile widths:

| Layout | Readable |
|---|---|
| Paired lobes | 83 |
| All loops on one side | 61 |
| Concentric | 65 |

"Readable" means the tile's central area is unblocked and it faces within about 70° of the camera, from inside or outside the loop.

## Highlighting

- **Column:** same block, same position in it.
- **Similarity:** weighted distance over valence (signed electron count from the nearest closed shell), Pauling electronegativity, ionic radius, common oxidation states and first ionisation energy.
- **Pettifor:** distance along Pettifor's chemical scale, elements 1 to 103.

With a tile selected, "Best angle" guarantees that tile is readable where any angle allows it, then shows as many of its closest elements as it can.

## Limits

- The ribbon follows idealised Madelung filling. The 20 elements whose accepted ground states differ are marked with a dot.
- Helium sits over beryllium, and lutetium under yttrium. The geometry forces both.
- Similarity scores are a ranking, not a measurement. The scale factors, the falloff and the single charge used for each ionic radius are judgement calls. They sit in `PR`, `val` and `sim` in `index.html`, and `CHARGE` in `tools/build_table.py`.
- Electronegativity, ionic radius and ionisation energy are correlated, so second-row elements are penalised more than once for being small. F/Cl scores 23, against 83 on the Pettifor scale.
- Diagonal relationships such as Li/Mg and Be/Al score weakly, because ionic potential isn't one of the properties.
- Elements past 103 are left unknown.

## Development

```sh
node --test                          # geometry, visibility and similarity
python tools/build_table.py --check  # embedded data matches data/
```

To refresh the data, run `tools/fetch_data.py`, then `tools/build_table.py`.

## Sources and prior art

Element data comes from the [mendeleev](https://github.com/lmmentel/mendeleev) Python package (MIT), version 1.4.0, with overrides for Lu, Ra and No noted in `tools/build_table.py`.

Helical tables are old. Close relatives include William Crookes' [double-spiral model](https://collection.sciencemuseumgroup.org.uk/objects/co13105/crookes-spiral-periodic-system-model) (1888) and Georg Schaltenbrand's [helical table](https://www.meta-synthesis.com/webbook/35_pt/pt_database.php?PT_id=78) (1920), which varied the coil size to fit periods of different lengths.
