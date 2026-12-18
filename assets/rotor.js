/* Parametric study of a turbine rotor. Lengths are illustrative, in model units. */
(() => {
  const canvas = document.querySelector('#rotor');
  if (!canvas || !window.THREE) return;
  const T = window.THREE;
  const {sin,cos,PI,pow}=Math, tau=2*PI;
  const stage=canvas.parentElement;
  const renderer=makeRenderer();
  function makeRenderer(){
    try{
      const options={alpha:true,antialias:true,powerPreference:'low-power'};
      const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
      return context ? new T.WebGLRenderer({canvas,context,...options}) : null
    }catch{return null}
  }
  if (!renderer) return;
  const scene=new T.Scene(), rotor=new T.Group(), view=new T.OrthographicCamera(-2.8,2.8,2,-2,.1,30);
  view.position.z=10;
  scene.add(rotor);
  const split={value:0}, dark={value:0};
  const vertexShader=`
    attribute float ao;
    varying vec3 norm, world, pt;
    varying vec2 grid;
    varying float occlusion;
    void main(){
      norm=normalMatrix*normal;
      pt=position;
      grid=uv;
      occlusion=ao;
      vec4 v=modelViewMatrix*vec4(position,1.);
      world=v.xyz;
      gl_Position=projectionMatrix*v;
    }`;
  const fragmentShader=`
    varying vec3 norm,world,pt;
    varying vec2 grid;
    varying float occlusion;
    uniform vec3 tint;
    uniform float cutoff,night;
    float band(float a,float k,float s){
      return exp(-pow(abs((a-k)/s),2.));
    }
    float grain(vec2 p){
      return fract(52.982 * fract(dot(p,vec2(.06711,.005837))));
    }
    void main(){
      vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
      n.z=abs(n.z);
      vec3 v=normalize(vec3(-world.xy*.082,1.));
      vec3 r=reflect(-v,n);
      float k=dot(r,normalize(vec3(-.45,.87,.24)));
      float j=dot(r,normalize(vec3(.63,.53,-.48)));
      float fres=pow(1.-clamp(dot(v,n),0.,1.),3.);
      float a=atan(pt.x,pt.y);
      float l=.28+.21*k + .47*smoothstep(.28,.52,k) + .22*band(k,-.75,.16)
       + .42*band(k,-.35,.055) + .15*band(j,.4,.19) + .13*band(k,.1,.11) + .52*band(j,.77,.11);
      l+=.15*band(k,-.16,.03)+.12*band(k,.84,.06)+.2*band(j,-.79,.04);
      if(abs(n.z)>.45)l+=.11*sin(a*3.+1.)+.065*cos(6.*a);
      vec3 metal=mix(vec3(.095,.095,.137),vec3(.89,.918,1.),l)*tint;
      metal+=vec3(.17,.135,.44)*band(j,-.48,.24)+vec3(.13,.085,.45)*band(k,-.63,.13);
      metal+=.19*fres+vec3(.39)*band(k,.63,.087)+.23*band(j,.715,.05);
      metal*=occlusion;
      metal+=.038*(grain(gl_FragCoord.xy)-.5);
      vec2 m=max(fwidth(grid),vec2(.0001));
      vec2 h=abs(fract(grid-.5)-.5)/m;
      float ink=1.-smoothstep(.0,1.12,min(h.x,h.y));
      vec3 paper=mix(vec3(.924,.916,1.),vec3(.15,.143,.29),night);
      vec3 pen=mix(vec3(.305,.185,.97),vec3(.73,.67,1.),night);
      vec3 line=mix(paper,pen,clamp(.10*(1.-k)+.2*fres+.16*(1.-occlusion)+ink*.85,0.,1.));
      float wire=smoothstep(-.003,.003,world.x+.46*world.y-cutoff);
      gl_FragColor=vec4(mix(metal,line,wire),1.);
    }`;
  const steel=[.94,.98,1.03],satin=[1.09,1.10,1.13],graphite=[.41,.45,.56],violet=[.48,.275,1.23],black=[.15,.15,.23];
  const metals=new Map();
  function material(tint){
    if(!metals.has(tint))metals.set(tint,new T.ShaderMaterial({
      vertexShader,fragmentShader,side:T.DoubleSide,
      uniforms:{cutoff:split,night:dark,tint:{value:new T.Vector3(...tint)}}
    }));
    return metals.get(tint)
  }
  // Surfaces use their own U/V coordinates, so wire mode follows the underlying curves.
  function patch(u,v,evalPoint,tint,gridU,gridV,parent=rotor) {
    const pos=[],uv=[],ao=[],indices=[];
    for(let j=0;j<=v;j++) for(let i=0;i<=u;i++) {
      const s=i/u,t=j/v, [x,y,z,shade=1]=evalPoint(s,t);
      pos.push(x,y,z); uv.push(s*gridU,t*gridV);ao.push(shade);
      const k=j*(u+1)+i;
      if(i<u&&j<v)indices.push(k,k+1,k+u+1,k+1,k+u+2,k+u+1);
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setAttribute('ao',new T.Float32BufferAttribute(ao,1));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    const obj=new T.Mesh(geom,material(tint));parent.add(obj);return obj;
  }
  function ring(profile,tint,spokes=48,parent=rotor,res=144){
    for(let i=1;i<profile.length;i++){
      const [r1,z1,b1=1]=profile[i-1],[r2,z2,b2=1]=profile[i];
      patch(res,1,(s,t)=>{
        const r=r1+t*(r2-r1);
        return [cos(tau*s)*r,sin(tau*s)*r,z1+t*(z2-z1),b1+t*(b2-b1)]
      },tint,spokes,Math.max(1,Math.round(Math.hypot(r1-r2,z2-z1)/.16)),parent);
    }
  }
  function collar(r,h,z,depth,tint,edge=.015){
    const b=z-depth;
    ring([[h,b],[h,z-edge,.62],[h+edge,z],[r-edge,z],[r,z-edge],[r,b+edge,.83],[r-edge,b],[h,b]],tint,36)
  }
  function array(n,r,fn,shift=0){
    const group=new T.Group();
    fn(group);
    for(let i=0;i<n;i++){
      const a=shift+tau*i/n, m=group.clone();
      m.rotation.z=a;
      m.position.set(r*cos(a),r*sin(a),0);
      rotor.add(m);
    }
  }
  function drill(n,r,z,size,bolt=false){
    const w=size;
    array(n,r,g=>{
      ring([[w,z+.001],[w*.81,z+.009],[w*.77,z+.006]],steel,4,g,28);
      ring([[w*.81,z+.008,.76],[w*.7,z+.002,.3],[0,z+.0015,.32]],black,1,g,28);
      if(bolt){
        ring([[w*.62,z+.005],[w*.62,z+.024],[w*.52,z+.03],[w*.31,z+.03],[w*.24,z+.024],[w*.24,z+.019,.23],[0,z+.019,.2]],satin,6,g,6)
      }
    })
  }
  function blade(n,base,tip,z,twist,angle){
    array(n,0,g=>{
      function coords(s,t,side=0) {
        const r=base+(tip-base)*s;
        const a=twist*(.2*s+.8*s*s)+t*(.15+.092*s)+.07*sin(t*PI)+side*(.014+.012*sin(t*PI));
        const b=.63-.23*s+.07*cos(PI*t);
        const y=z+b*(.5-t)+.19*s*s+.03*cos(s*PI);
        const shade=(.52+.55*pow(s,.33))*(.99-.67*pow(t,1.2));
        return [r*cos(a),r*sin(a),y,shade]
      }
      for(const side of [-1,1])patch(25,14,(s,t)=>coords(s,t,side),satin,6,4,g);
      for(const edge of [0,1]){
        patch(25,1,(s,t)=>coords(s,edge,t*2-1),edge===0?satin:steel,6,1,g);
        patch(14,1,(t,k)=>coords(edge,t,k*2-1),steel,4,1,g)
      }
    },angle)
  }
  function turbine(){
    // Bladed wheel and front hub
    blade(28,.665,1.62,.36,.48,.1);
    ring([[.326,.01,.34],[.326,1.015,.63],[.34,1.035],[.7,1.035],[.732,1.003],[.751,.92],[.75,.86,.78],[.813,.79],[.803,.722,.75],[.705,.674,.6],[.706,.08,.39]],steel);
    collar(.508,.334,1.077,.05,satin,.012);
    collar(.679,.642,1.05,.026,graphite,.005);
    collar(.452,.394,1.094,.024,violet,.006);
    collar(.348,.288,1.048,.6,graphite);
    collar(.291,.241,.87,.56,steel);
    collar(.294,.24,.733,.25,black);
    drill(18,.576,1.035,.058,true);
    // Machined backplate and spacer
    collar(1.385,.43,.105,.155,graphite);
    collar(1.41,.51,.046,.085,violet);
    collar(1.44,.42,-.045,.115,steel);
    collar(1.185,.34,-.153,.51,graphite,.027);
    collar(1.215,.89,-.226,.048,satin);
    collar(1.207,.94,-.331,.065,violet);
    // Rear flange
    ring([[.34,-.615],[1.23,-.615,.53],[1.254,-.574],[1.482,-.574],[1.504,-.596],[1.504,-.71],[1.48,-.73],[1.1,-.73],[1.03,-.8],[.34,-.8]],satin);
    drill(42,1.373,-.574,.067);
    collar(1.32,.39,-.758,.048,graphite);
    collar(1.22,.38,-.805,.16,steel);
    collar(1.26,.38,-.935,.084,violet);
    collar(1.236,.36,-1.021,.14,steel);
    collar(1.27,.346,-1.155,.082,satin);
    collar(.67,.35,-1.22,.091,graphite);
  }
  turbine();
  let yaw=-.76, pitch=.40, spin=.1, selected='mixed';
  const thresholds={solid:3.8,mixed:.29,wire:-3.8};
  function draw(){
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if(!w||!h)return;
    const scale=Math.min(2.25,devicePixelRatio*1.5);
    if(Math.abs(canvas.width-w*scale)>1||Math.abs(canvas.height-h*scale)>1){
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    }
    const size=Math.max(1.95,2.21*h/w);
    Object.assign(view,{top:size,bottom:-size,left:-size*w/h,right:size*w/h});
    view.updateProjectionMatrix();
    rotor.rotation.set(pitch,yaw,spin,'YXZ');
    rotor.position.set(.08,0,0);
    dark.value=+(document.documentElement.dataset.theme==='dark');
    split.value=thresholds[selected];
    renderer.render(scene,view);
  }
  draw();
  stage.classList.add('ready');
  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const modes=[...stage.querySelectorAll('[data-mode]')];
  modes.forEach(b=>b.addEventListener('click',()=>{
    selected=b.dataset.mode;
    modes.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    draw();
  }));
  function reset(){
    yaw=-.76;pitch=.40;spin=.1;
    draw();
  }
  stage.querySelector('[data-reset]')?.addEventListener('click',reset);
  let hold=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button>0)return;
    canvas.setPointerCapture(e.pointerId);
    hold=[e.clientX,e.clientY,yaw,pitch];
  });
  canvas.addEventListener('pointermove',e=>{
    if(!hold||!canvas.hasPointerCapture(e.pointerId))return;
    yaw=hold[2]+(e.clientX-hold[0])*.009;
    pitch=hold[3]+(e.clientY-hold[1])*.009;
    draw();
  });
  canvas.addEventListener('lostpointercapture',()=>hold=null);
  canvas.addEventListener('dblclick',reset);
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Home')reset();
    else if(e.key.startsWith('Arrow')){
      yaw+=({ArrowLeft:-.14,ArrowRight:.14}[e.key]||0);
      pitch+=({ArrowUp:-.14,ArrowDown:.14}[e.key]||0);
      draw();
    }else return;
    e.preventDefault();
  });
  canvas.addEventListener('webglcontextlost',()=>stage.classList.remove('ready'));
  canvas.addEventListener('webglcontextrestored',()=>{draw();stage.classList.add('ready')});
})();
