# BidCars home page

Static build of the redesigned BidCars home page: video hero, vehicle search card and lot carousels. Plain HTML, CSS and JavaScript with no build step and no dependencies.

## Run it

Open `index.html` through any static server (the video and images need http, not `file://`):

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | Page markup: header, hero, search card, ratings, footer |
| `css/styles.css` | All styles. Design tokens are at the top; breakpoints at 1240px and 760px |
| `js/data.js` | Demo data: makes, models, vehicle types, recent searches, lots, sections |
| `js/app.js` | Search card and lot carousel behaviour |
| `assets/hero-poster.jpg` | First frame of the hero video, shown while it loads. The video itself (3360×1440, 129 MB) is served from Cloudflare R2; its URL is the `<source>` in `index.html` |
| `assets/lots/<folder>/1.jpg …` | Lot photos |
| `assets/makes/<slug>.png` | Make logos (optional) |
| `assets/logo.svg` | Header logo |

## Placeholders to replace

- **Make logos**: loaded from `https://bid.cars/img/upd/car_logos/` (see `MAKE_LOGOS` in `js/data.js`). Makes with no logo there show their initials; add `assets/makes/<slug>.png` to cover one.
- **Lot photos**: only the BMW M3 and Mercedes G-Class lots have photos. For any other lot, add `assets/lots/<folder>/1.jpg`, `2.jpg`, … and set `photoDir` and `photoCount` on that lot in `js/data.js`.
- **Popular makes**: the makes and lot counts in `POPULAR_MAKES` (`js/data.js`) are sample numbers; `FEATURED_MAKES` lists which makes get the large tiles. Other layouts and placements are in `variants/makes.html` and `variants/makes-in-context.html`.
- **Logistics section**: photos load from `https://bid.cars/img/upd/home/` (see `GALLERY` in `js/data.js`); the step texts and photo captions are draft copy. Alternative layouts are in `variants/logistics.html`.
- **Delivery map (not on the home page yet)**: six interactive versions are in `variants/delivery.html`, six layouts of the 3D one in `variants/delivery-3d.html`, four non-map concepts in `variants/delivery-new.html`, and the chosen map with live settings and colour themes in `variants/delivery-studio.html` (its route table is at the top of `variants/studio3d.js`) (truck models are generated in code, `variants/fleet-truck.js`; road corridors are approximate). Country shapes come from Natural Earth (public domain, via the `world-atlas` package); the 3D versions use three.js (MIT, vendored in `variants/vendor/`). US departure ports and the capital-city route ends are illustrative.
- **Data**: everything in `js/data.js` is demo content. Swap `window.BIDCARS_DATA` for real API data in the same shape.
- **Links**: navigation, "See all" and lot links point to `#`.

## Hooking up search

Submitting the search card fires a `bidcars:search` event on the form with the chosen filters:

```js
document.getElementById('search').addEventListener('bidcars:search', function (e) {
  // e.detail = { type, make, model, generation, from, to, vin, copart, iaai, archived }
});
```

## Notes

- The hero video autoplays muted and loops; it stays paused for visitors who prefer reduced motion.
- Fonts (Plus Jakarta Sans) load from Google Fonts.

## Delivery map and footer

- `map/delivery-map.js` is the 3D delivery map (three.js, vendored in `map/vendor/`, map outlines in `map/data/europe.json`). The home page downloads it only when the visitor scrolls near the section; styles are in `css/delivery-map.css`.
- `variants/delivery-studio.html` loads the same module with a settings panel. Defaults for the home page are the `GROUPS`, `TOGGLES` and `DEFAULTS` values at the top of `map/delivery-map.js`.
- Footer links are placeholders (`#`) until the real URLs are wired in.
