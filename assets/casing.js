/* The 134 original surfaces share their meridians with the section view and turning animation.
   The optional flange details have separate IDs. All motion is illustrative. */
(()=>{
'use strict';
const data=window.casingSTEP,extended=new URLSearchParams(location.search).get('model')!=='step';
const {PI:pi,sin,cos,min,max,floor,hypot}=Math,tau=2*pi;
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>max(0,min(1,t)),ease=t=>sat(t)**2*(3-2*sat(t));
const groups=[
 ['face','端面','#54e7bd','前端面精车','端面车刀','前端有三道同轴止口。#254 是靠近通孔的环形平面，外径约 1163.86 mm。','从外缘向内进给，沿止口逐级加工端面。',254,2],
 ['outer','外圆','#ff995b','后段外圆车削','外圆车刀','后端最大外径为 1414.38 mm。外圆、斜面和肩面在轴向依次相接。','沿后段外径进给，在锥面与直壁之间改变切削方向。',216,2.3],
 ['step','台阶','#ffce50','后端止口车削','台阶车刀','后端的环形平面被两道短圆柱面分隔，形成深 2 mm 的端面止口。','沿后端轮廓加工止口，保留径向肩面。',213,1.8],
 ['groove','外环槽','#b68aff','外环槽车削','切槽刀','两处外环槽由槽底与两侧径向面限定，轴向宽度分别为 27.5 mm 和 32 mm。','依次切入两处槽底，沿轴向走刀，再退出到外轮廓。',231,3],
 ['bore','内孔','#56a6ff','前段内孔精镗','内孔镗刀','前端内壁由锥面、同轴圆柱面和圆弧过渡组成。截面上的轴向折返处形成内侧止口。','从前端进入孔内，沿内壁逐段加工。',146,2.5],
 ['taper','锥面','#ff879b','变径轮廓车削','仿形车刀','外径沿轴向连续变化。锥面、圆角和直线段共同形成前段的变径轮廓。','沿外壁跟随不同锥角进给，在圆角处连续过渡。',234,3],
 ['relief','内环槽','#46ded5','内槽与圆角加工','内切槽刀','截面中有多处向外凹入的内槽。#149 是半径 10 mm 的圆弧槽底。','剖开机匣观察内切槽刀沿凹槽和过渡圆弧进给。',149,3.2],
 ['liner','内锥面','#9cafff','后段内轮廓精镗','轮廓镗刀','后段内壁逐渐扩径，长锥面 #207 与若干短圆柱段、窄槽相接。','从内侧沿轴向走刀，保留各段锥面之间的过渡。',207,3.2]
];
const extras=[
 ['drill','通孔','#51c7ff','法兰孔阵列钻削','麻花钻','新增示例。在 #254 的 Ø1070 mm 节圆上等分 24 个 Ø20 mm 通孔，出口位于 #129。','每隔 15° 定位一次，逐孔进给、钻穿和退刀。',1001,5],
 ['spot','沉孔','#ffb557','孔口沉台加工','平底沉孔刀','新增示例。沿 24 个通孔的同一轴线加工 Ø26 mm、深 4 mm 的平底沉孔。','对准已钻通孔，进给至孔口沉台底面后退刀。',1101,4],
 ['slot','弧形槽','#ec8fff','弧形槽铣削','立铣刀','新增示例。四段弧槽相隔 90°，位于相邻法兰孔之间，槽宽 12 mm，深 5 mm。','先下刀，再沿节圆铣出 8° 圆弧，最后退刀并转至下一槽。',1201,4]
];
if(extended)groups.push(...extras);
const addon=[],count=k=>k==='slot'?4:24,extra=k=>['drill','spot','slot'].includes(k);
const number=id=>String(id%100).padStart(2,'0');
const label=a=>a.demo?({drill:'H',spot:'B',slot:'S'}[a.key]+number(a.id)):'#'+a.id;
if(extended)for(const [key,name,,,,,,first] of extras)for(let i=0;i<count(key);i++)
 addon.push({id:first+i,key,type:name,demo:true,neighbors:key==='drill'?[129,1101+i]:key==='spot'?[1001+i,254]:[254]});
const faces=[...data.faces,...addon],byId=id=>faces.find(a=>a.id===id);
const pathGroups={};
for(const [k] of groups){
 let set=faces.filter(h=>h.key===k);
 if(k==='bore')set=set.slice(-5).concat(set.slice(0,-5));
 let len=0;
 for(const f of set){
  f.start=len;f.dist=[0];
  if(!f.demo){
   for(let i=1;i<f.line.length;i++){
    const [x,r]=f.line[i-1],[X,R]=f.line[i];f.dist.push(f.dist[i-1]+hypot(X-x,R-r))
   }
  }
  f.length=f.demo?1:f.dist.at(-1);
  len+=f.demo?1:f.length+6
 }
 for(const f of set){
  f.start/=len;f.span=(f.demo?1:f.length+6)/len;f.at=f.start+f.span*(f.demo?(k==='spot'?.465:.42):.5)
 }
 pathGroups[k]=set
}
function current(k,t){
 const set=pathGroups[k];
 return set.find(a=>t<a.start+a.span)||set.at(-1)
}
function sample(a,u){
 const d=a.length*sat(u),l=a.line;
 let j=1;while(j<l.length-1&&a.dist[j]<d)j++;
 const [x,r]=l[j-1],[X,R]=l[j],w=(d-a.dist[j-1])/(a.dist[j]-a.dist[j-1]);
 return [mix(x,X,w),mix(r,R,w)]
}
function point(k,t){
 const a=current(k,t),u=sat((t-a.start)/a.span);
 if(!a.demo)return {a,u,xy:sample(a,u)};
 const slot=k==='slot',i=a.id%100-1,turn=ease((u-.8)/.2);
 const az=slot?i*pi/2+pi/24+mix(-4,4,sat((u-.16)/.48))*pi/180+turn*(pi/2-8*pi/180):(i+turn)*tau/24;
 const maxDepth=slot?5:k==='spot'?4:18.5;
 const depth=slot?mix(-30,5,sat(u/.16))-35*sat((u-.64)/.16):mix(-24,maxDepth,sat(u/.49))-(24+maxDepth)*sat((u-.49)/.31);
 return {a,u,az,depth,xy:[-23-depth,535]}
}
const internal=k=>['bore','relief','liner'].includes(k);
const scale=.00323,shift=383.228822,coords=([x,r])=>[r*scale,(x+shift)*scale];
function create(ctx){
 const {T,put,polar,v,faceAnchors,stock,stockColor,steel,edge,mid,dark,revolved,updateMesh}=ctx;
 const meshMap=new Map(),anchors={},allowances=[],plugs=[],slots=[];
 const profile=data.faces.flatMap(a=>a.line.slice(0,-1).map(coords));
 const vertex=(x,r,az=0)=>polar(...coords([x,r]),az);
 const cent=(i)=>tau*i/24;
 function contour(points){
  const p=new T.Path();p.moveTo(...points[0]);
  for(const q of points.slice(1))p.lineTo(...q);
  p.closePath();return p
 }
 const ring=(a,r)=>[r*sin(a),-r*cos(a)];
 const circle=(az,r,n=32)=>Array.from({length:n},(_,i)=>{
  const [x,y]=ring(az,535);return [x+r*cos(i*tau/n),y+r*sin(i*tau/n)]
 });
 function pocket(i,t=0){
  const base=i*pi/2+pi/24,a=base+(t*8-4)*pi/180,b=base+4*pi/180;
  const p=[];
  for(let j=0;j<=18;j++)p.push(ring(mix(a,b,j/18),541));
  for(let j=1;j<=12;j++){
   const [x,y]=ring(b,535),u=b+pi*j/12;p.push([x+6*sin(u),y-6*cos(u)])
  }
  for(let j=1;j<=18;j++)p.push(ring(mix(b,a,j/18),529));
  for(let j=1;j<12;j++){
   const [x,y]=ring(a,535),u=a+pi+pi*j/12;p.push([x+6*sin(u),y-6*cos(u)])
  }
  return p
 }
 function plane(path,x,holes=[]){
  const sh=new T.Shape(path.map(p=>new T.Vector2(...p)));sh.holes=holes.map(contour);
  const g=new T.ShapeGeometry(sh);g.scale(scale,scale,scale);g.rotateX(-pi/2);g.translate(0,(x+shift)*scale,0);return g
 }
 function annulus(a){
  const outer=Math.max(...a.line.map(p=>p[1])),inner=Math.min(...a.line.map(p=>p[1]));
  const row=r=>Array.from({length:data.segments},(_,j)=>ring(j*tau/data.segments,r));
  const holes=[row(inner)];
  for(let i=0;i<24;i++)holes.push(circle(cent(i),a.id===254?13:10));
  if(a.id===254)for(let i=0;i<4;i++)holes.push(pocket(i));
  return plane(row(outer),a.line[0][0],holes)
 }
 function walls(path,x0,x1){
  const verts=[],idx=[];
  for(let j=0;j<=path.length;j++){
   const [x,y]=path[j%path.length];
   for(const z of [x0,x1])verts.push(x*scale,(z+shift)*scale,-y*scale);
   const a=2*j;if(j)idx.push(a-2,a-1,a,a,a-1,a+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return g
 }
 function register(g,a,tone,p){
  const m=put(g,a.key,tone);m.userData.cad=a.id;
  meshMap.set(a.id,m);faceAnchors.set(a.id,{mesh:m,point:p});return m
 }
 // Each swept face has its own highlight and cut boundary. Bands represent finishing allowance.
 for(const a of data.faces){
  const k=a.key,section=a.line.map(coords);
  const g=extended&&[129,254].includes(a.id)?annulus(a):revolved(section,data.segments);
  const tone=a.type==='平面'?edge:internal(k)?[.62,.76,.91]:k==='groove'&&[223,231].includes(a.id)?[.84,.76,.66]:steel;
  const q=sample(a,.5);
  register(g,a,tone,vertex(...q,internal(k)?pi:0));
  const thickness=min(k==='groove'?14:internal(k)?7:9,a.length*.28);
  function band(t){
   const pts=[sample(a,t),...a.line.slice(1).filter((_,i)=>a.dist[i+1]>t*a.length)];
   const skin=pts.map(([x,r],i)=>{
    const [u,v]=pts[max(i-1,0)],[U,V]=pts[min(i+1,pts.length-1)];
    const d=thickness/max(.000001,hypot(U-u,V-v));
    return coords([x-(V-v)*d,r+(U-u)*d])
   });
   return revolved([coords(pts[0]),...skin,coords(pts.at(-1))],128)
  }
  const m=put(band(0),k,stockColor,stock);m.userData.cad=a.id;
  allowances.push({a,m,band,last:0})
 }
 if(extended){
  for(let i=0;i<24;i++){
   const az=cent(i),small=circle(az,10),large=circle(az,13),a=byId(1001+i),b=byId(1101+i);
   const pa=vertex(-27,535,az),pb=vertex(-23,546.5,az);
   const boreWall=register(walls(small,-27,-39.23195),a,dark,pa);
   // Let a ray through the empty centre select the matching through-hole.
   const pickDisc=new T.Mesh(plane(small,-23.01),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
   pickDisc.userData.proxy=boreWall;boreWall.parent.add(pickDisc);ctx.hitObjects.push(pickDisc);
   register(walls(large,-23,-27),b,mid,pb);
   register(plane(large,-27,[small]),b,[1.24,.87,.48],pb);
   const inner=put(plane(small,-23),a.key,edge,stock);
   const seat=put(plane(large,-23,[small]),b.key,edge,stock);
   const neck=put(walls(small,-23,-27),a.key,dark,stock);
   const back=put(plane(small,-39.23195),a.key,stockColor,stock);
   for(const obj of [inner,neck,back])obj.userData.cad=a.id;
   seat.userData.cad=b.id;
   plugs.push({inner,seat,neck,back,i})
  }
  for(let i=0;i<4;i++){
   const a=byId(1201+i),p=pocket(i),anchor=vertex(-25,535,i*pi/2+pi/24);
   register(walls(p,-23,-28),a,dark,anchor);
   register(plane(p,-28),a,[.45,.56,.68],anchor);
   const m=put(plane(p,-23),a.key,edge,stock);m.userData.cad=a.id;
   slots.push({i,m,last:0})
  }
 }
 for(const [k,,,,,,,id] of groups)anchors[k]=faceAnchors.get(id).point;
 const indices=Object.fromEntries(groups.map(([k],j)=>[k,j]));
 function remove(q){
  for(const item of allowances){
   const {a,m,band}=item,t=sat((q-indices[a.key]-a.start)/a.span);
   m.visible=t<.99999;
   if(m.visible&&item.last!==t)updateMesh(m,band(t));
   item.last=t
  }
  for(const {inner,seat,back,neck,i} of plugs){
   const d=sat(((q-8)*24-i)*42.5/.49/16.232-24/16.232);
   const h=sat(((q-9)*24-i)*28/.49/4-6);
   inner.visible=back.visible=d<1;seat.visible=neck.visible=h<1;
   inner.position.y=-d*16.232*scale;seat.position.y=-h*4*scale;
   neck.position.y=-h*4*scale
  }
  for(const item of slots){
   const t=sat(((q-10)*4-item.i-.16)/.48);item.m.visible=t<.9999;
   if(item.m.visible&&t!==item.last)updateMesh(item.m,plane(pocket(item.i,t),-23));
   item.last=t
  }
 }
 const turns=[3,4,3,5,4,6,6,6];
 function path(k,t,visual=false){
  const p=point(k,t);
  const az=extra(k)?p.az:(internal(k)?pi:1.38)+(visual?t*tau*turns[indices[k]]:0);
  return vertex(...p.xy,az)
 }
 function spin(k,t){
  if(extra(k)){
   const p=point(k,t);return k==='slot'?-pi/24-pi/2*(p.a.id-1201+ease((p.u-.8)/.2)):-p.az
  }
  return -t*tau*turns[indices[k]]
 }
 function pose(tool,k,t,rotation){
  const p=path(k,t),a=extra(k);
  if(a)p.applyAxisAngle(v(0,1,0),rotation);
  tool.position.copy(p);
  const axis=a?v(0,1,0):internal(k)?v(0,0,1):k==='face'?v(0,1,0):k==='step'?v(0,-1,0):polar(1,0,1.38);
  tool.quaternion.setFromUnitVectors(v(0,1,0),axis);
  if(a)tool.rotateY(t*560)
 }
 function cutter(k,g){
  const alloy=[1.32,.91,.32];
  const at=(geo,c,y)=>{const obj=put(geo,'face',c,g);obj.position.y=y;return obj};
  function rod(r,R,y,Y,c){return at(new T.CylinderGeometry(R,r,Y-y,28),c,(Y+y)/2)}
  if(extra(k)){
   const r=(k==='drill'?10:k==='spot'?13:6)*scale;
   rod(k==='drill'?0:r,r,0,.025,alloy);rod(r,r,.025,.33,edge);
   for(let i=0;i<3;i++){
    const pts=Array.from({length:33},(_,j)=>polar(r*.96,.025+j*.0094,i*tau/3+j*.205));
    at(new T.TubeGeometry(new T.CatmullRomCurve3(pts),36,r*.18,6,false),dark,0)
   }
   rod(r,r,.33,.54,alloy);rod(.07,.116,.54,.63,steel);rod(.116,.116,.63,.97,mid);
   for(const y of [.72,.79,.86])rod(.12,.12,y,y+.018,dark)
  }else{
   const internalTool=internal(k);
   at(new T.BoxGeometry(.089,.087,.052),alloy,.062).rotation.z=pi/4;
   at(new T.BoxGeometry(.105,internalTool?.41:.64,.107),dark,internalTool?.31:.43);
   rod(.06,.06,.115,.17,steel);
   if(internalTool){
    const bar=at(new T.CylinderGeometry(.076,.076,2.72,24),mid,.51);
    bar.rotation.x=pi/2;bar.position.z=-1.31
   }else rod(.087,.1,.74,.81,mid)
  }
 }
 return {profile,anchors,remove,path,pose,cutter,spin}
}
window.caseCAD={data,extended,groups,byId,faces,pathGroups,point,current,extra,internal,sample,create,label};
})();
