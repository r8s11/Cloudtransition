/**
 * Polar glow for the Command Center Today ground.
 * Ports the Three.js ShaderMaterial in dashboard-app/static/neon-today.js.
 * Draws under the WebGL mesh layer; falls back is the caller's job.
 */
import { tgpu, common, d, std } from 'typegpu';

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

export type AtmosphereHandle = {
  canvas: HTMLCanvasElement;
  write: (u: Partial<AtmosphereUniforms>) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
};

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
  const halfH = Math.tan(((FOV_DEG * Math.PI) / 180) / 2) * dist;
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

  function draw() {
    pipeline.withColorAttachment({ view: context, clearValue: [0, 0, 0, 0] }).draw(3);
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
    const fit = polarFit(canvas.clientWidth || host.clientWidth || 1, canvas.clientHeight || host.clientHeight || 1);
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
    resize(_width, _height) {
      sync();
    },
    dispose() {
      autoResizer.detach();
      canvas.remove();
      root.destroy();
    },
  };
}
