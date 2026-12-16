import * as THREE from 'three';
import gsap from 'gsap';

/* =========================================================================
   MODULE 05 // INTERACTIVE 3D GRAPH NODES, EDGES & SHORTEST-PATH TRACER
   14 3D nodes, 22 weighted edges, 44 HDR signal packets, Dijkstra 3D path
   solver, instanced volumetric HDR path conduits, and dual SRC/DST reticles.
   ========================================================================= */
export class SpatialGraphSystem {
  constructor(parentRig, audioEngine, windowManager, camera, domElement) {
    this.parentRig = parentRig;
    this.audioEngine = audioEngine;
    this.windowManager = windowManager;
    this.camera = camera;
    this.domElement = domElement;

    this.group = new THREE.Group();
    this.parentRig.add(this.group);

    this.isVisible = true;
    this.currentState = 'idle';
    this.searchQuery = '';
    this.activeFilter = 'ALL';
    this.hoveredIndex = -1;
    this.onFilterChange = null;

    // Shortest-Path Pair Selection State (SRC -> DST)
    this.sourceIndex = -1;
    this.targetIndex = -1;
    this.pathNodes = [];
    this.pathNodeSet = new Set();
    this.pathEdges = new Set();
    this.pathEdgeDirection = new Map(); // edgeIdx -> 1 (a->b) or -1 (b->a)
    this.pathStats = null;
    this.traceProgress = { value: 0 };
    this.traceTween = null;

    const nodeSpecs = [
      { id: 'SYS_CORE',   role: 'HUB',     pos: [ 0.00,  0.00,  0.14], win: 'win1', winLabel: 'WIN_01 [LIDAR]', latency: '0.4 ms', throughput: '128.0 Gbps', isFault: false },
      { id: 'NAV_HUB',    role: 'HUB',     pos: [-0.68,  0.46,  0.24], win: 'win2', winLabel: 'WIN_02 [RECON]', latency: '0.9 ms', throughput: '84.2 Gbps',  isFault: false },
      { id: 'OPTIC_AI',   role: 'HUB',     pos: [ 0.72,  0.42,  0.22], win: 'win2', winLabel: 'WIN_02 [RECON]', latency: '1.1 ms', throughput: '92.6 Gbps',  isFault: false },
      { id: 'LIDAR_N',    role: 'SENSOR',  pos: [-1.28,  0.86, -0.18], win: 'win1', winLabel: 'WIN_01 [LIDAR]', latency: '1.8 ms', throughput: '42.0 Gbps',  isFault: false },
      { id: 'LIDAR_S',    role: 'SENSOR',  pos: [-1.34, -0.64, -0.26], win: 'win1', winLabel: 'WIN_01 [LIDAR]', latency: '2.1 ms', throughput: '39.5 Gbps',  isFault: false },
      { id: 'BATHY_DSP',  role: 'COMPUTE', pos: [-0.78, -0.42,  0.06], win: 'win1', winLabel: 'WIN_01 [LIDAR]', latency: '1.4 ms', throughput: '64.8 Gbps',  isFault: false },
      { id: 'APERTURE_L', role: 'SENSOR',  pos: [ 0.12,  1.12, -0.12], win: 'win2', winLabel: 'WIN_02 [RECON]', latency: '1.6 ms', throughput: '51.2 Gbps',  isFault: false },
      { id: 'PHASE_SYNC', role: 'COMPUTE', pos: [ 0.06, -0.96,  0.08], win: 'win2', winLabel: 'WIN_02 [RECON]', latency: '1.2 ms', throughput: '58.4 Gbps',  isFault: false },
      { id: 'SAR_BEAM',   role: 'SENSOR',  pos: [ 1.26,  0.88, -0.20], win: 'win2', winLabel: 'WIN_02 [RECON]', latency: '1.9 ms', throughput: '47.1 Gbps',  isFault: false },
      { id: 'VEC_SOLVER', role: 'COMPUTE', pos: [ 1.32, -0.12,  0.32], win: 'win2', winLabel: 'WIN_02 [RECON]', latency: '1.3 ms', throughput: '71.0 Gbps',  isFault: false },
      { id: 'GYRO_REF',   role: 'SENSOR',  pos: [-0.18, -1.34, -0.45], win: 'win1', winLabel: 'WIN_01 [LIDAR]', latency: '2.4 ms', throughput: '18.6 Gbps',  isFault: false },
      { id: 'THERM_ARR',  role: 'SENSOR',  pos: [ 0.82, -0.58,  0.28], win: 'win3', winLabel: 'WIN_03 [DIAG]',  latency: '3.8 ms', throughput: '33.4 Gbps',  isFault: true  },
      { id: 'PWR_CELL',   role: 'COMPUTE', pos: [ 1.24, -0.94, -0.14], win: 'win3', winLabel: 'WIN_03 [DIAG]',  latency: '4.5 ms', throughput: '29.1 Gbps',  isFault: true  },
      { id: 'SPECTRA_IO', role: 'COMPUTE', pos: [ 0.42, -1.28, -0.34], win: 'win3', winLabel: 'WIN_03 [DIAG]',  latency: '4.1 ms', throughput: '31.7 Gbps',  isFault: true  },
    ];

    const edgeSpecs = [
      ['SYS_CORE', 'NAV_HUB', 0.95],
      ['SYS_CORE', 'OPTIC_AI', 0.95],
      ['SYS_CORE', 'BATHY_DSP', 0.85],
      ['SYS_CORE', 'PHASE_SYNC', 0.82],
      ['SYS_CORE', 'THERM_ARR', 0.78],
      ['NAV_HUB', 'LIDAR_N', 0.88],
      ['NAV_HUB', 'APERTURE_L', 0.80],
      ['NAV_HUB', 'BATHY_DSP', 0.74],
      ['OPTIC_AI', 'APERTURE_L', 0.84],
      ['OPTIC_AI', 'SAR_BEAM', 0.90],
      ['OPTIC_AI', 'VEC_SOLVER', 0.86],
      ['LIDAR_N', 'LIDAR_S', 0.72],
      ['LIDAR_S', 'BATHY_DSP', 0.85],
      ['LIDAR_S', 'GYRO_REF', 0.65],
      ['BATHY_DSP', 'PHASE_SYNC', 0.70],
      ['PHASE_SYNC', 'GYRO_REF', 0.68],
      ['PHASE_SYNC', 'SPECTRA_IO', 0.75],
      ['SAR_BEAM', 'VEC_SOLVER', 0.82],
      ['VEC_SOLVER', 'THERM_ARR', 0.76],
      ['THERM_ARR', 'PWR_CELL', 0.92],
      ['THERM_ARR', 'SPECTRA_IO', 0.89],
      ['PWR_CELL', 'SPECTRA_IO', 0.84],
    ];

    const idToIndex = new Map();
    nodeSpecs.forEach((spec, idx) => idToIndex.set(spec.id, idx));

    this.nodes = nodeSpecs.map((spec, index) => ({
      ...spec,
      index,
      latencyMs: parseFloat(spec.latency) || 1.0,
      bandwidthGbps: parseFloat(spec.throughput) || 40.0,
      basePos: new THREE.Vector3(...spec.pos),
      currentPos: new THREE.Vector3(...spec.pos),
      degree: 0,
      neighbors: new Set(),
      adj: [], // { to, edgeIdx, cost }
      matched: true,
      phase: index * 0.73,
      group: null,
      coreMat: null,
      ringMat: null,
      ringMesh: null,
      hitMesh: null,
    }));

    this.edges = edgeSpecs.map(([fromId, toId, weight], idx) => {
      const a = idToIndex.get(fromId);
      const b = idToIndex.get(toId);
      const nodeA = this.nodes[a];
      const nodeB = this.nodes[b];
      const cost = (1.15 - weight) * 4.0 + (nodeA.latencyMs + nodeB.latencyMs) * 0.5;

      nodeA.degree++;
      nodeB.degree++;
      nodeA.neighbors.add(b);
      nodeB.neighbors.add(a);
      nodeA.adj.push({ to: b, edgeIdx: idx, cost });
      nodeB.adj.push({ to: a, edgeIdx: idx, cost });

      return { index: idx, a, b, weight, cost };
    });

    this.edgePulseTimers = new Float32Array(this.edges.length);

    this.hitMeshes = [];
    const hitGeom = new THREE.SphereGeometry(0.135, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    this.nodes.forEach((node) => {
      const nodeGroup = new THREE.Group();
      nodeGroup.position.copy(node.basePos);

      const isHub = node.role === 'HUB';
      const coreGeom = new THREE.OctahedronGeometry(isHub ? 0.052 : 0.036, 0);
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0x5ce1e6).multiplyScalar(1.6),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const coreMesh = new THREE.Mesh(coreGeom, coreMat);

      const ringGeom = new THREE.RingGeometry(
        isHub ? 0.076 : 0.056,
        isHub ? 0.089 : 0.067,
        32
      );
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0x5ce1e6).multiplyScalar(0.85),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const ringMesh = new THREE.Mesh(ringGeom, ringMat);

      const hitMesh = new THREE.Mesh(hitGeom, hitMat);
      hitMesh.userData.nodeIndex = node.index;
      this.hitMeshes.push(hitMesh);

      nodeGroup.add(coreMesh, ringMesh, hitMesh);
      this.group.add(nodeGroup);

      node.group = nodeGroup;
      node.coreMat = coreMat;
      node.ringMat = ringMat;
      node.ringMesh = ringMesh;
      node.hitMesh = hitMesh;
    });

