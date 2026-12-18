'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], T=THREE;
const pi=Math.PI,tau=pi*2,sin=Math.sin,cos=Math.cos,deg=pi/180,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
let seed=195810;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rnd=(lo,hi)=>mix(lo,hi,random()),pick=a=>a[Math.floor(random()*a.length)];
const v3=(x,y,z)=>new T.Vector3(x,y,z),color=c=>new T.Color(c);
function canvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
}
function tex(ctx,repeat=false){
 const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 return t;
}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,1,8000);

let renderer;
try{
 const canvas=$('#world'),options={alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false};
 const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
 if (context) renderer=new T.WebGLRenderer({canvas,context,...options});
}catch(e){console.warn(e)}
if(!renderer){$('#error').hidden=false;$('#loading').hidden=true}
if(renderer){
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const small=matchMedia('(max-width:740px)').matches;
const sun=new T.DirectionalLight(0xfff2d9,2.13);
sun.castShadow=true;
const res=Math.min(renderer.capabilities.maxTextureSize,small?2048:4096);
sun.shadow.mapSize.set(res,res);
Object.assign(sun.shadow.camera,{left:-1510,right:1510,top:1370,bottom:-1370,near:40,far:5300});
sun.shadow.bias=-0.000075;sun.shadow.normalBias=.48;
sun.target.position.set(862,0,595);
const hemi=new T.HemisphereLight(0xe4f2ff,0xd4dfec,1.89);
const fill=new T.DirectionalLight(0xfff6e9,.42);
fill.position.set(200,200,-540);scene.add(hemi,sun,sun.target,fill);
const dayMats=[],lights=[],animated=[],hits=[],hitMat=new T.MeshBasicMaterial({visible:false});
let phase=0;
const basic=c=>new T.MeshBasicMaterial({color:c}),mat=c=>new T.MeshLambertMaterial({color:c});
const textureLoader=new T.TextureLoader(),detailMaps={};
function detailTex(id){
 if(detailMaps[id])return detailMaps[id];
 const t=textureLoader.load(images[id],()=>{renderer.shadowMap.needsUpdate=true;labelsDirty=true});
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 return detailMaps[id]=t
}
function detailMat(m,isGround=false){
 m.onBeforeCompile=shader=>{
  shader.uniforms.cement={value:detailTex(isGround?'detail4':'detail2')};
  shader.uniforms.grass={value:detailTex('detail6')};
  shader.vertexShader='varying vec3 vSurface;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 localSurface=vec4(transformed,1.0);
    #ifdef USE_INSTANCING
      localSurface=instanceMatrix*localSurface;
    #endif
    vSurface=(modelMatrix*localSurface).xyz;
    #include <project_vertex>
  `);
  shader.fragmentShader='varying vec3 vSurface;uniform sampler2D cement;uniform sampler2D grass;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 coord=vSurface.xz+vec2(.613,1.)*vSurface.y;
    float isGrass=step(diffuseColor.r*1.25,diffuseColor.g)*step(diffuseColor.b*1.25,diffuseColor.g);
    float textureValue=texture2D(cement,coord/38.).r-.52;
    float turf=texture2D(grass,coord/46.).r-.5;
    diffuseColor.rgb*=1.+mix(textureValue*${isGround?'.48':'.19'},turf*.84,isGrass);
  `)
 };
 m.customProgramCacheKey=()=>isGround?'ground':'architecture';
 return m
}
const flat=detailMat(mat(0xffffff)),emit=basic(0xfff7df),lit=mat(0xf5faff);

const boxGeo=new T.BoxGeometry(),cylGeo=new T.CylinderGeometry(1,1,1,20),poleGeo=new T.CylinderGeometry(1,1,1,8),orbGeo=new T.IcosahedronGeometry(1,1),bushGeo=new T.IcosahedronGeometry(1,0),capGeo=new T.CylinderGeometry(1,1,1,64);
function spawn(g,m,cast=true,receive=true){
 const o=new T.Mesh(g,m);o.castShadow=cast;o.receiveShadow=receive;scene.add(o);return o
}
const groups=new Map(),dummy=new T.Object3D();
function stamp(g,x,y,z,w,h,d,c,a=0,m=flat,cast=true,rx=0,rz=0){
 const key=g.id+'_'+m.id+'_'+cast;
 if(!groups.has(key))groups.set(key,{g,m,cast,data:[]});
 dummy.position.set(x,y,z);dummy.rotation.set(rx,-a,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
 groups.get(key).data.push([dummy.matrix.clone(),color(c)]);
}
function flush(parent=scene){
 for(const {g,m,cast,data} of groups.values()){
  const o=new T.InstancedMesh(g,m,data.length);
  data.forEach(([mx,c],i)=>{o.setMatrixAt(i,mx);o.setColorAt(i,c)});
  o.castShadow=cast;o.receiveShadow=true;parent.add(o);
 }
 groups.clear()
}
// One drawing unit is about 52 cm. The positive z axis points south.
let frame=[0,0,0];
function wp(x,z){const [x0,z0,a]=frame;return [x0+x*cos(a)-z*sin(a),z0+x*sin(a)+z*cos(a)]}
function local(x,z,a,fn){const before=frame;frame=[...wp(x,z),a+frame[2]];fn();frame=before}
function box(x,y,z,w,h,d,c,a=0,m=flat,cast=true,rx=0,rz=0){
 const [X,Z]=wp(x,z);stamp(boxGeo,X,y,Z,w,h,d,c,frame[2]+a,m,cast,rx,rz)
}
function cyl(x,y,z,r,h,c,m=flat,n=20,cast=true){
 const [X,Z]=wp(x,z);stamp(n<16?poleGeo:n>24?capGeo:cylGeo,X,y,Z,r,h,r,c,frame[2],m,cast)
}
function ball(x,y,z,r,h,d,c,detail=false,a=0){
 const [X,Z]=wp(x,z);stamp(detail?orbGeo:bushGeo,X,y,Z,r,h,d,c,frame[2]+a)
}
function between(x1,z1,x2,z2,fn){
 const a=Math.atan2(z2-z1,x2-x1);local((x1+x2)/2,(z1+z2)/2,a,()=>fn(Math.hypot(x2-x1,z2-z1)))
}
function region(id,x,z,w,h,d,y=0,a=0){
 const [X,Z]=wp(x,z),o=new T.Mesh(boxGeo,hitMat);o.position.set(X,y+h/2,Z);o.rotation.y=-frame[2]-a;o.scale.set(w,h,d);o.updateMatrixWorld();o.name=id;hits.push(o)
}
function polygon(points){
 return new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
}
function slab(points,base,h,c,bevel=0){
 const g=new T.ExtrudeGeometry(polygon(points),{depth:h,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
 g.rotateX(-pi/2);const o=spawn(g,mat(c),false,true);o.position.y=base;return o
}
function mapped(points,y,ctx,left,top,w,h,m){
 const g=new T.ShapeGeometry(polygon(points));g.rotateX(-pi/2);
 const {position:p,uv}=g.attributes;
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-left)/w,1-(p.getZ(i)-top)/h);
 const o=spawn(g,m||detailMat(new T.MeshLambertMaterial({map:tex(ctx)}),true),false,true);o.position.y=y;return o
}
function smooth(points,n=6){
 return new T.CatmullRomCurve3(points.map(([x,z])=>v3(x,0,z)),true).getPoints(points.length*n).slice(0,-1).map(v=>[v.x,v.z])
}
function rounded(points,r=12){
 const a=[];
 points.forEach(([x,z],i)=>{
  function inset([x1,z1]){const t=Math.min(.36,r/Math.hypot(x1-x,z1-z));return [mix(x,x1,t),mix(z,z1,t)]}
  const p=inset(points[(i+points.length-1)%points.length]),q=inset(points[(i+1)%points.length]);
  for(let j=0;j<=6;j++){let t=j/6,s=1-t;a.push([p[0]*s*s+2*x*s*t+q[0]*t*t,p[1]*s*s+2*z*s*t+q[1]*t*t])}
 });return a
}
function changeLight(i){
 phase=i;document.body.dataset.light=['day','sunset','night'][i];
 const cam=sun.target.position;
 sun.position.copy(cam).add([v3(-945,920,540),v3(-1200,550,-420),v3(490,1040,-600)][i].multiplyScalar(1.75));
 sun.color.set([0xfff1df,0xffac61,0x9dc4ff][i]);sun.intensity=[2.52,2.85,.73][i];
 hemi.color.set([0xebf6ff,0xffe6f1,0x759bdb][i]);hemi.groundColor.set([0xd7e0f3,0xc3b6c8,0x35537c][i]);hemi.intensity=[1.28,1.13,.64][i];
 fill.intensity=[.36,.31,.11][i];
 lit.emissive.set([0x000000,0x854825,0xffbf6e][i]);
 for(const cb of dayMats)cb(i);
 renderer.shadowMap.needsUpdate=true
}


const boundary=rounded([[328,76],[1126,76],[1126,155],[1067,155],[1192,360],[1345,455],[1560,553],[1608,568],[1399,1118],[1330,1094],[1233,1085],[1190,1051],[1071,884],[412,1020],[332,799],[220,799],[220,455],[340,455],[343,162],[328,162]],18);
const footprint=rounded([[344,162],[1055,162],[1187,365],[1314,458],[1545,562],[1358,1086],[1241,1074],[1209,1057],[1073,873],[419,1009],[343,790],[228,790],[228,463],[347,461]],17);
const yi=smooth([[526,544],[524,512],[547,484],[584,468],[612,453],[633,433],[667,405],[684,407],[716,438],[715,454],[684,474],[663,482],[637,507],[596,523],[556,553],[539,560]]);
const lian=smooth([[810,536],[828,510],[848,496],[886,493],[905,503],[927,493],[948,510],[930,549],[932,585],[970,600],[1007,593],[1014,615],[987,643],[957,644],[920,623],[893,598],[871,579],[845,578]]);
const gw=1460,gh=1110,gx=190,gz=40,S=2.8;
const ground=canvas(gw*S,gh*S),g=ground;
g.scale(S,S);g.translate(-gx,-gz);
const land='#8fba68',pave='#e6e1d7',edge='#fcf8ee',street='#858f95',pathColor='#f2e7d0',lightRoad='#a9aeb0';
function stroke(p,c,w,dash=[],closed=false,ctx=g){
 ctx.beginPath();for(let [x,z]of p)ctx.lineTo(x,z);if(closed)ctx.closePath();
 ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])
}
function area(p,c,ctx=g){ctx.fillStyle=c;ctx.beginPath();for(let [x,z]of p)ctx.lineTo(x,z);ctx.closePath();ctx.fill()}
function rect(x,z,w,d,c,r=0,a=0){
 g.save();g.translate(x,z);g.rotate(a);g.fillStyle=c;g.beginPath();g.roundRect(-w/2,-d/2,w,d,r);g.fill();g.restore()
}
function disk(x,z,r,c){g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,tau);g.fill()}
function shadow(x,z,w,d,a=0,amt=.36){
 g.save();g.translate(x,z);g.rotate(a);g.scale(w,d);
 const f=g.createRadialGradient(0,0,.03,0,0,1);f.addColorStop(0,'rgba(24,43,43,'+amt+')');f.addColorStop(.55,'rgba(24,43,43,'+(amt*.53)+')');f.addColorStop(1,'rgba(24,43,43,0)');g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
}
function baseShadow(x,z,w,d){
 const [X,Z]=wp(x,z);for(let n=0;n<10;n++)rect(X,Z,w+n*2.35,d+n*2.35,'rgba(29,40,44,'+(.086-n*.0082)+')',n,frame[2])
}
function plinth(){
 slab(boundary,-23,14,0xd3e0e6,1.3);
 slab(boundary,-10,3.8,0x88afbc,.5);
 slab(boundary,-6.8,5.05,0xfcfaff,1);
 const shadowPad=canvas(1850,1480);shadowPad.translate(42,95);
 for(let [b,x,y,k] of [[58,24,44,.22],[25,10,26,.24],[8,0,9,.09]]){
  shadowPad.save();shadowPad.translate(x,y);shadowPad.filter='blur('+b+'px)';area(boundary,'rgba(24,62,81,'+k+')',shadowPad);shadowPad.restore()
 }
 const o=spawn(new T.PlaneGeometry(1850,1480),new T.MeshBasicMaterial({transparent:true,map:tex(shadowPad),depthWrite:false}),false,false);
 o.rotation.x=-pi/2;o.position.set(883,-27,645);o.renderOrder=-5;
}
function avenue(p,w){
 for(const [a,b] of [[w+11,'#c1c6c1'],[w+9,pave],[w+1.6,'#f8f6e8'],[w,'#727f8a']])stroke(p,b,a);
 for(const q of [-.32,-.16,.16,.32]){
  let dx=p[1][0]-p[0][0],dz=p[1][1]-p[0][1],l=Math.hypot(dx,dz);
  stroke(p.map(([x,z])=>[x+dz/l*w*q,z-dx/l*w*q]),'#f2f4ee',.46,[5.8,7.6])
 }
 stroke(p,'#ffecb0',.98)
}
function zebra(x,z,w,d,a=0){
 g.save();g.translate(x,z);g.rotate(a);
 for(let X=-w/2+1;X<w/2;X+=1.85)rect(X,0,.93,d,'#fcfcf3');g.restore()
}
function park(x,z,n,a=0){
 g.save();g.translate(x,z);g.rotate(a);rect(0,0,n*5.3+1,12,'#9b9f9e',1);
 for(let i=0;i<=n;i++)rect((i-n*.5)*5.3,0,.29,10.4,edge);
 rect(0,-5.1,n*5.3,.28,edge);g.restore();
 local(x,z,a,()=>{for(let i=0;i<n;i++)if(random()<.73)car((i+.5-n*.5)*5.3,0,pi/2)})
}
const parkPaths=[];
const primary=[
 [[856,153],[856,271]],[[391,491],[598,364],[665,339],[775,271],[968,271],[1186,514],[1254,622],[1530,763]],
 [[386,490],[386,785],[1020,785],[1218,614]],
 [[386,606],[519,606],[759,466],[961,466],[1122,696]],
 [[665,339],[796,486],[812,515]],[[1020,785],[1222,1066],[1365,1087]],
 [[957,469],[1039,359]],[[994,512],[1186,514]],[[700,503],[700,786],[730,788],[730,925]]
];
const secondary=[
 [[582,364],[582,176],[361,176],[361,360],[528,360],[543,400]],
 [[518,416],[518,605]],[[561,584],[561,786]],[[413,643],[560,643]],[[701,635],[560,635]],
 [[386,607],[238,607],[238,781],[386,781]],[[340,784],[422,998],[493,990],[729,926],[1012,867],[1075,868]],
 [[583,785],[583,928],[443,972]],[[391,865],[728,865]],[[883,785],[883,886]],[[729,735],[848,735],[848,784]],
 [[1234,629],[1180,561],[1167,513],[1234,434]],[[1170,658],[1167,945],[1206,1024]],[[1074,831],[1145,937],[1170,947]],
 [[1400,719],[1417,867],[1394,992],[1357,1065]],[[1307,690],[1290,645]]
];
function prepare(){
 plinth();
 g.fillStyle='#d5dad6';g.fillRect(gx,gz,gw,gh);
 area(boundary,pave);
 area(footprint,land);
 stroke(footprint,'#658961',3,[],true);
 // Stone plazas, paths and flowerbeds
 rect(472,264,210,165,pave,15);rect(458,282,54,30,land,8);
 rect(423,405,132,80,pave,8);
 rect(854,353,248,166,pave,13);
 rect(855,253,60,159,pave,6);
 rect(855,342,112,91,land,8);
 rect(855,341,31,113,pave,3);rect(855,342,126,17,pave,2);
 for(let i=24;i>0;i-=2)disk(855,342,i,i%6===0?'#baa388':pave);
 area([[948,445],[1032,373],[1146,499],[970,501]],pave);
 rect(1200,491,12,100,pave,2,.75);
 rect(1347,574,308,148,pave,15,.41);
 rect(1289,847,234,399,'#e1daca',100);
 area([[1034,785],[1164,676],[1205,774],[1174,949],[1117,907]],pave);
 rect(471,694,171,160,pave,6);rect(474,709,89,48,land,5);
 rect(630,668,133,189,pave,7);rect(621,676,42,38,land,6);
 rect(463,529,103,134,pave,7);rect(309,638,141,288,pave,5);
 rect(311,711,76,45,land,4);
 for(const [x,z,w,d] of [[512,829,137,62],[642,854,156,128],[824,826,122,84],[931,841,92,60],[843,760,85,40],[791,708,96,59],[314,527,110,66],[486,966,96,46]])rect(x,z,w,d,pave,4);
 for(const p of [
 [[661,342],[641,274],[678,224],[774,271]],[[610,210],[704,267],[738,263]],[[969,266],[1005,202],[1046,168]],[[965,268],[1108,308]],
 [[528,573],[666,497],[730,462]],[[502,484],[567,455],[604,421],[684,380]],[[808,465],[790,511],[755,528],[756,585],[775,612],[873,646],[951,721],[963,763]],
 [[700,572],[752,574],[840,562],[898,511],[917,475]],[[720,668],[778,650],[860,663],[910,684],[987,681],[1018,654],[1046,579]],
 [[830,759],[894,709],[1006,672],[1060,617]],[[1157,537],[1095,595],[1006,635]],
 [[580,593],[664,587],[692,557]],[[393,750],[452,706],[555,684]],
 [[777,467],[794,558],[856,577],[909,603],[946,595],[1017,575]],[[850,552],[913,530],[965,566],[1004,519]],
 [[998,505],[961,534],[988,577],[1042,537],[1107,600],[1147,557]],[[996,722],[1034,711],[1089,734]]
 ]){
  const pts=new T.CatmullRomCurve3(p.map(([x,z])=>v3(x,0,z))).getPoints(40).map(v=>[v.x,v.z]);
  parkPaths.push(pts);stroke(pts,'#c5b799',6.9);stroke(pts,pathColor,5.7);stroke(pts,'#ddcbaf',3,[1.3,3])
 }
 // Open approaches to pedestrian entrances and sightlines from the paths.
 rect(636,763,37,48,pave,5);rect(634,580,35,48,pave,5);rect(484,695,26,34,pave,3);
 for(const [arr,w]of [[secondary,9],[primary,14]]){
  for(const [lineW,c] of [[w+9,'#a5ae96'],[w+8,pave],[w+1.9,edge],[w,arr===primary?street:lightRoad]])
   for(const p of arr)stroke(p,c,lineW);
 }
 for(const p of primary.slice(1))stroke(p,'#f6edce',.56,[5.8,6]);
 for(const p of [yi,lian]){
  stroke(p,'#739a73',8,[],true);stroke(p,'#cdb89b',4,[],true);area(p,'#459eac')
 }
 avenue([[304,118],[1145,118]],59);
 avenue([[1377,1118],[1599,551]],39);
 for(const x of [568,991]){rect(x,118,x===568?470:171,9,'#e4e6d8',3);rect(x,118,x===568?467:168,7,'#71a055',3)}
 rect(855,121,81,62,'#76828a',2);
 rect(855,182,131,36,pave,5);rect(855,209,61,24,pave,3);rect(855,233,61,63,pave,2);zebra(817,118,55,8,pi/2);zebra(894,118,55,8,pi/2);zebra(855,149,58,8);
 for(const p of [[856,249,16,6],[813,271,14,5,pi/2],[995,785,13,6,pi/2],[564,777,14,5],[386,624,14,6],[420,785,14,6,pi/2],[687,367,14,6,-.7],[795,466,14,5,pi/2],[1011,512,13,5,pi/2],[749,785,12,5,pi/2]])zebra(...p);
 park(1048,422,13);park(717,829,10,pi/2);park(983,334,7,.82);park(506,193,10);park(468,619,12);
 for(const p of [[539,96,4.7,0,'双 港 东 大 街'],[1530,735,4.5,-1.195,'经 开 大 道']]){
  g.save();g.translate(p[0],p[1]);g.rotate(p[3]);g.font='600 '+p[2]*1.7+'px Microsoft YaHei';g.fillStyle='#f9ffff';g.textAlign='center';g.fillText(p[4],0,2);g.restore()
 }
}
function drawSports(){
 const white='#fffbee';
 g.save();g.translate(1281,869);g.rotate(-.021);
 rect(0,0,211,352,'#597f77',104);rect(0,0,202,344,'#c2503b',101);
 for(let i=0;i<=8;i++){
  const r=98-i*2.53;
  g.lineWidth=i===0||i===8?.84:.37;g.strokeStyle=white;g.beginPath();g.roundRect(-r,-71-r,2*r,142+2*r,r);g.stroke()
 }
 rect(0,0,154,296,'#75a860',77);
 for(let j=0;j<20;j++)rect(0,(j-9.5)*10.4,135,10.5,j%2?'#6cac48':'#57933e');
 g.lineWidth=.8;g.strokeRect(-63,-99,126,198);stroke([[-63,0],[63,0]],white,.7);
 g.beginPath();g.arc(0,0,17.4,0,tau);g.stroke();disk(0,0,1,white);
 for(const s of [-1,1]){
  g.save();g.scale(1,s);g.strokeRect(-37,69,74,30);g.strokeRect(-17.5,89,35,10);disk(0,78,.9,white);
  g.beginPath();g.arc(0,78,17,pi*1.17,pi*1.83);g.stroke();
  g.restore();
 }
 for(let i=0;i<8;i++){
  let x=-97+i*2.53;
  stroke([[x-1,70],[x+1,70]],white,.45);g.fillStyle=white;g.font='bold 2.5px Arial';g.fillText(8-i,x-.68,68)
 }
 g.restore();
 local(1281,869,-.021,()=>{
  for(let s of [-1,1]){
   for(let x of [-7,7])box(x,2.4,s*99,.44,4.8,.44,0xffffff);
   box(0,4.8,s*99,14,.4,.4,0xffffff);box(0,2,s*102,14,4,.3,0xd6e0d9)
  }
  region('field',0,0,199,2,338)
 });
 function court(x,z,a,type){
  g.save();g.translate(x,z);g.rotate(a);
  rect(0,0,35,61,'#ca7962');rect(0,0,29,55,type?'#428ac1':'#4b9681');
  g.strokeStyle=white;g.lineWidth=.44;g.strokeRect(-14,-26,28,52);g.strokeRect(-14,-26,28,26);
  if(!type){
   g.beginPath();g.arc(0,0,3.4,0,tau);g.stroke();
   for(let s of [-1,1]){
    g.save();g.scale(1,s);g.fillStyle='#de956e';g.fillRect(-4.5,15,9,11);g.strokeRect(-4.5,15,9,11);
    g.beginPath();g.arc(0,15,3.7,0,tau);g.stroke();
    g.beginPath();g.arc(0,23,12,pi,2*pi);g.stroke();g.restore()
   }
  }else{g.strokeRect(-11,-26,22,52);g.strokeRect(-11,-15,22,30);g.strokeRect(-11,-15,11,30)}
  g.restore();
  local(x,z,a,()=>{if(!type){for(let s of [-1,1]){
   box(0,3,s*27,.51,6,.51,0xefeee6);box(0,5.9,s*25.8,.5,.5,3,0xe9eeed);
   box(0,6.6,s*24,3.5,2.1,.23,0xffffff);box(0,6,s*23,.9,.16,.95,0xc85031)
  }}else box(0,1,0,29,2,.31,0xc6dae1)})
 }
 for(let x of [1123,1159])for(let z of [389,451]){const a=-.69;court(1157+(x-1141)*cos(a)-(z-420)*sin(a),417+(x-1141)*sin(a)+(z-420)*cos(a),a,false)}
 for(let z of [748,810,872])court(1142,z,0,z===872);
 court(1106,815,0,true);
}
function surface(){
 const w=g.canvas.width,h=g.canvas.height;
 const speck=canvas(256),pixels=speck.createImageData(256,256);
 for(let i=0;i<pixels.data.length;i+=4){let k=rnd(0,255);pixels.data.set([k,k,k,255],i)}
 speck.putImageData(pixels,0,0);
 g.save();g.resetTransform();g.globalCompositeOperation='soft-light';g.globalAlpha=.135;
 g.fillStyle=g.createPattern(speck.canvas,'repeat');g.fillRect(0,0,w,h);
 g.globalAlpha=.106;g.scale(17,17);g.fillRect(0,0,w/17,h/17);g.restore();
 mapped(boundary,.22,g,gx,gz,gw,gh)
}


