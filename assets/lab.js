/* All events, geometry masks and readouts are derived from the same 75-second clock. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],bench=$('#bench');
const nozzle=bench.dataset.part==='daopen',part=nozzle?'导喷':'机匣',unit=nozzle?'NZ':'CS';
const getLL=()=>window.LV_LAB_I18N?.[document.documentElement.dataset.lang||'zh']||null;
const fTrans=f=>{const t=getLL()?.features?.[nozzle?'daopen':'jixia']?.[f.key];return t?{...f,name:t[0],op:t[1],tool:t[2],why:t[3],action:t[4]}:f};
const sType=t=>getLL()?.surfTypes?.[t]||t;
const phaseTrans=k=>{const d=getLL()?.phases?.[k];if(!d)return phases[k];const pName=getLL()?.partName?.[nozzle?'daopen':'jixia']||part;return [d[0],d[1],typeof d[2]==='function'?d[2](nozzle):d[2],typeof d[3]==='function'?d[3](k===0?pName:nozzle):d[3]]};
const paths={
 back:'M20 12H4m7-7-7 7 7 7',switch:'M3 7h17l-4-4m5 14H4l4 4',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-1.4 1-2 1.4-2 3m0 3v.2',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',fold:'M20 3H4v18h16ZM9 3v18m7-12-3 3 3 3',fan:'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M11 9Q1 7 10 3T15 7l-2 2m2 3q12-4 7 5t-9-2M9 12q-10 11-7-1t7 1m2 3q3 10-2 7t2-7',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',panel:'M3 4h18v16H3ZM14 4v16',cut:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5m9-5-9 5v10M1 20 23 4',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',focus:'M3 8V3h5m8 0h5v5m0 8v5h-5M3 16v5h5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 play:'M6 3l14 9-14 9Z',pause:'M7 4h2v16H7Zm8 0h2v16h-2Z',prev:'M5 5v14M19 5 8 12l11 7Z',next:'M19 5v14M5 5l11 7-11 7Z',rewind:'M4 10a8.5 8.5 0 1 1 2 8M4 4v6h6',close:'M6 6l12 12M6 18 18 6',
 arrow:'M5 12h14m-6-6 6 6-6 6',check:'M4 12l5 5L20 6',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
 chip:'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 code:'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18'
};
const icon=k=>'<svg class="icon i-'+k+'" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
$$('[data-glyph]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.glyph)));
const feat=[
 ['face','端面','#52e1ad','端面车削','端面车刀','环形平面与旋转轴垂直，内外两道圆边限定加工范围。','沿半径方向由外向内扫过前端面。'],
 ['outer','外圆','#ff995b','外轮廓车削','外圆车刀','截面上连续等径的轮廓段绕主轴回转，材料位于圆柱面内侧。','沿主轴进给，去除外壁上的余量。'],
 ['step','台阶','#ffce50','台阶加工','台阶车刀','相邻圆柱面的半径不同，中间的肩面形成台阶。','在肩部收刀，保留相邻定位面。'],
 ['groove','环槽','#b68aff','环槽加工','切槽刀','两侧槽壁与较小半径的槽底连续相接，构成内凹区间。','定位到槽壁之间，再沿槽底扫过。'],
 ['bore','内孔','#56a6ff','内孔加工','镗刀','圆柱内壁与零件主轴同轴，材料位于轮廓外侧。','从前端进入内孔，沿轴向加工内壁。']
];
if(nozzle){
 feat[0][5]='前端环形面垂直于轴线，边界分别接中心孔和外侧倒角。';
 feat[1][5]='前后两段外圆直径均为 15 mm。前段被四个铣平面截断，后段保留连续圆周。';
 feat[1][6]='从后端沿轴向车削至环槽边缘。';
 feat[2][5]='沿轴向，外径从 15 mm 过渡到 16.5 mm 和 18 mm。肩面和圆角连接相邻外圆。';
 feat[3][5]='直径 14 mm 的槽底连接两侧圆角。槽底的红色沿用 STEP 中的表面标记。';
 feat[4][5]='直径 4.4 mm 的中心孔经锥面和圆弧过渡到直径 12 mm 的内腔。';
 feat[4][6]='从后端大孔进入，沿轴向镗削内壁至圆弧过渡处。';
 feat.push(
 ['chamfer','倒角','#ff819d','倒角车削','倒角车刀','前端外缘和后端内外缘均为 45° 锥面，分别与端面、圆柱面相接。','沿前端斜面由外向内进给，形成倒角。'],
 ['flat','铣平面','#41e0d6','四面铣削','立铣刀','四个平面沿圆周相隔 90°，对边距离 13.2 mm。每个平面在根部接一段 R1 圆弧。','沿轴向铣出平面，退刀后工件转过 90°，依次加工四面。'])
}
const C=nozzle?null:window.caseCAD;
if(C)feat.splice(0,feat.length,...C.groups);
const cad=nozzle?window.nozzleSTEP:C;
const faceById=id=>cad?.faces.find(a=>a.id===id);
const regions=f=>cad?.faces.filter(a=>a.key===f.key)||[];
let selectedFace=null;
const graph=window.createFaceGraph(nozzle?cad.faces:C.data.faces,nozzle);
let graphStep=2;
function showGraph(id,step=graphStep){
 const a=graph.byId.get(id)||graph.matches[0].seed;
 const i=features.findIndex(f=>f.key===a.key);
 graphStep=step;
 selectedFace=a.id;
 locate(i,3);
 tab='aag';openSide();render();
}
const flatFaces=[[131,130],[150,151],[135,134],[133,132]];
const flatIndex=id=>flatFaces.findIndex(pair=>pair.includes(id));
const machineSeconds=nozzle?16:34;
const duration=nozzle?[1.5,1.8,1.3,1.8,2.3,1.3,6]:C.groups.map(g=>g[8]*machineSeconds/C.groups.reduce((a,b)=>a+b[8],0));
const opStart=duration.map((_,i)=>duration.slice(0,i).reduce((a,b)=>a+b,0));
function opTime(t){
 let i=n-1;
 while(i>0&&opStart[i]>t)i--;
 return i+clamp((t-opStart[i])/duration[i])
}
const pad=n=>String(n).padStart(2,'0'),features=feat.map(([key,name,color,op,tool,why,action],i)=>({key,name,color,op,tool,why,action,id:unit+'-'+pad(i+1),setup:nozzle?(i<6?'SETUP_01':'SETUP_02'):i<8?'TURN_01':'MILL_02',code:'OP'+pad(i+1)+'0'}));
const n=features.length;
const phases=[
 ['模型解析','CAD ASSEMBLY','整机拆解与独立零件','点选发动机部件，进入整机查看详情。拆解后将单独展示'+part+'案例。'],
 ['几何离散','GEOMETRY',nozzle?'从曲面到采样点':'从实体到截面轮廓',nozzle?'分离曲面，提取网格边界与采样点，保留面和边的邻接关系。':'剖开机匣，沿轴向截面依次采样，保留台阶与槽壁的转折。'],
 ['模型训练','MODEL TRAINING','用标注样本学习几何特征','相似特征逐渐聚集。训练完成后，将模型应用到未参与训练的零件。'],
 ['特征识别','INFERENCE','识别新零件上的加工区域','扫描新零件，将候选特征映射回实体，再用拓扑关系和几何规则校核。'],
 ['工艺规划','AI AGENT','从特征生成加工任务','Agent 汇总模型、毛坯和识别结果，为每项任务匹配工序与刀具。'],
 ['自动编程','NX MCP','在 NX CAM 中创建工序','Agent 通过 NX MCP 传递目标几何与加工任务，按回执更新工序树。'],
 ['加工仿真','MATERIAL REMOVAL','按工序去除毛坯余量','沿刀路回放加工，青色线条标出当前轨迹。'],
 ['结果检查','INSPECTION','对比设计与加工结果','叠加设计轮廓，核对加工区域。绿色表示已检查，红色表示待检查。']
];
const starts=nozzle?[0,9,17,26,35,43,54,70,75]:[0,6,11,18,24,29,36,70,75],middle=[.37,.68,.63,.82,.74,.72,.54,1];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const stageAt=t=>starts.slice(1).findIndex(k=>k>t);
const query=new URLSearchParams(location.search);
let time=0,playing=false,hero=true,pinned=-1,tab='',speed=1,exception=false,check='overlay',track='current',view=null,state=null,stamp='',last=0;
const phone=matchMedia('(max-width: 830px), (max-height: 525px)');
const byID=query.get('feature')||'',startID=features.findIndex(f=>f.key===byID.toLowerCase()||f.id===byID.toUpperCase());
// Only transfer numeric display state and known local case routes.
const carried=query.get('engine')||'';
const engineView=/^(whole|cut|explode)(~[-.0-9]+){11}$/.test(carried)&&carried.length<140?carried:'';
if(engineView)$('#switch').search=new URLSearchParams({engine:engineView});
function engineLink(hit){
 const args=new URLSearchParams({case:bench.dataset.part});
 if(C&&!C.extended)args.set('model','step');
 if(Number.isInteger(hit)){
  const split=clamp((state.u-.15)/.43);
  args.set('part',hit);args.set('split',Math.round(split*split*(3-2*split)*100))
 }else if(engineView)args.set('state',engineView);
 else args.set('view','explode');
 if(!hero){
  args.set('at',time.toFixed(3));
  if(state.active)args.set('feature',features[state.idx].key);
  if(state.faceId)args.set('face',state.faceId);
  if(tab)args.set('tab',tab);
  if(exception)args.set('retry','1');
  args.set('paths',track);args.set('check',check)
 }
 return siteDir('../../engine/')+'?'+args
}
function refreshEngineLinks(){
 const href=engineLink();
 for(const link of $$('a[href*="../../engine/"]'))link.setAttribute('href',href)
}
for(const event of ['pointerdown','click','contextmenu'])document.addEventListener(event,e=>{
 if(e.target.closest('a[href*="../../engine/"]'))refreshEngineLinks()
},true);
// A shared URL carries the current workbench selection, without the engine's camera or unrelated parameters.
const share=$('#shareStep');
let shareTimer;
share.onclick=async()=>{
 if(playing){playing=false;render()}
 const params=new URL(engineLink(),location.href).searchParams;
 const link=new URL(location.protocol==='file:'?'https://lvjunning.loc.cc/projects/'+bench.dataset.part+'/':location.href);
 link.search='';link.hash='';
 for(const key of ['model','at','feature','face','tab','retry','paths','check']){
  if(params.has(key))link.searchParams.set(key,params.get(key))
 }
 if(solo)link.searchParams.set('opReplay',solo.i+'~'+solo.r.toFixed(5));
 if(tab==='aag')link.searchParams.set('graph',graphStep);
 if(!hero)link.searchParams.set('stage',state.stage+1);
 if(view?.getCam){
  const [cy,cp,cz]=view.getCam();
  link.searchParams.set('cam',[cy.toFixed(3),cp.toFixed(3),cz.toFixed(3)].join('~'))
 }
 const curLang=document.documentElement.dataset.lang;
 if(curLang&&curLang!=='zh')link.searchParams.set('lang',curLang);
 const sh=getLL()?.share;
 try{
  await navigator.clipboard.writeText(link.href);
  share.textContent=sh?.copied||'已复制';clearTimeout(shareTimer);
  shareTimer=setTimeout(()=>share.textContent=getLL()?.share?.copy||'复制链接',2000)
 }catch{window.prompt(sh?.copy||'复制当前演示链接',link.href)}
};
function openPaper(){
 if(location.hash!=='#paper'&&location.hash!=='#section')return;
 $('#paper').open=true;
 requestAnimationFrame(()=>document.querySelector(location.hash==='#section'?'#section':'#paper')?.scrollIntoView())
}
window.addEventListener('hashchange',openPaper);
function visitModule(part){playing=false;location.assign(engineLink(part))}
// Local operation playback has its own normalized clock. The global film
// clock remains inside the selected operation, including its exit frame.
let solo=null;
const camText=()=>({
 en:['Replay op','Pause','Resume','Approach','Path','Retract','Complete','Traversed','Ahead','Agent plan','Input','Setup','Tool','Create operation','Inspect reply','Preview path','Sample workflow · no NX connection','Check the tool and the selected geometry before previewing the path.','Resolve ID conflict','Operation progress','Indexed path','Full demo'],
 ja:['工程再生','一時停止','再開','接近','軌跡','退避','完了','通過済','未通過','Agent 工程計画','入力','段取り','工具','工程を作成','応答を確認','軌跡を再生','NX に接続しないデモ','対象面と工具を確認してから軌跡を再生します。','ID重複を解消','工程進捗','割出軌跡','全体再生']
})[document.documentElement.dataset.lang]||['单工序回放','暂停','继续','进刀','走刀','退刀','完成','已走刀','待走刀','Agent 工艺方案','目标几何','装夹','刀具','创建工序','核对回执','回放刀路','示例流程 · 未连接 NX','核对目标曲面和刀具后，可查看调用回执并回放刀路。','处理编号冲突','工序进度','分度走刀','完整演示'];
function localMotion(i,r){
 const indexed=features[i].key==='flat'||C?.extra(features[i].key);
 const cut=indexed?r:clamp((r-.12)/.76);
 const lead=indexed?0:clamp((Math.abs(r-.5)-.38)/.12);
 return {cut,lead:lead*lead*(3-2*lead),label:r>=1?6:indexed?20:r<.12?3:r>.88?5:4}
}
function seekOp(i,r,run){
 const motion=localMotion(i,r);
 solo={i,r,...motion};
 hero=false;playing=run;pinned=-1;selectedFace=null;
 time=starts[6]+opStart[i]+Math.min(duration[i]-.001,duration[i]*motion.cut);
 render()
}
function startOp(i){
 track='current';tab='brief';closeSheets();view?.focus(i,null,6);
 seekOp(i,0,true)
}
function updateOp(s){
 const box=$('#opReview');
 box.hidden=s.stage!==6;
 if(box.hidden)return;
 const t=camText(),i=s.idx,progress=clamp(s.quantity-i);
 const r=solo?.r??(features[i].key==='flat'||C?.extra(features[i].key)?progress:.12+.76*progress);
 $('#opScrub').value=Math.round(r*1000);
 $('#opScrub').setAttribute('aria-label',t[19]);
 $('#opMeter').textContent=t[solo?.label??4]+' · '+Math.round(100*r)+'%';
 $('#opKey span').hidden=track==='off';
 $('#opKey span').textContent='━ '+t[7];
 $('#opKey i').textContent=track==='done'||track==='off'?'':'━ '+t[8];
 $('#opKey button').hidden=!solo;
 $('#opKey button').textContent=t[21];
 const label=solo&&solo.r<1?(playing?t[1]:t[2]):t[0];
 for(const b of $$('[data-solo]'))b.textContent=label;
}
function planPanel(s,f){
 const t=camText(),raw=features[s.idx],set=regions(raw);
 const name=a=>C?C.label(a):'#'+a.id;
 const target=s.faceId?name(faceById(s.faceId)):set.slice(0,4).map(name).join(' · ')+(set.length>4?' …':'');
 const rows=[[t[10],f.id+' / '+target,3],[t[11],f.setup+' · '+f.op,4],[t[12],f.tool,6],[t[13],'NX MCP → '+f.code,5]];
 return title(t[9],f.code)+'<div class="agentPlan">'+rows.map(([k,v,stage],j)=>
 '<button data-plan="'+stage+'"><b>'+pad(j+1)+'</b><span>'+k+'<strong>'+v+'</strong></span></button>').join('')+'</div>'+
 text(f.why)+text(f.action)+text(t[17])+'<button class="outline" data-bind="5">'+t[14]+' →</button>'+text(t[16])
}
function derive(){
 const stage=time>=75?7:stageAt(time),u=clamp((time-starts[stage])/(starts[stage+1]-starts[stage]));
 let q=stage===6?opTime(time-starts[6]):u*n,idx=clamp(Math.floor(q),0,n-1);
 if(solo&&stage===6){idx=solo.i;q=idx+Math.min(solo.cut,1-1e-8)}
 if(stage===0||stage===2||stage===7)idx=nozzle?6:3;
 if(stage===1)idx=nozzle?6:3;
 if(stage===4)idx=clamp(Math.floor((u-.24)/.76*n),0,n-1);
 if(pinned>=0)idx=pinned;
 const fail=exception&&stage===5&&Math.floor(q)===2&&q<2.62&&q>=2.16;
 const created=stage<5?0:stage>5?n:clamp(Math.floor(q+.16),0,n);
 const completed=stage<6?0:stage===7?n:solo?.r===1?idx+1:Math.floor(q);
 const pass=stage===6&&features[idx].key==='flat'?clamp(Math.floor((q-idx)*4),0,3):-1;
 const workFace=C&&stage===6?C.current(features[idx].key,clamp(q-idx)):null;
 return {lead:solo?.lead||0,time,stage,u,hero,idx,pass,playing,workFace,faceId:pinned>=0&&faceById(selectedFace)?.key===features[idx].key?selectedFace:null,active:pinned>=0,fail,created,completed,check,track,quantity:stage===6?(solo?.r===1?idx+1:q):completed,inspect:stage===7?Math.min(n,Math.floor(q*1.45)):0}
}
function moveStage(k,point=middle[k],i=-1){
 solo=null;hero=false;pinned=i;playing=false;time=starts[k]+point*(starts[k+1]-starts[k]);tab='';render()
}
function locate(i,k,point=.53){
 if(faceById(selectedFace)?.key!==features[i].key)selectedFace=null;
 if(C&&k===6){
  const a=C.byId(selectedFace)||C.byId(C.groups[i][7]);
  point=a.at
 }
 const which=flatIndex(selectedFace);
 if(k===6&&features[i].key==='flat'&&which>=0)point=(which+(selectedFace===flatFaces[which][0]?.36:.695))/4;
 const progress=k===6?(opStart[i]+duration[i]*point)/machineSeconds:k===4?.24+.76*(i+point)/n:k>=3&&k<=6?(i+point)/n:middle[k];
 moveStage(k,progress,i);
 if(C||selectedFace!==null)view?.focus(i,selectedFace,k)
}
function selectFeature(i,faceId=null){
 if(i<0||i>=n)return;
 if(tab==='aag'){
  const id=faceId??(C?C.groups[i][7]:features[i].key==='flat'?131:regions(features[i])[0]?.id);
  if(graph.byId.has(id))return showGraph(id);
 }
 selectedFace=faceId??C?.groups[i][7]??null;
 const k=hero||state.stage===0||state.stage===2?3:state.stage;
 if(k===3)locate(i,3);
 else if(k===1||k===7){playing=false;pinned=i}
 else locate(i,k);
 tab='feature';check=k===7?'after':check;openSide();view?.focus(i,selectedFace,k);render()
}
function setPressed(el,value){el.setAttribute('aria-pressed',String(value))}
const makeButton=(title,attr,active=false)=>'<button '+attr+' aria-pressed="'+active+'">'+title+'</button>';
const dot=f=>'<i class="dot" style="--dot:'+f.color+'"></i>';
const title=(label,value='')=>'<div class="readtitle">'+label+'<small>'+value+'</small></div>';
const text=t=>'<p class="descr">'+t+'</p>';
const ribbon=(a,b)=>'<div class="metric"><span>'+a+'</span><strong>'+b+'</strong></div>';
const jump=(title,k)=>'<button class="jump" data-jump="'+k+'">'+title+icon('arrow')+'</button>';
const infoBtn=(name,i)=>'<button class="outline" data-log="'+i+'">'+icon('code')+name+'</button>';
const stageList=$('#stepList');
function buildWorkbenchLists(){
 stageList.innerHTML=phases.map((_,i)=>{const p=phaseTrans(i);return '<button data-phase="'+i+'"><b>'+pad(i+1)+'</b><span>'+p[0]+'<small>'+p[1]+'</small></span>'+icon('check')+'</button>'}).join('');
 $('#legend').innerHTML=features.map((raw,i)=>{const f=fTrans(raw);return makeButton(dot(f)+f.name,'data-pick="'+i+'"')}).join('');
}
buildWorkbenchLists();
function arrayPlot(s){
 const u=getLL()?.ui;
 const key=features[s.idx].key,a=faceById(s.faceId)||C.pathGroups[key][0];
 const nodes=C.pathGroups[key].map((f,i)=>{
  const angle=(i+(key==='slot'?1/12:0))*2*Math.PI/C.pathGroups[key].length;
  const x=88+68*Math.sin(angle),y=88-68*Math.cos(angle),selected=f.id===a.id;
  return '<g tabindex="0" role="button" aria-label="'+C.label(f)+'" data-face="'+f.id+'" transform="translate('+x+' '+y+') rotate('+angle*180/Math.PI+')">'+
   '<circle r="9" fill="transparent"/>'+(key==='slot'?'<rect x="-9" y="-4" rx="4" width="18" height="8"':'<circle r="'+(selected?6:4.3)+'"')+' fill="'+(selected?'#fff':features[s.idx].color)+'"/></g>'
 }).join('');
 return '<svg id="arrayPlot" viewBox="0 0 176 176" aria-label="法兰孔槽分布图"><circle cx="88" cy="88" r="68" fill="none" stroke="#61809a" stroke-dasharray="2 4"/>'+nodes+
 '<text x="88" y="82">'+C.label(a)+'</text><text x="88" y="104">'+(u?.clickSwitchPos||'点击切换位置')+'</text></svg>'
}

function sectionPlot(s){
 const u=getLL()?.ui;
 const svgP=([x,r])=>[(x+766.458)*.43+12,(714-r)*.43+8].map(d=>d.toFixed(2)).join(' ');
 const fx=features[s.idx],hl=s.faceId;
 const lines=C.data.faces.map(a=>{
  const d='M'+a.line.map(svgP).join('L'),j=features.findIndex(f=>f.key===a.key),fj=fTrans(features[j]);
  return '<path d="'+d+'" role="button" tabindex="0" aria-label="曲面 '+a.id+'" data-face="'+a.id+'" data-pick="'+j+'" stroke="'+(a.id===hl?'white':features[j].color)+'" stroke-width="'+(a.id===hl?5:a.key===fx.key?3.2:1.6)+'"><title>#'+a.id+' · '+sType(a.type)+' / '+fj.name+'</title></path>'
 }).join('');
 return '<svg id="profile" viewBox="0 0 355 132" role="group" aria-label="机匣 STEP 轴向截面">'+
 '<path d="M'+C.data.faces.flatMap(a=>a.line.slice(0,-1).map(svgP)).join('L')+'Z" fill="#36485d95"/>'+lines+'<g id="nodes"></g>'+
 '<text x="11" y="126">−766.46</text><text x="175" y="126" text-anchor="middle">'+(u?.axialClick||'轴向 X / mm　·　点击截面')+'</text><text x="340" y="126">0</text></svg>'
}
function caseDetails(s,f){
 const u=getLL()?.ui;
 const set=regions(f),a=faceById(s.faceId)||faceById(C.groups[s.idx][7]);
 const link=h=>'<button data-face="'+h.id+'" aria-pressed="'+(h.id===a.id)+'" title="'+sType(h.type)+' · '+fTrans(features.find(g=>g.key===h.key)).name+'">'+C.label(h)+'</button>';
 const near=a.neighbors.map(faceById).filter(Boolean);
 const range=a.demo?'':ribbon(u?.axialRange||'轴向 X / mm',a.line[0][0].toFixed(2)+' → '+a.line.at(-1)[0].toFixed(2))+
 ribbon(u?.surfArea||'表面面积',a.area.toLocaleString('en-US',{maximumFractionDigits:3})+' mm²');
 return '<div class="cadInfo">'+title((a.demo?(u?.demoSurf||'新增示例 · '):(u?.stepSurf||'STEP 曲面 · '))+C.label(a),sType(a.type))+range+
 '<div class="faceList"><span>'+(a.demo?(u?.relPos||'关联位置'):(u?.adjFaces||'邻接面'))+'</span>'+near.map(link).join('')+'</div>'+
 '<div class="faceList">'+set.map(link).join('')+'</div></div>'
}
function variant(next){
 if(!C||next===(C.extended?'plus':'step'))return;
 const q=new URLSearchParams();q.set('model',next);
 if(engineView)q.set('engine',engineView);
 if(!hero){
  const i=state.idx<8?state.idx:0;
  q.set('stage',state.stage+1);
  if(state.active||state.stage===6){
   q.set('feature',features[i].key);
   if(state.faceId&&state.idx===i)q.set('face',state.faceId)
  }
 }
 location.search=q.toString()
}
if(C)for(const el of $$('[data-variant]'))setPressed(el,el.dataset.variant===(C.extended?'plus':'step'));
function updateMachine(s){
 const hud=$('#latheHUD');
 hud.hidden=s.stage!==6;
 if(hud.hidden)return;
 const hm=getLL()?.ui?.hudModes,hd=getLL()?.ui?.hudDepth||'深度　';
 const key=features[s.idx].key,move=C.point(key,clamp(s.quantity-s.idx)),a=move.a;
 const mode=a.demo?(move.u>.8?(hm?.shift||'换位'):move.u>(key==='slot'?.64:.49)?(hm?.retract||'退刀'):move.depth<0?(hm?.pos||'定位'):(hm?.cut||'切削')):(hm?.turn||'车削');
 hud.innerHTML='<b>'+C.label(a)+' · '+mode+'</b><span>X　'+move.xy[0].toFixed(2)+' mm</span>'+
 (a.demo?'<span>'+hd+Math.max(0,move.depth).toFixed(2)+' mm</span>':'<span>Ø　'+(move.xy[1]*2).toFixed(2)+' mm</span>')
}

function faceDetails(s,f){
 if(C)return caseDetails(s,f);
 if(!cad)return '';
 const u=getLL()?.ui;
 const set=regions(f),face=faceById(s.faceId);
 const link=a=>'<button data-face="'+a.id+'" aria-pressed="'+(a===face)+'" title="'+sType(a.type)+' · '+fTrans(features.find(x=>x.key===a.key)).name+'">#'+a.id+'</button>';
 return '<div class="cadInfo">'+title((u?.stepSurf||'STEP 曲面').replace(/ · $/,''),face?'#'+face.id+' · '+sType(face.type):(u?.facesCount?u.facesCount(set.length):set.length+' 个面'))+
 (face?ribbon(u?.surfArea||'曲面面积',face.area.toFixed(3)+' mm²'):'')+
 '<div class="faceList">'+set.map(link).join('')+'</div>'+
 (face?'<div class="faceList"><span>'+(u?.adjFaces||'邻接面')+'</span>'+face.neighbors.map(id=>link(faceById(id))).join('')+'</div>':'')+'</div>'
}
function featurePanel(s){
 const u=getLL()?.ui,raw=features[s.idx],f=fTrans(raw);
 const tBtns=u?.traceBtns?u.traceBtns(nozzle,C?.extra(f.key)):[[1,nozzle?'曲面与采样':C.extra(f.key)?'孔槽分布':'二维截面'],[3,'识别依据'],[4,'Agent 规划'],[5,'NX 工序'],[6,'查看刀路'],[7,'检查结果']];
 return title(u?.featTrack||'特征追踪',f.id)+'<h3>'+dot(f)+f.name+'</h3>'+
 (s.pass>=0?ribbon(u?'Active Flat':'当前平面',u?u.curPlane(flatFaces[s.pass][0],s.pass+1):'#'+flatFaces[s.pass][0]+' · 第 '+(s.pass+1)+' / 4 面'):'')+text(f.why)+ribbon(u?.relOp||'关联工序',f.op)+ribbon(u?.cutter||'刀具',f.tool)+text(f.action)+
 '<div class="jumpgrid">'+tBtns.map(([k,l])=>makeButton(l,'data-trace="'+k+'"',k===s.stage)).join('')+'</div>'+
 faceDetails(s,raw)+infoBtn(u?.jsonBtn||'识别结果 JSON',-1)+infoBtn(u?.mcpBtn||'MCP 请求与回执',s.idx)+
 '<button class="quiet" id="clearActive">'+(u?.backBrief||'返回阶段概览')+'</button>'
}
function jobList(s){
 const steps=getLL()?.ui?.jobs||['读取零件与坐标系','获取加工特征','比对毛坯与设计模型','建立加工任务','匹配工序与刀具','创建 NX CAM 操作','生成刀路','加工仿真与检查'];
 const ix=s.stage<4?0:s.stage===4?Math.min(4,Math.floor(s.u*13)):s.stage===5?5:s.stage===6?6:s.u<1?7:8;
 return '<ol class="jobs">'+steps.map((l,i)=>'<li class="'+(i<ix?'done':i===ix?'on':'')+'"><b>'+(i<ix?icon('check'):pad(i+1))+'</b>'+l+'</li>').join('')+'</ol>'
}
function treePanel(s){
 const u=getLL()?.ui,ts=u?.treeStatus;
 let inner='',last='';
 features.forEach((raw,i)=>{
  const f=fTrans(raw);
  if(f.setup!==last){last=f.setup;inner+='<div class="branch">'+last+'</div>'}
  const status=s.stage===7?(i<s.inspect?(ts?.checked||'已检查'):(ts?.pendingCheck||'待检查')):i<s.completed?(ts?.cutDone||'已加工'):i===s.idx&&s.stage===6?(ts?.cutting||'切削中'):i<s.created?(ts?.created||'已创建'):i===s.idx&&s.stage===5?(s.fail?(ts?.conflict||'冲突'):(ts?.creating||'创建中')):(ts?.planned||'计划');
  inner+='<button class="operation '+(s.idx===i?'hot':'')+'" data-op="'+i+'">'+dot(f)+f.op+'<small>'+status+'</small></button>'
 });
 return title('NX CAM · PROGRAM',s.created+' / '+n)+inner+text(u?.treeHint||'选择工序，定位到对应特征与刀路。')
}
function callSequence(s){
 const lang=document.documentElement.dataset.lang;
 const labels=lang==='en'?['Request','Conflict','Retry','Reply']:lang==='ja'?['要求','競合','再試行','応答']:['请求','冲突','重试','回执'];
 const retry=exception&&s.idx===2;
 const step=s.created>s.idx?3:s.stage!==5?-1:s.fail?1:retry&&s.u*n>=2.62?2:0;
 const buttons=[0,1,2,3].filter(i=>retry||i===0||i===3).map(i=>
  '<button data-call-step="'+i+'" aria-pressed="'+(step===i)+'">'+labels[i]+'</button>');
 return '<div class="callSequence">'+buttons.join('<span>→</span>')+'</div>';
}
function demoReply(f,retry){
 return {id:f.code,result:{status:'created',operationId:f.code+(retry?'_R1':''),feature:f.id,toolpath:'preview'}};
}
function receiptPanel(s){
 if(s.idx>=s.created)return '';
 const f=features[s.idx],t=camText(),reply=demoReply(f,exception&&s.idx===2);
 const r=reply.result;
 const verified=reply.id===f.code&&r.feature===f.id&&r.status==='created'&&r.toolpath==='preview';
 return '<div class="receipt">'+t[14]+' · '+r.operationId+'<strong>✓ '+r.feature+'  /  '+r.status+'  /  '+r.toolpath+'</strong></div>'+
  (verified?'<button class="outline" data-runop>'+t[15]+' →</button>':'')
}
function logPanel(s){
 const u=getLL()?.ui,ms=u?.mcpStatus;
 let row='',selected='';
 for(let i=0;i<n;i++){
  const f=fTrans(features[i]),current=i===s.idx&&s.stage===5,done=i<s.created;
  const status=done?(ms?.ok||'已回执'):!current?(ms?.wait||'待发送'):s.fail?(ms?.fail||'冲突'):exception&&i===2&&s.u*n>2.62?(ms?.retry||'重试中'):(ms?.send||'发送中');
  const entry='<button class="event '+(s.idx===i?'hot':'')+'" data-log="'+i+'"><b>'+dot(f)+f.code+' · '+f.name+'</b><small>'+status+' ↗</small></button>'
  if(i===s.idx)selected=entry;else row+=entry;
 }
 const mt=u?.mcpTitle||['工具调用','示例 JSON'];
 return callSequence(s)+receiptPanel(s)+title(mt[0],mt[1])+'<div class="bridge"><b>Agent</b> ⇄ <b>NX MCP</b> ⇄ <b>NX</b></div>'+selected+row+text(u?.mcpHint||'选中记录可查看请求、回执与关联特征。')
}
function brief(s){
 const u=getLL()?.ui,pName=getLL()?.partName?.[nozzle?'daopen':'jixia']||part;
 const f=fTrans(features[s.idx]),i=s.idx;
 if(s.hero)return title(u?.briefOverview||'案例概览',unit+' / 01')+'<h3>'+(u?.partTitle?u.partTitle(pName):part+'零件')+'</h3>'+text(u?.heroDesc?u.heroDesc(nozzle,C?.extended):(nozzle?'从中心孔、环槽到四个铣平面，智能体如何安排车削与铣削？':(C.extended?'在原型上增加 24 个通孔、24 个沉孔和 4 个弧形槽，演示车削、钻孔和铣削。':'从 134 个原始面提取轴向截面，追踪内外轮廓和环槽的车削工序。')))+
  (nozzle?ribbon(u?.stepModel||'STEP 模型',u?.nozzleFaces||'1 个实体 · 30 个面')+ribbon(u?.dimLabel||'最大外径 × 长度','18 × 17.4 mm'):ribbon(u?.stepModel||'STEP 原型',u?.casingFaces||'1 个实体 · 134 个面')+ribbon(u?.dimLabel||'外径 × 长度','1414.38 × 766.46 mm'))+ribbon(u?.featGroups||'特征类别',u?.groupsUnit?u.groupsUnit(n):n+' 组')+ribbon(u?.camEnv||'编程环境','Siemens NX')+
  '<div class="focusBox">'+dot(f)+(u?.traceFeat?u.traceFeat(f.name):'追踪'+f.name)+text(f.why)+jump(u?.jumpRec||'查看特征识别',3)+'</div>'+(C&&C.extended?'<button class="outline" data-machine="8">'+(u?.viewDrill||'查看法兰钻孔 ')+icon('arrow')+'</button>':'')+jump(u?.jumpSim||'直接看加工仿真',6);
 if(s.stage===0)return title(u?.s0Title||'模型解析','CAD')+(u?.s0Lanes||['涡扇发动机运转','沿主轴拆解','切换至独立案例','读取零件与毛坯']).map((a,i)=>'<div class="lane '+(s.u>=[0,.15,.54,.82][i]?'yes':'')+'">'+pad(i+1)+'　'+a+'</div>').join('')+text(u?.s0Desc||'整机用于展示发动机结构。导喷与机匣作为独立加工案例展示，未指定装配位置。')+jump(u?.s0Jump||'进入几何离散',1);
 if(s.stage===1)return title(u?.s1Title||'几何数据','01 / 03')+'<h3>'+(u?.s1Head?u.s1Head(nozzle):(nozzle?'面与边的邻接':'有序曲线序列'))+'</h3>'+text(u?.s1Desc?u.s1Desc(nozzle):(nozzle?'把连续曲面离散为三角面片，并保留公共边两侧的曲面归属。选择一个特征，查看它的边界。':'沿回转轴剖切，提取由外圆、肩面和内孔组成的轮廓，从一端记录各段曲线与转角。'))+ribbon(u?.inObj||'输入对象',u?.inVal?u.inVal(nozzle):(nozzle?'STEP · 30 个面':'STEP · 134 个面'))+ribbon(u?.discExp||'离散表达',u?.discVal?u.discVal(!!C,cad?.triangles?.toLocaleString('en-US')):(C?'455 个轮廓采样点':cad?cad.triangles.toLocaleString('en-US')+' 个三角形':'有序采样点'))+ribbon(u?.keptRel||'保留关系',u?.keptVal?u.keptVal(nozzle):(nozzle?'共享边 · 邻接面':'曲线顺序 · 凹凸性'))+jump(u?.s1Jump||'观察样本训练',2);
 if(s.stage===2){const st=u?.s2Title||['训练过程','示意数据'];return title(st[0],st[1])+'<h3>'+(u?.s2Head?u.s2Head(s.u):(s.u<.23?'加载标注样本':s.u<.86?'更新模型':'切换至新零件'))+'</h3>'+text(u?.s2Desc1||'训练样本把几何片段与标签配对。学习完成后，模型再对新零件提出候选类别。')+
 '<div id="lossBox"><div>'+(u?.epoch||'迭代轮次 ')+'<b id="epoch"></b></div><svg viewBox="0 0 216 80"><path d="M2 5v70h212M2 40h212" stroke="#304158" fill="none"/><path id="curve" fill="none" stroke="var(--accent)" stroke-width="2.5"/></svg><small>'+(u?.lossNote||'训练损失 · 示意曲线')+'</small></div>'+text(u?.s2Desc2||'这里用样本聚类说明学习与识别的关系。曲线和点位为动画示例。')+jump(u?.s2Jump||'对新零件推理',3)}
 if(s.stage===3){const st=u?.s3Title?u.s3Title(unit):['候选特征','新零件 '+unit+'-B'];return title(st[0],st[1])+features.map((raw,j)=>{const a=fTrans(raw);return '<button data-pick="'+j+'" class="operation '+(j===i?'hot':'')+'">'+dot(a)+a.name+'<small>'+(j<=i?(u?.s3Done||'已定位'):(u?.s3Wait||'待扫描'))+'</small></button>'}).join('')+text(u?.s3Desc||'机器学习给出候选区域。规则检查材料侧、边界连续性和区域重叠，再交给 Agent。')+infoBtn(u?.s3Btn||'结构化识别结果',-1)}
 if(s.stage===4)return planPanel(s,f)+jobList(s);
 if(s.stage===5)return '<div class="bridge"><b>Agent</b> ⇄ <b>NX MCP</b> ⇄ <b>NX</b></div>'+
 (s.fail?'<div class="failure">'+(u?.s5Fail||'检测到重复工序标识。Agent 查询已有操作并重新分配标识。')+'</div>':exception&&s.u*n>=2.62?'<div class="recovered">'+(u?.s5Rec||'台阶工序冲突已处理 · 已重新分配标识')+'</div>':'')+infoBtn(u?.s5Btn?u.s5Btn(f.code):'查看 '+f.code+' 请求与回执',i)+treePanel(s);
 if(s.stage===6)return title(u?.s6CurOp||'当前工序',demoReply(f,exception&&i===2).result.operationId)+(C?ribbon(s.workFace.demo?(u?.s6NewFeat||'新增特征'):(u?.s6CurSurf||'当前曲面'),C.label(s.workFace)+' · '+sType(s.workFace.type)):'')+'<h3>'+dot(f)+f.op+'</h3>'+
 (s.pass>=0?ribbon(u?'Active Flat':'当前平面',u?u.curPlane(flatFaces[s.pass][0],s.pass+1):'#'+flatFaces[s.pass][0]+' · 第 '+(s.pass+1)+' / 4 面'):'')+text(f.action)+ribbon(u?.s6Tool||'使用刀具',f.tool)+'<div class="bar"><i id="opBar"></i></div>'+treePanel(s);
 const st7=u?.s7Title||['结果检查','示意'];
 return title(st7[0],st7[1])+ribbon(u?.s7Ops||'NX 工序',s.created+' / '+n)+ribbon(u?.s7Checked||'已检查区域',s.inspect+' / '+n)+ribbon(u?.s7Calls||'工具调用',exception?(u?.s7RetryOk||'重试后完成'):(u?.s7AllOk||'全部回执'))+text(u?.s7Desc||'选择特征，即可回溯它在模型、程序和加工结果中的位置。')+
 '<button class="outline" data-run="start">'+icon('rewind')+(u?.s7Replay||'重新演示')+'</button><a class="outline" href="'+$('#switch').getAttribute('href')+'">'+(u?.s7Switch||'切换案例 ')+icon('switch')+'</a><a class="outline" href="../../engine/?view=whole">'+(u?.s7Engine||'返回发动机 ')+icon('arrow')+'</a>'
}

function extra(s){
 const u=getLL()?.ui,k=s.stage;
 if(s.hero||k===0)return '';
 if(k===1&&nozzle)return '<div id="adjacent">'+[0,5,6].map(i=>{const fi=fTrans(features[i]);return makeButton(dot(fi)+fi.name,'data-pick="'+i+'"',s.idx===i)}).join('<span>'+(u?.adjSep||'— 邻接 —')+'</span>')+'</div>';
 if(k===1)return C.extra(features[s.idx].key)?arrayPlot(s):sectionPlot(s);
 if(k===2)return '<svg id="learning" viewBox="0 0 500 136"><g id="cloud"></g><text x="250" y="130" fill="#b5c9e0" font-size="13" text-anchor="middle"></text></svg>';
 if(k===4||k===5){const fi=fTrans(features[s.idx]);return '<button id="activeTask" data-log="'+s.idx+'">'+dot(fi)+fi.code+' · '+fi.op+'　'+(s.fail?(u?.idConflict||'标识冲突 · 重新规划'):k===4?fi.tool:'NX MCP ↗')+'</button>'}
 if(k===6||k===7)return '<div class="segments">'+(k===6?'<button data-solo></button>':'')+Object.entries(k===6?(u?.seg6||{all:'全部刀路',current:'当前刀路',done:'已完成',off:'隐藏'}):(u?.seg7||{before:'毛坯',after:'成品',overlay:'叠加检查',path:'全部刀路'})).map(([a,l])=>makeButton(l,'data-modekey="'+a+'"',(k===6?track:check)===a)).join('')+'</div>';
 return ''
}
function paintLearning(s){
 const t=clamp((s.u-.12)/.69),num=Math.floor(t*80),d=[];
 for(let j=0;j<=num;j++)d.push((j?'L':'M')+(3+2.61*j)+' '+(68-57*Math.exp(-j/24)-3*Math.cos(j*1.8)*(1-j/82)));
 if($('#curve')){$('#curve').setAttribute('d',d.join(''));$('#epoch').textContent=num+' / 80'}
 const cloud=$('#cloud');
 if(cloud){
  const pts=[];
  for(let i=0;i<75;i++){
   const k=i%3,a=span(i,0),b=span(i,1),weight=clamp(t*1.3-.3*a);
   const phase=clamp((s.u-i*.0013)/.19);
   const x0=250+(k-1)*139,y0=8;
   let x=(1-weight)*(112+a*276)+weight*(x0+(a-.5)*80);
   let y=(1-weight)*(15+b*84)+weight*(51+(b-.5)*58);
   x=x0+(x-x0)*phase;y=y0+(y-y0)*phase;
   pts.push('<circle cx="'+x+'" cy="'+y+'" r="3.4" fill="'+features[[3,1,2][k]].color+'"/>')
  }
  const lTxt=getLL()?.ui?.learnTxt;
  cloud.innerHTML=pts.join('');$('#learning text').textContent=lTxt?lTxt(s.u,unit):(s.u<.23?'标注样本   A  ·  B  ·  C':s.u<.86?'特征分布 · 环槽 / 外圆 / 台阶':'新零件 '+unit+'-B · 等待识别')
 }
 function span(i,k){return .5+.5*Math.sin(i*12.34+k*1.2+Math.sin(i*67.4)*5.6)}
}
function drawNodes(){
 const g=$('#nodes');if(!g)return;
 const pts=[];for(const p of $$('#profile [data-pick]')){
  const l=p.getTotalLength();for(let j=0;j<l;j+=8){
   const v=p.getPointAtLength(j);pts.push('<circle cx="'+v.x+'" cy="'+v.y+'" r="1.7"/>')
  }
 }
 g.innerHTML=pts.join('')
}
// The model, the timeline and the inspector share one feature index.
const bindCopy={
 zh:['识别','规划','调用','刀路','加工特征','示例','待发送','发送中','编号冲突','重试中','已回执','查看 MCP 请求与回执'],
 en:['Identify','Plan','Call','Path','Feature','Demo','Queued','Sending','ID conflict','Retrying','Received','View MCP request and reply'],
 ja:['認識','計画','呼出','軌跡','加工特徴','例','待機','送信中','ID重複','再試行','受信済','MCP 要求と応答を表示']
};
function bindFace(i){
 const f=features[i];
 if(state?.idx===i && state.faceId!=null)return state.faceId;
 if(C)return C.groups[i][7];
 return f.key==='flat'?131:regions(f)[0]?.id??null
}
function bindStage(i,k){
 selectedFace=bindFace(i);
 if(k===6)track='current';
 locate(i,k,k===5?(exception&&i===2?.34:.88):.53);
 tab=['feature','brief','mcp','tree'][k-3];
 render();
 if(phone.matches&&k!==5)closeSheets();
}
function updateLink(s,f){
 const t=bindCopy[document.documentElement.dataset.lang]||bindCopy.zh;
 const box=$('#linkage'),sel=$('#bindFeature');
 box.hidden=false;
 box.style.setProperty('--tone',f.color);
 const lang=document.documentElement.dataset.lang||'zh';
 if(sel.dataset.lang!==lang){
  sel.dataset.lang=lang;
  sel.replaceChildren(...features.map((raw,i)=>new Option(raw.id+' · '+fTrans(raw).name,i)));
  sel.setAttribute('aria-label',t[4]);
  $('#bindJson').title=t[11];
 }
 sel.value=s.idx;
 const face=faceById(s.faceId) || s.workFace || (s.pass>=0?faceById(flatFaces[s.pass][0]):null);
 const faceTag=face?(C?C.label(face):'#'+face.id):'';
 const done=s.idx<s.created, retry=exception&&s.idx===2;
 const code=f.code+(retry&&done?'_R1':'');
 $('#bindOp').textContent=[faceTag,code+' · '+f.op,f.tool].filter(Boolean).join('  /  ');
 $$('#bindSteps button').forEach((button,j)=>{
  button.textContent=t[j];
  button.classList.toggle('past',!hero&&s.stage>j+3);
  setPressed(button,!hero&&s.stage===j+3);
 });
 const status=done?t[10]:s.stage!==5?t[6]:s.fail?t[8]:retry&&s.u*n>=2.62?t[9]:t[7];
 $('#bindStatus').textContent=t[5]+' · NX MCP  /  '+status+'  ·  '+f.setup;
 box.classList.toggle('conflict',s.fail);
}
$('#bindFeature').onchange=e=>bindStage(+e.target.value,state.stage>=3&&state.stage<=6?state.stage:3);
function render(){

 const ll=getLL(),s=derive(),{stage:k,u,idx:i}=s,phase=phaseTrans(k),f=fTrans(features[i]);
 if(state&&state.stage!==k)view?.next();
 state=s;
 const mode=tab||'brief';

 if(mode==='aag')s.graph=graph.inspect(s.faceId,graphStep);
 const key=[document.documentElement.dataset.lang||'zh',k,hero,i,pinned,mode,s.faceId,s.workFace?.id,s.pass,s.fail,s.created,s.completed,s.inspect,exception,check,track,graphStep,
 k===4?Math.floor(u*13):k===2?(u<.23?0:u<.86?1:2):k===0?u<.15?0:u<.54?1:u<.82?2:3:k===5?+(u*n>=2.62):0,playing].join('|');
 if(stamp!==key){
  const prev=stamp.split('|'),prior=$('#readout').scrollTop;
  stamp=key;
  updateLink(s,f);
  bench.classList.toggle('graphMode',mode==='aag');
  $('#linkage').hidden=mode==='aag';
  $('#kicker').textContent=hero?'INTERACTIVE PREVIEW  /  '+unit:'0'+(k+1)+'   /   '+phase[1];
  const ht=ll?.heroTitle,hc=ll?.heroCap,st=ll?.status,gb=ll?.goBtn;
  $('#phase').textContent=hero?(nozzle?(ht?.daopen||'导喷 · 车铣复合'):(C.extended?(ht?.jixiaPlus||'机匣 · 法兰加工'):(ht?.jixiaStep||'机匣 · 回转体车削'))):phase[2];
  $('#caption').textContent=hero?(nozzle?(hc?.daopen||'点选 STEP 曲面，查看邻接面，追踪工序与刀路。'):(C.extended?(hc?.jixiaPlus||'孔阵列、沉孔与弧形槽为新增示例，可切回 STEP 原型。'):(hc?.jixiaStep||'点选曲面，查看截面、相邻面与车削轨迹。'))):phase[3];
  $('#status').textContent=hero?(st?.hero||'待命'):s.fail?(st?.fail||'重新规划'):time>=75?(st?.done||'已完成'):playing?(st?.run||'执行中'):(st?.pause||'已暂停');
  if(solo?.r===1)$('#status').textContent=camText()[6];
  $('#status').className=s.fail?'warning':'';
  $('#go').innerHTML=icon(playing?'pause':'play')+(playing?(gb?.pause||'暂停'):hero?(gb?.hero||'自动演示'):time>=75?(gb?.done||'再看一次'):(gb?.resume||'继续'));
  if(solo?.r===1)$('#go').innerHTML=icon('play')+camText()[0];
  $('#mobileStep').innerHTML=icon('list')+pad(k+1)+' '+phase[0];
  $$('#stepList button').forEach((el,j)=>{
   setPressed(el,j===k);el.classList.toggle('passed',j<k||time>=75);
   el.setAttribute('aria-current',j===k?'step':'false')
  });
  $$('#legend button').forEach((el,j)=>setPressed(el,i===j));
  $$('#tabs button').forEach(el=>setPressed(el,el.dataset.tab===mode));
  $('#readout').innerHTML=({brief,tree:treePanel,feature:featurePanel,mcp:logPanel,aag:()=>graph.panel(s.faceId,graphStep)})[mode](s);
  const readout=$('#readout');
  if(prev[1]===String(k)&&prev[5]===mode&&prev[3]===String(i))readout.scrollTop=prior;
  else {
   readout.scrollTop=0;
   const row=readout.querySelector('.operation.hot');
   if(row)readout.scrollTop=Math.max(0,row.getBoundingClientRect().top-readout.getBoundingClientRect().top-readout.clientHeight*.38);
  }
  $('#special').innerHTML=extra(s);drawNodes();refreshEngineLinks();
  bench.dataset.stage=hero?'intro':k;setPressed($('#exception'),exception);
  $('#prevStage').disabled=k===0;$('#nextStage').disabled=k===7;
 }
 const seek=$('#seek');seek.value=Math.round(time*100);seek.style.setProperty('--fill',time/75*100+'%');
 $('#elapsed').textContent=pad(Math.floor(time/60))+':'+pad(Math.floor(time%60));
 if(k===2)paintLearning(s);
 if($('#nodes')){
  const dots=$$('#nodes circle');
  dots.forEach((circle,j)=>circle.style.opacity=clamp((u*1.55-j/dots.length)*24))
 }
 if($('.bridge'))$('.bridge').style.setProperty('--transit',clamp(u*n%1)*100+'%');
 if($('#opBar'))$('#opBar').style.width=clamp(s.quantity-i)*100+'%';
 updateOp(s);
 if(C)updateMachine(s);
 if(view)view.paint(s);
 if(!view)$('#staticPic').src='../../assets/'+(k===0&&!hero&&u<.82?'engine':nozzle?'nozzle':C.extended?'casing':'casing-original')+'.webp';
}
function replay(start=false){
 solo=null;selectedFace=null;hero=!start;time=0;pinned=-1;tab='';playing=start;check='overlay';track='current';view?.reset();closeSheets();render()
}
function toggle(){
 if(solo){
  if(solo.r>=1)return startOp(solo.i);
  playing=!playing;render();return
 }
 if(hero||time>=75)return replay(true);
 if(!playing){if(C&&pinned>=0&&state.stage!==6)view?.reset();selectedFace=null;pinned=-1;tab='';closeSheets()}
 playing=!playing;render()
}
function scrub(value){
 solo=null;selectedFace=null;hero=false;pinned=-1;playing=false;time=clamp(value,0,75);tab='';render()
}
function openSide(){
 bench.classList.remove('noSide','showSteps');if(phone.matches)bench.classList.add('showSide')
}
function closeSheets(){bench.classList.remove('showSide','showSteps')}
function showDialog(name,body){
 if(playing){playing=false;render()}
 $('#subject').textContent=name;$('#infoContent').innerHTML=body;$('#infoBox').showModal()
}
function log(i){
 if(i>=0 && (state.idx!==i||hero||!state.active)){
  selectedFace=bindFace(i);
  const oldTab=tab==='aag'?'mcp':tab;
  locate(i,5,.88);tab=oldTab||'mcp';render()
 }
 const rawF=features[i<0?state.idx:i],j=features.indexOf(rawF),f=fTrans(rawF),u=getLL()?.ui;
 const pName=getLL()?.partName?.[nozzle?'daopen':'jixia']||part;
 const data={demo:true,part:pName,feature:f.id,type:f.name,region:f.key,geometry:f.why,operation:f.code};
 if(cad){
  if(C?.extra(f.key)){
   data.source='illustrative_features';data.host_step_face=254;data.instances=regions(rawF).map(C.label)
  }else data.step_faces=regions(rawF).map(a=>a.id);
  if(state.faceId&&state.idx===j)data.selected_face=faceById(state.faceId)
 }
 const fault=exception&&j===2;
 const request={id:f.code,method:'tools/call',params:{name:'demo.create_cam_operation',arguments:{feature:f.id,setup:f.setup,operation:f.op,tool:f.tool}}};
 if(data.step_faces)request.params.arguments.step_faces=data.step_faces;
 if(data.selected_face)request.params.arguments[data.selected_face.demo?'selected_instance':'selected_step_face']=data.selected_face.demo?C.label(data.selected_face):data.selected_face.id;
 if(data.instances)Object.assign(request.params.arguments,{host_step_face:254,example_instances:data.instances});
 const result=demoReply(f,fault);
 const prettify=obj=>'<pre>'+JSON.stringify(obj,null,2).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>';
 const body=i<0?prettify(data):'<h4>'+(u?.dlgReq||'请求示例 · Agent → NX MCP')+'</h4>'+prettify(request)+(fault?'<h4>'+(u?.dlgFault||'冲突与恢复')+'</h4>'+prettify({status:'duplicate_id',next:'reassign',newId:f.code+'_R1'}):'')+'<h4>'+(u?.dlgRes||'完成回执示例 · NX MCP → Agent')+'</h4>'+prettify(result);
 showDialog(f.id+' · '+(i<0?(u?.dlgRec||'识别结果'):'NX MCP'),text(u?.dlgDisclaimer||'以下为研究流程的示例数据，页面不会连接实际 NX 会话。')+body+'<div class="jumpgrid"><button data-logjump="'+j+'" data-k="3">'+(u?.dlgViewFeat||'查看特征')+'</button><button data-logjump="'+j+'" data-k="6">'+(u?.dlgViewPath||'查看刀路')+'</button></div>')
}
function changeStep(k){if(state.active&&k>=3&&k<=6)return bindStage(state.idx,k);selectedFace=null;closeSheets();if(k===7)check='overlay';if(C)view?.reset();moveStage(k)}
bench.addEventListener('click',e=>{
 const node=e.target.closest('[data-graph-face]');
 if(node)return showGraph(+node.dataset.graphFace);
 const b=e.target.closest('button,[data-pick],[data-face]');if(!b)return;
 const d=b.dataset;
 if('fullfilm'in d){solo=null;playing=false;toggle();return}
 if('solo'in d){if(solo)return toggle();return startOp(state.idx)}
 if('runop'in d)return startOp(state.idx);
 if('plan'in d){
  if(+d.plan===4){playing=false;tab='tree';render();return}
  if(+d.plan===6){bindStage(state.idx,6);return}
  if(+d.plan===5){const i=state.idx;selectedFace=bindFace(i);locate(i,5,.08);tab='mcp';render();return}
  return bindStage(state.idx,+d.plan)
 }
 if('graphStep'in d)return showGraph(state.faceId,+d.graphStep);
 if(d.tab==='aag')return showGraph(state.faceId??state.workFace?.id??(nozzle?131:231));
 if('callStep'in d){
  const i=state.idx;
  selectedFace=bindFace(i);
  locate(i,5,[.08,.34,.73,.92][+d.callStep]);
  tab='mcp';render();return
 }
 if('bind'in d)return bindStage(state.idx,+d.bind);
 if(b.id==='bindJson'){return log(state.idx)}
 if('variant'in d)return variant(d.variant);
 if('machine'in d){selectedFace=C.groups[+d.machine][7];locate(+d.machine,6);tab='brief';closeSheets();render();return}
 if('phase'in d){closeSheets();return changeStep(+d.phase)}
 if('jump'in d){if(hero&&[3,6].includes(+d.jump))return bindStage(state.idx,+d.jump);return changeStep(+d.jump)}
 if('face'in d){
  const a=faceById(+d.face);if(a)selectFeature(features.findIndex(f=>f.key===a.key),a.id);
  return
 }
 if('pick'in d)return selectFeature(+d.pick);
 if('log'in d)return log(+d.log);
 if('logjump'in d){$('#infoBox').close();return bindStage(+d.logjump,+d.k)}
 if('trace'in d){const j=state.idx;if(+d.trace===6)track='current';closeSheets();locate(j,+d.trace);tab='feature';if(+d.trace===7)check='overlay';render();return}
 if('op'in d){selectedFace=bindFace(+d.op);closeSheets();track='current';locate(+d.op,6);tab='tree';render();return}
 if('tab'in d){tab=d.tab;if(tab==='feature'&&hero)return bindStage(state.idx,3);
  if(tab==='feature'){playing=false;pinned=state.idx}render();return}
 if('modekey'in d){if(state.stage===6)track=d.modekey;else check=d.modekey;render();return}
 if(d.run==='start')return replay(true);
 switch(b.id){
 case 'clearActive':selectedFace=null;pinned=-1;tab='';view?.reset();closeSheets();render();break;
 case 'callout':selectFeature(state.idx,state.faceId);break;
 case 'go':toggle();break;
 case 'prevStage':case 'nextStage':changeStep(clamp(state.stage+(b.id==='nextStage'?1:-1),0,7));break;
 case 'replay':replay();break;
 case 'speed':speed=({1:1.5,1.5:2,2:.5,.5:C?.25:1,.25:1})[speed];b.textContent=speed+'×';break;
 case 'openSteps':case 'foldSteps':case 'mobileStep':if(phone.matches){bench.classList.remove('showSide');bench.classList.toggle('showSteps')}else bench.classList.toggle('noSteps');break;
 case 'openSide':case 'foldPanel':case 'mobilePanel':if(phone.matches){bench.classList.remove('showSteps');bench.classList.toggle('showSide')}else bench.classList.toggle('noSide');break;
 case 'zoomIn':view?.scale(1.16);break;
 case 'zoomOut':view?.scale(1/1.16);break;
 case 'center':view?.reset();break;
 case 'cut':view?.toggle();break;
 case 'exception':exception=!exception;closeSheets();if(exception){moveStage(5,(2+.34)/n);tab='brief'}render();break;
 case 'fullLab':(async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await bench.requestFullscreen()}
  catch{bench.classList.toggle('immersive')}
 })();break;
 case 'hideInfo':$('#infoBox').close();break;
 case 'help':{const u=getLL()?.ui;showDialog(u?.helpTitle||'探索研究工作台',text(u?.helpP1||'按空格播放或暂停，数字键 1–8 跳转阶段。拖动模型旋转，双指或滚轮缩放。方向键旋转，C 切换剖视，R 复位。')+text(u?.helpP2||'点选特征后可追踪其识别结果、工序及刀路。打开异常演示，再点继续，观察工序标识冲突与重试。')+text(u?.helpP3||'这是基于已有研究系统的可视化演示。两个零件的基础几何均取自 STEP。机匣法兰的孔和弧形槽为扩展示例，训练、工序、刀路、MCP 调用和检查均为示意，网页不会发出真实加工指令。'));break;}
 }
});
$('#opScrub').oninput=e=>seekOp(state.idx,+e.target.value/1000,false);
$('#seek').oninput=e=>scrub(+e.target.value/100);
$('#readPaper').onclick=()=>{$('#paper').open=true;if(playing)toggle()};
$('#paper').addEventListener('toggle',()=>{if($('#paper').open&&playing)toggle()});
$('#infoBox').onclick=e=>{if(e.target===$('#infoBox'))$('#infoBox').close()};
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('dialog[open]'))return;
 if(e.key==='Escape'){bench.classList.remove('immersive');closeSheets();return}
 if(!bench.matches(':fullscreen')&&bench.getBoundingClientRect().bottom<innerHeight*.4)return;
 if(e.target.matches('input,select'))return;
 if(e.target.closest('svg [data-graph-face]')&&['Enter',' '].includes(e.key)){
  e.preventDefault();const id=+e.target.closest('[data-graph-face]').dataset.graphFace;
  showGraph(id);$('#readout svg [data-graph-face]')?.focus();return
 }
 if(e.target.matches('svg [data-face]')&&(e.key==='Enter'||e.code==='Space')){
  e.preventDefault();const a=faceById(+e.target.dataset.face);
  selectFeature(features.findIndex(f=>f.key===a.key),a.id);return
 }
 if(e.target.matches('[data-pick]')&&e.key==='Enter'){e.preventDefault();selectFeature(+e.target.dataset.pick);return}
 if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
 if(/^[1-8]$/.test(e.key))changeStep(Number(e.key)-1);
 if(e.code==='KeyR')view?.reset();
 if(e.code==='KeyC')view?.toggle();
 if(e.key==='+'||e.key==='=')view?.scale(1.1);
 if(e.key==='-')view?.scale(.9);
 if(e.key.startsWith('Arrow')){e.preventDefault();view?.rotate(({ArrowLeft:-.15,ArrowRight:.15}[e.key]||0),({ArrowUp:.14,ArrowDown:-.14}[e.key]||0))}
});
document.addEventListener('visibilitychange',()=>last=0);
function tick(now){
 const dt=last?Math.min(.35,(now-last)/1000):0;last=now;
 if(playing&&!document.hidden){
  if(solo){
   const r=Math.min(1,solo.r+dt*speed/Math.max(5,duration[solo.i]*2));
   seekOp(solo.i,r,r<1)
  }else{time=Math.min(75,time+dt*speed);if(time===75)playing=false;render()}
 }
 requestAnimationFrame(tick)
}
function fallback(){
 view=null;$('#machine').hidden=true;$('#staticPic').hidden=false;$('#camBtns').hidden=true;$('#noGPU').hidden=false;
 $('#leader').style.display='none';$('#callout').hidden=true;$('#axis').style.display='none'
}
try{
 if(!window.THREE||!window.workpieceView)throw Error('WebGL');
 view=window.workpieceView($('#machine'),nozzle,features,selectFeature,visitModule,flatIndex);$('#staticPic').hidden=true;
 $('#machine').addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();render()});
}catch(e){fallback();console.warn('已启用图文演示',e)}
const initial=Number(query.get('stage'));
const valid=Number.isInteger(initial)&&initial>=1&&initial<=8;
const face=faceById(Number(query.get('face')));
const chosen=face?features.findIndex(f=>f.key===face.key):startID;
selectedFace=face?.id||(C&&chosen>=0?C.groups[chosen][7]:null);
const at=query.get('at'),resume=at!==null&&Number.isFinite(+at)&&+at>=0&&+at<=75;
if(resume){
 hero=false;time=+at;pinned=chosen;
 exception=query.get('retry')==='1';
 if(['all','current','done','off'].includes(query.get('paths')))track=query.get('paths');
 if(['before','after','overlay','path'].includes(query.get('check')))check=query.get('check');
 if(chosen>=0){tab='feature';view?.focus(chosen,selectedFace,stageAt(time))}
}else if(chosen>=0){
 locate(chosen,valid?initial-1:3);tab='feature';view?.focus(chosen,selectedFace,state.stage)
}else if(valid)moveStage(initial-1);
if((resume||valid)&&['tree','mcp','brief','feature'].includes(query.get('tab')))tab=query.get('tab');
if(query.get('tab')==='aag')showGraph(selectedFace??(nozzle?131:231),['0','1','2'].includes(query.get('graph'))?Number(query.get('graph')):2);
const opReplay=query.get('opReplay')||'';
if(/^\d+~\d+(?:\.\d+)?$/.test(opReplay)){
 const [i,r]=opReplay.split('~').map(Number);
 if(i<n&&r<=1)seekOp(i,r,false)
}
const camParam=query.get('cam')||'';
if(/^[-.0-9]+~[-.0-9]+~[-.0-9]+$/.test(camParam)){
 const [cy,cp,cz]=camParam.split('~').map(Number);
 if([cy,cp,cz].every(Number.isFinite))requestAnimationFrame(()=>view?.setCam?.(cy,cp,cz))
}
window.addEventListener('lv-lang-change',()=>{
 buildWorkbenchLists();
 stamp='';
 render();
});
render();openPaper();requestAnimationFrame(tick);
})();
