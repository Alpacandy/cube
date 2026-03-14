import { CubeRender } from '../render/CubeRender.js';
import { CubeState } from '../model/CubeState.js';
import { generateScrambleSteps } from '../algorithm/Scramble.js';
import { buildRestorePlan } from '../algorithm/Restore.js';

export class MainController {
  constructor() {
    this.ui = this.getUI();
    this.render = new CubeRender(this.ui.canvas);
    this.state = new CubeState();
    this.state.bindCubelets(this.render.cubelets);

    this.speed = 1;
    this.mode = 'idle';
    this.queue = [];
    this.executed = 0;
    this.currentStage = '待机';
    this.currentPlan = null;
    this.paused = false;
    this.bindEvents();
    this.renderStatus();
  }

  getUI() {
    return {
      canvas: document.getElementById('cube-canvas'),
      resetBtn: document.getElementById('resetBtn'),
      scrambleBtn: document.getElementById('scrambleBtn'),
      solveBtn: document.getElementById('solveBtn'),
      pauseBtn: document.getElementById('pauseBtn'),
      stepBtn: document.getElementById('stepBtn'),
      moveFace: document.getElementById('moveFace'),
      moveModifier: document.getElementById('moveModifier'),
      applyMoveBtn: document.getElementById('applyMoveBtn'),
      speedRange: document.getElementById('speedRange'),
      speedText: document.getElementById('speedText'),
      status: document.getElementById('status'),
      stepsList: document.getElementById('stepsList'),
    };
  }

  bindEvents() {
    this.ui.applyMoveBtn.addEventListener('click', async () => {
      if (!this.canOperate()) return;
      const step = `${this.ui.moveFace.value}${this.ui.moveModifier.value}`;
      await this.runSingleStep(step, true);
      this.renderStatus();
    });

    this.ui.resetBtn.addEventListener('click', () => {
      if (this.mode === 'animating') return;
      this.render.resetCube();
      this.state.clearHistory();
      this.queue = [];
      this.executed = 0;
      this.currentStage = '重置完成';
      this.mode = 'idle';
      this.renderStatus();
    });

    this.ui.scrambleBtn.addEventListener('click', async () => {
      if (!this.canOperate()) return;
      this.queue = generateScrambleSteps(20);
      this.mode = 'scrambling';
      this.executed = 0;
      this.currentStage = '打乱中';
      this.renderStatus();
      await this.consumeQueue({ recordMove: true });
      this.currentStage = '打乱完成';
      this.mode = 'idle';
      this.renderStatus();
    });

    this.ui.solveBtn.addEventListener('click', async () => {
      if (!this.canOperate()) return;
      this.currentPlan = buildRestorePlan(this.state.getHistory());
      this.queue = [...this.currentPlan.allSteps];
      this.executed = 0;
      this.mode = 'solving';
      this.paused = false;
      this.ui.pauseBtn.textContent = '暂停';
      this.renderStatus();
      await this.consumeQueue({ recordMove: false, useStage: true });
      if (!this.queue.length) {
        this.mode = 'idle';
        this.state.clearHistory();
        this.currentStage = this.state.isSolved() ? '还原完成' : '还原终止';
      }
      this.renderStatus();
    });

    this.ui.pauseBtn.addEventListener('click', () => {
      if (this.mode !== 'solving') return;
      this.paused = !this.paused;
      this.ui.pauseBtn.textContent = this.paused ? '继续' : '暂停';
      this.currentStage = this.paused ? '还原暂停' : '还原中';
      if (!this.paused) {
        this.consumeQueue({ recordMove: false, useStage: true });
      }
      this.renderStatus();
    });

    this.ui.stepBtn.addEventListener('click', async () => {
      if (this.mode !== 'solving' || !this.queue.length) return;
      this.paused = true;
      this.ui.pauseBtn.textContent = '继续';
      await this.runSingleStep(this.queue.shift(), false);
      this.executed += 1;
      this.renderStatus();
    });

    this.ui.speedRange.addEventListener('input', () => {
      this.speed = Number(this.ui.speedRange.value);
      this.ui.speedText.textContent = `${this.speed.toFixed(1)}x`;
    });
  }

  canOperate() {
    return this.mode === 'idle';
  }

  async runSingleStep(step, recordMove) {
    this.mode = 'animating';
    await this.render.playRotateAnimation(step, this.speed);
    if (recordMove) this.state.recordMove(step);
    this.mode = recordMove ? 'idle' : 'solving';
  }

  async consumeQueue({ recordMove, useStage = false }) {
    while (this.queue.length) {
      if (this.mode !== 'scrambling' && this.mode !== 'solving') return;
      if (this.paused) return;
      const step = this.queue.shift();
      if (useStage) this.currentStage = this.getStageLabel(this.executed);
      await this.runSingleStep(step, recordMove);
      this.executed += 1;
      this.renderStatus();
      await new Promise((r) => setTimeout(r, Math.max(40, 120 / this.speed)));
    }
  }

  getStageLabel(executed) {
    if (!this.currentPlan) return '还原中';
    let offset = 0;
    for (const stage of this.currentPlan.stages) {
      offset += stage.steps.length;
      if (executed < offset) return stage.name;
    }
    return '还原中';
  }

  renderStatus() {
    const solved = this.state.isSolved();
    this.ui.status.innerHTML = [
      `状态：${this.mode}${this.paused ? '（暂停）' : ''}`,
      `阶段：${this.currentStage}`,
      `已执行：${this.executed} 步`,
      `队列剩余：${this.queue.length} 步`,
      `是否已还原：${solved ? '是' : '否'}`,
    ].join('<br/>');

    this.ui.stepsList.innerHTML = '';
    const preview = this.queue.slice(0, 80);
    preview.forEach((step, idx) => {
      const li = document.createElement('li');
      li.textContent = step;
      if (idx === 0) li.className = 'current';
      this.ui.stepsList.appendChild(li);
    });

    const locked = this.mode !== 'idle';
    this.ui.scrambleBtn.disabled = locked;
    this.ui.solveBtn.disabled = locked;
    this.ui.resetBtn.disabled = this.mode === 'animating';
    this.ui.applyMoveBtn.disabled = locked;
  }
}
