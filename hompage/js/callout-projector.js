import * as THREE from 'three';

/* =========================================================================
   MODULE 06 // REAL-TIME 3D-TO-2D PROJECTED SVG CALLOUT PROJECTOR
   ========================================================================= */
export function createCalloutProjector(anchors) {
  const svgGroups = [0, 1, 2].map((i) => document.getElementById(`svg-node-${i}`));
  const pills = [0, 1, 2].map((i) => document.getElementById(`pill-node-${i}`));
  const pillVals = [0, 1, 2].map((i) => document.getElementById(`pill-val-${i}`));

  const worldVec = new THREE.Vector3();
  const viewVec = new THREE.Vector3();
  const ndcVec = new THREE.Vector3();

  function update(camera, width, height, lockBrackets, polarMaterial) {
    const deg = (((THREE.MathUtils.radToDeg(lockBrackets.rotation.z) % 360) + 360) % 360).toFixed(1);
    const zStr = `+${lockBrackets.position.z.toFixed(2)}m`;
    const fluxStr = `${polarMaterial.uniforms.uHdrGain.value.toFixed(2)} HDR`;

    if (pillVals[0]) pillVals[0].textContent = `${deg}°`;
    if (pillVals[1]) pillVals[1].textContent = zStr;
    if (pillVals[2]) pillVals[2].textContent = fluxStr;

    anchors.forEach((anchor, i) => {
      const grp = svgGroups[i];
      const pill = pills[i];
      if (!grp || !pill) return;

      anchor.getWorldPosition(worldVec);
      viewVec.copy(worldVec).applyMatrix4(camera.matrixWorldInverse);

      if (viewVec.z >= -0.05) {
        grp.style.opacity = '0';
        pill.style.opacity = '0';
        pill.style.pointerEvents = 'none';
        return;
      }

      ndcVec.copy(worldVec).project(camera);
      const sx = (ndcVec.x * 0.5 + 0.5) * width;
      const sy = (-ndcVec.y * 0.5 + 0.5) * height;

      const isRight = sx >= width * 0.5;
      const dirX = isRight ? 1 : -1;
      const dirY = sy < height * 0.5 ? -1 : 1;

      const elbowX = sx + dirX * 26;
      const elbowY = sy + dirY * 22;
      const shelfX = elbowX + dirX * 42;

      const ring = grp.querySelector('.svg-anchor-ring');
      const dot = grp.querySelector('.svg-anchor-dot');
      const line = grp.querySelector('.svg-leader-line');

      if (ring) {
        ring.setAttribute('cx', sx.toFixed(1));
        ring.setAttribute('cy', sy.toFixed(1));
      }
      if (dot) {
        dot.setAttribute('cx', sx.toFixed(1));
        dot.setAttribute('cy', sy.toFixed(1));
      }
      if (line) {
        line.setAttribute(
          'points',
          `${sx.toFixed(1)},${sy.toFixed(1)} ${elbowX.toFixed(1)},${elbowY.toFixed(1)} ${shelfX.toFixed(1)},${elbowY.toFixed(1)}`
        );
      }

      grp.style.opacity = '1';
      pill.style.opacity = '1';
      pill.style.pointerEvents = 'auto';

      const pillW = pill.offsetWidth || 158;
      const pillH = pill.offsetHeight || 42;
      const rawX = isRight ? shelfX + 6 : shelfX - pillW - 6;
      const rawY = elbowY - pillH * 0.5;

      const clampedX = Math.max(12, Math.min(width - pillW - 12, rawX));
      const clampedY = Math.max(12, Math.min(height - pillH - 12, rawY));
      pill.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
    });
  }

  return { update };
}