const ivory=0xf2efe6,white=0xfffdf5,trim=0xd1d5cf,blue=0x46687d,stone=0xd7c9b3,terracotta=0xc76546;
const walls={},faces={};
const types={
 classroom:['#f3f0e6','#385872','#7397ae',7,8,115,52,4],
 laboratory:['#ede5d6','#2d475b','#507c94',0,9,128,45,6],
 curtain:['#8aabb6','#34586d','#7db0c8',1,2,126,69,5],
 house:['#ebd8bd','#426680','#8a9aa6',13,10,102,47,4],
 dorm:['#f4e4cf','#486782','#7693a5',7,8,114,50,5],
 library:['#fff7e4','#2b6278','#85b5c3',5,4,118,61,6],
 cafe:['#ffe6cd','#5d7582','#97b8be',4,8,120,50,4]
};
function wallMaterial(type){
 if(walls[type])return walls[type];
 const [base,deep,sky,x,y,w,h,div]=types[type],ctx=canvas(1024,576),night=canvas(1024,576);
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  ctx.save();night.save();ctx.translate(i*128,j*72);night.translate(i*128,j*72);
  function fill(c,x,y,w,h,context=ctx){context.fillStyle=c;context.fillRect(x,y,w,h)}
  fill(base,0,0,128,72);fill('#000',0,0,128,72,night);
  fill('#303b445f',x-1,y-3,w+3,h+5);
  let gradient=ctx.createLinearGradient(0,y,0,y+h);gradient.addColorStop(0,deep);gradient.addColorStop(.82,sky);gradient.addColorStop(1,'#365a69');
  fill(gradient,x,y,w,h);
  const on=random()>.47,light=pick(['#ffd181','#ffdc9e','#fff8cf','#ffe6b5','#fff9e7']);
  if(on)fill(light,x,y,w,h,night);
  for(let k=0;k<div;k++){
   const u=x+k*w/div;
   if(random()<.64)fill(pick(['#bbe0ea33','#1329413b','#ffffff1a','#193a4961']),u,y,w/div,h);
   if(random()<.27&&type!=='curtain'){
    const height=rnd(6,h*.86);fill('#c3ced1a6',u,y,w/div,height);fill('#63523996',u,y,w/div,height,night)
   }
   fill('#b0bec2',u,y,1.65,h);fill('#342613',u,y,1.65,h,night)
  }
  const p=type==='curtain'?'.5':'.32';
  fill('#c7d0cd',x,y+h*p,w,1.65);fill('#33231e',x,y+h*p,w,1.65,night);
  fill('#0000002c',x,y,w,3);fill('#fff7e6',x-1,y+h,w+2,1.2);
  if(type==='dorm'){
   fill('#c47755',3,56,122,7);fill('#fbf1db',1,53,126,3);
   for(let k=0;k<12;k++)fill('#c2c9c7',7+k*10,38,1,15);
   fill('#d6dcdb',3,38,122,2)
  }
  if(type==='classroom'||type==='house')fill('#cf8669',0,1,4,68);
  fill('#84786335',0,70,128,2);ctx.restore();night.restore()
 }
 const m=new T.MeshStandardMaterial({map:tex(ctx,true),roughness:.55,emissiveMap:tex(night,true),emissive:0xffffff,emissiveIntensity:0});
 dayMats.push(i=>m.emissiveIntensity=[0,.31,1.22][i]);walls[type]=m;return m
}
function facade(x,y,z,w,h,nx,ny,a,type){
 const [X,Z]=wp(x,z),ang=a+frame[2],dx=cos(ang)*w/2,dz=sin(ang)*w/2;
 const batch=faces[type]??={p:[],t:[],idx:[]},i=batch.p.length/3;
 batch.p.push(X-dx,y,Z-dz,X+dx,y,Z+dz,X+dx,y+h,Z+dz,X-dx,y+h,Z-dz);
 batch.t.push(0,0,nx/8,0,nx/8,ny/8,0,ny/8);batch.idx.push(i,i+1,i+2,i+2,i+3,i)
}
function finishWalls(){
 for(let [type,b] of Object.entries(faces)){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.t,2));g.setIndex(b.idx);g.computeVertexNormals();
  spawn(g,wallMaterial(type),false,true)
 }
}
function sign(x,y,z,w,h,a,label,c='#98392e',bg='',size=96){
 const b=canvas(768,Math.max(64,Math.round(768*h/w)));const H=b.canvas.height;
 if(bg){b.fillStyle=bg;b.fillRect(0,0,768,H)}
 if(label==='@'){const im=new Image();im.onload=()=>{b.drawImage(im,0,0,768,H);b.globalCompositeOperation='source-in';b.fillStyle=c;b.fillRect(0,0,768,H);m.map.needsUpdate=true};im.src=images.name}
 else{
  b.font='bold '+Math.min(size,H*.8)+'px "Microsoft YaHei",sans-serif';b.fillStyle=c;b.textAlign='center';b.textBaseline='middle';b.fillText(label,384,H/2,750)
 }
 const m=new T.MeshBasicMaterial({map:tex(b),transparent:true,depthWrite:false});
 const [X,Z]=wp(x,z),o=spawn(new T.PlaneGeometry(w,h),m,false,false);o.position.set(X,y,Z);o.rotation.y=-frame[2]-a
}
function stairs(x,z,w,a=0){
 local(x,z,a,()=>{for(let k=0;k<5;k++)box(0,.32+k*.13,-k*.96,w-k*.5,.44+k*.26,1.1,k%2?trim:ivory)})
}
function roof(w,d,h,red=false){
 const steel=red?0xb66345:pick([0x9da9ac,0xaab6bb,0xb3b9b6,0xb2b7b3]);
 box(0,h+.39,0,w+1.75,.95,d+1.6,white);box(0,h+1,0,w-.8,.38,d-.9,steel);
 for(const s of [-1,1]){
  box(0,h+1.7,s*(d/2-.12),w+.6,1.85,.7,ivory);
  box(s*(w/2-.14),h+1.7,0,.7,1.85,d+.33,ivory)
 }
 if(w>29&&d>15){
  const count=Math.floor(w/39)+1;
  for(let j=0;j<count;j++){
   let X=w*((j+.5)/count-.5),Z=rnd(-.16,.16)*d;
   box(X,h+2.9,Z,9,3.4,6.5,trim);box(X,h+4.75,Z,10,.6,7.3,white);
   if(j%2===0)for(let k=0;k<3;k++){
    box(X-4+k*4,h+2,-d*.32,3,1.65,3.1,0xe0e2da);
    cyl(X-4+k*4,h+2.9,-d*.32,1,.2,0x7a8b8f,flat,8,false)
   }
  }
  for(let i=1;i<Math.floor(w/10);i++)box(i*10-w/2,h+1.25,0,.22,.18,d-1,red?0xd09d83:0xc5ced0,0,flat,false)
 }
}
function block(id,x,z,w,d,n,type='classroom',a=0,opt={}){
 const floor=opt.floor||(['dorm','house'].includes(type)?6.12:7.34),h=floor*n+.85,body=opt.body||(['dorm','house'].includes(type)?0xe9d3bc:ivory);
 local(x,z,a,()=>{
  region(id,0,0,w,h+3,d);baseShadow(0,0,w,d);box(0,h*.5,0,w,h,d,body);
  const glass=type==='curtain',bay=opt.bay||(type==='dorm'?7:12),ends=opt.ends||type;
  for(let s of [1,-1]){
   let span=w-(glass?.3:2.3), side=d-2.5;
   facade(0,1.35,s*(d*.5+.05),span,n*floor-.95,Math.max(1,Math.round(span/bay)),n,s===1?0:pi,type);
   if(!opt.blank)facade(s*(w*.5+.06),1.35,0,side,n*floor-.95,Math.max(1,Math.round(side/11)),n,-s*pi/2,ends);
   box(0,1.12,s*d*.5,w+.45,2,.48,0xb5b4aa);
   if(!glass){
    const bays=Math.max(1,Math.round(span/bay));
    for(let j=0;j<=bays;j+=type==='dorm'?3:2)box(span*(j/bays-.5),h*.5,s*(d*.5+.27),j===0||j===bays?1.42:.86,h+.2,.84,opt.ribs||body);
    for(let j=1;j<=n;j++){
     box(0,j*floor+.45,s*(d*.5+.52),w+.9,.6,type==='dorm'?2.7:1.3,white);
     if(j<n&&type==='dorm')box(0,j*floor+1.1,s*(d*.5+1.5),w,.9,.28,terracotta)
    }
   }
  }
  roof(w,d,h,opt.red);
  if(opt.door){
   const s=opt.door,ai=s===1?0:pi;
   local(0,0,ai,()=>{
    const sz=Math.min(25,w*.53);
    facade(0,.51,d/2+.75,sz,7.2,3,1,0,'curtain');
    box(0,8.24,d*.5+3.3,sz+5,1.05,9,white);
    box(0,7.57,d*.5+3.4,sz+5,.37,9,blue);
    for(let x of [-sz/2,sz/2])cyl(x,4.1,d*.5+6,.57,8.2,ivory);
    stairs(0,d*.5+7,sz+4);
    if(opt.name)sign(0,8.36,d*.5+7.9,sz,1.85,0,opt.name,'#fff6df','#204962')
   })
  }
 });return h
}
function campus(){
 // Open courtyards facing the gate
 block('one',855,420,144,43,6,'classroom',0,{door:-1,name:'1 号 教 学 楼'});
 for(const s of [-1,1]){
  const x=855+s*84;
  block('one',x,340,59,51,4,'classroom',0,{door:-1});
  block('one',x,387,51,33,5,'classroom');
  block('one',855+s*60,348,13,18,6,'curtain');
  block('one',855+s*67,385,15,24,6,'curtain');
  block('one',x,365,17,18,4,'curtain');
  box(x,29.9,307,65,1.7,21,ivory);
  for(let j of [-27,-14,0,14,27])cyl(x+j,15,300,.96,30,ivory);
  for(let i=0;i<5;i++)box(x,30,302+i*3.2,63,1,1.4,white);
  box(x,2,300,62,2,8,trim);
  box(855+s*47,23,442,4.6,46,2.3,white)
 }
 for(let s of [-1,1])box(855+s*11,8.7,383,3,17.2,4,stone);
 box(855,17.4,383,25,2.6,4,stone);box(855,46.6,420,32,4,27,ivory);
 facade(855,8.4,441.68,86,30,8,4,0,'curtain');
 // Teaching courtyards and lakeside library
 block('two',482,667,145,23,6,'classroom',0,{door:1,name:'2 号 教 学 楼'});
 block('two',415,706,19,58,5,'curtain');
 block('two',462,750,113,26,5,'classroom',0,{door:1});
 block('two',537,669,14,28,6,'curtain');
 block('two',410,739,20,17,6,'curtain');
 block('three',1050,462,114,40,5,'classroom',0,{door:1,name:'3 号 教 学 楼'});
 block('three',991,449,27,46,5,'curtain',.68);
 block('business',638,614,77,26,6,'laboratory',0,{door:-1,name:'商 学 院'});
 block('business',658,592,29,17,6,'curtain');
 block('library',592,687,25,87,8,'library');
 block('library',634,655,61,20,8,'library');
 block('library',673,667,18,43,8,'curtain');
 block('library',636,723,100,37,8,'library');
 for(let i=-4;i<=4;i++){
  const x=i*10,h=58,z=747-5*cos(i*.28),a=.14*sin(i*.28);
  local(636+x,z,a,()=>{
   facade(0,2,0,10.6,h-3,1,8,0,'curtain');box(-5,h/2,.35,.75,h,1.1,ivory);
   box(0,h+1.5,-3,10.8,2.4,8,white);
   for(let j=2;j<8;j++)box(0,7.3*j,0,10.8,.69,1.2,stone)
  })
 }
 facade(636,1,743,25,8.3,4,1,0,'curtain');
 for(let x of [622,650]){
  cyl(x,5.4,751,1.04,10.5,white);box(x,11.3,751,1.8,1.1,1.8,white)
 }
 box(636,10.7,748,38,1.44,13,ivory);box(636,10,748,37,1,13,0x41677b);stairs(636,758,39);
 sign(636,10.75,754.6,18,2.04,0,'图 书 馆','#faf0df','#254b60',125);
 for(let x of [590,682])box(x,32,744,6,64,11,white);
 sign(636,61.3,746,29,6.3,0,'图 书 馆','#b13d22','#fff7ed',150);
 // Stepped wings around the laboratory square
 block('lab',458,237,114,35,11,'laboratory',0,{door:1,name:'综 合 实 验 楼'});
 block('lab',454,210,109,20,5,'laboratory');
 block('lab',539,237,50,34,5,'laboratory');
 block('lab',544,271,40,31,4,'laboratory');
 block('lab',395,286,28,85,5,'laboratory',0,{ends:'curtain'});
 block('lab',437,332,91,34,4,'laboratory');
 block('lab',467,304,24,22,3,'curtain');
 block('lab',397,237,14,37,11,'curtain');
 for(let x of [418,493])box(x,42,255,2,85,2,white);
 for(let j=0;j<4;j++)for(let i=0;i<10;i++){
  box(409+i*10,83.7,226+j*5,9.4,.55,4.7,0x536f7a,0,flat,true,-.22)
 }
 // Entrance stone and terraced forecourt of the laboratory complex
 local(513,318,-.57,()=>{
  box(0,1.74,0,32,3.5,3.2,0xe3dbc9);box(0,3.52,0,32.2,.32,3.5,ivory);
  sign(0,2.06,1.68,27,3,0,'综 合 实 验 楼','#904627','',90);
  for(let s of [-1,1]){
   box(s*19,.93,0,6,1.21,6,stone);ball(s*19,2.82,0,2.64,2.2,2.55,0x507c3c,true)
  }
 });
 for(let n=0;n<3;n++)cyl(467,.58+.28*n,282,13-n*1.25,1.1,n===2?0x87a65a:0xdfd7c8,flat,64);
 for(let i=0;i<16;i++)ball(467+9.1*cos(tau*i/16),1.81,282+9.1*sin(tau*i/16),2.1,.94,2.18,i%2?0xf09a6b:0x68a449,true);
 for(let j=0;j<8;j++){
  const x=396+j*11.4;
  box(x,32,347,10,1.53,2.05,0xfaf5e9);box(x,26,349.66,1.3,9.5,1.1,0xf8f2e9)
 }
 // Student and staff areas
 block('food',311,569,112,40,3,'cafe',0,{door:1,name:'第 一 食 堂'});
 block('food23',463,538,84,84,3,'cafe',0,{door:1,name:'第 二 、 三 食 堂'});
 block('shop',306,503,92,25,2,'laboratory',0,{door:1});
 const dorms=[[317,633,113,30,0],[248,704,98,25,pi/2],[319,751,104,29,0],[431,838,59,27,.05],[523,822,106,39,0],[647,888,116,36,0],[647,810,114,39,0],[430,404,111,43,0],[928,831,79,36,0]];
 dorms.forEach(([x,z,w,d,a],j)=>{
  const id='dorm'+(j+1);
  let h=block(id,x,z,w,d,6,'dorm',a,{door:1,red:j<5,name:'第'+'一二三四五六七八九'[j]+'公寓'});
  local(x,z,a,()=>{
   for(let s of [-1,1])box(s*w*.32,h*.5,-d/2,6,h+3,5,0xe7ad87);
   for(let k=-1;k<=1;k++)box(w*.28*k,h+2.4,d*.33,15,1.33,3.1,0x7395aa,0,flat,true,.35);
  })
 });
 block('dorm4',411,817,35,23,6,'dorm',0,{red:true});
 for(const p of [[820,851,99,19],[820,806,93,19],[790,707,79,23],[868,748,41,19]])block('home',...p,6,'house',0,{red:true});
 block('clinic',916,761,50,22,2,'classroom',0,{door:1,name:'卫 生 所'});
 block('work',491,963,87,32,2,'laboratory',-.18,{door:1});
 block('power',581,943,40,20,1,'house',-.16);block('power',707,906,22,15,1,'house');
 gym();entrance();finishWalls()
}
function gym(){
 local(1341,564,.404,()=>{
  baseShadow(0,0,273,116);region('gym',0,0,277,37,122);
  box(0,10,0,270,20,105,ivory);
  for(let s of [-1,1]){
   const x=s*76;
   box(x,18,0,113,36,102,stone);
   facade(135.15*s,2.1,0,99,7,10,1,-s*pi/2,'curtain');
   facade(132.65*s,22.4,0,99,11.3,10,2,-s*pi/2,'curtain');
   for(let j=-5;j<=5;j++)box(135.2*s,17.1,j*10,1.3,34,1.42,ivory);
   box(135*s,20.1,0,5,1.7,105,white);
   for(let q of [-1,1]){
    facade(x,5,q*51.3,110,28,9,3,q===1?0:pi,'curtain');
    facade(x,2,q*52.7,108,6.6,10,1,q===1?0:pi,'curtain');
    for(let i=-5;i<5;i++){
     box(x+i*10+5,15,q*52.64,8.5,9.3,.21,0xddd2bb);
     for(let j=0;j<3;j++)box(x+i*10+5,17.4+j*.65,q*52.98,7.65,.23,.55,0xf5f2e7)
    }
    box(x,24,q*52,113,2.1,4,ivory);
    box(x,9,q*53,115,1.15,6,ivory);
    for(let i=-5;i<=5;i++)box(x+i*10,17.7,q*53,1.4,35,2,ivory)
   }
   for(let i=-9;i<=9;i++){
    const u=i*6.1,y=41-u*u*.00165;
    box(x,y,u,119,2.5,6.6,0xdce5e7,0,flat,true,u*.0033);
    for(let k=-5;k<=5;k++)box(x+k*10,y+1.5,u,.75,.56,6.65,0xf9f9f1,0,flat,true,u*.0033)
   }
   for(let q of [-1,1])box(x,36.3,54*q,120,2.5,3,white)
  }
  facade(0,1,52.8,39,19,5,3,0,'curtain');box(0,21,0,41,2,110,white);
  box(0,12,60,49,1.3,17,ivory);stairs(0,70,45);
  box(0,11.32,60,49,.31,17,0x3f647a);
  for(let x of [-21,-13,13,21])cyl(x,6,65,.66,11.6,ivory);
  for(let x of [-17,17]){
   for(let j=0;j<2;j++)box(x,7,55+6*j,4.8,13,1.5,stone)
  }
  for(let x of [-92,-46,46,92]){
   box(x,1.18,62,29,1.7,5.1,stone);
   for(let j=-6;j<=6;j++)ball(x+2.14*j,2.37,62,1.81,1.34,2.3,j%3?0x659449:0x84a656,true)
  }
  for(let j=-2;j<=2;j++)box(j*7.7,22.46,0,5,1,69,0x94abba);
  sign(0,15.6,54,25,5,0,'体 育 馆','#fdf8ec','#204862',130);
 });
 local(1178,843,-.021,()=>{
  for(let j=0;j<9;j++)box(7-j*2.1,1+j*.62,0,2.13,1.35+j*1.25,159,j%3?0x83aabe:0xd8d8cc);
  for(let i=-3;i<=3;i++)box(-9,10,i*24,1.4,20,1.5,white);
  box(0,20,0,24,1.7,164,0xeaece8,0,flat,true,0,.09);
  for(let j=-10;j<=10;j++)box(0,21.15,j*8,24,.45,.5,white,0,flat,true,0,.09)
 })
}
function entrance(){
 local(855,189,0,()=>{
  region('gate',0,0,125,19,20);
  for(let s of [-1,1]){
   const x=s*39;
   box(x,10,0,13,20,13,0xd8c5a4);
   for(let j=1;j<7;j++)box(x,j*2.69,-6.51,13,.055,.09,0x9e947e);
   for(let j=-2;j<=2;j++)box(x+j*2.5,9.96,-6.55,.054,19.95,.10,0x9e947e);
   for(let i=0;i<3;i++)box(s*(31+1.65*i),12.5-i*.61,0,1.33,25-i*1.22,15.2,0xbc4f3b);
   box(s*45,6.2,0,9,12.4,12,stone);box(s*52,3.8,0,16,7.6,12,ivory);
   facade(s*53,1.8,-6.2,12,4.8,3,1,pi,'curtain');
   box(s*48,8.5,0,32,1.07,16.55,white);
   box(s*36,14.18,0,25,1.36,19,white);
   for(let j=0;j<3;j++)box(x,16+j*1.2,-6.6,5,.51,.53,terracotta);
   for(let i=0;i<17;i++){
    let X=s*(26.4+i*.27);
    box(X,2.1,0,.16,3.9,.15,0x999e98);
    for(let k of [-1,1])box(X,1.98,0,.14,3.9,.13,0xb5bdb7,0,flat,false,0,k*.41)
   }
   for(let i=0;i<2;i++)box(s*28.5,3.34*i+.6,0,4.8,.14,.16,0x687e86)
  }
  box(0,2.82,0,32,5.2,4.2,0xc3b89f);
  box(0,5.46,0,31.65,.23,4.08,0xd3c6ae);
  for(let s of [-1,1]){
   cyl(s*40,25,0,.11,14,0x8096a0,flat,8);
   
   box(s*47,4.1,-6.4,4,7.5,.24,0x5d6d71);box(s*47,5.4,-6.6,3.6,4.3,.14,0x344e60);
   for(let j=-2;j<=2;j++)box(s*49+j*4.2,7.85,-5.7,1.66,.29,.77,white,0,lit)
  }
  sign(0,3.44,-2.15,27,3.54,pi,'@','#9e3427');
  for(let j=-16;j<=16;j++)ball(j,.75,-3.9,1.45,.7,1.6,pick([0xa3ab47,0x7a9239,0x6f913b]),true);
  for(let s of [-1,1])for(let z of [20,55])lamp(s*25,z,1.48);
  box(0,.5,39,10,1.5,53,0xa6aba2);box(0,1.5,39,9.4,1,52,0x63843c);
  for(let i=0;i<20;i++)ball(0,2.2,19+i*2,3,1.1,2,i%2?0xd86d4e:0xf7c55f)
 })
}


