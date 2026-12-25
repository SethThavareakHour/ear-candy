// How each pair sits in its dish. well: colour of the dish's floor, if it needs its own. pose: position (mm) and rotation (radians) of each bud. short: label on the box.
const pose = { right: { at: [8.5, 15, 3], rot: [-0.75, 0.45, -0.2] }, left: { at: [-8.5, 14, -3], rot: [-0.7, -0.5, 0.3] } };
export const cups = {
  _: { pose },
  'beo-grace': { pose },
  'noble-prestige': { pose },
  'devialet-gemini': { well: '#cfb8aa', pose },
};
