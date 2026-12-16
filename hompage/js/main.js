import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import gsap from 'gsap';

import { FuiAudioEngine } from './audio-engine.js';
import { WindowImageryEngine } from './window-imagery-engine.js';
import { SpatialWindowManager } from './window-manager.js';
import {
  createFuiComposer,
  createBackgroundSpatialGrid,
  createPolarReticleDisc,
  createVolumetricGlassEnclosure,
  createInstancedRadialTicks,
  createForegroundLockBrackets,
  createCenterCore,
} from './reticle-rig.js';
import { SpatialGraphSystem } from './graph-system.js';
import { createCalloutProjector } from './callout-projector.js';
import { createFuiStateController } from './state-controller.js';

/* =========================================================================
   MODULE 08 // SCENE BOOTSTRAP, SEARCH/FILTER CONTROLLER & RENDER LOOP
   ========================================================================= */
try {
  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    42,
    container.clientWidth / container.clientHeight,
    0.1,
    50
  );
  const DEFAULT_CAM_POS = new THREE.Vector3(0, 0, 6.2);
  camera.position.copy(DEFAULT_CAM_POS);

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.6;
  controls.maxDistance = 12.0;

  const { composer, bloomPass, resize } = createFuiComposer(renderer, scene, camera);

  const audioEngine = new FuiAudioEngine();
  const imageryEngine = new WindowImageryEngine();
  const windowManager = new SpatialWindowManager(audioEngine);

  // Assemble 5-Plane 2.5D/3D Reticle Rig
  const reticleRig = new THREE.Group();
  const bgGrid = createBackgroundSpatialGrid();
  const polarDisc = createPolarReticleDisc(2.15);
  const glassEnclosure = createVolumetricGlassEnclosure();
  const { instancedTicks } = createInstancedRadialTicks(72, 1.56);
  const { group: lockBrackets, bracketMaterial, anchors } = createForegroundLockBrackets(0.94);
  const centerCore = createCenterCore();

  reticleRig.add(
    bgGrid.group,
    polarDisc,
    glassEnclosure,
    instancedTicks,
    lockBrackets,
    centerCore.group
  );
  scene.add(reticleRig);

  // Instantiate 3D Graph Nodes, Edges & Shortest-Path Tracer
  const graphSystem = new SpatialGraphSystem(
    reticleRig,
    audioEngine,
    windowManager,
    camera,
    renderer.domElement
  );

  const calloutProjector = createCalloutProjector(anchors);

  const controller = createFuiStateController({
    reticleRig,
    polarMaterial: polarDisc.material,
    glassMaterial: glassEnclosure.material,
    gridMaterial: bgGrid.material,
    radialTicks: instancedTicks,
    lockBrackets,
    bracketMaterial,
    coreGroup: centerCore.group,
    coreMat: centerCore.coreMat,
    coreLineMat: centerCore.lineMat,
    bloomPass,
    audioEngine,
    windowManager,
    graphSystem,
  });

  const unlockAudioOnce = () => audioEngine.unlock();
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });

  // Synchronized 2.5D Pointer Parallax (Three.js Rig + CSS Stage)
  const targetTilt = { x: 0, y: 0 };
  const maxTiltRad = THREE.MathUtils.degToRad(7.5);
  const maxTiltDeg = 5.5;

  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetTilt.x = -ny * maxTiltRad;
      targetTilt.y = nx * maxTiltRad;
      document.documentElement.style.setProperty('--stage-tilt-x', `${(-ny * maxTiltDeg).toFixed(2)}deg`);
      document.documentElement.style.setProperty('--stage-tilt-y', `${(nx * maxTiltDeg).toFixed(2)}deg`);
    },
    { passive: true }
  );

  document.querySelectorAll('.fui-btn[data-target]').forEach((btn) => {
    btn.addEventListener('click', () => controller.setState(btn.dataset.target));
  });

  document.querySelectorAll('[data-win-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => windowManager.toggleWindow(btn.dataset.winToggle));
  });

  document.querySelectorAll('[data-open-win]').forEach((pill) => {
    pill.addEventListener('click', () => windowManager.toggleWindow(pill.dataset.openWin));
  });

  document.querySelectorAll('[data-close-win]').forEach((btn) => {
    btn.addEventListener('click', () => windowManager.closeWindow(btn.dataset.closeWin));
  });

  document.getElementById('toggle-all-win-btn')?.addEventListener('click', () => {
    windowManager.toggleAll();
  });

  const toggleGraphBtn = document.getElementById('toggle-graph-btn');
  toggleGraphBtn?.addEventListener('click', () => {
    const visible = graphSystem.toggleVisibility();
    toggleGraphBtn.classList.toggle('active', visible);
    audioEngine.playUiClick();
  });

  document.getElementById('clear-route-btn')?.addEventListener('click', () => {
    graphSystem.clearRoute(true);
  });

  const muteBtn = document.getElementById('mute-btn');
  muteBtn?.addEventListener('click', () => {
    const muted = audioEngine.toggleMute();
    muteBtn.classList.toggle('active', muted);
  });

  const resetCamera = () => {
    audioEngine.playUiClick();
    gsap.to(camera.position, {
      x: DEFAULT_CAM_POS.x,
      y: DEFAULT_CAM_POS.y,
      z: DEFAULT_CAM_POS.z,
      duration: 0.65,
      ease: 'power3.out',
    });
    gsap.to(controls.target, {
      x: 0,
      y: 0,
      z: 0,
      duration: 0.65,
      ease: 'power3.out',
    });
  };
  document.getElementById('reset-cam-btn')?.addEventListener('click', resetCamera);

  // Spatial Node-Search & Topology Filter Bar Controller
  const searchInput = document.getElementById('node-search-input');
  const clearBtn = document.getElementById('search-clear-btn');
  const dropdown = document.getElementById('search-results-dropdown');
  const counterEl = document.getElementById('topo-match-counter');
  const filterPills = document.querySelectorAll('.filter-pill[data-filter]');
  let dropdownIndex = -1;

  function renderDropdown() {
    if (!searchInput || !dropdown) return;
    const query = searchInput.value.trim();
    const matches = graphSystem.getFilteredNodes();

    if (clearBtn) clearBtn.classList.toggle('visible', query.length > 0);

    if (!query && document.activeElement !== searchInput) {
      dropdown.classList.remove('open');
      dropdown.innerHTML = '';
      dropdownIndex = -1;
      return;
    }

    if (matches.length === 0) {
      dropdown.innerHTML = `<div class="search-result-item"><span class="sri-meta">NO MATCHING TOPOLOGY NODES IN ACTIVE FILTER</span></div>`;
      dropdown.classList.add('open');
      dropdownIndex = -1;
      return;
    }

    dropdown.innerHTML = matches
      .map((node, idx) => {
        const zStr = `${node.basePos.z >= 0 ? '+' : ''}${node.basePos.z.toFixed(2)}m`;
        const roleClass = node.isFault ? 'sri-role fault' : 'sri-role';
        const roleText = node.isFault ? 'FAULT' : node.role;
        const badge =
          node.index === graphSystem.sourceIndex
            ? ' [SRC]'
            : node.index === graphSystem.targetIndex
              ? ' [DST]'
              : '';
        return `
          <div class="search-result-item ${idx === dropdownIndex ? 'selected' : ''}" data-node-idx="${node.index}" role="option">
            <div class="sri-left">
              <span class="sri-id">${node.id}${badge}</span>
              <span class="${roleClass}">${roleText}</span>
            </div>
            <span class="sri-meta">${node.winLabel} • Z${zStr}</span>
          </div>
        `;
      })
      .join('');

    dropdown.classList.add('open');
  }

  graphSystem.onFilterChange = (stats) => {
    if (counterEl) {
      counterEl.innerHTML = `<strong>${stats.matchedNodes}/${stats.totalNodes}</strong> NODES • <strong>${stats.matchedEdges}/${stats.totalEdges}</strong> EDGES`;
    }
    renderDropdown();
  };
  graphSystem.onFilterChange(graphSystem.getStats());

  searchInput?.addEventListener('input', () => {
    dropdownIndex = -1;
    if (!graphSystem.isVisible) {
      graphSystem.setVisible(true);
      toggleGraphBtn?.classList.add('active');
    }
    graphSystem.setSearchQuery(searchInput.value);
  });

  searchInput?.addEventListener('focus', renderDropdown);

  searchInput?.addEventListener('keydown', (e) => {
    e.stopPropagation();
    const matches = graphSystem.getFilteredNodes();

    if (e.key === 'Escape') {
      if (searchInput.value) {
        searchInput.value = '';
        graphSystem.setSearchQuery('');
      }
      dropdown?.classList.remove('open');
      searchInput.blur();
      return;
    }

    if (e.key === 'ArrowDown' && matches.length > 0) {
      e.preventDefault();
      dropdownIndex = (dropdownIndex + 1) % matches.length;
      renderDropdown();
    } else if (e.key === 'ArrowUp' && matches.length > 0) {
      e.preventDefault();
      dropdownIndex = (dropdownIndex - 1 + matches.length) % matches.length;
      renderDropdown();
    } else if (e.key === 'Enter' && matches.length > 0) {
      e.preventDefault();
      const chosen = matches[dropdownIndex >= 0 ? dropdownIndex : 0];
      if (chosen) {
        graphSystem.selectNodeForRouting(chosen.index, true);
        searchInput.value = '';
        graphSystem.setSearchQuery('');
        dropdown?.classList.remove('open');
        searchInput.blur();
      }
    }
  });

  dropdown?.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('.search-result-item[data-node-idx]');
    if (!item) return;
    e.preventDefault();
    const nodeIdx = Number(item.dataset.nodeIdx);
    graphSystem.selectNodeForRouting(nodeIdx, true);
    if (searchInput) searchInput.value = '';
    graphSystem.setSearchQuery('');
    dropdown.classList.remove('open');
    searchInput?.blur();
  });

  clearBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    graphSystem.setSearchQuery('');
    audioEngine.playUiClick();
    searchInput?.focus();
  });

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const targetFilter = pill.dataset.filter;
      filterPills.forEach((p) => p.classList.toggle('active', p === pill));
      if (!graphSystem.isVisible) {
        graphSystem.setVisible(true);
        toggleGraphBtn?.classList.add('active');
      }
      graphSystem.setFilterRole(targetFilter);
      audioEngine.playUiClick();
    });
  });

  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#topology-bar')) {
      dropdown?.classList.remove('open');
    }
  });

  // Global Keyboard Shortcuts (Ignored when typing inside Search Input)
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key.toLowerCase();
    if (e.key === '/') {
      e.preventDefault();
      searchInput?.focus();
    } else if (e.key === '1') {
      controller.setState('idle');
    } else if (e.key === '2') {
      controller.setState('scanning');
    } else if (e.key === '3') {
      controller.setState('locked');
    } else if (e.key === '4') {
      controller.setState('alert');
    } else if (k === 'w') {
      windowManager.toggleAll();
    } else if (k === 'g') {
      const visible = graphSystem.toggleVisibility();
      toggleGraphBtn?.classList.toggle('active', visible);
      audioEngine.playUiClick();
    } else if (k === 'c') {
      graphSystem.clearRoute(true);
    } else if (k === 'm') {
      const muted = audioEngine.toggleMute();
      muteBtn?.classList.toggle('active', muted);
    } else if (k === 'r') {
      resetCamera();
    }
  });

  // Viewport Resize Handler
  window.addEventListener('resize', () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    resize(w, h);
  });

  // Telemetry DOM Refs
  const elScan = document.getElementById('val-scan');
  const elGain = document.getElementById('val-gain');
  const elBloom = document.getElementById('val-bloom');
  const elBz = document.getElementById('val-bz');
  const elTilt = document.getElementById('val-tilt');
  const audioBars = document.querySelectorAll('#audio-bars .audio-bar');

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    reticleRig.rotation.x += (targetTilt.x - reticleRig.rotation.x) * 0.08;
    reticleRig.rotation.y += (targetTilt.y - reticleRig.rotation.y) * 0.08;

    controller.update(delta, elapsed);
    controls.update();

    graphSystem.update(delta, elapsed, container.clientWidth, container.clientHeight);
    calloutProjector.update(
      camera,
      container.clientWidth,
      container.clientHeight,
      lockBrackets,
      polarDisc.material
    );
    imageryEngine.update(elapsed, windowManager.getStates(), controller.getState());
    audioEngine.updateVisualizer(delta, elapsed, audioBars);

    composer.render();

    if (elScan) elScan.textContent = polarDisc.material.uniforms.uScanSpeed.value.toFixed(2);
    if (elGain) elGain.textContent = polarDisc.material.uniforms.uHdrGain.value.toFixed(2);
    if (elBloom) elBloom.textContent = bloomPass.strength.toFixed(2);
    if (elBz) elBz.textContent = `+${lockBrackets.position.z.toFixed(2)}m`;
    if (elTilt) {
      const degX = THREE.MathUtils.radToDeg(reticleRig.rotation.x).toFixed(1);
      const degY = THREE.MathUtils.radToDeg(reticleRig.rotation.y).toFixed(1);
      elTilt.textContent = `${degX}° / ${degY}°`;
    }
  }

  animate();
} catch (err) {
  const label = document.getElementById('state-label');
  if (label) label.textContent = `RENDER_FAULT // ${err?.message || 'WEBGL_INIT_ERROR'}`;
}
