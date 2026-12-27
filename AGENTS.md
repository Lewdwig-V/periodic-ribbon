# AGENTS.md

This file provides guidance to coding agents, such as Claude Code, when working with code in this repository.

A 3D periodic table drawn as one continuous ribbon. The whole app is `index.html`: one file, no build step, no runtime dependencies, WebGL. Open it in a browser to run it. Keep it that way: README promises that a downloaded copy just works.

## Commands

```sh
node --test                                   # everything, about 20 s
node --test test/page.test.mjs                # the page in a real browser: layout, panels, dragging, the ride
node --test --test-name-pattern="valence"     # one test, by name
python tools/build_table.py --check           # embedded data and elements.csv match data/ (stdlib only)
python tools/build_table.py                   # re-embed after changing data/ or the overrides in this script
python tools/benchmark.py                     # Similarity against crystal data; needs pymatgen and scipy
```

Seven of the model tests take nearly all their time. While working on anything but geometry, visibility or the ride, this runs the rest in under a second:

```sh
node --test --test-skip-pattern="boarded|best angle always|attract mode|Best angle reaches|hand-picked|video clips" test/model.test.mjs
```

The tests are independent, so the full suite can also be split by name pattern into concurrent processes, which halves the time (`a boarded ride` alone takes about 8 s).

The page tests drive Chrome or Edge over its debugging port, with software WebGL and no network. They are skipped, and say so, if neither browser is found: set `CHROME` to its path.

There is no linter, package.json or CI. `.prettierrc` holds the code style. The script and styles in `index.html` follow it too, but don't run Prettier on that file: it would rewrite the markup as well.

## How index.html is organised

The single `<script>` has two halves:

1. **Model**, from the top to `self.PT={...}; geom();`. Data, similarity, layouts, geometry, visibility, camera paths and the MP4 writer. No DOM.
2. **Page**, inside `if(self.document&&$('c').getContext){...}`. WebGL, panels, events, video encoding.

`test/model.test.mjs` and `tools/dump_scores.mjs` read `index.html`, take the text between the first `<script>` and `</script>`, and `eval` it with `document` undefined. So:

- Nothing in the model half may touch the DOM when it loads.
- A model function is only testable if it is listed in `self.PT`.
- The page half is tested from outside, by `test/page.test.mjs`. It isn't tested on filming to the end, colour schemes, or Firefox and Safari.
- The page half redeclares a few model names (`ln`, `turn`) with different meanings.

### State and redraw

`S` is all the mutable state, and `D` its defaults. Change `S`, then call the redraw that matches:

- `all()` for anything affecting layout, proportions or weights. It runs `geom()`, `ui()`, `info()`, `mesh()`, `paint()`.
- `info(); mesh(); paint()` for the selection. `near(); mesh(); paint()` for the comparison or property.
- `paint()` for the camera alone.

`geom()` rebuilds `G`, the list of ribbon segments, and writes `g`, `i` and `col` on every tile in `T`. Caches hang off it: `air()` is keyed on the identity of `G`, and lettering points are cleared from each tile. Changing `S.lay`, `H`, `h`, `mode` or `loop` without calling `geom()` leaves them stale. Panels draw only while their `<details>` is open (`near()`).

### Geometry

`track()` turns the layout into segments: arcs `[cx,cy,R,start,sweep]`, lines `[x0,y0,x1,y1]`, or clothoid loops (`g.cv` set, only in `pair` and `nest`). Each holds equal slots, with 0 for a blank. `at(g,u)` gives position and `frame(g,u)` gives normal and heading. `cast()` is the exact ray test against all three kinds, and everything about visibility rests on it: readable count, Best angle, picking and planning the ride. A new kind of segment needs all of `at`, `frame`, `cast` and `mesh`.

`t.col` defines a tile's column. Column highlighting and the stacked similarity score both come from it.

### Scores

`parts()` gives five squared gaps, `gaps()` folds them into the three weighted axes, and `alike()` turns the weighted sum into a percentile over all comparable pairs. `pettifor()` does the same for distance along his scale. `sim()` picks between them by `S.view`, so use `alike()` or `pettifor()` directly when the answer mustn't depend on the current view. Scores are `null` past Z=103 or where data is missing. `emph()`/`tone()` change displayed brightness only.

### Attract mode and video

A view is `{az,el,ro,o,ip,hf}`, and `tour(t,...)` and `clip()` are pure functions of time, which is what lets video be rendered frame by frame. `course()` plans a ride along the ribbon that keeps clear of it. Tests fly every layout, so a geometry change can fail a ride test.

## Data pipeline

`tools/fetch_data.py`, `fetch_links.py` and `compute_sp_gap.py` write `data/*.json`. `tools/build_table.py` applies the hand-made overrides (`CHARGE`, `REVISED_EN`, Ra, No), then rewrites the `const PD=` and `const XL=` lines in `index.html` and all of `data/elements.csv`. Never edit those by hand, and keep each on a single line below its `prettier-ignore`, because the script finds them by regex.

`PD[Z-1]` is a positional row. Indices 0 to 8 come from `build_table.py`; the page adds 9 (valence) and 10 (growth from above) at load. A new source column therefore means moving those two.

## Changes that reach several places

- **New layout:** `track()`, `LAY`, `GROUPS`, the `hidden` conditions in `ui()`, `LAYOUTS` in the tests, and the README's table and counts.
- **New Property colour:** `PROPS`, its source in `FROM` (`legend()` looks it up by the same key), and the README's property list and source table.
- **Scoring, geometry or readability:** README quotes the results (readable tiles, stacked similarity, benchmark correlations, individual pair scores). Only some are tested, so recompute the ones affected.