function car(x,z,a){
 walkBlock(x,z,8.8,3.7,a);
 local(x,z,a,()=>{
  const col=pick([0xeff4f1,0x426081,0x47535f,0xf5f2eb,0xb64c3c,0x9ca9ab,0xfffcf8,0x344653]);
  box(0,1.31,0,8.6,1.8,3.54,col);box(-.3,2.38,0,5.08,1.52,3.17,0x3f5360);box(-.4,3.17,0,4.59,.28,3.24,col);
  for(let s of [-1,1]){
   for(let j of [-1,1])box(s*2.7,.76,j*1.72,1.18,1.32,.37,0x364045);
   box(4.35,1.43,s*1.16,.19,.56,1,white,0,lit);box(-4.33,1.43,s*1.16,.19,.56,.98,0xb5382a)
  }
  const [X,Z]=wp(0,0);shadow(X,Z,6,3,frame[2],.54)
 })
}
function lamp(x,z,k=1){
 const [X,Z]=wp(x,z),h=k*9.3;walkBlock(X,Z,k*.53,k*.53);
 cyl(x,h*.5,z,k*.18,h,0x54636c,flat,8);cyl(x,1,z,k*.41,2,0x495160,flat,8);
 cyl(x,h,z,k*.84,.51,white,lit,8);cyl(x,h+.4,z,k,.31,0x54636c,flat,8);
 if(k>1.3)for(let i=0;i<5;i++){
  const a=i/5*tau;
  box(x+cos(a)*1.1,h,z+sin(a)*1.1,2.5,.15,.19,stone,a);
  stamp(orbGeo,X+cos(a)*2.1,h+.7,Z+sin(a)*2.1,.71,.71,.71,0xfff3db,0,lit)
 }
 lights.push(X,h,Z);
}
function nightGlow(){
 const c=canvas(128),gr=c.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.13,'rgba(255,244,198,.88)');gr.addColorStop(.41,'rgba(255,200,125,.31)');gr.addColorStop(1,'rgba(255,167,61,0)');
 c.fillStyle=gr;c.fillRect(0,0,128,128);
 const m=new T.PointsMaterial({map:tex(c),transparent:true,size:45,blending:T.AdditiveBlending,depthWrite:false,opacity:1});
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(lights,3));const o=new T.Points(geom,m);scene.add(o);
 const glow=tex(c);const m2=new T.MeshBasicMaterial({map:glow,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false});
 const plane=new T.PlaneGeometry(37,37).rotateX(-pi/2);for(let i=0;i<lights.length;i+=3)stamp(plane,lights[i],.53,lights[i+2],1,1,1,0xffdf88,0,m2,false);
 const fmat=new T.MeshBasicMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const flood=new T.PlaneGeometry(290,355).rotateX(-pi/2);
 const fieldLight=spawn(flood,fmat,false,false);
 fieldLight.position.set(1281,.56,868);
 const lightTexture=canvas(256);const lf=lightTexture.createRadialGradient(128,128,0,128,128,126);
 lf.addColorStop(0,'#eff9ff');lf.addColorStop(.56,'#d4f1ffd6');lf.addColorStop(1,'#def7ff00');
 lightTexture.fillStyle=lf;lightTexture.fillRect(0,0,256,256);fmat.map=tex(lightTexture);
 dayMats.push(i=>{fmat.opacity=[0,.04,.14][i];o.visible=i>0;m.opacity=i===1?.49:.98;m2.opacity=[0,.18,.52][i];m2.visible=i>0})
}
function walk(p,spacing,cb,offset=0){
 for(let i=1;i<p.length;i++){
  let [x,z]=p[i-1],[u,v]=p[i],d=Math.hypot(u-x,v-z),n=Math.max(1,Math.floor(d/spacing)),a=Math.atan2(v-z,u-x);
  for(let j=0;j<n;j++){
   let t=(j+.5)/n;cb(mix(x,u,t)-sin(a)*offset,mix(z,v,t)+cos(a)*offset,a,j)
  }
 }
}
function streets(){
 for(let p of primary.slice(1))walk(p,56,(x,z)=>lamp(x,z),10.2);
 for(let i=0;i<7;i++){
  const x=362+1160*(i/12);
  if(x<796||x>916){if(x<1102)car(x, i%2?100:134,i%2?pi:0)}
 }
 for(let x=360;x<1120;x+=44)if(x<791||x>917)lamp(x,118,1.2);
 walk([[1380,1108],[1593,570]],61,(x,z,a,j)=>car(x,z,a+(j%2?pi:0)),9);
 walk([[1373,1108],[1587,570]],42,(x,z)=>lamp(x,z,1.3),-15);
 for(let [x,z,a] of [[387,679,pi/2],[635,785,0],[732,407,.8],[632,313,-.57],[999,309,.84],[905,270,0],[756,787,pi],[1050,584,.82],[539,594,-.5],[912,466,0],[1099,716,2.35]])car(x,z,a);
 for(const p of [[[348,175],[784,175]],[[929,175],[1056,175],[1179,365]],[[349,178],[349,458],[225,459],[225,793],[339,793],[415,1013],[1074,880]],[[1219,1066],[1365,1090],[1549,598]]]){
  for(let i=1;i<p.length;i++)between(...p[i-1],...p[i],w=>{
   box(0,1.2,0,w,1.86,1.09,stone);box(0,3.91,0,w,.46,.74,0x647c7d);
   for(let j=-w/2;j<=w/2;j+=3.4)box(j,2.75,0,.29,2.53,.39,0x526167);
   for(let j=-w/2;j<=w/2;j+=17)box(j,2.42,0,1.8,4.7,1.83,ivory)
  })
 }
}
const crowns=[],leaves=[],leafPlane=new T.PlaneGeometry(1,1);
function foliage(){
 for(let j=0;j<4;j++){
  const t=detailTex('leaf'+j);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  const m=new T.MeshLambertMaterial({map:t,alphaTest:.42,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>',`
    #include <defaultnormal_vertex>
    transformedNormal=mat3(viewMatrix)*normalize(vec3(transformedNormal.x*.45,.89+position.y*.43,transformedNormal.z*.36));
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal*=faceDirection;
   `)
  };
  leaves.push(m)
 }
}
const leafMaterial=new T.MeshLambertMaterial({vertexColors:true});
function crownGeo(pine){
 const verts=[],colors=[],norms=[];
 const faces=new T.IcosahedronGeometry(1,small?0:1).attributes.position;
 for(let j=0;j<7;j++){
  const a=tau*j/6,off=j===6?0:rnd(.36,.58),top=j===6?.39:rnd(-.39,.24),r=j===6?.72:rnd(.47,.67),tone=rnd(.89,1.08);
  const c=v3(cos(a)*off,top,sin(a)*off);
  for(let i=0;i<faces.count;i++){
   const v=v3().fromBufferAttribute(faces,i);
   const p=v.clone().multiplyScalar(r*(1+.11*sin(v.x*8+a)*cos(v.z*7+j))).add(c);
   if(pine){const scale=Math.max(.22,1-p.y*.68);p.x*=scale;p.z*=scale}
   const n=v.clone().add(p.clone().multiplyScalar(1.25)).normalize();
   verts.push(p.x,p.y,p.z);norms.push(n.x,n.y,n.z);
   const l=clamp((.69+.38*p.y+.17*v.y)*tone,.28,1.23);
   colors.push(l*(1+.18*p.y),l,l*(1-.05*p.y))
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norms,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return geo
}
function tree(x,z,size,k=0){
 walkBlock(x,z,size*.204,size*.204);
 const r=size,c=pick(k===1?[0x42816d,0x398468,0x35795d]:k===2?[0xffb2ac,0xf4ada8,0xe9c6c0,0xffcebb]:k===3?[0xecaa50,0xeaac53,0xda7a38]:[0x689339,0x98b956,0x62a24c,0x4d8850,0x97a848,0x418a53,0x7da040,0x85b04a,0x669e44,0x76ac57]);
 const h=k===1?r*1.54:r*rnd(.79,1.14),y=r*.96+h*.68;
 cyl(x,y/2,z,r*.102,y,0x715b40,flat,8);
 stamp(crowns[k===1?1:0],x,y,z,r*.44,h*.55,r*rnd(.4,.55),c,rnd(0,tau),leafMaterial);
 const a=rnd(0,tau),tint=color(c).multiplyScalar(k>1?1.39:1.19);
 const m=leaves[Math.floor(rnd(0,4))];
 for(let j=0;j<6;j++){
  let angle=a+j*tau/6;
  stamp(leafPlane,x-sin(angle)*r*.46,y,z+cos(angle)*r*.46,2.45*r,2.54*h,1,tint,angle,m,false,-.27)
 }
 stamp(leafPlane,x,y,z,r*2.3,h*2.28,1,tint,a,leaves[0],false,.1);
 stamp(leafPlane,x,y,z,r*2.11,h*2.28,1,tint,a+pi/2,leaves[1],false,.13);
 stamp(leafPlane,x,y+h*.57,z,r*2.19,r*2.22,1,tint,a,m,false,-1.48);
 stamp(leafPlane,x,y+h*.82,z,r*1.58,r*1.55,1,tint,a+pi/2,m,false,-1.2);
 shadow(x,z,r*1.84,r*1.74,0,.55);
}
function garden(){
 foliage();crowns.push(crownGeo(false),crownGeo(true));
 const {data,width,height}=g.getImageData(0,0,g.canvas.width,g.canvas.height);
 const pts=[];
 function green(x,z){
  if(Math.hypot(x-858,z-577)<47)return false;
  const n=4*(Math.floor((z-gz)*S)*width+Math.floor((x-gx)*S));
  return data[n+1]>175&&data[n+1]-data[n]>25&&data[n+2]<148
 }
 function possible(x,z,r){
  if(!green(x,z))return false;
  for(let i=0;i<6;i++)if(!green(x+cos(i*pi/3)*r*.58,z+sin(i*pi/3)*r*.58))return false;
  for(let j=0;j<pts.length;j++){let t=pts[j];if((x-t[0])**2+(z-t[1])**2<(.87*(r+t[2]))**2)return false}
  pts.push([x,z,r]);return true
 }
 for(const p of [...primary,...secondary.slice(0,11)])for(const q of [-1,1])walk(p,18,(x,z,a,j)=>{
  let r=rnd(5.7,8.68);if(possible(x,z,r))tree(x,z,r,j%8===3?3:0)
 },(primary.includes(p)?17:13)*q);
 for(const [x1,x2,z] of [[364,781,161],[935,1043,161],[354,788,118],[921,1064,118]])for(let x=x1;x<x2;x+=16)tree(x,z,rnd(4,6),0);
 for(let j=0;j<8000;j++){
  const x=rnd(232,1541),z=rnd(179,1072),r=rnd(4.6,j<2100?11.2:7.8);
  if(x>588&&z<267&&random()<.55)continue;
  if(possible(x,z,r))tree(x,z,r,pick([0,0,0,0,0,0,0,0,0,0,1,1,1,2,3]))
 }
 for(let i=0;i<2650;i++){
  let x=rnd(232,1528),z=rnd(197,1003);
  if(green(x,z)){
   const r=rnd(1.2,4.4);ball(x,1.33,z,r,r*.75,r*.91,pick([0x9cba50,0x3c7f54,0x55954c,0x86a747,0xe1b651]),true);shadow(x,z,r*1.6,r*1.4)
  }
 }
 for(const [x,z,w,d]of [[664,205,88,7],[734,233,54,5],[963,191,56,6],[475,711,53,7],[856,366,24,3],[773,449,63,4],[939,449,57,4],[451,282,30,4],[838,300,20,3],[874,300,20,3]]){
  box(x,1.3,z,w,2,d,0x649448);
  for(let j=1;j<w;j+=2.6)ball(x-w*.5+j,2.3,z,1.52,.83,d*.59,pick([0xf19462,0xffdc68,0xf8afad,0xe06f52]))
 }
 for(let s of [-1,1]){
  for(let i=0;i<4;i++){tree(855+s*40,307+i*21,5.8,i===2?2:0);lamp(855+s*29,317+i*16)}
  for(let z=200;z<=254;z+=14)tree(855+s*43,z,5.6,1)
 }
}
const lakeObjects=[],mirrorCamera=new T.PerspectiveCamera(), reflection=new T.WebGLRenderTarget(small?512:1024,small?384:704);
const mirrorVP=new T.Matrix4(),clockUniform={value:0},useMirror={value:0};
function lake(p){
 const m=new T.ShaderMaterial({
  uniforms:{clock:clockUniform,mirror:{value:reflection.texture},matrixVP:{value:mirrorVP},live:useMirror,base:{value:color(0x49b8ca)},sky:{value:color(0xbde7f5)}},
  vertexShader:`varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
  fragmentShader:`varying vec3 pos;uniform float clock,live;uniform mat4 matrixVP;uniform sampler2D mirror;uniform vec3 base,sky;
  void main(){
   vec2 p=pos.xz;
   float t=clock*.85;
   float wave=sin(p.x*.62+sin(p.y*.35+t)+t)+sin(p.y*1.5-t+sin(p.x*1.26))+sin(p.y*3.+t*2.+cos(.6*p.x+t));
   vec4 v=matrixVP*vec4(pos,1.);vec2 uv=v.xy/v.w*.5+.5+vec2(.0009,.0026)*wave;
   vec4 sampleC=texture2D(mirror,uv);
   vec3 refl=mix(sky,sampleC.rgb,sampleC.a*live);
   float view=1.-abs(normalize(cameraPosition-pos).y);
   vec3 tint=mix(base,sky,.05+.08*sin(p.x*.076+p.y*.069)+.019*wave);
   gl_FragColor=vec4(mix(tint,refl,.16+.49*view*view)+sky*.25*smoothstep(2.42,3.,wave),1.);
   #include <colorspace_fragment>
  }`
 });
 const o=mapped(p,.41,null,0,0,1,1,m);lakeObjects.push(o);
 dayMats.push(i=>{m.uniforms.base.value.set([0x1898a4,0x446c89,0x144377][i]);m.uniforms.sky.value.set([0x8fd3d7,0xffc48d,0x347ed1][i])});
 walk([...p,p[0]],2.95,(x,z,a)=>{
  const r=rnd(1.12,2.45);ball(x,.48,z,r,r*.61,r*.79,pick([0xbeb69c,0x847f6a,0xada997,0x9f9e85]),true,a)
 })
}
function reflect(aim,dist){
 if(dist>1000||camera.position.y<2){useMirror.value=0;return}
 const c=mirrorCamera;c.copy(camera);c.position.y=.82-camera.position.y;c.up.set(0,-1,0);c.lookAt(aim.x,.82-aim.y,aim.z);c.updateMatrixWorld();
 mirrorVP.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
 for(let o of lakeObjects)o.visible=false;
 renderer.clippingPlanes=[new T.Plane(v3(0,1,0),-.51)];
 renderer.setRenderTarget(reflection);renderer.render(scene,c);renderer.setRenderTarget(null);renderer.clippingPlanes=[];
 for(let o of lakeObjects)o.visible=true;useMirror.value=1
}
function bridge(p){
 for(let i=1;i<p.length;i++)between(...p[i-1],...p[i],w=>{
  box(0,1,0,w+.4,1.55,7.5,white);
  for(let s of [-1,1]){
   box(0,3.51,s*3.47,w,.43,.58,ivory);box(0,2.25,s*3.47,w,.43,.58,ivory);
   const n=Math.ceil(w/4.5);
   for(let j=0;j<=n;j++){box(w*(j/n-.5),2.95,s*3.47,.62,3.14,.66,ivory)}
  }
 })
}
function waterside(){
 lake(yi);lake(lian);region('yi',617,479,176,3,55,0,-.52);region('lian',886,548,95,3,87);
 bridge(footBridges[0]);
 cyl(624,1.3,473,12,2.1,ivory,flat,20);
 for(let i=0;i<6;i++){
  const a=tau*i/6+pi*.5;
  cyl(624+8.1*cos(a),7.6,473+8.1*sin(a),.62,10.8,0xbc4432,flat,8)
 }
 for(let [r1,r2,h,y,c]of [[9,14,2,13,0x743733],[.34,10,6,17,0xad4342],[9.2,14.4,.51,13.39,0xb9503d]]){
  const o=spawn(new T.CylinderGeometry(r1,r2,h,6),mat(c));o.position.set(624,y,473)
 }
 cyl(624,20.8,473,.41,2,0xcc9552);
 for(let i=0;i<6;i++){
  local(624,473,tau*i/6+pi/2,()=>{
   box(6.9,16.3,0,15.9,.53,.53,0x763629,0,flat,true,0,-.48);
   box(13.09,13.4,0,3.2,.76,.83,0xbd523e,0,flat,true,0,.25);
   for(let j=-3;j<=3;j++)box(5.65,16.86,j*.72,10.3,.17,.2,0x743a35,0,flat,false,0,-.5);
   box(6.96,12.55,4.2,8.5,1.21,.89,0x883a2e,2*pi/3)
  })
 }
 for(let [x,z] of [[585,439],[652,508],[692,487],[522,546],[948,532],[970,590],[957,649],[813,538],[658,400],[724,442],[515,511]])lamp(x,z,.81);
 region('yi',624,473,21,21,21);
 for(const line of footBridges.slice(1))bridge(line);
 for(let j=0;j<7;j++)cyl(858,1+j*.14,577,33-j*4.4,1.44,j%2?0xc1aa91:0xf4e5cf,flat,64);
 for(let i=-5;i<=5;i++){
  const a=i*.19;
  local(858+sin(a)*39,577+cos(a)*39,-a,()=>{
   box(0,9.2,0,8.65,1.08,9.2,ivory);box(0,9.96,0,8.85,.61,9.77,0x7f9d84);
   for(let q=0;q<7;q++)ball(q*1.26-3.9,10.4,rnd(-4,4),2.32,.82,2.7,pick([0x638f44,0x99b063,0x517938]),true);
   for(let s of [-1,1]){
    for(let u=-3;u<4;u++)box(u,8.64-u*u*.12,s*3.5,1.14,.94,.89,ivory,0,flat,true,0,-u*.21)
   }
   for(let s of [-1,1]){cyl(-3.78,4.55,s*3.5,.72,8.57,white,flat,8);box(-3.77,8.3,s*3.5,2.9,1.85,1.9,ivory)}
  })
 }
 const fGeo=new T.BufferGeometry(),fPts=new Float32Array(530*3);fGeo.setAttribute('position',new T.BufferAttribute(fPts,3));
 const f=new T.Points(fGeo,new T.PointsMaterial({color:0xe9fdff,size:.65,transparent:true,opacity:.77,depthWrite:false}));
 f.frustumCulled=false;scene.add(f);
 animated.push(t=>{
  for(let i=0;i<fPts.length;i+=3){
   const u=(t*.62+i*.011)%1,s=i%5===0,angle=i*2.391,r=s?u*1.9:u*11;
   fPts[i]=886+cos(angle)*r;fPts[i+1]=.5+4*u*(1-u)*(s?19:5)*(1+.12*sin(t));fPts[i+2]=533+sin(angle)*r
  }
  fGeo.attributes.position.needsUpdate=true
 });
 for(let i=0;i<6;i++){
  const a=tau*i/6;
  stamp(orbGeo,858+cos(a)*5,2.62,577+sin(a)*5,4.65,.11,1.68,0x9c8068,a,flat,false)
 }
 for(let i=0;i<11;i++){let a=tau*i/11+(i===1?-.16:i===7 ? .17:0);lamp(858+cos(a)*32,577+sin(a)*32,.7)}
}
function furniture(){
 for(let [x,z,a]of [[585,453,-.39],[565,464,-.47],[659,389,-.53],[983,571,-1.1],[807,579,1.52],[840,630,.42],[994,670,-.36],[779,503,.43],[937,322,1.55],[750,312,-1.55],[533,728,-1.57],[578,272,1.57]]){
  local(x,z,a,()=>{
   for(let s of [-1,1]){box(s*2,.91,0,.38,1.2,1.4,0x5e625d);box(s*2,1.91,-.6,.36,1.61,.38,0x5e625d)}
   for(let i=0;i<3;i++){box(0,1.44,.53-i*.49,5.8,.12,.39,0xb2845a);box(0,1.86+i*.35,-.7,5.8,.24,.13,0xbf8e60)}
  })
 }
 for(let [x,z] of [[1182,706],[1398,756],[1190,1006],[1371,1004]]){
  const a=Math.atan2(869-z,1281-x)-pi/2;
  local(x,z,a,()=>{
   cyl(0,21,0,.71,42,0x8b9da2);cyl(0,1.3,0,1.3,2.6,stone);
   box(0,42,0,12.3,5.1,1.1,0x718694,0,flat,true,-.34);
   for(let i=0;i<6;i++)for(let j=0;j<2;j++)box(i*2-5,41+j*2,1.02-.56*j,1.59,1.46,.46,white,0,lit,true,-.34);
   lights.push(x,42,z)
  })
 }
 for(let p of [[[1162,709],[1162,903]],[[1079,772],[1079,838]],[[1082,841],[1125,841]],[[1123,844],[1123,900]],[[1123,903],[1163,903]],[[1123,715],[1160,715]]]){
  between(...p[0],...p[1],w=>{
   let n=Math.ceil(w/7);
   for(let j=0;j<=n;j++)box(w*(j/n-.5),3.2,0,.23,6.5,.23,0x366455);
   for(let y of [1,4,6.4])box(0,y,0,w,.14,.14,0x417c62)
  })
 }
 for(const [x,z,a] of [[474,642,0],[322,599,0],[944,450,0],[773,438,0],[828,235,pi/2],[882,235,-pi/2],[553,573,-.52],[1092,536,0],[604,768,0],[478,777,0],[1040,739,-.71],[1401,865,pi/2],[1274,686,.31],[957,728,.67],[1139,623,-.68],[387,617,0],[499,876,0]]){
  walkBlock(x,z,34,4,a);
  local(x,z,a,()=>{
   for(let i=-2;i<=2;i++){
    const t=i*6.9;box(t,.61,0,6.2,.84,4,stone);ball(t,1.6,0,3.3,1.36,2.1,0x548344,true);
    for(let k=-2;k<=2;k++)ball(t+k,2.9,.09,.62,.52,.78,k%2?0xffc874:0xf28760,true)
   }
  })
 }
}
function model(){
 prepare();drawSports();campus();streets();waterside();garden();furniture();activity();nightGlow();surface();flush();buildContext();changeLight(0)
}


// Path-following figures are for scale and motion. They do not represent live positions.
function activity(){
 const routes=[
  [[833,161],[833,205],[833,259]],[[876,166],[876,251]],
  [[843,276],[843,324],[843,369]],[[868,280],[868,361]],
  [[405,775],[548,775]],[[581,775],[689,775]],[[495,612],[402,612]],
  [[393,500],[394,594]],[[743,465],[519,596]],[[780,456],[947,456]],
  [[704,524],[708,645]],[[732,775],[914,775]],
  [[1115,704],[1022,775]],[[598,439],[610,453],[624,473],[634,497],[647,511]],
  [[810,514],[834,551],[858,577],[886,606],[909,624]],
  [[1044,520],[1152,521]],[[579,385],[669,328],[772,264]]
 ];
 const people=[];
 for(let [i,route] of routes.entries()){
  const v=route.map(([x,z])=>v3(x,i===13?1.87:i===14?2.35:.32,z));
  const path=new T.CatmullRomCurve3(v),len=path.getLength();
  for(let k=0;k<Math.ceil(len/59);k++)people.push({path,len,off:random()*2,side:rnd(-1.13,1.13),speed:rnd(2.12,2.9),height:rnd(.91,1.07)})
 }
 const group=new T.InstancedMesh(boxGeo,flat,people.length*7);
 group.instanceMatrix.setUsage(T.DynamicDrawUsage);group.frustumCulled=false;
 for(let [i,p]of people.entries()){
  let shirt=pick([0xfdf7e8,0xfef8fb,0xe8ab68,0xc34336,0x404a74,0x52759a,0xe0dfde,0x386da5,0xb1d7eb]);
  let pants=pick([0x494a54,0x37394a,0x375075,0x354f5a]);
  [pants,pants,shirt,shirt,shirt,0xcc9971,0x2f2e33].forEach((c,j)=>group.setColorAt(i*7+j,color(c)))
 }
 scene.add(group);
 animated.push(t=>{
  for(let [i,{path,len,off,side,speed,height:k}]of people.entries()){
   let time=t*speed/len+off,u=time%2,forward=u<=1?1:-1;
   if(u>1)u=2-u;
   const a=path.getPointAt(u),v=path.getTangentAt(u),angle=Math.atan2(v.z,v.x);
   let stride=sin(t*speed*3.76+i)*.45*forward;
   function part(j,x,y,z,w,h,d,r=0){
    dummy.position.set(a.x+x*v.x-(side+z)*v.z,a.y+y*k,a.z+x*v.z+(side+z)*v.x);dummy.rotation.set(0,-angle,r,'YXZ');dummy.scale.set(w,h*k,d);dummy.updateMatrix();group.setMatrixAt(i*7+j,dummy.matrix)
   }
   for(let s of [-1,1]){
    part(s>0?0:1,s*stride*.71,.765,.21*s,.34,1.53,.32,s*stride);
    part(s>0?2:3,-s*stride*.56,2.03,.51*s,.28,1.18,.25,-s*stride)
   }
   part(4,0,2,0,.57,1.23,.88);part(5,0,2.96,0,.54,.62,.54);part(6,-.06*forward,3.24,0,.55,.26,.59)
  }
  group.instanceMatrix.needsUpdate=true
 })
}


// Context massing in the same local coordinates as the campus. A separate group
// lets the surrounding district be switched off without rebuilding the scene.
const neighbourhood=new T.Group();
neighbourhood.name='周边街区';
const skyTone={value:color(0xe4eff7)},zenith={value:color(0x75b9ed)},cityTone={value:1};
const cityHaze=new T.Fog(0xe4eff7,2000,3800);
let buildingCount=0;
function setContext(on){
 neighbourhood.visible=on;
 scene.fog=on?cityHaze:null;
 renderer.shadowMap.needsUpdate=true
}
function atmosphere(){
 const skyPhase={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(6200,32,20),new T.ShaderMaterial({
  uniforms:{skyTone,zenith,skyPhase,clock:clockUniform},side:T.BackSide,depthWrite:false,depthTest:false,
  vertexShader:`varying vec3 direction;
  void main(){direction=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
  fragmentShader:`varying vec3 direction;uniform vec3 skyTone,zenith;uniform float clock,skyPhase;
  float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.131,.1131,.127));h+=dot(h,h.yzx+31.32);return fract((h.x+h.y)*h.z);}
  float noise(vec2 p){
   vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
   return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
  }
  void main(){
   vec3 v=normalize(direction);
   vec3 c=mix(skyTone,zenith,smoothstep(-.025,.68,v.y));
   if(v.y>.002){
    float day=1.-step(.5,skyPhase),night=step(1.5,skyPhase);
    vec3 sunDir=normalize(mix(vec3(-.44,.79,.34),vec3(-.93,.152,-.32),1.-day));
    if(night>.5)sunDir=normalize(vec3(-.27,.42,.88));
    float d=distance(v,sunDir);
    vec3 radiance=mix(vec3(1.,.51,.19),vec3(1.,.92,.79),day);
    c+=radiance*(.72*exp(-5.8*d)+.66*exp(-22.*d))*(1.-night);
    c=mix(c,vec3(1.,.965,.86),1.-smoothstep(.026,.029,d));
    vec2 p=v.xz/(v.y+.047)*1.73+vec2(clock*.007,0.);
    float n=0.,a=.54;
    for(int k=0;k<5;k++){
     n+=a*noise(p);a*=.51;p=mat2(1.81,1.02,-1.02,1.81)*p+vec2(37.,9.);
    }
    float clouds=smoothstep(.48,.78,n)*smoothstep(.005,.125,v.y);
    vec3 white=mix(vec3(1.,.608,.432),vec3(1.,1.,1.),day);
    if(night>.5){
      vec2 stars=v.xz/(v.y+1.)*318.;
      float star=step(.983,hash(floor(stars)))*(1.-smoothstep(.03,.29,length(fract(stars)-.5)));
      c+=vec3(.6,.75,1.)*star*smoothstep(.05,.32,v.y);
      white=vec3(.024,.053,.102);
    }
    c=mix(c,white,clouds*(.84-night*.48));
   }
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }));
 sky.frustumCulled=false;sky.renderOrder=-9999;neighbourhood.add(sky);
 dayMats.push(i=>{
  skyPhase.value=i;
  skyTone.value.set([0xe3f1f7,0xffdbc2,0x183454][i]);
  cityHaze.color.copy(skyTone.value);zenith.value.set([0x398ed9,0x645d99,0x030e23][i]);cityTone.value=[.98,.97,.65][i]
 })
}