    // Source (SRC) Diamond Target Reticle
    const srcGeom = new THREE.RingGeometry(0.115, 0.136, 4);
    this.sourceMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x9efaff).multiplyScalar(2.4),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.sourceReticle = new THREE.Mesh(srcGeom, this.sourceMat);
    this.sourceReticle.visible = false;
    this.group.add(this.sourceReticle);

    // Destination (DST) Hexagonal Target Lock Reticle
    const dstGeom = new THREE.RingGeometry(0.125, 0.148, 6);
    this.targetMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x38f2af).multiplyScalar(2.8),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.targetReticle = new THREE.Mesh(dstGeom, this.targetMat);
    this.targetReticle.visible = false;
    this.group.add(this.targetReticle);

    // Instanced 3D HDR Volumetric Laser Conduit for Traced Shortest Path
    const maxConduitHops = this.nodes.length;
    const conduitGeom = new THREE.CylinderGeometry(0.014, 0.014, 1, 8, 1, true);
    this.conduitMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x38f2af).multiplyScalar(2.9),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.pathConduitMesh = new THREE.InstancedMesh(
      conduitGeom,
      this.conduitMaterial,
      maxConduitHops
    );
    this.pathConduitMesh.count = 0;
    this.pathConduitMesh.frustumCulled = false;
    this.group.add(this.pathConduitMesh);

    // Weighted 3D Edges
    const edgePositions = new Float32Array(this.edges.length * 2 * 3);
    const edgeColors = new Float32Array(this.edges.length * 2 * 3);
    this.edgeGeometry = new THREE.BufferGeometry();
    this.edgeGeometry.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
    this.edgeGeometry.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3));

    this.edgeMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.edgeLines = new THREE.LineSegments(this.edgeGeometry, this.edgeMaterial);
    this.group.add(this.edgeLines);

    // Animated HDR Signal Packets
    this.packets = [];
    for (let e = 0; e < this.edges.length; e++) {
      this.packets.push({ edgeIdx: e, t: (e * 0.37) % 1, dir: 1 });
      this.packets.push({ edgeIdx: e, t: (e * 0.61 + 0.5) % 1, dir: -1 });
    }

    const pktPositions = new Float32Array(this.packets.length * 3);
    const pktColors = new Float32Array(this.packets.length * 3);
    this.packetGeometry = new THREE.BufferGeometry();
    this.packetGeometry.setAttribute('position', new THREE.BufferAttribute(pktPositions, 3));
    this.packetGeometry.setAttribute('color', new THREE.BufferAttribute(pktColors, 3));

    this.packetMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      vertexShader: /* glsl */ `
        attribute vec3 color;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(24.0 / -mvPosition.z, 3.0, 9.5);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        void main() {
          vec2 c = gl_PointCoord * 2.0 - 1.0;
          float distSq = dot(c, c);
          if (distSq > 1.0) discard;
          float alpha = exp(-distSq * 4.8);
          gl_FragColor = vec4(vColor * alpha, 1.0);
        }
      `,
    });

    this.packetPoints = new THREE.Points(this.packetGeometry, this.packetMaterial);
    this.group.add(this.packetPoints);

    // Raycaster & DOM Inspector Setup
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2(-99, -99);
    this.pointerDownPos = { x: 0, y: 0 };
    this.hasPointer = false;

    this.inspectorEl = document.getElementById('graph-inspector');
    this.giNodeId = document.getElementById('gi-node-id');
    this.giNodeRole = document.getElementById('gi-node-role');
    this.giDegree = document.getElementById('gi-degree');
    this.giLatency = document.getElementById('gi-latency');
    this.giThroughput = document.getElementById('gi-throughput');
    this.giWindow = document.getElementById('gi-window');

    // Route Tracer HUD Refs
    this.routeBarEl = document.getElementById('route-tracer-bar');
    this.routeSummaryEl = document.getElementById('route-summary-text');
    this.routeMetricsEl = document.getElementById('route-metrics-text');
    this.routeTrailEl = document.getElementById('route-hops-trail');
    this.routeClearBtn = document.getElementById('clear-route-btn');

    // Pre-allocated math helpers for zero-GC 60fps loop
    this.tempWorldVec = new THREE.Vector3();
    this.tempViewVec = new THREE.Vector3();
    this.tempNdcVec = new THREE.Vector3();
    this.tempColor = new THREE.Color();
    this.tempSegDir = new THREE.Vector3();
    this.tempSegMid = new THREE.Vector3();
    this.tempSegScale = new THREE.Vector3();
    this.tempUpVec = new THREE.Vector3(0, 1, 0);
    this.tempQuat = new THREE.Quaternion();
    this.tempMatrix = new THREE.Matrix4();

    this.domElement.addEventListener('pointermove', (e) => {
      const rect = this.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.hasPointer = true;
    }, { passive: true });

    this.domElement.addEventListener('pointerleave', () => {
      this.hasPointer = false;
      this.hoveredIndex = -1;
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    }, { passive: true });

    this.domElement.addEventListener('pointerup', (e) => {
      if (!this.isVisible) return;
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (dist < 6) {
        if (this.hoveredIndex >= 0) {
          this.selectNodeForRouting(this.hoveredIndex, true);
        } else if ((this.sourceIndex >= 0 || this.targetIndex >= 0) && !this.searchQuery) {
          this.clearRoute(true);
        }
      }
    });

    this.recomputeMatches(false);
    this.updateRouteHud();
  }

  /* -----------------------------------------------------------------------
     DIJKSTRA 3D SHORTEST-PATH SOLVER & PAIR SELECTION STATE MACHINE
     ----------------------------------------------------------------------- */
  computeShortestPath(srcIdx, dstIdx) {
    const n = this.nodes.length;
    const dist = new Float64Array(n).fill(Infinity);
    const prevNode = new Int32Array(n).fill(-1);
    const prevEdge = new Int32Array(n).fill(-1);
    const visited = new Uint8Array(n);

    dist[srcIdx] = 0;

    for (let step = 0; step < n; step++) {
      let u = -1;
      let bestDist = Infinity;
      for (let i = 0; i < n; i++) {
        if (!visited[i] && dist[i] < bestDist) {
          bestDist = dist[i];
          u = i;
        }
      }
      if (u === -1 || u === dstIdx) break;
      visited[u] = 1;

      for (const link of this.nodes[u].adj) {
        if (visited[link.to]) continue;
        const alt = dist[u] + link.cost;
        if (alt < dist[link.to]) {
          dist[link.to] = alt;
          prevNode[link.to] = u;
          prevEdge[link.to] = link.edgeIdx;
        }
      }
    }

    this.pathNodes = [];
    this.pathNodeSet.clear();
    this.pathEdges.clear();
    this.pathEdgeDirection.clear();
    this.pathStats = null;

    if (prevNode[dstIdx] === -1 && srcIdx !== dstIdx) {
      return false;
    }

    let curr = dstIdx;
    while (curr !== -1) {
      this.pathNodes.push(curr);
      this.pathNodeSet.add(curr);
      const eIdx = prevEdge[curr];
      if (eIdx !== -1) {
        this.pathEdges.add(eIdx);
        const edge = this.edges[eIdx];
        const fromNode = prevNode[curr];
        this.pathEdgeDirection.set(eIdx, edge.a === fromNode ? 1 : -1);
      }
      curr = prevNode[curr];
    }
    this.pathNodes.reverse();

    let totalLatency = 0;
    let minBandwidth = Infinity;
    for (let i = 0; i < this.pathNodes.length; i++) {
      const node = this.nodes[this.pathNodes[i]];
      if (i > 0) totalLatency += node.latencyMs;
      if (node.bandwidthGbps < minBandwidth) minBandwidth = node.bandwidthGbps;
    }

    this.pathStats = {
      hops: Math.max(0, this.pathNodes.length - 1),
      totalLatencyMs: totalLatency,
      minBandwidthGbps: minBandwidth,
      labels: this.pathNodes.map((idx) => this.nodes[idx].id),
    };

    // Animate HDR 3D laser conduit hop-by-hop from SRC to DST
    this.traceTween?.kill();
    this.traceProgress.value = 0;
    this.traceTween = gsap.to(this.traceProgress, {
      value: 1,
      duration: 0.45,
      ease: 'power2.out',
    });

    this.pathEdges.forEach((edgeIdx) => {
      this.edgePulseTimers[edgeIdx] = 1.0;
    });

    return true;
  }

  selectNodeForRouting(index, openLinkedWindow = true) {
    const node = this.nodes[index];
    if (!node) return;

    if (this.sourceIndex === -1) {
      // 1st click: Lock Source (SRC)
      this.sourceIndex = index;
      this.targetIndex = -1;
      this.clearPathDataOnly();
      this.pulseIncidentEdges(index);
      this.audioEngine?.playNodeHover(node.degree + 2);
    } else if (this.targetIndex === -1 && index !== this.sourceIndex) {
      // 2nd click: Lock Destination (DST) and trace 3D shortest path
      this.targetIndex = index;
      const found = this.computeShortestPath(this.sourceIndex, this.targetIndex);
      if (found && this.pathStats) {
        this.audioEngine?.playPathTraced(this.pathStats.hops);
      }
    } else if (index === this.sourceIndex && this.targetIndex === -1) {
      // Clicking sole SRC toggles it off
      this.clearRoute(true);
      return;
    } else {
      // 3rd click (or re-selecting): Promote to new SRC and await new DST
      this.sourceIndex = index;
      this.targetIndex = -1;
      this.clearPathDataOnly();
      this.pulseIncidentEdges(index);
      this.audioEngine?.playNodeHover(node.degree + 2);
    }

    gsap.fromTo(
      node.group.scale,
      { x: 1.65, y: 1.65, z: 1.65 },
      { x: 1.0, y: 1.0, z: 1.0, duration: 0.42, ease: 'back.out(2)' }
    );

    if (openLinkedWindow && this.windowManager?.openWindow) {
      this.windowManager.openWindow(node.win);
    }

    this.updateRouteHud();
  }

  clearPathDataOnly() {
    this.traceTween?.kill();
    this.traceProgress.value = 0;
    this.pathNodes = [];
    this.pathNodeSet.clear();
    this.pathEdges.clear();
    this.pathEdgeDirection.clear();
    this.pathStats = null;
    this.pathConduitMesh.count = 0;
  }

  clearRoute(playAudio = false) {
    this.sourceIndex = -1;
    this.targetIndex = -1;
    this.clearPathDataOnly();
    this.updateRouteHud();
    if (playAudio) this.audioEngine?.playUiClick();
  }

  updateRouteHud() {
    if (!this.routeBarEl || !this.routeSummaryEl || !this.routeMetricsEl || !this.routeTrailEl) return;

    const hasFullRoute = this.sourceIndex >= 0 && this.targetIndex >= 0 && this.pathStats;
    const hasSourceOnly = this.sourceIndex >= 0 && this.targetIndex === -1;

    this.routeBarEl.classList.toggle('has-route', Boolean(hasFullRoute));
    if (this.routeClearBtn) {
      this.routeClearBtn.classList.toggle('visible', this.sourceIndex >= 0);
    }

    if (hasFullRoute) {
      const srcName = this.nodes[this.sourceIndex].id;
      const dstName = this.nodes[this.targetIndex].id;
      this.routeSummaryEl.textContent = `ROUTE // ${srcName} ➔ ${dstName}`;
      this.routeMetricsEl.textContent = `${this.pathStats.hops} HOPS • ${this.pathStats.totalLatencyMs.toFixed(1)} ms • ${this.pathStats.minBandwidthGbps.toFixed(1)} Gbps`;
      this.routeTrailEl.textContent = this.pathStats.labels.join(' → ');
    } else if (hasSourceOnly) {
      const srcName = this.nodes[this.sourceIndex].id;
      this.routeSummaryEl.textContent = `SRC // ${srcName} LOCKED`;
      this.routeMetricsEl.textContent = 'AWAITING_DST_NODE';
      this.routeTrailEl.textContent = `Click a 2nd node in 3D space (or search) to trace shortest path from ${srcName}`;
    } else {
      this.routeSummaryEl.textContent = 'ROUTE // SELECT 2 NODES';
      this.routeMetricsEl.textContent = 'DIJKSTRA_3D_READY';
      this.routeTrailEl.textContent = 'Click any 2 nodes in 3D space (or search) to trace shortest path';
    }
  }

  /* -----------------------------------------------------------------------
     SEARCH & ROLE FILTERING
     ----------------------------------------------------------------------- */
  recomputeMatches(autoPinSingleMatch = true) {
    const q = this.searchQuery.trim().toUpperCase();
    let matchedCount = 0;
    let lastMatchedIdx = -1;

    this.nodes.forEach((node) => {
      const roleOk =
        this.activeFilter === 'ALL' ||
        (this.activeFilter === 'FAULT' ? node.isFault : node.role === this.activeFilter);

      const haystack = `${node.id} ${node.role} ${node.win} ${node.winLabel} ${node.isFault ? 'FAULT' : ''}`.toUpperCase();
      const queryOk = !q || haystack.includes(q);

      node.matched = roleOk && queryOk;
      if (node.matched) {
        matchedCount++;
        lastMatchedIdx = node.index;
      }
    });

    if (autoPinSingleMatch && q && matchedCount === 1 && lastMatchedIdx >= 0) {
      if (this.sourceIndex === -1) {
        this.sourceIndex = lastMatchedIdx;
        this.pulseIncidentEdges(lastMatchedIdx);
        this.updateRouteHud();
      } else if (this.targetIndex === -1 && lastMatchedIdx !== this.sourceIndex) {
        this.targetIndex = lastMatchedIdx;
        this.computeShortestPath(this.sourceIndex, this.targetIndex);
        this.updateRouteHud();
      }
    }

    if (typeof this.onFilterChange === 'function') {
      this.onFilterChange(this.getStats());
    }
  }

  setSearchQuery(query) {
    this.searchQuery = String(query ?? '');
    this.recomputeMatches(true);
  }

  setFilterRole(role) {
    this.activeFilter = role || 'ALL';
    this.recomputeMatches(true);
  }

  getFilteredNodes() {
    return this.nodes.filter((n) => n.matched);
  }

  getStats() {
    const matchedNodes = this.nodes.filter((n) => n.matched).length;
    const matchedEdges = this.edges.filter(
      (e) => this.nodes[e.a].matched && this.nodes[e.b].matched
    ).length;
    return {
      matchedNodes,
      totalNodes: this.nodes.length,
      matchedEdges,
      totalEdges: this.edges.length,
    };
  }

  pulseIncidentEdges(nodeIndex) {
    this.edges.forEach((edge, idx) => {
      if (edge.a === nodeIndex || edge.b === nodeIndex) {
        this.edgePulseTimers[idx] = 1.0;
      }
    });
  }

  focusNodeByIndex(index, openLinkedWindow = true) {
    this.selectNodeForRouting(index, openLinkedWindow);
  }

  setVisible(visible) {
    this.isVisible = Boolean(visible);
    this.group.visible = this.isVisible;
    if (!this.isVisible) {
      this.hoveredIndex = -1;
      this.hideInspector();
    }
  }

  toggleVisibility() {
    this.setVisible(!this.isVisible);
    return this.isVisible;
  }

  setState(stateName) {
    this.currentState = stateName;
    const spreadScalar = stateName === 'locked' ? 0.88 : stateName === 'scanning' ? 1.06 : 1.0;
    const zScalar = stateName === 'locked' ? 1.25 : stateName === 'alert' ? 1.15 : 1.0;

    this.nodes.forEach((node) => {
      gsap.to(node.basePos, {
        x: node.pos[0] * spreadScalar,
        y: node.pos[1] * spreadScalar,
        z: node.pos[2] * zScalar,
        duration: 0.45,
        ease: 'power3.out',
      });
    });
  }

  hideInspector() {
    if (!this.inspectorEl) return;
    this.inspectorEl.classList.remove('visible');
    this.inspectorEl.style.opacity = '0';
    this.inspectorEl.setAttribute('aria-hidden', 'true');
  }

  updateInspector(node, width, height) {
    if (!this.inspectorEl || !node) {
      this.hideInspector();
      return;
    }

    node.group.getWorldPosition(this.tempWorldVec);
    this.tempViewVec.copy(this.tempWorldVec).applyMatrix4(this.camera.matrixWorldInverse);
    if (this.tempViewVec.z >= -0.05) {
      this.hideInspector();
      return;
    }

    this.tempNdcVec.copy(this.tempWorldVec).project(this.camera);
    const sx = (this.tempNdcVec.x * 0.5 + 0.5) * width;
    const sy = (-this.tempNdcVec.y * 0.5 + 0.5) * height;

    const cardW = 222;
    const cardH = 128;
    const offsetX = sx > width - cardW - 36 ? -(cardW + 18) : 18;
    const offsetY = sy > height - cardH - 36 ? -(cardH + 12) : -14;

    const clampedX = Math.max(14, Math.min(width - cardW - 14, sx + offsetX));
    const clampedY = Math.max(14, Math.min(height - cardH - 14, sy + offsetY));

    const routeBadge =
      node.index === this.sourceIndex
        ? ' [SRC]'
        : node.index === this.targetIndex
          ? ' [DST]'
          : '';

    this.giNodeId.textContent = `${node.id}${routeBadge}`;
    const zStr = `${node.currentPos.z >= 0 ? '+' : ''}${node.currentPos.z.toFixed(2)}`;
    this.giNodeRole.textContent = `${node.isFault ? 'FAULT' : node.role} // Z${zStr}`;
    this.giDegree.textContent = `${node.degree} LINKS`;
    this.giLatency.textContent = node.latency;
    this.giThroughput.textContent = node.throughput;
    this.giWindow.textContent = node.winLabel;

    this.inspectorEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
    this.inspectorEl.classList.add('visible');
    this.inspectorEl.style.opacity = '1';
    this.inspectorEl.setAttribute('aria-hidden', 'false');
  }

  update(delta, elapsed, width, height) {
    if (!this.isVisible) return;

    const isAlertState = this.currentState === 'alert';
    const isFiltered = this.activeFilter !== 'ALL' || this.searchQuery.trim().length > 0;
    const hasActiveRoute = this.pathNodes.length >= 2;

    if (this.hasPointer) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
      let nextHover = -1;
      for (const hit of hits) {
        const idx = hit.object.userData.nodeIndex;
        if (!isFiltered || this.nodes[idx].matched || this.pathNodeSet.has(idx)) {
          nextHover = idx;
          break;
        }
      }
      if (nextHover !== this.hoveredIndex) {
        this.hoveredIndex = nextHover;
        if (nextHover >= 0) {
          this.audioEngine?.playNodeHover(this.nodes[nextHover].degree);
        }
      }
    }

    const activeInspectIdx =
      this.hoveredIndex >= 0
        ? this.hoveredIndex
        : this.targetIndex >= 0
          ? this.targetIndex
          : this.sourceIndex;
    const activeNode = activeInspectIdx >= 0 ? this.nodes[activeInspectIdx] : null;

    this.nodes.forEach((node) => {
      const breathZ = Math.sin(elapsed * 1.4 + node.phase) * 0.018;
      node.currentPos.set(node.basePos.x, node.basePos.y, node.basePos.z + breathZ);
      node.group.position.copy(node.currentPos);

      const isSource = node.index === this.sourceIndex;
      const isTarget = node.index === this.targetIndex;
      const isOnPath = this.pathNodeSet.has(node.index);
      const isActive = node.index === activeInspectIdx;
      const isNeighbor = activeNode ? activeNode.neighbors.has(node.index) : false;

      const spinSpeed =
        isSource || isTarget || isActive
          ? 2.6
          : isOnPath || (node.matched && isFiltered)
            ? 1.45
            : 0.45;
      node.ringMesh.rotation.z += spinSpeed * delta;

      const targetRingScale =
        isSource || isTarget || isActive
          ? 1.42
          : isOnPath || (node.matched && isFiltered)
            ? 1.22
            : 1.0;
      node.ringMesh.scale.lerp(
        this.tempWorldVec.set(targetRingScale, targetRingScale, 1),
        0.16
      );

      const useAmber =
        (isAlertState && node.isFault) ||
        (this.activeFilter === 'FAULT' && node.isFault);

      let hex = useAmber ? 0xffaa2b : 0x5ce1e6;
      if (isTarget || isOnPath) {
        hex = useAmber ? 0xffd27d : 0x38f2af;
      } else if (isSource || isActive) {
        hex = useAmber ? 0xffd27d : 0xb8fcff;
      }

      let coreGain = 1.45;
      let ringGain = 0.78;

      if (!node.matched && !isOnPath && !isSource) {
        coreGain = 0.14;
        ringGain = 0.08;
      } else if (isSource || isTarget || isActive) {
        coreGain = 2.95;
        ringGain = 2.25;
      } else if (isOnPath) {
        coreGain = 2.55;
        ringGain = 1.95;
      } else if (isNeighbor) {
        coreGain = 1.85;
        ringGain = 1.3;
      } else if (isFiltered) {
        coreGain = 2.15;
        ringGain = 1.55;
      } else if (hasActiveRoute) {
        coreGain = 0.55;
        ringGain = 0.32;
      }

      node.coreMat.color.setHex(hex).multiplyScalar(coreGain);
      node.ringMat.color.setHex(hex).multiplyScalar(ringGain);
    });

    // Update SRC Diamond Reticle
    if (this.sourceIndex >= 0) {
      const srcNode = this.nodes[this.sourceIndex];
      this.sourceReticle.visible = true;
      this.sourceReticle.position.copy(srcNode.currentPos);
      this.sourceReticle.rotation.z = elapsed * 1.15;
      const pulseScale = 1.0 + Math.sin(elapsed * 5.0) * 0.08;
      this.sourceReticle.scale.set(pulseScale, pulseScale, 1);
      this.sourceMat.color
        .setHex(srcNode.isFault && isAlertState ? 0xffaa2b : 0x9efaff)
        .multiplyScalar(2.4);
    } else {
      this.sourceReticle.visible = false;
    }

    // Update DST Hexagonal Lock Reticle
    if (this.targetIndex >= 0) {
      const dstNode = this.nodes[this.targetIndex];
      this.targetReticle.visible = true;
      this.targetReticle.position.copy(dstNode.currentPos);
      this.targetReticle.rotation.z = -elapsed * 1.45;
      const pulseScale = 1.0 + Math.cos(elapsed * 5.5) * 0.09;
      this.targetReticle.scale.set(pulseScale, pulseScale, 1);
      this.targetMat.color
        .setHex(dstNode.isFault && isAlertState ? 0xffd27d : 0x38f2af)
        .multiplyScalar(2.85);
    } else {
      this.targetReticle.visible = false;
    }

    // Update Instanced 3D HDR Laser Conduits Along Traced Shortest Path
    const numHops = Math.max(0, this.pathNodes.length - 1);
    if (numHops > 0) {
      this.pathConduitMesh.count = numHops;
      const totalProg = this.traceProgress.value * numHops;

      for (let h = 0; h < numHops; h++) {
        const uNode = this.nodes[this.pathNodes[h]];
        const vNode = this.nodes[this.pathNodes[h + 1]];
        const hopProg = Math.max(0.001, Math.min(1.0, totalProg - h));

        this.tempSegDir.subVectors(vNode.currentPos, uNode.currentPos);
        const fullLen = this.tempSegDir.length();
        const activeLen = Math.max(0.001, fullLen * hopProg);

        if (fullLen > 0.0001) {
          this.tempSegDir.divideScalar(fullLen);
          this.tempQuat.setFromUnitVectors(this.tempUpVec, this.tempSegDir);
        } else {
          this.tempQuat.identity();
        }

        this.tempSegMid
          .copy(uNode.currentPos)
          .addScaledVector(this.tempSegDir, activeLen * 0.5);
        this.tempSegScale.set(1.0, activeLen, 1.0);
        this.tempMatrix.compose(this.tempSegMid, this.tempQuat, this.tempSegScale);
        this.pathConduitMesh.setMatrixAt(h, this.tempMatrix);
      }

      this.pathConduitMesh.instanceMatrix.needsUpdate = true;
      const waveGlow = 2.65 + Math.sin(elapsed * 6.5) * 0.45;
      this.conduitMaterial.color
        .setHex(isAlertState ? 0xffaa2b : 0x38f2af)
        .multiplyScalar(waveGlow);
    } else {
      this.pathConduitMesh.count = 0;
    }

    // Update 3D Edge Lines
    const posArr = this.edgeGeometry.attributes.position.array;
    const colArr = this.edgeGeometry.attributes.color.array;

    this.edges.forEach((edge, idx) => {
      const nodeA = this.nodes[edge.a];
      const nodeB = this.nodes[edge.b];

      const baseIdx = idx * 6;
      posArr[baseIdx] = nodeA.currentPos.x;
      posArr[baseIdx + 1] = nodeA.currentPos.y;
      posArr[baseIdx + 2] = nodeA.currentPos.z;
      posArr[baseIdx + 3] = nodeB.currentPos.x;
      posArr[baseIdx + 4] = nodeB.currentPos.y;
      posArr[baseIdx + 5] = nodeB.currentPos.z;

      if (this.edgePulseTimers[idx] > 0) {
        this.edgePulseTimers[idx] = Math.max(0, this.edgePulseTimers[idx] - delta * 1.8);
      }

      const isPathEdge = this.pathEdges.has(idx);
      const bothMatched = nodeA.matched && nodeB.matched;
      const oneMatched = nodeA.matched || nodeB.matched;
      const isIncident = activeInspectIdx === edge.a || activeInspectIdx === edge.b;
      const isFaultEdge = nodeA.isFault || nodeB.isFault;
      const useAmber =
        (isAlertState && isFaultEdge) ||
        (this.activeFilter === 'FAULT' && isFaultEdge);

      let lum = 0.28 + edge.weight * 0.36;
      if (isPathEdge) {
        lum = 2.55;
      } else if (!bothMatched) {
        lum = oneMatched ? 0.14 : 0.04;
      } else if (isIncident) {
        lum = 1.65;
      } else if (isFiltered) {
        lum = 1.15;
      } else if (hasActiveRoute) {
        lum = 0.12;
      }

      lum += this.edgePulseTimers[idx] * 1.75;

      const edgeHex = isPathEdge
        ? (useAmber ? 0xffd27d : 0x38f2af)
        : useAmber
          ? 0xffaa2b
          : 0x5ce1e6;

      this.tempColor.setHex(edgeHex).multiplyScalar(lum);
      colArr[baseIdx] = this.tempColor.r;
      colArr[baseIdx + 1] = this.tempColor.g;
      colArr[baseIdx + 2] = this.tempColor.b;
      colArr[baseIdx + 3] = this.tempColor.r;
      colArr[baseIdx + 4] = this.tempColor.g;
      colArr[baseIdx + 5] = this.tempColor.b;
    });

    this.edgeGeometry.attributes.position.needsUpdate = true;
    this.edgeGeometry.attributes.color.needsUpdate = true;

    // Update Animated HDR Signal Packets (synchronized SRC -> DST along traced route)
    const pktPos = this.packetGeometry.attributes.position.array;
    const pktCol = this.packetGeometry.attributes.color.array;
    const speedScalar =
      this.currentState === 'scanning' ? 1.55 : this.currentState === 'alert' ? 1.85 : 1.0;

    this.packets.forEach((pkt, i) => {
      const edge = this.edges[pkt.edgeIdx];
      const nodeA = this.nodes[edge.a];
      const nodeB = this.nodes[edge.b];

      const isPathEdge = this.pathEdges.has(pkt.edgeIdx);
      const flowSpeed = isPathEdge ? 1.65 : speedScalar;
      pkt.t = (pkt.t + delta * (0.28 + edge.weight * 0.34) * flowSpeed) % 1.0;

      const dir = isPathEdge ? (this.pathEdgeDirection.get(pkt.edgeIdx) || 1) : pkt.dir;
      const u = dir > 0 ? pkt.t : 1.0 - pkt.t;

      const pIdx = i * 3;
      pktPos[pIdx] = THREE.MathUtils.lerp(nodeA.currentPos.x, nodeB.currentPos.x, u);
      pktPos[pIdx + 1] = THREE.MathUtils.lerp(nodeA.currentPos.y, nodeB.currentPos.y, u);
      pktPos[pIdx + 2] = THREE.MathUtils.lerp(nodeA.currentPos.z, nodeB.currentPos.z, u);

      const bothMatched = nodeA.matched && nodeB.matched;
      const isIncident = activeInspectIdx === edge.a || activeInspectIdx === edge.b;
      const isFaultEdge = nodeA.isFault || nodeB.isFault;
      const useAmber =
        (isAlertState && isFaultEdge) ||
        (this.activeFilter === 'FAULT' && isFaultEdge);

      let pktGain = 1.75;
      if (isPathEdge) {
        pktGain = 3.25;
      } else if (!bothMatched) {
        pktGain = 0.0;
      } else if (isIncident) {
        pktGain = 2.6;
      } else if (hasActiveRoute) {
        pktGain = 0.35;
      }

      const pktHex = isPathEdge
        ? (useAmber ? 0xffd27d : 0x38f2af)
        : useAmber
          ? 0xffc25c
          : 0x9efaff;

      this.tempColor.setHex(pktHex).multiplyScalar(pktGain);

      pktCol[pIdx] = this.tempColor.r;
      pktCol[pIdx + 1] = this.tempColor.g;
      pktCol[pIdx + 2] = this.tempColor.b;
    });

    this.packetGeometry.attributes.position.needsUpdate = true;
    this.packetGeometry.attributes.color.needsUpdate = true;

    this.updateInspector(activeNode, width, height);
  }
}
