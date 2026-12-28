# zeyad-101.github.io

Source for my portfolio: **https://zeyad-101.github.io**

A static site — plain HTML, CSS and JavaScript, no build step — deployed with GitHub Pages.
Content lives in `data/*.json` and is rendered by `script.js`, so updating a project means
editing JSON, not markup.

| Path | What it holds |
|---|---|
| `index.html` | Page layout and sections |
| `style.css` | Design tokens and all page styles |
| `script.js` | Loads `data/*.json` and renders the sections; drives the pixel companion |
| `data/` | Projects, experience, achievements, skills |
| `assets/` | CV (PDF), avatar, project screenshots, scene art, fonts |

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening `index.html` directly won't work — the browser blocks `fetch()` of the JSON files from `file://`.)

## The pixel companion

The avatar stands in the hero, then moves to a rooftop ledge above each section as you scroll. He has
his own space in the layout, so he never covers content. Each `.perch` in `index.html` names its pose
in `data-pose` (`idle`, `coding`, `coffee`, `victory`, `powerup`, `wave`), and the terminal sign beside
it holds that ledge's two lines. The poses are CSS in `style.css` (search for `Poses`). He moves for a
few seconds after landing, then holds still; with reduced motion he only changes pose.

There is only one sprite (`assets/avatar.png`). `script.js` cuts the left arm out of it on a canvas
(the `ARM` outline, in sprite pixels) so the arm can rotate around the shoulder; props such as the
mug and trophy ride along in the hand. If you replace the avatar, redraw `ARM` to match it.

## The scene

`assets/scene/` holds the pixel Cairo skyline (one version for phones, one for larger screens) and the
rooftop strip used by the ledges. They are tiny PNGs scaled up by `--px`, the size of one art pixel.

## Dashboard (editing without code)

Open **https://zeyad-101.github.io/admin/**, or type `sudo` anywhere on the portfolio.

It edits `data/*.json` with forms, uploads project screenshots and the CV, previews unsaved
changes on the real page (`/?preview`), and commits straight to `main` through the GitHub API.
There is no backend: sign in with a fine-grained token limited to this repo (Contents: read and
write, optionally Actions: read for deploy status). The token stays in your browser.