function massMaterial(map=null,model=false){
 const m=new T.MeshLambertMaterial({color:0xffffff,map});
 m.onBeforeCompile=shader=>{
  shader.uniforms.skyTone=skyTone;shader.uniforms.cityTone=cityTone;
  shader.vertexShader='varying vec3 districtPos; varying vec3 localPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vec4 coords=vec4(transformed,1.);
   localPos=position;
   #ifdef USE_INSTANCING
   coords=instanceMatrix*coords;
   #endif
   districtPos=(modelMatrix*coords).xyz;
   #include <project_vertex>
  `);
  shader.fragmentShader='varying vec3 districtPos;varying vec3 localPos;uniform vec3 skyTone;uniform float cityTone;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 radial=(districtPos.xz-vec2(870.,580.))*vec2(.93,1.);
   float radius=length(radial);
   float fade=smoothstep(990.,2045.,radius);
   float skyLight=1.;
   ${model?`skyLight=.77+.23*smoothstep(-.53,.2,localPos.y);`:''}
   outgoingLight*=skyLight*cityTone;
   outgoingLight=mix(outgoingLight,skyTone,.325+.675*fade);
   #include <opaque_fragment>
  `)
 };
 m.customProgramCacheKey=()=>model?'white-model':'context';
 return m
}
function buildContext(){
 scene.add(neighbourhood);atmosphere();
 const cw=4400,ct=-1610,cl=-1330,pix=small?2048:4096,ctx=canvas(pix);
 const wall=massMaterial(null,true),detail=massMaterial(),chalk=0xf9fcff,pearl=0xe6edf2,grey=0xd4e1e9;
 ctx.scale(pix/cw,pix/cw);ctx.translate(-cl,-ct);
 ctx.fillStyle='#d5e0e5';ctx.fillRect(cl,ct,cw,cw);
 const plot=(p,c)=>area(p,c,ctx),line=(p,c,w,d=[],loop=false)=>stroke(p,c,w,d,loop,ctx);
 function pad(x,z,w,d,a,c,r=1){
  ctx.save();ctx.translate(x,z);ctx.rotate(a);ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(-w/2,-d/2,w,d,r);ctx.fill();ctx.restore()
 }
 // X and Z are ground plane axes, and h is in local model units.
 function shape(x,y,z,w,h,d,c=chalk,a=0,cast=true,m=detail){box(x,y,z,w,h,d,c,a,m,cast)}
 const built=[];
 function building(x,z,w,d,h,a=0,kind='slab'){
  buildingCount++;
  const hi=h>62,near=Math.hypot(x-860,z-594)<1270;
  const tone=pick([0xf6f9fa,0xf9fafb,0xf6f8fa,0xf1f5f8,0xf5f8fb]);
  built.push([x,z,w*.5+6,d*.5+6,cos(a),sin(a)]);
  for(let i=8;i>=1;i--)pad(x,z,w+i*4,d+i*4,a,'rgba(63,86,111,'+(.085-i*.009)+')',i*1.65);
  local(x,z,a,()=>{
   shape(0,h/2-.62,0,w,h+1.24,d,tone,0,true,wall);
   shape(0,h+.3,0,w+.94,1,d+.96,0xffffff);
   if(!near)return;
   shape(0,1.5,0,w+2,3.8,d+2,grey,0,false);
   shape(0,h+.92,0,w-3,.34,d-3,0xe2eaf0,0,false);
   if(kind==='shed'){
    for(let i=-1;i<=1;i++)shape(0,h+1.68,d*i*.26,w*.8,1.48,d*.11,pearl,0,false);
    return
   }
   const bays=hi?Math.max(2,Math.round(w/36)):Math.max(1,Math.floor(w/56));
   for(let b=0;b<bays;b++){
    let t=w*((b+.5)/bays-.5);
    shape(t,h+2.34,-d*.13,Math.min(w/bays*.39,17),hi?5.8:3.1,d*.39,pearl);
    shape(t,h+(hi?5.44:4.04),-d*.13,Math.min(w/bays*.39,17)+.9,.61,d*.39+.86,chalk);
    if(w>48){
     shape(t,h*.52,-d*.49,Math.min(w/bays*.23,12),h*1.04,4.2,0xfdfdfc);
     if(hi)shape(t,h*.5,d*.49,Math.min(w/bays*.37,16),h+2.75,4.6,pearl)
    }
   }
   if(kind==='court')return;
   const floors=clamp(Math.round(h/7.5),2,18);
   for(let j=1;j<floors;j++){
    const y=h*j/floors;
    if(j%2===0||hi)shape(0,y,0,w+.9,.68,d+1.7,chalk,0,false);
    if(hi||w>52)for(let s of [-1,1])shape(0,y+1.76,s*d*.5,w*.92,1.92,.26,0xd8e2e8,0,false)
   }
  })
 }
 function wing(x,z,w,d,h,a=0){
  building(x,z,w,d,h,a);
  local(x,z,a,()=>{
   for(let q of [-1,1]){
    let [u,v]=wp(q*(w-20)*.5,d*.5+21);buildingLocal(u,v,20,43,h*.85,a)
   }
  })
 }
 function buildingLocal(x,z,w,d,h,a){
  const before=frame;frame=[0,0,0];building(x,z,w,d,h,a);frame=before
 }
 // Roads leading into Shuanggang East Street, Jingkai Avenue and the south bend.
 const shuang=[[-1380,118],[327,118],[1130,118],[1635,118],[2140,118],[2266,105],[2380,63],[2516,-26],[2790,-289],[3020,-470]];
 const jing=[[1683,-1430],[1683,121],[1683,253],[1669,345],[1599,551],[1377,1118],[1369,1200],[1384,1368],[1420,1519],[1467,1617],[1533,1686],[1662,1742],[1850,1860],[2271,2090],[2900,2340]];
 const south=[[-580,2160],[-188,2018],[120,1761],[420,1517],[679,1297],[815,1175],[890,1137],[1121,1082],[1186,1072],[1315,1128],[1376,1144]];
 const west=[[100,-1450],[100,118],[100,187],[138,275],[157,565],[157,829],[165,1080],[245,1235],[352,1277],[610,1302]];
 const ring=[[-679,-843],[-679,445],[-730,823],[-798,1389],[-613,1698],[-248,2033]];
 const localRoads=[
  [[171,808],[304,808],[405,1030],[633,987],[1073,898],[1186,1071]],[[95,455],[202,454],[204,797]],
  [[328,145],[328,457]],[[72,285],[249,283],[250,451]],[[153,581],[215,581]],[[155,715],[211,715]],
  [[-119,147],[-119,342],[-209,455],[-182,751],[43,1041],[172,1099]],[[100,360],[-197,359]],
  [[1035,118],[1080,172],[1183,323],[1280,393],[1339,397],[1360,294],[1360,153]],[[1116,273],[1336,271]],
  [[1193,354],[1321,438],[1544,537],[1600,549]],[[1573,502],[1644,261],[1610,179],[1529,151]],
  [[132,870],[368,861]],[[168,981],[378,971]],[[173,1126],[427,1120],[544,1203],[587,1320]],
  [[222,1337],[417,1337],[561,1320]],[[323,1364],[28,1320],[-331,1310],[-553,1262],[-801,1273]],
  [[-315,1681],[-231,1544],[-308,1233],[-417,982],[-572,495],[-681,455]],[[159,1365],[78,1437],[136,1677]],
  [[797,938],[856,1104],[1128,971]],[[543,1037],[619,1185],[727,1130],[850,1108]],[[976,923],[1084,1064]],
  [[150,-405],[1650,-405]],[[230,-671],[219,-71],[201,116]],[[561,-659],[569,-401],[599,-135],[593,68],[593,115]],[[853,114],[853,-542]],
  [[100,-122],[563,-150],[853,-153],[1163,-150],[1390,-136],[1666,-149]],
  [[1168,95],[1163,-178],[1170,-389]],[[1483,119],[1487,-415]],[[1816,-691],[1816,116]],
  [[1816,119],[1742,211],[1740,319],[1814,469]],[[1790,456],[1969,405],[1978,148]],
  [[1414,1145],[1580,809],[1809,499],[1975,359],[2212,263],[2489,115]],
  [[-991,-172],[-550,-155],[-335,-151],[-91,-260],[107,-268]],[[304,42],[303,-351]],
  [[-1201,635],[-754,635],[-609,683],[-436,775],[-221,755]],[[1925,-194],[2260,-193],[2427,-605]]
 ];
 // Footpaths and smaller service lanes follow the edge of the open plots.
 for(let [p,w] of [
  [[[1433,1101],[1525,1160],[1660,1152],[1865,1006],[2066,761]],7],
  [[[654,1339],[770,1407],[982,1477],[1150,1518],[1375,1484]],9],
  [[[843,1174],[967,1205],[1157,1184],[1262,1126]],6],
  [[[893,1188],[960,1327],[1119,1369],[1236,1281],[1291,1177]],9],
  [[[1025,1393],[1186,1471],[1334,1388],[1354,1222]],7],
  [[[133,874],[19,989],[-29,1114],[-347,1154]],10],
  [[[1399,156],[1381,298],[1379,375],[1495,470],[1609,352]],7],
  [[[1349,368],[1487,311],[1528,247],[1557,154]],6]
 ]){
  line(p,'#c0ced7',w+4);line(p,'#e2eaef',w)
 }
 const plazas=[
  [[101,178],[327,178],[325,440],[187,453],[128,364]],
  [[155,455],[206,455],[209,789],[170,791]],
  [[172,826],[320,825],[391,1015],[318,1123],[172,1095]],
  [[1091,173],[1323,173],[1334,348],[1269,391],[1183,309]],
  [[1709,170],[1953,168],[1953,380],[1825,460],[1702,339]],
  [[224,59],[799,60],[789,-353],[230,-334]],
  [[913,-349],[1438,-338],[1456,59],[938,64]],
  [[413,1038],[1062,909],[1168,1051],[865,1126],[720,1232],[469,1267]]
 ];
 for(let p of plazas){plot(p,'#e1e8ed');line(p,'#eff3f5',5,[],true)}
 // Water bodies and wooded embankments outside the campus.
 for(const p of [
  [[-652,206],[-574,211],[-493,332],[-522,438],[-398,625],[-375,762],[-462,674],[-511,503],[-672,384]],
  [[586,2020],[676,1900],[829,1820],[927,1736],[897,1972],[805,2191],[660,2463],[462,2582]],
  [[1321,2714],[1339,2193],[1480,1932],[1629,1764],[1938,1613],[2234,1321],[2511,911],[2820,511],[2870,724],[2604,1299],[2123,1868],[1771,2360],[1672,2752]]
 ]){
  const rim=smooth(p);line(rim,'#edf4f6',9,[],true);line(rim,'#b3c9d6',4,[],true);plot(rim,'#b4cfdf')
 }
 function road(p,w,major=false){
  line(p,'#c4cfd5',w+10);line(p,'#f3f6f7',w+8);line(p,major?'#a2b3bf':'#bbc8d1',w);
  if(w>20){
   for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[u,v]=p[i],d=Math.hypot(u-x,v-z);
    for(let q of [-.32,-.16,.16,.32]){
     const dx=q*w*(v-z)/d,dz=-q*w*(u-x)/d;line([[x+dx,z+dz],[u+dx,v+dz]],'#f7fbff',.78,[7,7])
    }
   }
   line(p,'#eff4f5',w>54?8:3.3);line(p,'#c1d0d5',w>54?6:1.55)
  }
 }
 for(const p of localRoads)road(p,11);
 for(let [p,w]of [[west,27],[south,25],[ring,30],[[[-1380,-692],[2860,-692]],38],[jing,39],[shuang,59]])road(p,w,true);
 for(let [x,z,w]of [[100,118,27],[1683,118,41],[-679,118,30],[853,118,24]]){
  pad(x,z,w+7,60,0,'#a2b3bf');
  for(let s of [-1,1])for(let n=-24;n<26;n+=3.4)pad(x+s*(w/2+9),z+n,9,1.5,0,'#f2f6f9')
 }
 line(boundary,'#8ba2ac',4.2,[],true);
 // Neighbouring athletics grounds, with stands and a low raised curb.
 function track(x,z,w,h,a){
  pad(x,z,w+23,h+23,a,'#e5edf0',w/2);
  pad(x,z,w,h,a,'#bdced9',w/2);
  for(let j=0;j<5;j++){
   const k=3+j*3;
   ctx.save();ctx.translate(x,z);ctx.rotate(a);ctx.beginPath();ctx.roundRect(-w/2+k,-h/2+k,w-2*k,h-2*k,w/2-k);ctx.strokeStyle='#e7eef1';ctx.lineWidth=.84;ctx.stroke();ctx.restore()
  }
  pad(x,z,w-35,h-36,a,'#d9e3e7',(w-35)/2);pad(x,z,w-50,h*.54,a,'#cad9df');
  local(x,z,a,()=>{
   shape(-w/2-9,3,0,13,6,h*.5,pearl);shape(-w/2-10,9,0,16,1.7,h*.52);
   for(let s of [-1,1])shape(-w/2-13,5,s*h*.21,1,10,1,grey)
  })
 }
 track(1683,592,114,249,.369);track(2210,423,110,230,.65);track(18,1523,193,338,-.21);
 for(let [x,z,a,count] of [[-176,1192,-.01,4],[1583,754,.38,2],[1552,827,.38,2],[-212,1004,.04,4]]){
  local(x,z,a,()=>{for(let j=0;j<count;j++){
   const [u,v]=wp((j-(count-1)*.5)*34,0);pad(u,v,33,66,a,'#f5f7f9');pad(u,v,31,64,a,'#beccd6');pad(u,v,26,52,a,'#d7e1e6')
  }})
 }

 // Roof groups picked from the surrounding imagery. Heights are illustrative.
 // West. Low academic wings by the lab and the long north–south dormitory rows.
 for(let b of [
  [-53,228,95,37,41],[-55,291,102,27,31],[57,212,84,39,43],[63,263,61,26,41],
  [46,303,25,66,39],[85,344,76,30,41],[126,328,22,54,35],[83,375,85,18,24],
  [242,215,121,46,33],[239,319,125,67,21,0,'shed'],[250,379,81,23,9],
  [252,424,151,26,38],[116,456,47,30,38],[106,487,35,20,36],[194,484,42,23,36],
  [194,522,32,20,37],[110,543,50,29,38],[111,577,34,20,37],[189,579,39,25,38],
  [194,619,35,24,39],[110,673,52,26,41],[190,757,52,23,43],[180,784,35,14,27],
  [-142,350,70,22,30,-.09],[-152,411,67,21,29,-.08],[-191,790,81,35,26],
  [-239,706,73,30,34],[-315,589,54,21,31,-.25],[-353,412,71,20,28,-.14],
  [-530,210,72,28,45,.39],[-81,-221,84,35,40],[-80,-327,76,34,32],
  [-16,-416,102,55,51,.14],[-25,-544,123,45,36,.12]
 ])building(...b);
 for(let j=0;j<7;j++){
  const z=834+j*58;
  building((j<=1?284:310)+(j>2?13:0),z,j===3?131:101,j===0?26:32,j===0?38:43+6*(j%2),-.012)
 }
 building(162,1002,86,87,23,0,'shed');building(100,1053,57,24,24,.67);
 building(158,1207,127,32,41);building(312,1199,113,36,44);
 building(448,1199,73,36,40);building(429,1263,76,37,42);
 for(let j=0;j<4;j++)building(181+j*12,1392+j*67,93,29,39+j*4,.02);
 wing(-490,981,183,31,42,.014);
 wing(-515,1120,131,32,42);building(-475,1234,192,46,25,0,'shed');
 for(let k=0;k<6;k++)building(-525,1444+k*62,k%2?128:203,31,35+k%3*6);
 for(let k=0;k<5;k++)building(-195,1412+k*74,133,42,43,-.05);
 // North. Shops along Shuanggang East Street, then the denser residential courts.
 for(let b of [
  [313,31,158,41,25,0],[474,31,155,39,30],[666,14,106,51,35],[771,23,66,39,26],
  [716,-39,104,38,28],[229,-59,77,32,21],[945,32,54,31,22],[1055,46,48,31,19],[1124,31,51,26,14],
  [1281,-8,109,34,40,-.06],[1396,-14,81,31,38,-.06],[1354,-73,144,26,38],
  [1083,-107,129,25,25],[1016,-211,65,32,32],[1071,-204,29,30,31],
  [954,-253,79,25,40],[955,-332,78,27,38],[956,-425,84,63,23,0,'shed'],
  [420,-485,148,59,18,0,'shed'],[578,-471,131,55,23,0,'shed'],[592,-593,206,41,19,0,'shed'],
  [1148,-522,232,46,24,0,'shed'],[1342,-559,101,151,27,0,'shed'],
  [1525,-369,39,87,24],[1451,-254,38,58,26],[263,-671,89,31,33]
 ])building(...b);
 for(let i=0;i<7;i++){
  const x=188+i*69;
  for(let j=0;j<5;j++){
   let xx=x+j*5,zz=-329+j*58-i*3.2;
   if((xx<311&&j>3)||Math.abs(xx-304)<24||Math.abs(xx-588)<21)continue;
   building(xx,zz,57+rnd(-5,4),rnd(27,37),pick([23,26,29,33,36,41]),-.105)
  }
 }
 for(let i=0;i<4;i++)building(642,-271+i*51,81,30,24+4*i,-.032);
 for(let j=0;j<5;j++)for(let x of [1055,1119,1292,1366]){
  if(j===4&&x<=1120)continue;
  building(x,-451+j*67,56,30,37+7*((j+Math.floor(x/20))%3))
 }
 // Northeast towers and eastern blocks across Jingkai Avenue.
 building(1213,218,132,41,13);
 building(1178,213,42,32,116,.015);
 building(1216,212,38,35,121,.015);
 building(1252,213,32,32,113,.015);
 building(1278,319,56,35,95,-.06);
 building(1250,316,19,24,88,-.06);
 building(1306,314,19,26,88,-.06);
 building(1235,257,108,13,13,-.04);
 for(let [x,z,w,d,h,a] of [
  [1795,210,82,30,43,0],[1880,207,103,33,45,0],[1885,261,106,34,45,0],[1875,314,121,29,43,0],
  [1882,373,112,31,46,0],[1848,426,83,25,42,0],[1771,420,65,45,21,.35],
  [1792,332,40,72,30,0],[1772,-100,56,141,39,0],[1925,2,103,46,36,0],
  [2066,23,76,39,30,0],[1925,-295,116,39,27,0],[1970,-413,143,35,24,0],
  [2139,326,63,29,30,.68],[2075,367,47,36,32,.6],[2311,495,101,36,37,.66],
  [2257,550,132,27,36,.57],[2329,601,102,25,23,.36],[2490,449,156,35,42,.72]
 ])building(x,z,w,d,h,a);
 // South. Green setbacks, shorter residential slabs and small service buildings.
 for(let b of [
  [750,974,88,26,30,-.238],[843,951,90,28,36,-.237],[950,936,101,24,29,-.208],
  [865,1013,88,27,33,-.29],[947,989,75,27,34,-.275],[1009,976,41,29,26,-.275],
  [1061,1008,83,30,23,-.3],[1103,1043,66,32,17,-.26],[669,1106,68,24,22,-.41],
  [745,1082,58,23,17,-.41],[825,1066,72,25,21,-.45],[511,1299,81,29,28,-.74],
  [462,1371,82,27,26,-.72],[374,1454,100,26,30,-.71],[1468,1219,57,25,15,.18],
  [1512,1323,67,23,22,.54],[1486,1464,87,30,18,.49]
 ])building(...b);
 // Distant forms fade smoothly into the horizon.
 for(let z=-1270;z<2130;z+=152){
  for(let x=-1110;x<2730;x+=174){
   if(z>-675&&x>-420&&x<2300)continue;
   if(z>624&&x>=1970)continue;
   if(z>697&&x<-396&&x>-780)continue;
   let dist=Math.hypot(z-600,x-855);if(dist>2080||random()<.27)continue;
   for(let k=0;k<2;k++)building(x+rnd(-14,14),z+k*57,rnd(69,125),rnd(26,41),rnd(25,84),rnd(-.07,.07))
  }
 }
 // Context planting and scale details use the same monochrome material family.
 const tint=[0xc4d4da,0xd2dfe4,0xc1d0d6,0xe3eaee,0xcbdadd];
 const campusOutline=new Path2D();
 for(const [x,z] of boundary)campusOutline.lineTo(x,z);
 campusOutline.closePath();
 const checkZone=canvas(1);
 const reserve=new Path2D();
 for(let [p] of [[shuang],[jing],[west],[south],[ring]]){
  reserve.moveTo(...p[0]);for(let a of p.slice(1))reserve.lineTo(...a)
 }
 checkZone.lineWidth=35;
 function smallTree(x,z,r,street=false){
  if(checkZone.isPointInPath(campusOutline,x,z)||checkZone.isPointInStroke(campusOutline,x,z))return;
  if(checkZone.isPointInStroke(reserve,x,z)&&!(z===118&&x>1100&&x<1660))return;
  if(z>=85&&z<=151&&z!==118)return;
  if(x>=1659&&x<=1707&&z<230)return;
  if(x>1675&&x<1690&&z===118)return;
  const h=r*rnd(.89,1.26),y=h+r*.71;
  stamp(poleGeo,x,y*.39,z,r*.129,y*.9,r*.129,0xaabeca,0,detail,false);
  stamp(street?orbGeo:bushGeo,x,y,z,r,h,r*.96,pick(tint),rnd(-pi,pi),wall,street||r>10);
  if(!street&&r>8.5)stamp(bushGeo,x+r*.24,y*.84,z+r*.48,r*.81,h*.89,r*.78,pick(tint),rnd(-pi,pi),wall,false);
  pad(x,z,r*2,r*1.75,0,'rgba(110,135,149,.19)',r*.78)
 }
 function free(x,z){
  for(const [u,v,w,d,c,s]of built){
   const dx=x-u,dz=z-v;if(Math.abs(dx)>w+d||Math.abs(dz)>w+d)continue;
   if(Math.abs(dx*c+dz*s)<w&&Math.abs(dz*c-dx*s)<d)return false
  }
  return true
 }
 const treesByRoad=[
  [[[-945,118],[2581,118]],44],[[[1683,-829],[1683,240],[1649,402],[1599,551]],31],
  [[[1377,1118],[1387,1413],[1445,1573],[1647,1725],[1933,1904]],32],
  [south,24],[west,21],[[[578,-663],[596,68]],13],[[[839,-720],[847,55]],13],
  [[[1147,-630],[1168,51]],14],[[[1507,-612],[1504,42]],16],[[[1170,360],[1340,448],[1534,532]],26]
 ];
 for(let [p,r]of treesByRoad)for(let s of [-1,1])walk(p,22,(x,z)=>{
  if(x>304&&x<1147&&z>69&&z<165||x>815&&x<898&&z>10&&z<174||z>816&&z<1020&&x>355&&x<1100)return;
  if(free(x,z))smallTree(x,z,rnd(5,8.3),true)
 },r*s);
 for(const [x,z,w,d,n] of [
  [-55,603,393,409,242],[66,797,218,105,58],[562,1103,224,124,107],[791,1031,190,74,36],
  [300,1407,124,195,58],[1413,259,142,105,32],[1507,414,107,84,24],[815,-273,71,493,64],
  [940,-51,97,143,46],[1576,-180,111,495,68],[1673,1218,260,624,161],[1966,894,411,487,272],
  [589,1614,255,309,96],[828,1485,233,201,67],[1074,1259,310,87,38],[1296,1328,62,348,40],[994,1394,174,133,31],[1255,1556,140,226,42],[-399,-413,520,260,86],
  [112,1253,140,80,28],[487,1070,109,80,21],[694,1031,105,65,35],[1862,797,190,195,50]
 ]){
  for(let i=0;i<n;i++){
   const X=x+rnd(-.5,.5)*w,Z=z+rnd(-.5,.5)*d;
   if(free(X,Z)&&!(Z>180&&X>110&&X<206&&Z<815)&&!(X>1515&&X<1740&&Z<850))smallTree(X,Z,rnd(5,15))
  }
 }
 for(let x=1156;x<1650;x+=23)smallTree(x,118,5,true);
 for(const [p,w]of [[shuang,22],[jing,13],[south,6]])for(const sign of [-1,1])walk(p,94,(x,z,a)=>{
  if(x>250&&x<1154&&z>55&&z<178||x>1290&&x<1610&&z>540&&z<1116)return;
  shape(x,.94,z,9,2.3,3.8,pick([chalk,grey]),a);
  shape(x,2.46,z,5.33,1.41,3.57,0xabbecb,a,false)
 },w*sign);
 const map=tex(ctx);map.anisotropy=4;
 const plane=new T.Mesh(new T.PlaneGeometry(cw,cw).rotateX(-pi/2),massMaterial(map));plane.receiveShadow=true;plane.position.set(cl+cw/2,-.66,ct+cw/2);
 neighbourhood.add(plane);
 flush(neighbourhood);setContext(true)
}

