# Portfolio and CV implementation plan

**Goal** — Present software and automation work together.

**Architecture** — Keep static HTML, CSS, JavaScript and JSON on GitHub Pages. Generate the single linked PDF offline with ReportLab.

**Spec** — [Portfolio design](../specs/2026-12-31-portfolio-design.md)

## Global constraints

One page, existing URL, no tracking, no unsupported results.

## Review focus

Test strict PDF parsing, text order, clickable links, cached project data and phone layout.

## Tasks

- [ ] Reproduce the broken PDF index with pypdf strict mode. Rebuild assets/Zeyad_Waled_CV.pdf, verify the 84-station count and compare extracted text with a Poppler render.
- [ ] Update index.html, script.js and project data to show software and automation examples with working links. Version changed assets for returning users.
- [ ] Check syntax, publish and compare the live PDF with the local file. Open and close previews at desktop and phone sizes.
