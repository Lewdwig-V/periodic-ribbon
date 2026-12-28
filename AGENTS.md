# AGENTS.md

This file provides guidance to coding agents, such as Claude Code, when working with code in this repository.

A 3D periodic table drawn as one continuous ribbon. The published app is `index.html`: one file, no runtime dependencies, WebGL. Open it in a browser to run it. Keep it that way: README promises that a downloaded copy just works. It is built from `src/`, so never edit it directly.

## Commands

```sh
npm install                                   # once, for esbuild
npm run build                                 # src/ to index.html. Run it after any change in src/, and before the page tests
node --test                                   # everything, just over a minute
node --test test/page.test.mjs                # the page in a real browser: layout, panels, dragging, the ride, filming
node --test --test-name-pattern="valence"     # one test, by name
python tools/build_table.py --check           # src/model/data.js and elements.csv match data/ (stdlib only)
python tools/build_table.py                   # rewrite both after changing data/ or the overrides in this script, then build
python tools/benchmark.py                     # Similarity against crystal data; needs pymatgen and scipy
```

Seven of the model tests take nearly all their time. While working on anything but geometry, visibility or the ride, this runs the rest in under a second:

```sh
node --test --test-skip-pattern="boarded|best angle always|attract mode|Best angle reaches|hand-picked|video clips" test/model.test.mjs
```

One page test films a whole ride, which takes about a minute. The rest take about 20 s:

```sh
node --test --test-skip-pattern="films a whole ride"
```

The page tests drive Chrome or Edge over its debugging port, with software WebGL and no network. They are skipped, and say so, if neither browser is found: set `CHROME` to its path.

The build test is skipped, and says so, without `npm install`. Nothing else needs it.

GitHub runs `node --test` and the data check on every pull request and on `main` (`.github/workflows/test.yml`). There is no linter. `.prettierrc` holds the code style: run Prettier on `src`, `test` and `tools/*.mjs`. `.prettierignore` leaves out generated files and the hand-laid markup.

## How the code is organised

`src/index.html` is the markup and `src/style.css` the styles. The script is ES modules in two halves:

1. **Model**, `src/model/`: data, similarity, layouts, geometry, visibility, camera paths and the MP4 writer. No DOM, and no circular imports. `test/model.test.mjs` and `tools/dump_scores.mjs` import it straight into Node.
2. **Page**, `src/page/`: WebGL, panels, events, video encoding. `src/main.js` imports it all and starts it.

`tools/build.mjs` bundles the script with esbuild and puts it and the styles into the markup. Comments in the script don't reach the published page.

- **`index.html` is generated.** Change `src/`, run `npm run build`, and commit both. `test/build.test.mjs` fails if they don't match.
- **Page modules import each other in circles.** That is safe only while they use each other inside functions. A page module that needs another one's value while loading can get `undefined` with no error, because esbuild turns `const` into `var`. To check, serve `src/` from any local web server and open it: there the same mistake is an error.
- A module can't assign another module's variable. Export a function that does it, like `measure()` in `view.js` or `drop()` in `attract.js`.
- The page half is tested from outside, by `test/page.test.mjs`, which reads the model through `self.PT`, set in `main.js`. It isn't tested in dark mode, or in Firefox and Safari.
- `ln` and `turn` each mean one thing in the model and another in the page.

### State and redraw

`S` is all the mutable state, and `D` its defaults. Change `S`, then call the redraw that matches:

- `all()` for anything affecting layout, proportions or weights. It runs `geom()`, `ui()`, `info()`, `mesh()`, `paint()`.
- `info(); mesh(); paint()` for the selection. `near(); mesh(); paint()` for the comparison. Colours are chosen with `colourBy()`, then `all()`.
- `paint()` for the camera alone.

`geom()` rebuilds `G`, the list of ribbon segments, and writes `g`, `i` and `col` on every tile in `T`. Caches hang off it: `air()` is keyed on the identity of `G`, and lettering points are cleared from each tile. `S.loop` is empty until someone chooses, because the two layouts with a choice start with different loops: read it with `loops()` and set it with `setLoops()`. Changing `S.lay`, `H`, `h`, `mode` or `loop` without calling `geom()` leaves them stale. Panels draw only while their `<details>` is open (`near()`), including those inside another.

### Geometry

