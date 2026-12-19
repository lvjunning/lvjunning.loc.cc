/* Interactive AAG Topology Sandbox (Turning + Compound Milling) & Local STL/OBJ/STEP 3D Mesh Viewer */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const getLang = () => document.documentElement.dataset.lang || 'zh';

  // --- Tool tab switching (?tool=aag | ?tool=viewer) ---
  const tabBtns = $$('[data-lab-tool]');
  const panes = $$('[data-lab-pane]');
  let viewerInitialized = false;

  const assetsRoot = new URL('.',document.currentScript.src);
  let loading;
  function loadScript(name) {
    return new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = new URL(name,assetsRoot);
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }
  function switchTool(tool, pushUrl = true) {
    const target = tabBtns.some(b => b.dataset.labTool === tool) ? tool : 'aag';
    tabBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.labTool === target)));
    panes.forEach(p => { p.hidden = p.dataset.labPane !== target; });
    if (pushUrl && location.protocol !== 'file:') {
      const u = new URL(location.href);
      u.searchParams.set('tool', target);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }
    if (target === 'viewer') {
      const error = $('#viewerError');
      error.hidden = true;
      loading ??= Promise.all(['three.min.js','casing-step.js'].map(loadScript));
      loading.then(() => {
        if ($('[data-lab-pane="viewer"]').hidden) return;
        initViewer();
        window.dispatchEvent(new Event('resize'));
      }).catch(() => {
        loading = null;
        error.hidden = false;
        error.textContent = {zh:'加载失败，请重新选择查看器重试。',en:'Load failed. Select viewer to retry.',ja:'再度ビューアを選択してください。'}[getLang()];
      });
    }
  }
  tabBtns.forEach(b => { b.onclick = () => switchTool(b.dataset.labTool); });

  // =========================================================================
  // PART 1: Dual-Case AAG Topological Adjacency & Conflict Arbitration Sandbox
  // =========================================================================
  const CASES = {
    turning: {
      defaultFace: 'F5',
      faces: {
        F1: { id: 'F1', nx: '#211', type: 'PLANE', group: ['F1'], edges: ['e12'], feature: 'END_FACE', btns: { zh: 'F1 左端面', en: 'F1 End Face', ja: 'F1 左端面' } },
        F2: { id: 'F2', nx: '#212', type: 'CYLINDER', group: ['F2', 'F3'], edges: ['e23'], feature: 'OD_STEP', btns: { zh: 'F2 台阶外圆', en: 'F2 Step Cyl.', ja: 'F2 段差外周' } },
        F3: { id: 'F3', nx: '#213', type: 'PLANE', group: ['F2', 'F3'], edges: ['e23', 'e34'], feature: 'OD_STEP', btns: { zh: 'F3 台阶端面', en: 'F3 Step Wall', ja: 'F3 段差端面' } },
        F4: { id: 'F4', nx: '#230', type: 'PLANE', group: ['F4', 'F5', 'F6'], edges: ['e45'], feature: 'OD_GROOVE', btns: { zh: 'F4 左槽壁 #230', en: 'F4 Left Wall #230', ja: 'F4 左溝壁 #230' } },
        F5: { id: 'F5', nx: '#231', type: 'CYLINDER', group: ['F4', 'F5', 'F6'], edges: ['e45', 'e56'], feature: 'OD_GROOVE', btns: { zh: 'F5 槽底 #231', en: 'F5 Groove Floor #231', ja: 'F5 溝底 #231' } },
        F6: { id: 'F6', nx: '#232', type: 'PLANE', group: ['F4', 'F5', 'F6'], edges: ['e56'], feature: 'OD_GROOVE', btns: { zh: 'F6 右槽壁 #232', en: 'F6 Right Wall #232', ja: 'F6 右溝壁 #232' } }
      }
    },
    milling: {
      defaultFace: 'M1',
      faces: {
        M1: { id: 'M1', nx: '#131', type: 'PLANE (0°)', group: ['M1', 'M2', 'M3', 'M4', 'M5'], edges: ['m12', 'm16', 'm36', 'm46', 'm56'], feature: 'PLANAR_MILL_4X', btns: { zh: 'M1 0°铣平面 #131', en: 'M1 0° Flat #131', ja: 'M1 0°平面 #131' } },
        M2: { id: 'M2', nx: '#130', type: 'FILLET_CYL (R1)', group: ['M1', 'M2'], edges: ['m12', 'm26'], feature: 'FILLET_ROOT', btns: { zh: 'M2 R1根部圆弧 #130', en: 'M2 R1 Root Arc #130', ja: 'M2 R1根元円弧 #130' } },
        M3: { id: 'M3', nx: '#150', type: 'PLANE (90°)', group: ['M1', 'M2', 'M3', 'M4', 'M5'], edges: ['m36', 'm16', 'm46', 'm56'], feature: 'PLANAR_MILL_4X', btns: { zh: 'M3 90°铣平面 #150', en: 'M3 90° Flat #150', ja: 'M3 90°平面 #150' } },
        M4: { id: 'M4', nx: '#135', type: 'PLANE (180°)', group: ['M1', 'M2', 'M3', 'M4', 'M5'], edges: ['m46', 'm16', 'm36', 'm56'], feature: 'PLANAR_MILL_4X', btns: { zh: 'M4 180°铣平面 #135', en: 'M4 180° Flat #135', ja: 'M4 180°平面 #135' } },
        M5: { id: 'M5', nx: '#133', type: 'PLANE (270°)', group: ['M1', 'M2', 'M3', 'M4', 'M5'], edges: ['m56', 'm16', 'm36', 'm46'], feature: 'PLANAR_MILL_4X', btns: { zh: 'M5 270°铣平面 #133', en: 'M5 270° Flat #133', ja: 'M5 270°平面 #133' } },
        M6: { id: 'M6', nx: '#136', type: 'OD_CYLINDER (Ø15)', group: ['M6'], edges: ['m16', 'm26', 'm36', 'm46', 'm56'], feature: 'TURN_BASE_OD', btns: { zh: 'M6 Ø15外圆基体 #136', en: 'M6 Ø15 Base OD #136', ja: 'M6 Ø15外周基体 #136' } }
      }
    }
  };

  const COPY = {
    zh: {
      END_FACE: {
        topo: 'F1 (#211) 垂直于回转轴线，与外圆 F2 以凸边 (+1) 相接，无凹入约束，识别为【左基准端面】。',
        single: '单面模式：检测到平面 F1 (#211)，未结合轴向邻接边，仅标记为普通平面（无法区分端面/台阶壁/槽壁）。',
        chipsOk: ['特征：左端面 END_FACE', '凸边邻接：e(F1,F2)=+1', '无候选冲突'],
        chipsSingle: ['单面歧义：PLANE', '未启用凹凸边判定']
      },
      OD_STEP: {
        topo: 'F2 (#212) 与 F3 (#213) 通过单条凹边 e(F2,F3)=-1 相连，右侧转为凸边进入后续轮廓，缺少第二道回升槽壁，判定为【外圆台阶】而非环槽。',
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
      },
      PLANAR_MILL_4X: {
        topo: '导喷 VF2-H 识别案例：四处平面 (#131/#150/#135/#133) 均截断 Ø15 外圆基体 M6 (#136) 并带 R1 根部相切/凹过渡圆弧 (#130)。VF2-H 子图同构将四面归为同一【周向四铣平面组】，再按外法向 0°/90°/180°/270° 拆为 4 道分度铣工序。',
        single: '单面模式：仅识别出孤立平面，丢失了与外圆基体 #136 及 R1 过渡圆弧的截断关系，无法判断装夹分度角与走刀退刀边界。',
        conflict: '【严格共享面互斥触发警告】四处铣平面与旋流槽/外圆车削共同邻接基体圆柱面 #136 及过渡弧 #130！若开启“任意共享面互斥”，铣平面候选会被车削基体或相邻槽直接压制误删（这正是我们在 MillingRecognitionFlow 中改用分级包含/高重叠裁决的原因）。',
        chipsOk: ['VF2-H 归组：PLANAR_MILL_4X', '法向分度：0°/90°/180°/270°', '输出：MILL_FLAT_01..04'],
        chipsWarn: ['共享基体 #136 冲突告警!', '需分级裁决避免误杀铣平面'],
        chipsSingle: ['孤立平面：缺失 C 轴分度关系', '请开启 AAG 凹凸邻接校核']
      },
      FILLET_ROOT: {
        topo: 'M2 (#130) 是连接铣平面 #131 与外圆侧壁的 R1 根部过渡圆弧面（面积 8.095 mm²），与 #131 以相切凹过渡边相连，在特征识别中自动并入铣平面走刀边界。',
        single: '单面模式：R1 小圆柱面如果脱离邻接上下文，极易被孔规则误判为残缺侧向圆孔壁（需结合 HoleCylinderVoidSide 空腔探测排除）。',
        conflict: '【严格共享面互斥触发警告】过渡弧 #130 同时接触铣平面 #131 与外圆基体 #136，一刀切互斥会导致过渡面归属悬空；分级包含裁决将其稳定归入铣削子图。',
        chipsOk: ['从属面：R1 铣削根部过渡弧', '相切凹过渡：e(M1,M2)', '已排除伪圆孔误判'],
        chipsWarn: ['共享过渡面冲突：#130', '启用分级包含裁决可消解'],
        chipsSingle: ['单面风险：易误判为侧向小孔!', '需 AAG 邻接 + 空腔侧校验']
      },
      TURN_BASE_OD: {
        topo: 'M6 (#136) 为导喷 Ø15 mm 车削外圆基体，在周向与四处铣平面形成 4 组凸截断边 (+1)。车铣复合规划按“先车外圆基体 SETUP_01 → 后四轴分度铣平面 SETUP_02”自动排序。',
        single: '单面模式：仅见残缺圆柱面片段，无法感知其被四处平面正交截断的车铣复合拓扑关系。',
        chipsOk: ['车削基体：TURN_OD_BASE (#136)', '车铣先后约束：SETUP_01 → 02', '无冲突'],
        chipsSingle: ['单面歧义：被截断圆柱面', '缺失车铣复合关联']
      }
    },
    en: {
      END_FACE: {
        topo: 'F1 (#211) is normal to the turning axis and meets outer cylinder F2 via a convex edge (+1) with no concave wall—classified as [Datum End Face].',
        single: 'Single-face mode: F1 (#211) is only seen as a generic plane; without edge convexity it cannot be distinguished from a step wall or groove wall.',
        chipsOk: ['Feature: END_FACE', 'Convex Edge: e(F1,F2)=+1', 'No Conflict'],
        chipsSingle: ['Ambiguous: PLANE', 'AAG Adjacency Disabled']
      },
      OD_STEP: {
        topo: 'F2 (#212) and F3 (#213) share one concave edge e(F2,F3)=-1 followed by a convex transition. Lacking an opposite rising wall, it resolves cleanly as [Outer Step] rather than a groove.',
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
      },
      PLANAR_MILL_4X: {
        topo: 'Nozzle VF2-H Case: Four flats (#131/#150/#135/#133) truncate Ø15 base cylinder M6 (#136) with R1 root fillets (#130). VF2-H subgraph isomorphism groups all 4 flats into one [Circumferential Planar-Mill Family], then splits them by 0°/90°/180°/270° normals into 4 indexed passes.',
        single: 'Single-face mode: Sees an isolated planar patch without its truncation relation to base cylinder #136 or R1 fillet—losing C-axis indexing & retract bounds.',
        conflict: '[Strict Shared-Face Warning] All 4 milled flats share base cylinder #136 and transition arcs (#130) with turning/swirl features! Hard shared-face exclusion falsely deletes valid milled flats—why our production kernel uses Graded Containment Arbitration.',
        chipsOk: ['VF2-H Family: PLANAR_MILL_4X', 'Normals: 0°/90°/180°/270°', 'CAM: MILL_FLAT_01..04'],
        chipsWarn: ['Shared Base #136 Conflict!', 'Use Graded Arbitration'],
        chipsSingle: ['Isolated Plane: Lost C-Axis Index', 'Turn ON AAG Topology Check']
      },
      FILLET_ROOT: {
        topo: 'M2 (#130) is the R1 root transition arc (8.095 mm²) joining flat #131 to the side wall via a concave-tangent edge—automatically absorbed into the planar mill drive boundary.',
        single: 'Single-face mode: Isolated small-radius cylinders risk false-positive hole detection without AAG context and HoleCylinderVoidSide probing.',
        conflict: '[Strict Shared-Face Warning] Transition arc #130 touches both flat #131 and base OD #136; graded containment cleanly binds it to the milling subgraph.',
        chipsOk: ['Sub-face: R1 Root Fillet', 'Concave-Tangent: e(M1,M2)', 'False-Hole Filtered'],
        chipsWarn: ['Shared Fillet Conflict: #130', 'Graded Arbitration Resolves'],
        chipsSingle: ['Risk: False Lateral Hole!', 'Requires AAG + Void Probing']
      },
      TURN_BASE_OD: {
        topo: 'M6 (#136) is the Ø15 mm turned base cylinder truncated by 4 convex boundaries (+1) against the milled flats—sequencing SETUP_01 OD turning before SETUP_02 4-axis milling.',
        single: 'Single-face mode: Sees a partial cylindrical surface without recognizing the compound turn-mill truncation.',
        chipsOk: ['Turn Base: TURN_OD_BASE (#136)', 'Sequence: SETUP_01 → 02', 'No Conflict'],
        chipsSingle: ['Ambiguous Partial Cylinder', 'Missing Turn-Mill Link']
      }
    },
    ja: {
      END_FACE: {
        topo: 'F1 (#211) は回転軸に垂直で、外周円筒 F2 と凸エッジ (+1) で接続。凹拘束がないため【基準端面】と判定されます。',
        single: '単一面モード：F1 (#211) は単なる平面として検出され、端面・段差壁・溝壁を区別できません。',
        chipsOk: ['特徴：端面 END_FACE', '凸エッジ：e(F1,F2)=+1', '競合なし'],
        chipsSingle: ['単一面曖昧：PLANE', 'AAG トポロジー無効']
      },
      OD_STEP: {
        topo: 'F2 (#212) と F3 (#213) は単一の凹エッジ e(F2,F3)=-1 で接続し、右側は凸遷移となります。対向する立ち上がり壁がないため、溝ではなく【外径段差（ステップ）】と判定されます。',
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
      },
      PLANAR_MILL_4X: {
        topo: '導噴 VF2-H 事例：4箇所の平面（#131/#150/#135/#133）が Ø15 外周基体 M6 (#136) を切り欠き、R1 根元円弧（#130）と接続。VF2-H 部分グラフ同型により【周方向4フライス平面群】として一括認識し、法線角 0°/90°/180°/270° で4回のC軸割出工程へ展開します。',
        single: '単一面モード：孤立した平面パッチしか見えず、外周基体 #136 や R1 遷移円弧との関係が失われるため割出角度と加工境界を決定できません。',
        conflict: '【厳格共有面排他の警告】4平面は外周基体 #136 や遷移円弧 #130 を旋削面・スワール溝と共有しています！「任意の共有面を一律排他」すると有効なフライス平面候補が誤削除されます（段階的包含・高重複裁定が必要な理由です）。',
        chipsOk: ['VF2-H 同型群：PLANAR_MILL_4X', '法線割出：0°/90°/180°/270°', '工程：MILL_FLAT_01..04'],
        chipsWarn: ['共有基体 #136 競合警告!', '段階的裁定で誤削除を回避'],
        chipsSingle: ['孤立平面：C軸割出位相が欠落', 'AAG 隣接検証を有効化してください']
      },
      FILLET_ROOT: {
        topo: 'M2 (#130) はフライス平面 #131 と側壁をつなぐ R1 根元円弧面（面積 8.095 mm²）。凹接線エッジで接続し、フライス加工境界へ自動統合されます。',
        single: '単一面モード：小径円筒面を単独で見ると横穴壁と誤認するリスクがあります（HoleCylinderVoidSide 空洞側検証とAAG文脈で除外）。',
        conflict: '【厳格共有面排他の警告】遷移円弧 #130 は平面 #131 と外周 #136 の両方に接するため、段階的包含裁定によってフライス部分グラフへ安定帰属させます。',
        chipsOk: ['従属面：R1 根元フィレット', '凹接線遷移：e(M1,M2)', '偽穴誤認を除外済'],
        chipsWarn: ['共有遷移面競合：#130', '段階的裁定で解消'],
        chipsSingle: ['単一面リスク：小径横穴と誤認!', 'AAG隣接＋空洞側検証が必要']
      },
      TURN_BASE_OD: {
        topo: 'M6 (#136) は4平面と4組の凸切り欠きエッジ (+1) で接する Ø15 mm 旋削外周基体。「SETUP_01 外径旋削 → SETUP_02 4軸割出フライス」の工程順序を自動導出します。',
        single: '単一面モード：分断された円筒断片としてのみ認識され、複合旋削・フライスの位相関係が失われます。',
        chipsOk: ['旋削基体：TURN_OD_BASE (#136)', '複合順序：SETUP_01 → 02', '競合なし'],
        chipsSingle: ['単一面曖昧：分断円筒面', '複合加工リンク欠落']
      }
    }
  };

  let currentCase = 'turning';
  let currentFace = 'F5';
  const topoToggle = $('#toggleTopology');
  const arbToggle = $('#toggleArbitration');
  const facesBar = $('#aagFaceButtons');

  function rebuildFaceButtons() {
    if (!facesBar) return;
    const lang = COPY[getLang()] ? getLang() : 'zh';
    const map = CASES[currentCase].faces;
    facesBar.innerHTML = Object.values(map).map(f =>
      `<button type="button" data-face-btn="${f.id}" aria-pressed="${f.id === currentFace}">${f.btns[lang] || f.btns.zh}</button>`
    ).join('');
    facesBar.querySelectorAll('[data-face-btn]').forEach(b => {
      b.onclick = () => { currentFace = b.dataset.faceBtn; renderAAG(); };
    });
  }

  function switchCase(nextCase, face) {
    currentCase = nextCase === 'milling' ? 'milling' : 'turning';
    currentFace = Object.hasOwn(CASES[currentCase].faces, face) ? face : CASES[currentCase].defaultFace;
    $$('[data-aag-case]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.aagCase === currentCase)));
    $$('[data-case-canvas]').forEach(c => { c.hidden = c.dataset.caseCanvas !== currentCase; });
    rebuildFaceButtons();
    renderAAG();
  }

  function renderAAG() {
    const caseObj = CASES[currentCase];
    const info = caseObj.faces[currentFace] || caseObj.faces[caseObj.defaultFace];
    const useTopo = topoToggle ? topoToggle.checked : true;
    const useArb = arbToggle ? arbToggle.checked : true;
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      for (const [key, value, fallback] of [
        ['case', currentCase, 'turning'], ['face', currentFace, caseObj.defaultFace],
        ['topo', Number(useTopo), 1], ['arb', Number(useArb), 1]
      ]) {
        if (value === fallback) url.searchParams.delete(key);
        else url.searchParams.set(key, value);
      }
      if (url.href !== location.href) history.replaceState(history.state, '', url);
    }
    const activeSet = new Set(useTopo ? info.group : [info.id]);

    $$('[data-face-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.faceBtn === currentFace)));
    $$(`[data-case-canvas="${currentCase}"] .aag-seg`).forEach(g => g.setAttribute('data-active', String(activeSet.has(g.dataset.seg))));
    $$(`[data-case-canvas="${currentCase}"] .aag-node`).forEach(n => n.setAttribute('data-active', String(activeSet.has(n.dataset.node))));
    $$(`[data-case-canvas="${currentCase}"] .aag-edge`).forEach(e => {
      const hit = useTopo && info.edges.includes(e.dataset.edge);
      e.setAttribute('data-highlight', String(hit));
      e.setAttribute('data-dim', String(!useTopo));
    });

    const lang = COPY[getLang()] ? getLang() : 'zh';
    const link = $('#openGraph');
    const route = currentCase === 'milling' ? 'daopen' : 'jixia';
    const model = route === 'jixia' ? '&model=step' : '';
    link.href = '../projects/' + route + '/?stage=4&tab=aag&face=' + info.nx.slice(1) + model;
    link.textContent = ({zh:'在三维模型中查看 AAG',en:'View AAG in 3D',ja:'3D モデルで AAG を見る'})[lang] + ' ↗';
    $('#graphCaption').textContent = ({
      zh:'上图为简化示意，实际邻接关系以 STEP 面表为准。',
      en:'This diagram is schematic. The 3D view uses STEP adjacency.',
      ja:'上図は模式図です。3D 表示では STEP の隣接関係を使います。'
    })[lang];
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
    } else if (!useArb && dict.conflict) {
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
        case_mode: currentCase === 'milling' ? 'NOZZLE_VF2H_TURN_MILL' : 'CASING_SECTION_TURNING',
        selected_face: `${info.id} (${info.nx})`,
        surface_type: info.type,
        aag_topology_enabled: useTopo,
        conflict_policy: useArb ? 'CONTAINMENT_AND_HIGH_OVERLAP' : 'STRICT_ANY_SHARED_BOUNDARY',
        recognized_feature: useTopo ? info.feature : 'UNRESOLVED_PRIMITIVE',
        grouped_faces: [...activeSet].map(k => `${k}:${caseObj.faces[k].nx}`),
        status
      };
      jsonPre.textContent = JSON.stringify(payload, null, 2);
    }
  }

  $$('[data-aag-case]').forEach(b => {
    b.onclick = () => switchCase(b.dataset.aagCase);
  });
  $$('.aag-seg').forEach(g => {
    g.onclick = () => { currentFace = g.dataset.seg; renderAAG(); };
  });
  $$('.aag-node').forEach(n => {
    n.onclick = () => { currentFace = n.dataset.node; renderAAG(); };
  });
  if (topoToggle) topoToggle.onchange = renderAAG;
  if (arbToggle) arbToggle.onchange = renderAAG;
  window.addEventListener('lv-lang-change', () => { rebuildFaceButtons(); renderAAG(); });
  const params = new URLSearchParams(location.search);
  if (topoToggle) topoToggle.checked = params.get('topo') !== '0';
  if (arbToggle) arbToggle.checked = params.get('arb') !== '0';
  switchCase(params.get('case'), params.get('face'));

  // =========================================================================
  // PART 2: Pure Browser Local STL / OBJ / STEP 3D Viewer (XYZ Cut + Normal Map)
  // =========================================================================
  function parseSTL(buffer) {
    const view = new DataView(buffer);
    if (buffer.byteLength > 84) {
      const triCount = view.getUint32(80, true);
      if (84 + triCount * 50 === buffer.byteLength && triCount > 0 && triCount < 5_000_000) {
        const pos = new Float32Array(triCount * 9);
        let off = 84;
        for (let i = 0; i < triCount; i++) {
          off += 12;
          for (let k = 0; k < 9; k++) {
            pos[i * 9 + k] = view.getFloat32(off, true);
            off += 4;
          }
          off += 2;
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

  function buildRealCasingSTEP() {
    // Reconstructs the real 134-face aero casing solid from window.casingSTEP meridian polylines (in mm)
    const step = window.casingSTEP;
    if (!step?.faces?.length) return buildSampleCasing();
    const pts = [];
    for (const f of step.faces) {
      for (let i = 0; i < f.line.length - 1; i++) {
        const [x, r] = f.line[i];
        pts.push(new THREE.Vector2(r, x));
      }
    }
    pts.push(pts[0].clone());
    const geom = new THREE.LatheGeometry(pts, 96);
    geom.rotateZ(Math.PI / 2);
    geom.computeVertexNormals();
    return geom;
  }

  function buildSampleCasing() {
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
    const radial = 48, rings = 36;
    const verts = [];
    function ringPoint(t, ang) {
      const x = (t - 0.5) * 86;
      let r = 34;
      if (t < 0.22) r = 24 + t * 20;
      else if (t > 0.78) r = 28;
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
        errBox.textContent = 'WebGL is unavailable in this browser environment.';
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

    const AXIS_VECS = {
      x: new THREE.Vector3(-1, 0, 0),
      y: new THREE.Vector3(0, -1, 0),
      z: new THREE.Vector3(0, 0, -1)
    };
    let clipAxis = 'z';
    const clipPlane = new THREE.Plane(AXIS_VECS.z.clone(), 0);
    let clipEnabled = false;
    let renderMode = 'shaded';
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);
    let solidMat, normalMat, wireMat, currentRadius = 65;
    let yaw = 0.62, pitch = 0.36, distance = 210;

    function render() {
      if (document.hidden) return;
      renderer.render(scene, camera);
    }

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

    function applyModeAndClip() {
      clipPlane.normal.copy(AXIS_VECS[clipAxis] || AXIS_VECS.z);
      const planes = clipEnabled ? [clipPlane] : [];
      if (solidMat && normalMat && wireMat && rootGroup.children.length === 3) {
        [solidMat, normalMat, wireMat].forEach(m => { m.clippingPlanes = planes; m.needsUpdate = true; });
        rootGroup.children[0].visible = renderMode === 'shaded' || renderMode === 'solid';
        rootGroup.children[1].visible = renderMode === 'normal';
        rootGroup.children[2].visible = renderMode === 'shaded' || renderMode === 'wire';
        wireMat.opacity = renderMode === 'wire' ? 0.92 : 0.24;
      }
      render();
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
      const scale = 112 / maxDim;
      currentRadius = 64;

      const planes = clipEnabled ? [clipPlane] : [];
      solidMat = new THREE.MeshStandardMaterial({
        color: 0x8ea6eb,
        metalness: 0.28,
        roughness: 0.36,
        side: THREE.DoubleSide,
        clippingPlanes: planes
      });
      normalMat = new THREE.MeshNormalMaterial({
        side: THREE.DoubleSide,
        clippingPlanes: planes
      });
      wireMat = new THREE.MeshBasicMaterial({
        color: 0xffc17e,
        wireframe: true,
        transparent: true,
        opacity: renderMode === 'wire' ? 0.92 : 0.24,
        clippingPlanes: planes
      });

      const solidMesh = new THREE.Mesh(geom, solidMat);
      solidMesh.scale.setScalar(scale);
      const normalMesh = new THREE.Mesh(geom, normalMat);
      normalMesh.scale.setScalar(scale);
      const wireMesh = new THREE.Mesh(geom, wireMat);
      wireMesh.scale.setScalar(scale);

      rootGroup.add(solidMesh, normalMesh, wireMesh);
      grid.position.y = -(size.y * scale) * 0.58 - 8;

      const posAttr = geom.getAttribute('position');
      const triCount = geom.index ? geom.index.count / 3 : posAttr.count / 3;
      $('#statName').textContent = label;
      $('#statTris').textContent = `${Math.round(triCount).toLocaleString()} tris`;
      $('#statBox').textContent = `${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} mm`;

      yaw = 0.62; pitch = 0.36; distance = 215;
      applyModeAndClip();
      updateCamera();
    }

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

    $$('[data-sample]').forEach(btn => {
      btn.onclick = () => {
        $$('[data-sample]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        if (btn.dataset.sample === 'real-step') mountGeometry(buildRealCasingSTEP(), 'casing-134faces-step.mesh');
        else if (btn.dataset.sample === 'casing') mountGeometry(buildSampleCasing(), 'sample-casing-231.stl');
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

    $$('[data-clip-axis]').forEach(btn => {
      btn.onclick = () => {
        clipAxis = btn.dataset.clipAxis;
        $$('[data-clip-axis]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        if (!clipEnabled && $('#clipToggle')) {
          $('#clipToggle').checked = true;
          clipEnabled = true;
        }
        applyModeAndClip();
      };
    });

    const clipCheck = $('#clipToggle');
    const clipRange = $('#clipSlider');
    if (clipCheck) {
      clipCheck.onchange = () => { clipEnabled = clipCheck.checked; applyModeAndClip(); };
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
        if (errBox) { errBox.hidden = false; errBox.textContent = 'File exceeds 65 MB; please export medium-chord STL/OBJ.'; }
        return;
      }
      const ext = file.name.split('.').pop().toLowerCase();
      try {
        $$('[data-sample]').forEach(b => b.setAttribute('aria-pressed', 'false'));
        if (ext === 'stl') mountGeometry(parseSTL(await file.arrayBuffer()), file.name);
        else if (ext === 'obj') mountGeometry(parseOBJ(await file.text()), file.name);
        else throw new Error('Only .stl (binary/ASCII) and .obj mesh files are supported.');
      } catch (err) {
        if (errBox) { errBox.hidden = false; errBox.textContent = err.message || 'Failed to parse 3D mesh file.'; }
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

    document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
    window.addEventListener('resize', resize);
    resize();
    mountGeometry(buildRealCasingSTEP(), 'casing-134faces-step.mesh');
  }

  const initTool = new URLSearchParams(location.search).get('tool');
  switchTool(initTool, false);

  function drawIndexing() {
    const pitch = parseInt($('#pitch').value, 10);
    const count = Number($('#passes').value);
    const sequence = Array.from({length: count}, (_, i) => i * pitch % 360);
    const visited = new Set(sequence);
    const current = sequence[count - 1];
    $('#part-ring').innerHTML = [0, 90, 180, 270].map(angle => {
      const turn = angle - current;
      const color = visited.has(angle) ? 'var(--violet)' : 'var(--rule)';
      return `<g transform="rotate(${turn})">
        <path d="M-66 -88H66L88 -66V-62H-88V-66Z" fill="${color}"/>
        <text transform="translate(0 -45) rotate(${-turn})" text-anchor="middle" fill="currentColor" dominant-baseline="middle">${angle}°</text>
      </g>`;
    }).join('');
    $('#coverage').textContent = sequence.map(a => a + '°').join(' → ') + '   ·   ' + visited.size + '/4';
  }
  $('#pitch').onchange = $('#passes').oninput = drawIndexing;
  drawIndexing();
})();