// Both street and aerial cameras use bearings clockwise from north (-Z), in radians.
const route=['gate','one','lab','yi','library','lian','three','gym','field'];
const walkPoints={
 gate:[875,154,180,7],one:[855,295,180,8],lab:[532,344,326,16],
 yi:[642,506,326,3],library:[636,777,0,20],lian:[858,577,35,3],
 three:[1054,515,355,15],gym:[1302,666,21,10],field:[1284,967,0,4],
 two:[485,705,355,16],business:[632,567,176,16],food:[342,612,312,15],
 food23:[460,611,0,12],shop:[331,542,317,10],work:[461,996,40,9],
 clinic:[912,794,6,12],home:[847,773,140,15],power:[723,875,208,7],
 dorm1:[317,676,0,19],dorm2:[281,693,248,17],dorm3:[320,782,358,20],
 dorm4:[452,872,329,16],dorm5:[522,868,0,16],dorm6:[649,928,0,18],
 dorm7:[647,855,0,16],dorm8:[443,457,344,16],dorm9:[927,875,0,18]
};
const walker={x:0,z:0,y:3.48,heading:0,pitch:0,vx:0,vz:0,walk:false,keys:new Set(),joyX:0,joyZ:0,look:null,stick:null};
const walkable=canvas(1),walkObstacles=[],paths={},activeRadar=canvas(476,358);
const footBridges=[
 [[598,439],[610,453],[624,473],[634,497],[647,511]],
 [[811,514],[827,533],[836,553]],[[880,599],[894,612],[951,676]],
 [[885,595],[909,611],[940,581]]
];
function outline(pts,close=true){
 const p=new Path2D();for(const [x,z]of pts)p.lineTo(x,z);if(close)p.closePath();return p
}
function walkBlock(x,z,w,d,a=0){
 walkObstacles.push({x,z,w:w*.5+1,d:d*.5+1,c:cos(a),s:sin(a)})
}
function prepareWalking(){
 paths.boundary=outline(footprint);paths.yi=outline(yi);paths.lian=outline(lian);
 paths.bridges=footBridges.map(p=>outline(p,false));
 walkable.lineCap='round';walkable.lineJoin='round';walkable.lineWidth=5.4;
 const m=activeRadar;m.save();m.scale(476/1460,358/1110);m.translate(-190,-40);
 m.fillStyle='#cedde4';m.fillRect(190,40,1460,1110);
 m.save();m.clip(outline(boundary));m.drawImage(g.canvas,190,40,1460,1110);m.restore();
 m.strokeStyle='#edf6ff';m.lineWidth=8;m.stroke(outline(boundary));
 for(const b of hits){
  if(['gate','yi','lian','field'].includes(b.name))continue;
  const {x,z}=b.position,{x:w,z:d}=b.scale,a=-b.rotation.y;walkBlock(x,z,w,d,a);
  m.save();m.translate(x,z);m.rotate(a);
  m.fillStyle='#506578';m.fillRect(-w/2,-d/2,w,d);m.strokeStyle='#f8fcff';m.lineWidth=2;m.strokeRect(-w/2,-d/2,w,d);m.restore()
 }
 for(let r of [
  [811,189,36,15],[899,189,36,15],[855,189,33,6],[855,227,10,57],[855,366,24,4],
  [1178,843,23,163,-.02],[513,318,42,4,-.57],[591,744,6,9],[681,744,6,9],
  [844,383,3,4],[866,383,3,4],[467,282,19,18]
 ])walkBlock(...r);
 for(const [x,z] of [[622,751],[650,751],[590,744],[682,744]])walkBlock(x,z,2.1,2.1);
 for(const s of [-1,1])for(const i of [-27,-14,0,14,27])walkBlock(855+s*84+i,300,2,2);
 m.restore()
}
function canStand(x,z){
 if(!walkable.isPointInPath(paths.boundary,x,z)&&!(x>794&&x<916&&z>=152&&z<=163))return false;
 for(const b of walkObstacles){
  const u=x-b.x,v=z-b.z,r=b.w+b.d;
  if(u>r||u< -r||v>r||v< -r)continue;
  if(Math.abs(u*b.c+v*b.s)<b.w&&Math.abs(v*b.c-u*b.s)<b.d)return false
 }
 const water=walkable.isPointInPath(paths.yi,x,z)||walkable.isPointInPath(paths.lian,x,z);
 return !water||Math.hypot(x-624,z-473)<10.3||Math.hypot(x-858,z-577)<31.5||paths.bridges.some(b=>walkable.isPointInStroke(b,x,z))
}
function eyeHeight(x,z){
 if(Math.hypot(x-624,z-473)<12)return 5.51;
 const dd=Math.hypot(x-858,z-577);if(dd<33.7)return 5.02+.72*clamp(1-dd/33,0,1);
 return paths.bridges.some(b=>walkable.isPointInStroke(b,x,z))?5.02:3.48
}
function radar(x,z,bearing,flightMode=false){
 const m=$('#radar canvas').getContext('2d');m.save();
 if(flightMode){m.fillStyle='#cedde4';m.fillRect(0,0,476,358);m.translate(42,10);m.scale(.82,.82)}
 m.drawImage(activeRadar.canvas,0,0);
 m.scale(476/1460,358/1110);m.translate(-190,-40);
 if(flightMode){m.lineWidth=12;m.strokeStyle='#ffffffe0';m.stroke(flightPlan.trace);m.lineWidth=6;m.strokeStyle='#296bdb';m.stroke(flightPlan.trace)}
 if(footRoute&&!flightMode)drawFootRoute(m);
 m.translate(x,z);m.rotate(bearing);
 const f=m.createRadialGradient(0,0,12,0,0,213);f.addColorStop(0,'rgba(22,109,245,.74)');f.addColorStop(1,'rgba(34,123,238,.04)');
 m.beginPath();m.moveTo(0,0);m.arc(0,0,210,-pi*.66,-pi*.34);m.closePath();m.fillStyle=f;m.fill();
 if(W<741||matchMedia('(pointer:coarse)').matches)m.scale(1.52,1.52);
 m.beginPath();m.arc(0,0,32,0,tau);m.fillStyle='#1c66d8';m.fill();m.lineWidth=7;m.strokeStyle='#fff';m.stroke();
 area([[0,-24],[17,16],[0,9],[-17,16]],'#fff',m);
 m.restore()
}
function resetHands(){
 const w=walker;w.keys.clear();w.vx=w.vz=w.joyX=w.joyZ=0;w.look=w.stick=null;
 $('#stick i').style.transform=''
}
function revealScene(){
 if(prefersStill.matches)return;
 const cover=$('#shotCover');cover.getAnimations().forEach(a=>a.cancel());
 cover.animate([{opacity:.88},{opacity:0}],{duration:480,easing:'ease-out'})
}
function sceneMode(mode){
 if(mode)document.body.dataset.mode=mode;else delete document.body.dataset.mode;
 $('#walker').hidden=mode!=='walk';$('#tourbar').hidden=mode!=='flight';$('#radar').hidden=!mode;
 $('#radar').classList.remove('big');
 if(!mode)measurePins();
 labelsDirty=true
}
function moveWalker(id){
 resetHands();
 const [x,z]=walkPoints[id];
 let nx=x,nz=z;
 if(!canStand(x,z)){
  for(let i=1;i<240;i++){
   const a=i*2.4,r=Math.sqrt(i)*1.3;
   nx=x+r*cos(a);nz=z+r*sin(a);if(canStand(nx,nz))break
  }
  if(!canStand(nx,nz)){id='gate';[nx,nz]=walkPoints.gate}
 }
 const [,,heading,pitch]=walkPoints[id];
 Object.assign(walker,{x:nx,z:nz,y:eyeHeight(nx,nz),heading:heading*deg,pitch:pitch*deg});
 if(footRoute){if(footRoute.from===id)faceRoute();else clearFootRoute()}
 $('#walkStart').value=id;$('#walkHelp').style.opacity=1;
 stage.focus({preventScroll:true});labelsDirty=true;revealScene()
}
function firstPerson(id=selected){
 stopSpin();stopTour();closePanel();motion=null;markView('');
 walker.walk=true;sceneMode('walk');pressed($('#walkMode'),true);
 moveWalker(walkPoints[id]?id:'gate')
}
function leaveWalk(){
 if(!walker.walk)return;
 clearFootRoute();walker.walk=false;resetHands();sceneMode('');pressed($('#walkMode'),false)
}
function endImmersion(){
 if(footRoute){
  const {from,to}=footRoute;leaveWalk();openRoute(from,to);revealScene();return
 }
 leaveWalk();stopTour();markView('all');state=view('all');motion=null;labelsDirty=true;revealScene();stage.focus({preventScroll:true})
}
function walkStep(dt){
 const w=walker,k=s=>Number(w.keys.has(s));
 const yaw=k('ArrowRight')-k('ArrowLeft'),rise=k('ArrowUp')-k('ArrowDown');
 w.heading+=yaw*dt*1.48;w.pitch=clamp(w.pitch+rise*dt*1.1,-1.28,1.32);
 let x=k('KeyD')-k('KeyA')+w.joyX,z=k('KeyW')-k('KeyS')-w.joyZ;
 const factor=(k('ShiftLeft')||k('ShiftRight')?9.8:w.stick!==null?6.65:4.05)/Math.max(1,Math.hypot(x,z));
 const s=sin(w.heading),c=cos(w.heading),decay=1-Math.exp(-dt*13);
 w.vx=mix(w.vx,(c*x+s*z)*factor,decay);w.vz=mix(w.vz,(s*x-c*z)*factor,decay);
 let active=Math.abs(w.vx)+Math.abs(w.vz)>.004;
 if(active){
  $('#walkHelp').style.opacity=0;
  let steps=Math.max(1,Math.ceil(dt*Math.hypot(w.vx,w.vz)/.38));
  for(let i=0;i<steps;i++){
   const X=w.x+w.vx*dt/steps,Z=w.z+w.vz*dt/steps;
   if(canStand(X,Z)){w.x=X;w.z=Z}
   else if(canStand(X,w.z))w.x=X;
   else if(canStand(w.x,Z))w.z=Z
  }
 }
 const h=eyeHeight(w.x,w.z);w.y=mix(w.y,h,1-Math.exp(-dt*11));
 return active||!!yaw||!!rise||Math.abs(w.y-h)>.002
}
function handleWalkKey(e){
 if(!walker.walk)return false;
 if(e.code==='Escape'||e.code==='KeyF'){e.preventDefault();if(!e.repeat)endImmersion();return true}
 if(e.target.tagName==='SELECT')return true;
 if(/^Key[WASD]$|^Arrow|^Shift/.test(e.code)){e.preventDefault();walker.keys.add(e.code);return true}
 if(e.code==='KeyR'&&!e.repeat){moveWalker($('#walkStart').value);return true}
 return !/^[1-8]$/.test(e.key)
}
function bindWalker(){
 prepareWalking();
 const w=walker,stick=$('#stick'),button=$('#walkMode'),start=$('#walkStart');
 for(let id of Object.keys(walkPoints))start.add(new Option(places[id].title,id));
 button.onclick=()=>firstPerson();
 $('#walkExit').onclick=endImmersion;$('#walkReset').onclick=()=>moveWalker(start.value);
 start.onchange=()=>moveWalker(start.value);
 $('#radar').onclick=()=>$('#radar').classList.toggle('big');
 window.addEventListener('blur',resetHands);
 window.addEventListener('keyup',e=>w.keys.delete(e.code));
 document.addEventListener('visibilitychange',resetHands);
 document.querySelectorAll('dialog').forEach(el=>el.addEventListener('focusin',resetHands));
 function updateStick(e){
  const b=stick.getBoundingClientRect(),r=b.width*.347;
  let x=(e.clientX-b.left-b.width/2)/r,z=(e.clientY-b.top-b.height/2)/r;
  const len=Math.max(1,Math.hypot(x,z));x/=len;z/=len;
  w.joyX=x;w.joyZ=z;$('#stick i').style.transform='translate('+x*r+'px,'+z*r+'px)'
 }
 stick.onpointerdown=e=>{
  if(w.stick!==null)return;e.preventDefault();w.stick=e.pointerId;stick.setPointerCapture(w.stick);updateStick(e)
 };
 stick.onpointermove=e=>{if(w.stick===e.pointerId)updateStick(e)};
 stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
  if(w.stick!==e.pointerId)return;w.joyX=w.joyZ=0;w.stick=null;$('#stick i').style.transform=''
 };
 function startLook(e){
  if(!w.walk||w.look)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  w.look={id:e.pointerId,x:e.clientX,y:e.clientY};stage.focus({preventScroll:true})
 }
 function look(e){
  if(!w.walk||w.look?.id!==e.pointerId)return;
  const speed=e.pointerType==='touch' ? .0061 : .0039;
  w.heading+=(e.clientX-w.look.x)*speed;w.pitch=clamp(w.pitch-(e.clientY-w.look.y)*speed,-1.28,1.32);
  w.look.x=e.clientX;w.look.y=e.clientY;labelsDirty=true
 }
 stage.addEventListener('pointerdown',startLook);stage.addEventListener('pointermove',look);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,e=>{if(w.look?.id===e.pointerId)w.look=null})
}


