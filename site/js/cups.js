// How each pair sits in its cup. foil: cup colour. pose: position (mm) and rotation (radians) of each bud. short: label on the box.
const pose = { right: { at: [8.5, 15, 3], rot: [-0.75, 0.45, -0.2] }, left: { at: [-8.5, 14, -3], rot: [-0.7, -0.5, 0.3] } };
export const cups = {
  _: { pose },
  'beo-grace': { foil: '#efd6da', pose },
  'noble-prestige': { foil: '#f0952a', pose },
  'devialet-gemini': { foil: '#d42a43', pose },
};
