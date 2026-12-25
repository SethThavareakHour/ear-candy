# Bang & Olufsen Beo Grace (slug: beo-grace)

**Finish: Natural Aluminium.** World: **Quicksilver**.
The other finish, Honey Tone (April 2026), is a rose-copper gold. It is lovely, but it kills the liquid-metal idea.

Confidence tags used below:
- **[M]** published by the maker
- **[P]** measured from photos (method at the start of Geometry)
- **[E]** estimate, seen but not cleanly measurable
- **[I]** inference about what a part does

---

## Facts

Maker page = https://www.bang-olufsen.com/en/us/earphones/beograce
User guide = https://downloads.ctfassets.net/8cd2csgvqd3m/1WW5tKPsfcMWXVyq4D1NXg/99a64cdbfaa9189e424f7c0fad8a6dfb/Userguide_Beo_Grace_Combined_August_2026_Web.pdf

| Item | Value | Status | Source |
|---|---|---|---|
| Maker / name | Bang & Olufsen, Beo Grace | verified | Maker page |
| Finishes | Natural Aluminium, Honey Tone | verified | Maker page |
| Announced | 23 Sept 2025, with pre-orders | verified | https://news.europawire.eu/bang-olufsen-launches-beo-grace-luxury-earpieces-blending-fine-jewellery-design-with-next-generation-sound-performance/eu-press-release/2025/09/23/16/42/17/162705/ |
| On sale | 17 Nov 2025 | verified | same; https://www.kopfhoerer.de/news/bang-olufsen-beo-grace/ |
| Current price | **USD 1,500 (US)** | verified | Maker page |
| Launch price | EUR 1,200 / USD 1,500 / GBP 1,000 | verified | https://www.wallpaper.com/tech/bang-and-olufsen-beo-grace-earbuds-review |
| Weight per bud | **6 g** | verified; one outlier | Maker page. turbovs.com says 12 g per bud, probably the pair |
| Bud size | **21.9 W x 31.3 H x 25.4 D mm** | verified | Maker page |
| Case size / weight | **59.5 W x 47 H x 23.8 D mm, 65 g** without buds | verified | Maker page |
| Driver | 12 mm titanium, neodymium magnet; 10-20,000 Hz | verified | Maker page |
| Battery | up to 4.5 h with ANC; up to 17 h with case | verified | Maker page |
| Bud charge time | about 1.4 h (web) vs about 1.5 h (user guide) | conflicting, minor | Maker page; User guide |
| Water / dust | IP57 buds, IP54 case | verified | Maker page |
| Bluetooth / codecs | 5.3; AAC, SBC; multipoint, 2 devices | verified | Maker page |
| LC3 | Maker lists LC3 / LC3+ only when the case is the transmitter. Son-Video lists LC3 as a normal codec | conflicting | Maker page; Son-Video (see References) |
| Case as transmitter | USB-C in: LC3+ up to 96 kHz, 16/24 bit. 3.5 mm in: LC3 up to 48 kHz, 24 bit | verified | Maker page |
| Microphones | 6 MEMS in total, 3 per bud, with wind guard | verified; one outlier | Maker page. Stereoindex says six each, which is wrong |
| ANC / features | Adaptive ANC (maker claims 4x its previous best earbud), 5 transparency levels, Dolby spatial audio | verified | Maker page |
| Controls | Squeeze the stem (force sensor); tap the skin in front of the ear for volume (NearTap) | verified | Maker page; User guide |
| Warranty | 3 years | verified | Maker page |
| Designer | "B&O Design Team"; no individual named | **not found** | Maker page |
| Factory for Grace | | **not found** | |
| Teardown / FCC photos | | **not found** | |

---

## Geometry

### How these numbers were made
- Scale comes from the maker's 31.3 mm height applied to B&O's transparent packshots.
- Depth was solved, not guessed. One ellipsoid, one set of camera angles and one slot angle were fitted together to four different views (straight outer, side in case, two rear three-quarter views). Residual is 0.13-0.27 mm rms per view.
- Expect about +/-0.2 mm on the stem, +/-0.5 mm on head depth, +/-1 mm on the ear tip.
- No true orthographic side photo exists. The solve stands in for one.

