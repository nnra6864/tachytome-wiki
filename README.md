# Tachytome Wiki

Builds [wiki.tachytome.nnstdios.com](https://wiki.tachytome.nnstdios.com) from [Tachytome](https://git.nnstdios.com/nnra6864/tachytome)'s `wiki/` dir.<br>
Every release tag gets its own version, `master` too, `/latest/` is the newest tag.<br>
Fully readable without JS, JS only adds search and the theme toggle.

## How it works

| Path                    | What                                                                  |
|-------------------------|-----------------------------------------------------------------------|
| `scripts/build.mjs`     | Builds every tag and `master` into `dist/<version>/`.                 |
| `src/plugins/links.mjs` | Rewrites `.md` links, source links, `.webm` images into videos.       |
| `src/components/`       | Version and language pickers as plain links, donations in the footer. |
| `src/content/i18n/`     | Site strings per language.                                            |
| `media/`                | Images and videos, served at `/media/`.                               |
| `deploy/angie.conf`     | The Angie server block.                                               |

Tags without `wiki/`, like 1.0.0 and 2.0.0, show their README.<br>
Sidebar groups come from each language's `index.md`, page titles from each page's `#` heading.<br>
`> [!NOTE]` and `> [!TIP]` become notes, headings keep their `<a id>` anchor as their id.

## Media

Put them in `media/` and link them with the full site URL, the in-mpv viewer skips them:
```md
![Render queue](https://wiki.tachytome.nnstdios.com/media/queue.jxl)
![Cutting a clip](https://wiki.tachytome.nnstdios.com/media/cut.webm)
```
Images are JPEG XL, videos AV1 WebM, served as they are.

## Font

The site uses [Maple Mono](https://git.nnstdios.com/nnra6864/maple-font) built with that repo's `config.json`, without Nerd Font and CJK.<br>
`scripts/build.mjs` only rebuilds it when the repo's `HEAD` changes, keeping one build per hash in `.work/fonts/`.<br>
The variable Regular and Italic get subset to Latin, Cyrillic and Greek as WOFF2, served at `/fonts/<hash>/`.<br>
The workflow reuses the deployed `fonts/`, so builds skip it until the font changes.

## Theme

`src/styles/kosm/` is written by [kosm_starlight](https://git.nnstdios.com/ktisigonos/kosm_starlight), never edit it by hand.<br>
It holds Krystallos' colors for dark and light, its code block colors, font, rounding and borders.<br>
`kosm.lua` wears [kosm_krystallos](https://git.nnstdios.com/ktisigonos/kosm_krystallos) on it, `kosm.zon` pins the packages, `kosm apply .` writes it, `--diff` shows what would change, `--look <name>` wears another `kosm_<name>` look pinned there.<br>
`astro.config.mjs` loads whichever of its files exist, Starlight's own colors stand in for a mode without one.<br>
`src/styles/custom.css` keeps the font and the site's own layout, the components round with `--kosm-rounding`.

## Building

npm only ever runs inside podman, the font build too.
```sh
podman build -t tachytome-wiki-build .
git clone https://git.nnstdios.com/nnra6864/tachytome .work/repo
podman run --rm -v "$PWD":/app:Z tachytome-wiki-build sh -c "npm ci && node scripts/build.mjs .work/repo"
```
`node scripts/build.mjs .work/repo master` builds only `master`.

Preview with a stock Angie at http://127.0.0.1:8080:
```sh
podman run --rm -p 127.0.0.1:8080:80 \
    -v "$PWD/dist":/usr/share/angie/html:ro,Z \
    docker.angie.software/angie
```

## Deploying

`.forgejo/workflows/build.yaml` builds on every push here, and when Tachytome's `.forgejo/workflows/wiki.yaml` dispatches it, then rsyncs `dist/` to `/srv/www/tachytome-wiki`.<br>
Angie serves that dir with `deploy/angie.conf`, nothing runs but Angie.<br>
Compression is highly recommended, gzip or zstd for HTML, CSS, JS and JSON, it's not in the server block since it's best enabled globally.<br>
Fonts and `_astro/` have hashed paths, so they can be cached as `immutable`.

## Donations

Whilst Tachytome is entirely free, both as in speech and beer, I do highly appreciate donations as they are my only source of income.
- [Liberapay](https://liberapay.com/nnra6864/)
- [Ko-fi](https://ko-fi.com/nnra6864)

## License

[CC0](https://creativecommons.org/publicdomain/zero/1.0/), same as Tachytome.

# ☦

```
   Ὤ
 Ὁ   Ν
Ι̅Ϲ̅ │ Χ̅Ϲ̅
───┼───
ΝΙ │ ΚΑ
   ☦
```

Εἰς δόξαν τοῦ Θεοῦ<br>
*To the glory of God*

Τῇ Ὑπεραγίᾳ Θεοτόκῳ δόξα<br>
*Glory to the Most Holy Theotokos*

Δόξα τῷ Θεῷ πάντων ἕνεκεν<br>
*Glory to God for all things*

ΑΜΗΝ

☦
