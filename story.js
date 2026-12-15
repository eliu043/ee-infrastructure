/* Infrastructure: Instruments of Power — scene script (v3: Kyiv cold open → ZNPP → supply → frontier → winter).
   Edit freely: durations (s), camera keyframes, callouts, captions.
   Camera keyframe: {t: seconds into scene, c:[lng,lat], z: zoom, p: pitch, b: bearing, e: 'io'|'lin'|'out'|'in'}
   Callout: {t, d (duration), ll:[lng,lat], title, sub, h (stem px), side: 'c'|'l'|'r'}
   layers: target opacity per named layer for the scene (anything omitted fades to 0).
   plantModel: the plant's 3D massing model (models/znpp.glb); it also fades out by itself below zoom ~12.
   imagerySeq: [[t, layer], ...] crossfades base imagery (2 s) — s2021, s2023, s2024, s2025, esri, dnb20260124 (VIIRS night, 24 Jan 2026).
   more: [[t, text], ...] further narration lines, t = seconds into the scene (spoken and captioned).
   stamps: [[t, text], ...] changes the top-right stamp during a scene.
   banks: {occ:[t0,t1], ua:[t0,t1]} lights the occupied left bank / Ukrainian-held right bank (banks.js, tools/make_banks.py).
   routeKinds: which analysed routes to draw ('diesel', 'crew-ua', 'crew-ru').
   doc: {t0, t1, head, title, paras, hl, sweep, source}: a treaty page over the dimmed map; {…} in paras is highlighted,
        sweeping in at the times in hl (s into the scene), sweep s each.
   fadeOut: [t0, t1] fades the whole frame to black (record mode; the last scene, for the loop).
   titleCard: true or {t0, t1}; capFrom / capUntil: show the caption only after / until this many seconds.
   Callouts can carry img (an article capture shown above the label, w units wide).
   sources: full citation for the scene · credit: the short version shown bottom-left while the slide is on.
   Total runtime = sum of durations (currently 5:26). tools/retime.py cuts time out of a scene. Keep each scene's first camera keyframe equal
   to the previous scene's last one, or the cut will jump. Bearings turn the short way round. */

const P = {
  znpp: [34.5881, 47.5102], enerhodar: [34.6567, 47.4986], tpp: [34.6250, 47.5076],
  nikopol: [34.3956, 47.5712], marhanets: [34.6167, 47.6417], zap: [35.139, 47.838],
  crossing: [34.646, 47.564], dam: [33.3706, 46.7781], melitopol: [35.3653, 46.8489],
  kyiv: [30.52, 50.45], kharkiv: [36.23, 49.99], odesa: [30.73, 46.48], dnipro: [35.05, 48.46], lviv: [24.03, 49.84],
  pond: [34.561, 47.512],            // OSM way 21507833, checked against imagery
  tppCanal: [34.6441, 47.5327],      // OSM way 239908337, thermal plant canal to the former reservoir
  spray: [34.5915, 47.5105],         // OSM spray ponds ("bassin de refrigération")
  kakhovskeMore: [35.03, 47.3825],   // OSM station where the disused Enerhodar branch leaves the network
  vesele: [34.93, 47.01],
};
const C = {
  kyivEnd: { c: [30.6, 50.35], z: 8.3, p: 50, b: 25 },
  hostageEnd: { c: [34.2, 47.75], z: 7.6, p: 45, b: 0 },
  lawEnd: { c: [34.56, 47.52], z: 10.4, p: 60, b: 10 },
  lifelineEnd: { c: [34.61, 47.505], z: 12.6, p: 64, b: 140 },
  occEnd: { c: [34.52, 47.53], z: 10.5, p: 58, b: 230 },
  drawEnd: { c: [34.6, 47.508], z: 13.4, p: 62, b: 210 },
  waterEnd: { c: [34.585, 47.513], z: 13.0, p: 62, b: 160 },
  repairEnd: { c: [34.625, 47.5076], z: 13.4, p: 66, b: 225 },
  depEnd: { c: [34.5881, 47.5102], z: 14.9, p: 72, b: 40 },
  supplyEnd: { c: [34.5, 47.45], z: 9.6, p: 58, b: 345 },
  frontierEnd: { c: [34.5, 47.57], z: 10.3, p: 64, b: 300 },
  winterEnd: { c: [31.6, 48.6], z: 5.3, p: 34, b: 2 },
};
const at = (t, k, e) => ({ t, ...k, e });

