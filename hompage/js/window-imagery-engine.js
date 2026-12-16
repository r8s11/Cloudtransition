/* =========================================================================
   MODULE 02 // PROCEDURAL WINDOW IMAGERY & TELEMETRY RENDERER
   Renders Retina-scaled graphics onto open volumetric window canvases.
   ========================================================================= */
export class WindowImageryEngine {
  constructor() {
    this.c1 = document.getElementById('canvas-win-01');
    this.c2 = document.getElementById('canvas-win-02');
    this.c3 = document.getElementById('canvas-win-03');

    this.waterfallBuffer = document.createElement('canvas');
    this.waterfallBuffer.width = 280;
    this.waterfallBuffer.height = 120;
    const wfCtx = this.waterfallBuffer.getContext('2d');
    if (wfCtx) {
      wfCtx.fillStyle = '#02060c';
      wfCtx.fillRect(0, 0, 280, 120);
    }

    this.lastTelemUpdate = 0;
    this.sparklineHistory = new Array(32).fill(11);

    // Fibonacci sphere vertices for Optical Recon lattice
    this.spherePts = [];
    const count = 14;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      this.spherePts.push({
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
      });
    }
  }

  resizeCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.floor(rect.width * dpr));
    const h = Math.max(10, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  renderLidarTerrain(elapsed, isAlert) {
    if (!this.c1) return;
    const { w, h } = this.resizeCanvas(this.c1);
    const ctx = this.c1.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    const strokeHex = isAlert ? '#ffaa2b' : '#5ce1e6';
    const rows = 15;
    const cols = 26;

    for (let r = 0; r < rows; r++) {
      const depthT = r / (rows - 1);
      const persp = 0.42 + depthT * 0.58;
      const baseY = h * (0.24 + depthT * 0.66);
      const rowWidth = w * persp;
      const startX = (w - rowWidth) * 0.5;

      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const x = startX + u * rowWidth;
        const wave1 = Math.sin(u * 8.0 + elapsed * 1.4 + r * 0.45) * 9;
        const ridge = Math.exp(-Math.pow((u - 0.5) * 3.8, 2)) * (16 + Math.sin(elapsed * 2 + r) * 5);
        const y = baseY - (wave1 + ridge) * persp;
        if (c === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeHex;
      ctx.globalAlpha = 0.16 + depthT * 0.65;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    const scanY = ((elapsed * 48) % h);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = isAlert ? '#ffd48a' : '#9efaff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, scanY);
    ctx.lineTo(w, scanY);
    ctx.stroke();
    ctx.globalAlpha = 1.0;
  }

  renderOpticalRecon(elapsed, isAlert, isLocked) {
    if (!this.c2) return;
    const { w, h } = this.resizeCanvas(this.c2);
    const ctx = this.c2.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const scale = Math.min(w, h) * 0.34;
    const rotY = elapsed * (isLocked ? 0.35 : 1.15);
    const rotX = Math.sin(elapsed * 0.7) * 0.45;

    const projected = this.spherePts.map((pt) => {
      const x1 = pt.x * Math.cos(rotY) - pt.z * Math.sin(rotY);
      const z1 = pt.x * Math.sin(rotY) + pt.z * Math.cos(rotY);
      const y2 = pt.y * Math.cos(rotX) - z1 * Math.sin(rotX);
      const z2 = pt.y * Math.sin(rotX) + z1 * Math.cos(rotX);
      const f = 2.4 / (2.4 - z2);
      return { sx: cx + x1 * scale * f, sy: cy + y2 * scale * f, z: z2 };
    });

    ctx.strokeStyle = isAlert ? 'rgba(255, 170, 43, 0.34)' : 'rgba(92, 225, 230, 0.32)';
    ctx.lineWidth = 1;
    for (let i = 0; i < projected.length; i++) {
      for (let j = i + 1; j < projected.length; j++) {
        const d = Math.hypot(projected[i].sx - projected[j].sx, projected[i].sy - projected[j].sy);
        if (d < scale * 1.15) {
          ctx.beginPath();
          ctx.moveTo(projected[i].sx, projected[i].sy);
          ctx.lineTo(projected[j].sx, projected[j].sy);
          ctx.stroke();
        }
      }
    }

    projected.forEach((p) => {
      ctx.fillStyle = isAlert ? '#ffd48a' : '#9efaff';
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, p.z > 0 ? 2.6 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.strokeStyle = isAlert ? '#ffaa2b' : '#5ce1e6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  renderThermalDiagnostics(elapsed) {
    if (!this.c3) return;
    const { w, h } = this.resizeCanvas(this.c3);
    const ctx = this.c3.getContext('2d');
    const wfCtx = this.waterfallBuffer.getContext('2d');
    if (!ctx || !wfCtx) return;

    const bw = this.waterfallBuffer.width;
    const bh = this.waterfallBuffer.height;

    wfCtx.drawImage(this.waterfallBuffer, -1, 0);

    for (let y = 0; y < bh; y++) {
      const ny = y / bh;
      const band1 = Math.exp(-Math.pow((ny - 0.32) * 9, 2)) * (0.6 + 0.4 * Math.sin(elapsed * 7));
      const band2 = Math.exp(-Math.pow((ny - 0.72) * 11, 2)) * (0.5 + 0.5 * Math.cos(elapsed * 11));
      const noise = Math.random() * 0.16;
      const energy = Math.min(1, band1 + band2 + noise);

      if (energy > 0.68) {
        wfCtx.fillStyle = `rgba(255, 170, 43, ${energy})`;
      } else {
        wfCtx.fillStyle = `rgba(92, 225, 230, ${energy * 0.85})`;
      }
      wfCtx.fillRect(bw - 1, y, 1, 1);
    }

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.waterfallBuffer, 0, 0, w, h);

    ctx.strokeStyle = '#ffaa2b';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(w * 0.56, h * 0.18, w * 0.34, h * 0.32);
  }

  updateTelemetryReadouts(elapsed, stateName) {
    if (elapsed - this.lastTelemUpdate < 0.09) return;
    this.lastTelemUpdate = elapsed;

    const isAlert = stateName === 'alert';
    const isLocked = stateName === 'locked';

    const elElev = document.getElementById('w1-elev');
    const elDens = document.getElementById('w1-dens');
    const elCoh = document.getElementById('w1-coh');
    if (elElev) elElev.textContent = `+${(412.4 + Math.sin(elapsed * 1.8) * 1.9).toFixed(1)} m`;
    if (elDens) elDens.textContent = `${(1.82 + Math.cos(elapsed * 2.3) * 0.06).toFixed(2)}M pts/s`;
    if (elCoh) elCoh.textContent = isAlert ? '91.2 %' : '99.4 %';

    const elLock = document.getElementById('w2-lock');
    const elDrift = document.getElementById('w2-drift');
    if (elLock) elLock.textContent = isLocked ? 'DETENT_LOCKED' : isAlert ? 'PHASE_WARN' : 'SYNC_NOMINAL';
    if (elDrift) elDrift.textContent = `${(0.0014 + Math.abs(Math.sin(elapsed * 3.1)) * 0.0008).toFixed(4)} rad`;

    const spark = document.getElementById('recon-sparkline');
    if (spark) {
      this.sparklineHistory.shift();
      const val = 11 + Math.sin(elapsed * 6.5) * 6 + (Math.random() - 0.5) * 3;
      this.sparklineHistory.push(Math.max(2, Math.min(20, val)));
      const pts = this.sparklineHistory
        .map((v, idx) => `${((idx / (this.sparklineHistory.length - 1)) * 260).toFixed(1)},${v.toFixed(1)}`)
        .join(' ');
      spark.setAttribute('points', pts);
      spark.setAttribute('stroke', isAlert ? '#ffaa2b' : '#5ce1e6');
    }

    const elTemp = document.getElementById('w3-temp');
    const elLoad = document.getElementById('w3-load');
    const elBus = document.getElementById('w3-bus');
    if (elTemp) elTemp.textContent = isAlert ? `+${(38.6 + Math.sin(elapsed * 5) * 1.4).toFixed(1)} °C` : `+${(14.2 + Math.sin(elapsed) * 0.4).toFixed(1)} °C`;
    if (elLoad) elLoad.textContent = isAlert ? '94.8 %' : '68.4 %';
    if (elBus) elBus.textContent = isAlert ? 'BYPASS_ACTIVE' : 'ARMED_OK';
  }

  update(elapsed, windowStates, stateName) {
    const isAlert = stateName === 'alert';
    const isLocked = stateName === 'locked';
    if (windowStates.win1) this.renderLidarTerrain(elapsed, isAlert);
    if (windowStates.win2) this.renderOpticalRecon(elapsed, isAlert, isLocked);
    if (windowStates.win3) this.renderThermalDiagnostics(elapsed);
    this.updateTelemetryReadouts(elapsed, stateName);
  }
}
