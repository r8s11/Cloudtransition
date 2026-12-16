import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* =========================================================================
   MODULE 04 // SELECTIVE HDR BLOOM & 5-PLANE 2.5D/3D RETICLE RIG
   ========================================================================= */
export function createFuiComposer(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const pixelRatio = renderer.getPixelRatio();

  const renderTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(size.x * pixelRatio)),
    Math.max(1, Math.floor(size.y * pixelRatio)),
    {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      samples: 4,
    }
  );

  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(size.x, size.y);

  const renderPass = new RenderPass(scene, camera);
  renderPass.clearColor = new THREE.Color(0x04070d);
  renderPass.clearAlpha = 1.0;
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(size.x, size.y),
    0.42,
    0.34,
    1.05
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const resize = (width, height) => {
    const dpr = renderer.getPixelRatio();
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);
    bloomPass.resolution.set(width, height);
  };

  return { composer, bloomPass, resize };
}

export function createBackgroundSpatialGrid() {
  const group = new THREE.Group();
  group.position.z = -0.85;

  const points = [];
  const extent = 3.2;
  const step = 0.4;

  for (let x = -extent; x <= extent + 0.001; x += step) {
    for (let y = -extent; y <= extent + 0.001; y += step) {
      const dist = Math.hypot(x, y);
      if (dist < 1.2 || dist > 3.1) continue;
      const s = 0.025;
      points.push(x - s, y, 0, x + s, y, 0);
      points.push(x, y - s, 0, x, y + s, 0);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));

  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(0x5ce1e6).multiplyScalar(0.28),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  group.add(new THREE.LineSegments(geom, material));
  return { group, material };
}

