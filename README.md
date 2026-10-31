# Triple Down · Rotunda

White portfolio concept with a rotating 3D project gallery and ten case studies.

## Versions

- **V2 — current selected version:** `dist/v2/`. Brand logos trigger matching card arrivals, with extra acceleration as the circle reaches 85% full. The circle builds to medium size, expands through an accelerating spin to 110%, then settles to its normal size while smoothly decelerating into continuous slow rotation.
- **Before font update — preserved V2 backup:** `dist/v2-before-fonts/`, copied byte for byte from source commit `7758126`. Its [separate preview](https://frompaulxam-gif.github.io/triple-down-rotunda-preview/v2-before-fonts/) keeps the previous typography. Do not rebuild or overwrite this snapshot.
- **V1 — preserved version:** `dist/`. The original intro and gallery remain unchanged.

Both versions share images, fonts and styles from `dist/`.

## Run locally

No install or build step is required. From this repository:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open [V2](http://127.0.0.1:4173/v2/) or [V1](http://127.0.0.1:4173/).

Serve the whole `dist/` directory so V2 can load its shared assets. Scroll, drag, use the arrow controls or open the project index to explore. Reduced-motion preferences skip the opening animation.

## Preview

Share the [live V2 preview](https://frompaulxam-gif.github.io/triple-down-rotunda-preview/v2/) with coworkers. It opens without a sign-in. The [preserved V1 preview](https://frompaulxam-gif.github.io/triple-down-rotunda-preview/) is also available.

This source repository stays private. The public `triple-down-rotunda-preview` repository contains only the contents of `dist/` and an empty `.nojekyll` file. GitHub Pages publishes its `main` branch from the repository root. The local `preview` remote and `public-preview` branch track that publication; future preview updates should export `dist/` rather than pushing this source branch there.

The older private Sites preview is separate. The existing business website at `tripledown.group` is unchanged.

V2 uses Tanker Regular for the TDG wordmark, Bespoke Serif Regular for headlines and Archivo for body copy. Supplied Fontshare webfonts and their FFL are in `dist/v2/brand-assets/`. Other font licence files are included in `dist/assets/`. Project imagery and client marks belong to their respective owners.

## Agency website candidate

The current `main` branch publishes the supplied agency content structure beneath `dist/v2/`, with thirteen core content routes, utility pages and ten preserved experience stories. The public coworker link includes these pages and Paul’s selected Orbit opening, Dimension gallery and photographic services chapter. Desktop and mobile emulation checks have passed; this does not establish physical phone coverage.

V2 has its own `orbit.css` and `legacy-projects.js`; the original V1 files remain unchanged. Shared media is reused from `dist/assets/`. The new agency styles, behaviour and configuration live in `src/`; generated HTML is ordinary static content, including all core copy without JavaScript.

```sh
node scripts/build-site.mjs
python3 scripts/verify-site.py
node --check dist/v2/app.js
node --check dist/v2/site.js
node --experimental-vm-modules --test backend/enquiry-worker.test.mjs
```

`src/brief-content.json` preserves the supplied document and route metadata. `src/content-coverage.json` records which source blocks appear on each route. `src/brief-decisions.json` records later approved changes and separates resolved details from remaining launch inputs. The optional Blueprint, numerical claims and unapproved biographies are held rather than published as facts.

The contact service is a separately configured Cloudflare Worker. The sender and recipient are fixed server-side; SMTP credentials are Worker secrets and never part of the static export. Protocol tests and relay acceptance do not establish inbox arrival. See `backend/README.md` for the contract and operational limits.

Public release continues to export only `dist/` plus `.nojekyll`; never push this repository's source tree or private history into the preview repository. The public custom 404 is `dist/404.html`.
