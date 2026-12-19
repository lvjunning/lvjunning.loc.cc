/* STEP surface mesh and parametric demonstration geometry in arbitrary display units. No machine commands. */
window.workpieceView=function(canvas,nozzle,features,onPick,onEngine,flatIndex){
 'use strict';
 const T=THREE,pi=Math.PI,tau=2*pi,{cos,sin,min,max,floor}=Math;
 const v=(...p)=>new T.Vector3(...p),mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(t,0)),smooth=t=>sat(t)**2*(3-2*sat(t));
 const polar=(r,y,a=0)=>v(r*sin(a),y,r*cos(a)),group=()=>new T.Group();
 const options={alpha:true,antialias:true,powerPreference:'high-performance'};
 const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
 if(!context)throw Error('WebGL unavailable');
 const renderer=new T.WebGLRenderer({canvas,context,...options});
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,3,-3,.1,120);
 cam.position.z=40;
 const assembly=group(),body=group(),stock=group(),model=group(),target=group(),traces=group(),tool=group(),discrete=group(),samples=group();
 scene.add(assembly);assembly.add(body,tool,traces);body.add(model,stock,target,discrete);
 const ray=new T.Raycaster(),ndc=new T.Vector2(),hitObjects=[],byKey=Object.fromEntries(features.map((f,i)=>[f.key,i]));
 const colors=features.map(f=>v(...new T.Color(f.color).convertLinearToSRGB().toArray()));
 const objects=[],points=[],sheets=[],stockUpdates=[];
 const C=nozzle?null:window.caseCAD;let casing=null;
 const vertex=`
  varying vec3 n,p,pos;
  void main(){
   n=normalMatrix*normal;p=position;
   vec4 mv=modelViewMatrix*vec4(position,1.);
   pos=mv.xyz;
   gl_Position=projectionMatrix*mv;
  }`;
 const fragment=`
  varying vec3 n,p,pos;
  uniform vec3 paint,tone;
  uniform float selectPart,cutting,scanner,dark;
  float band(float t,float a,float w){return exp(-pow(abs(t-a)/w,2.));}
  void main(){
   if(cutting>.5 && p.z>abs(p.x)*.58) discard;
   vec3 N=normalize(n);
   if(N.z<0.)N=-N;
   vec3 V=normalize(vec3(-pos.xy*.046,1.));
   vec3 R=reflect(-V,N);
   float q=dot(R,vec3(-.38,.86,.34)),s=dot(R,vec3(.94,.26,-.16));
   float a=atan(p.x,p.z),r=length(p.xz);
   float fres=pow(1.-max(0.,dot(N,V)),3.);
   float lum=.38+.21*dot(N,vec3(-.49,.72,.41))+.18*q
     +.4*band(q,.42,.215)+.32*band(q,-.64,.16)+.27*band(s,.65,.18)
     +.4*band(s,-.78,.12)-.13*band(s,.12,.16)+.11*band(q,.08,.07);
   lum+=.025*cos(a*6.)+.027*cos(3.*a+1.)+.009*sin((r+p.y)*520.);
   vec3 metal=mix(tone,paint,selectPart)*lum;
   vec3 edge=vec3(.64,.77,1.)*fres*.7 + vec3(.46,.58,.78)*band(q,-.06,.047)
     + vec3(.3,.33,.42)*band(s,.7,.025)+vec3(.3,.36,.41)*band(q,.84,.076);
   metal+=edge*(.29+.71*tone.g)*(1.-selectPart*.6);
   metal+=selectPart*paint*.36;
   metal*=.87;
   metal=min(metal,vec3(.79))+.21*(1.-exp(-max(metal-.79,vec3(0.))*2.7));
   metal*=1.-dark;
   metal+=vec3(.17,.93,1.)*(.86*band(p.y,scanner,.042)+.38*band(p.y,scanner,.16));
   metal+=.019*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
   gl_FragColor=vec4(metal,1.);
  }`;
 const tint=nozzle?[.71,.56,1]:[1,.68,.36];
 const steel=[.97,1.04,1.15],edge=[1.18,1.21,1.29],mid=[.59,.72,.89],dark=[.23,.31,.45],stockColor=[.69,.64,.59];
 function alloy(tone){
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,uniforms:{
   paint:{value:v(0,0,0)},tone:{value:v(...tone)},selectPart:{value:0},cutting:{value:0},scanner:{value:9},dark:{value:0}
  }})
 }
 function put(geo,key,tone=steel,parent=model){
  const m=new T.Mesh(geo,alloy(tone));m.userData.index=byKey[key]??0;parent.add(m);
  if(parent===model){objects.push(m);hitObjects.push(m)}
  if(parent===stock){sheets.push(m);hitObjects.push(m)}
  return m
 }
 // Duplicate profile vertices at sharp shoulders, retain smooth circumferential normals.
 function revolved(profile,n=120){
  const g=new T.BufferGeometry(),verts=[],norms=[],idx=[];
  for(let k=1;k<profile.length;k++){
   const [r,y]=profile[k-1],[R,Y]=profile[k],a=Y-y,b=r-R,len=Math.hypot(a,b)||1;
   for(let j=0;j<=n;j++){
    const u=tau*j/n,s=sin(u),c=cos(u),l=verts.length/3;
    verts.push(r*s,y,r*c,R*s,Y,R*c);
    for(let i=0;i<2;i++)norms.push(a*s/len,b/len,a*c/len);
    if(j<n)idx.push(l,l+2,l+1,l+1,l+2,l+3)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norms,3));g.setIndex(idx);return g
 }
 const mm=.24,Z=z=>(z+8.7)*mm;
 const faceAnchors=new Map();
 const flatAngle=i=>(i-.5)*pi/2;
 if(nozzle){
  // STEP stream: per face, signed XYZ + normal words, then unsigned triangle indices.
  const source=window.nozzleSTEP;
  const raw=new Int16Array(Uint8Array.from(atob(source.packed),s=>s.charCodeAt(0)).buffer);
  let word=0;
  // Representative points on narrow shoulders and fillets. Negative radii mark
  // the far wall of an internal surface, visible through the appropriate opening.
  const meridian={
   136:[7.5,-4.2],137:[7,-.5],138:[6.75,-17.4],139:[7.5,-15.1],
   140:[8.1,-11.4],141:[9,-10.9],142:[8.775,-10.4],143:[8.25,-9.75],
   144:[8.025,-9.4],145:[4.35,0],146:[-2.2,-.3],147:[-3.68,-1.334],
   148:[-5.704,-2.52],149:[-6,-10.25],152:[-6.15,-17.25],153:[7.588,-9.312],
   154:[8.338,-10.312],155:[7.35,-17.25],156:[7,-12.25],157:[7.4,-13.1],
   158:[7.088,-11.488],159:[7.088,-13.012]
  };
  for(const face of source.faces){
   const xyz=new Float32Array(3*face.v),norm=new Float32Array(3*face.v);
   for(let j=0;j<xyz.length;j+=3){
    xyz[j]=raw[word++]*mm/source.scale;xyz[j+2]=-raw[word++]*mm/source.scale;xyz[j+1]=Z(raw[word++]/source.scale);
    norm[j]=raw[word++]/32767;norm[j+2]=-raw[word++]/32767;norm[j+1]=raw[word++]/32767
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(xyz,3));
   g.setAttribute('normal',new T.BufferAttribute(norm,3));
   g.setIndex(new T.BufferAttribute(new Uint16Array(raw.buffer,word*2,face.t*3),1));word+=face.t*3;
   g.rotateY(pi/4);g.computeBoundingBox();
   const tintByFace={145:[.64,.71,.84],156:[1.36,.075,.08],141:edge,143:edge,137:edge,153:mid,154:mid,158:mid,159:mid};
   const m=put(g,face.key,tintByFace[face.id]||(face.key==='bore'?mid:steel));
   m.userData.cad=face.id;
   const a=flatIndex(face.id);
   const [r,z]=meridian[face.id]||(face.type==='平面'?[6.6,-3.55]:[6.893,-7.107]);
   faceAnchors.set(face.id,{point:polar(r*mm,Z(z),a<0?0:flatAngle(a)),mesh:m})
  }
 }else{
  casing=C.create({T,put,polar,v,faceAnchors,hitObjects,stock,stockColor,steel,edge,mid,dark,revolved,updateMesh});
  stockUpdates.push(casing.remove)
 }
 const cap=group();body.add(cap);
 let profile=casing?.profile;
 if(nozzle){
  const factor=cos(Math.atan(1/.58)-pi/4);
  const arc=(r,z,R,a,b)=>Array.from({length:11},(_,i)=>{
   const w=mix(a,b,i/10);return [r+R*cos(w),z+R*sin(w)]
  });
  const fillet=arc(7.6,-6.4,1,pi,pi+Math.acos(7.6-7.5*factor)).map(([r,z])=>[r/factor,z]);
  profile=[[2.2,0],[6.5,0],[6.6/factor,6.5-6.6/factor],...fillet,
   ...arc(7.8,-9.1,.3,pi,1.5*pi),...arc(8.55,-10.1,.3,pi,1.5*pi),
   [9,-10.4],[9,-11.4],...arc(7.3,-11.7,.3,pi/2,pi),...arc(7.3,-12.8,.3,pi,1.5*pi),
   [7.5,-13.1],[7.5,-17.1],[7.2,-17.4],[6.3,-17.4],[6,-17.1],
   ...arc(4.5,-3.41611,1.5,0,Math.acos(.66711/1.5)),[2.2,-.59931]].map(([r,z])=>[r*mm,Z(z)])
 }
 const radial=new T.ShapeGeometry(new T.Shape(profile.map(([r,y])=>new T.Vector2(r,y))));
 const sectionMaterial=new T.ShaderMaterial({
  vertexShader:vertex,side:T.DoubleSide,
  fragmentShader:`varying vec3 p;
    void main(){
     float hatch=smoothstep(.38,.48,abs(fract((p.x+p.y)*9.)-.5));
     gl_FragColor=vec4(mix(vec3(.34,.44,.55),vec3(.7,.85,.96),hatch),1.);
    }`
 });
 const outlineMat=new T.LineBasicMaterial({color:nozzle?0xbfacff:0xffb66f});
 for(const side of [1,-1]){
  const face=new T.Mesh(radial,sectionMaterial);face.rotation.y=side*Math.atan(1/.58)-pi/2;
  face.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(profile.map(([r,y])=>v(r,y,.001))),outlineMat));cap.add(face)
 }
 const clipOverlay={value:0};
 function sliceShader(shader){
  shader.uniforms.wedge=clipOverlay;
  shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
  shader.fragmentShader='uniform float wedge; varying vec3 localP;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(wedge>0.5 && localP.z>abs(localP.x)*0.58)discard;')
 }
 const wireMat=new T.LineBasicMaterial({color:0x86eaff,opacity:.31,transparent:true,depthWrite:false});
 const ghostMat=new T.MeshBasicMaterial({color:0x72dcff,opacity:.065,transparent:true,depthWrite:false,depthTest:false,side:T.FrontSide});
 const dotMat=new T.PointsMaterial({size:1.85,sizeAttenuation:false,color:0x8af6ff,transparent:true,depthWrite:false});
 const meshLines=new T.LineBasicMaterial({color:0x93e8ff,transparent:true,opacity:.34,depthWrite:false});
 for(const mat of [wireMat,dotMat,meshLines,ghostMat])mat.onBeforeCompile=sliceShader;
 for(const m of objects){
  const g=m.geometry,id=m.userData.index;
  const outline=new T.LineSegments(new T.EdgesGeometry(g,29),wireMat);
  target.add(outline,new T.Mesh(g,ghostMat));
  if(casing&&m.userData.cad>999)continue;
  if(g.attributes.position.count>18000||g.attributes.position.count<100)continue;
  const d=new T.Points(g,dotMat),w=new T.LineSegments(new T.WireframeGeometry(g),meshLines);
  d.userData.index=w.userData.index=id;discrete.add(w,d);points.push([d,w,m])
 }
 const anchors=nozzle?{
  face:polar(1.01,Z(0),.6),outer:polar(1.8,Z(-15),-.4),step:polar(2.16,Z(-10.85),.64),
  groove:polar(1.68,Z(-12.3),-.38),bore:polar(.528,Z(-.25),pi),
  chamfer:polar(1.68,Z(-.5),0),flat:polar(6.6*mm,Z(-3.67),-pi/4)
 }:casing.anchors;
 const cuts=nozzle?Object.fromEntries(Object.entries({
  face:[6.5,0,2.2,0,0,.35],outer:[7.5,-17.1,7.5,-13.1,.34,0],
  step:[9,-10.4,8.55,-10.4,0,.32],groove:[7,-12.8,7,-11.7,.5,0],
  bore:[6,-17.1,6,-3.41611,-.32,0],chamfer:[7.5,-1,6.5,0,.22,.22]
 }).map(([k,[r,y,R,Y,d,h]])=>[k,[r*mm,Z(y),R*mm,Z(Y),d*mm,h*mm]])):{};
 const angle=nozzle?1.03:1.12;
 const indexPass=t=>{
  const i=min(3,floor(t*4)),f=t*4-i;
  return {i,feed:sat(f/.74),lift:smooth((f-.74)/.075)-(i<3?smooth((f-.925)/.075):0),next:i<3?smooth((f-.815)/.11):0}
 };
 const flatZ=q=>mix(-.1,-7.394987,q);
 const flatDepth=z=>z>=-6.4?6.6:7.6-Math.sqrt(max(0,1-(z+6.4)**2));
 function pathAt(key,t,visual=false){
  if(casing)return casing.path(key,t,visual);
  if(key==='flat'){
   const {i,feed,lift,next}=indexPass(t),z=flatZ(feed*(1-next));
   return polar(flatDepth(z)*mm+lift*.6,Z(z),flatAngle(i+next))
  }
  const [r,y,R,Y]=cuts[key];
  const a=nozzle&&key==='bore'?.34:angle;
  return polar(mix(r,R,t),mix(y,Y,t),visual?a+t*tau*4:a)
 }
 function updateMesh(obj,g){obj.geometry.dispose();obj.geometry=g}
 function supply(i,m,progress){
  let prev=-1;
  stockUpdates.push(q=>{
   const t=sat(q-i);if(t===prev)return;m.visible=t<1;
   if(!m.visible){prev=t;return}
   progress(t);prev=t
  })
 }
 for(const [key,[r,y,R,Y,dr,dy]] of Object.entries(cuts)){
  const geom=t=>{
   const x=mix(r,R,t),w=mix(y,Y,t);
   return revolved([[x,w],[x+dr,w+dy],[R+dr,Y+dy],[R,Y],[x,w]],80)
  };
  const m=put(geom(0),key,stockColor,stock);
  supply(byKey[key],m,t=>updateMesh(m,geom(t)))
 }
 // Move the boundary of each uncut cylindrical segment with the milling cutter.
 if(nozzle)for(let i=0;i<4;i++){
  function segment(q){
   const g=new T.BufferGeometry(),xyz=[],idx=[],rows=38,cols=22;
   for(let j=0;j<=rows;j++){
    const z=flatZ(mix(q,1,j/rows)),r=min(7.5,6.5-z);
    const half=Math.acos(sat(flatDepth(z)/r)),base=xyz.length/3;
    for(let k=0;k<=cols;k++){
     const a=flatAngle(i)+mix(-half,half,k/cols),m=base+k;
     xyz.push(...polar(r*mm,Z(z),a).toArray());
     if(j<rows&&k<cols)idx.push(m,m+1,m+cols+1,m+1,m+cols+2,m+cols+1)
    }
   }
   // Duplicate the cut end so the boundary remains sharp.
   const b=xyz.length/3;
   xyz.push(...xyz.slice(0,3*(cols+1)));
   for(let k=1;k<cols;k++)idx.push(b,b+k,b+k+1);
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();return g
  }
  const m=put(segment(0),'flat',stockColor,stock);let last=0;
  supply(byKey.flat,m,t=>{
   const q=sat((t*4-i)/.74);m.visible=q<1;
   if(m.visible&&q!==last)updateMesh(m,segment(q));last=q
  })
 }
 const paths=features.map(f=>{
  const n=casing?(C.extra(f.key)?1152:720):f.key==='flat'?640:320;
  const path=Array.from({length:n+1},(_,j)=>pathAt(f.key,j/n,true));
  const line=new T.Line(new T.BufferGeometry().setFromPoints(path),new T.LineBasicMaterial({
   color:0x67edff,transparent:true,opacity:.89,depthTest:false,depthWrite:false
  }));
  const past=new T.Line(line.geometry.clone(),new T.LineBasicMaterial({
   color:0x46f4ab,transparent:true,opacity:1,depthTest:false,depthWrite:false
  }));
  past.visible=false;past.renderOrder=10;
  line.userData.past=past;
  line.renderOrder=9;traces.add(line,past);return line
 });

 const gold=[1.29,.92,.34],tools={};
 for(const key of (casing?features.map(f=>f.key):['turn','bore','flat'])){
  const g=group();tool.add(g);tools[key]=g;
  if(casing){casing.cutter(key,g);continue}
  function shaft(r,R,y,Y,c,n=44){
   const m=put(new T.CylinderGeometry(R,r,Y-y,n),'face',c,g);m.position.y=(y+Y)/2;return m
  }
  if(key==='turn'){
   const insert=put(new T.BoxGeometry(.163,.124,.17),'face',gold,g);insert.rotation.z=pi/4;insert.position.y=.10;
   const arm=put(new T.BoxGeometry(.25,1.18,.24),'face',dark,g);arm.position.set(0,.78,-.043);
   shaft(.159,.159,1.21,1.28,gold)
  }else{
   const bit=key==='bore'?.084:.196;
   shaft(.001,bit,0,.07,gold);shaft(bit,bit,.07,.49,steel,12);
   for(let k=0;k<3;k++){
    const pts=Array.from({length:29},(_,i)=>polar(bit*.94,.068+.42*i/28,k*tau/3+i*.18));
    put(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,bit*.115,5,false),'face',dark,g)
   }
   const len=key==='bore'?(nozzle?3.72:3.16):1.05;
   shaft(bit,bit,.491,len,gold);shaft(.19,.231,len,len+.32,dark);
   shaft(.245,.245,len+.31,len+.41,steel);shaft(.256,.255,len+.41,len+.71,mid);
   shaft(.26,.26,len+.61,len+.645,tint)
  }
 }
 // A compact family of different labeled samples for the training shot.
 for(let k=0;k<3;k++){
  const sample=group();
  for(const m of objects){
   const id=m.userData.index;
   const a=new T.Mesh(m.geometry,m.material.clone());
   a.material.uniforms.paint.value.copy(colors[id]);a.material.uniforms.selectPart.value=id===[3,1,2][k]?.96:.05;
   if(nozzle&&id===2)a.position.y=.045*(k-1);
   sample.add(a)
  }
  sample.scale.set(.34,.29+k*.052,.34);sample.rotation.set(.64,.2,-.36+k*.17,'ZXY');samples.add(sample)
 }
 scene.add(samples);
 const scanRing=new T.Mesh(new T.RingGeometry(.85,2.45,120),new T.MeshBasicMaterial({color:0x54ddff,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}));
 scanRing.rotation.x=-pi/2;body.add(scanRing);
 let engine=null;
 function engineShot(u){
  if(!engine){
   engine=window.makeTurbofan(T);scene.add(engine.root);
   for(const part of engine.modules)for(const m of part.children){
    if(m.material.uniforms.dissolve)continue;
    m.material.uniforms.dissolve={value:1};
    m.material.fragmentShader='uniform float dissolve;\n'+m.material.fragmentShader.replace('vec4(b,1.)','vec4(b,dissolve)');
    m.material.transparent=true
   }
  }
  const split=smooth((u-.15)/.43),eng=engine.root;
  eng.visible=true;eng.rotation.set(.24+pitch-.58,-.56+.16*split+yaw,.14,'ZXY');
  eng.scale.setScalar((.49-.23*split)*zoom);
  engine.separate(split);engine.turnShaft(u*18,u*30);
  // No assumed assembly location for either independent research case.
  for(const part of engine.modules)part.userData.uniforms.dissolve.value=1-smooth((u-.61)/.21)
 }
 let pitch=.58,yaw=0,roll=nozzle?2.56:-.58,zoom=1,W=0,H=0,fullW=1,fullH=1,cut=null,frame=null;
 const holder=canvas.parentElement,axis=document.getElementById('axis');
 const call=document.getElementById('callout'),leader=document.getElementById('leader');
 const screen=p=>{const q=p.clone().project(cam);return [(q.x+1)*W*.5,(1-q.y)*H*.5]};
 function adjust(){
  const w=holder.clientWidth,h=holder.clientHeight;
  if(!w||!h||w===W&&h===H)return;
  W=w;H=h;renderer.setPixelRatio(min(devicePixelRatio,1.8));renderer.setSize(W,H,false);
  fullH=max(5.98,5.56*H/W);fullW=fullH*W/H;
  cam.left=-fullW/2;cam.right=fullW/2;cam.top=fullH/2;cam.bottom=-fullH/2;cam.updateProjectionMatrix()
 }
 function hud(F,isPart,cutting){
  const {idx,active,stage:s,hero}=F;
  const visible=isPart&&s!==2&&s!==6&&(!cutting||C&&active&&F.faceId)&&(hero||s>=3||active);
  call.hidden=leader.hidden=!visible;
  leader.style.display=visible?'block':'none';
  if(visible){
   const f=features[idx],entry=faceAnchors.get(F.faceId);
   const pt=entry?.point.clone();
   if(C&&entry&&cutting&&pt.z>Math.abs(pt.x)*.58)pt.applyAxisAngle(v(0,1,0),1.08);
   const p=entry?entry.mesh.localToWorld(pt):model.localToWorld(anchors[f.key].clone());
   const [x,y]=screen(p),right=x>W/2;
   call.textContent=(entry?(casing?C.label(C.byId(F.faceId)):'#'+F.faceId):f.id)+'  '+f.name;call.style.setProperty('--chip',f.color);
   const w=call.offsetWidth,tx=right?W-w-(W>515?70:52):12;
   let ty=max(32,min(H-60,y-55));
   if(W<=515&&right)ty=min(ty,H*.48-18);
   call.style.transform='translate('+tx+'px,'+ty+'px)';
   leader.style.color=f.color;
   leader.querySelector('circle').setAttribute('cx',x);leader.querySelector('circle').setAttribute('cy',y);
   leader.querySelector('path').setAttribute('d','M'+x+' '+y+'L'+(x+(right?24:-24))+' '+(ty+14)+'H'+(right?tx:tx+w))
  }
  const basis=isPart?assembly:engine?.root;
  axis.style.display=s===2?'none':'block';
  if(basis&&s!==2)axis.innerHTML=['X','Y','Z'].map((a,i)=>{
   const p=v(+(i===0),+(i===1),+(i===2)).applyEuler(basis.rotation),c=['#ff947d','#59e5c9','#7aaaff'][i];
   return '<path d="M0 0L'+p.x*24+' '+(-p.y*24)+'" stroke="'+c+'"/><text fill="'+c+'" x="'+p.x*32+'" y="'+(-p.y*32+3)+'">'+a+'</text>'
  }).join('')+'<circle r="3" fill="#ebf2ff"/>'
 }
 const setTint=(m,id,amount,custom,dim=0)=>{
  const u=m.material.uniforms;
  u.paint.value.copy(custom||colors[id]);u.selectPart.value=amount;u.dark.value=dim
 };
 const issue=v(1,.16,.18),aqua=v(.16,.83,.98),done=v(.22,1,.7),brand=v(...tint);
 // A second camera follows the contact point. It uses the live cut geometry, without paths or ghost edges.
 const lens=new T.OrthographicCamera(-1,1,1,-1,.01,28);
 let magnifier=null,showDetail=true;
 if(casing){
  magnifier=document.createElement('button');magnifier.id='toolLens';magnifier.type='button';
  magnifier.setAttribute('aria-label','切换刀尖特写');
  magnifier.onclick=()=>{showDetail=!showDetail;paint(frame)};
  holder.append(magnifier)
 }
 function drawScene(){
  renderer.render(scene,cam);
  if(!magnifier)return;
  const show=frame?.stage===6&&tool.visible&&H>=248;
  magnifier.hidden=!show;
  if(!show)return;
  const side=Math.round(min(178,W*.205,H*.35)),x=15,y=101;
  const size=max(90,side);
  if(W<570){magnifier.style.left='auto';magnifier.style.right='12px'}
  else{magnifier.style.left=x+'px';magnifier.style.right='auto'}
  const top=W<570?10:y,left=W<570?W-12-size:x;
  magnifier.style.top=top+'px';
  magnifier.setAttribute('aria-pressed',String(showDetail));
  magnifier.textContent=showDetail?'刀尖特写　−':'刀尖特写　+';
  magnifier.style.width=size+'px';magnifier.style.height=showDetail?size+'px':'28px';
  if(!showDetail)return;
  const k=features[frame.idx].key,isHole=C.extra(k),inside=C.internal(k);
  const focus=tool.position.clone();
  const eye=isHole?v(1,.92,.5):inside?v(.38,.1,1):k==='step'?v(.95,-1,.6):k==='face'?v(1,.8,.64):polar(1,.4,.39);
  const up=isHole||inside||k==='step'||k==='face'?v(0,1,0):polar(1,0,1.38);
  if(k==='step')up.negate();
  if(inside)up.set(0,-1,0);
  if(isHole){focus.y+=.048;focus.z-=.015}
  else if(!inside)focus.addScaledVector(up,.055);
  const center=assembly.localToWorld(focus);
  lens.position.copy(center).add(eye.applyQuaternion(assembly.quaternion).normalize().multiplyScalar(8));
  lens.up.copy(up).applyQuaternion(assembly.quaternion);lens.lookAt(center);
  lens.zoom=1/((isHole?.183:.31)*assembly.scale.x);lens.updateProjectionMatrix();
  const vis=[traces.visible,target.visible];traces.visible=target.visible=false;
  renderer.setViewport(left,H-top-size,size,size);renderer.setScissor(left,H-top-size,size,size);renderer.setScissorTest(true);
  renderer.setClearColor(0x091422,1);renderer.render(scene,lens);
  renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);renderer.setClearColor(0,0);
  traces.visible=vis[0];target.visible=vis[1]
 }

 const graphFocus=v(1,.75,.35),graphNeighbor=v(.26,.86,.79);
 function paint(F){
  if(!F)return;clearHover(false);frame=F;adjust();if(!W||!H)return;
  const {stage:s,u,hero,idx,active,fail,check,track,quantity}=F;
  const unpack=s===0&&!hero&&u<.82,training=s===2&&u<.89;
  const keyNow=features[idx].key,isInner=C?.internal(keyNow),isAdded=C?.extra(keyNow);
  const cutting=cut??(nozzle?s===6&&keyNow==='bore':s===1&&u>.12&&!isAdded||isInner&&(s>=4||active));
  clipOverlay.value=+cutting;
  assembly.visible=!unpack&&!training;samples.visible=training;
  if(engine)engine.root.visible=false;
  if(unpack)engineShot(u);
  if(training){
   const appear=smooth(u*8),exit=1-smooth((u-.79)*10);
   samples.scale.setScalar(zoom*min(1.17,fullW/5.9)*(.55+.45*appear)*exit);
   samples.position.y=1.07;
   samples.children.forEach((g,i)=>{
    g.position.x=(i-1)*(1.91+.21*appear);g.rotation.x=.72+pitch-.58;g.rotation.y=u*2.75+yaw+i*.39
   })
  }
  if(assembly.visible){
   const enter=hero?1:s===0?mix(.55,1,smooth((u-.82)/.14)):s===2?smooth((u-.89)/.1):1;
   const lift=s===1&&!nozzle?.53:s===6?.08:0;
   const addition=!!(casing&&s===6&&isAdded);
   assembly.rotation.set(addition?pitch+.45:casing&&s===6&&isInner?pitch-.43:pitch,yaw,roll,'ZXY');
   assembly.scale.setScalar(zoom*enter*(nozzle?.9:.975)*(s===6?(addition?1.07:.83):s===1?(nozzle?.79:.72):s===5?.89:1));
   assembly.position.set(0,lift,0);
   if(active&&s!==6){
    assembly.scale.multiplyScalar(s===1?1.01:nozzle?1.045:isAdded?1.48:1.067);
    const focus=(faceAnchors.get(F.faceId)?.point||anchors[features[idx].key]).clone().applyEuler(assembly.rotation).multiplyScalar((isAdded?-.72:nozzle?-.29:-.14)*assembly.scale.x);
    assembly.position.add(focus)
   }
   const op=features[idx].key,fraction=sat(quantity-idx);
   const pass=indexPass(fraction);
   body.rotation.y=s!==6?0:casing?(cutting?0:casing.spin(op,fraction)):op==='flat'?-flatAngle(pass.i+pass.next)-.16:-fraction*tau*4;
   if(addition)assembly.position.add(polar(535*.00323,1.16,0).applyEuler(assembly.rotation).multiplyScalar(-.42*assembly.scale.x));
   const showStock=s===6||(s===7&&check==='before')||s===0&&!hero&&u>.92;
   cap.visible=cutting&&!(s===1&&nozzle);
   stock.visible=showStock;target.visible=s===6||s===7&&check==='overlay'||s===0&&!hero&&u>.92;
   if(showStock)for(const fn of stockUpdates)fn(s===6?quantity:0);
   for(const m of sheets){
    m.material.uniforms.cutting.value=+cutting;setTint(m,m.userData.index,casing&&m.userData.cad>999?0:.17,brand)
   }
   const split=s===1&&nozzle?smooth(u*3)*(.36+.17*sin(pi*u)):0;
   const scan=s===3&&!active?(nozzle?2.25:1.59)*(1-u*2):10;
   scanRing.visible=s===3&&!active;scanRing.position.y=scan;
   for(const m of objects){
    const id=m.userData.index,key=features[id].key,b=m.material.uniforms;
    b.cutting.value=+cutting;b.scanner.value=scan;
    m.position.y=nozzle?split*({face:.78,step:-.65,chamfer:.48,bore:0,outer:-.18,groove:-1.06,flat:.16}[key]):0;
    const chosen=id===idx;
    let intensity=0,shade=null,dim=0;
    if(casing&&s===6){
     const now=m.userData.cad===F.workFace?.id;
     intensity=now?1:chosen?.33:0;dim=chosen?0:.12
    }
    else if(F.graph){
     const face=m.userData.cad, picked=face===F.faceId;
     const lit=F.graph.ids.has(face);
     intensity=picked?1:lit?.82:0;
     dim=lit?0:.50;
     shade=picked?graphFocus:graphNeighbor;
    }
    else if(active){
     const exact=F.faceId&&F.faceId===m.userData.cad;
     intensity=chosen?(!F.faceId||exact?1:.35):0;dim=chosen?0:.35;
     if(exact)shade=colors[id].clone().multiplyScalar(1.28)
    }
    else if(hero){intensity=chosen?(nozzle?.30:.62):!nozzle&&key==='spot'?.66:!nozzle&&key==='slot'?.42:0;shade=brand}
    else if(s===1)dim=.35*smooth(u*2);
    else if(s===3){intensity=id<=idx?.86:0;dim=id>idx?.26:0}
    else if(s===4||s===5){intensity=chosen?.95:.08;dim=chosen?0:.22;if(chosen&&fail)shade=issue}
    else if(s===6){intensity=chosen?(op==='flat'&&flatIndex(m.userData.cad)===pass.i?.85:.38):0}
    else if(s===7&&check==='overlay'){intensity=.49;shade=id<Math.floor(u*features.length*1.45)?done:issue}
    setTint(m,id,intensity,shade,dim)
   }
   discrete.visible=s===1&&u>.04;
   if(discrete.visible){
    for(const [d,w,m] of points){
     d.position.copy(m.position);w.position.copy(m.position);
     d.visible=w.visible=!active||m.userData.index===idx
    }
    dotMat.opacity=smooth((u-.28)*4)*.79;meshLines.opacity=smooth(u*4)*.44
   }
   tool.visible=s===6;
   if(tool.visible&&casing){
    Object.entries(tools).forEach(([name,g])=>g.visible=name===op);
    casing.pose(tool,op,fraction,body.rotation.y)
   }else if(tool.visible){
    const isMill=op==='flat',bar=op==='bore';
    Object.entries(tools).forEach(([name,g])=>g.visible=name===(isMill||bar?op:'turn'));
    const f=pathAt(op,fraction);
    if(bar){f.x*=.93;f.z*=.93}
    const a=Math.atan2(f.x,f.z);
    if(isMill)f.applyAxisAngle(v(0,1,0),body.rotation.y);
    tool.position.copy(f);
    const dir=isMill?polar(1,0,a+body.rotation.y):bar?v(0,nozzle?-1:1,0):polar(1,op==='face'||op==='step'?2:.12,a).normalize();
    tool.quaternion.setFromUnitVectors(v(0,1,0),dir);
    if(isMill||bar)tool.rotateY(u*572)
   }
   // Lead moves are illustrative. Indexed cutters already have lift in their path.
   if(tool.visible&&F.lead)tool.translateY(F.lead*.42);
   traces.visible=s===5||s===6||s===7&&check==='path';
   traces.rotation.y=casing&&s===6?casing.spin(op,fraction):body.rotation.y;
   for(let i=0;i<paths.length;i++){
    const line=paths[i],cur=i===idx;
    line.visible=s===5?cur:s===7?true:track==='all'||track==='current'&&cur||track==='done'&&i<quantity;
    const n=line.geometry.attributes.position.count;
    line.geometry.setDrawRange(0,s===6&&track==='done'?Math.ceil(n*sat(quantity-i)):n);
    const past=line.userData.past;
    past.visible=cur&&s===6&&line.visible&&track!=='done';
    if(past.visible){
     const reached=Math.floor((n-1)*fraction);
     past.geometry.setDrawRange(0,reached+1);
     line.geometry.setDrawRange(reached,n-reached);
    }
    line.material.opacity=cur?.96:.52;line.material.color.set(cur&&track!=='done'?0x67ecff:i<quantity?0x67f5ab:0xc7abff)
   }
  }
  drawScene();hud(F,assembly.visible,cutting);
  document.getElementById('cut').setAttribute('aria-pressed',String(cutting))
 }
 function hit(e){
  if(!assembly.visible&&!engine?.root.visible)return;
  const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
  ray.setFromCamera(ndc,cam);
  if(!assembly.visible)return ray.intersectObjects(engine.hits,false)[0]?.object;
  for(const h of ray.intersectObjects(hitObjects,false)){
   const m=h.object.userData.proxy||h.object;if(!m.visible||!m.parent.visible)continue;
   const p=m.worldToLocal(h.point.clone());
   if(m.material.uniforms.cutting.value&&p.z>Math.abs(p.x)*.58)continue;
   return m
  }
 }
 function pick(e){
  const m=hit(e);
  if(!m)return;
  if(assembly.visible)onPick(m.userData.index,m.userData.cad);
  else onEngine(m.userData.part)
 }
 const labels=['进气道','风扇','低压压气机','高压压气机','环形燃烧室','高压涡轮','低压涡轮','尾喷管','同轴转轴'];
 const tip=document.createElement('span');tip.className='pickHint';tip.hidden=true;holder.appendChild(tip);
 let hovered=null,hoverFrame=0,restore;
 function clearHover(redraw=true){
  cancelAnimationFrame(hoverFrame);
  if(!hovered)return;
  restore();hovered=null;tip.hidden=true;canvas.style.cursor='';
  if(redraw)drawScene()
 }
 function previewHit(e){
  const m=hit(e);
  if(!m)return clearHover();
  if(m!==hovered){
   clearHover(false);hovered=m;
   const d=m.userData,u=m.material.uniforms;
   if(assembly.visible){
    const lang=document.documentElement.dataset.lang||'zh';
    const dL=window.LV_LAB_I18N?.[lang];
    const f=features[d.index],face=d.cad&&(C?C.byId(d.cad):window.nozzleSTEP.faces.find(a=>a.id===d.cad));
    const fName=dL?.features?.[nozzle?'daopen':'jixia']?.[f.key]?.[0]||f.name;
    const fOp=dL?.features?.[nozzle?'daopen':'jixia']?.[f.key]?.[1]||f.op;
    const sType=face?(face.demo?(lang==='en'?'Extension':lang==='ja'?'拡張サンプル':'新增示例'):(dL?.surfTypes?.[face.type]||face.type)):'';
    tip.textContent=fName+(face?' · '+(C?C.label(face):'#'+face.id)+' '+sType:' · '+fOp);
    tip.style.borderColor=f.color;
    const paint=u.paint.value.clone(),strength=u.selectPart.value,dim=u.dark.value;
    restore=()=>{u.paint.value.copy(paint);u.selectPart.value=strength;u.dark.value=dim};
    setTint(m,d.index,.81,colors[d.index].clone().multiplyScalar(1.12))
   }else{
    const lang=document.documentElement.dataset.lang||'zh';
    const pName=window.LV_ENGINE_I18N?.[lang]?.parts?.[d.part]?.[0]||labels[d.part];
    const goTxt=lang==='en'?'Inspect Engine ↗':lang==='ja'?'エンジンを見る ↗':'查看整机 ↗';
    tip.textContent=pName+' · '+goTxt;tip.style.borderColor='#5cdfff';
    const prev=u.emphasis.value;u.emphasis.value=.88;restore=()=>{u.emphasis.value=prev}
   }
   tip.hidden=false;canvas.style.cursor='pointer';drawScene()
  }
  const r=canvas.getBoundingClientRect();
  tip.style.left=max(4,min(W-tip.offsetWidth-5,e.clientX-r.left+12))+'px';
  tip.style.top=max(6,e.clientY-r.top-42)+'px'
 }
 canvas.onpointerleave=()=>clearHover();
 const pointers=new Map();let drag=false,origin=null;
 canvas.onpointerdown=e=>{
  clearHover();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);origin=[e.clientX,e.clientY];drag=pointers.size>1
 };
 const rotate=(x,y)=>{yaw+=x;pitch=max(-1.43,min(1.49,pitch+y));paint(frame)};
 const scale=q=>{zoom=max(.45,min(3.25,zoom*q));paint(frame)};
 canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId);
  if(!old){
   if(e.pointerType==='mouse'&&!frame?.playing){
    cancelAnimationFrame(hoverFrame);hoverFrame=requestAnimationFrame(()=>previewHit(e))
   }
   return
  }
  const [x,y]=[e.clientX,e.clientY];
  if(!drag&&Math.hypot(x-origin[0],y-origin[1])<5)return;
  drag=true;
  if(pointers.size>1){
   const p=[...pointers].find(([i])=>i!==e.pointerId)[1];
   scale(Math.hypot(x-p[0],y-p[1])/max(1,Math.hypot(old[0]-p[0],old[1]-p[1])))
  }else rotate((x-old[0])*.009,(y-old[1])*.008);
  pointers.set(e.pointerId,[x,y])
 };
 canvas.onpointerup=e=>{if(pointers.delete(e.pointerId)&&!drag)pick(e)};
 canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-max(-.3,min(.3,e.deltaY*.0014))))};
 function reset(){yaw=0;pitch=.58;zoom=1;cut=null;paint(frame)}
 canvas.ondblclick=reset;
 new ResizeObserver(()=>paint(frame)).observe(holder);
 return {paint,reset,rotate,scale,getCam:()=>[yaw,pitch,zoom],setCam:(y,p,z)=>{yaw=y;pitch=max(-1.43,min(1.49,p));zoom=max(.45,min(3.25,z));paint(frame)},toggle(){cut=document.getElementById('cut').getAttribute('aria-pressed')!=='true';paint(frame)},
  next(){cut=null},focus(i,id,stage){
   const key=features[i].key,k=flatIndex(id);
   if(casing){
    cut=null;zoom=1;yaw=0;pitch=.58;
    if(stage===6)return;
    if(C.extra(key)){
     const i=(id||C.pathGroups[key][0].id)%100-1;
     yaw=key==='slot'?-pi/24-i*pi/2:-i*tau/24;pitch=1.15
    }else if(C.internal(key))pitch=.08;
    else if(key==='step'||key==='outer')pitch=-.55;
    else if(key==='face')pitch=.94;
    else if(key==='groove')pitch=[222,230].includes(id)?.49:[224,232].includes(id)?-.49:.27;
    return
   }
   if(stage===6&&nozzle){yaw=0;pitch=key==='bore'?-.55:.53;zoom=1;return}
   yaw=k>=0?-flatAngle(k)-.18:key==='outer'?.42:0;
   const viewAngles={138:-.81,140:-.53,146:1.03,147:-1.37,148:-1.29,149:-.97,
     152:-1.08,155:-.75,156:-.22,157:.48,158:-.53,159:.42};
   pitch=viewAngles[id]??(key==='bore'?.98:nozzle&&key==='groove'?-.25:.56);
   zoom=1
  }}
};
