# Triple Down Group website

This is the editable December 2026 website as it appeared on 2 December, including the scrolling “Brands Nico has built” logos. The public preview is [here](https://frompaulxam-gif.github.io/triple-down-rotunda-preview/v2/?v=3d1f8a66).

## Open the site

Download the repository with **Code → Download ZIP**, extract it, and open a terminal in the folder containing this guide. The already-built preview only needs Python. On macOS or Linux run:

```sh
python3 scripts/serve-preview.py 4173
```

On Windows PowerShell run:

```powershell
py -3 scripts/serve-preview.py 4173
```

Open [the current homepage](http://127.0.0.1:4173/v2/) in your browser. The current website is at `/v2/`. You can jump straight to the [scrolling brand logos](http://127.0.0.1:4173/v2/#brands-nico-has-built). Leave the server terminal open while you work. Press Ctrl+C to stop it.

## Make changes

Open the whole extracted folder in your editor. Use a second terminal in the same folder for builds. Use Node.js 22 or later and Python 3.10 or later. This project uses Node's built-in modules and ships the Python packages needed for the build in [wheels](wheels/).

**macOS or Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --no-index --find-links wheels -r scripts/december/requirements.txt
node scripts/build-site.mjs
.venv/bin/python scripts/verify-site.py
```

**Windows PowerShell**

```powershell
$env:PYTHONUTF8 = "1"
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --no-index --find-links wheels -r scripts/december/requirements.txt
$env:TDG_BUILD_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
node scripts/build-site.mjs
.\.venv\Scripts\python.exe scripts/verify-site.py
```

Run the last two commands each time you edit the source, then refresh your browser. In a new PowerShell window, set `PYTHONUTF8` and `TDG_BUILD_PYTHON` again before rebuilding.

| What you want to change | Where to edit |
| --- | --- |
| Homepage layout, audience cards, Venues and Brands pages | [December page templates](scripts/december/pages.py) and [December styles](src/december/final-pack.css) |
| Audience copy and FAQs | [December copy](src/december/site-copy.txt). The renderer looks up numbered lines. Edit text in place, or update the renderer’s references if you insert or move lines. |
| Scrolling logo rows | [Founder page templates](scripts/founder-pages.mjs) for the logos and their order, [founder styles](src/founder.css) for the animation, and [December styles](src/december/final-pack.css) for the brand colours |
| Case studies, services and founder story | [Founder copy](src/founder-copy.json), [founder templates](scripts/founder-pages.mjs), [December copy overrides](scripts/december/retained.py) and [case study styles](src/work-case.css) |
| Shared imagery, films, logos and fonts | [Shared assets](dist/assets/), [V2 media](dist/v2/media/) and [brand assets](dist/v2/brand-assets/) |
| Enquiry form, privacy notices and 90-second check | [Form templates](scripts/december/forms.py) and [December interactive files](src/december/) |

Keep the [dist folder](dist/) with the source. It contains media and other inputs used by the builder alongside the generated pages. Direct edits to generated HTML are overwritten by a rebuild.

## Sharing and launch

Local edits stay on your computer. Enquiries and quiz submissions in the preview are simulations. The live Squarespace site and real enquiry delivery are managed separately. The [project README](README.md) describes the release process and outstanding content approvals. Production credentials and webhook addresses are supplied separately by the project owner when needed.