`track()` turns the layout into segments: arcs `[cx,cy,R,start,sweep]`, lines `[x0,y0,x1,y1]`, or stalled dive loops (`g.cv` set, only in `pair` and `nest`, when `loops()` is `cloth`; `g.path` is their shape, one of `PATHS`: `tear` in `pair`, `hook` for an s loop there with another loop after it on the same side, `arch` in `nest`). `cast()` relies on those shapes being convex. Each holds equal slots, with 0 for a blank. `at(g,u)` gives position and `frame(g,u)` gives normal and heading. `cast()` is the exact ray test against all three kinds, and everything about visibility rests on it: readable count, Best angle, picking and planning the ride. A new kind of segment needs all of `at`, `frame`, `cast` and `mesh`.

`t.col` defines a tile's column. Column highlighting and the stacked similarity score both come from it.

### Scores

`parts()` gives five squared gaps, `gaps()` folds them into the three weighted axes, and `alike()` turns the weighted sum into a percentile over all comparable pairs. `pettifor()` does the same for distance along his scale. `sim()` picks between them by `S.view`, so use `alike()` or `pettifor()` directly when the answer mustn't depend on the current view. Scores are `null` past Z=103 or where data is missing. `emph()`/`tone()` change displayed brightness only.

### The ride (`attract.js`) and video

A view is `{az,el,ro,o,ip,hf}`, and `tour(t,...)` and `clip()` are pure functions of time, which is what lets video be rendered frame by frame. `course()` plans a ride along the ribbon that keeps clear of it. Tests fly every layout, so a geometry change can fail a ride test.

## Data pipeline

`tools/fetch_data.py`, `fetch_links.py` and `compute_sp_gap.py` write `data/*.json`. `tools/build_table.py` applies the hand-made overrides (`CHARGE`, `REVISED_EN`, Ra, No), then writes `src/model/data.js` (`PD` and `XL`) and `data/elements.csv`. Never edit those by hand.

`PD[Z-1]` is a positional row. Indices 0 to 8 come from `build_table.py`; `elements.js` adds 9 (valence) and `similarity.js` 10 (growth from above) at load. A new source column therefore means moving those two.

## Changes that reach several places

- **New layout:** `track()`, `LAY`, `GROUPS`, the `hidden` conditions in `ui()`, `LAYOUTS` in the tests, and the README's table and counts.
- **Colours follow one rule:** only the "Colour by" menu changes the colouring, the "Colours" section explains it and holds its settings, and the flat table shows the ribbon's colours (`emph()` feeds both). A setting is on show only while changing it changes the colours. Don't add a second way in: that was tried, and it confused people.
- **The background** (`SKY` in `state.js`, menu in the ribbon's frame) isn't one of the ribbon's colours. `hexbg()` says what it is, and everything that fades towards it asks there. The grid is thin strips at the start of the ribbon's buffer, drawn by the ribbon's own shader. A sum for every pixel of the frame made software graphics twice as slow. High contrast mode has neither.
- **New control:** if its result shows somewhere else on the page, `say()` it for screen readers (`dom.js`). If its colour carries the meaning, add it to the `forced-color-adjust` rule for high contrast mode (`style.css`). In the ribbon's frame, show the result in the frame too: Share first had its message under the ribbon, and people thought the button did nothing. In full screen the rest of the page is out of sight and `inert`. iPhones allow full screen only for video, so there the frame fills the window instead: `#stage.full` is both kinds, `:fullscreen` only the real one.
- **Touch on the ribbon:** a one-finger drag turns it, up and down as well. For a while up and down scrolled the page instead, and it felt broken. Only on a phone held sideways, where the ribbon fills nearly the whole height, does it still scroll.
- **New Property colour:** `PROPS`, its source in `FROM` (`legend()` looks it up by the same key), and the README's property list and source table.
- **A visible change:** `docs/screenshot.png` is in the README, and is also the picture that shared links show. Retake it if it looks out of date.
- **The keys of `LAY`, `VIEW`, `PROPS` and `SKY`** are in links people have shared (`address.js`), so don't rename them. The same goes for `loops=stalled` and `loops=circles`, and for `turn`, `tilt` and `ride`, which only links from the Share button have.
- **Video quality:** every video is held to 17 MB, so anything thin that moves across the whole frame costs the ribbon its sharpness. That is why the whole show is filmed without the grid.
- **Scoring, geometry or readability:** README quotes the results (readable tiles, stacked similarity, benchmark correlations, individual pair scores). Only some are tested, so recompute the ones affected.