### Frame (RIGHT bud, mm)
- +Z = outer face, away from the head. +Y = up. +X = front of the face.
- **Origin = on the stem axis, level with the centre of the round disc behind it.** The stem axis is x=0, z=0.
- "Azimuth" = angle round the stem from +Z toward -X (the rear).
- LEFT bud = mirror in X, but **do not mirror the logo or the letters**.

### The one-line read
A mirror-polished metal bar, exactly vertical, floating across the face of a soft black pebble. The pebble's flat round face peeks out on both sides of the bar, and a black silicone bell leaves the pebble forward, down and inward.

### Stem
| Feature | Value | Tag |
|---|---|---|
| Form | Plain circular tube. No taper, no waist, no flat | [P] |
| Diameter | **6.46** (6.43-6.57 over four views); radius 3.23 | [P] |
| Length | **31.3**, from y = **+10.25** to y = **-21.05** | [M] / [P] |
| Position on head | Disc centre is 10.25 below the top: about 1/3 above, 2/3 below | [P] |
| End caps | Separate pieces. Hairline seam 0.36 from each end | [P] |
| End edge | Polished rounded chamfer, 0.35-0.4 | [P] |

**Top cap** (this is where the silk thread goes)
- Flat satin outer ring: outside diameter 6.46, inside about 4.7. [P]
- Bright polished concave ring groove, about 0.93 wide. [P]
- Raised flat satin central button, 2.85 diameter. [P]
- **Six** round holes, 60 degrees apart, about 0.72 diameter, bored in the groove. [P] Air or microphone intake. [I]

**Bottom cap**
- Plain ring round a satin central plate, with **four** kidney-shaped openings between them. [P]
- Two opposite openings look like dark mesh. The other two hold something bright and metallic, function unknown. [E]

**Rear side of the stem: slots and contacts.** All sit on one line at azimuth **97 degrees**, so they face the back of the head and never show from the front. [P]

| Item | Centre, distance below top | y | Size |
|---|---|---|---|
| Upper slot | 3.5 | +6.75 | obround 1.8 tall x 0.6 wide, dark |
| **Four flush pads** | 20.0 to 24.2, pitch 1.11 | -9.75 to -13.95 | each about 0.8 tall x 1.5 round the arc |
| Lower slot | 27.9 | -17.65 | same as the upper slot |

- The pads are the same metal as the stem, separated by five fine grooves. They read as four small flat facets that break the long highlight.
- They are almost certainly the charging contacts. [I] They show on both finishes (Honey Tone tray shot; Son-Video photo 110213265).
- The slots are probably microphone or wind openings. [I]

**Logo**
- "BANG & OLUFSEN", dark grey, light sans capitals, centred on the outer face (azimuth 0), running along the stem. [P]
- From 4.1 to 21.75 below the top (17.6 long). Cap height 1.42-1.47. [P]
- **R bud reads top to bottom. L bud reads bottom to top.** On both, the tops of the letters face the front of the face. [P]

### Outer face of the head (behind the stem)
Three concentric features on the point (0,0), all visible either side of the stem:

| Feature | Radius | z | Tag |
|---|---|---|---|
| Seam groove, soft, about 0.3 wide | **6.1-6.4** | **-4.8** | [P] |
| Raised cap, rising gently inward from the seam to the scoop rim | 6.1 to 4.9 | -4.8 to -3.5 | [P] |
| Rim of the round **finger scoop**, soft bevel that catches a thin line of light | **4.85** (+/-0.4) | **-3.5** | [P] |
| Scoop floor, shallow concave | inside the rim | about -4.7 to -5.0 | [E] |

- The back of the stem is at z = -3.23, so the stem **skims the scoop rim with about 0.3 mm to spare**. From most angles they look as if they touch.

