# Triple Down · Rotunda

White portfolio concept with a rotating 3D project gallery and ten case studies.

## Versions

- **V2 — current selected version:** `dist/v2/`. Brand logos trigger matching card arrivals, with extra acceleration as the circle reaches 85% full. The circle builds to medium size, expands through an accelerating spin to 110%, then settles to its normal size while smoothly decelerating into continuous slow rotation.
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

Font licence files are included in `dist/assets/`. Project imagery and client marks belong to their respective owners.
