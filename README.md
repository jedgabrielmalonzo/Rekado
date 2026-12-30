<p align="center"><img src="rekado/logo.webp" width="520" alt="REKADODGE"></p>

<p align="center"><b>Nanay told you to chop the garlic. The garlic has other plans.</b></p>

REKADODGE is a first-person chopping game set in a Filipino kitchen on New Year's Eve. The *rekado* (ingredients) dodge your knife, talk back and fight dirty, and Nanay is running out of patience. Get all five dishes on the table before midnight, or meet the tsinelas.

It runs in the browser on a computer or phone, with nothing to install. Made for the App Builders PH Holiday Game Jam, `#appbuildersphgamejam2026`.

[![Watch the trailer](trailer/poster.jpg)](trailer/rekadodge-trailer.mp4)

*Click the picture to watch the 68-second trailer.*

## How to play

1. **Click or tap** to chop. A fresh ingredient jumps out of the way.
2. **Tire it out.** The bar above it is its stamina, and every dodge uses some up.
3. **Hit it when it is panting**, then chop as fast as you can during the bonus round.
4. **Watch Nanay's patience.** Misses and slow work use it up. At zero, the tsinelas flies.

| Control | Action |
| --- | --- |
| Mouse or touch | Aim and chop |
| Arrow keys, Space | Aim, chop |
| P or Esc | Pause and sound levels |
| M | Mute |

## What is cooking

- **5 dishes:** Tortang Talong, Adobo, Pinakbet, Bicol Express and Sinigang na Bangus
- **12 ingredients, each with a trick:** onions blur your eyes, ginger makes copies of itself, chilies dodge twice, and the bangus takes three hits
- **Real cutting:** food splits exactly where the knife lands, and the pieces go in the pot
- **2 endings:** earn all 15 stars to see the better one

## Run it yourself

There is no build step. Serve the folder and open http://localhost:8123.

```sh
python -m http.server 8123 --directory rekado
```

`node rekado/slice.test.mjs` tests the cutting. `node trailer/record.mjs out.mp4` films the trailer again from the real game (needs Chrome, ffmpeg and `puppeteer-core`).

## Credits

- Built with [three.js](https://threejs.org) (MIT license)
- Music: "Bahay Kubo", a Filipino folk song, played by the game's own synthesizer
- Titas' entrance: "Panis Ka Na" by YOUNGSTA, used with permission. The song is not free to reuse.
- Voices: AI voices from ElevenLabs
- Fonts: Londrina Solid, Grandstander and Kalam (SIL Open Font License)