### How the stem meets the head (the signature detail)
- The stem is **not** blended into the head. It is a complete, unbroken mirror tube held by a small black neck. [P]
- The neck is a satin black polymer pedestal rising from the scoop floor (about z = -4.8) to the back of the stem (z = -3.23), so only about 1.6 tall. [E]
- It is narrower than the stem, so it is **hidden in the front view**. Use 4.5-5 wide in X. [E]
- It is long in Y: about 7-8, flaring at its top into a shallow saddle that cradles the back of the tube. [E]
- There is a crisp crease where the neck meets the scoop, and a tight fillet of about 0.5 at the floor. [E]
- Above and below the head, the back of the stem is full mirror metal. [P]
- **The black head reflects in the stem.** From the side, the dark reflection makes the head look as if it wraps round the tube. Do not model a wrap; let the reflection do it.

### Head body
Sculpt it as this ellipsoid, then cut it with the outer disc: [P]
- Centre **(0.35, 0.1, -10.25)**
- Half-extents along X, Y, Z: **8.5, 8.35, 7.65**
- Principal semi-axes: 9.18 along (0.76, -0.61, -0.21); 8.14 along (0.35, 0.67, -0.66); 7.04 along (0.54, 0.43, 0.72)
- It therefore spans x -8.1 to +8.8, y -8.25 to +8.45, and reaches in to z = **-17.9**
- Cut flat at z = -4.8 with a soft shoulder, radius about 1.5, running into the seam groove

Check outline, front view, behind the stem (x, y). Multiply by about 1.025 for true size: [P]
- Rear: (-4.3,7.7) (-5.8,6.8) (-6.75,5.9) (-7.4,4.9) (-7.9,4.0) (-8.2,3.1) (-8.3,1.8) (-8.26,0.3) (-8.1,-0.6) (-7.8,-1.6) (-7.3,-2.5) (-6.75,-3.4) (-5.9,-4.4) (-4.8,-5.3) (-3.4,-6.2)
- Front: (4.4,5.9) (5.4,4.9) (6.3,4.0) (6.9,3.1) (7.45,2.2), then the ear tip takes over

**Parting line:** one hairline all round the body, on a tilted plane: **z = 0.36x - 0.18y - 9.54**. It leans 22 degrees from the disc, toward the ear tip. In front it runs near z = -7; at the rear near z = -12.4. Width about 0.08, no step. [P]

### Inner face of the head
| Item | Centre (x, y, z) | Size | Look | Tag |
|---|---|---|---|---|
| Mesh pill, vent or inner opening [I] | (+0.6, +6.6, -15.3) | bezel 4.0 x 1.8; mesh 2.6 x 0.9 | fine woven dark mesh in a smooth bezel, thin groove round it | [P] |
| Smooth pill, wear sensor [I] | (-3.5, +4.0, -16.2) | 3.2 x 1.9 | glossier, very dark; smoky brown when lit | [P] |
| Letter "R" / "L" | (-0.5, +1.0), on the surface | 2.1 high | debossed, turned about 30 degrees | [P] |

Both pills follow the curve of the body and tilt 30-40 degrees, running from rear-top to front-bottom.

### Nozzle (seen only with the tip off)
- Oval aluminium-coloured collar in a moat. Face 7.1 long x about 5.5 short, standing about 2 proud. [P], short axis [E]
- Flat lip 0.4 wide, then a slightly sunken grille: about 40 staggered round holes, 0.45 each, round one central rounded-square opening of 1.3 x 1.0. [P]
- Side latch groove for the tip, obround, 3.9 x 0.6. [P]

### Ear tip
- Matte black silicone, **oval**, not round.
- Axis direction about **(0.54, -0.30, -0.79)**: forward, down and inward, 38 degrees off straight-in. [E, +/-6 degrees]
- Skirt (wide end): centre about **(6.1, -3.9, -15)**, oval about 12.5-13 x 10.5, long axis leaning 24 degrees from vertical with its top toward the front. [P], short axis [E]
- Outer end: centre about (10.4, -5.8, -21.5); deepest point z = **-22.2**. Opening 5.6 x 4 with a soft rolled lip of about 0.8. [P]
- Length about 8-8.7. Profile is a bell: nearly straight sides, then a full round shoulder. [P]
- The skirt overlaps the body with a **dark undercut gap of 0.5-1**. This shadow line matters. [P]
- Furthest forward x = +13.2; lowest point y about -9.8. [P]

