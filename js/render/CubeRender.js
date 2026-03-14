import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { FACE_COLORS } from '../config/constants.js';

const FACE_TO_AXIS = {
  U: { axis: 'y', layer: 1, sign: -1 },
  D: { axis: 'y', layer: -1, sign: 1 },
  F: { axis: 'z', layer: 1, sign: -1 },
  B: { axis: 'z', layer: -1, sign: 1 },
  R: { axis: 'x', layer: 1, sign: -1 },
  L: { axis: 'x', layer: -1, sign: 1 },
};

export class CubeRender {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020617);
    this.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    this.camera.position.set(5, 5, 7);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.cubelets = [];

    this.setupLights();
    this.createCube();
    this.animate();
    window.addEventListener('resize', () => this.onResize());
  }

  setupLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(8, 10, 6);
    this.scene.add(dir);
  }

  getColorForFace(x, y, z, materialFaceIndex) {
    const map = [
      x === 1 ? FACE_COLORS.R : FACE_COLORS.X,
      x === -1 ? FACE_COLORS.L : FACE_COLORS.X,
      y === 1 ? FACE_COLORS.U : FACE_COLORS.X,
      y === -1 ? FACE_COLORS.D : FACE_COLORS.X,
      z === 1 ? FACE_COLORS.F : FACE_COLORS.X,
      z === -1 ? FACE_COLORS.B : FACE_COLORS.X,
    ];
    return map[materialFaceIndex];
  }

  createCube() {
    const size = 0.95;
    const geo = new THREE.BoxGeometry(size, size, size);
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;
          const mats = Array.from({ length: 6 }).map((_, faceIndex) =>
            new THREE.MeshStandardMaterial({ color: this.getColorForFace(x, y, z, faceIndex) })
          );
          const mesh = new THREE.Mesh(geo, mats);
          mesh.position.set(x, y, z);
          mesh.userData.coord = new THREE.Vector3(x, y, z);
          this.cubelets.push(mesh);
          this.root.add(mesh);
        }
      }
    }
  }

  parseMove(move) {
    const face = move[0];
    const mod = move.slice(1);
    const turns = mod === '2' ? 2 : 1;
    const dir = mod === "'" ? -1 : 1;
    return { face, turns, dir };
  }

  getLayerCubelets(face) {
    const { axis, layer } = FACE_TO_AXIS[face];
    return this.cubelets.filter((c) => Math.round(c.position[axis]) === layer);
  }

  async playRotateAnimation(move, speed = 1) {
    const { face, turns, dir } = this.parseMove(move);
    const { axis, sign } = FACE_TO_AXIS[face];
    const layer = this.getLayerCubelets(face);
    const pivot = new THREE.Group();
    this.root.add(pivot);
    layer.forEach((cubelet) => pivot.attach(cubelet));

    const angle = (Math.PI / 2) * turns * dir * sign;
    const duration = Math.max(130, 450 / speed);
    const start = performance.now();

    await new Promise((resolve) => {
      const tick = () => {
        const p = Math.min((performance.now() - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        pivot.rotation[axis] = angle * eased;
        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          layer.forEach((cubelet) => {
            this.root.attach(cubelet);
            cubelet.position.set(
              Math.round(cubelet.position.x),
              Math.round(cubelet.position.y),
              Math.round(cubelet.position.z)
            );
            cubelet.rotation.set(
              Math.round(cubelet.rotation.x / (Math.PI / 2)) * (Math.PI / 2),
              Math.round(cubelet.rotation.y / (Math.PI / 2)) * (Math.PI / 2),
              Math.round(cubelet.rotation.z / (Math.PI / 2)) * (Math.PI / 2)
            );
          });
          this.root.remove(pivot);
          resolve();
        }
      };
      tick();
    });
  }

  resetCube() {
    this.cubelets.forEach((cubelet) => {
      cubelet.position.copy(cubelet.userData.initialPos);
      cubelet.quaternion.copy(cubelet.userData.initialQuat);
    });
  }

  onResize() {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