// A single cubic B-spline for the airframe and gimbal. Bearings are unwrapped before interpolation.
// Each control is east, height, south, bearing, downward tilt, optional chapter.
function planFlight(){
 const nodes=[
  [851,39,62,178,12,'gate'],[854,39,116,180,15],[857,48,180,181,10,'one'],
  [861,59,248,184,12],[873,86,299,191,25],[848,114,344,231,32],
  [783,122,363,276,24,'lab'],[690,109,365,301,17],[603,92,367,312,18],
  [530,94,374,332,21],[454,98,362,363,24],[413,100,384,394,27],
  [421,96,427,428,24],[478,80,440,465,22,'yi'],[532,59,433,476,25],
  [592,44,423,510,28],[652,48,424,563,31],[689,66,465,555,25],
  [706,87,527,548,24],[724,97,600,571,21,'library'],[745,101,670,612,26],
  [752,95,745,650,26],[710,93,820,684,25],[642,96,856,718,24],
  [583,106,842,755,25],[559,122,800,788,27],[607,132,752,783,21,'lian'],
  [685,111,701,774,23],[746,83,653,773,25],
  [795,69,604,64,33],[830,68,565,72,34],[887,77,552,65,21,'three'],
  [963,92,563,43,23],[1046,96,596,5,27],[1119,101,633,26,26,'gym'],
  [1166,104,660,69,22],[1238,92,703,39,21],[1320,86,741,5,22],
  [1410,109,760,-18,25],[1499,142,748,-61,32,'field'],[1550,165,768,-105,33],
  [1577,186,857,-99,35],[1541,214,990,-67,36],[1452,250,1096,-39,38],
  [1322,322,1188,-25,33],[1204,456,1313,-20,32]
 ];
 const count=nodes.length-1,parts=96,arc=[0],trace=new Path2D(),duration=192;
 function curve(u){
  const i=Math.min(count-1,Math.floor(u)),t=u-i,v=1-t;
  const a=nodes[Math.max(0,i-1)],b=nodes[i],c=nodes[i+1],d=nodes[Math.min(count,i+2)];
  const A=v*v*v/6,B=(4-6*t*t+3*t*t*t)/6,C=(4-6*v*v+3*v*v*v)/6,D=t*t*t/6;
  const axis=k=>a[k]*A+b[k]*B+c[k]*C+d[k]*D;
  return {x:axis(0),y:axis(1),z:axis(2),heading:axis(3)*deg,pitch:-axis(4)*deg}
 }
 for(let i=1;i<nodes.length;i++){
  const prior=nodes[i-1][3];
  nodes[i][3]+=360*Math.round((prior-nodes[i][3])/360)
 }
 // Length in a combined position and angle space puts a limit on pan speed
 // while preserving nonzero ground speed at all intermediate waypoints.
 let prev=curve(0);trace.moveTo(prev.x,prev.z);
 for(let i=1;i<=count*parts;i++){
  const p=curve(i/parts);
  arc.push(arc[i-1]+Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z,125*(p.heading-prev.heading),140*(p.pitch-prev.pitch)));
  if(i%8===0)trace.lineTo(p.x,p.z);prev=p
 }
 const length=arc[arc.length-1],ramp=5;
 function distance(t){
  const ease=s=>s*.5-ramp/(2*pi)*sin(pi*s/ramp);
  const u=t<ramp?ease(t):t>duration-ramp?duration-ramp-ease(duration-t):t-ramp*.5;
  return length*clamp(u/(duration-ramp),0,1)
 }
 function sample(seconds){
  const s=distance(clamp(seconds,0,duration));
  let i=0,j=arc.length-1;
  while(j-i>1){let k=(i+j)>>1;if(arc[k]<s)i=k;else j=k}
  return curve((i+(s-arc[i])/(arc[j]-arc[i]))/parts)
 }
 const starts=route.map((id,i)=>{
  const index=nodes.findIndex(p=>p[5]===id);
  return i===0?0:arc[index*parts]*(duration-ramp)/length+ramp*.5
 });
 // Direct jumps show the landmark once it is framed, after the approach.
 const previews=[0,10,32,54,90,108,124,140,162];
 return {sample,starts,previews,duration,trace}
}
const flightPlan=planFlight(),speeds=[1,1.5,2,.5,.75];
let speedIndex=0,scrubbing=false;
function flightChapter(t){return flightPlan.starts.reduce((result,start,i)=>t>=start?i:result,0)}
function flightTime(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function seekFlight(t){
 elapsed=clamp(t,0,flightPlan.duration);tourIndex=flightChapter(elapsed);
 const bar=$('#scrub'),progress=elapsed/flightPlan.duration;
 bar.value=progress*1000;bar.style.setProperty('--pos',(progress*100)+'%');
 const label=places[route[tourIndex]].title,stamp=flightTime(elapsed)+' / '+flightTime(flightPlan.duration);
 const p=$('#tourbar p'),title=$('#tourbar strong');
 if(title.textContent!==label)title.textContent=label;
 if(p.textContent!==stamp){p.textContent=stamp;bar.setAttribute('aria-valuetext',stamp)}
 if(elapsed>=flightPlan.duration)pause(true);
 labelsDirty=true
}
function tour(i=0){
 const entering=tourIndex<0;
 if(entering){
  stopSpin();leaveWalk();closePanel();motion=null;markView('');
  pressed($('#tour'),true);sceneMode('flight');pause(false)
 }
 seekFlight(flightPlan.previews[(i+route.length)%route.length]);
 if(paused)pause(true);
 stage.focus({preventScroll:true});revealScene()
}
function pause(value){
 paused=value;
 const b=$('#pause');b.innerHTML=icon(value?'play':'pause');
 b.title=value?(elapsed>=flightPlan.duration?'重新播放':'继续'):'暂停';b.setAttribute('aria-label',b.title)
}
function toggleFlight(){
 if(paused&&elapsed>=flightPlan.duration)tour(0);
 pause(!paused)
}
function stopTour(){
 if(tourIndex<0)return;
 tourIndex=-1;paused=false;scrubbing=false;pressed($('#tour'),false);sceneMode('')
}
function bindFlight(){
 $('#tour').onclick=()=>tour(0);
 $('#land').onclick=endImmersion;$('#pause').onclick=toggleFlight;
 $('#prev').onclick=()=>tour(tourIndex-1);$('#next').onclick=()=>tour(tourIndex+1);
 $('#rate').onclick=()=>{speedIndex=(speedIndex+1)%speeds.length;$('#rate').textContent=speeds[speedIndex]+'×'};
 const bar=$('#scrub');
 bar.onpointerdown=e=>{scrubbing=true;bar.setPointerCapture(e.pointerId)};
 bar.onlostpointercapture=bar.onpointercancel=bar.onpointerup=()=>scrubbing=false;
 bar.oninput=()=>{seekFlight(Number(bar.value)/1000*flightPlan.duration);if(paused)pause(true)};
 document.addEventListener('visibilitychange',()=>{prevTime=performance.now();scrubbing=false})
}
function immersiveCamera(){
 const foot=walker.walk,p=foot?walker:flightPlan.sample(elapsed);
 const {x,y,z,heading:h,pitch:a}=p;
 if(camera.view?.enabled)camera.clearViewOffset();
 camera.fov=foot?(W<H?80:68):(W<H?68:48);
 camera.near=foot ? .19 : 1.55;
 cityHaze.near=foot?145:Math.max(325,y*1.65);cityHaze.far=foot?1190:cityHaze.near+1295;
 camera.position.set(x,y,z);target.set(x+sin(h)*cos(a)*130,y+sin(a)*130,z-cos(h)*cos(a)*130);
 camera.lookAt(target);camera.updateMatrixWorld();camera.updateProjectionMatrix();
 if(foot&&footRoute)updateGuidance();
 radar(x,z,h,!foot)
}
function immersiveWater(){
 const {x,z}=camera.position;
 const dist=Math.min(Math.hypot(x-624,z-473),Math.hypot(x-886,z-545));
 const fade=clamp(((small?245:365)-dist)/85,0,1);
 if(fade>0){reflect(target,200);useMirror.value*=fade*fade*(3-2*fade)}
 else useMirror.value=0
}

const icons={
 route:'M8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14-12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 18h10a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h10',
 photo:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11l-1 1H3l-1-1V8ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 swap:'M7 21V3L3 7m4-4 4 4m6-4v18l4-4m-4 4-4-4',
 star:'m12 2 3 6.4 7 1-5 5 1 7-6-3.4-6 3.4 1-7-5-5 7-1Z',
 link:'M9 15l6-6m-5-1 4-4a4.3 4.3 0 1 1 6 6l-4 4m-2 2-4 4a4.3 4.3 0 1 1-6-6l4-4',
 blocks:'M2 21h20M3 21V8h6v13m0-16 7-3v19m0-10h5v10M6 12v1m0 3v1m6-10v1m0 3v1m0 3v1',
 arena:'M2 10c1-5 5-7 10-7s9 2 10 7v9c0 1-4 2-10 2S2 20 2 19Zm0 0c1.5 2 18.5 2 20 0M9 21v-5h6v5M5 8h14',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19 M16.5 12a4.5 4.5 0 1 1-9 0a4.5 4.5 0 0 1 9 0',
 dusk:'M2 17h20M5 21h14M7 14a5 5 0 0 1 10 0M2 13h2m16 0h2M5 6l1.5 1.5M19 6l-1.5 1.5M12 3v3',
 moon:'M21 13A9 9 0 1 1 11 3a7.3 7.3 0 0 0 10 10Z',
 walk:'M14 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5 13l1.6-4 5-1.7 4.4 5 4 .7M12 8l-2 7 5 2 1 5M10 15l-1 3-5 4',
 plane:'M21.5 2.5 2 10.6l8.2 3.1 3.2 8.3 8.1-19.5ZM10.2 13.7 21.5 2.5',
 info:'M21.4 12a9.4 9.4 0 1 1-18.8 0a9.4 9.4 0 0 1 18.8 0M12 11v5M12 7.5V8',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',shrink:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',reset:'M3 11a9 9 0 1 1 2.3 7.2M3 5v6h6',
 pin:'M4.5 10a7.5 7.5 0 0 1 15 0c0 5-7.5 12-7.5 12S4.5 15 4.5 10ZM14.6 10a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0',
 search:'M17.6 10.7a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15.6 15.7 21 21',
 orbit:'M18.5 7C16.8 2.4 13 1 11 4S7.8 13 10 18s5 4 7 0M17 11l3 3-3 3M20 14c-11 5-23-1-15-5.5Q9 6 14 7.5',
 cube:'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
 gate:'M2 20h20M4 20V6h4v14m8 0V6h4v14M2 6l10-4 10 4M8 10h8M8 20v-4a4 4 0 1 1 8 0v4',
 wave:'M2 6q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 18q2.5-3 5 0t5 0 5 0 5 0',
 book:'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 1.5 3-2.5 6-2.5 10-1.5V4c-3-1-7-1-10 2ZM12 6v14',
 ball:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 7l5 4-2 5H9l-2-5Zm0 0V3m5 8 4-1M7 11l-4-1m12 6 2.3 3.7M9 16l-2.3 3.7',
 college:'M2 8l10-5 10 5-10 5-10-5ZM6 11v6q6 5 12 0v-6M22 9v7',
 building:'M3 21h18M5 21V4h10v17m0-12h5v12M9 8h2m-2 4h2m-2 4h2',
 flask:'M8 3h8m-6 1v6l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V4M8 15h8',
 play:'M6 4q0-1.6 1.6-.7L20 11q1.3 1 0 2L7.6 20.7Q6 21.6 6 20Z',pause:'M7.5 5v14m9-14v14',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',x:'M5 5l14 14M5 19 19 5'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const places={},markers=[];
function place(id,title,sym,x,y,z,d,a,e,desc,category='教学科研',lift=0,ty){
 places[id]={id,title,sym,x,y,z,d,a,e,desc,category,ty:ty??y*.41,lift}
}
place('one','1 号教学楼','college',855,51,417,449,168,34,'正对北门，主楼和两翼围成开敞庭院。穿过楼旁的林荫道，可以前往怡心湖和连心湖。','教学科研',23);
place('gate','北门','gate',855,21,189,181,179,7.6,'校区主入口位于双港东大街 1180 号。红色立柱与浅色门廊分列两侧，中间的校名石正对教学楼。','校园入口',43,9);
place('library','图书馆','book',634,63,719,295,47,29,'位于 2 号教学楼东侧、商学院南侧。从图书馆向东北步行，可到达连心湖畔。','学习空间',23);
place('field','田径场','ball',1282,4,863,786,27,49,'田径场位于校园东南角，东临经开大道。环形跑道围绕足球场，西侧是看台和球场。','运动场地',26);
place('lab','综合实验楼','flask',466,86,236,469,39,23,'位于校区西北侧。高层主楼与阶梯状裙楼围成实验楼庭院，承担实验教学与科研功能。','教学科研',21);
place('yi','怡心湖','wave',625,19,473,228,-28,25,'狭长的湖面沿西南至东北方向展开，折桥与六角亭连接两岸。湖的西侧是食堂，南侧通往商学院。','湖畔风景',32,6);
place('gym','体育馆','building',1340,44,554,596,-7,22,'体育馆在田径场北侧，东侧靠近经开大道。沿西侧道路可回到 3 号教学楼和连心湖。','运动场地',19);
place('lian','连心湖','wave',866,10,571,266,138,31,'穿过圆形广场，可以看见临水长廊、喷泉和曲折的湖岸。广场西北侧的道路通向教学区。','湖畔风景',20,7);
place('two','2 号教学楼','college',474,49,663,330,-20,40,'位于图书馆西侧，楼体围合内院，向北可抵达食堂。');
place('three','3 号教学楼','college',1045,42,461,275,21,27,'位于 1 号教学楼东南侧，西南临连心湖，东侧靠近露天球场。');
place('business','商学院','college',636,47,611,230,157,34,'位于怡心湖南侧，向南与图书馆相邻。');
place('food','第一食堂','building',311,26,569,260,20,35,'位于校区西侧，靠近第一公寓和生活服务区。','餐饮服务');
place('food23','第二、三食堂','building',465,26,539,256,30,36,'位于怡心湖西侧，南接 2 号教学楼。','餐饮服务');
place('clinic','卫生所','building',916,18,761,178,20,40,'位于校区南侧生活区，靠近第九公寓。','生活服务');
place('shop','生活超市','building',305,18,502,206,-16,40,'位于第一食堂北侧，为校内师生提供日常购物服务。','生活服务');
place('work','金工实训中心','flask',491,19,963,234,10,36,'位于校区西南端，靠近学生公寓区，承担工程实践教学。');
place('home','家属区','building',818,45,805,382,-13,46,'连心湖南侧的家属楼群，西侧是图书馆，东侧通往运动区。','生活服务');
place('power','配电房与发电房','building',705,10,904,369,6,46,'位于校区南侧，为校内教学与生活提供配套保障。','配套设施');
[[317,633],[248,704],[319,751],[431,838],[523,822],[647,888],[647,810],[430,404],[928,831]].forEach(([x,z],j)=>place('dorm'+(j+1),'第'+'一二三四五六七八九'[j]+'公寓','building',x,42,z,253,j===1?64:-20,38,['位于第一食堂南侧。','位于西侧生活区，楼体呈南北走向。','位于第二公寓南端，毗邻 2 号教学楼。','位于西南生活区，北侧为 2 号教学楼。','位于第四公寓东侧。','靠近校区南侧边界，北邻第七公寓。','位于图书馆南侧。','位于综合实验楼南侧，沿路向东可到怡心湖。','位于校区南侧，靠近卫生所和运动区。'][j],'学生宿舍',0));
const ray=new T.Raycaster(),target=v3(855,0,562);
let state={},motion=null,tourIndex=-1,elapsed=0,paused=false,spin=false,showPins=true,selected='all',labelsDirty=true;
const stage=$('#world'),finder=$('#finder'),panel=$('#place'),prefersStill=matchMedia('(prefers-reduced-motion:reduce)');
let W,H;
function view(id){
 if(id==='all'||id==='plan'){
  const plan=id==='plan';
  return {x:plan?878:W/H<.78?962:837,y:12,z:plan?610:W/H<.78?586:637,a:(plan?0:W/H<.78?82:-24)*deg,e:(plan?89.95:W/H<.78?44:33)*deg,d:plan?Math.max(2540,2790*H/W):W/H<.78?Math.max(2430,1830*H/W):Math.max(1630,2710*H/W)}
 }
 let p=places[id];return {x:p.x,z:p.z,y:p.ty,d:p.d*Math.max(1,1.31*H/W),a:p.a*deg,e:p.e*deg}
}
function pressed(el,on){el.setAttribute('aria-pressed',String(on))}
function markView(id){selected=id;$$('nav [data-view]').forEach(b=>pressed(b,b.dataset.view===id))}
function yaw(a,b){return Math.atan2(sin(b-a),cos(b-a))}
function move(end,duration=1250,arc=false){
 end.a=state.a+yaw(state.a,end.a);
 if(prefersStill.matches||!duration){state=end;motion=null;labelsDirty=true;return}
 motion={from:{...state},end,start:performance.now(),duration,arc}
}
function measurePins(){
 for(const {node} of markers)node.hidden=false;
 for(const obj of markers){obj.width=obj.node.offsetWidth;obj.height=obj.node.offsetHeight}
}
function resize(){
 W=innerWidth;H=innerHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,W>1850?1.3:small?1.5:1.75));renderer.setSize(W,H,false);camera.aspect=W/H;
 if(journey){fitSpace();frameRoute(journey.t)}
 if(!walker.walk&&tourIndex<0)measurePins();
 if(!state.d||selected==='all'||selected==='plan'){state=view(selected);motion=null}
 else if(places[selected]&&!spin&&tourIndex<0){state=view(selected);motion=null}
 camera.updateProjectionMatrix();labelsDirty=true
}
function setCam(){
 if(walker.walk||tourIndex>=0){immersiveCamera();return}
 const {x,y,z,a,e,d}=state;
 target.set(x,y,z);
 camera.position.set(x+d*sin(a)*cos(e),y+d*sin(e),z+d*cos(a)*cos(e));
 camera.lookAt(target);camera.updateMatrixWorld();
 camera.fov=32+clamp((d-800)/850,0,1)*clamp((1.13-e)*2.1,0,1)*3.3;
 cityHaze.near=Math.max(300,d+133);
 cityHaze.far=cityHaze.near+Math.min(1790,990+d*.39);
 camera.near=clamp((state.d-250)*.11,1.2,110);
 if(journey)camera.setViewOffset(W,H,journey.space.dx,journey.space.dy,W,H);
 else if(!panel.hidden&&(W>670||W>H))camera.setViewOffset(W,H,-Math.min(160,W*.16),0,W,H);
 else if(!panel.hidden&&W<=670&&H>=W)camera.setViewOffset(W,H,0,Math.min(91,H*.115),W,H);
 else if(camera.view?.enabled)camera.clearViewOffset();
 camera.updateProjectionMatrix();
 $('#compass div').style.transform='rotate('+a+'rad)';
}
function stopSpin(){spin=false;pressed($('#orbit'),false)}
function closePanel(){
 clearJourney();document.body.classList.remove('inspecting','searching');
 panel.hidden=true;finder.hidden=true;pressed($('#search'),false);labelsDirty=true}
