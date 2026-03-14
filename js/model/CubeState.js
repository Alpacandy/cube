const EPSILON = 0.001;

export class CubeState {
  constructor() {
    this.history = [];
    this.cubelets = [];
  }

  bindCubelets(cubelets) {
    this.cubelets = cubelets;
    this.captureSnapshot();
  }

  captureSnapshot() {
    for (const cubelet of this.cubelets) {
      cubelet.userData.initialPos = cubelet.position.clone();
      cubelet.userData.initialQuat = cubelet.quaternion.clone();
      cubelet.userData.coord = cubelet.position.clone();
    }
  }

  recordMove(move) {
    this.history.push(move);
  }

  clearHistory() {
    this.history = [];
  }

  getHistory() {
    return [...this.history];
  }

  isSolved() {
    return this.cubelets.every((cubelet) => {
      const p0 = cubelet.userData.initialPos;
      const q0 = cubelet.userData.initialQuat;
      const posOk = cubelet.position.distanceTo(p0) < EPSILON;
      const rotOk = 1 - Math.abs(cubelet.quaternion.dot(q0)) < EPSILON;
      return posOk && rotOk;
    });
  }
}
