/* Educational two-spool turbofan. X follows the flow. All lengths are illustrative. */
window.makeTurbofan = function (THREE) {
  const T=THREE, {sin,cos,PI,abs,sqrt,pow}=Math, turn=PI*2;
  const mix=(a,b,v)=>a+v*(b-a);
  const silver=[.94,.99,1.06], polished=[1.16,1.18,1.22], titanium=[.68,.747,.875],
    dark=[.273,.32,.42], carbon=[.13,.158,.24], shadow=[.045,.054,.077],
    navy=[.067,.165,.255], purple=[.032,.878,1.41], gold=[1.21,.78,.42],
    copper=[1.39,.55,.203], hot=[2.6,.54,.07], white=[1.4,1.4,1.45];
  const root=new T.Group(), modules=[], hits=[], rotors=[], doors=[];
  const vertexShader=`
    attribute vec3 pigment;
    varying vec3 n,c,p,w;
    void main(){
      vec4 a=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*a;
      n=normalMatrix*normal;c=pigment;
      p=position;w=a.xyz;
    }`;
  const fragmentShader=`
    varying vec3 n,c,p,w;
    uniform float emphasis,fade;
    float stripe(float v,float x,float k){
      float d=(v-x)/k;
      return exp(-d*d);
    }
    void main(){
      vec3 N=normalize(n);
      vec3 V=normalize(vec3(-w.xy*.033,1.));
      if(dot(N,V)<0.)N=-N;
      vec3 r=reflect(-V,N);
      float q=dot(r,vec3(-.30,.921,.248));
      float s=dot(r,vec3(.645,.374,-.666));
      float rim=pow(1.-max(0.,dot(N,V)),3.0);
      float diffuse=dot(N,vec3(-.49,.82,.26));
      float a=atan(p.y,p.z);
      float l=.425+.18*diffuse+.19*q+.34*smoothstep(.16,.39,q)+.25*stripe(q,-.68,.17)
        +.32*stripe(q,-.215,.09)+.19*stripe(s,-.76,.13)+.29*stripe(s,.65,.15)
        -.19*stripe(s,.10,.15)+.24*stripe(q,.67,.11);
      l=l+.062*cos(6.*a)+.049*cos(3.*a+.68)-.16*stripe(q,.86,.11);
      vec3 b=c*(.102+.77*l);
      float intensity=clamp((c.r+c.b)*.58,.07,1.);
      b+=intensity*(vec3(.19,.21,.235)*stripe(q,.46,.123)+vec3(.076,.173,.28)*stripe(q,-.55,.066)
           +vec3(.24,.22,.19)*stripe(s,.78,.031)+vec3(.27,.31,.46)*stripe(s,-.39,.11)
           +vec3(.44,.49,.63)*stripe(q,-.008,.022));
      b+=mix(vec3(.031,.085,.14),vec3(.19,.28,.36),intensity)*rim;
      b+=vec3(.026,.14,.17)*stripe(q,-.49,.126);
      b+=.02*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
      if(c.r>1.95)b=vec3(1.,.48,.055)+.19*vec3(1.,1.,.24)*cos(a*19.);
      b=mix(b,b*vec3(.52,.91,1.03)+vec3(.001,.213,.302),emphasis);
      b=mix(b,b*.58+vec3(.164,.18,.235),fade);
      gl_FragColor=vec4(b,1.);
    }`;
  // Each group batches its parametric patches into a single indexed draw call.
  let owner,material,batch;
  function section(i) {
    owner=new T.Group();owner.userData.part=i;root.add(owner);modules[i]=owner;
    material=new T.ShaderMaterial({side:T.DoubleSide,vertexShader,fragmentShader,
      uniforms:{emphasis:{value:0},fade:{value:0}}});
    owner.userData.uniforms=material.uniforms;
  }
  function mesh(type,build) {
    batch={pos:[],color:[],faces:[]};
    build();
    if(!batch.pos.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(batch.pos,3));
    g.setAttribute('pigment',new T.Float32BufferAttribute(batch.color,3));
    g.setIndex(batch.faces);g.computeVertexNormals();g.computeBoundingSphere();
    const obj=new T.Mesh(g,material);obj.userData.part=owner.userData.part;
    owner.add(obj);hits.push(obj);
    if(type==='lp'||type==='hp'){obj.userData.hp=type==='hp';rotors.push(obj)}
    if(type==='door')doors.push(obj);

    batch=null;
  }
  function patch(u,v,point,col){
    const {pos,color,faces}=batch, start=pos.length/3;
    for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
      const [x,y,z,ao=1]=point(i/u,j/v);
      pos.push(x,y,z);color.push(col[0]*ao,col[1]*ao,col[2]*ao);
      if(i<u&&j<v){
        const a=start+j*(u+1)+i,b=a+u+1;
        faces.push(a,a+1,b,b,a+1,b+1)
      }
    }
  }
  const xyz=(x,r,t,k=1)=>[x,sin(t)*r,cos(t)*r,k];
  // Full annuli, and two complementary shells for the cutaway.
  const back=[1.34,5.34],front=[5.34,turn+1.34];
  function lathe(profile,paint,sector=[0,turn],segments=96){
    const [a,b]=sector,steps=Math.max(3,Math.ceil(segments*(b-a)/turn));
    for(let k=1;k<profile.length;k++){
      const [x0,r0,f=1]=profile[k-1],[x1,r1,g=1]=profile[k];
      patch(steps,1,(s,t)=>xyz(mix(x0,x1,t),mix(r0,r1,t),mix(a,b,s),mix(f,g,t)),paint)
    }
  }
  function sleeve(a,b,r,R,col,sector,thick=.035){
    lathe([[a,r-thick,.55],[a,r],[b,R],[b,R-thick,.55],[a,r-thick,.55]],col,sector);
    if(sector)for(const angle of sector)patch(1,1,(s,t)=>xyz(mix(a,b,s),mix(r,R,s)-thick*t,angle),silver);
  }
  function rim(x,r,width,col,sector,depth=.042){
    const a=x-width/2,b=x+width/2,f=Math.min(.012,width/4,depth/3);
    lathe([[a,r-depth,.52],[a,r-f,.92],[a+f,r],[b-f,r],[b,r-f,.85],[b,r-depth,.53],[a,r-depth,.49]],col,sector);
    if(sector)for(const ang of sector)patch(1,1,(s,t)=>xyz(mix(a,b,s),r-depth*t,ang),titanium)
  }
  function repeat(n,fn,offset=0,sector=[0,turn]){
    for(let i=0;i<n;i++){
      let angle=i*turn/n+offset;
      if(angle<sector[0])angle+=turn;
      if(angle>=sector[0]&&angle<sector[1])fn(angle,i)
    }
  }
  function fasteners(x,r,count,size,sector,base=dark){
    repeat(count,(a,i)=>{
      const bolt=(u,v)=>xyz(x+cos(turn*u)*v*size,r+.006,a+sin(turn*u)*v*size/r);
      patch(8,1,(s,t)=>bolt(s,t),base);
      patch(6,1,(s,t)=>{const q=bolt(s,.6*t);return [q[0],q[1]*1.004,q[2]*1.004]},i%3?polished:titanium)
    },.011,sector)
  }
  // Curved, cambered airfoils, with a rounded leading edge and tapered trailing edge.
  function blades(x,R,r,count,width,sweep,paint,fan=false,stator=false){
    const nu=fan?13:4,nv=fan?10:4;
    repeat(count,(a)=>{
      function skin(h,t,sign){
        const rr=mix(r,R,h), flex=fan?(.40*h*h-.065*h):.032*h*h;
        const chord=width*(fan?(.82+.27*h):(.85+.13*h));
        const skew=(fan?.16*h*h:.018*h)*width;
        const angle=a+flex+(sweep*(t-.5)*(1-.36*h)+.143*sin(PI*t))*chord/rr;
        const thickness=chord*(.012+.046*sqrt(t)*(1-t)*2.5)*(1-.47*h);
        const xx=x+(t-.5)*chord+skew;
        const ambient=(.51+.49*Math.pow(h,.37))*(1-.24*t)*(1-.13*Math.pow(h,8));
        return xyz(xx,rr,angle+sign*thickness/rr,ambient)
      }
      for(let side of [-1,1])patch(nu,nv,(s,t)=>skin(s,t,side),paint);
      patch(nv,1,(t,b)=>skin(1,t,2*b-1),stator?silver:polished);
      for(const edge of [0,1])patch(nu,1,(h,b)=>skin(h,edge,2*b-1),edge?paint:polished)
    },stator?.04:0)
  }
  function cable(points,r,paint){
    const path=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...xyz(...q))));
    const g=new T.TubeGeometry(path,points.length*3,r,6,false);
    const start=batch.pos.length/3;
    for(const val of g.attributes.position.array)batch.pos.push(val);
    for(let i=0;i<g.attributes.position.count;i++)batch.color.push(...paint);
    for(const j of g.index.array)batch.faces.push(j+start);
    g.dispose()
  }
  function panel(a,b,r,R,paint,bolts=32){
    const side=sector=>{
      sleeve(a,b,r,R,paint,sector,.054);
      if(sector===back){
        for(const edge of [1.34,5.34]){
          patch(14,1,(s,t)=>xyz(mix(a,b,s),mix(r,R,s)+.015-.097*t,edge),gold);
          patch(14,1,(s,t)=>xyz(mix(a,b,s),mix(r,R,s)+.016,edge+.031*t*(edge>3?-1:1)),silver);
        }
      }
      if(a>-3.4 || b<-1.8){
        rim(mix(a,b,.26),mix(r,R,.26)+.013,.027,carbon,sector);
        rim(mix(a,b,.28),mix(r,R,.28)+.012,.012,polished,sector);
      }
      if(a>-3.4){
        const h=mix(a,b,.55),hr=mix(r,R,.55);
        rim(h,hr+.042,.072,titanium,sector,.079);
        fasteners(h,hr+.042,29,.021,sector);
      }
      rim(a+.034,r+.031,.068,titanium,sector,.067);
      rim(b-.048,R+.037,.092,silver,sector,.071);
      rim(b-.108,R+.006,.018,carbon,sector);
      fasteners(b-.048,R+.037,bolts,.025,sector);
    };
    mesh('fixed',()=>side(back));mesh('door',()=>side(front))
  }
  // Intake lip, acoustic lining and front hoop.
  section(0);
  mesh('fixed',()=>{
    lathe([[-4.225,2.03],[-4.67,1.988],[-4.83,1.958],[-4.92,1.902],[-4.94,1.833],[-4.915,1.79],[-4.86,1.76],[-4.72,1.772],[-4.5,1.84],[-4.225,1.891,.57]],silver,undefined,144);
    lathe([[-4.77,1.772],[-4.56,1.827,.8],[-4.49,1.846,.67],[-4.215,1.885,.46]],dark,undefined,144);
    sleeve(-4.64,-4.213,1.997,2.045,navy);
    rim(-4.59,2.009,.041,purple);
    rim(-4.30,2.043,.025,titanium);
    rim(-4.225,2.064,.06,polished,undefined,.18);
    fasteners(-4.226,2.064,60,.017);
    for(let k=0;k<5;k++)rim(-4.69+k*.042,1.789+.011*k,.016,carbon,undefined,.013);
  });
  // Fan and outlet guide vanes
  section(1);
  mesh('lp',()=>{
    lathe([[-4.87,.005],[-4.83,.098],[-4.71,.191],[-4.56,.27],[-4.39,.33],[-4.22,.38],[-3.98,.415],[-3.76,.452],[-3.75,.01]],carbon);
    const spiral=[[-4.87,.003],[-4.83,.098],[-4.71,.191],[-4.56,.27],[-4.39,.33],[-4.22,.38]];
    patch(60,1,(s,t)=>{
      const k=Math.min(4,Math.floor(s*5)),f=5*s-k,A=spiral[k],B=spiral[k+1];
      return xyz(mix(A[0],B[0],f)-.003,mix(A[1],B[1],f)+.005,s*turn*1.28+t*(.185+.38*(1-s)))
    },white);
    rim(-4.242,.385,.042,polished);rim(-4.185,.397,.052,purple);
    blades(-4.02,1.856,.375,24,.478,1.19,silver,true);
    rim(-3.788,.455,.057,silver);
  });
  mesh('fixed',()=>{
    blades(-3.562,1.871,.494,27,.185,-.93,titanium,false,true);
    sleeve(-3.75,-3.43,.452,.507,dark);
    rim(-3.71,.48,.04,titanium);
    rim(-3.479,1.956,.058,polished,undefined,.097);
  });
  panel(-4.19,-3.46,2.038,2.026,navy,52);
  // Booster and outer bypass cowl
  section(2);
  panel(-3.459,-1.86,2.022,1.824,navy,48);
  mesh('fixed',()=>{
    for(const theta of [1.694,1.774,5.11]){
      cable([[-3.39,1.087,theta],[-3.20,1.172,theta],[-2.82,1.187,theta+.06],[-2.56,1.139,theta+.27],[-2.341,1.084,theta+.3]],.031,theta>3?gold:silver);
    }
  });
  mesh('fixed',()=>{
    lathe([[-3.47,1.09],[-3.415,1.058],[-3.339,1.051],[-3.305,1.101],[-3.42,1.123],[-3.47,1.09]],titanium);
    repeat(12,a=>{patch(7,1,(s,t)=>xyz(-3.34+s*.71+t*.18,1.096+s*.768,a-.08*s+.024*sin(PI*t)),silver)},.15,back);
  });
  function stages(a,b,count,r,R,h,H,spool,rows,turbine=false){
    const pitch=(b-a)/count;
    mesh(spool,()=>{
      lathe([[a,.191,.5],[a,r],[b,h],[b,.19,.54],[a,.19,.41]],dark);
      for(let j=0;j<count;j++){
        const m=(j+(turbine?.72:.27))/count,x=mix(a,b,m),hub=mix(r,h,m),tip=mix(R,H,m);
        rim(x,hub+.026,pitch*.474,turbine?gold:titanium,undefined,.058);
        blades(x,tip,hub,rows+j%2*2,pitch*.455,turbine?-.89:.93,turbine?gold:silver);
      }
    });
    mesh('fixed',()=>{
      for(let j=0;j<count;j++){
        const m=(j+(turbine?.24:.765))/count,x=mix(a,b,m),hub=mix(r,h,m),tip=mix(R,H,m);
        blades(x,tip+.022,hub+.035,rows+3,pitch*.376,turbine?.85:-.87,turbine?titanium:dark,false,true);
        rim(x,tip+.05,pitch*.20,turbine?copper:titanium,undefined,.047);
      }
      rim(a+.009,R+.051,.032,silver,undefined,.065);
      rim(b-.019,H+.056,.044,polished,undefined,.072);
      fasteners(b-.019,H+.056,34,.017);
    });
    panel(a,b,R+.095,H+.095,turbine?dark:titanium)
  }
  stages(-3.409,-2.315,3,.504,1.024,.583,.978,'lp',28);
  section(3);
  stages(-2.298,-.544,6,.585,.97,.658,.857,'hp',32);
  mesh('fixed',()=>{
    for(let i=0;i<4;i++){
      const t=1.23+i*.095;
      cable([[-2.23,1.05,t],[-2.014,1.186,t],[-1.57,1.21,t-.12],[-1.3,1.199,t+.08],[-.971,1.203,t+.12],[-.641,1.167,t+.18],[-.578,.99,t+.2]],.032,i===0?gold:silver)
    }
    for(let k=0;k<3;k++)cable([[-2.26,1.041,2.42+k*.089],[-2.08,1.137,2.43+k*.089],[-1.45,1.128,2.49+k*.089],[-.99,1.099,2.66+k*.089],[-.62,1.023,2.73+k*.089]],.028,k?polished:gold)
  });

  // Annular combustor, liner bands, inspection ports, pipes and heat indication.
  section(4);
  panel(-.522,.919,.955,1.033,dark);
  mesh('fixed',()=>{
    lathe([[-.52,.31],[-.52,.624],[-.286,.504],[.29,.504],[.89,.592],[.89,.29],[-.52,.31]],gold);
    sleeve(-.42,.87,.508,.599,hot);
    lathe([[-.483,.695],[-.39,.835],[-.32,.867],[.22,.9],[.601,.891],[.874,.858],[.877,.775],[.5,.798],[.188,.815],[-.293,.784],[-.48,.672]],copper,[.81,turn-.48]);
    for(const [x,rad] of [[-.339,.87],[-.204,.882],[.051,.895],[.319,.909],[.585,.899],[.768,.88]]){
      rim(x,rad+.018,.048,gold,[.81,turn-.48],.049);
      rim(x+.032,rad+.009,.023,hot,[.81,turn-.48],.036)
    }
    for(let j=0;j<3;j++)repeat(28,a=>{
      const x=-.081+j*.265,rad=[.891,.904,.902][j];
      patch(10,1,(s,t)=>xyz(x+cos(turn*s)*.051*t,rad+.001,a+sin(turn*s)*.06*t),dark);
      patch(10,1,(s,t)=>xyz(x+cos(turn*s)*.041*t,rad+.006,a+sin(turn*s)*.047*t),hot);
    },j*.09,[.88,turn-.56]);
    repeat(18,a=>{
      cable([[-.48,.71,a],[-.32,.712,a],[-.137,.717,a]],.053,gold);
      cable([[-.187,.724,a],[-.079,.727,a],[.36,.715,a+.04],[.72,.703,a+.05]],.037,hot)
    });
    for(let k=0;k<4;k++){
      const x=-.23+k*.263;
      rim(x,.746,.024,copper,[turn-.48,turn+.81],.027)
    }
    for(const x of [-.48,.86]){
      rim(x,1.004,.093,titanium,undefined,.161);
      fasteners(x,1.004,35,.032)
    }
    for(let k=0;k<4;k++){
      const t=1.46+k*.115;
      cable([[-.477,.942,t],[-.34,1.073,t],[.13,1.081,t],[.404,1.184,t+.16],[.677,1.144,t+.19],[.84,1.012,t+.21]],.027,k%2?copper:silver);
    }
    rim(-.29,.985,.023,polished,undefined,.02);
  });
  // Turbines use the same low or high spool as their corresponding compressor.
  section(5);
  stages(.927,1.737,2,.58,.867,.547,.99,'hp',35,true);
  section(6);
  stages(1.75,3.313,4,.546,.996,.446,1.158,'lp',29,true);
  mesh('fixed',()=>{
    for(let k=0;k<3;k++){
      const t=1.251+k*.104;
      cable([[1.812,1.055,t],[1.928,1.225,t-.09],[2.288,1.258,t-.13],[2.783,1.321,t+.112],[3.163,1.361,t+.13],[3.27,1.231,t+.13]],.03,k===1?gold:silver)
    }
    rim(1.783,1.087,.052,purple,undefined,.11);
    rim(3.253,1.222,.064,navy,undefined,.065)
  });
  section(7);
  mesh('fixed',()=>{
    sleeve(3.32,3.666,1.241,1.209,dark);
    rim(3.38,1.292,.096,polished,undefined,.133);
    fasteners(3.38,1.292,38,.032);
    rim(3.54,1.258,.067,purple,undefined,.077);
    sleeve(3.61,4.541,1.227,.947,titanium);
    rim(3.62,1.248,.093,polished,undefined,.103);
    rim(4.546,.967,.05,polished,undefined,.065);
    repeat(22,a=>{
      patch(1,1,(s,t)=>xyz(3.673+.847*s,1.225-.253*s,a+.012*t),dark);
      patch(1,1,(s,t)=>xyz(3.677+.838*s,1.222-.252*s,a+.012+.011*t),polished)
    });
    lathe([[3.331,.16],[3.331,.452],[3.639,.452],[4.128,.395],[4.756,.208],[5.059,.073],[5.12,.002]],dark);
    rim(4.48,.304,.037,titanium);
    blades(3.514,1.163,.432,9,.202,-.21,titanium,false,true);
  });
  // Nested shafts, visible between the modules when separated.
  section(8);
  mesh('lp',()=>{
    sleeve(-4.09,3.328,.128,.128,titanium);
    for(const x of [-4.08,-3.767,-2.67,2.17,3.014,3.294])rim(x,.148,.063,purple)
  });
  mesh('hp',()=>{
    sleeve(-2.282,1.73,.181,.181,gold);
    for(const x of [-2.24,-1.864,.149,1.219,1.665])rim(x,.195,.067,polished)
  });
  const gap=[-5.34,-3.5,-1.83,-.48,.83,2.18,3.49,4.92,0];
  const centers=[-4.593,-3.93,-2.858,-1.414,.204,1.327,2.542,4.117,-.38];
  function separate(t){
    modules.forEach((group,i)=>group.position.x=gap[i]*t)
  }
  function turnShaft(low,high){
    for(const obj of rotors)obj.rotation.x=obj.userData.hp?high:low
  }
  return {root,modules,hits,doors,centers,gap,turnShaft,separate};
};