function select(id,detail=true){
 const immersive=walker.walk||tourIndex>=0;
 stopSpin();leaveWalk();stopTour();closePanel();markView(id);
 if(detail&&places[id]){document.body.classList.add('inspecting');showDetail(places[id])}
 move(view(id),immersive?0:1240,true);if(immersive)revealScene()
}
function interrupt(){
 if(tourIndex!==-1)stopTour();stopSpin();motion=null;markView('');labelsDirty=true
}
function zoom(k){
 const next=motion&&!motion.arc?motion.end.d:state.d;interrupt();
 move({...state,d:clamp(next*k,55,Math.max(3400,3800*H/W))},260)
}
function populate(){
 for(const p of Object.values(places)){
  const node=document.createElement('button');node.className='pin';node.dataset.id=p.id;node.dataset.cat=p.sym==='wave'?'water':p.category==='运动场地'?'sports':'';
  node.innerHTML='<span>'+icon(p.sym)+p.title+'</span><i></i>';node.style.setProperty('--lift',(p.lift||18)+'px');node.onclick=()=>select(p.id);
  $('#points').append(node);markers.push({p,node,pos:v3(p.x,p.y,p.z),width:node.offsetWidth,height:node.offsetHeight})
 }
}
function pins(){
 if(journey)return;
 const occupied=[],limit=W<600?5:W<1000?7:10;
 const wide=W>670||W>H;
 for(const {node,p,pos,width:w,height:h} of markers){
  let ok=showPins&&tourIndex<0&&occupied.length<limit&&(state.d<1360||p.lift>0);
  const v=pos.clone().project(camera);let x=(v.x*.5+.5)*W,y=(-v.y*.5+.5)*H;
  let l=x-w/2,t=y-h+5,r=l+w,b=t+(W<841?26:34);
  if(v.z>1||v.z<0||l<8||r>W-(wide?88:14)||t<(wide?(W>1200?96:78):123)||b>H-(wide?100:118))ok=false;
  if((!panel.hidden||!finder.hidden)&&l<(wide?Math.min(395,W*.8):W))ok=false;
  if(wide&&l<402&&t<157||!wide&&t<169||b>H-(wide?124:153))ok=false;
  if(wide&&H<546&&r>W-178&&t<H*.76)ok=false;
  if(state.d<520&&p.id!==selected)ok=false;
  if(p.id===selected&&!panel.hidden)ok=false;
  if(!wide&&r>W-67&&b>H-413)ok=false;
  if(ok&&occupied.some(o=>l<o.r+6&&r>o.l-6&&t<o.b+5&&b>o.t-5))ok=false;
  if(ok){node.style.transform='translate('+Math.round(l)+'px,'+Math.round(t)+'px)';occupied.push({l,r,t,b})}
  if(node.hidden!==!ok)node.hidden=!ok
 }
}
function results(){
 const input=$('#finder input');
 const cr=s=>s.trim().replace(/宿舍楼?|寝室|宿舍/g,'公寓').replace(/教学楼|教室楼/g,'教').replace(/[零一二三四五六七八九]/g,x=>'零一二三四五六七八九'.indexOf(x)).replace(/[第号、\s]/g,'');
 const filtered=Object.values(places).filter(filters[category]).filter(p=>cr(p.title+p.category+(p.id.startsWith('dorm')?'宿舍':'')+({one:'工业软件学院一教',two:'二教',three:'三教',field:'操场跑道足球场篮球场',gate:'大门正门',business:'中澳智能制造学院',lab:'碳中和学院国际创新研究院',yi:'折桥凉亭',lian:'圆形广场喷泉长廊',food23:'第二食堂第三食堂'}[p.id]||'')).includes(cr(input.value)));
 const list=$('#results');list.innerHTML=filtered.length?'':category==='收藏'&&!favorites.size?'<p>在地点详情中点星标，就能在这里找到它。</p>':'<p>没有匹配的地点，试试其他关键词或分类。</p>';
 list.scrollTop=0;
 for(const p of filtered){const b=document.createElement('button');b.innerHTML='<span>'+icon(p.sym)+'</span>'+p.title+(favorites.has(p.id)?'<i>'+icon('star')+'</i>':'')+'<small>'+p.category+'</small>';b.onclick=()=>select(p.id);list.append(b)}
}
function search(){
 if(!finder.hidden){closePanel();return}
 interrupt();closePanel();finder.hidden=false;document.body.classList.add('searching');pressed($('#search'),true);$('#finder input').value='';pickCategory('全部');$('#finder input').focus({preventScroll:true})
}
function light(i){changeLight(i);$$('.sun button').forEach((el,j)=>pressed(el,j===i));labelsDirty=true}
function bind(){
 bindWalker();bindFlight();
 const click=(sel,fn)=>$(sel).onclick=fn;
 $$('.sun button').forEach((el,i)=>el.onclick=()=>light(i));
 $$('[data-view]').forEach(el=>el.onclick=()=>select(el.dataset.view));
 click('#plus',()=>zoom(.77));click('#minus',()=>zoom(1/.77));click('#reset',()=>select('all'));
 click('#compass',()=>{interrupt();move({...state,a:0},750)});
 click('#city',()=>{setContext(!neighbourhood.visible);pressed($('#city'),neighbourhood.visible);labelsDirty=true});
 click('#labels',()=>{showPins=!showPins;pressed($('#labels'),showPins);labelsDirty=true});
 click('#orbit',()=>{if(spin){stopSpin();return}interrupt();spin=true;pressed($('#orbit'),true);if(state.e>78*deg)move({...state,e:49*deg},600)});
 click('#search',search);click('#dismiss',closePanel);click('#closeSearch',closePanel);
 $('#finder input').oninput=results;
 click('#info',()=>$('#about').showModal());click('#seeMap',()=>{
  $('#about').close();$('.viewer').classList.remove('large');
  $('#campusMap img').src=images.map;$('#campusMap').showModal()
 });
 click('#campusMap img',()=>$('.viewer').classList.toggle('large'));
 $$('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})});
 click('#full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#hint').textContent='可按 F11 进入全屏';$('#hint').hidden=false;setTimeout(()=>$('#hint').hidden=true,2600)}});
 document.onfullscreenchange=()=>{const b=$('#full');b.innerHTML=icon(document.fullscreenElement?'shrink':'expand');b.title=document.fullscreenElement?'退出全屏':'全屏';b.setAttribute('aria-label',b.title)};
 window.addEventListener('resize',resize);window.addEventListener('keydown',key);
 const pointers=new Map();let origin,dragged=false,pan=false;
 const point=e=>[e.clientX,e.clientY];
 stage.oncontextmenu=e=>e.preventDefault();
 stage.onpointerdown=e=>{
  if(journey)return;
  if(walker.walk||tourIndex>=0)return;
  stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,point(e));origin=point(e);pan=e.button!==0||e.shiftKey;
  dragged=pointers.size>1
 };
 stage.onpointermove=e=>{
  if(journey||walker.walk||tourIndex>=0||!pointers.has(e.pointerId))return;
  const [x,z]=pointers.get(e.pointerId),dx=e.clientX-x,dz=e.clientY-z;
  if(!dragged&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<4)return;
  dragged=true;interrupt();pointers.set(e.pointerId,point(e));
  if(pointers.size>1){
   const [a,b]=[...pointers.entries()].find(([i])=>i!==e.pointerId)[1];
   state.d=clamp(state.d*Math.hypot(x-a,z-b)/Math.max(1,Math.hypot(e.clientX-a,e.clientY-b)),55,Math.max(3400,3800*H/W));panCam(dx/2,dz/2)
  }else if(pan)panCam(dx,dz);
  else{state.a-=dx*.006;state.e=clamp(state.e+dz*.0048,6*deg,89.95*deg)}
 };
 stage.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||journey||walker.walk||tourIndex>=0)return;if(dragged||pan||pointers.size)return;
  ray.setFromCamera(new T.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),camera);
  const hit=ray.intersectObjects(hits,false)[0];
  if(hit)select(hit.object.name);else closePanel()
 };
 stage.onpointercancel=e=>{pointers.delete(e.pointerId);dragged=true};
 stage.onwheel=e=>{e.preventDefault();if(journey||walker.walk||tourIndex>=0)return;zoom(Math.exp(clamp(e.deltaY*.0013,-.31,.31)))}
}
function panCam(dx,dz){
 const k=.574*state.d/H,a=state.a;
 state.x=clamp(state.x-k*(cos(a)*dx+sin(a)*dz),neighbourhood.visible?-520:205,neighbourhood.visible?2220:1565);
 state.z=clamp(state.z-k*(cos(a)*dz-sin(a)*dx),neighbourhood.visible?-450:95,neighbourhood.visible?1720:1106)
}
function key(e){
 const k=e.key;
 if($('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.target===$('#finder input')){
  if(k==='Escape')closePanel();
  if(k==='Enter'&&!e.isComposing)$('#results button')?.click();
  return
 }
 if(journey){
  if(k==='Escape')select('all');
  if(k===' '&&e.target.tagName!=='SELECT'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)toggleRoute()}
  return
 }
 if(!walker.walk&&tourIndex===-1&&k==='/'){e.preventDefault();if(finder.hidden)search();else $('#finder input').focus();return}
 if(handleWalkKey(e))return;
 if(k==='Escape'){if(tourIndex>=0)endImmersion();else if(!finder.hidden||!panel.hidden)closePanel();else stopSpin();return}
 if(e.code==='KeyF'&&!e.repeat){firstPerson(tourIndex>=0?route[tourIndex]:selected);return}
 if(k===' '&&(tourIndex>=0||e.target.tagName!=='BUTTON')){
  e.preventDefault();if(e.repeat)return;
  if(tourIndex<0)tour(0);else toggleFlight();return
 }
 if(tourIndex>=0){
  if(e.target.id!=='scrub'&&(k==='ArrowRight'||k==='ArrowLeft')){e.preventDefault();tour(tourIndex+(k==='ArrowRight'?1:-1))}
  return
 }
 if(/^[1-8]$/.test(k))$$('[data-view]')[Number(k)-1].click();
 if(k==='+'||k==='=')zoom(.8);
 if(k==='-')zoom(1.25);
 if(k==='Home')select('all');
 if(k.startsWith('Arrow')){
  e.preventDefault();interrupt();move({...state,a:state.a+({ArrowLeft:-.23,ArrowRight:.23}[k]||0),e:clamp(state.e+({ArrowUp:.14,ArrowDown:-.14}[k]||0),6*deg,89.95*deg)},260)
 }
}
let prevTime=0,lastFrame=-1000,lastMirror=-1000;
function render(time){
 requestAnimationFrame(render);
 let dt=clamp((time-prevTime)/1000,0,.1);prevTime=time;
 if(document.hidden||$('dialog[open]')){if(motion)motion.start+=dt*1000;return}
 if(tourIndex>=0&&!paused&&!scrubbing)seekFlight(elapsed+dt*speeds[speedIndex]);
 const immersive=walker.walk||tourIndex>=0;
 if(journey?.playing)updateJourney(dt);
 let dirty=(walker.walk&&walkStep(dt))||labelsDirty;
 if(spin&&!motion){state.a+=dt*.115;dirty=true}
 if(motion){
  const {start,duration,from,end,arc}=motion,t=clamp((time-start)/duration,0,1),k=t*t*(3-2*t);
  for(const key of Object.keys(from))state[key]=mix(from[key],end[key],k);
  if(arc){
   const lift=sin(pi*k)*Math.min(380,.46*Math.hypot(end.x-from.x,end.z-from.z));state.d+=lift;state.y+=lift*.27
  }
  if(t===1)motion=null;dirty=true
 }
 if(!dirty&&(time-lastFrame<(immersive||state.d<1120?48:140)||prefersStill.matches&&time>3500))return;
 lastFrame=time;setCam();clockUniform.value=time/1000;animated.forEach(fn=>fn(clockUniform.value));
 if(dirty){if(journey)projectTrail();else if(!immersive)pins();labelsDirty=false}
 if(immersive){if(dirty||time-lastMirror>900){immersiveWater();lastMirror=time}}
 else if(state.d<1120&&Math.hypot(state.x-755,state.z-508)<state.d*.43+235){
  if(dirty||time-lastMirror>2800){reflect(target,state.d);lastMirror=time}
 }else useMirror.value=0;
 renderer.render(scene,camera)
}
// Routing is confined to the virtual campus. Rasterize its geometry once on demand.
function campusNetwork(){
 const step=2,cols=730,rows=555,n=cols*rows;
 const ctx=canvas(cols,rows);
 ctx.scale(1/step,1/step);ctx.translate(-gx,-gz);
 ctx.lineJoin=ctx.lineCap='round';
 const gray=v=>'rgb('+v+','+v+','+v+')';
 const fill=(shape,v)=>{ctx.fillStyle=gray(v);ctx.fill(shape)};
 const draw=(lines,width,v)=>{ctx.strokeStyle=gray(v);ctx.lineWidth=width;for(const p of lines)ctx.stroke(outline(p,false))};
 ctx.save();
 ctx.clip(outline(footprint));
 fill(outline(footprint),178);
 draw(primary,19,47);draw(secondary,13,48);
 draw(parkPaths,8,33);
 draw(primary,6,23);draw(secondary,5,25);
 ctx.fillStyle=gray(40);ctx.fillRect(827,162,56,116);
 draw([[[875,153],[875,228],[875,271],[855,296]],[[636,785],[636,752]],[[632,567],[702,566]],[[387,490],[387,425]],[[1278,1004],[1282,975],[1197,975],[1168,942]],[[415,454],[393,494]],[[1167,523],[1190,491],[1217,487],[1302,538],[1302,669]],[[375,609],[352,641],[320,668]],[[1112,685],[1122,696]]],7,39);
 ctx.globalCompositeOperation='destination-out';
 for(const p of [paths.yi,paths.lian]){fill(p,0);ctx.strokeStyle='black';ctx.lineWidth=3;ctx.stroke(p)}
 ctx.globalCompositeOperation='source-over';
 for(const [x,z,r] of [[624,473,9],[858,577,30]]){
  ctx.beginPath();ctx.arc(x,z,r,0,tau);ctx.fillStyle=gray(37);ctx.fill()
 }
 draw(footBridges,5.2,24);
 ctx.restore();
 ctx.fillStyle=gray(30);ctx.fillRect(860,152,32,15);
 ctx.globalCompositeOperation='destination-out';
 ctx.fillStyle='#000';
 for(const o of walkObstacles){
  ctx.save();ctx.translate(o.x,o.z);ctx.rotate(Math.atan2(o.s,o.c));
  const w=o.w+.55,d=o.d+.55;
  ctx.fillRect(-w,-d,2*w,2*d);ctx.restore()
 }
 const data=ctx.getImageData(0,0,cols,rows).data,cost=new Uint8Array(n);
 for(let k=0;k<n;k++){
  const v=data[k*4];
  if(v>16&&data[k*4+3]>182)cost[k]=v<=33?10:v<=65?14:v<=110?27:56
 }
 const point=i=>[gx+(i%cols+.5)*step,gz+(Math.floor(i/cols)+.5)*step];
 function entry([x,z]){
  let best,score=Infinity;
  const u=Math.floor((x-gx)/step),v=Math.floor((z-gz)/step);
  for(let a=u-13;a<=u+13;a++)for(let b=v-13;b<=v+13;b++){
   const k=b*cols+a;if(!cost[k])continue;
   const [X,Z]=point(k),dist=Math.hypot(X-x,Z-z)+cost[k]*.095;
   if(dist<score&&canStand(X,Z)){best=k;score=dist}
  }
  return best
 }
 const gates=Object.fromEntries(Object.entries(walkPoints).map(([id,v])=>[id,entry(v)]));
 const dist=new Float64Array(n),previous=new Int32Array(n),visited=new Uint8Array(n);
 function solve(source,destination){
  const origin=gates[source],goal=gates[destination];
  if(!origin||!goal||goal===origin)return [];
  const endX=goal%cols,endY=Math.floor(goal/cols);
  const heap=[];
  function add(k,value){
   let p=heap.length;
   const dx=Math.abs(k%cols-endX),dy=Math.abs(Math.floor(k/cols)-endY);
   const weight=value+10*Math.max(dx,dy)+4.14*Math.min(dx,dy);
   while(p>0){
    const parent=(p-1)>>1;
    if(heap[parent].weight<=weight)break;
    heap[p]=heap[parent];p=parent
   }
   heap[p]={k,weight}
  }
  function take(){
   const first=heap[0].k,end=heap.pop();
   if(heap.length){
    let p=0;
    while(2*p+1<heap.length){
     let child=p*2+1;
     if(child+1<heap.length&&heap[child+1].weight<heap[child].weight)child++;
     if(end.weight<=heap[child].weight)break;
     heap[p]=heap[child];p=child
    }
    heap[p]=end
   }
   return first
  }
  dist.fill(Infinity);dist[origin]=0;visited.fill(0);add(origin,0);
  while(heap.length){
   const here=take();
   if(here===goal)break;
   if(visited[here])continue;visited[here]=1;
   for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
    const next=here+z*cols+x;
    if(visited[next]||!cost[next])continue;
    if(x&&z&&(!cost[here+x]||!cost[here+z*cols]))continue;
    const d=dist[here]+(cost[here]+cost[next])*(x&&z?.70710678:.5);
    if(d<dist[next]){dist[next]=d;previous[next]=here;add(next,d)}
   }
  }
  if(!isFinite(dist[goal]))return [];
  let points=[],prev=-1;
  for(let k=goal;k!==origin;k=previous[k]){
   const dir=k-previous[k];
   if(!points.length||dir!==prev)points.push(point(k));
   prev=dir
  }
  points.push(point(origin));
  return points.reverse()
 }
 return solve
}