window.STORY = {
  title: 'Infrastructure: Instruments of Power', // text after ':' becomes the second line of the opening title
  // each chapter's narrative thread, coloured on its labels and the legend: energy (the power lines' red), water (the
  // cooling water's cyan), territory (the occupied side's red; the Ukrainian side is blue), supply (the diesel route's yellow)
  themes: { energy: '#ff4d3a', water: '#5cc8ff', territory: '#ff2d55', supply: '#ffd166' },
  chapterCards: false,       // the numbered chapter cards (record mode); off for the studio cut, which keeps only subtitles, legend and labels
  exaggeration: 6,            // vertical exaggeration in wide shots (shown on screen)
  exaggerationClose: 1,       // …easing to true scale in close-ups (zoom ≥ 13); above 1 the elevation data warps buildings and riverbanks
  places: P,
  // Earth Engine night lights (research/night-lights/gee_nightlights.py): VIIRS monthly, Sep–Nov 2021 median, EPSG:3857
  nightLights: { url: 'nightlights/viirs-2021-autumn.jpg', bounds: [21.5, 43.5, 41.5, 53.5] },
  scenes: [
  /* COLD OPEN · KYIV ────────────────────────────── */
  {
    id: 'kyiv', chapter: '', name: 'Kyiv', dur: 42.8,
    // opens close over the city with the January press, pinned where each story happened (news/, tools/capture_articles.mjs
    // + compose_articles.py; research/kyiv-articles/shortlist.md): the strikes on the heat and power plants, then the
    // 31 January failure of the weakened grid. Then the camera pulls back to the satellite view and the subtitles begin.
    capFrom: 18.6,
    vo: 'For a few hours on the last day of January this year, virtually all of Kyiv was submerged in darkness.',
    more: [[28, "A week earlier, from orbit, the capital still glowed."], [32.3, "In midwinter, a blackout is more than darkness. Heat, water and lifts for three million people all run on the same grid."]],
    layers: { dnb20260124: 1, esri: 0.5 },
    // the press opens over the city's streets (darkened imagery), then crossfades to the night pass as the camera pulls out
    layerKeys: { esri: [[0, 1], [16.5, 1], [20.5, 0]], dnb20260124: [[0, 0], [16.5, 0], [20.5, 1]] },
    dim: { layer: 'dnb20260124', t0: 30.5, t1: 34.3, from: 1, to: 0.05 },
    stamps: [[0, 'KYIV · JANUARY 2026 · PRESS'], [18, 'KYIV · 24 JAN 2026 · SATELLITE'], [30.5, 'KYIV · 31 JAN 2026 · ILLUSTRATION']],
    cam: [
      // turned to face north-west so the pins spread across the frame (Troieshchyna to the right); framed so every card
      // keeps ~170 px from the edges at 1920×1080
      { t: 0, c: [30.541, 50.4988], z: 11.7, p: 40, b: -45 },
      { t: 16.5, c: [30.5408, 50.4977], z: 11.85, p: 42, b: -50, e: 'lin' },   // a slow push while the cards build
      { t: 22, c: [30.52, 50.45], z: 8.9, p: 30, b: -20, e: 'io' },         // back out to the satellite view
      { t: 46, ...C.kyivEnd, e: 'io' },
    ],
    callouts: [
      { t: 1.2, d: 16, ll: [30.5209, 50.4462], img: 'news/interfax-0109.webp', title: 'Interfax-Ukraine · 9 Jan 2026', sub: 'City hall: 6,000 blocks without heat', h: 40, side: 'l' },
      { t: 3.8, d: 13.4, ll: [30.605, 50.531], img: 'news/hromadske-0113.webp', title: 'Hromadske · 13 Jan 2026', sub: 'Troieshchyna: four days without heat', h: 80, side: 'r' },
      { t: 6.4, d: 10.8, ll: [30.5644, 50.4427], img: 'news/kyivindependent-0124.webp', title: 'Kyiv Independent · 24 Jan 2026', sub: 'Metro bridge: line across the Dnipro cut', h: 50, side: 'r' },
      { t: 9, d: 8.2, ll: [30.5217, 50.4472], img: 'news/censor-0131.webp', title: 'Censor.NET · 31 Jan 2026, 11:25', sub: 'Khreshchatyk: the metro only a shelter', h: 260, side: 'c' },
      { t: 11.2, d: 6, ll: [30.6155, 50.4885], img: 'news/pravda-0131.webp', title: 'Ukrainska Pravda · 31 Jan 2026, 12:06', sub: 'Across the city', h: 450, side: 'c ring' },
      { t: 13.4, d: 3.8, ll: [30.6155, 50.4885], img: 'news/france24-0131.webp', title: 'France 24 · 31 Jan 2026', sub: 'A grid failure, after weeks of strikes', h: 240, side: 'c ring' },
      { t: 21.5, d: 8.5, ll: P.kyiv, title: 'Kyiv', sub: 'Night satellite pass · 24 January 2026', h: 90 },
      // not tied to a place: the precedent for the view from orbit, beside the city as the satellite pass comes up
      { t: 23, d: 7, ll: P.kyiv, img: 'news/nyt-2023.webp', title: 'The New York Times · 30 Mar 2023', sub: 'Winter 2022–23: the same darkness, seen from orbit', h: 175, side: 'l' },
      { t: 31.8, d: 10.7, ll: P.kyiv, title: 'Kyiv · 31 January 2026', sub: 'Blackout for a few hours', h: 90 },
    ],
    sources: 'Press, Jan 2026 (masthead, headline and date only): Interfax-Ukraine 9 Jan · Hromadske 13 Jan · Kyiv Independent 24 Jan · Censor.NET, Ukrainska Pravda, France 24 31 Jan · The New York Times 30 Mar 2023 · Imagery: Esri, Maxar, Earthstar Geographics · VIIRS Day/Night Band, NOAA-20 (NASA GIBS), 24 Jan 2026, ~01:30 local. The fade to dark is an illustration: the 31 Jan pass is moonlit snow and cannot show the outage',
    credit: 'Press: Interfax-Ukraine, Hromadske, Kyiv Independent, Censor.NET, Ukrainska Pravda, France 24, The New York Times · Night pass: VIIRS NOAA-20, 24 Jan 2026 · darkening is illustrative',   // short line for the bottom-left credits
  },
  /* HOSTAGE · FLIGHT TO ZNPP + TITLE ────────────── */
  {
    id: 'hostage', chapter: '', name: 'Infrastructure: Instruments of Power', dur: 12.5,
    vo: 'Hidden in plain sight is the slow violence of infrastructural warfare as Ukraine’s energy facilities are being held hostage.',
    layers: { lights: 0.85, s2021: 0.2, hillshade: 0.2, plant: 1, beacon: 1 },
    stamps: [[0, 'KYIV → ZAPORIZHZHIA NPP · 440 KM']],
    cam: [
      at(0, C.kyivEnd),
      { t: 11, c: [32.8, 49.0], z: 6.4, p: 40, b: 70, e: 'io' },
      at(12.5, C.hostageEnd, 'io'),
    ],
    callouts: [
      { t: 6, d: 5, ll: P.znpp, title: 'Zaporizhzhia NPP', sub: 'Occupied since March 2022', h: 70 },
    ],
    sources: 'Night lights: NASA Black Marble (2016, pre-war baseline)',
    credit: 'Night lights: NASA Black Marble 2016',   // short line for the bottom-left credits
  },
  /* LAW · WORKS CONTAINING DANGEROUS FORCES ───── */
  {
    id: 'law', chapter: '', name: 'Works containing dangerous forces', dur: 41,
    stamp: 'AP I · ART. 56',
    vo: 'International humanitarian law sets dams and nuclear power stations apart as works containing dangerous forces. They must not be attacked, and military positions should not be placed near them.',
    more: [[24.5, 'Power lines, roads, reservoirs and canals once carried everyday life.'],
           [30, 'At Zaporizhzhia Nuclear Power Plant (ZNPP), each has been turned into an instrument of power: cut, drained, fortified, held hostage.']],
    // the treaty itself, over the dimmed map, while the opening subtitle says what it says; {…} = highlighted
    // (text: ICRC IHL Databases, AP I Art. 56, checked 15 Dec 2026; […] marks text left out)
    doc: {
      t0: 0.6, t1: 10.8, hl: [2.2, 5.4], sweep: 1.8,
      head: 'Protocol Additional to the Geneva Conventions of 12 August 1949, and relating to the Protection of Victims of International Armed Conflicts (Protocol I), 8 June 1977',
      title: 'Article 56 — Protection of works and installations containing dangerous forces',
      paras: [
        '1. {Works or installations containing dangerous forces, namely dams, dykes and nuclear electrical generating stations, shall not be made the object of attack}, even where these objects are military objectives, if such attack may cause the release of dangerous forces and consequent severe losses among the civilian population. […]',
        '2.–4. […]',
        '5. {The Parties to the conflict shall endeavour to avoid locating any military objectives in the vicinity of the works or installations mentioned in paragraph 1.} Nevertheless, installations erected for the sole purpose of defending the protected works or installations from attack are permissible […]',
        '6. […]',
        '7. In order to facilitate the identification of the objects protected by this article, the Parties to the conflict may mark them with a special sign consisting of a group of three bright orange circles placed on the same axis […]',
      ],
      source: 'Text: ICRC, IHL Databases · […] text left out',
    },
    layers: { s2024: 0.9, hillshade: 0.35, plant: 1, grid: 0.8, gridflow: 0.6, roads: 0.7, routes: 0.8, rail: 0.6,
      reservoir: 0.5, water: 1, fort: 1, frontline: 0.7 },
    routeKinds: ['diesel', 'crew-ua', 'crew-ru'],
    cam: [
      at(0, C.hostageEnd),
      { t: 10, c: [34.17, 47.71], z: 7.72, p: 46, b: 3, e: 'io' },    // a slow drift while the treaty is read
      { t: 18, c: [33.98, 47.18], z: 8.1, p: 48, b: 15, e: 'io' },     // dam and plant in one view
      { t: 25.5, c: [34.1, 47.25], z: 8.4, p: 52, b: 35, e: 'lin' },
      { t: 34.5, c: [34.55, 47.52], z: 10.2, p: 60, b: 330, e: 'io' },   // down to the plant
      at(41, C.lawEnd, 'io'),
    ],
    callouts: [
      { t: 13, d: 12.5, ll: [33.37, 46.778], title: 'Kakhovka dam', sub: 'Destroyed 6 June 2023 · AP I Art. 56', h: 90, side: 'l' },
      { t: 14, d: 11.5, ll: P.znpp, title: 'Zaporizhzhia NPP', sub: 'Occupied since March 2022 · AP I Art. 56(5)', h: 110, side: 'r' },
      { t: 36, d: 4.5, ll: P.crossing, title: 'Cut', sub: 'Power lines', h: 70, side: 'r' },
      { t: 37, d: 3.5, ll: [34.33, 47.45], title: 'Drained', sub: 'Kakhovka reservoir', h: 60, side: 'l' },
      { t: 38, d: 2.5, ll: [34.5258, 47.5186], title: 'Fortified', sub: 'Trenches and positions', h: 110, side: 'l' },
      { t: 39, d: 2, ll: P.znpp, title: 'Held hostage', sub: 'Zaporizhzhia NPP', h: 230 },   // above 'Cut' (labels are 18 px, per the studio layout)
    ],
    sources: 'Additional Protocol I to the Geneva Conventions (1977), Art. 56 (text: ICRC IHL Databases) · Imagery: Sentinel-2 cloudless 2024, EOX · Lines, roads, rail: OpenStreetMap',
    credit: 'AP I Art. 56 · Sentinel-2 2024, EOX · OpenStreetMap',   // short line for the bottom-left credits
  },
  /* 01 ─────────────────────────────────────────── */
  {
    id: 'lifeline', theme: 'energy', chapter: '01', name: 'Lifeline', dur: 19,
    stamp: 'PEACETIME · 1984–2022',
    vo: "During peace time, the ZNPP was Ukraine's energy lifeline: Six reactors, six gigawatts, comprising roughly a fifth of the country’s electricity.",
    more: [[12.5, "All of which was carried away on seven-hundred-fifty and three-hundred-thirty kilovolt lines."]],
    layers: { s2021: 1, hillshade: 0.35, grid: 0.9, gridflow: 0.9, znpp: 1, particles: 1, plant: 1, plantModel: 1 },
    flow: 1,
    cam: [
      at(0, C.lawEnd),
      { t: 5, c: [34.62, 47.53], z: 11.2, p: 62, b: 20, e: 'io' },
      { t: 16, c: P.znpp, z: 13.6, p: 68, b: 95, e: 'io' },
      at(19, C.lifelineEnd, 'io'),
    ],
    callouts: [
      { t: 4, d: 14.5, ll: P.znpp, title: 'Zaporizhzhia NPP', sub: '6 × VVER-1000 reactors · ~6 GW · largest in Europe', h: 120 },
      { t: 8, d: 10.5, ll: P.enerhodar, title: 'Enerhodar', sub: 'District heat from the plant', h: 80, side: 'r' },
      { t: 12, d: 6.5, ll: P.tpp, title: 'Zaporizhzhia thermal plant', sub: '330 kV switchyard', h: 50, side: 'l' },
      { t: 16, d: 2.5, ll: [34.58, 47.535], title: '750 kV / 330 kV export lines', sub: 'Roughly a fifth of national generation', h: 60, side: 'r' },   // right: at 18 px it ran off the left edge
    ],
    sources: 'Lines: OpenStreetMap (power=line, ≥150 kV) · Imagery: Sentinel-2 cloudless 2021, EOX',
    credit: 'Lines: OpenStreetMap',   // short line for the bottom-left credits
  },
  /* 02 ─────────────────────────────────────────── */
  {
    id: 'occupation', theme: 'territory', chapter: '02', name: 'Occupation', dur: 23,
    stamp: '04 · 03 · 2022',
    vo: "After the 2022 Russian occupation of the left bank of the Dnipro River, ZNPP became an instrument of coercion.",
    more: [[11.8, "The river became the new front line. Across it, Nikopol and Marhanets remained under Ukrainian control, within sight of the reactors."]],
    layers: { s2021: 1, hillshade: 0.35, reservoir: 0.6, frontline: 1, grid: 0.35, znpp: 0.6, plant: 1, plantModel: 1 },
    // the two banks light up as they are named: the occupied left bank, then the Ukrainian-held right bank across the river
    // [fade in at, fade out at]; no end = hold to the cut, then fade with the next scene
    banks: { occ: [4], ua: [15] },
    cam: [
      at(0, C.lifelineEnd),
      { t: 5, c: [34.5, 47.53], z: 10.2, p: 55, b: 200, e: 'io' },
      at(23, C.occEnd, 'io'),
    ],
    callouts: [
      // placed so the four 18 px labels don't overlap: Seized to the left of the plant, Nikopol and Frontline raised
      { t: 1.6, d: 20.4, ll: P.znpp, title: 'Seized 4 March 2022', sub: 'Left (south) bank — under Russian occupation', h: 150, side: 'l' },
      { t: 5, d: 17, ll: P.nikopol, title: 'Nikopol', sub: 'Right bank — Ukrainian-held', h: 140, side: 'r' },
      { t: 7, d: 15, ll: P.marhanets, title: 'Marhanets', sub: 'Right bank — Ukrainian-held', h: 50, side: 'r' },
      { t: 10, d: 12, ll: [34.47, 47.535], title: 'Frontline', sub: 'Runs along the Dnipro / Kakhovka reservoir', h: 210, side: 'l' },
    ],
    sources: 'Reservoir outline: OSM, 2023-05-01 · Frontline drawn schematically along the river',
    credit: 'Reservoir: OSM · frontline schematic',   // short line for the bottom-left credits
  },
  /* 03 ─────────────────────────────────────────── */
  {
    id: 'draw', theme: 'water', chapter: '03', name: 'It cannot be switched off', dur: 26,
    stamp: 'COLD SHUTDOWN · SINCE SEPT 2022',
    vo: 'Though ZNPP has ceased to generate electricity, it cannot simply be switched off, continuing to draw on energy and water on an increasingly militarized landscape until Russia eventually connects it to their national grid.',
    more: [[18.2, "Although the six reactors have been shut down, the need for cooling at every hour of the day remains."]],
    layers: { s2021: 1, hillshade: 0.3, plant: 1, znpp: 0.5, frontline: 0.4, plantModel: 1 },
    cam: [
      at(0, C.occEnd),
      { t: 7, c: [34.60, 47.505], z: 13.2, p: 60, b: 200, e: 'io' },
      at(26, C.drawEnd, 'lin'),
    ],
    callouts: [
      { t: 3, d: 22, ll: P.znpp, title: 'Energy', sub: 'Cooling never stops', h: 120 },
      { t: 7, d: 18, ll: P.spray, title: 'Water', sub: 'Spray ponds and cooling pond', h: 60, side: 'l' },
    ],
    sources: 'Imagery: Sentinel-2 cloudless 2021, EOX',
  },
  /* 04 ─────────────────────────────────────────── */
  {
    id: 'water', theme: 'water', chapter: '04', name: 'Water', dur: 48.3,
    stamp: '2021',
    vo: "Following the 2023 draining of Kakhovka Reservoir that once replenished the cooling pond, ZNPP has come to rely on newly drilled wells, as the remaining water in the nearby Zaporizhzhia Thermal Power Plant’s canals ran down.",
    more: [[18.1, "Beyond its old shores, the land is drying, the irrigated fields of the south bank most of all."], [24.8, "And the cooling pond itself has shrunk by about a third since 2023."], [32.6, "Eleven wells now stand between six reactors and the heat they still produce."], [39.6, "In 2025, a dam was built across the intake channel, holding what water remains in a smaller pond."]],
    layers: { s2021: 1, hillshade: 0.35, plant: 0.6, water: 1, wells: 0, plantModel: 1 },
    imagerySeq: [[0, 's2021'], [8, 's2023'], [21.6, 's2024'], [29.6, 'esri'], [39.1, 's2025']],
    overlaySeq: [[0, null], [11.5, 'ndvi-2021'], [15.5, 'ndvi-2025'], [18.1, 'ndmi-change'], [22.6, null]],
    stamps: [[0, '2021 · RESERVOIR FULL'], [7.5, 'JUNE 2023 · DAM DESTROYED'], [11.5, 'VEGETATION · 2021'], [15.5, 'VEGETATION · 2025'], [18.1, 'DRYING · 2024–26 vs 2019–22'],
             [22.1, '2024 · COOLING POND'], [29.6, 'SPRAY PONDS · WELLS SINCE AUG 2023'], [39.1, '2025 · POND AND CANALS']],
    chart: { series: 'pond', t0: 22.6, t1: 29.6, draw: 4, title: 'COOLING POND + CHANNELS · WATER AREA', note: 'Sentinel-2 monthly (GEE), pond + channels within 250 m, MNDWI > 0' },
    wellsOn: [29.6, 39.1],
    cam: [
      at(0, C.drawEnd),
      { t: 3, c: [34.25, 47.42], z: 9.6, p: 56, b: 290, e: 'io' },
      { t: 10, c: [34.3, 47.27], z: 8.35, p: 38, b: 350, e: 'io' },
      { t: 21.6, c: [34.33, 47.29], z: 8.45, p: 42, b: 362, e: 'lin' },
      { t: 28.6, c: [34.565, 47.51], z: 12.9, p: 58, b: 200, e: 'io' },
      { t: 31.6, c: [34.5916, 47.5102], z: 15.4, p: 55, b: 200, e: 'io' },
      { t: 39.1, c: [34.5916, 47.5102], z: 15.6, p: 58, b: 235, e: 'lin' },
      at(48.3, C.waterEnd, 'io'),
    ],
    callouts: [
      { t: 1.6, d: 5.4, ll: P.pond, title: 'Cooling pond', sub: 'Topped up from the Kakhovka reservoir', h: 90, side: 'l' },
      { t: 5, d: 6, ll: [33.95, 47.25], title: 'Kakhovka reservoir', sub: '~2,040 km² of water each summer, 2019–22', h: 70 },
      { t: 16, d: 5.6, ll: [33.95, 47.25], title: 'The bed turns green', sub: 'Water 2,040 → 120 km²; 1,360 km² vegetated by summer 2025', h: 70 },
      { t: 18.6, d: 4, ll: [34.35, 47.39], title: 'The land dries', sub: 'Moisture index down 0.10–0.12 on both banks · irrigated fields most', h: 60, side: 'r' },
      { t: 22.6, d: 6, ll: P.pond, title: 'Cooling pond', sub: 'No longer refilled · ~1 cm a day lost (Aug 2023)', h: 120, side: 'r' },
      { t: 31.1, d: 6, ll: [34.5916, 47.5102], title: '11 groundwater wells · ~250 m³/h', sub: 'Feed the spray ponds that cool the six shut-down reactors (IAEA, Nov 2023)', h: 150 },
      { t: 37.1, d: 2, ll: [34.5965, 47.5075], title: 'Reported around the spray-pond perimeter', sub: 'Individual well sites not published or visible in available imagery', h: 60, side: 'r' },
      { t: 39.1, d: 9.2, ll: P.tppCanal, title: 'Thermal plant canals', sub: 'Pumped into the pond until depleted', h: 80, side: 'r' },
      { t: 40.6, d: 7.7, ll: [34.556, 47.502], title: 'Pond water down about a third since 2023', sub: 'Sentinel-2, to Oct 2026 · McKenzie: 9.60 → 8.66 km², 2022–25 · intake dam, 2025', h: 70, side: 'l' },
    ],
    sources: 'Sentinel-2 (Google Earth Engine): late-summer NDVI / NDMI composites, monthly water area · Imagery: Sentinel-2 cloudless (EOX), Esri · Wells: IAEA via NEI (2023) · Pond area 2022–25: McKenzie Intelligence / Greenpeace Ukraine',
    credit: 'Sentinel-2 via Google Earth Engine · wells: IAEA via NEI · pond 2022–25: McKenzie Intelligence / Greenpeace Ukraine',   // short line for the bottom-left credits
  },
  /* 05 ─────────────────────────────────────────── */
  {
    id: 'dependency', theme: 'energy', chapter: '05', name: 'Sovereignty becomes dependency', dur: 14.5,
    stamp: 'POWER FLOWS IN',
    vo: "Energy sovereignty becomes dependency – the plant that once sent power out across Ukraine now draws it in, through the same lines that are shelled and repaired.",
    layers: { esri: 1, hillshade: 0.2, plant: 1, znpp: 1, particles: 1, plantModel: 1 },
    flow: -1,
    cam: [
      at(0, C.waterEnd),
      { t: 3, c: P.znpp, z: 14.6, p: 70, b: 270, e: 'io' },
      at(14.5, C.depEnd, 'lin'),
    ],
    callouts: [
      { t: 2, d: 12, ll: P.znpp, title: 'Power flows in, not out', sub: 'Cooling pumps run on grid electricity', h: 110 },
    ],
    sources: 'Imagery: Esri World Imagery',
  },
  /* 06 ─────────────────────────────────────────── */
  {
    id: 'repair', theme: 'energy', chapter: '06', name: 'Shelling and repair', dur: 37.5,
    stamp: '',   // driven by the timeline
    vo: "Repairs now need local ceasefires, brokered by the IAEA, to enable crews to carry them out.",
    more: [[8.4, "But the line crossing the river inevitably crosses the front. Crews have repaired it on pylons a hundred metres above the drained reservoir."],
           [19.5, "In September 2025, damage about one and a half kilometres from the plant cut its last remaining power line, forcing it to run on diesel for a month."],
           [30.8, "By August 2026, the plant had lost off-site power twenty-six times."]],
    layers: { s2024: 1, hillshade: 0.35, plant: 1, znpp: 1, particles: 0.9, zones: 1, frontline: 0.5, timeline: 1, log: 1, grid: 0.15, routes: 0.9, plantModel: 1 },
    routeKinds: ['crew-ua', 'crew-ru'],
    flow: 1,
    dates: [[0, '2022-03-04'], [1.6, '2022-03-04'], [8, '2025-06-01'], [21, '2025-09-23'], [33, '2026-08-20'], [36.5, '2026-11-24'], [37.5, '2026-11-24']],
    cam: [
      at(0, C.depEnd),
      { t: 2, c: [34.45, 47.72], z: 8.9, p: 48, b: 190, e: 'io' },     // the two lines north
      { t: 10, c: P.crossing, z: 12.4, p: 72, b: 120, e: 'io' },        // the span over the Dnipro
      { t: 17.5, c: P.crossing, z: 12.6, p: 72, b: 90, e: 'lin' },
      { t: 21.5, c: [34.60, 47.52], z: 12.6, p: 66, b: 200, e: 'io' },  // Z7, near the plant
      { t: 29, c: [34.60, 47.52], z: 12.8, p: 66, b: 175, e: 'lin' },
      { t: 33.5, c: [34.5, 47.6], z: 11.0, p: 62, b: 150, e: 'io' },    // north bank
      at(37.5, C.repairEnd, 'io'),
    ],
    callouts: [
      { t: 2.2, d: 6, ll: [34.6236, 47.8325], title: 'Dniprovska 750 kV', sub: 'Main line', h: 60 },
      { t: 3.2, d: 5, ll: [34.42, 47.6], title: 'Ferosplavna-1 330 kV', sub: 'Backup line', h: 60, side: 'l' },
      { t: 10, d: 8, ll: P.crossing, title: 'Z6 · span over the Dnipro', sub: 'The frontline', h: 170 },   // above 'Repaired 100 m above water'
      { t: 13.5, d: 4.5, ll: [34.655, 47.585], title: 'Repaired 100 m above water', sub: 'June 2026', h: 40, side: 'r' },
      { t: 21.5, d: 8, ll: [34.598, 47.522], title: 'Z7 · ~1.5 km from the plant', sub: '23 Sep 2025 · one month on diesel', h: 70 },
      { t: 33.5, d: 3.5, ll: [34.48, 47.61], title: 'Z1 · north bank', sub: '20 Aug 2026 · 26th loss', h: 70, side: 'l' },
    ],
    sources: 'Outages: IAEA updates via WNA (compiled 2026-11-19) · Damage zones: our reading of IAEA locations (approximate) · Crew routes: OSM shortest road distance',
    credit: 'Outages: IAEA via WNA · damage zones approximate · crew routes: OSM',   // short line for the bottom-left credits
  },
  /* 07 ─────────────────────────────────────────── */
  {
    id: 'supply', theme: 'supply', chapter: '07', name: 'Diesel by road', dur: 15.5,
    stamp: 'SUPPLY BY ROAD · OSM 2026',
    vo: "Diesel generators arrive by road, through active war zones at the risk of Russian attacks.",
    more: [[9.2, "Forty-five deadly events have been recorded within two kilometres of the route."]],
    layers: { s2024: 0.8, hillshade: 0.35, plant: 1, roads: 1, routes: 1, trucks: 1, rail: 1, railDisused: 1, supplyEvents: 1, frontline: 0.6, plantModel: 1 },
    routeKinds: ['diesel'],
    cam: [
      at(0, C.repairEnd),
      { t: 1.6, c: P.znpp, z: 13.6, p: 66, b: 10, e: 'io' },
      { t: 8, c: [35.0, 47.12], z: 8.3, p: 52, b: 340, e: 'io' },
      { t: 15.2, c: [34.95, 47.2], z: 8.5, p: 54, b: 352, e: 'lin' },
      at(15.5, C.supplyEnd, 'io'),
    ],
    callouts: [
      { t: 1.6, d: 5.4, ll: [34.584, 47.5135], title: '20 reserve diesel generators', sub: 'The only power during a blackout', h: 150, side: 'l' },
      { t: 7.5, d: 7.7, ll: P.melitopol, title: 'Melitopol → ZNPP', sub: '126 km by road', h: 80 },
      { t: 9.5, d: 5.7, ll: P.vesele, title: '45 fatal events within 2 km', sub: 'UCDP, Feb 2022 – Sep 2026', h: 60, side: 'l' },
    ],
    sources: 'Roads & rail: OpenStreetMap, 24 Nov 2026 · Events: UCDP GED 26.1 + candidate 2026, fatal events only · Routes are shortest road distance, not observed convoys',
    credit: 'Roads & rail: OSM · events: UCDP GED · routes modelled, not observed',   // short line for the bottom-left credits
  },
  /* 08 ─────────────────────────────────────────── */
  {
    id: 'frontier', theme: 'territory', chapter: '08', name: 'Frontier', dur: 26.5,
    stamp: '',  // driven by event accumulation after t=12
    stamps: [[0, 'FORTIFICATIONS · JUNE–OCTOBER 2025']],
    vo: "Trenches are carved into the soil surrounding ZNPP, and fighting positions turn the landscape into a military frontier, from which Ukrainian towns across the river are shelled.",
    more: [[14.5, "Across the drained reservoir, Nikopol has recorded more deadly strikes than any other town near the plant."], [22, "Marhanets, too, lies within range."]],
    layers: { s2024: 1, hillshade: 0.4, plant: 1, fort: 1, ucdp: 1, frontline: 0.8, trenches: 1, artillery: 1 },
    banks: { occ: [8], ua: [8] },   // once the camera pulls back: who holds which bank (red occupied, blue Ukrainian-held)
    dates: [[0, '2022-02-24'], [9, '2022-02-24'], [24, '2026-11-24'], [26.5, '2026-11-24']],
    datesFrom: 9,
    imagerySeq: [[0, 's2024'], [1.6, 'esri'], [11, 's2024']],
    cam: [
      at(0, C.supplyEnd),
      { t: 1.6, c: [34.5265, 47.5188], z: 15.2, p: 52, b: 20, e: 'io' },
      { t: 4.5, c: [34.5415, 47.5275], z: 15.0, p: 52, b: 50, e: 'io' },
      { t: 8, c: [34.587, 47.511], z: 14.4, p: 52, b: 100, e: 'io' },
      { t: 14, c: [34.53, 47.565], z: 10.9, p: 66, b: 335, e: 'io' },
      { t: 24, c: [34.51, 47.57], z: 10.6, p: 66, b: 310, e: 'lin' },
      at(26.5, C.frontierEnd, 'io'),
    ],
    callouts: [
      { t: 1.6, d: 2.9, ll: [34.5258, 47.5186], title: 'Zig-zag fighting trenches · west bank', sub: 'Extended and linked into one trench, June 2025', h: 80 },
      { t: 4, d: 4, ll: [34.5418, 47.527], title: 'Checkpoint, vehicle scrapes, ammunition store?', sub: 'North-west bank of the cooling pond', h: 70, side: 'r' },
      { t: 7.5, d: 5, ll: [34.5862, 47.5172], title: '11 sangars on the plant perimeter', sub: 'Raised guard posts, most in anti-drone cages, June 2025', h: 90, side: 'l' },
      { t: 14, d: 11.5, ll: P.nikopol, title: 'Nikopol', sub: 'Most deadly events of any town near the plant · UCDP', h: 90 },
      { t: 15, d: 10.5, ll: P.marhanets, title: 'Marhanets', sub: 'Across the drained reservoir', h: 70, side: 'r' },
    ],
    sources: 'Fortifications: traced from McKenzie Intelligence / Greenpeace Ukraine (Pléiades Neo, Jun–Oct 2025), approximate · Events: UCDP GED, fatal events only (n = 829)',
    credit: 'Fortifications traced from McKenzie Intelligence / Greenpeace Ukraine · events: UCDP GED (fatal only)',   // short line for the bottom-left credits
  },
  /* 09 ─────────────────────────────────────────── */
  {
    id: 'winter', chapter: '09', name: 'Winter', dur: 19.1,
    stamp: 'WINTER 2026–27',
    vo: 'As winter approaches, more cities across Ukraine are bracing for long dark months while ZNPP remains suspended between occupation, disrepair, and the threat of nuclear catastrophe.',
    layers: { eeLights: 1, lights: 1, s2024: 0.18, hillshade: 0.25, plant: 1, beacon: 1 },
    imagerySwap: { from: 'eeLights', to: 'lights', t0: 1.6, t1: 4 },   // measured pre-war lights (Earth Engine) → Black Marble
    dim: { t0: 5, t1: 15.5, from: 1, to: 0.12 },                        // …then the illustrative fade
    capUntil: 15.4,                                                     // the last line ends ~15.0 s
    fadeOut: [15.6, 18.6],                                              // …then to full black, held 2 s, and the film loops to Kyiv
    stamps: [[0, 'NIGHT LIGHTS · SEP–NOV 2021 · VIIRS (EARTH ENGINE)'], [2.5, 'NIGHT LIGHTS · NASA BLACK MARBLE · PRE-WAR'], [5.5, 'WINTER 2026–27 · DIMMING ILLUSTRATIVE']],
    cam: [
      at(0, C.frontierEnd),
      { t: 7, c: [32.0, 48.6], z: 5.4, p: 30, b: 350, e: 'io' },
      at(18, C.winterEnd, 'lin'),
      at(19.1, C.winterEnd),
    ],
    callouts: [
      { t: 7, d: 10, ll: P.kyiv, title: 'Kyiv', sub: '', h: 30 },
      { t: 8, d: 9, ll: P.kharkiv, title: 'Kharkiv', sub: '', h: 30 },
      { t: 9, d: 8, ll: P.odesa, title: 'Odesa', sub: '', h: 30 },
      { t: 10, d: 7, ll: P.dnipro, title: 'Dnipro', sub: '', h: 30 },
      { t: 11, d: 6, ll: P.znpp, title: 'ZNPP', sub: 'Suspended', h: 20, side: 'l' },   // low, under the Dnipro label
    ],
    sources: 'Night lights: NOAA VIIRS DNB monthly (VCMSLCFG), Sep–Nov 2021 median, via Google Earth Engine (studio EE_VIIRS method) · then NASA Black Marble 2016 · lights dimmed for illustration, not a measurement of 2026 outages',
    credit: 'VIIRS monthly 2021 via Earth Engine · NASA Black Marble 2016 · dimming illustrative',   // short line for the bottom-left credits
  },
  ],
};
