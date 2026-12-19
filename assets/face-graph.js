/* Local attributed subgraphs over the published STEP face tables.
   Only type, adjacency, degree and meridian coordinates participate in matching. */
window.createFaceGraph = (faces, nozzle) => {
 const byId = new Map(faces.map(f=>[f.id,f]));
 const near = f => f.neighbors.map(id=>byId.get(id)).filter(Boolean);
 const plane=f=>f.type==='平面', cylinder=f=>f.type==='圆柱面';
 const matches=[];
 const candidates=faces.filter(nozzle?plane:cylinder);
 for(const f of candidates){
  const ns=near(f);
  if(nozzle){
   // Extend a plane through a degree-two blend to a common support and cone.
   for(const root of ns.filter(a=>cylinder(a)&&a.neighbors.length===2)){
    const base=ns.find(a=>a!==root&&cylinder(a)&&root.neighbors.includes(a.id));
    const cone=base&&ns.find(a=>a.type==='圆锥面'&&base.neighbors.includes(a.id));
    if(cone)matches.push({seed:f,group:[f,root],context:[base,cone]});
   }
  }else if(ns.length===2&&ns.every(plane)){
   const [a,b]=f.line, width=b[0]-a[0];
   const heights=ns.map(w=>Math.max(...w.line.map(p=>p[1]))-a[1]);
   // Positive axial travel corresponds to the outside on this ordered profile.
   if(width>0 && heights.every(h=>h>1e-6))
    matches.push({seed:f,group:[f,...ns],context:[],width,heights});
  }
 }
 const copy={
 zh:['曲面','子图','结果','铣平面','外环槽','平面连接两个相邻圆柱面，其中过渡面仅有两个邻面，基体与平面还共用一个圆锥邻面。','沿本例外轮廓正向检查圆柱槽底，两侧平面都必须向更大半径延伸。','不符合当前模板','相邻面','宽度','两侧高度','匹配','对照','查看工序','简化模板仅使用已公开的 STEP 属性，不含完整 NX 规则。','点选节点可在模型上定位。','平面','圆柱','圆锥','圆环'],
 en:['Face','Match','Result','Milled flat','Outer groove','A plane meets two adjacent cylinders. The blend has two neighbors. The support and plane share a cone.','Follow the outer profile in positive axial direction. Both planar walls must rise above the cylindrical floor.','Outside this template','Neighbors','Width','Wall heights','Matches','Contrast','Operation','Simplified template using published STEP attributes only.','Pick a node to locate its face.','Plane','Cylinder','Cone','Torus'],
 ja:['面','照合','結果','加工平面','外周溝','平面と接する二つの円筒面が隣接し、遷移面の隣接数は2。母面と平面は円錐面を共有。','外周を軸方向の正方向にたどり、両側の平面が円筒底面より高いことを確認。','テンプレート不一致','隣接面','幅','側壁高さ','一致','比較','工程へ','公開 STEP 属性のみを使った簡易照合です。','ノードを選択して面を表示。','平面','円筒','円錐','トーラス']
 };
 function inspect(id,step){
  const f=byId.get(id);
  if(!f)return null;
  const hit=matches.find(m=>m.group.includes(f));
  const adjacent=near(f);
  const core=hit?hit.group:[f];
  const shown=Array.from(new Set([f,...adjacent,...(step&&hit?[...core,...hit.context]:[])]));
  const highlight=step===0?[f,...adjacent]:step===1?shown:core;
  return {f,hit,shown,adjacent,ids:new Set(highlight.map(a=>a.id))};
 }
 function panel(id,step){
  const t=copy[document.documentElement.dataset.lang]||copy.zh;
  const {f,hit,shown,adjacent}=inspect(id,step);
  const kind=a=>({平面:t[16],圆柱面:t[17],圆锥面:t[18],圆环面:t[19]})[a.type]||a.type;
  const lang=document.documentElement.dataset.lang;
  const message=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  let reason=t[7];
  if(!hit&&nozzle&&plane(f)&&adjacent.filter(cylinder).length<2)
   reason+=message(' · 缺少两个相邻的圆柱面',' · Missing adjacent cylinder pair',' · 隣接する円筒面の組が不足');
  if(!hit&&!nozzle&&cylinder(f)&&adjacent.every(plane)&&adjacent.some(w=>Math.max(...w.line.map(p=>p[1]))<=f.line[0][1]))
   reason+=message(' · 至少一侧没有高出槽底',' · At least one wall fails to rise',' · 片側の壁に高さがありません');
  const labels=message(['过渡','基体','锥面'],['Blend','Base','Cone'],['遷移','母面','円錐']);
  const count=shown.length-1, large=count>6;
  const h=large?290:count>3?195:142,cy=h/2;
  const points=shown.map((a,i)=>{
   const theta=2*Math.PI*(i-1)/count+(count===2?0:-Math.PI/2);
   if(large&&i){
    const ring=[[41,24],[150,24],[259,24],[259,84],[259,205],[259,266],[150,266],[41,266],[41,205],[41,84]];
    return ring[i-1]||[150,75];
   }
   return i?[150+111*Math.cos(theta),cy+(cy-21)*Math.sin(theta)]:[150,cy];
  });
  let edges='',nodes='';
  shown.forEach((a,i)=>{
   const [x,y]=points[i];
   shown.slice(0,i).forEach((b,j)=>{
    if(!a.neighbors.includes(b.id))return;
    const [u,v]=points[j];
    edges+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" class="'+(step&&hit&&[a,b].every(o=>hit.group.includes(o)||hit.context.includes(o))?'bond':'')+'"/>';
   });
   const cls=i===0?'picked':step===0||step===1&&hit||step===2&&hit?.group.includes(a)?'matched':'';
   nodes+='<g role="button" tabindex="0" data-graph-face="'+a.id+'" class="'+cls+'" transform="translate('+x+' '+y+')"><rect x="-32" y="-18" width="64" height="36" rx="10"/><text y="-2">#'+a.id+'</text><text y="12">'+kind(a)+'</text></g>';
  });
  const buttons=matches.map(m=>'<button data-graph-face="'+m.seed.id+'" aria-pressed="'+(hit===m)+'">#'+m.seed.id+'</button>').join('');
  const detail=hit?(nozzle?[hit.group[1],...hit.context].map((a,i)=>labels[i]+' #'+a.id).join(' · '):t[9]+' '+hit.width+' mm · '+t[10]+' '+hit.heights.map(x=>+x.toFixed(2)).join(' / ')+' mm'):t[7];
  return '<div class="faceGraph"><div class="graphNav">'+t.slice(0,3).map((v,i)=>'<button data-graph-step="'+i+'" aria-pressed="'+(step===i)+'">0'+(i+1)+' '+v+'</button>').join('')+'</div>'+
   '<div class="graphTitle"><strong>#'+f.id+' · '+kind(f)+'</strong><span>'+f.area.toFixed(2)+' mm²</span></div>'+
   '<svg viewBox="0 0 300 '+h+'" aria-label="STEP AAG">'+edges+nodes+'</svg>'+
   '<div class="graphTip">'+t[15]+'</div><div class="graphFacts">'+
   (step===0?t[8]+' · '+adjacent.map(a=>'#'+a.id).join(' '):step===1?t[nozzle?5:6]:'<strong>'+(hit?t[nozzle?3:4]+' · '+hit.group.map(a=>'#'+a.id).join(' '):reason)+'</strong>')+
   (step&&hit?'<div>'+detail+'</div>':step===1?'<div>'+reason+'</div>':'')+'</div>'+
   '<div class="graphPick">'+t[11]+' '+matches.length+buttons+'<button data-graph-face="'+(nozzle?138:212)+'">'+t[12]+'</button></div>'+
   (hit?'<button class="outline" data-bind="4">'+t[13]+' ↗</button>':'')+'<small>'+t[14]+'</small></div>';
 }
 return {inspect,panel,matches,byId};
};
