import * as THREE from 'three';
import gsap from 'gsap';

/* =========================================================================
   MODULE 07 // GSAP BALLISTIC STATE CONTROLLER
   ========================================================================= */
export const STATE_PRESETS = {
  idle: {
    label: 'STATE // IDLE_STANDBY',
    scanSpeed: 0.4,
    alertMix: 0.0,
    hdrGain: 1.3,
    bloomStrength: 0.42,
    bloomRadius: 0.3,
    bracketScale: 1.14,
    bracketZ: 0.16,
    coreScale: 1.0,
    tickVelocity: 0.05,
    bracketVelocity: -0.07,
    bracketColorHex: 0x5ce1e6,
    bracketHdrScalar: 1.45,
  },
  scanning: {
    label: 'STATE // ACTIVE_SCANNING',
    scanSpeed: 2.8,
    alertMix: 0.0,
    hdrGain: 2.1,
    bloomStrength: 0.72,
    bloomRadius: 0.38,
    bracketScale: 1.02,
    bracketZ: 0.25,
    coreScale: 0.92,
    tickVelocity: 0.32,
    bracketVelocity: -0.52,
    bracketColorHex: 0x5ce1e6,
    bracketHdrScalar: 2.35,
  },
  locked: {
    label: 'STATE // TARGET_LOCKED',
    scanSpeed: 0.85,
    alertMix: 0.0,
    hdrGain: 2.65,
    bloomStrength: 0.92,
    bloomRadius: 0.44,
    bracketScale: 0.84,
    bracketZ: 0.42,
    coreScale: 0.72,
    tickVelocity: 0.02,
    bracketVelocity: 0.0,
    bracketColorHex: 0x9efaff,
    bracketHdrScalar: 2.9,
  },
  alert: {
    label: 'STATE // SYSTEM_ALERT',
    scanSpeed: 4.2,
    alertMix: 1.0,
    hdrGain: 2.8,
    bloomStrength: 1.05,
    bloomRadius: 0.48,
    bracketScale: 0.92,
    bracketZ: 0.36,
    coreScale: 1.12,
    tickVelocity: -0.48,
    bracketVelocity: 0.75,
    bracketColorHex: 0xffaa2b,
    bracketHdrScalar: 3.1,
  },
};