### Silhouettes, to sculpt blind
- **Front (outer face):** a vertical bar 6.46 wide and 31.3 tall. Behind its upper half, a black egg shows as a half-moon about 5 wide on the rear side. On the front side a larger black mass steps down into the round ear tip. Below y = -10 there is only the bar.
- **Side:** a thin bar at one edge. Against its upper half, a black egg with a flat outer face about 12 tall. A bell tilts down and away from the bar. Total depth is 25.4, of which the bar is only a quarter.
- **Top:** a 6.46 circle with a jewel-like ring-and-button face, touching a black egg about 17 wide, with the bell leaving diagonally forward and inward.

### In the ear
The stem swings its bottom end forward: about 20 to 40 degrees from vertical in B&O's photos, up to 75 on Son-Video's wearers. [P]

---

## Case

| Feature | Value | Tag |
|---|---|---|
| Size | 59.5 W x 47 H x 23.8 D | [M] |
| Form | Soft rounded brick. Front corners radius about 8.5. Side profile almost a stadium, bottom radius about 11 | [P] |
| Split line | 17.4 below the top at the front. **Slopes up to the rear at 13 degrees** | [P] |
| Mirror lips | Diamond-cut, polished bands on lid and base at the front only. 1.4 tall above the split, 1.9 below; 57.5 wide, rounded ends | [P] |
| Logo | Engraved, 26.8 wide, cap height 2.1, centre 25.6 below the top | [P] |
| Button | Right side, flush, 6.7 diameter, hairline ring, centre 12.2 above the bottom | [P] |
| Light | 35 micro holes in concentric rings, cluster 1.2 across, 8.3 above the button centre. Invisible until lit. White / orange / red | count and colours [M]; size [P] |
| USB-C port | Bottom, centre, obround | [P] |
| Rear | Flat black coated panel, 1.3 thick from the side | [P] |
| Lid | Opens to about 90 degrees on a full-width polished metal hinge bar inside | [P] |
| Interior | Satin black. Small magnet tabs front centre. Two soft round pads in the lid above the stems | [P] |

- The buds stand upright in the case. Stems are at the outer rear corners, inner faces toward you, ear tips toward the centre. About 9 mm of stem shows.
- The case does **not** stand on its end by itself; it lies on its black back (Son-Video).

---

## Materials

B&O's packshots are neutral grey, so tone is reliable but tint is not. Hex values marked *sampled* were read from pixels. Roughness and metalness are my estimates.

| Part | Base colour | Metalness | Roughness | Notes |
|---|---|---|---|---|
| Stem tube | #E6E7E8 | 1 | 0.04-0.08 | **Mirror.** Sampled bands run from #707070 to #FAFAFA. Faint fine lines along the length: slight anisotropy along Y |
| Stem cap flats | #D2D3D5 | 1 | 0.35 | Satin. Groove and chamfers are mirror, 0.05 |
| Contact pads | as stem | 1 | 0.12 | Flat facets, so they catch light separately |
| Case shell | #C6C7C9 | 1 | 0.42-0.50 | **Pearl-blasted.** Sampled #BBBBBB face, #DBDBDB highlight, #999999 shade. Needs a very fine sparkle grain, 0.05-0.1 mm |
| Case lips | #E6E7E8 | 1 | 0.04 | Mirror, with a knife-sharp border to the blasted metal |
| Head body | #1C1C1E | 0 | 0.45-0.55 | Satin polymer, broad soft highlight. Sampled in bright studio light: #242424 shade, #3A3A3A mid, #585858 highlight |
| Scoop | as head | 0 | 0.4 | A little smoother; its rim draws a thin bright arc |
| Smooth pill | #0C0B0B | 0 | 0.15 | Dark window, faint smoky brown in strong light |
| Ear tip | #1E1E20 | 0 | 0.7 | Matte silicone, very slight edge softness |
| Nozzle | #ACACAC to #DBDBDB, sampled | 1 | 0.35 | Satin |
| Logo on stem | #59595B, sampled | 0 | 0.5 | Flat dark grey |

