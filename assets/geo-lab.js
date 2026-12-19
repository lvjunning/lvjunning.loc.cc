/* Interactive AAG Topology Sandbox + Local STL/OBJ 3D Mesh Viewer */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const getLang = () => document.documentElement.dataset.lang || 'zh';

  // --- Tool tab switching (?tool=aag | ?tool=viewer) ---
  const tabBtns = $$('[data-lab-tool]');
  const panes = $$('[data-lab-pane]');
  let viewerInitialized = false;

  function switchTool(tool, pushUrl = true) {
    const target = tool === 'viewer' ? 'viewer' : 'aag';
    tabBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.labTool === target)));
    panes.forEach(p => { p.hidden = p.dataset.labPane !== target; });
    if (pushUrl && location.protocol !== 'file:') {
      const u = new URL(location.href);
      u.searchParams.set('tool', target);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }
    if (target === 'viewer') {
      initViewer();
      window.dispatchEvent(new Event('resize'));
    }
  }

  tabBtns.forEach(b => { b.onclick = () => switchTool(b.dataset.labTool); });

  // =========================================================================
  // PART 1: AAG Topological Adjacency & Conflict Resolution Sandbox
  // =========================================================================
  const FACES = {
    F1: { id: 'F1', nx: '#218', type: 'PLANE', group: ['F1'], edges: ['e12'], feature: 'END_FACE' },
    F2: { id: 'F2', nx: '#224', type: 'CYLINDER', group: ['F2', 'F3'], edges: ['e23'], feature: 'OD_STEP' },
    F3: { id: 'F3', nx: '#226', type: 'PLANE', group: ['F2', 'F3'], edges: ['e23', 'e34'], feature: 'OD_STEP' },
    F4: { id: 'F4', nx: '#230', type: 'PLANE', group: ['F4', 'F5', 'F6'], edges: ['e45'], feature: 'OD_GROOVE' },
    F5: { id: 'F5', nx: '#231', type: 'CYLINDER', group: ['F4', 'F5', 'F6'], edges: ['e45', 'e56'], feature: 'OD_GROOVE' },
    F6: { id: 'F6', nx: '#232', type: 'PLANE', group: ['F4', 'F5', 'F6'], edges: ['e56'], feature: 'OD_GROOVE' }
  };

  const COPY = {
    zh: {
      END_FACE: {
        topo: 'F1 (#218) 垂直于回转轴线，与外圆 F2 以凸边 (+1) 相接，无凹入约束，识别为【左基准端面】。',
        single: '单面模式：检测到平面 F1 (#218)，未结合轴向邻接边，仅标记为普通平面（无法区分端面/台阶壁/槽壁）。',
        chipsOk: ['特征：左端面 END_FACE', '凸边邻接：e(F1,F2)=+1', '无候选冲突'],
        chipsSingle: ['单面歧义：PLANE', '未启用凹凸边判定']
      },
      OD_STEP: {
        topo: 'F2 (#224) 与 F3 (#226) 通过单条凹边 e(F2,F3)=-1 相连，右侧转为凸边进入后续轮廓，缺少第二道回升槽壁，判定为【外圆台阶】而非环槽。',
        single: '单面模式：F2 为圆柱面、F3 为平面。由于未读取凹凸邻接图，无法确认二者组成台阶还是独立外圆。',
        conflict: '【严格共享面互斥触发警告】台阶右边界与环槽左槽壁 F4 (#230) 共享顶部转折边，过强互斥规则会误抑制相邻台阶候选！请开启“分级包含与高重叠裁决”。',
        chipsOk: ['特征：外圆台阶 OD_STEP', '凹边×1 + 凸边×1', '分级冲突裁决：通过'],
        chipsWarn: ['候选冲突：与 F4 转折共享边界', '建议启用分级冲突裁决'],
        chipsSingle: ['单面歧义：CYLINDER / PLANE', '缺少邻接闭环']
      },
      OD_GROOVE: {
        topo: '核心案例：槽底 F5 (#231, 宽 32 mm) 两侧同时存在凹边 e(F4,F5)=-1 与 e(F5,F6)=-1。尽管左槽壁 F4 (23 mm) 与右槽壁 F6 (12.47 mm) 高度不对称，AAG 子图匹配仍唯一锁定【外环槽 OD_GROOVE】。',
        single: '【单面识别失败反例】关闭 AAG 拓扑邻接后，槽底 F5 (#231) 仅表现为一段普通圆柱面，几何上无法与外圆面 F2 区分，极易漏识别为普通外圆车削！',
        conflict: '【严格共享面互斥触发警告】外环槽左壁 F4 (#230) 与上游过渡轮廓共享凸边顶点，一刀切互斥规则会导致相邻特征丢失；启用“分级包含与高重叠裁决”即可保留完整特征树。',
        chipsOk: ['特征：外环槽 OD_GROOVE (#230-#232)', '双凹边闭合：e45=-1, e56=-1', '对应工序：GROOVE_OD_231'],
        chipsWarn: ['共享边界告警：e(F3,F4)', '需分级裁决保留双特征'],
        chipsSingle: ['单面歧义：#231 误判为普通外圆!', '请开启 AAG 凹凸邻接校核']
      }
    },
    en: {
      END_FACE: {
        topo: 'F1 (#218) is normal to the turning axis and meets outer cylinder F2 via a convex edge (+1) with no concave wall—classified as [Datum End Face].',
        single: 'Single-face mode: F1 (#218) is only seen as a generic plane; without edge convexity it cannot be distinguished from a step wall or groove wall.',
        chipsOk: ['Feature: END_FACE', 'Convex Edge: e(F1,F2)=+1', 'No Conflict'],
        chipsSingle: ['Ambiguous: PLANE', 'AAG Adjacency Disabled']
      },
      OD_STEP: {
        topo: 'F2 (#224) and F3 (#226) share one concave edge e(F2,F3)=-1 followed by a convex transition. Lacking an opposite rising wall, it resolves cleanly as [Outer Step] rather than a groove.',
        single: 'Single-face mode: F2 (cylinder) and F3 (plane) are isolated; without AAG edges, step grouping cannot be verified.',
        conflict: '[Strict Shared-Boundary Warning] The transition into F4 (#230) triggers naive exclusion and suppresses the adjacent step! Enable Graded Containment Arbitration.',
        chipsOk: ['Feature: OD_STEP', '1 Concave + 1 Convex Edge', 'Graded Arbitration: PASS'],
        chipsWarn: ['Boundary Conflict near F4', 'Enable Graded Arbitration'],
        chipsSingle: ['Ambiguous: CYLINDER / PLANE', 'No Topological Context']
      },
      OD_GROOVE: {
        topo: 'Key Case: Groove bottom F5 (#231, 32 mm wide) is bounded by TWO concave edges e(F4,F5)=-1 and e(F5,F6)=-1. Even with asymmetric wall heights (23 mm vs 12.47 mm), AAG subgraph matching uniquely locks [OD Annular Groove].',
        single: '[Single-Face Counterexample] With AAG disabled, bottom F5 (#231) looks identical to a plain outer cylinder like F2—causing severe misrecognition!',
        conflict: '[Strict Shared-Boundary Warning] Naive shared-boundary rejection clashes at the F3/F4 shoulder; Graded Containment Arbitration preserves both the upstream profile and GROOVE_OD_231.',
        chipsOk: ['Feature: OD_GROOVE (#230-#232)', 'Dual Concave Subgraph: -1 / -1', 'CAM Node: GROOVE_OD_231'],
        chipsWarn: ['Shared Shoulder Alert: e(F3,F4)', 'Graded Arbitration Needed'],
        chipsSingle: ['Misclassified as Plain Cylinder!', 'Turn ON AAG Topology Check']
      }
    },
    ja: {
      END_FACE: {
        topo: 'F1 (#218) は回転軸に垂直で、外周円筒 F2 と凸エッジ (+1) で接続。凹拘束がないため【基準端面】と判定されます。',
        single: '単一面モード：F1 (#218) は単なる平面として検出され、端面・段差壁・溝壁を区別できません。',
        chipsOk: ['特徴：端面 END_FACE', '凸エッジ：e(F1,F2)=+1', '競合なし'],
        chipsSingle: ['単一面曖昧：PLANE', 'AAG トポロジー無効']
      },
      OD_STEP: {
        topo: 'F2 (#224) と F3 (#226) は単一の凹エッジ e(F2,F3)=-1 で接続し、右側は凸遷移となります。対向する立ち上がり壁がないため、溝ではなく【外径段差（ステップ）】と判定されます。',
        single: '単一面モード：凹凸隣接グラフが無効なため、F2 と F3 が段差を構成するか判定できません。',
        conflict: '【厳格共有面排他の警告】隣接する溝壁 F4 (#230) との境界共有により段差候補が誤削除されます！「段階的包含・高重複裁定」を有効にしてください。',
        chipsOk: ['特徴：外径段差 OD_STEP', '凹エッジ×1 + 凸エッジ×1', '段階的競合裁定：合格'],
        chipsWarn: ['境界競合：F4 肩部', '段階的裁定を推奨'],
        chipsSingle: ['単一面曖昧：CYLINDER / PLANE', '隣接情報なし']
      },
      OD_GROOVE: {
        topo: '重要事例：溝底 F5 (#231、幅 32 mm) は両側を凹エッジ e(F4,F5)=-1 と e(F5,F6)=-1 に挟まれています。左右の溝壁高さが非対称（23 mm と 12.47 mm）でも、AAG 部分グラフ照合により【外周環状溝 OD_GROOVE】として一意に確定します。',
        single: '【単一面認識の失敗例】AAG 隣接検証を切ると、溝底 F5 (#231) は単なる円筒面となり、通常の外周面 F2 と区別できず誤認識されます！',
        conflict: '【厳格共有面排他の警告】上流肩部との凸境界共有を一律排他すると隣接特徴が消失します。「段階的包含・高重複裁定」により両特徴を正しく保持できます。',
        chipsOk: ['特徴：外周溝 OD_GROOVE (#230-#232)', '双方向凹エッジ閉包：-1 / -1', 'CAM 工程：GROOVE_OD_231'],
        chipsWarn: ['共有肩部警告：e(F3,F4)', '段階的裁定が必要'],
        chipsSingle: ['誤判定リスク：通常外周円筒!', 'AAG 隣接検証を有効化してください']
      }
    }
  };

  let currentFace = 'F5';
  const topoToggle = $('#toggleTopology');
  const arbToggle = $('#toggleArbitration');

  function renderAAG() {
    const info = FACES[currentFace] || FACES.F5;
    const useTopo = topoToggle ? topoToggle.checked : true;
    const useArb = arbToggle ? arbToggle.checked : true;
    const activeSet = new Set(useTopo ? info.group : [info.id]);

    $$('[data-face-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.faceBtn === currentFace)));
    $$('.aag-seg').forEach(g => g.setAttribute('data-active', String(activeSet.has(g.dataset.seg))));
    $$('.aag-node').forEach(n => n.setAttribute('data-active', String(activeSet.has(n.dataset.node))));
    $$('.aag-edge').forEach(e => {
      const hit = useTopo && info.edges.includes(e.dataset.edge);
      e.setAttribute('data-highlight', String(hit));
      e.setAttribute('data-dim', String(!useTopo));
    });

    const lang = COPY[getLang()] ? getLang() : 'zh';
    const dict = COPY[lang][info.feature];
    const verdictText = $('#aagVerdictText');
    const chipsBox = $('#aagChips');
    const jsonPre = $('#aagJsonOut');

    let text = dict.topo;
    let chips = dict.chipsOk;
    let status = 'RECOGNIZED';
    if (!useTopo) {
      text = dict.single;
      chips = dict.chipsSingle;
      status = 'AMBIGUOUS_SINGLE_FACE';
    } else if (!useArb && info.feature !== 'END_FACE') {
      text = dict.conflict;
      chips = dict.chipsWarn;
      status = 'CONFLICT_SUPPRESSED';
    }

    if (verdictText) verdictText.textContent = text;
    if (chipsBox) {
      chipsBox.innerHTML = chips
        .map(c => `<span class="v-chip${status !== 'RECOGNIZED' ? ' warn' : ''}">${c}</span>`)
        .join('');
    }
    if (jsonPre) {
      const payload = {
        selected_face: `${info.id} (${info.nx})`,
        surface_type: info.type,
        aag_topology_enabled: useTopo,
        conflict_policy: useArb ? 'CONTAINMENT_AND_HIGH_OVERLAP' : 'STRICT_ANY_SHARED_BOUNDARY',
        recognized_feature: useTopo ? info.feature : 'UNRESOLVED_PRIMITIVE',
        grouped_faces: [...activeSet].map(k => `${k}:${FACES[k].nx}`),
        status
      };
      jsonPre.textContent = JSON.stringify(payload, null, 2);
    }
  }

  $$('[data-face-btn]').forEach(b => {
    b.onclick = () => { currentFace = b.dataset.faceBtn; renderAAG(); };
  });
  $$('.aag-seg').forEach(g => {
    g.onclick = () => { currentFace = g.dataset.seg; renderAAG(); };
  });
  $$('.aag-node').forEach(n => {
    n.onclick = () => { currentFace = n.dataset.node; renderAAG(); };
  });
  if (topoToggle) topoToggle.onchange = renderAAG;
  if (arbToggle) arbToggle.onchange = renderAAG;
  window.addEventListener('lv-lang-change', renderAAG);
  renderAAG();

  // =========================================================================
  // PART 2: Pure Browser Local STL / OBJ 3D Viewer (with Clipping & Samples)
  // =========================================================================
  function parseSTL(buffer) {
    const view = new DataView(buffer);
    if (buffer.byteLength > 84) {
      const triCount = view.getUint32(80, true);
      if (84 + triCount * 50 === buffer.byteLength && triCount > 0 && triCount < 5_000_000) {
        const pos = new Float32Array(triCount * 9);
        let off = 84;
        for (let i = 0; i < triCount; i++) {
          off += 12; // skip normal
          for (let k = 0; k < 9; k++) {
            pos[i * 9 + k] = view.getFloat32(off, true);
            off += 4;
          }
          off += 2; // attribute byte count
        }
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geom.computeVertexNormals();
        return geom;
      }
    }
    const text = new TextDecoder('utf-8').decode(buffer);
    const verts = [];
    const re = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      verts.push(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]));
    }
    if (verts.length < 9) throw new Error('Invalid or empty STL mesh.');
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geom.computeVertexNormals();
    return geom;
  }

  function parseOBJ(text) {
    const rawV = [];
    const out = [];
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
      const s = line.trim();
      if (s.startsWith('v ')) {
        const p = s.split(/\s+/);
        if (p.length >= 4) rawV.push([parseFloat(p[1]), parseFloat(p[2]), parseFloat(p[3])]);
      } else if (s.startsWith('f ')) {
        const parts = s.split(/\s+/).slice(1);
        const idx = parts.map(tok => {
          const n = parseInt(tok.split('/')[0], 10);
          return n < 0 ? rawV.length + n : n - 1;
        }).filter(i => i >= 0 && i < rawV.length);
        for (let i = 1; i + 1 < idx.length; i++) {
          const a = rawV[idx[0]], b = rawV[idx[i]], c = rawV[idx[i + 1]];
          out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        }
      }
    }
    if (out.length < 9) throw new Error('No valid triangles found in OBJ file.');
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    geom.computeVertexNormals();
    return geom;
  }

  function buildSampleCasing() {
    // Revolved aero-casing cross-section featuring asymmetric groove #230-#232 + step + bore
    const pts = [
      [34, -46], [56, -46], [56, -24], [64, -24], [64, -10],
      [41, -10], [41, 22], [53.5, 22], [53.5, 46], [34, 46], [34, -46]
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const geom = new THREE.LatheGeometry(pts, 72);
    geom.rotateZ(Math.PI / 2);
    geom.computeVertexNormals();
    return geom;
  }

  function buildSampleNozzle() {
    // Compound turning body with 4 milled 90-degree flats (#131/#150/#135/#133)
    const radial = 48, rings = 36;
    const verts = [];
    function ringPoint(t, ang) {
      const x = (t - 0.5) * 86;
      let r = 34;
      if (t < 0.22) r = 24 + t * 20;
      else if (t > 0.78) r = 28;
      // Carve 4 planar milled flats at 0, 90, 180, 270 deg in middle band
      if (t >= 0.28 && t <= 0.72) {
        const c = Math.max(Math.abs(Math.cos(ang)), Math.abs(Math.sin(ang)));
        const flatR = 25.5 / Math.max(c, 0.7071);
        r = Math.min(r, flatR);
      }
      return [x, r * Math.cos(ang), r * Math.sin(ang)];
    }
    for (let i = 0; i < rings; i++) {
      const t0 = i / rings, t1 = (i + 1) / rings;
      for (let j = 0; j < radial; j++) {
        const a0 = (j / radial) * Math.PI * 2;
        const a1 = ((j + 1) / radial) * Math.PI * 2;
        const p00 = ringPoint(t0, a0), p10 = ringPoint(t1, a0);
        const p11 = ringPoint(t1, a1), p01 = ringPoint(t0, a1);
        verts.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geom.computeVertexNormals();
    return geom;
  }

  function initViewer() {
    if (viewerInitialized) return;
    viewerInitialized = true;
    const canvas = $('#meshCanvas');
    const stage = $('#viewerStage');
    const errBox = $('#viewerError');
    if (!canvas || typeof THREE === 'undefined') return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      if (errBox) {
        errBox.hidden = false;
        errBox.textContent = '当前浏览器环境未启用 WebGL，无法启动三维网格渲染。';
      }
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 5000);
    scene.add(new THREE.AmbientLight(0xdbe7ff, 0.85));
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.05);
    dir1.position.set(120, 160, 140);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x8aa8ff, 0.45);
    dir2.position.set(-130, -90, -100);
    scene.add(dir2);

    const grid = new THREE.GridHelper(220, 16, 0x4f659c, 0x243456);
    grid.position.y = -68;
    scene.add(grid);

    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
    let clipEnabled = false;
    let renderMode = 'shaded';
    let rootGroup = new THREE.Group();
    scene.add(rootGroup);
    let solidMat, wireMat, currentRadius = 80;

    let yaw = 0.62, pitch = 0.36, distance = 210;

    function updateCamera() {
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      camera.position.set(distance * cp * Math.sin(yaw), distance * sp, distance * cp * Math.cos(yaw));
      camera.lookAt(0, 0, 0);
      render();
    }

    function resize() {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      render();
    }

    function render() {
      renderer.render(scene, camera);
    }

    function mountGeometry(geom, label) {
      if (errBox) errBox.hidden = true;
      while (rootGroup.children.length) {
        const c = rootGroup.children.pop();
        c.geometry?.dispose();
        c.material?.dispose?.();
      }
      geom.computeBoundingBox();
      const box = geom.boundingBox;
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      geom.translate(-center.x, -center.y, -center.z);

      const maxDim = Math.max(size.x, size.y, size.z, 1e-3);
      const scale = 110 / maxDim;
      currentRadius = 65;

      const planes = clipEnabled ? [clipPlane] : [];
      solidMat = new THREE.MeshStandardMaterial({
        color: 0x8ea6eb,
        metalness: 0.28,
        roughness: 0.36,
        side: THREE.DoubleSide,
        clippingPlanes: planes
      });
      wireMat = new THREE.MeshBasicMaterial({
        color: 0xffc17e,
        wireframe: true,
        transparent: true,
        opacity: renderMode === 'wire' ? 0.92 : 0.26,
        clippingPlanes: planes
      });

      const solidMesh = new THREE.Mesh(geom, solidMat);
      solidMesh.scale.setScalar(scale);
      solidMesh.visible = renderMode !== 'wire';

      const wireMesh = new THREE.Mesh(geom, wireMat);
      wireMesh.scale.setScalar(scale);
      wireMesh.visible = renderMode !== 'solid';

      rootGroup.add(solidMesh, wireMesh);
      grid.position.y = -(size.y * scale) * 0.58 - 8;

      const posAttr = geom.getAttribute('position');
      const triCount = geom.index ? geom.index.count / 3 : posAttr.count / 3;
      $('#statName').textContent = label;
      $('#statTris').textContent = `${Math.round(triCount).toLocaleString()} tris`;
      $('#statBox').textContent = `${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} mm`;

      yaw = 0.62; pitch = 0.36; distance = 215;
      updateCamera();
    }

    function applyModeAndClip() {
      const planes = clipEnabled ? [clipPlane] : [];
      if (solidMat && wireMat && rootGroup.children.length === 2) {
        solidMat.clippingPlanes = planes;
        wireMat.clippingPlanes = planes;
        solidMat.needsUpdate = true;
        wireMat.needsUpdate = true;
        rootGroup.children[0].visible = renderMode !== 'wire';
        rootGroup.children[1].visible = renderMode !== 'solid';
        wireMat.opacity = renderMode === 'wire' ? 0.92 : 0.26;
      }
      render();
    }

    // Orbit pointer controls
    let dragging = false, lx = 0, ly = 0;
    canvas.addEventListener('pointerdown', e => {
      dragging = true; lx = e.clientX; ly = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      yaw -= (e.clientX - lx) * 0.009;
      pitch = Math.max(-1.42, Math.min(1.42, pitch + (e.clientY - ly) * 0.009));
      lx = e.clientX; ly = e.clientY;
      updateCamera();
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      distance = Math.max(85, Math.min(460, distance * (e.deltaY > 0 ? 1.09 : 0.92)));
      updateCamera();
    }, { passive: false });

    // Toolbar bindings
    $$('[data-sample]').forEach(btn => {
      btn.onclick = () => {
        $$('[data-sample]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        if (btn.dataset.sample === 'casing') mountGeometry(buildSampleCasing(), 'sample-casing-231.stl');
        else mountGeometry(buildSampleNozzle(), 'sample-nozzle-4flats.stl');
      };
    });

    $$('[data-render-mode]').forEach(btn => {
      btn.onclick = () => {
        renderMode = btn.dataset.renderMode;
        $$('[data-render-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        applyModeAndClip();
      };
    });

    const clipCheck = $('#clipToggle');
    const clipRange = $('#clipSlider');
    if (clipCheck) {
      clipCheck.onchange = () => {
        clipEnabled = clipCheck.checked;
        applyModeAndClip();
      };
    }
    if (clipRange) {
      clipRange.oninput = () => {
        clipPlane.constant = (parseFloat(clipRange.value) / 100) * currentRadius;
        if (!clipEnabled && clipCheck) {
          clipCheck.checked = true;
          clipEnabled = true;
        }
        applyModeAndClip();
      };
    }
    const resetBtn = $('#resetViewer');
    if (resetBtn) {
      resetBtn.onclick = () => {
        yaw = 0.62; pitch = 0.36; distance = 215;
        if (clipCheck) clipCheck.checked = false;
        if (clipRange) clipRange.value = '0';
        clipEnabled = false;
        clipPlane.constant = 0;
        applyModeAndClip();
        updateCamera();
      };
    }

    async function handleFile(file) {
      if (!file) return;
      if (file.size > 65 * 1024 * 1024) {
        if (errBox) { errBox.hidden = false; errBox.textContent = '文件超过 65 MB，建议先在 CAD 软件中导出中等弦高精度的 STL/OBJ。'; }
        return;
      }
      const ext = file.name.split('.').pop().toLowerCase();
      try {
        $$('[data-sample]').forEach(b => b.setAttribute('aria-pressed', 'false'));
        if (ext === 'stl') {
          const buf = await file.arrayBuffer();
          mountGeometry(parseSTL(buf), file.name);
        } else if (ext === 'obj') {
          const txt = await file.text();
          mountGeometry(parseOBJ(txt), file.name);
        } else {
          throw new Error('仅支持 .stl（二进制/ASCII）与 .obj 三维网格格式。');
        }
      } catch (err) {
        if (errBox) { errBox.hidden = false; errBox.textContent = err.message || '模型解析失败，请检查文件格式。'; }
      }
    }

    const fileInput = $('#meshFileInput');
    if (fileInput) fileInput.onchange = e => handleFile(e.target.files?.[0]);
    stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('dragover'); });
    stage.addEventListener('dragleave', () => stage.classList.remove('dragover'));
    stage.addEventListener('drop', e => {
      e.preventDefault();
      stage.classList.remove('dragover');
      handleFile(e.dataTransfer?.files?.[0]);
    });

    window.addEventListener('resize', resize);
    resize();
    mountGeometry(buildSampleCasing(), 'sample-casing-231.stl');
  }

  // Initial URL param check
  const initTool = new URLSearchParams(location.search).get('tool');
  if (initTool === 'viewer') switchTool('viewer', false);
})();