export function createFuiStateController(targets) {
  let currentState = 'idle';
  let activeTimeline = null;
  let pulseTween = null;

  const kinetics = {
    tickVelocity: STATE_PRESETS.idle.tickVelocity,
    bracketVelocity: STATE_PRESETS.idle.bracketVelocity,
  };

  const tempColor = new THREE.Color();
  const tempTickColor = new THREE.Color();

  function recolorInstancedTicks(hex) {
    const base = new THREE.Color(hex);
    const count = targets.radialTicks.count;
    for (let i = 0; i < count; i++) {
      const isMajor = i % 6 === 0;
      tempTickColor.copy(base).multiplyScalar(isMajor ? 2.2 : 0.78);
      targets.radialTicks.setColorAt(i, tempTickColor);
    }
    if (targets.radialTicks.instanceColor) {
      targets.radialTicks.instanceColor.needsUpdate = true;
    }
  }

  function setState(nextState, force = false) {
    if (nextState === currentState && !force) return;
    currentState = nextState;

    document.body.dataset.state = nextState;
    const stateLabelEl = document.getElementById('state-label');
    if (stateLabelEl) stateLabelEl.textContent = STATE_PRESETS[nextState].label;

    document.querySelectorAll('.fui-btn[data-target]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.target === nextState);
    });

    activeTimeline?.kill();
    pulseTween?.kill();

    const preset = STATE_PRESETS[nextState];
    const isBallistic = nextState === 'locked' || nextState === 'alert';
    const duration = isBallistic ? 0.38 : 0.65;
    const ease = isBallistic ? 'back.out(1.65)' : 'power3.out';

    tempColor.setHex(preset.bracketColorHex).multiplyScalar(preset.bracketHdrScalar);

    const paletteHex = nextState === 'alert' ? 0xffaa2b : 0x5ce1e6;
    recolorInstancedTicks(paletteHex);
    targets.gridMaterial.color.setHex(paletteHex).multiplyScalar(0.28);
    targets.coreMat.color.setHex(paletteHex).multiplyScalar(nextState === 'locked' ? 2.6 : 1.8);
    targets.coreLineMat.color.setHex(paletteHex).multiplyScalar(0.9);

    if (!force) {
      targets.audioEngine?.playStateTransition(nextState);
    }
    targets.windowManager?.applyStateChoreography(nextState, force);
    targets.graphSystem?.setState(nextState);

    const tl = gsap.timeline({ defaults: { duration, ease } });

    tl.to(targets.polarMaterial.uniforms.uScanSpeed, { value: preset.scanSpeed, ease: 'power2.inOut' }, 0)
      .to(targets.polarMaterial.uniforms.uAlertMix, { value: preset.alertMix, duration: 0.28, ease: 'power2.out' }, 0)
      .to(targets.polarMaterial.uniforms.uHdrGain, { value: preset.hdrGain }, 0)
      .to(targets.glassMaterial.uniforms.uAlertMix, { value: preset.alertMix, duration: 0.28, ease: 'power2.out' }, 0);

    tl.to(targets.bloomPass, { strength: preset.bloomStrength, radius: preset.bloomRadius }, 0);

    tl.to(targets.lockBrackets.scale, { x: preset.bracketScale, y: preset.bracketScale, z: 1 }, 0)
      .to(targets.lockBrackets.position, { z: preset.bracketZ }, 0)
      .to(targets.coreGroup.scale, { x: preset.coreScale, y: preset.coreScale, z: 1 }, 0)
      .to(targets.bracketMaterial.color, { r: tempColor.r, g: tempColor.g, b: tempColor.b, duration: 0.26 }, 0);

    tl.to(
      kinetics,
      {
        tickVelocity: preset.tickVelocity,
        bracketVelocity: preset.bracketVelocity,
        duration: isBallistic ? 0.3 : 0.75,
        ease: 'power3.out',
      },
      0
    );

    if (nextState === 'locked') {
      const detentStep = (Math.PI * 2) / 3;
      const currentZ = targets.lockBrackets.rotation.z;
      const snappedZ = Math.round(currentZ / detentStep) * detentStep;

      tl.to(
        targets.lockBrackets.rotation,
        { z: snappedZ, duration: 0.42, ease: 'back.out(2.1)' },
        0.04
      );

      tl.fromTo(
        targets.bloomPass,
        { strength: preset.bloomStrength * 1.48 },
        { strength: preset.bloomStrength, duration: 0.34, ease: 'power2.out' },
        0.05
      );
    } else if (nextState === 'alert') {
      tl.fromTo(
        targets.reticleRig.position,
        { z: -0.22 },
        { z: 0, duration: 0.38, ease: 'elastic.out(1, 0.52)' },
        0
      );

      tl.call(() => {
        pulseTween = gsap.to(targets.bloomPass, {
          strength: preset.bloomStrength * 1.32,
          duration: 0.36,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });
    }

    activeTimeline = tl;
  }

  function update(delta, elapsed) {
    targets.polarMaterial.uniforms.uTime.value = elapsed;
    targets.glassMaterial.uniforms.uTime.value = elapsed;
    targets.radialTicks.rotation.z += kinetics.tickVelocity * delta;
    targets.lockBrackets.rotation.z += kinetics.bracketVelocity * delta;

    if (currentState === 'scanning') {
      const phase = ((elapsed * (targets.polarMaterial.uniforms.uScanSpeed.value / (Math.PI * 2))) % 1 + 1) % 1;
      targets.audioEngine?.playSweepPing(phase);
    }
  }

  function getState() {
    return currentState;
  }

  setState('idle', true);
  return { setState, update, getState };
}
