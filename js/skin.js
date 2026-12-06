/* The room's hang, in four tones, picked with ?skin=. The tone table is read
   before the scene is built, so a skin is a different hang of the room rather
   than a filter laid over a warm picture after the fact.

     riad   — the shipped hang. A salon at midday: lime-white plaster, sand
              tadelakt, daylight off the zellige and a warm bounce into the
              carved ceiling. The pictures stay the only saturated things.
     grade  — the portfolio's own cool hang: slate fog and lights instead of
              sunlit plaster, deeper vignette, a cool bias in the grade pass.
     hud    — the portfolio's chrome over the room as it was first lit, warm
              and unswept.
     veil   — the cool hang plus the portfolio's background stack laid around
              the frame, masked clear of the pictures. */
const SKIN = ((location.search.match(/[?&]skin=(\w+)/) || [])[1]) || 'riad';
document.body.classList.add('skin-' + SKIN);

const PRESETS = {
  riad: {
    fog: 0x5c4630, fogDensity: 0.0034,
    hemiSky: 0xffe8c2, hemiGround: 0x9c7850, hemiIntensity: 0.82,
    sun: 0xffca7a, spot: 0xffcf84, fill: 0xffb866, bounce: 0xedd7b6,
    exposure: 1.0, cool: 0, vignette: 0.36, grain: 0.008
  },
  grade: {
    /* the cool hang is the clean one: less dust on the negative, a little more
       light in the upper volume, and a fog that reads as evening air rather
       than as a room that has not been swept */
    fog: 0x39414e, fogDensity: 0.0058,
    hemiSky: 0xe6efff, hemiGround: 0x4a5566, hemiIntensity: 1.4,
    sun: 0xd8e5ff, spot: 0xc9daff, fill: 0xa9c2e8, bounce: 0xe4ebf5,
    exposure: 1.04, cool: 1, vignette: 0.36, grain: 0.007
  },
  hud: {
    fog: 0x8a8071, fogDensity: 0.0068,
    hemiSky: 0xfff2dd, hemiGround: 0xa8957a, hemiIntensity: 1.5,
    sun: 0xfff2dc, spot: 0xffd9a4, fill: 0xffd8a8, bounce: 0xf1e8db,
    exposure: 1.05, cool: 0, vignette: 0.32, grain: 0.013
  }
};

/* `veil` is the cool hang with the portfolio's background stack laid over it,
   so it borrows grade's table and keeps its own body class for the CSS. */
const TONE = Object.assign({}, PRESETS[SKIN === 'veil' ? 'grade' : SKIN] || PRESETS.riad);
