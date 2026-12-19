(()=>{
 const notesByLang={
  zh:{
   230:'#230 是左侧槽壁平面，从外侧锥面向内延伸 23 mm，与槽底 #231 形成凹入转折。',
   231:'#231 是外环槽底圆柱面，沿轴向宽 32 mm，两侧分别受 #230 与 #232 约束——单看这一段圆柱面无法与普通外圆区分，必须结合双侧槽壁邻接关系判定。',
   232:'#232 是右侧槽壁平面，从槽底向外抬升约 12.47 mm，即使左右槽壁高度不等，轮廓依然构成“先降后升”的完整外环槽。',
   step:'【反例：相邻台阶/过渡轮廓】外轮廓仅发生单侧径向变化，缺少另一侧回升的槽壁约束。算法通过拓扑邻接与凹凸方向校验，将其归类为外圆/台阶而非环槽，避免候选特征冲突。'
  },
  en:{
   230:'#230 is the left groove-wall plane, dropping 23 mm inward from the outer cone to form a concave corner with bottom #231.',
   231:'#231 is the cylindrical groove bottom (32 mm axial width) bounded by #230 and #232—viewed alone it looks like a plain outer cylinder, so dual-wall adjacency is essential.',
   232:'#232 is the right groove-wall plane rising ~12.47 mm outward. Despite asymmetric wall heights, the "drop-then-rise" topology still defines a complete external groove.',
   step:'[Counterexample: Adjacent Step] The outer profile changes radius on one side only without an opposing rising wall. Topological convexity rules classify it as a step/outer profile rather than a groove.'
  },
  ja:{
   230:'#230 は左側の溝壁平面で、外周テーパ面から内側に 23 mm 延び、溝底 #231 と凹コーナーを形成します。',
   231:'#231 は軸方向幅 32 mm の円筒溝底面で、両側を #230 と #232 に挟まれています。単体では通常の外周円筒と区別できないため、両側溝壁との隣接関係が不可欠です。',
   232:'#232 は右側の溝壁平面で、溝底から外側に約 12.47 mm 立ち上がります。左右の壁高さが非対称でも「下降して再上昇する」位相により外周溝と判定されます。',
   step:'【反例：隣接段差（ステップ）】外周輪郭が片側のみ径変化し、対向する立ち上がり壁がありません。凹凸隣接ルールにより環状溝ではなく段差／外周面として分類し、候補競合を防ぎます。'
  }
 };
 let currentId='231';
 const items=document.querySelectorAll('[data-surface]');
 function renderNote(){
  const lang=document.documentElement.dataset.lang||'zh';
  const dict=notesByLang[lang]||notesByLang.zh;
  const noteEl=document.querySelector('#surface-note');
  if(noteEl)noteEl.textContent=dict[currentId]||dict[231];
 }
 function select(id){
  currentId=id;
  for(const el of items)el.setAttribute('aria-pressed',String(el.dataset.surface===id));
  renderNote();
  const targetFace=id==='step'?'230':id;
  for(const a of document.querySelectorAll('.groove-links a')){
   const url=new URL(a.href);
   url.searchParams.set('face',targetFace);
   a.href=url.href;
  }
 }
 for(const item of items){
  item.onclick=()=>select(item.dataset.surface);
  if(item.tagName==='g')item.onkeydown=e=>{
   if(['Enter',' '].includes(e.key)){e.preventDefault();select(item.dataset.surface)}
  }
 }
 window.addEventListener('lv-lang-change',renderNote);
 renderNote();
})();
