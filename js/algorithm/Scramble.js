import { FACES, OPPOSITE_FACE } from '../config/constants.js';

const MODIFIERS = ['', "'", '2'];

export function generateScrambleSteps(stepCount = 20) {
  const steps = [];
  let lastFace = null;
  let prevFace = null;

  while (steps.length < stepCount) {
    const face = FACES[Math.floor(Math.random() * FACES.length)];
    if (face === lastFace) continue;
    if (prevFace && OPPOSITE_FACE[prevFace] === face && Math.random() < 0.45) continue;

    const modifier = MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)];
    steps.push(`${face}${modifier}`);
    prevFace = lastFace;
    lastFace = face;
  }

  return steps;
}
