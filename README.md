# zeyad-101.github.io

Source for my portfolio: **https://zeyad-101.github.io**

A static site — plain HTML, CSS and JavaScript, no build step — deployed with GitHub Pages.
Content lives in `data/*.json` and is rendered by `script.js`, so updating a project means
editing JSON, not markup.

| Path | What it holds |
|---|---|
| `index.html` | Page layout and sections |
| `style.css` | Design tokens and all page styles |
| `avatar.js` | The avatar's skeleton and what he does on each ledge |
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
in `data-pose` (`idle`, `coding`, `coffee`, `victory`, `powerup`, `wave`, `sit`). He walks in from
the right, acts for a few seconds, then holds still. With reduced motion he only changes pose.

There is only one sprite (`assets/avatar.png`). `avatar.js` cuts it into head, torso, arms and legs,
and bends the limbs at the elbows and knees. What he does on each ledge is in `ACTIONS` there: joint
angles over time. `script.js` moves the joints with springs; props and effects are CSS in `style.css`
(search for `Poses`). If you replace the avatar, redraw the outlines at the top of `avatar.js`.

## The scene

`assets/scene/` holds the pixel Cairo skyline (one version for phones, one for larger screens) and the
rooftop strip used by the ledges. They are tiny PNGs scaled up by `--px`, the size of one art pixel.

## Dashboard (editing without code)

Open **https://zeyad-101.github.io/admin/**, or type `sudo` anywhere on the portfolio.

It edits `data/*.json` with forms, uploads project screenshots and the CV, previews unsaved
changes on the real page (`/?preview`), and commits straight to `main` through the GitHub API.
There is no backend: sign in with a fine-grained token limited to this repo (Contents: read and
write, optionally Actions: read for deploy status). The token stays in your browser.
