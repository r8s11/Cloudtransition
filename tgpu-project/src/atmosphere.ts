/**
 * Polar glow and the data-driven particle field for the Command Center Today ground.
 * The glow ports the Three.js ShaderMaterial in dashboard-app/static/neon-today.js.
 * The field orbits the core: the share of particles drawn in ember and settled on
 * the inner ring is today's applications over the day goal; unfiled Inbox items
 * make the outer blue band restless. Draws under the WebGL mesh layer; the
 * fallback is the caller's job.
 */
import { tgpu, common, d, std } from 'typegpu';
import { perlin2d, randf } from '@typegpu/noise';

const COUNT = 3072;
const WORKGROUP = 64;
// An inbox this full reads as fully restless.
const INBOX_FULL = 20;

const PLANE_Z = -0.35;
const PLANE_SIZE = 4.3;
const FOV_DEG = 42;
const CAM_Z = 6.2;

export type AtmosphereColors = {
  /** CSS --blue as linear 0–1 RGB */
  struct: readonly [number, number, number];
  /** CSS --ember as linear 0–1 RGB */
  sig: readonly [number, number, number];
};

export type AtmosphereUniforms = {
  t: number;
  spd: number;
  cmd: number;
  gain: number;
  burst: number;
};

/** Today's figures from the tracker and TASKS.md; NaN or a missing goal reads as zero progress. */
export type AtmosphereSignals = {
  applied: number;
  goal: number;
  inbox: number;
};

export type AtmosphereHandle = {
  canvas: HTMLCanvasElement;
  write: (u: Partial<AtmosphereUniforms>) => void;
  signals: (s: AtmosphereSignals) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
};

const Particle = d.struct({
  theta: d.f32,
  r: d.f32,
  rv: d.f32,
  lane: d.f32,
});

const Sim = d.struct({
  dt: d.f32,
  t: d.f32,
  progress: d.f32,
  restless: d.f32,
  spd: d.f32,
  burst: d.f32,
  snap: d.f32,
  _pad: d.f32,
  res: d.vec2f,
});

const CORNERS = tgpu.const(d.arrayOf(d.vec2f, 6), [
  d.vec2f(-1, -1),
  d.vec2f(1, -1),
  d.vec2f(1, 1),
  d.vec2f(-1, -1),
  d.vec2f(1, 1),
  d.vec2f(-1, 1),
]);

export function progressOf(s: AtmosphereSignals): number {
  if (!(s.goal > 0) || !(s.applied >= 0)) {
    return 0;
  }
  return Math.min(1, s.applied / s.goal);
}

export function restlessOf(s: AtmosphereSignals): number {
  return s.inbox > 0 ? Math.min(1, s.inbox / INBOX_FULL) : 0;
}

const Params = d.struct({
  t: d.f32,
  spd: d.f32,
  cmd: d.f32,
  gain: d.f32,
  burst: d.f32,
  aspect: d.f32,
  scale: d.f32,
  _pad: d.f32,
  structCol: d.vec3f,
  sigCol: d.vec3f,
});

function camZForAspect(aspect: number): number {
  return aspect < 1 ? CAM_Z * Math.min(1.8, 1 / aspect) : CAM_Z;
}

/** Match the Three polar plane's projected radius (see neon-today.js scene). */
export function polarFit(width: number, height: number): { aspect: number; scale: number } {
  const aspect = Math.max(1e-6, width / Math.max(1, height));
  const dist = camZForAspect(aspect) - PLANE_Z;
  const halfH = Math.tan((FOV_DEG * Math.PI) / 180 / 2) * dist;
  const planeR = PLANE_SIZE / 2;
  return { aspect, scale: halfH / planeR };
}

