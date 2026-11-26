import { colorsFromCss, createAtmosphere } from './atmosphere.ts';

const host = document.querySelector<HTMLElement>('#center');
const canvasSlot = document.querySelector<HTMLCanvasElement>('#canvas');
if (!host || !canvasSlot) {
  throw new Error('Preview host missing');
}

canvasSlot.remove();

const colors = colorsFromCss('#6aa9ff', '#ff7a1a');
const atmo = await createAtmosphere(host, colors);

let t = 0;
let burst = 0;
function frame(now: number) {
  const seconds = now / 1000;
  t = seconds;
  if (burst > 0) {
    burst *= Math.exp(-0.016 * 2.2);
    if (burst < 0.004) {
      burst = 0;
    }
  }
  atmo.write({ t, spd: 0.95, cmd: 0.45, gain: 1.45, burst });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

host.addEventListener('pointerdown', () => {
  burst = 1;
});
