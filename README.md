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
| `assets/hero.mp4`, `assets/hero-poster.jpg` | Hero background video (1920×822, H.264, no audio) and its first frame |
| `assets/lots/<folder>/1.jpg …` | Lot photos |
| `assets/makes/<slug>.png` | Make logos (optional) |
| `assets/logo.svg` | Header logo |

## Placeholders to replace

- **Logo**: `assets/logo.svg` is a stand-in wordmark. Replace it with the official file (white, for the dark header).
- **Make logos**: `assets/makes/` is empty, so makes show their initials. Add `assets/makes/<slug>.png`, where the slug is the make name in lower case with dashes (`bmw.png`, `land-rover.png`, `mercedes-benz.png`).
- **Lot photos**: only the BMW M3 and Mercedes G-Class lots have photos. For any other lot, add `assets/lots/<folder>/1.jpg`, `2.jpg`, … and set `photoDir` and `photoCount` on that lot in `js/data.js`.
- **Data**: everything in `js/data.js` is demo content. Swap `window.BIDCARS_DATA` for real API data in the same shape.
- **Links**: navigation, "See all" and lot links point to `#`.

## Hooking up search

Submitting the search card fires a `bidcars:search` event on the form with the chosen filters:

```js
document.getElementById('search').addEventListener('bidcars:search', function (e) {
  // e.detail = { type, make, model, from, to, vin, copart, iaai, archived }
});
```

## Notes

- The hero video autoplays muted and loops; it stays paused for visitors who prefer reduced motion.
- Fonts (Plus Jakarta Sans) load from Google Fonts.