function parseCssRgb(css: string): [number, number, number] | null {
  const hex = /^#([0-9a-f]{6})$/i.exec(css.trim());
  if (!hex) {
    return null;
  }
  const n = Number.parseInt(hex[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function colorsFromCss(blue: string, ember: string): AtmosphereColors {
  return {
    struct: parseCssRgb(blue) ?? [0.416, 0.663, 1],
    sig: parseCssRgb(ember) ?? [1, 0.478, 0.102],
  };
}

export async function createAtmosphere(
  host: HTMLElement,
  colors: AtmosphereColors,
  signals: AtmosphereSignals = { applied: 0, goal: 0, inbox: 0 },
): Promise<AtmosphereHandle> {
  const root = await tgpu.init({
    adapter: { powerPreference: 'high-performance' },
  });

  const canvas = document.createElement('canvas');
  canvas.className = 'tgpu-atmosphere';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);

  const context = root.configureContext({
    canvas,
    alphaMode: 'premultiplied',
  });

  const fit0 = polarFit(host.clientWidth || 1, host.clientHeight || 1);
  const params = root.createUniform(Params, {
    t: 0,
    spd: 0.95,
    cmd: 0.45,
    gain: 1.45,
    burst: 0,
    aspect: fit0.aspect,
    scale: fit0.scale,
    _pad: 0,
    structCol: d.vec3f(...colors.struct),
    sigCol: d.vec3f(...colors.sig),
  });

  const live: AtmosphereUniforms = {
    t: 0,
    spd: 0.95,
    cmd: 0.45,
    gain: 1.45,
    burst: 0,
  };

  const shade = tgpu.fragmentFn({
    in: { uv: d.vec2f },
    out: d.vec4f,
  })(({ uv }) => {
    'use gpu';
    const p = uv * 2 - 1;
    const q = d.vec2f(p.x * params.$.aspect, p.y) * params.$.scale;
    const r = std.length(q);
    if (r > 1) {
      std.discard();
    }

    const halo = std.exp(-6 * r);
    const wave = std.fract(params.$.t * params.$.spd * 0.21);
    const ripple = std.exp(-90 * std.abs(r - wave)) * (1 - wave) * params.$.cmd;
    const burst = std.exp(-40 * std.abs(r - (1 - params.$.burst))) * params.$.burst;
    const flare = std.exp(-std.abs(q.y) * 115 - std.abs(q.x) * 5);
    const col =
      params.$.sigCol * (halo * 0.82 + flare * 0.62 + ripple * 0.15 + burst * 0.48) * params.$.gain;
    const rgb = (col + params.$.structCol * halo * 0.08) * (1 - std.smoothstep(0.76, 1, r));
    return d.vec4f(rgb, 1);
  });

  const pipeline = root.createRenderPipeline({
    vertex: common.fullScreenTriangle,
    fragment: shade,
  });

  // ── Particle field ────────────────────────────────────────────
  // Vertex shaders may only read storage read-only: one buffer, two bindings.
  const particleBuffer = root.createBuffer(d.arrayOf(Particle, COUNT)).$usage('storage');
  const particles = particleBuffer.as('mutable');
  const particlesView = particleBuffer.as('readonly');
  const sim = root.createUniform(Sim, {
    dt: 0,
    t: 0,
    progress: progressOf(signals),
    restless: restlessOf(signals),
    spd: live.spd,
    burst: 0,
    snap: 1,
    _pad: 0,
    res: d.vec2f(1, 1),
  });
  const flow = perlin2d.staticCache({ root, size: d.vec2u(32, 32) });

  const isEmber = (i: number) => {
    'use gpu';
    return d.f32(i) < sim.$.progress * COUNT;
  };

  const targetRadius = (i: number, p: d.Infer<typeof Particle>) => {
    'use gpu';
    if (isEmber(i)) {
      return 0.4 + (p.lane - 0.5) * 0.05;
    }
    const n = perlin2d.sample(d.vec2f(p.theta * 1.6 + sim.$.t * 0.15, p.lane * 9));
    return 0.56 + p.lane * 0.36 + n * sim.$.restless * 0.12;
  };

  const seed = tgpu.computeFn({
    workgroupSize: [WORKGROUP],
    in: { gid: d.builtin.globalInvocationId },
  })(({ gid }) => {
    'use gpu';
    if (gid.x >= COUNT) {
      return;
    }
    randf.seed(d.f32(gid.x) + 0.5);
    const p = particles.$[gid.x];
    p.theta = randf.sample() * Math.PI * 2;
    p.lane = randf.sample();
    p.rv = d.f32(0);
    p.r = targetRadius(d.i32(gid.x), p);
  });

  const step = tgpu.computeFn({
    workgroupSize: [WORKGROUP],
    in: { gid: d.builtin.globalInvocationId },
  })(({ gid }) => {
    'use gpu';
    if (gid.x >= COUNT) {
      return;
    }
    const i = d.i32(gid.x);
    const p = particles.$[gid.x];
    const target = targetRadius(i, p);
    if (sim.$.snap > 0.5) {
      p.r = target;
      p.rv = d.f32(0);
      return;
    }
    const dt = sim.$.dt;
    // Critically damped pull toward the band; a burst pushes the field outward.
    p.rv += ((target - p.r) * 9 - p.rv * 6 + sim.$.burst * 2.4) * dt;
    p.r = std.clamp(p.r + p.rv * dt, 0.08, 0.97);
    const omega =
      std.select(0.06 + 0.05 * p.lane, 0.34, isEmber(i)) / std.pow(std.max(p.r, 0.2), 1.5);
    p.theta = std.fract((p.theta + omega * sim.$.spd * dt) / (Math.PI * 2)) * Math.PI * 2;
  });

  const seedPipeline = root.pipe(flow.inject()).createComputePipeline({ compute: seed });
  const stepPipeline = root.pipe(flow.inject()).createComputePipeline({ compute: step });

  const field = root.createRenderPipeline({
    vertex: ({ $vertexIndex: vid, $instanceIndex: iid }) => {
      'use gpu';
      const p = particlesView.$[iid];
      const ember = isEmber(d.i32(iid));
      const q = d.vec2f(std.cos(p.theta), std.sin(p.theta)) * p.r;
      const center = d.vec2f(q.x / (params.$.aspect * params.$.scale), q.y / params.$.scale);
      const corner = CORNERS.$[vid];
      const sizePx = std.select(1.6, 2.6, ember);
      const tint = std.select(params.$.structCol * 0.42, params.$.sigCol * 1.1, ember);
      return {
        $position: d.vec4f(center + (corner * sizePx * 2) / sim.$.res, 0, 1),
        corner: d.vec2f(corner),
        tint,
      };
    },
    fragment: ({ corner, tint }) => {
      'use gpu';
      const a = 1 - std.smoothstep(0.35, 1, std.length(corner));
      return d.vec4f(tint * a, a);
    },
    targets: {
      blend: {
        color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
        alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
      },
    },
  });

  seedPipeline.dispatchWorkgroups(Math.ceil(COUNT / WORKGROUP));

  let lastT = 0;
  function draw() {
    const dt = Math.min(0.05, Math.max(0, live.t - lastT));
    lastT = live.t;
    sim.patch({
      dt,
      t: live.t,
      spd: live.spd,
      burst: live.burst,
      // A frame without elapsed time (reduced motion, first draw) settles the field.
      snap: dt > 0 ? 0 : 1,
      res: d.vec2f(canvas.width || 1, canvas.height || 1),
    });
    const encoder = root.createCommandEncoder();
    stepPipeline.with(encoder).dispatchWorkgroups(Math.ceil(COUNT / WORKGROUP));
    const pass = encoder.beginRenderPass({
      colorAttachments: { view: context, clearValue: [0, 0, 0, 0] },
    });
    pipeline.with(pass).draw(3);
    field.with(pass).draw(6, COUNT);
    pass.end();
    encoder.submit();
  }

  const autoResizer = common.attachAutoResizer({
    root,
    canvas,
    onResize() {
      const fit = polarFit(canvas.clientWidth || 1, canvas.clientHeight || 1);
      params.write({
        t: live.t,
        spd: live.spd,
        cmd: live.cmd,
        gain: live.gain,
        burst: live.burst,
        aspect: fit.aspect,
        scale: fit.scale,
        _pad: 0,
        structCol: d.vec3f(...colors.struct),
        sigCol: d.vec3f(...colors.sig),
      });
      draw();
    },
  });

  function sync() {
    const fit = polarFit(
      canvas.clientWidth || host.clientWidth || 1,
      canvas.clientHeight || host.clientHeight || 1,
    );
    params.write({
      t: live.t,
      spd: live.spd,
      cmd: live.cmd,
      gain: live.gain,
      burst: live.burst,
      aspect: fit.aspect,
      scale: fit.scale,
      _pad: 0,
      structCol: d.vec3f(...colors.struct),
      sigCol: d.vec3f(...colors.sig),
    });
    draw();
  }

  sync();

  return {
    canvas,
    write(u) {
      if (u.t !== undefined) {
        live.t = u.t;
      }
      if (u.spd !== undefined) {
        live.spd = u.spd;
      }
      if (u.cmd !== undefined) {
        live.cmd = u.cmd;
      }
      if (u.gain !== undefined) {
        live.gain = u.gain;
      }
      if (u.burst !== undefined) {
        live.burst = u.burst;
      }
      sync();
    },
    signals(s) {
      sim.patch({ progress: progressOf(s), restless: restlessOf(s) });
      draw();
    },
    resize(_width, _height) {
      sync();
    },
    dispose() {
      autoResizer.detach();
      canvas.remove();
      flow.destroy();
      particleBuffer.destroy();
      root.destroy();
    },
  };
}