- No clearcoat, iridescence or translucency anywhere. The magic must come from **reflection**, not from the material.
- Highlight behaviour: the stem compresses its whole surroundings into long, hard-edged vertical bands. It looks dead in an empty scene. **It needs a rich environment, with a dark strip beside every bright one.**
- Polished vs pearl-blasted is the core contrast: the stem shows you the world, the case only glows.

---

## Story

1. **It descends from an older B&O icon.** The stem is the stem of B&O's wired A8 earphones, shrunk into wireless form after what the press release calls a breakthrough in miniaturisation. (Europawire link above; https://robbreport.com.sg/bang-olufsen-beo-grace-earphones/)
2. **Each stem is aluminium, polished by hand** until it is a mirror. (Maker page; https://www.urdesignmag.com/?p=179628) Note: "a single solid piece" is stated only by urdesignmag, not by B&O. Treat it as unverified and do not use it.
3. **A light you cannot see.** The case indicator hides behind 35 precision-drilled micro holes, and exists only while it glows. (Maker page)
4. **Made to outlive its kind.** With battery company Breathe, B&O reports over 2,000 charge cycles in lab tests, against a usual 500. (Maker page; Wallpaper link above)
5. **A centenary jewel.** It was launched in B&O's 100th year (founded 1925) and drawn from fine jewellery. (Europawire; urdesignmag)

---

## World check: "Quicksilver"

**What the real product gives us**
- The stem really is a hand-polished mirror. A still metal sea and the stem are the same surface, one flat and one rolled into a column.
- B&O itself photographed Grace in a pale sea shell and against a pink, cream and pale-blue dawn. The palette is true to the product.
- The case finish is literally called pearl-blasted. The case can be the pearl.
- The top cap, a ring, a groove and a raised button, already looks like a jeweller's setting. The silk thread belongs exactly there.
- Three concentric rings sit behind the stem (seam, rim, scoop). **They are the ripples, frozen.** This is the strongest link between product and world.

**What to change**
- Only metal may be born from quicksilver: stem, caps, grille. The head is matte black and must arrive another way. Let it be the still, dark reflection that the silver column gathers round.
- Let the scene's ripple rings settle into the radii of the head: 6.1 and 4.85.
- Dawn must be banded, with a dark horizon strip. A smooth pink gradient alone will make the stem look like grey plastic.
- Physics note: hung by its top cap, a real bud would tilt roughly 30 degrees, because the head's weight sits inward of the stem [E]. Hang it vertical for grace, or let it swing in tilted and settle upright.

**Sharpened version**
> At a shell-pink dawn, one drop falls into a mirror-still sea of liquid aluminium; the rings run out, turn, and come home as the rings of the earbud itself, while the silver draws up into one flawless column that hangs from a silk thread and holds the whole horizon as a single line of light.

---

## References

P = `https://images.ctfassets.net/8cd2csgvqd3m/`

**For modelling**
- Straight outer view, both buds: P`3p0BcGDxepXkK3h9QHKGJe/3dccb45f10fd2d4baefc722c90ab63e6/Packshot-Beo-Natural-Aluminium-Front-0007-s1200x1200px_2.png`
- Outer three-quarter, R bud; rings, scoop, skirt gap: P`7rVTN5y5VdAGU3ML02ghqg/05222cd473313a55b8c1b78a1c21cf38/Packshot-Beo-Natural-Aluminium-Front-0001-s1200x1200px_2.png`
- **Rear three-quarter of both buds; the only view of both slots and the four contacts** (Honey Tone): P`6BsypBBuWf5xbbuLxo8xlt/da87abbc05a844c05ffa92af9a0d332d/beograce-honey_tone-beauty-2-202603-1x1.webp.webp`
- Inner faces; pills, letters, tip opening: P`79H3sHm0OymmzBDV1mJHfM/538abdc2e549e86d7bf83eba3d58c995/Packshot-Beo-Natural-Aluminium-Front-0003-s1200x1200px_2.png`
- Nozzle and grille, tip removed: P`7AhpeCLlC9o86mlnPWDt1F/c9220001f218d7f766364201f2720162/Packshot-Beo-Natural-Aluminium-Front-0004-s1200x1200px_2.png`
- Top cap macro (Honey Tone): P`1nbZt35fuGAIxeZBZOlVlq/1dfadc7d4045484d3d1dd4a75be72f08/Packshot-Beo-Grace-Honey-Tone-Front-0011-s1200x1200px_3.png`
- Top cap macro (Natural Aluminium): https://design-milk.com/images/2026/02/Bang-Olufsen-Beo-Grace-earphones-10.jpg
- **Neck and stem junction, real photo:** https://i0.wp.com/blog.son-video.com/wp-content/uploads/2025/12/PXL_20251203_110223218.PORTRAIT.jpg?w=2800&ssl=1
- Rings, scoop, bottom cap, contact grooves on the lower edge, real photo: https://i0.wp.com/blog.son-video.com/wp-content/uploads/2025/12/PXL_20251203_110213265.PORTRAIT.jpg?w=2800&ssl=1

**Case**
- Closed, front: P`4gesevFKAnzV2S20Tu54pa/acbb8c8783bc0f18ec42b8331a2a3d6e/Packshot-Beo-Natural-Aluminium-Front-0009-s1200x1200px_2.png`
- Open, front, buds in: P`eivCQ4VjuLrFg45Ml8rti/cd024b5b73b87402101928c8b7128b79/Packshot-Beo-Natural-Aluminium-Front-0006-s1200x1200px_2.png`
- Open, side; slope, button, light: P`7vNxHZLxk5MZnafMkVme2x/6bc31a7e07ea5b465f937f4c0434ea96/Packshot-Beo-Natural-Aluminium-Front-0008-s1200x1200px_2.png`
- Case and buds, three-quarter: P`5OT4Ao8wtV233U9PEuRIR0/06ad4ca0598d6f9893061745153d1e5f/Packshot-Beo-Natural-Aluminium-Front-0005-s1200x1200px_2.png`
- Pearl-blast grain against polished lips, real photo: https://i0.wp.com/blog.son-video.com/wp-content/uploads/2025/12/PXL_20251209_143055312.PORTRAIT.jpg?w=1400&ssl=1

**Mood**
- Held against a dawn sky: P`6f4JmXwaZHJrIcWIq1697u/ff2003538073c242eed8e083758da675/beograce-natural-detail-14-202509-16x9.webp`
- Inside a sea shell: P`4vLoFuCQcia3ItfMsB1l7i/04424f5724238e4d07245c76257fa96d/beograce-natural-lifestyle-17-202603-1x1.webp`
- On a white flower: P`3Y9fq8yKf8ZsTPgKvnhMK1/94d9403d1e0f3f5923cb8d00d4c00a54/beograce-natural-detail-21-202509-4x5.webp`
- In the ear: P`aJFefet2j8icqNxfpIBdx/2dcf482ec8f1f33b8fd32cafbe28d901/beograce-aluminium-emotive-26-202509-16x9.webp`

**Best written review:** Son-Video, https://blog.son-video.com/en/2026/02/bang-olufsen-beo-grace-review-the-ultimate-luxury-bluetooth-earbuds

---

## Weakest points, in order
1. Neck shape and width: partly hidden in every photo.
2. Ear tip axis (+/-6 degrees) and the short axes of the tip and nozzle.
3. Depth of the finger scoop floor.
4. What the slots, pills and bright bottom-cap inserts do. Shapes are seen; functions are inferred.