export function createPolarReticleDisc(radius = 2.15) {
  const geometry = new THREE.PlaneGeometry(radius * 2, radius * 2);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uScanSpeed: { value: 0.4 },
      uBaseColor: { value: new THREE.Color(0x5ce1e6) },
      uAlertColor: { value: new THREE.Color(0xffaa2b) },
      uAlertMix: { value: 0.0 },
      uHdrGain: { value: 1.3 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uScanSpeed;
      uniform vec3 uBaseColor;
      uniform vec3 uAlertColor;
      uniform float uAlertMix;
      uniform float uHdrGain;

      varying vec2 vUv;

      const float PI = 3.14159265359;
      const float TAU = 6.28318530718;

      float sdfRing(float r, float targetRadius, float halfWidth) {
        float d = abs(r - targetRadius) - halfWidth;
        float aa = fwidth(d) * 1.15;
        return 1.0 - smoothstep(-aa, aa, d);
      }

      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;

        float angle = atan(vUv.y, vUv.x);
        float normAngle = (angle + PI) / TAU;

        float outerRing = sdfRing(r, 0.95, 0.003) * 0.82;
        float dashPattern = step(0.45, fract(normAngle * 72.0 - uTime * 0.04));
        float dashedTrack = sdfRing(r, 0.83, 0.011) * dashPattern * 0.65;
        float midRing = sdfRing(r, 0.68, 0.002) * 0.48;
        float innerCore = sdfRing(r, 0.54, 0.0042) * uHdrGain;

        float sweepPhase = fract(normAngle - uTime * (uScanSpeed / TAU));
        float radialBand = smoothstep(0.54, 0.56, r) * (1.0 - smoothstep(0.93, 0.95, r));
        float sweepTail = pow(sweepPhase, 6.0) * radialBand;
        float sweepLead = smoothstep(0.985, 1.0, sweepPhase) * radialBand;

        vec3 tint = mix(uBaseColor, uAlertColor, uAlertMix);

        float sdrLum = outerRing + dashedTrack + midRing + (sweepTail * 0.45);
        float hdrLum = innerCore + (sweepLead * uHdrGain * 1.2);

        vec3 finalRgb = tint * (sdrLum + hdrLum);
        gl_FragColor = vec4(finalRgb, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = -0.35;
  return mesh;
}

export function createVolumetricGlassEnclosure() {
  const geometry = new THREE.BoxGeometry(5.1, 3.6, 0.07);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(0x0b3a4a) },
      uRimColor: { value: new THREE.Color(0x5ce1e6) },
      uAlertColor: { value: new THREE.Color(0xffaa2b) },
      uAlertMix: { value: 0.0 },
      uFresnelPower: { value: 2.8 },
      uRearDimming: { value: 0.65 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uRimColor;
      uniform vec3 uAlertColor;
      uniform float uAlertMix;
      uniform float uFresnelPower;
      uniform float uRearDimming;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vUv;

      void main() {
        vec3 normalWS = normalize(vWorldNormal);
        if (!gl_FrontFacing) {
          normalWS = -normalWS;
        }

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(normalWS, viewDir), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, uFresnelPower);

        float scanline = sin((vUv.y * 160.0) - (uTime * 1.4)) * 0.5 + 0.5;
        float gridMask = 1.0 - (0.09 * scanline);

        vec2 edgeDist = min(vUv, 1.0 - vUv);
        float minEdge = min(edgeDist.x, edgeDist.y);
        float borderLine = 1.0 - smoothstep(0.003, 0.007, minEdge);

        vec3 activeRim = mix(uRimColor, uAlertColor, uAlertMix);
        vec3 activeBase = mix(uBaseColor, uAlertColor * 0.22, uAlertMix);

        vec3 interior = activeBase * 0.14 * gridMask;
        vec3 edgeGlow = activeRim * (fresnel * 0.95 + borderLine * 0.65);
        float faceScalar = gl_FrontFacing ? 1.0 : uRearDimming;

        gl_FragColor = vec4((interior + edgeGlow) * faceScalar, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = -0.14;
  return mesh;
}

export function createInstancedRadialTicks(count = 72, radius = 1.56, baseHex = 0x5ce1e6) {
  const tickGeom = new THREE.PlaneGeometry(0.013, 0.085);
  const tickMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const instancedTicks = new THREE.InstancedMesh(tickGeom, tickMat, count);
  const dummy = new THREE.Object3D();
  const baseColor = new THREE.Color(baseHex);
  const instanceColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const radialOffset = isMajor ? radius + 0.03 : radius;

    dummy.position.set(
      Math.cos(theta) * radialOffset,
      Math.sin(theta) * radialOffset,
      0
    );
    dummy.rotation.z = theta - Math.PI / 2;
    dummy.scale.set(isMajor ? 1.5 : 1.0, isMajor ? 1.85 : 1.0, 1.0);
    dummy.updateMatrix();
    instancedTicks.setMatrixAt(i, dummy.matrix);

    instanceColor.copy(baseColor).multiplyScalar(isMajor ? 2.2 : 0.78);
    instancedTicks.setColorAt(i, instanceColor);
  }

  instancedTicks.instanceMatrix.needsUpdate = true;
  if (instancedTicks.instanceColor) {
    instancedTicks.instanceColor.needsUpdate = true;
  }

  return { instancedTicks };
}

function createArcBracketGeometry(innerRadius, outerRadius, startAngle, endAngle, segments = 48) {
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const theta = THREE.MathUtils.lerp(startAngle, endAngle, t);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    positions.push(cos * innerRadius, sin * innerRadius, 0);
    positions.push(cos * outerRadius, sin * outerRadius, 0);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createForegroundLockBrackets(radius = 0.94, hexColor = 0x5ce1e6) {
  const group = new THREE.Group();
  group.position.z = 0.16;

  const bracketMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(hexColor).multiplyScalar(1.45),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const arcSpan = THREE.MathUtils.degToRad(52);
  const offsets = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  const anchors = [];

  for (const offset of offsets) {
    const geom = createArcBracketGeometry(
      radius,
      radius + 0.042,
      offset - arcSpan / 2,
      offset + arcSpan / 2
    );
    group.add(new THREE.Mesh(geom, bracketMaterial));

    const pipGeom = createArcBracketGeometry(
      radius - 0.045,
      radius - 0.015,
      offset - 0.03,
      offset + 0.03,
      6
    );
    group.add(new THREE.Mesh(pipGeom, bracketMaterial));

    const anchor = new THREE.Object3D();
    anchor.position.set(
      Math.cos(offset) * (radius + 0.045),
      Math.sin(offset) * (radius + 0.045),
      0
    );
    group.add(anchor);
    anchors.push(anchor);
  }

  return { group, bracketMaterial, anchors };
}

export function createCenterCore() {
  const group = new THREE.Group();
  group.position.z = 0.48;

  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x5ce1e6).multiplyScalar(1.8),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.155, 64), coreMat);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), coreMat);
  group.add(ring, dot);

  const linePts = [
    -0.28, 0, 0, -0.18, 0, 0,
     0.18, 0, 0,  0.28, 0, 0,
     0, -0.28, 0, 0, -0.18, 0,
     0,  0.18, 0, 0,  0.28, 0,
  ];
  const lineGeom = new THREE.BufferGeometry();
  lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(0x5ce1e6).multiplyScalar(0.9),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  group.add(new THREE.LineSegments(lineGeom, lineMat));

  return { group, coreMat, lineMat };
}