// The campus guide uses local data. No account, GPS or map service is required.
let category='全部',toastTimer,solver,journey=null;
const planner=$('#planner');
const favorites=new Set(),storageKey='jxust.nc.saved.v1';
try{
 for(const id of JSON.parse(localStorage.getItem(storageKey)||'[]'))if(Object.hasOwn(places,id))favorites.add(id)
}catch{}
const filters={
 '全部':()=>true,'教学':p=>/教学|学习/.test(p.category),'生活':p=>/服务|配套/.test(p.category),
 '宿舍':p=>p.id.startsWith('dorm'),'风景':p=>/湖畔|入口/.test(p.category),'运动':p=>p.category==='运动场地',
 '收藏':p=>favorites.has(p.id)
};
const photos=new Set(['one','gate','yi','lian','library','field','gym','lab']);
function message(text){
 const h=$('#hint');h.textContent=text;h.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>h.hidden=true,2200)
}
function pickCategory(k){
 category=k;
 $$('#categories button').forEach(b=>pressed(b,b.textContent===k));
 results();$('#results').scrollTop=0
}
async function copyView(params){
 const url=new URL(location.protocol==='file:'?'https://lvjunning.loc.cc/campus.html':location.href);
 url.search=new URLSearchParams({...params,light:document.body.dataset.light});url.hash='';
 try{await navigator.clipboard.writeText(url.href);message('链接已复制')}
 catch{window.prompt('复制以下链接',url.href)}
}
function showDetail(p){
 panel.hidden=false;
 const photo=photos.has(p.id)?'<img class="placePic" alt="" src="./assets/'+'view-'+p.id+'.webp">':'';
 $('#placeContent').innerHTML=photo+
  '<div class="eyebrow">'+icon(p.sym)+p.category+'</div><h2>'+p.title+'</h2><p>'+p.desc+'</p>'+
  '<div class="actions"><button id="getThere" class="primary">'+icon('route')+'到这里</button>'+
  '<button id="goWalk">'+icon('walk')+'从这里漫游</button></div>'+
  '<div class="saveRow"><button id="savePlace" aria-pressed="false"></button><button id="linkPlace">'+icon('link')+'复制链接</button></div>';
 panel.scrollTop=0;
 $('#goWalk').onclick=()=>firstPerson(p.id);
 $('#getThere').onclick=()=>openRoute(p.id==='gate'?'library':'gate',p.id);
 $('#linkPlace').onclick=()=>copyView({view:p.id});
 const save=$('#savePlace');
 function sync(){
  const on=favorites.has(p.id);pressed(save,on);
  save.innerHTML=icon('star')+(on?'已收藏':'收藏地点')
 }
 save.onclick=()=>{
  if(favorites.has(p.id))favorites.delete(p.id);else favorites.add(p.id);
  sync();
  try{
   localStorage.setItem(storageKey,JSON.stringify([...favorites]));
   message(favorites.has(p.id)?'已收藏，可在搜索里查看':'已移出收藏')
  }catch{message('当前浏览器仅能在本次浏览中保存')}
 };
 sync()
}
function saveImage(){
 renderer.render(scene,camera);
 stage.toBlob(blob=>{
  if(!blob){message('当前浏览器无法保存图片');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='JXUST-'+(selected||'campus')+'-'+document.body.dataset.light+'.jpg';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/jpeg',.94)
}
function initExplorer(){
 const fitKeyboard=()=>{
  if(window.visualViewport)finder.style.setProperty('--available',Math.floor(visualViewport.height)+'px')
 };
 window.visualViewport?.addEventListener('resize',fitKeyboard);fitKeyboard();
 $('#walkRoute').onclick=startFootRoute;
 $('#guidance').onclick=faceRoute;
 for(const k of Object.keys(filters)){
  const b=document.createElement('button');b.textContent=k;
  b.onclick=()=>pickCategory(k);$('#categories').append(b)
 }
 $('#photo').onclick=saveImage;
 $('#openMap').onclick=()=>$('#seeMap').click();
 $('#planRoute').onclick=()=>openRoute('gate','library');
 for(const select of [$('#origin'),$('#goal')]){
  for(const p of Object.values(places))select.add(new Option(p.title,p.id));
  select.onchange=()=>{
   if($('#origin').value===$('#goal').value){
    const other=select.id==='origin'?$('#goal'):$('#origin');
    other.value=select.id==='origin'?journey.from:journey.to
   }
   drawRoute($('#origin').value,$('#goal').value)
  }
 }
 $('#reverse').onclick=()=>drawRoute(journey.to,journey.from);
 $('#endRoute').onclick=()=>select('all');
 $('#fitRoute').onclick=()=>{journey.playing=false;frameRoute(0);syncRoute()};
 $('#linkRoute').onclick=()=>copyView({from:journey.from,to:journey.to});
 $('#atGoal').onclick=()=>select(journey.to);
 $('#previewRoute').onclick=toggleRoute;
 $('#progress').oninput=e=>{journey.playing=false;frameRoute(Number(e.target.value)/1000);syncRoute()}
}
function clearJourney(){
 if(!journey)return;
 journey=null;planner.hidden=true;$('#trails').hidden=true;
 document.body.classList.remove('routing');measurePins();labelsDirty=true
}
function openRoute(from,to){
 stopSpin();closePanel();markView('');motion=null;
 document.body.classList.add('routing');
 planner.hidden=false;$('#trails').hidden=false;
 drawRoute(from,to)
}
function drawRoute(from,to){
 if(!solver)solver=campusNetwork();
 const points=solver(from,to);
 if(points.length<2){
  if(journey)select('all');
  else{planner.hidden=true;$('#trails').hidden=true;document.body.classList.remove('routing')}
  message('未找到可用路线，请重新选择地点');return
 }
 $('#origin').value=from;$('#goal').value=to;
 $('#originTag').textContent=places[from].title;
 $('#goalTag').textContent=places[to].title;
 // Round only the immediate vicinity of each bend. Preserve footbridge and shore alignment.
 const verts=points.map(([x,z])=>v3(x,1.6,z)),line=[verts[0]];
 for(let i=1;i<verts.length-1;i++){
  const a=verts[i-1],b=verts[i],c=verts[i+1];
  const start=b.clone().lerp(a,Math.min(.43,4/a.distanceTo(b)));
  const end=b.clone().lerp(c,Math.min(.43,4/c.distanceTo(b)));
  line.push(start,start.clone().lerp(end,.5).lerp(b,.5),end)
 }
 line.push(verts[verts.length-1]);
 const lengths=[0];
 for(let i=1;i<line.length;i++)lengths.push(lengths[i-1]+line[i].distanceTo(line[i-1]));
 const total=lengths[lengths.length-1];
 journey={from,to,line,lengths,total,bounds:new T.Box3().setFromPoints(verts),duration:clamp(total/38,9,33),playing:false,t:0};
 fitSpace();frameRoute(0);syncRoute()
}
function fitSpace(){
 const r=planner.getBoundingClientRect(),dock=W<=670&&H>=W;
 let left=dock?10:r.right+10,top=$('header').offsetHeight?Math.max(72,$('header').getBoundingClientRect().bottom+15):12;
 const right=W-12,base=dock?r.top-10:H-16;
 const width=Math.max(100,right-left),height=Math.max(100,base-top);
 const {min,max}=journey.bounds;
 const fit=Math.max(360,(max.x-min.x+22)*H/(.54*Math.max(60,width-Math.min(164,width*.42))),
 (max.z-min.z+25)*H/(.54*Math.max(60,height-Math.min(130,height*.4))));
 journey.space={left,top,base,right,dx:(W-left-right)/2,dy:(H-top-base)/2,fit,center:journey.bounds.getCenter(v3())}
}
function frameRoute(t){
 const j=journey,{fit,center}=j.space;
 j.t=t;
 const at=t*j.total;
 let i=1;while(i<j.lengths.length-1&&j.lengths[i]<at)i++;
 const a=j.line[i-1],b=j.line[i];
 j.point=a.clone().lerp(b,(at-j.lengths[i-1])/(j.lengths[i]-j.lengths[i-1]));
 const blend=clamp(t*8,0,1),ease=prefersStill.matches?0:blend*blend*(3-2*blend);
 const focus=center.clone().lerp(j.point,ease);
 state={x:focus.x,y:1.6,z:focus.z,a:0,e:mix(79,57,ease)*deg,d:mix(fit,Math.min(560,fit*.81),ease)};
 $('#progress').value=Math.round(t*1000);$('#position output').textContent=Math.floor(t*100)+'%';
 labelsDirty=true
}
function syncRoute(){
 const j=journey;
 $('#previewRoute').innerHTML=icon(j.playing?'pause':'play')+(j.playing?'暂停':j.t===1?'再看一次':j.t>0?'继续预览':'沿线预览');
 $('#routeNote').textContent=j.t===1?'预览结束 · 仅供虚拟游览':'模型路线仅供虚拟游览'
}
function toggleRoute(){
 if(journey.t>=1)frameRoute(0);
 journey.playing=!journey.playing;syncRoute()
}
function updateJourney(dt){
 frameRoute(Math.min(1,journey.t+dt/journey.duration));
 if(journey.t>=1){journey.playing=false;syncRoute()}
}
function projectTrail(){
 const j=journey,space=j.space;
 function screen(v){
  const p=v.clone().project(camera);
  return [Math.round((1+p.x)*W*.5),Math.round((1-p.y)*H*.5)]
 }
 const coords=j.line.map(screen),d='M'+coords.map(x=>x.join(',')).join('L');
 for(const p of $$('#trail path'))p.setAttribute('d',d);
 const [x,y]=screen(j.point);
 $('#traveller').setAttribute('cx',x);$('#traveller').setAttribute('cy',y);
 const start=coords[0],end=coords[coords.length-1];
 function tag(el,[x,y],above){
  const show=x>space.left&&x<space.right&&y>space.top&&y<space.base;
  el.hidden=!show;if(!show)return;
  const dx=clamp(x,space.left+el.offsetWidth/2,space.right-el.offsetWidth/2);
  el.style.left=dx+'px';el.style.top=(y+(above?-50:14))+'px';
  el.style.setProperty('--tip',(x-dx)+'px');el.classList.toggle('below',!above)
 }
 tag($('#originTag'),start,start[1]<=end[1]);
 tag($('#goalTag'),end,start[1]>end[1])
}

// Project the same polyline onto the ground and mini-map in first-person mode.
let footRoute=null;
function groundPoint(j,d){
 const {lengths,line}=j;
 d=clamp(d,0,j.total);
 let i=1;
 while(i<lengths.length-1&&lengths[i]<d)i++;
 return line[i-1].clone().lerp(line[i],(d-lengths[i-1])/(lengths[i]-lengths[i-1]))
}
function footDirection(){
 const j=footRoute,w=walker,here=v3(w.x,1.6,w.z);
 let distance=Infinity,along=0;
 for(let i=1;i<j.line.length;i++){
  const a=j.line[i-1],b=j.line[i],ab=b.clone().sub(a);
  const t=clamp(here.clone().sub(a).dot(ab)/ab.lengthSq(),0,1);
  const dist=here.distanceToSquared(a.clone().lerp(b,t));
  if(dist<distance){distance=dist;along=mix(j.lengths[i-1],j.lengths[i],t)}
 }
 const away=distance>12*12,target=groundPoint(j,along+(away?0:9));
 const arrived=here.distanceTo(j.line[j.line.length-1])<7;
 const bearing=arrived?walkPoints[j.to][2]*deg:Math.atan2(target.x-w.x,w.z-target.z);
 return {away,arrived,bearing,percent:Math.min(99,Math.floor(along/j.total*100))}
}
function faceRoute(){
 if(!footRoute)return;
 const dir=footDirection();
 if(dir.arrived){select(footRoute.to);return}
 walker.heading=dir.bearing;walker.pitch=-.095;labelsDirty=true;
 stage.focus({preventScroll:true})
}
function updateGuidance(){
 const {away,arrived,bearing,percent}=footDirection();
 const b=$('#guidance');
 b.querySelector('span').style.transform='rotate('+(yaw(walker.heading,bearing)-pi/4)+'rad)';
 const label=arrived?'已到达 · 查看详情':away?'偏离路线 · 点按转向':'已走 '+percent+'% · 点按转向';
 const status=b.querySelector('small');
 if(status.textContent!==label)status.textContent=label
}
function drawFootRoute(m){
 const j=footRoute,last=j.line[j.line.length-1];
 m.save();m.lineCap=m.lineJoin='round';m.strokeStyle='white';m.lineWidth=23;m.stroke(j.trace);
 m.strokeStyle='#5836dc';m.lineWidth=13;m.stroke(j.trace);
 m.fillStyle='#f36132';m.beginPath();m.arc(last.x,last.z,22,0,tau);m.fill();
 m.lineWidth=8;m.strokeStyle='white';m.stroke();m.restore()
}
function clearFootRoute(){
 if(!footRoute)return;
 const {arrows}=footRoute;
 scene.remove(arrows);arrows.geometry.dispose();arrows.material.dispose();arrows.dispose?.();
 $('#guidance').hidden=true;footRoute=null
}
function startFootRoute(){
 const j=journey;
 firstPerson(j.from);
 const count=Math.max(1,Math.floor(j.total/5));
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([
  0,0,-1.14, 1.35,0,.15, 1.35,0,.93, 0,0,-.33, -1.35,0,.93, -1.35,0,.15
 ],3));geo.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);
 const material=new T.MeshBasicMaterial({color:0x6647fa,side:T.DoubleSide,transparent:true,opacity:.94,depthWrite:false});
 const arrows=new T.InstancedMesh(geo,material,count);
 for(let i=0;i<count;i++){
  const d=(i+.58)/count*j.total,p=groundPoint(j,d),q=groundPoint(j,d+2.5);
  const mat=new T.Matrix4().makeRotationY(-Math.atan2(q.x-p.x,p.z-q.z));
  mat.setPosition(p.x,eyeHeight(p.x,p.z)-3.18,p.z);
  arrows.setMatrixAt(i,mat)
 }
 arrows.frustumCulled=false;scene.add(arrows);
 footRoute={...j,trace:outline(j.line.map(p=>[p.x,p.z]),false),arrows};
 $('#guidance').hidden=false;$('#guidance b').textContent=places[j.to].title;
 faceRoute()
}

try{
 model();resize();populate();bind();initExplorer();
 const params=new URLSearchParams(location.search),start=params.get('view'),from=params.get('from'),to=params.get('to');
 const mode=['day','sunset','night'].indexOf(params.get('light'));
 if(mode>0)light(mode);
 if(Object.hasOwn(places,from)&&Object.hasOwn(places,to)&&from!==to)openRoute(from,to);
 else if(start==='tour')tour(0);
 else if(start==='walk')firstPerson('gate');
 else if(start==='plan'||Object.hasOwn(places,start))select(start);
 setCam();pins();renderer.render(scene,camera);
 $('#loading').hidden=true;requestAnimationFrame(render)
}catch(err){$('#loading').hidden=true;$('#error').hidden=false;console.warn(err)}


}
