# DG Interiors — static website (HTML · CSS · JS)

Plain files, no framework. Open it through a local server or upload the folder to any host (Netlify, Vercel, GitHub Pages, cPanel…).

## 1. Add your photos and 3D model (one time)
The original zip only contained *pointers* to these files, so they are not bundled. Either:
- run `node fetch-assets.mjs` (or `fetch-assets.ps1` on Windows) to pull them from your published Lovable site, **or**
- copy them manually into `assets/images/` (`dg_work_1.jpg … dg_work_9.jpg`) and `assets/models/` (`dg_couch.glb`).
Until then the site shows placeholder tiles and a built-in procedural sofa, so nothing looks broken.

## 2. Run it
```
node serve.mjs        # → http://localhost:8080
```
(or `python -m http.server 8080`, or VS Code "Live Server"). Opening `index.html` by double-click also works, except the `.glb` model can't load that way.

## 3. Edit
| What | Where |
|---|---|
| Phone, WhatsApp number, email | `CONFIG` at the top of `js/main.js` (and the placeholders in `index.html`) |
| Copy, sections, images | `index.html` |
| Colours (60 / 30 / 10) | CSS variables at the top of `css/style.css` |
| 3D scene (lights, camera path, hotspots) | `src/scene.src.js`, then `npm install && npm run build:scene` → regenerates `js/scene.js` |

## Colour rule
60 % forest green (page, hero, services, work, footer) · 30 % ivory (studio + process sections, text, planner card) · 10 % brass (buttons, active states, hotspots, hairlines).

## Placeholders to confirm before launch
Phone/email, the stats (250+ projects, 10 yrs, 45 days), and the three testimonials were written as placeholders in the original build — replace them with real figures and quotes.
