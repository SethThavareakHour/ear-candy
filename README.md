# Meli

Meli (μέλι) is Greek for honey, and a close neighbour of *melos*, song. A 3D showcase of three fine pairs of wireless earbuds. A jewel case opens, you pick a pair, and scroll through a small world made for it.

**See it live: https://seththavareakhour.github.io/ear-candy/**

- **Bang & Olufsen Beo Grace**: a sea of liquid metal
- **Noble Audio FoKus Prestige Encore**: a misty forest and a log that plays like a record
- **Devialet Gemini II Opéra de Paris**: an opera stage behind a painted curtain

Drag to turn an earbud, tap it for a small surprise, and switch on the sound at the top right. The case is a music box; inside, Satie plays for the metal sea, Grieg for the forest and Bizet for the opera, and the music follows the scene: it goes under water with the earbud, opens up when the earbud touches the wood like a needle, and blooms as the curtain parts.

At the end the case waits in evening light with something small from each world you visited, and a thread of honey writes the name on its lid.

## Run it on your computer

Needs [Node.js](https://nodejs.org). The page itself has nothing to install or build.

```
npm start
```

Then open http://localhost:5173.

## What is where

| Folder | What it holds |
|---|---|
| `site/` | The website, exactly as it is hosted |
| `site/worlds/` | One folder per pair: scene, text and sound |
| `site/js/entrances/` | How a showcase opens: `v2.js` has a drop, tree rings and a fan; `v1.js` is the first porthole. Choose in `site/js/order.js`, or add `?entrance=v1` to the address |
| `site/js/evening.js` | The ending: keepsakes, lid and honey |
| `site/music/` | The three recordings, with their sources and licences |
| `site/models/` | The finished 3D models (`.glb`) |
| `forge/` | The code that sculpts the models. `npm install`, then for example `npm run bake -- beo-grace` |
| `research/` | Measurements, facts and sources for each pair |
| `tools/` | Local server, screenshots, packing |

## Notes

This is an independent study, not connected with or approved by the brands. The product names belong to their owners. The models were made from public photographs, leave out the logos, and include some estimates. Prices and facts were checked in December 2026.

Built with [three.js](https://threejs.org) (MIT licence, in `site/vendor/three/LICENSE`).
