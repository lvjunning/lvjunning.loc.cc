/* Trilingual i18n engine (zh / en / ja) — preserves URL state, SVG icons, and 0-flicker Chinese baseline */
(() => {
  const SUPPORTED = ['zh', 'en', 'ja'];
  const HTML_LANG = { zh: 'zh-CN', en: 'en', ja: 'ja' };

  // Inject self-contained styles for the language pill so it works across all pages (including /engine/ & /campus/)
  const style = document.createElement('style');
  style.textContent = `
    body{overflow-x:clip}
    .brand,.contact-link,#tabs button{white-space:nowrap;flex-shrink:0}
    .lang-switch{display:inline-flex;align-items:center;padding:2px;border-radius:999px;border:1px solid var(--rule,rgba(145,160,195,.32));background:var(--surface,rgba(18,26,44,.65));gap:2px;flex-shrink:0}
    .lang-switch button{border:0;background:transparent;color:var(--body,inherit);font:600 12px/1 system-ui,-apple-system,sans-serif;padding:6px 8px;border-radius:999px;cursor:pointer;transition:background .15s,color .15s}
    .lang-switch button[aria-pressed="true"]{background:var(--violet,#5b5bd6);color:#fff}
    .engine-page .lang-switch{background:rgba(13,24,38,.78);border-color:rgba(125,165,215,.28);color:#d7e6f8}
    .engine-page .lang-switch button{color:#b9d0ea}
    .engine-page .lang-switch button[aria-pressed="true"]{background:#2b7fff;color:#fff}
    body[data-light] .lang-switch{background:rgba(255,255,255,.72);backdrop-filter:blur(10px);border-color:rgba(60,90,120,.2)}
    body[data-light="moon"] .lang-switch{background:rgba(18,28,46,.76);border-color:rgba(140,170,220,.26);color:#dce8fa}
    @media(min-width:761px){
      .site-header #navigation{position:static;left:auto;transform:none;margin-inline:auto;gap:clamp(10px,1.35vw,23px)}
      .site-header #navigation a{font-size:clamp(.86rem,.96vw,.98rem)}
      .site-header .header-actions{gap:10px}
    }
    @media(min-width:761px) and (max-width:1100px){
      .site-header #navigation{gap:clamp(7px,.95vw,13px)}
      .site-header #navigation a{font-size:.85rem}
      .site-header .contact-link{font-size:0;gap:0;padding:0;width:38px;min-height:38px}
      .site-header .contact-link .icon{font-size:16px}
      .site-header .header-actions{gap:6px}
    }
    @media(max-width:760px){
      .site-header .header-actions{gap:6px}
      .lang-switch button{padding:5px 6px;font-size:11px}
    }
    @media(max-width:480px){
      .site-header .contact-link{font-size:0;gap:0;padding:0;width:35px;min-height:35px}
      .site-header .contact-link .icon{display:block;font-size:16px}
      .site-header .brand{font-size:1.05rem;gap:7px}
      .site-header .brand img{width:31px}
    }
  `;
  document.head.appendChild(style);

  // Page titles
  const TITLES = {
    'index-page': {
      zh: 'Lv Junning · 智能制造与自动编程',
      en: 'Lv Junning · Intelligent Manufacturing & Automated CAM',
      ja: 'Lv Junning · スマート製造と自動CAMプログラミング'
    },
    'projects-page': {
      zh: '作品集 · Lv Junning',
      en: 'Projects · Lv Junning',
      ja: '作品集 · Lv Junning'
    },
    'notes-page': {
      zh: '研究笔记 · Lv Junning',
      en: 'Research Notes · Lv Junning',
      ja: '研究ノート · Lv Junning'
    },
    'geolab-page': {
      zh: '几何实验室 · Lv Junning',
      en: 'Geometry & CAD Lab · Lv Junning',
      ja: '幾何・3Dラボ · Lv Junning'
    },
    'about-page': {
      zh: '关于我 · Lv Junning',
      en: 'About Me · Lv Junning',
      ja: '私について · Lv Junning'
    },
    'jixia-page': {
      zh: '机匣零件智能车削编程 · Lv Junning',
      en: 'Aero Casing Intelligent Turning CAM · Lv Junning',
      ja: '航空ケーシング知能旋削CAM · Lv Junning'
    },
    'daopen-page': {
      zh: '导喷零件车铣复合自动编程 · Lv Junning',
      en: 'Nozzle Turn-Mill Compound Automated CAM · Lv Junning',
      ja: '導噴ノズル複合旋削・フライス自動CAM · Lv Junning'
    },
    'engine-page': {
      zh: '双转子涡扇发动机 · Lv Junning',
      en: 'Twin-Spool Turbofan Engine · Lv Junning',
      ja: '2軸ターボファンエンジン · Lv Junning'
    }
  };

  // Keyed translations (for data-i18n / data-i18n-html on /notes/ and /lab/)
  const DICT = {
    en: {
      "nx.link": "Explore NX MCP ↗",
      "nx.cv": "Profile",
      "nx.print": "Print / Save PDF",
      "nx.field0": "Graduate studies",
      "nx.desc0": "Northeastern University · Software Engineering and Mechatronics",
      "nx.field1": "Feature recognition",
      "nx.desc1": "Distinguish grooves from steps in casing sections and match four nozzle flats using subgraphs.",
      "nx.field2": "NX development",
      "nx.desc2": "Build C# and NXOpen tools for annotation and machining, and connect agents to NX CAM via MCP.",
      "nx.intro": "What does an agent need to pass to NX to turn faces into operations?",
      "nx.scope": "I wrapped geometry selection, coordinate setup and operation creation as MCP tools. These are NX screenshots. Interactive demos use sample data without a live NX connection.",
      "nx.case0": "Casing · Groove",
      "nx.case1": "Nozzle · Flats",
      "nx.s00": "Start at floor #231 and follow the section to walls #230 and #232.",
      "nx.s01": "Check edge concavity on both sides to rule out a single-sided step.",
      "nx.s02": "Pass the floor and walls to the grooving operation. Inspect GROOVE_OD and its toolpath limits.",
      "nx.s10": "Start at #131 and inspect the adjacent blends.",
      "nx.s11": "Use VF2-H to match repeated neighborhoods and verify all four face IDs.",
      "nx.s12": "Index by 90° between passes and check each orientation in the operation tree.",
      "nx.tree": "Inspect the NX operation tree and toolpath",

      'notes.kicker': 'RESEARCH NOTES · ENGINEERING LOGS',
      'notes.title': 'From Topological Recognition to NX Automated CAM',
      'notes.lead': 'Engineering notes behind the interactive 3D workbenches: extracting turning cross-sections and B‑Rep adjacency graphs in Siemens NX, isolating multi-stage blank states, resolving feature conflicts, and driving CAM operation trees via NX MCP. (All parameters and payloads are desensitized.)',
      'notes.toc1': '01 · How an External Groove Enters the NX CAM Tree',
      'notes.toc2': '02 · VF2-H Matching & 4-Pass Indexed Milling Planes',
      'notes.toc3': '03 · NXOpen Architecture & V1.0 Software Delivery',
      'notes.n1.tag': 'Note 01 · Aero Casing',
      'notes.n1.stack': 'C# · NXOpen · Cross-Section Topology · NX MCP',
      'notes.n1.title': 'How Does an External Groove Move from a STEP Section into the NX Operation Tree?',
      'notes.n1.summary': 'On an aero-engine casing profile, groove walls often have unequal radial heights (e.g., left wall #230 is 23 mm deep, right wall #232 rises ~12.47 mm, bottom #231 spans 32 mm). Inspecting single-surface curvature alone easily confuses the groove bottom with a plain outer cylinder or splits walls into separate steps. Reliable automation requires a 4-stage closed loop: CSYS alignment, directed profile topology, intermediate blank isolation, and MCP tool mapping.',
      'notes.n1.s1': '<strong>CAM Setup &amp; Automated XZ Sectioning:</strong> Switches NX into turning CAM Setup, aligns machining axes (<code>XC → XM</code>, <code>ZC → ZM</code>), intersects both workpiece and blank bodies on the XZ plane, and merges endpoints into an ordered contour chain.',
      'notes.n1.s2': '<strong>Dual-Wall Concavity Distinguishes Grooves from Steps:</strong> Scanning directed edges reveals material-side normal transitions. <code>#230 → #231 → #232</code> forms a closed "drop → axial floor → rise" constraint, whereas an adjacent step drops on one side only—eliminating topological ambiguity.',
      'notes.n1.s3': '<strong>3-Stage Blank Isolation &amp; 3-Point Local Scoping:</strong> Separates caches and result trees across 1st intermediate blank, 2nd intermediate blank, and final operation states. Supports 3-point local interval checking and teach-mode drive boundary export.',
      'notes.n1.s4': '<strong>NX MCP Operation Creation:</strong> Recognized features serialize into face-indexed JSON. The AI Agent matches the <code>32.0 mm</code> groove width to a grooving cutter template and invokes <code>nx_create_turning_groove</code> to mount <code>GROOVE_OD_231</code>.',
      'notes.n1.fig': 'Fig. 1: End-to-end data pipeline for casing groove #230–#232 from NXOpen section topology to NX MCP operation generation.',
      'notes.n1.c1': 'Desensitized Feature Output (NXOpen JSON)',
      'notes.n1.c2': 'Desensitized NX MCP Request & Receipt',
      'notes.n1.lab': 'Compare single-face and adjacency recognition ↗',
      'notes.n1.l1': 'Compare #231 vs. Adjacent Step Counterexample ↗',
      'notes.n1.l2': 'Open Casing Workbench (Stage 04 Recognition) ↗',
      'notes.n1.l3': 'Inspect Casing Workbench MCP Panel ↗',
      'notes.n2.tag': 'Note 02 · Turn-Mill Nozzle',
      'notes.n2.stack': 'AAG Graph · VF2-H · Conflict Arbitration · 4-Axis Indexing',
      'notes.n2.title': 'Four Milled Flats on a Nozzle: From VF2-H Subgraph Matching to 90° Indexed Passes',
      'notes.n2.summary': 'A nozzle component combines turning surfaces with four circumferential milled flats (#131, #150, #135, #133), lateral holes, threads, and swirl slots. Applying strict "any-shared-face" exclusion prematurely suppresses valid curved-opening and transition features. Instead, we combine VF2-H subgraph matching with graded conflict arbitration and normal-vector indexing.',
      'notes.n2.s1': '<strong>B‑Rep Attributed Adjacency Graph (AAG) &amp; VF2‑H:</strong> Encodes surface primitives and edge concavity into an attributed graph, matching against templates exported by our native NX 3D Feature Labeler via <code>VF2-H</code> subgraph isomorphism.',
      'notes.n2.s2': '<strong>Graded Conflict Arbitration Over Hard Exclusion:</strong> Swirl slots and planar flats often share transition cylinders (e.g., <code>#130 / #132</code>). Rather than rejecting any shared face, arbitration merges only <strong>exact duplicates, subset containments, and high-overlap candidates</strong>, while preserving void-side checks (<code>HoleCylinderVoidSide</code>) for holes.',
      'notes.n2.s3': '<strong>Grouped Recognition, 90° Indexed Toolpaths:</strong> Faces <code>#131, #150, #135, #133</code> (~<code>42.68 mm²</code> each) are grouped as one isomorphic planar-mill family during recognition, then split by outward normals (<code>0° / 90° / 180° / 270°</code>) into four C-axis indexed operations.',
      'notes.n2.fig': 'Fig. 2: Four nozzle flats grouped as an isomorphic feature family in recognition, then split into 4 C-axis indexed CAM operations.',
      'notes.n2.l1': 'Locate Milled Flat #131 in Nozzle Workbench ↗',
      'notes.n2.l2': 'Inspect 4-Pass Operation Tree in Nozzle Workbench ↗',
      'notes.n2.l3': 'Test AAG Conflict Arbitration in Geometry Lab ↗',
      'notes.n3.tag': 'Note 03 · Software Engineering Foundation',
      'notes.n3.stack': 'Block UI Styler · Process Databases · Installer',
      'notes.n3.title': 'From Standalone NXOpen Plugins to an Agentic CAM Toolchain',
      'notes.n3.summary': 'Rather than stopping at offline scripts, the research was delivered as production-ready NX plugins complete with native UI dialogs, isolated process databases, unified exception diagnostics, and automated installers—forming the solid foundation beneath NX MCP.',
      'notes.n3.a1.t': '1 · Native Block UI & Unified Diagnostics',
      'notes.n3.a1.p': 'Built with NX Block UI Styler supporting tree click-highlighting, context-menu reclassification, and gated diagnostics (concise operator prompts vs. full Listing Window topology traces in debug mode).',
      'notes.n3.a2.t': '2 · Feature, Machine & Cutter Databases',
      'notes.n3.a2.p': 'Isolated feature repositories for nozzle and casing parts paired with equipment libraries, cutting parameter tables, template cutter importers, and structured JSON process exports.',
      'notes.n3.a3.t': '3 · Native B-Rep Labeler & One-Click Installer',
      'notes.n3.a3.p': 'Custom NX in-process 3D feature labeler for ML dataset curation, shipped with automated NX path/.NET installers.',
      'notes.n3.l1': 'Try the Local Browser STL/OBJ Cross-Section Viewer ↗',
      'notes.n3.l2': 'Engineering Practice ↗',
      'notes.svg1.b1t': '1. XZ Sectioning',
      'notes.svg1.b1s': 'XC→XM / Blank Ref',
      'notes.svg1.b2t': '2. Concave Adjacency',
      'notes.svg1.b3t': '3. State Isolation',
      'notes.svg1.b3s': '3-Stage Trees',
      'notes.svg1.b4t': '4. AI Agent × NX MCP Closed-Loop Mapping',
      'notes.svg2.t': '4-Pass Indexed CAM',
      'notes.svg2.s': 'Shared Cutter & Stock Rules',
      'about.hello': "Hello, I'm",

      'glab.kicker': 'GEOMETRY & CAD LAB · INTERACTIVE SANDBOX',
      'glab.title': 'Topological Recognition & Local 3D Mesh Lab',
      'glab.lead': 'Match faces and edges, filter noisy points and explore cutter coverage. Section local STL / OBJ meshes in your browser.',
      'exp.match': 'Lab 04 · Subgraph matching',
      'exp.cloud': 'Lab 05 · Point cloud',
      'exp.cut': 'Lab 06 · Toolpaths',
      'glab.tab1': 'Lab 01 · AAG Topology & Conflict Arbitration',
      'idx.tab': 'Lab 03 · Indexing',
      'idx.title': 'How many flats do four passes cover?',
      'idx.note': 'Start at 0° and vary the indexing angle. The triangle marks the fixed tool position. Purple flats have been visited. This model only shows angular coverage.',
      'idx.angle': 'Index angle',
      'idx.pass': 'Passes',
      'idx.open': 'Compare the nozzle operation tree ↗',
      'glab.tab2': 'Lab 02 · Local STL / OBJ 3D Mesh Viewer',
      'glab.f1': 'F1 End Face',
      'glab.f2': 'F2 Step Cylinder',
      'glab.f3': 'F3 Step Wall',
      'glab.f4': 'F4 Left Wall #230',
      'glab.f5': 'F5 Groove Bottom #231',
      'glab.f6': 'F6 Right Wall #232',
      'glab.sw1': 'Enable AAG Concavity Check',
      'glab.sw2': 'Graded Containment Arbitration',
      'glab.s1': '2D Axial Cross-Section (Click any face)',
      'glab.s2': 'AAG Graph (Solid = Concave -1 · Dashed = Convex +1)',
      'glab.axisZ': 'Turning Axis Z',
      'glab.caseLbl': 'Case:',
      'glab.caseA': 'Case A · Casing Turning (Groove #230–#232 vs. Step)',
      'glab.caseB': 'Case B · Nozzle Turn-Mill (VF2-H 4 Flats + R1 Fillet)',
      'glab.ms1': 'Circumferential 90° Flat Section (click a flat or arc)',
      'glab.ms2': 'VF2-H Turn-Mill AAG (center M6 = base OD)',
      'glab.mTan': 'R1 concave-tangent',
      'glab.mCut': '+1 truncation',
      'glab.sampleStep': 'Real Casing 134-Face STEP',
      'glab.mNormal': 'Normal Map',
      'notes.shot1.t': 'Capture 01 · Casing CAM Block UI (NX 11)',
      'notes.shot1.d': 'Part/blank section input, 3-point local recognition scope, and the groove / T-slot / step result tree (click to enlarge).',
      'notes.shot2.t': 'Capture 02 · Nozzle Turn-Mill Recognition & 3D Highlight',
      'notes.shot2.d': 'Turning contour suppression and milling recognition in one NX panel; selecting a tree node highlights the circumferential flat in the 3D viewport (click to enlarge).',
      'notes.shot3.t': 'Capture 03 · NX Operation Navigator & Generated Toolpaths',
      'notes.shot3.d': 'Generated NC_PROGRAM order (rough/finish OD, GROOVE_OD, center drilling, internal boring) with the actual toolpaths (click to enlarge).',
      'glab.cvx1': '+1 Cvx',
      'glab.cvx2': '+1 Cvx',
      'glab.ccv1': '-1 Ccv',
      'glab.ccv2': '-1 Ccv',
      'glab.ccv3': '-1 Ccv',
      'glab.verdictTitle': 'Recognition Reasoning & Conflict Diagnostics',
      'glab.jsonTitle': 'Structured Candidate Output',
      'glab.openFile': 'Open Local STL / OBJ…',
      'glab.sample1': 'Casing Groove Sample',
      'glab.sample2': 'Nozzle 4-Flat Sample',
      'glab.mShaded': 'Shaded + Wire',
      'glab.mSolid': 'Solid',
      'glab.mWire': 'Wireframe',
      'glab.reset': 'Reset View',
      'glab.dropHint': 'Drag & drop local .stl / .obj files here · Parsed 100% in browser memory, never uploaded',
      'glab.clipLabel': 'Live Axial Section Cut',
      'glab.privacy': 'Local-only compute: triangle meshes and bounding boxes are parsed directly in WebGL memory with zero server uploads.'
    },
    ja: {
      "nx.link": "NX MCP を見る ↗",
      "nx.cv": "プロフィール",
      "nx.print": "印刷 / PDF 保存",
      "nx.field0": "大学院",
      "nx.desc0": "Northeastern University · ソフトウェア工学・メカトロニクス",
      "nx.field1": "特徴認識",
      "nx.desc1": "断面から溝と段差を判別し、部分グラフ照合で4つの平面を特定。",
      "nx.field2": "NX 開発",
      "nx.desc2": "C# と NXOpen で注釈・加工ツールを開発し、MCP でエージェントと NX CAM を接続。",
      "nx.intro": "形状から加工工程を作るため、エージェントは NX に何を渡すのか？",
      "nx.scope": "形状選択、座標系設定、工程作成を MCP ツール化しました。画像は NX の実画面で、デモは NX に接続せずサンプルを使用します。",
      "nx.case0": "ケーシング · 溝",
      "nx.case1": "ノズル · 平面",
      "nx.s00": "底面 #231 から断面に沿って側壁 #230 と #232 をたどる。",
      "nx.s01": "両側の凹凸関係を調べ、片側しか壁のない段差を除く。",
      "nx.s02": "底面と側壁を溝加工に渡し、GROOVE_OD と工具経路の範囲を確認する。",
      "nx.s10": "平面 #131 と隣接する丸みの接続を調べる。",
      "nx.s11": "VF2-H で反復する隣接構造を照合し、4面の ID を確認する。",
      "nx.s12": "90° ずつ割り出し、工程ツリーで4回の加工方向を確認する。",
      "nx.tree": "NX の工程ツリーと工具経路を見る",

      'notes.kicker': 'RESEARCH NOTES · 研究ノートと実装記録',
      'notes.title': '幾何トポロジー認識から NX 自動CAMプログラミングへ',
      'notes.lead': '3Dデモワークベンチを支える実装記録です。Siemens NX 上での旋削断面・B‑Rep 属性隣接グラフ抽出、多段階素材状態の分離、候補特徴の競合裁定、そして NX MCP を介した CAM 工程ツリー自動生成までを解説しています（数値・通信ログは脱敏処理済み）。',
      'notes.toc1': '01 · 外周環状溝が NX 工程ツリーに入るまで',
      'notes.toc2': '02 · 4箇所のフライス平面：VF2-H 照合と90°割出加工',
      'notes.toc3': '03 · NXOpen ソフトウェア基盤と V1.0 製品化体制',
      'notes.n1.tag': 'ノート 01 · 航空ケーシング',
      'notes.n1.stack': 'C# · NXOpen · 断面トポロジー · NX MCP',
      'notes.n1.title': '外周環状溝は STEP 断面からどのように NX 工程ツリーへ変換されるのか？',
      'notes.n1.summary': '航空エンジン用ケーシングの回転断面では、左右の溝壁高さが非対称になることが少なくありません（例：左溝壁 #230 は深さ 23 mm、右溝壁 #232 は高さ約 12.47 mm、溝底 #231 は幅 32 mm）。単一面の曲率だけで判定すると、溝底を通常の外周円筒と誤認したり、2つの段差に分割してしまいます。実用化には「座標系整合 → 有向断面トポロジー → 中間素材状態の分離 → MCP 工程マッピング」の閉ループが不可欠です。',
      'notes.n1.s1': '<strong>旋削環境構築と XZ 断面の自動生成：</strong>NX 上でワンクリックで CAM Setup を切り替え、加工座標系（<code>XC → XM</code>、<code>ZC → ZM</code>）を整合。部品と素材モデルを同時に XZ 平面で切断し、端点を統合して有向輪郭チェーンを構築します。',
      'notes.n1.s2': '<strong>両側凹拘束による「環状溝」と「段差」の識別：</strong>有向エッジに沿って材料側法線の変化を走査。<code>#230 → #231 → #232</code> は「下降 → 軸方向底面 → 再上昇」の閉じた双方向拘束を持つのに対し、隣接段差は片側のみの変化となるため、位相レベルで曖昧さを解消します。',
      'notes.n1.s3': '<strong>3段階の素材状態分離と3点局所検証：</strong>第1中間状態・第2中間状態・最終工程状態のキャッシュと結果ツリーを分離管理。開始・終了・中間点の3点による局所区間認識と、溝ティーチング駆動境界の出力に対応します。',
      'notes.n1.s4': '<strong>NX MCP による工程ノード生成：</strong>認識結果を面番号付き JSON として出力。AI Agent が溝幅 <code>32.0 mm</code> に適合する溝入れ工具を選択し、<code>nx_create_turning_groove</code> を呼び出して <code>GROOVE_OD_231</code> を生成します。',
      'notes.n1.fig': '図1：ケーシング外周溝 #230–#232 における NXOpen 断面位相抽出から NX MCP 工程生成までのデータフロー。',
      'notes.n1.c1': '脱敏済み特徴出力（NXOpen JSON）',
      'notes.n1.c2': '脱敏済み NX MCP リクエスト＆応答',
      'notes.n1.lab': '単一面と隣接関係による認識を比較 ↗',
      'notes.n1.l1': '断面デモで #231 と隣接段差（反例）を比較 ↗',
      'notes.n1.l2': 'ケーシング作業台を開く（Stage 04 特徴認識）↗',
      'notes.n1.l3': 'ケーシング作業台の MCP パネルを見る ↗',
      'notes.n2.tag': 'ノート 02 · 複合加工導噴ノズル',
      'notes.n2.stack': 'AAG 属性隣接グラフ · VF2-H · 競合裁定 · 4軸割出',
      'notes.n2.title': '導噴ノズル4箇所のフライス平面：VF2-H 部分グラフ照合から 90° 割出4工程へ',
      'notes.n2.summary': '導噴ノズル部品は回転体ベース上に4箇所のフライス平面（#131、#150、#135、#133）、横穴、ねじ、スワール溝を備えています。「任意の共有面を一律排他」する強い制約をかけると、R遷移面を共有する有効な特徴候補まで誤削除されるため、「VF2-H グラフ照合＋段階的競合裁定＋法線角度による工程分割」を採用しました。',
      'notes.n2.s1': '<strong>B‑Rep 属性隣接グラフ（AAG）と VF2‑H 照合：</strong>面タイプと交線エッジの凹凸属性をグラフ化し、NX 内蔵3D特徴ラベラーから構築したサンプル図譜と <code>VF2-H</code> 部分グラフ同型アルゴリズムで照合します。',
      'notes.n2.s2': '<strong>過剰排他を防ぐ段階的競合裁定：</strong>スワール溝とフライス平面は遷移円筒面（<code>#130 / #132</code> 等）を共有します。一律排他を廃し、<strong>完全同一面集合の重複排除・部分集合包含・高重複率競合</strong>のみを統合裁定し、穴特徴には空洞側法線検証（<code>HoleCylinderVoidSide</code>）を維持します。',
      'notes.n2.s3': '<strong>同族特徴のグループ認識と 90° 割出4回走刀：</strong><code>#131・#150・#135・#133</code>（各約 <code>42.68 mm²</code>）は認識段階では同一の周方向平面グループとして集約し、Agent 工程設計段階で外向き法線角（<code>0° / 90° / 180° / 270°</code>）に基づき4回の C 軸割出フライス工程へ自動展開します。',
      'notes.n2.fig': '図2：認識段階で同型グループ化された4平面を、CAM 段階で法線角ごとに4つの割出工程へ展開。',
      'notes.n2.l1': '導噴作業台でフライス平面 #131 を表示 ↗',
      'notes.n2.l2': '導噴作業台で4回走刀の工程ツリーを確認 ↗',
      'notes.n2.l3': '幾何ラボで AAG 競合裁定をインタラクティブ体験 ↗',
      'notes.n3.tag': 'ノート 03 · ソフトウェア基盤',
      'notes.n3.stack': 'Block UI Styler · 工芸DB · インストーラ',
      'notes.n3.title': 'NXOpen デスクトッププラグインから AI Agent ツールチェーンへの体系化',
      'notes.n3.summary': 'アルゴリズムを単なる研究スクリプトで終わらせず、ネイティブ UI、工芸データベース、統一例外診断、自動インストーラを備えた実用 NX ソフトウェア体系として構築し、その上に NX MCP を実装しています。',
      'notes.n3.a1.t': '1 · ネイティブ UI と統一診断モジュール',
      'notes.n3.a1.p': 'NX Block UI Styler による操作パネルを構築。結果ツリーのハイライト連動、右クリック再分類、デバッグ時のみ Listing Window に詳細トレースを出力する統一フィードバック機構を搭載。',
      'notes.n3.a2.t': '2 · 特徴・設備・工具データベース連携',
      'notes.n3.a2.p': '導噴・ケーシング別の独立特徴ライブラリに加え、設備DB、切削条件DB、テンプレート工具インポータ、JSON 工芸データ出力を統合。',
      'notes.n3.a3.t': '3 · NX内蔵特徴ラベラーとワンクリック導入',
      'notes.n3.a3.p': '機械学習用 B‑Rep データセットを作成する NX 内蔵ラベラーを独自開発。NX パスと .NET 環境を自動検出しメニュー登録するインストーラを整備。',
      'notes.n3.l1': 'ブラウザ内蔵 STL/OBJ 3D断面ビューアを試す ↗',
      'notes.n3.l2': '研究分野と実践を見る ↗',
      'notes.svg1.b1t': '1. XZ 軸方向断面',
      'notes.svg1.b1s': 'XC→XM / 素材参照',
      'notes.svg1.b2t': '2. 凹凸隣接判定',
      'notes.svg1.b3t': '3. 状態分離',
      'notes.svg1.b3s': '3段階特徴ツリー',
      'notes.svg1.b4t': '4. AI Agent × NX MCP 閉ループマッピング',
      'notes.svg2.t': '4回割出工程マッピング',
      'notes.svg2.s': '共通工具テンプレート・取代規則',
      'about.hello': 'はじめまして、',

      'glab.kicker': 'GEOMETRY & CAD LAB · インタラクティブ実験室',
      'glab.title': '幾何トポロジー認識＆ローカル3Dメッシュ実験室',
      'glab.lead': '面と辺の照合、点群のノイズ除去、工具経路による加工範囲を試せます。ローカルの STL / OBJ 断面も表示できます。',
      'exp.match': '実験 04 · 部分グラフ',
      'exp.cloud': '実験 05 · 点群処理',
      'exp.cut': '実験 06 · 工具経路',
      'glab.tab1': '実験 01 · AAG トポロジー隣接と競合裁定',
      'idx.tab': '実験 03 · 割り出し',
      'idx.title': '4回の加工で何面を通る？',
      'idx.note': '0° から割り出し角を変更します。三角は工具位置、紫は加工済みの面です。角度と到達面のみを示します。',
      'idx.angle': '割り出し角',
      'idx.pass': '加工回数',
      'idx.open': 'ノズルの工程ツリーを見る ↗',
      'glab.tab2': '実験 02 · ローカル STL / OBJ 3Dビューア',
      'glab.f1': 'F1 左端面',
      'glab.f2': 'F2 段差外周',
      'glab.f3': 'F3 段差端面',
      'glab.f4': 'F4 左溝壁 #230',
      'glab.f5': 'F5 溝底 #231',
      'glab.f6': 'F6 右溝壁 #232',
      'glab.sw1': 'AAG 凹凸隣接検証を有効化',
      'glab.sw2': '段階的包含・高重複競合裁定',
      'glab.s1': '2D 軸方向断面プロファイル（面をクリック）',
      'glab.s2': '属性隣接グラフ AAG（実線＝凹 -1・破線＝凸 +1）',
      'glab.axisZ': '回転軸 Z',
      'glab.caseLbl': '認識対象：',
      'glab.caseA': '事例 A · ケーシング旋削（環状溝 #230–#232 と段差）',
      'glab.caseB': '事例 B · 導噴複合加工（VF2-H 4平面＋R1円弧）',
      'glab.ms1': '周方向 90° 4平面断面（平面・円弧をクリック）',
      'glab.ms2': 'VF2-H 複合加工 AAG（中心 M6＝外周基体）',
      'glab.mTan': 'R1 凹接線',
      'glab.mCut': '+1 切り欠き',
      'glab.sampleStep': '実ケーシング 134面 STEP',
      'glab.mNormal': '法線カラー',
      'notes.shot1.t': '実画面 01 · ケーシング快速CAM Block UI（NX 11）',
      'notes.shot1.d': '部品・素材断面の読込、開始/終了/中間の3点局所認識範囲、環状溝・T溝・段差の認識結果ツリー（クリックで拡大）。',
      'notes.shot2.t': '実画面 02 · 導噴複合特徴認識と3Dハイライト',
      'notes.shot2.d': '旋削輪郭抑制とフライス特徴認識を1つのNXパネルに統合し、ツリー選択で周方向平面を3D表示上で連動ハイライト（クリックで拡大）。',
      'notes.shot3.t': '実画面 03 · NX 工程ナビゲータと自動生成ツールパス',
      'notes.shot3.d': '生成された NC_PROGRAM 工程順（荒・仕上げ外径、GROOVE_OD、センタードリル、内径ボーリング）と実際のツールパス（クリックで拡大）。',
      'glab.cvx1': '+1 凸',
      'glab.cvx2': '+1 凸',
      'glab.ccv1': '-1 凹',
      'glab.ccv2': '-1 凹',
      'glab.ccv3': '-1 凹',
      'glab.verdictTitle': '認識推論と競合診断',
      'glab.jsonTitle': '構造化特徴候補出力',
      'glab.openFile': 'ローカル STL / OBJ を開く…',
      'glab.sample1': 'ケーシング環状溝サンプル',
      'glab.sample2': '導噴4平面サンプル',
      'glab.mShaded': 'シェーディング＋線',
      'glab.mSolid': 'ソリッド',
      'glab.mWire': 'ワイヤーフレーム',
      'glab.reset': '視点リセット',
      'glab.dropHint': 'ローカルの .stl / .obj をドロップ可能 · ブラウザ内メモリのみで解析（外部送信なし）',
      'glab.clipLabel': 'リアルタイム断面カット',
      'glab.privacy': 'ローカル処理：メッシュとバウンディングボックスは端末内の WebGL メモリ上で直接計算され、外部サーバーへアップロードされません。'
    }
  };

  // Selector-based translations for shared chrome & existing pages (preserves child SVGs!)
  const SHARED_SELECTORS = [
    ['a.skip', { en: 'Skip to main content', ja: '本文へスキップ' }],
    ['#navigation a[href$="/"], #navigation a[href="./"], #navigation a[href="../"], #navigation a[href="../../"]', null], // handled precisely by nav index below
    ['.contact-link', { en: 'Contact', ja: '連絡先' }],
    ['.footer a[href="#top"]', { en: 'Back to top', ja: 'トップへ戻る' }],
    ['.contact-modal h2', { en: 'Get in Touch', ja: 'お問い合わせ' }],
    ['.contact-modal > p', {
      en: 'Feel free to reach out regarding intelligent manufacturing, machine learning, NX MCP, or research collaboration.',
      ja: 'スマート製造、機械学習、NX MCP、共同研究などのご相談はお気軽にメールでご連絡ください。'
    }],
    ['.contact-modal .links a[href^="mailto:"]', { en: 'Send Email', ja: 'メールを送る' }],
    ['#contact .links a[href^="mailto:"]', { en: 'Send Email', ja: 'メールを送る' }]
  ];

  const NAV_LABELS = {
    en: ['Home', 'Projects', 'Notes', 'Geo Lab', 'Aero Engine', 'Campus', 'About'],
    ja: ['ホーム', '作品集', '研究ノート', '幾何ラボ', 'エンジン', 'キャンパス', '私について']
  };

  const PAGE_SELECTORS = {
    'index-page': [
      ['.hero-copy h2', { en: 'Intelligent machining for aircraft engines', ja: '航空エンジン部品の知能化加工' }],
      ['.hero-copy p', {
        en: 'I use machine learning to identify grooves on engine casings and milled flats on nozzles. An AI agent then uses the MCP tools I built to create machining operations in Siemens NX.',
        ja: '機械学習でケーシングの外周溝やノズルのフライス加工面を識別します。私が開発した MCP ツールを AI エージェントが呼び出し、Siemens NX で加工工程を作成します。'
      }],
      ['.hero-copy .primary', { en: 'Explore my research', ja: '研究の流れ' }],
      ['.hero-copy .secondary', { en: 'Geometry lab', ja: '幾何実験室' }],
      ['.explode label', { en: 'Explode', ja: '軸方向分解' }],
      ['[data-brief=daopen] h3', {en:'How do we find four milled flats on a nozzle?',ja:'ノズルの4つの加工平面をどう見つけるか？'}],
      ['[data-brief=daopen] p', {en:'Match adjacent faces, then index the part by 90° between passes.',ja:'面の隣接関係で平面を識別し、90°ずつ割り出して4回加工します。'}],
      ['[data-brief=jixia] h3', {en:'What distinguishes an outer groove from a step?',ja:'外周溝と隣接段差をどう区別するか？'}],
      ['[data-brief=jixia] p', {en:'Check how the floor at #231 meets the two walls to classify the turning feature.',ja:'底面 #231 と両側壁の凹凸関係から旋削特徴を判定します。'}],
      ['[data-brief=daopen] a', {en:'Read the note ↗',ja:'研究ノート ↗'}],
      ['[data-brief=jixia] a', {en:'Read the note ↗',ja:'研究ノート ↗'}],
      ['.model-tools button[data-mode="triple"]', { en: 'Triple', ja: '3分割' }],
      ['.model-tools button[data-mode="mixed"]', { en: 'Hybrid', ja: '2分割' }],
      ['.model-tools button[data-mode="solid"]', { en: 'Solid', ja: 'ソリッド' }],
      ['.model-tools button[data-mode="wire"]', { en: 'Wire', ja: '線画' }],
      ['.model-tools button[data-mode="cloud"]', { en: 'Cloud', ja: '点群' }],
      ['#research .section-head h2', { en: 'From Geometry to Machining', ja: '幾何モデルから自動加工へ' }],
      ['#research [data-case="daopen"]', { en: 'Nozzle', ja: '導噴ノズル' }],
      ['#research [data-case="jixia"]', { en: 'Casing', ja: 'ケーシング' }],
      ['#research .track a:nth-child(1) strong', { en: 'CAD Model', ja: 'CADモデル' }],
      ['#research .track a:nth-child(2) strong', { en: 'Tessellation', ja: '幾何離散化' }],
      ['#research .track a:nth-child(3) strong', { en: 'Machine Learning', ja: '機械学習' }],
      ['#research .track a:nth-child(4) strong', { en: 'Feature Rec.', ja: '特徴認識' }],
      ['#research .track a:nth-child(5) strong', { en: 'AI Agent', ja: 'AI Agent' }],
      ['#research .track a:nth-child(6) strong', { en: 'NX MCP', ja: 'NX MCP' }],
      ['#research .track a:nth-child(7) strong', { en: 'Auto CAM', ja: '自動CAM' }],
      ['#work .section-head h2', { en: 'Selected Work', ja: '厳選プロジェクト' }],
      ['#work .section-head a', { en: 'All Projects', ja: 'すべての作品' }],
      ['#work .gallery article:nth-child(1) h3', { en: 'Nozzle Turn-Mill Automated CAM', ja: '導噴ノズル複合旋削・フライス自動CAM' }],
      ['#work .gallery article:nth-child(2) h3', { en: 'Aero Casing Intelligent Turning CAM', ja: '航空ケーシング知能旋削プログラミング' }],
      ['#work .gallery article:nth-child(3) h3', { en: 'Twin-Spool Turbofan Engine', ja: '2軸ターボファンエンジン 3D解剖' }],
      ['#work .gallery article:nth-child(4) h3', { en: 'JXUST · Nanchang Digital Campus', ja: '江西理工大学・南昌キャンパス 3D' }],
      ['#platform .section-head h2', { en: 'Engineering Practice', ja: '開発と実践' }],
      ['#platform .platform-lead', {
        en: 'These tools connect part geometry to CAM operations through face labeling, feature recognition and automated programming.',
        ja: '面のラベル付け、加工特徴の認識、自動プログラミングを通じて、部品形状と加工工程を結びます。'
      }],
      ['#platform .module-card:nth-child(1) .module-badge', { en: 'NXOpen · Desktop plugin', ja: 'NXOpen · プラグイン' }],
      ['#platform .module-card:nth-child(1) h3', { en: 'Turn-Mill Feature Recognition Engine', ja: '複合旋削・フライス特徴認識エンジン' }],
      ['#platform .module-card:nth-child(1) p', {
        en: 'Recognizes end faces, grooves, threads, blind holes, swirl slots, bosses, and pockets on complex aero nozzles—complete with rule configs, equipment DB, cutter importers, and one-click NX installer.',
        ja: '航空導噴ノズル等の複雑部品に対し、端面・環状溝・ねじ・止まり穴・スワール溝・ボス・ポケットを複合認識。ルール設定、設備DB、工具インポータ、自動インストーラを完備。'
      }],
      ['#platform .module-card:nth-child(1) .module-foot a', { en: 'Open Nozzle Workbench ↗', ja: '導噴作業台を開く ↗' }],
      ['#platform .module-card:nth-child(2) .module-badge', { en: 'NXOpen · Desktop plugin', ja: 'NXOpen · プラグイン' }],
      ['#platform .module-card:nth-child(2) h3', { en: 'Casing Turning CAM & Teach-Mode System', ja: 'ケーシング知能旋削＆ティーチング駆動系' }],
      ['#platform .module-card:nth-child(2) p', {
        en: 'Solves overlapping steps and nested grooves on rotating casings via 3-stage feature DB isolation, 3-point local interval checking, and teach-mode groove drive boundaries linked to cutting parameter tables.',
        ja: '多段ステップと環状溝が重なるケーシングに対し、独立特徴DB分離、3点局所区間認識、溝ティーチング駆動曲線・境界生成を実装し、切削条件DBと直結。'
      }],
      ['#platform .module-card:nth-child(2) .module-foot a', { en: 'Open Casing Workbench ↗', ja: 'ケーシング作業台を開く ↗' }],
      ['#platform .module-card:nth-child(3) .module-badge', { en: 'Agent Protocol', ja: 'Agent プロトコル層' }],
      ['#platform .module-card:nth-child(3) h3', { en: 'NX MCP Automated CAM Connector', ja: 'NX MCP 自動CAMコネクタ' }],
      ['#platform .module-card:nth-child(3) p', {
        en: 'Wraps Siemens NX geometry queries, CSYS setup, turn-mill environment switching, and CAM operation tree creation into standard MCP tools so AI Agents can generate toolpaths end to end.',
        ja: 'Siemens NX の幾何解析、加工座標系設定、旋削・フライス環境切替、CAM 工程ツリー構築を標準 MCP ツール群としてカプセル化し、AI Agent による閉ループ自動加工を実現。'
      }],
      ['#platform .module-card:nth-child(3) .module-foot a', { en: 'Explore NX MCP ↗', ja: 'NX MCP を見る ↗' }],
      ['#platform .module-card:nth-child(4) .module-badge', { en: 'Data Foundation · ML Pipeline', ja: 'データ基盤 · ML パイプライン' }],
      ['#platform .module-card:nth-child(4) h3', { en: 'Native NX 3D Feature Labeler', ja: 'NX内蔵 3D特徴ラベラー＆データ基盤' }],
      ['#platform .module-card:nth-child(4) p', {
        en: 'In-process Siemens NX B‑Rep face annotation and dataset export tool turning surface types, concavity graphs, and machining semantics into structured training data.',
        ja: 'Siemens NX 上で直接動作する B‑Rep 面レベル注釈・サンプル出力ツール。曲面種別や凹凸隣接関係を構造化学習データへ変換し、機械学習認識を支えます。'
      }],
      ['#platform .module-card:nth-child(4) .module-foot a', { en: 'View ML Stage ↗', ja: '機械学習ステージを見る ↗' }],
      ['#platform .module-card:nth-child(5) .module-badge', { en: 'Engineering Web 3D', ja: 'エンジニアリング Web 3D' }],
      ['#platform .module-card:nth-child(5) h3', { en: 'Whole-Engine & Digital Twin Scenes', ja: 'エンジン構造＆デジタルツイン可視化' }],
      ['#platform .module-card:nth-child(5) p', {
        en: 'Lightweight WebGL scenes for twin-spool turbofan anatomy and digital campus navigation featuring live sectioning, exploded views, route planning, and graceful fallback.',
        ja: '2軸ターボファン構造とキャンパス・デジタルツインの軽量 WebGL 体験。断面表示、分解図、経路探索、非対応端末向けフォールバックを備えています。'
      }],
      ['#platform .module-card:nth-child(5) .module-foot a', { en: 'Explore Turbofan Engine ↗', ja: 'ターボファンを見る ↗' }],
      ['#platform .module-card:nth-child(6) .module-badge', { en: 'Live Modules · Notes & Lab', ja: '稼働中モジュール · ノート＆実験室' }],
      ['#platform .module-card:nth-child(6) h3', { en: 'Research Notes & Interactive Geometry Lab', ja: '研究ノート＆幾何アルゴリズム実験室' }],
      ['#platform .module-card:nth-child(6) p', {
        en: 'Now live with deep-dive NXOpen/MCP engineering notes, an interactive AAG concavity & conflict sandbox, a local STL/OBJ section viewer, and Chinese/English/Japanese switching.',
        ja: 'NXOpen/MCP の実装研究ノート、AAG 凹凸隣接・競合裁定サンドボックス、ローカル STL/OBJ 3D断面ビューア、および中・英・日3言語切替を搭載しています。'
      }],
      ['#platform .module-card:nth-child(6) .module-foot a:nth-child(1)', { en: 'Enter Geometry Lab ↗', ja: '幾何ラボへ入る ↗' }],
      ['#platform .module-card:nth-child(6) .module-foot a:nth-child(2)', { en: 'Read Notes ↗', ja: '研究ノート ↗' }],
      ['.bottom-cta h2', { en: 'From reading part geometry to autonomous CAM.', ja: '部品形状の理解から、自律的な加工プログラミングへ。' }],
      ['.bottom-cta a', { en: 'About Me', ja: '私について' }]
    ],

    'projects-page': [
      ['.page-intro h1', { en: 'Projects', ja: '作品集' }],
      ['.filters button[data-filter="all"]', { en: 'All', ja: 'すべて' }],
      ['.filters button[data-filter="nx"]', { en: 'Intelligent Mfg', ja: 'スマート製造' }],
      ['.filters button[data-filter="web"]', { en: '3D Visualization', ja: '3Dビジュアライゼーション' }],
      ['.listing .gallery article:nth-child(1) h3', { en: 'Nozzle Turn-Mill Automated CAM', ja: '導噴ノズル複合旋削・フライス自動CAM' }],
      ['.listing .gallery article:nth-child(1) p', {
        en: 'Recognize milled flats, center bores, and grooves from STEP geometry; follow the AI Agent creating turn-mill operations in NX and simulating material removal.',
        ja: 'STEP モデルからフライス平面・中心穴・環状溝を認識し、AI Agent が NX 上で複合加工工程を生成して材料除去をシミュレーションします。'
      }],
      ['.listing .gallery article:nth-child(2) h3', { en: 'Aero Casing Intelligent Turning CAM', ja: '航空ケーシング知能旋削プログラミング' }],
      ['.listing .gallery article:nth-child(2) p', {
        en: 'Trace internal/external annular grooves along real casing sections, switch flange variants, and inspect turning, drilling, and slot milling.',
        ja: '実ケーシング断面に沿って内外周の環状溝を追跡し、フランジ加工バリアントを切り替えて旋削・穴あけ・溝加工を検証します。'
      }],
      ['.listing .gallery article:nth-child(3) h3', { en: 'Twin-Spool Turbofan Engine', ja: '2軸ターボファンエンジン' }],
      ['.listing .gallery article:nth-child(3) p', {
        en: 'Rotate, section, or explode a twin-spool turbofan. Follow airflow streams through the fan, compressors, combustor, and turbines.',
        ja: 'ターボファンエンジンを回転・断面カット・分解。気流に沿ってファン・圧縮機・燃焼器・タービンの役割を観察できます。'
      }],
      ['.listing .gallery article:nth-child(4) h3', { en: 'JXUST · Nanchang Campus', ja: '江西理工大学・南昌キャンパス' }],
      ['.listing .gallery article:nth-child(4) p', {
        en: 'Explore 27 landmarks across the 3D campus, plan routes, and walk along guided arrows toward Lianxin Lake.',
        ja: '3Dキャンパス内の27拠点を探索し、ルート検索や路面ガイドに沿ったウォークスルーを体験できます。'
      }],
      ['.groove-copy .kicker', { en: 'CASE STUDY / AERO CASING', ja: '研究事例 / 航空ケーシング' }],
      ['#groove-title', { en: 'How Is an External Groove Recognized?', ja: '外周環状溝はどのように認識されるか？' }],
      ['.groove-copy > p:first-of-type', {
        en: 'Sliced along the casing axis, the outer profile drops inward and rises back out. Click each wall, bottom, or the adjacent step counterexample to see how topological adjacency separates grooves from steps.',
        ja: 'ケーシング軸に沿って断面をとると、外周輪郭は一度内側に凹んでから再び立ち上がります。溝壁・溝底・隣接段差（反例）をクリックし、位相隣接による識別を確認してください。'
      }],
      ['.groove-switch button[data-surface="230"]', { en: 'Left Wall #230', ja: '左溝壁 #230' }],
      ['.groove-switch button[data-surface="231"]', { en: 'Bottom #231', ja: '溝底 #231' }],
      ['.groove-switch button[data-surface="232"]', { en: 'Right Wall #232', ja: '右溝壁 #232' }],
      ['.groove-switch button[data-surface="step"]', { en: 'Adjacent Step (Counterexample)', ja: '隣接段差（反例）' }],
      ['.groove-links a:nth-child(1)', { en: 'Inspect Recognition Basis ↗', ja: '認識根拠を見る ↗' }],
      ['.groove-links a:nth-child(2)', { en: 'Trace Schematic Toolpath ↗', ja: 'ツールパスを追跡 ↗' }],
      ['.groove-sheet g[data-surface="step"] text', { en: 'Step / Profile', ja: '段差/外周' }],
      ['#stack-title', { en: 'Engineering Software & Tools', ja: '工程ソフトウェアとツール' }],
      ['.platform-band .platform-lead', {
        en: 'These interactive 3D workbenches build upon deployed NX engineering software—from native B‑Rep labeling and rule-based recognition to process databases and NX MCP protocols.',
        ja: 'これらの3D作業台は実際の NX 開発ソフトウェア群（B‑Rep ラベラー、ルール認識、工芸・工具DB、NX MCP プロトコル層）を基盤としています。'
      }],
      ['.platform-band .module-card:nth-child(1) h3', { en: 'Feature Recognition & Process DBs', ja: '特徴認識と工芸知識データベース' }],
      ['.platform-band .module-card:nth-child(1) p', {
        en: 'Covers nozzle turn-mill and casing turning recognition with isolated feature DBs, cutter importers, equipment/parameter tables, conflict resolution, and standalone installers.',
        ja: '導噴複合加工とケーシング旋削の特徴認識に対応。特徴DB分離、工具インポータ、設備・切削条件DB、競合解消、独立インストーラを完備。'
      }],
      ['.platform-band .module-card:nth-child(2) h3', { en: 'B-Rep Labeling to Agentic CAM Loop', ja: 'データ注釈から Agent 自動CAMへの閉ループ' }],
      ['.platform-band .module-card:nth-child(2) p', {
        en: 'Combines our native NX feature labeler for ML datasets with NX MCP tools exposing CSYS, geometry selection, and CAM operation trees to AI Agents.',
        ja: 'NX内蔵特徴ラベラーによる学習データ構築と、加工座標系・形状選択・CAM工程ツリーを公開する NX MCP を統合し、自動プログラミングを実現。'
      }],
      ['.platform-band .module-card:nth-child(3) .module-badge', { en: 'Live · Notes & Geo Lab', ja: '公開中 · ノート＆幾何ラボ' }],
      ['.platform-band .module-card:nth-child(3) h3', { en: 'Research Notes & Interactive Lab', ja: '研究ノート＆インタラクティブ実験室' }],
      ['.platform-band .module-card:nth-child(3) p', {
        en: 'Read technical notes on STEP-to-CAM pipelines and VF2-H indexing, or test AAG conflict resolution and local STL/OBJ slicing directly in the Geometry Lab.',
        ja: 'STEP断面から工程ツリーへの変換ノートや VF2-H 割出解説に加え、AAG 競合裁定サンドボックスとローカル STL/OBJ 断面ビューアを利用できます。'
      }],
      ['.platform-band .module-card:nth-child(3) .module-foot a:nth-child(1)', { en: 'Research Notes ↗', ja: '研究ノート ↗' }],
      ['.platform-band .module-card:nth-child(3) .module-foot a:nth-child(2)', { en: 'Geometry Lab ↗', ja: '幾何ラボ ↗' }],
      ['.campus-feature h2', { en: 'See the Campus from a New Angle', ja: '新しい視点からキャンパスを歩く' }],
      ['.campus-feature .actions a:nth-child(1)', { en: 'Walk from North Gate', ja: '北門から散策' }],
      ['.campus-feature .actions a:nth-child(2)', { en: 'Aerial Tour', ja: 'フライトツアー' }]
    ],

    'about-page': [
      ['.bio > p:nth-of-type(1)', {
        en: 'I am a graduate student at Northeastern University majoring in Software Engineering and Mechatronics Engineering. My research starts from one question: given an aero-engine component, can an AI agent understand its 3D geometry and complete CAM programming autonomously?',
        ja: 'Northeastern University（東北大学）大学院にてソフトウェア工学およびメカトロニクス工学を専攻しています。私の研究は「航空エンジン部品が与えられたとき、AIエージェントは自ら幾何構造を理解して加工プログラムを作成できるか？」という問いから出発しています。'
      }],
      ['.bio > p:nth-of-type(2)', {
        en: 'I integrated existing AI Agents, geometric recognition algorithms, and custom-designed NX MCP tools into a working automated CAM pipeline. Taking an annular groove on an aero casing as an example, the system identifies groove floor and walls from cross-sections and adjacent surfaces, plans turning operations, and invokes Siemens NX via NX MCP to build and verify toolpaths.',
        ja: '既存の AI Agent、幾何特徴認識アルゴリズム、独自設計した NX MCP ツール群を統合し、自動プログラミングシステムを構築しました。例えばケーシングの外周溝では、断面と隣接曲面から溝底と溝壁を認識し、AI Agent が旋削工程を計画して NX MCP 経由で Siemens NX を呼び出し、ツールパスを生成・検証します。'
      }],
      ['.bio > p:nth-of-type(3) a', { en: 'Trace this groove machining workflow ↗', ja: 'この環状溝の加工プロセスを追跡する ↗' }],
      ['.bio .actions a:nth-child(1)', { en: 'Browse Projects', ja: '作品を見る' }],
      ['.bio .actions a:nth-child(2)', { en: 'Contact Me', ja: 'お問い合わせ' }],
      ['#skills .section-head h2', { en: 'Engineering Practice', ja: '研究分野とエンジニアリング実践' }],
      ['#skills .skill:nth-child(2) div', { en: 'Machine Learning & Computational Geometry', ja: '機械学習と計算幾何学' }],
      ['#skills .skill:nth-child(2) p', {
        en: 'Extract topological adjacency from B‑Rep faces, edges, and cross-sections, combining ML classification, VF2-H graph matching, and concavity verification.',
        ja: '曲面・境界エッジ・断面曲線から幾何関係を抽出し、機械学習・VF2-H グラフ照合・位相検証を組み合わせて加工特徴を認識します。'
      }],
      ['#skills .skill:nth-child(3) div', { en: 'AI Agents for CAM Process Planning', ja: '加工プログラミングにおける AI Agent 応用' }],
      ['#skills .skill:nth-child(3) p', {
        en: 'Drive AI Agents to interpret recognized features, sequence machining operations, and adapt parameters based on live feedback from Siemens NX.',
        ja: 'AI Agent が認識結果を読み取って加工順序を設計し、Siemens NX からのフィードバックに応じて後続操作を動的に調整します。'
      }],
      ['#skills .skill:nth-child(4) div', { en: 'Siemens NX MCP Development', ja: 'Siemens NX MCP ツール開発' }],
      ['#skills .skill:nth-child(4) p', {
        en: 'Encapsulate NX model inspection, CSYS setup, face selection, and CAM operation creation into standardized Model Context Protocol tools.',
        ja: 'Siemens NX のモデル読取、座標系設定、幾何選択、CAM 操作を AI Agent が呼び出し可能な標準 MCP ツールとして実装。'
      }],
      ['#skills .skill:nth-child(5) div', { en: 'Intelligent Manufacturing & Automated CAM', ja: 'スマート製造と自動CAMシステム' }],
      ['#skills .skill:nth-child(5) p', {
        en: 'Bridge feature recognition directly into executable NC operations, linking toolpath generation, material removal simulation, and inspection.',
        ja: '特徴認識結果を加工プログラムへ直結し、ツールパス生成・材料除去シミュレーション・結果検証を連動させます。'
      }],
      ['#skills .skill:nth-child(6) div', { en: 'CAD/CAM Software Delivery', ja: 'エンジニアリングソフトウェア開発・製品化' }],
      ['#skills .skill:nth-child(6) p', {
        en: 'Develop full desktop plugins in C#, .NET Framework, NX Open, and Block UI Styler—covering feature/cutter/equipment DBs, native 3D labelers, and installers.',
        ja: 'C#、.NET Framework、NX Open、Block UI Styler を用い、特徴・工具・設備DB、NX内蔵3Dラベラー、インストーラ構築まで一貫して開発。'
      }],
      ['#contact h2', { en: 'Get in Touch', ja: 'お問い合わせ' }],
      ['#contact > div:first-child > p', {
        en: 'Reach out anytime to discuss intelligent manufacturing, machine learning, NX MCP, or engineering collaboration.',
        ja: 'スマート製造、機械学習、NX MCP、共同研究に関するご連絡をお待ちしております。'
      }]
    ],

    'jixia-page': [
      ['#labTitle', { en: 'Aero Casing Intelligent Turning CAM', ja: '航空ケーシング知能旋削CAM' }],
      ['.disclose', { en: 'Research Demo · Sample Data', ja: '研究デモ · サンプルデータ' }],
      ['#returnEngine', { en: 'Engine', ja: 'エンジン' }],
      ['#switch', { en: 'Switch to Nozzle', ja: '導噴へ切替' }],
      ['#shareStep', { en: 'Copy Link', ja: 'リンク複製' }],
      ['#jixia-brief-title', { en: 'Aero Casing: From Cross-Section Topology to NX MCP CAM', ja: '航空ケーシング：断面トポロジーから NX MCP 自動CAMへ' }],
      ['#brief .brief-head .kicker', { en: 'RESEARCH BRIEF · 30-SEC SUMMARY', ja: 'RESEARCH BRIEF · 30秒サマリー' }],
      ['#brief .trace-actions a:nth-child(1)', { en: 'Locate #231 Recognition Basis ↗', ja: '外周溝 #231 の認識根拠 ↗' }],
      ['#brief .trace-actions a:nth-child(2)', { en: 'Inspect MCP Payload ↗', ja: 'MCP リクエストを確認 ↗' }],
      ['#brief .trace-actions a:nth-child(3)', { en: 'Trace Schematic Toolpath ↗', ja: 'ツールパスを追跡 ↗' }],
      ['#brief .brief-item:nth-child(1) h3', { en: '1 · Research Question', ja: '1 · 研究課題' }],
      ['#brief .brief-item:nth-child(1) p', {
        en: 'Casing profiles mix multi-level steps and nested grooves with asymmetric walls (#230 is 23 mm deep, #232 rises 12.47 mm). How can local adjacency reliably separate grooves from steps and drive automated NX turning?',
        ja: 'ケーシング断面には多段ステップと左右非対称な環状溝（#230 深さ 23 mm、#232 高さ 12.47 mm）が混在します。局所隣接位相から溝と段差を確実に識別し、自動旋削工程へつなぐにはどうすべきか？'
      }],
      ['#brief .brief-item:nth-child(2) h3', { en: '2 · My Engineering Work', ja: '2 · 私の開発・研究内容' }],
      ['#brief .brief-item:nth-child(2) p', {
        en: 'Built Casing Turning Recognition System V1.0 in C#/NXOpen with isolated feature DBs, 3-point local scoping, and teach-mode groove boundaries; designed NX MCP tools so AI Agents build CSYS and CAM trees.',
        ja: 'C#/NXOpen でケーシング旋削特徴認識システム V1.0 を開発（独立特徴DB分離、3点局所認識、ティーチング駆動境界）。さらに NX MCP を設計し AI Agent による工程ツリー構築を実現。'
      }],
      ['#brief .brief-item:nth-child(3) h3', { en: '3 · Verifiable Foundation', ja: '3 · 検証可能な実装基盤' }],
      ['#brief .brief-item:nth-child(3) p', {
        en: 'Verified inside real Siemens NX with cutter/equipment/parameter DBs, and a standalone installer; web bench traces all 134 STEP faces.',
        ja: '実 NX 環境にて工具・設備・切削条件DB連携、インストーラを整備済み。Web作業台では134面の STEP 原型を追跡可能。'
      }],
      ['#brief .brief-item:nth-child(4) h3', { en: '4 · Web Demo Scope', ja: '4 · Webデモの境界条件' }],
      ['#brief .brief-item:nth-child(4) p', {
        en: 'The browser workbench does not connect to a live NX session; base geometry comes from the casing STEP model, while training curves, MCP receipts, and cutting animations illustrate the workflow.',
        ja: 'ブラウザ作業台は実 NX セッションへ直接接続しません。形状は STEP モデル由来であり、学習曲線・MCP 応答・切削アニメーションは研究フローを示す可視化表現です。'
      }],
      ['#brief .trace-table th:nth-child(1)', { en: 'Faces / Feature', ja: '面番号 / 特徴' }],
      ['#brief .trace-table th:nth-child(2)', { en: 'Topological Basis', ja: 'トポロジー認識根拠' }],
      ['#brief .trace-table th:nth-child(3)', { en: 'Desensitized NX MCP Call', ja: 'NX MCP ツール呼び出し（例）' }],
      ['#brief .trace-table th:nth-child(4)', { en: 'NX CAM Operation Node', ja: '対応 NX 工程ツリーノード' }],
      ['#tabs [data-tab="brief"]', { en: 'Progress', ja: '進行' }],
      ['#tabs [data-tab="feature"]', { en: 'Features', ja: '特徴' }],
      ['#tabs [data-tab="mcp"]', { en: 'MCP', ja: 'MCP' }],
      ['#tabs [data-tab="tree"]', { en: 'CAM Tree', ja: '工程木' }],
      ['#brief .face-item:nth-child(1)', { en: ' Left Wall', ja: ' 左溝壁' }],
      ['#brief .face-item:nth-child(2)', { en: ' Bottom (32 mm)', ja: ' 溝底 (32 mm)' }],
      ['#brief .face-item:nth-child(3)', { en: ' Right Wall', ja: ' 右溝壁' }],
      ['#brief .trace-table tbody td:nth-child(2)', {
        en: 'Outer profile drops 23 mm inward then rises 12.47 mm outward; dual walls + cylindrical bottom form a closed external groove distinct from a single-sided step.',
        ja: '外周輪郭が軸側へ 23 mm 凹んだ後に 12.47 mm 立ち上がる構造。両側溝壁と円筒底面が閉じた外周溝を構成し、片側のみの隣接段差と明確に区別。'
      }],
      ['#brief .trace-table tbody td:nth-child(3)', {
        en: ' (passing groove width, depth, drive boundaries & cutter ID)',
        ja: '（溝幅・深さ・駆動境界・工具DB番号を渡す）'
      }],
      ['#brief .trace-table tbody td:nth-child(4)', {
        en: 'OD grooving rough/finish & teach drive boundary',
        ja: '外径溝入れ荒・仕上およびティーチング駆動境界'
      }]
    ],

    'daopen-page': [
      ['#labTitle', { en: 'Nozzle Turn-Mill Automated CAM', ja: '導噴ノズル複合旋削・フライス自動CAM' }],
      ['.disclose', { en: 'Research Demo · Sample Data', ja: '研究デモ · サンプルデータ' }],
      ['#returnEngine', { en: 'Engine', ja: 'エンジン' }],
      ['#switch', { en: 'Switch to Casing', ja: 'ケーシングへ切替' }],
      ['#shareStep', { en: 'Copy Link', ja: 'リンク複製' }],
      ['#daopen-brief-title', { en: 'Nozzle Component: Turn-Mill Recognition & Agentic CAM', ja: '導噴ノズル：複合特徴認識と Agent 自動CAM閉ループ' }],
      ['#brief .brief-head .kicker', { en: 'RESEARCH BRIEF · 30-SEC SUMMARY', ja: 'RESEARCH BRIEF · 30秒サマリー' }],
      ['#brief .trace-actions a:nth-child(1)', { en: 'Locate Milled Flat #131 ↗', ja: 'フライス平面 #131 を表示 ↗' }],
      ['#brief .trace-actions a:nth-child(2)', { en: 'Inspect MCP Tool Calls ↗', ja: 'MCP 呼び出しを確認 ↗' }],
      ['#brief .trace-actions a:nth-child(3)', { en: 'View NX Operation Tree ↗', ja: 'NX 工程ツリーを見る ↗' }],
      ['#brief .brief-item:nth-child(1) h3', { en: '1 · Research Question', ja: '1 · 研究課題' }],
      ['#brief .brief-item:nth-child(1) p', {
        en: 'A nozzle combines turning surfaces with four 90°-indexed planar flats, blind holes, threads, and swirl slots. How do we group isomorphic flats in recognition yet split them into four indexed passes in CAM?',
        ja: '導噴ノズルは旋削面に加え、周方向90°配置の4平面・止まり穴・ねじ・スワール溝を持ちます。同型平面をグループ認識しつつ、工程設計で4回の割出走刀へどう分割するか？'
      }],
      ['#brief .brief-item:nth-child(2) h3', { en: '2 · My Engineering Work', ja: '2 · 私の開発・研究内容' }],
      ['#brief .brief-item:nth-child(2) p', {
        en: 'Independently built Turn-Mill Feature Recognition Software V1.0 (VF2-H & rule configs, conflict arbitration, Block UI, feature/machine/cutter DBs, installer) plus the NX 3D Labeler and NX MCP layer.',
        ja: '複合加工特徴認識ソフト V1.0（VF2-H・ルール設定、競合裁定、Block UI、特徴/設備/工具DB、インストーラ）を独力開発し、NX 特徴ラベラーと NX MCP 層を構築。'
      }],
      ['#brief .brief-item:nth-child(3) h3', { en: '3 · Verifiable Foundation', ja: '3 · 検証可能な実装基盤' }],
      ['#brief .brief-item:nth-child(3) p', {
        en: 'Covers turning (end, groove, bore, thread, profile) and milling (hole, slot, boss, step, pocket, contour, flat) with JSON process export and B‑Rep ML dataset tooling.',
        ja: '旋削（端面・溝・穴・ねじ・内外形）とフライス（穴・溝・ボス・段差・ポケット・平面）を網羅し、JSON 工芸出力・MLデータ構築基盤を完備。'
      }],
      ['#brief .brief-item:nth-child(4) h3', { en: '4 · Web Demo Scope', ja: '4 · Webデモの境界条件' }],
      ['#brief .brief-item:nth-child(4) p', {
        en: '3D tessellation is extracted directly from the nozzle STEP solid; the web view runs offline from NX, presenting schematic training curves, MCP payloads, and cutting simulation.',
        ja: '3Dメッシュは導噴 STEP ソリッドから抽出。Web画面は実 NX プロセスとは切り離され、学習曲線・MCP 通信・切削シミュレーションを分かりやすく可視化しています。'
      }],
      ['#brief .trace-table th:nth-child(1)', { en: 'Grouped Face IDs', ja: 'グループ面番号' }],
      ['#brief .trace-table th:nth-child(2)', { en: 'Spatial & Topological Basis', ja: '空間配置とトポロジー根拠' }],
      ['#brief .trace-table th:nth-child(3)', { en: 'Desensitized NX MCP Call', ja: 'NX MCP ツール呼び出し（例）' }],
      ['#brief .trace-table th:nth-child(4)', { en: '4-Pass Indexed Operations', ja: '対応する4回割出走刀 / 工程ツリー' }],
      ['#tabs [data-tab="brief"]', { en: 'Progress', ja: '進行' }],
      ['#tabs [data-tab="feature"]', { en: 'Features', ja: '特徴' }],
      ['#tabs [data-tab="mcp"]', { en: 'MCP', ja: 'MCP' }],
      ['#tabs [data-tab="tree"]', { en: 'CAM Tree', ja: '工程木' }],
      ['#brief .trace-table tbody td:nth-child(2)', {
        en: 'Four planar flats are uniformly indexed at 90° around the axis with arc transitions; grouped as one family in recognition, then split by index angle into 4 passes.',
        ja: '4箇所の独立フライス平面が周方向 90° 等間隔で配置され円弧面と接続。特徴認識では同族グループ化し、加工時は割出角ごとに4工程へ分割。'
      }],
      ['#brief .trace-table tbody td:nth-child(3)', {
        en: ' × 4 (binding each face normal, stock allowance & template cutter)',
        ja: ' × 4（各面の法線・仕上げ代・テンプレート工具をバインド）'
      }]
    ],

    'engine-page': [
      ['.lab-title h1', { en: 'Twin-Spool Turbofan Engine', ja: '2軸ターボファンエンジン' }],
      ['#whole span', { en: 'Whole', ja: '外観' }],
      ['#cut span', { en: 'Section', ja: '断面' }],
      ['#explode span', { en: 'Explode', ja: '分解' }],
      ['#guide span', { en: 'Guide', ja: '操作説明' }],
      ['.status-row h2', { en: 'Engine Control', ja: '運転制御' }]
    ]
  };

  // Cache original Chinese content before any mutation so returning to 'zh' is 100% lossless
  const textSlotCache = new WeakMap();

  function setSmartText(el, newText) {
    if (!el) return;
    // If element has element children (like <svg> icon), wrap/replace only direct non-empty text nodes
    const hasElementChildren = [...el.childNodes].some(n => n.nodeType === 1 && n.tagName !== 'BR');
    if (!hasElementChildren) {
      if (!textSlotCache.has(el)) textSlotCache.set(el, { mode: 'html', orig: el.innerHTML });
      if (newText === null) el.innerHTML = textSlotCache.get(el).orig;
      else el.textContent = newText;
      return;
    }
    if (!textSlotCache.has(el)) {
      const textNodes = [...el.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim().length > 0);
      if (textNodes.length === 0) return;
      const targetNode = textNodes[textNodes.length - 1];
      const leadingSpace = /^\s/.test(targetNode.nodeValue) ? ' ' : '';
      textSlotCache.set(el, { mode: 'node', node: targetNode, orig: targetNode.nodeValue, pad: leadingSpace });
    }
    const entry = textSlotCache.get(el);
    if (entry.mode === 'node') {
      entry.node.nodeValue = newText === null ? entry.orig : entry.pad + newText;
    }
  }

  function detectInitialLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && SUPPORTED.includes(q)) return q;
    try {
      const saved = localStorage.getItem('lv-lang');
      if (saved && SUPPORTED.includes(saved)) return saved;
    } catch {}
    return 'zh';
  }

  function mountSwitcher() {
    if (document.querySelector('.lang-switch')) return;
    const host = document.querySelector('.header-actions') || document.querySelector('header .tools');
    if (!host) return;
    const box = document.createElement('div');
    box.className = 'lang-switch';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', '选择语言 / Language / 言語');
    box.innerHTML = `
      <button type="button" data-lang-btn="zh" aria-pressed="true" title="中文">中</button>
      <button type="button" data-lang-btn="en" aria-pressed="false" title="English">EN</button>
      <button type="button" data-lang-btn="ja" aria-pressed="false" title="日本語">日</button>
    `;
    host.insertBefore(box, host.firstChild);
    box.querySelectorAll('[data-lang-btn]').forEach(btn => {
      btn.onclick = () => applyLanguage(btn.dataset.langBtn, true);
    });
  }

  function applyLanguage(lang, persist = false) {
    if (!SUPPORTED.includes(lang)) lang = 'zh';
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = HTML_LANG[lang];

    if (persist) {
      try { localStorage.setItem('lv-lang', lang); } catch {}
      if (location.protocol !== 'file:') {
        const u = new URL(location.href);
        if (lang === 'zh') u.searchParams.delete('lang');
        else u.searchParams.set('lang', lang);
        history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      }
    }

    document.querySelectorAll('[data-lang-btn]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.langBtn === lang));
    });

    // 1. Update document title
    for (const [cls, map] of Object.entries(TITLES)) {
      if (document.body.classList.contains(cls)) {
        document.title = map[lang] || map.zh;
        break;
      }
    }
    if (document.body.hasAttribute('data-light')) {
      const campusTitles = {
        zh: '江西理工大学 · 南昌校区 | 校园数字孪生',
        en: 'JXUST · Nanchang Campus | 3D Digital Twin',
        ja: '江西理工大学・南昌キャンパス | 3Dデジタルツイン'
      };
      document.title = campusTitles[lang];
      setSmartText(document.querySelector('.home-link span'), lang === 'zh' ? null : (lang === 'en' ? 'Home' : 'ホーム'));
      setSmartText(document.querySelector('header .brand h1'), lang === 'zh' ? null : (lang === 'en' ? 'Nanchang Campus' : '南昌キャンパス'));
      setSmartText(document.querySelector('header .brand p'), lang === 'zh' ? null : (lang === 'en' ? '3D Digital Twin' : 'キャンパス・デジタルツイン'));
    }

    // 2. Update nav bar items in exact order (7 items)
    const navLinks = [...document.querySelectorAll('#navigation a')];
    if (navLinks.length === 7) {
      navLinks.forEach((a, idx) => {
        setSmartText(a, lang === 'zh' ? null : NAV_LABELS[lang][idx]);
      });
    }

    // 3. Apply data-i18n and data-i18n-html attributes
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const val = lang === 'zh' ? null : DICT[lang]?.[key];
      if (lang === 'zh' || val !== undefined) setSmartText(el, val ?? null);
    });
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.dataset.i18nHtml;
      if (!el.dataset.origHtml) el.dataset.origHtml = el.innerHTML;
      if (lang === 'zh') el.innerHTML = el.dataset.origHtml;
      else if (DICT[lang]?.[key]) el.innerHTML = DICT[lang][key];
    });

    // 4. Apply shared chrome & page-specific selector translations
    for (const [sel, map] of SHARED_SELECTORS) {
      if (!map) continue;
      document.querySelectorAll(sel).forEach(el => {
        setSmartText(el, lang === 'zh' ? null : map[lang]);
      });
    }
    for (const [cls, list] of Object.entries(PAGE_SELECTORS)) {
      if (!document.body.classList.contains(cls)) continue;
      for (const [sel, map] of list) {
        const el = document.querySelector(sel);
        if (el) setSmartText(el, lang === 'zh' ? null : map[lang]);
      }
    }

    window.dispatchEvent(new CustomEvent('lv-lang-change', { detail: { lang } }));
  }

  mountSwitcher();
  const initial = detectInitialLang();
  if (initial !== 'zh') applyLanguage(initial, false);
  else document.documentElement.dataset.lang = 'zh';
})();
