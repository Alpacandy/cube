import { STAGE_NAMES } from '../config/constants.js';

function invertMove(move) {
  if (move.endsWith('2')) return move;
  if (move.endsWith("'")) return move[0];
  return `${move}'`;
}

export function buildRestorePlan(history) {
  const inverse = [...history].reverse().map(invertMove);
  const stages = STAGE_NAMES.map((name) => ({ name, steps: [] }));
  if (!inverse.length) return { stages, allSteps: [] };

  const chunkSize = Math.ceil(inverse.length / STAGE_NAMES.length);
  inverse.forEach((step, index) => {
    const stageIndex = Math.min(Math.floor(index / chunkSize), STAGE_NAMES.length - 1);
    stages[stageIndex].steps.push(step);
  });

  return { stages, allSteps: inverse };
}
