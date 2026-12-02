# Triple Down · Rotunda

The editable Triple Down Group website includes the homepage, audience pages and ten case studies. Follow the [setup guide for macOS, Windows and Linux](START%20HERE.md) to run it locally and make changes.

## December audience edition

The maintained [V2 website](dist/v2/index.html) builds from the [December website copy](src/december/site-copy.txt), the [founder copy](src/founder-copy.json) and the retained case-study templates. The [December renderer](scripts/december/build.py) applies the audience pages, enquiries, quiz, consent, metadata and approved wording at the normal build entry point. The [three linked audience cards](scripts/december/pages.py) use white backgrounds, serif headings and plain-text links above the four animated figures. Their [styles](src/december/final-pack.css) are editable in the repository.

## Run locally

Serve the generated files with the [preview server](scripts/serve-preview.py). It accepts synthetic test submissions for the contact form and quiz.

```sh
python3 scripts/serve-preview.py 4173
```

Open the [homepage cards](http://127.0.0.1:4173/v2/#audiences) or the [original V1](http://127.0.0.1:4173/). To rebuild, install the HTML parser once in a project environment, then use the existing entry point.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/december/requirements.txt
node scripts/build-site.mjs
python3 scripts/verify-site.py
```

The [public GitHub Pages preview](https://frompaulxam-gif.github.io/triple-down-rotunda-preview/v2/) serves the December audience edition published on 2 December 2026 at [commit 3d1f8a66](https://github.com/frompaulxam-gif/triple-down-rotunda-preview/commit/3d1f8a66796f0ee871430fae40619af40c81943e). Its contact and quiz journeys simulate submissions in the visitor’s browser. The production domain serves Squarespace.

## Preview

Share the [live V2 preview](https://frompaulxam-gif.github.io/triple-down-rotunda-preview/v2/) with coworkers. It opens without a sign-in. The [preserved V1 preview](https://frompaulxam-gif.github.io/triple-down-rotunda-preview/) is also available.

This repository contains the editable source and the assets needed to rebuild the site. The public `triple-down-rotunda-preview` repository contains only the contents of `dist/` and an empty `.nojekyll` file. GitHub Pages publishes its `main` branch from the repository root. The local `preview` remote and `public-preview` branch track that publication; future preview updates should export `dist/` rather than pushing this source branch there.

The older private Sites preview is separate. The existing business website at `tripledown.group` is unchanged.

V2 uses Tanker Regular for the TDG wordmark, Bespoke Serif Regular for headlines and Archivo for body copy. Supplied Fontshare webfonts and their FFL are in `dist/v2/brand-assets/`. Other font licence files are included in `dist/assets/`. Project imagery and client marks belong to their respective owners.

## Agency website candidate

The October published release used the supplied agency content structure beneath `dist/v2/`, with thirteen core content routes, utility pages and ten preserved experience stories. The October release included those pages, the Orbit opening, the Dimension gallery and the photographic services chapter. Desktop and mobile emulation checks have passed; this does not establish physical phone coverage.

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


## November search and enquiry release

The public GitHub Pages preview includes the 30 November search supplement. The public GitHub review and Squarespace site are separate releases. The two Leicester audience pages, founder copy, FAQs, schema and case links come from `src/search-copy.json`, `scripts/search-pages.mjs` and the founder templates. Named Merchants Yard and Moonshine performance figures and Jan’s testimonial are held pending approval.

Build the review with `node scripts/build-site.mjs`. For a root-hosted production export, run `node scripts/export-launch.mjs /path/to/new-output` after the build. Serve that directory at the root of the www host. The export includes shared assets, crawlable pages, a sitemap, the Google and Bing ownership tags, and Netlify-format redirect rules. A different host needs equivalent permanent redirects. The dated v1 designs are excluded.

The [launch configuration helper](scripts/launch-settings.mjs) uses the two supplied Make URLs from the local ignored settings or the TDG_CONTACT_WEBHOOK and TDG_QUIZ_WEBHOOK environment variables. The public preview build contains neither address. The exporter adds them to the root-hosted launch edition, which selects them only on www.tripledown.group. The [consent controller](src/december/pack-consent.js) loads GA4 only after acceptance on that edition. Enquiries and quiz answers go to Make. Conversion events carry only the audience and deck. The live delivery and GA4 tests remain launch work.

The privacy date, newsletter provider and brand one-pager are outstanding. Jan’s and Elijah’s quotes, Merchants Yard figures and Moonshine’s views stay off pending written sign-off.
