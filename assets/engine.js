(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const lab=$('.lab'), canvas=$('#viewer'), panel=$('#inspector'), content=$('#explain');
  const getEL=()=>window.LV_ENGINE_I18N?.[document.documentElement.dataset.lang||'zh']||null;
  const partData=i=>getEL()?.parts?.[i]||data[i];
  const data=[
    ['进气道','Intake','引导来流','进气道把迎面而来的空气平稳地送到风扇前。入口处的圆滑唇口让空气沿弧面转向，减少流动分离。','风扇希望每一圈都接收到尽可能均匀的气流。如果入口流场偏向一侧，叶片转过不同位置时，承受的气动力也会变化。','转到正面，观察银色圆环内侧的弧形过渡。唇口固定，后面的风扇在转。'],
    ['风扇','Fan','分配气流','风扇是入口后方最大的一圈转动叶片。它给空气做功，让一部分空气进入核心机，另一部分从外围的外涵道流过。','在这个双转子模型里，低压涡轮通过一根长轴驱动风扇。后面固定的导向叶片用来调整气流方向，减小旋转分量。','放慢演示，观察黑色整流锥上的白色螺线。顺着叶片从根部看到尖端，可以发现叶片逐渐扭转。'],
    ['低压压气机','Low-pressure compressor','初步增压','进入核心机的空气先经过这一组较大的叶片。它们在风扇之后继续对空气做功，为后面的高压压气机提供压力更高的来流。','低压压气机和风扇共用低压轴。每排动叶后面都配有静叶，引导空气以合适的方向进入下一排动叶。','用“单独查看”慢放，比较旋转叶排和固定叶排。外围深色罩壳示意外涵气流通道。'],
    ['高压压气机','High-pressure compressor','逐级增压','空气沿轴向穿过多排叶片。动叶向气流输入机械能，静叶让气流减速、调整方向，把一部分动能转化为静压。','随着压缩进行，空气密度增大，所需的流通面积会减小。模型中越靠近燃烧室，轮毂与叶尖之间的间距越小。','切到剖视，观察逐渐变短的叶片。这里的动叶和高压涡轮以同一角速度转动。'],
    ['环形燃烧室','Annular combustor','加热气流','压缩后的空气在这里与燃料混合并持续燃烧。气流吸收热量，形成高温燃气，为下游涡轮提供能量。','环形火焰筒围绕转轴布置。部分空气用于燃烧，另一部分参与冷却和掺混，使出口温度分布更适合后面的涡轮。','观察金色外壁上的开孔和内部橙色区域。燃烧室本身固定，穿过它中心的是传递扭矩的转轴。'],
    ['高压涡轮','High-pressure turbine','驱动高压轴','燃气离开燃烧室后首先进入高压涡轮。固定导向叶片让燃气转向并加速，燃气推动动叶，带动涡轮盘旋转。','涡轮盘把机械功传给高压轴，再由高压轴驱动前面的高压压气机。气流经过涡轮做功后，温度和总压下降。','在剖视中比较燃烧室两侧的叶排。高压涡轮与高压压气机隔着燃烧室，却由同一根轴连接。'],
    ['低压涡轮','Low-pressure turbine','驱动风扇','离开高压涡轮的燃气还可以继续做功。低压涡轮利用剩余的能量，驱动前端风扇和低压压气机。','低压轴从空心高压轴中穿过，两套转子可以按不同角速度转动。燃气逐步膨胀，模型用越来越高的叶片表现流通面积的增大。','观察最后几排叶片，开口沿气流方向逐渐变大。对照风扇，它们属于同一套转子。'],
    ['尾喷管','Core exhaust nozzle','加速排气','燃气从最后一排涡轮流出后，经核心喷管向后排出。喷管利用剩余压力加速气流，为发动机提供一部分推力。','中央尾锥与外侧喷管共同形成环形出口。模型采用分排气布局，经过风扇的外涵气流更早离开发动机，不经过核心喷管。','从尾部观察中央锥体和周围的环形通道。开启气流演示，对照蓝色外涵与橙色核心排气的出口。'],
    ['同轴转轴','Concentric shafts','传递扭矩','一根较长的低压轴从较短的空心高压轴内部穿过。两根轴共用一条几何轴线，机械上能各自独立转动。','低压轴连接风扇、低压压气机和低压涡轮。高压轴连接高压压气机与高压涡轮，模型用金色套筒表示它。','切到“单独查看”，从侧面识别长轴与短轴，再转向端面看内外套接关系。']
  ];
  const pressed=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const TAU=2*Math.PI, {cos,sin,sqrt}=Math, mix=(a,b,t)=>a+(b-a)*t;
  const mobile=()=>matchMedia('(max-width:760px) and (orientation:portrait)').matches;
  const nav=$('#navigation'), menu=$('.nav-toggle');
  function toggleMenu(on){menu.setAttribute('aria-expanded',String(on));nav.classList.toggle('open',on)}
  menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
  $('.dismiss').onclick=()=>$('#instructions').close();
  $('#instructions').addEventListener('click',e=>{
    if(e.target===e.currentTarget){
      const r=e.target.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
    }
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let running=!reduced.matches,orbit=false,marks=true,air=false,part=-1,solo=false,mode='cut',gap=0,goal=0;
  let renderer,model,camera,scene,flow,ray,w,h,ready=false,dirty=true,zoom=1,yaw=-.655,pitch=.272;
  let low=0,high=0,clock=0,rate=1,last=0,hover=-1;
  const speeds=[.25,.5,1,2],names=['0.25×','0.5×','1×','2×'];
  let speedIndex=2;
  const route=new URLSearchParams(location.search);
  const caseCards=[...document.querySelectorAll('#caseDock [data-case]')];
  for(const a of caseCards){
    if(a.dataset.case===route.get('case')&&route.has('at')){
      a.classList.add('resume');a.querySelector('small').textContent=getEL()?.resume||'继续演示';
      a.setAttribute('aria-label',(getEL()?.resume||'继续')+a.querySelector('b').firstChild.textContent)
    }
  }
  function caseLinks(){
    const view=[mode,Math.round(goal*100),part,+solo,+air,+running,speedIndex,(yaw%TAU).toFixed(4),pitch.toFixed(4),zoom.toFixed(3),+marks,+orbit].join('~');
    for(const a of caseCards){
      const q=new URLSearchParams({engine:view});
      if(a.dataset.case==='jixia'&&route.get('model')==='step')q.set('model','step');
      if(a.classList.contains('resume')){
        for(const key of ['at','feature','face','tab','retry','paths','check','model']){
          if(route.has(key))q.set(key,route.get(key).slice(0,30))
        }
      }
      a.href=siteDir('../projects/'+a.dataset.case+'/')+'?'+q
    }
  }
  function restoreEngine(){
    const saved=route.get('state')||'';
    if(/^(whole|cut|explode)(~[-.0-9]+){11}$/.test(saved)&&saved.length<140){
      const [view,...values]=saved.split('~'),fields=values.map(Number);
      if(!fields.every(Number.isFinite))return;
      const [split,i,only,flow,play,speed,y,x,z,show,rotate]=fields;
      setMode(view,view==='explode'?clamp(split,0,100)/100:0,true);
      if(Number.isInteger(i)&&i>=0&&i<data.length)select(i);
      solo=only===1&&part>=0;air=flow===1&&!solo&&mode==='cut';
      running=play===1;marks=show===1;pressed('#marks',marks);turnOrbit(rotate===1);
      yaw=clamp(y,-TAU,TAU);pitch=clamp(x,-1.48,1.48);zoom=clamp(z,.48,3.4);
      speedChanged(clamp(Math.round(speed),0,speeds.length-1));showMode()
    }else if(route.has('part')){
      const i=Number(route.get('part')),split=clamp(Number(route.get('split'))||0,0,100);
      if(Number.isInteger(i)&&i>=0&&i<data.length){
        setMode(split?'explode':'cut',split/100,true);select(i)
      }
    }
  }
  caseLinks();
  for(const ev of ['click','pointerdown','focusin','contextmenu'])$('#caseDock').addEventListener(ev,caseLinks,true);
  const allParts=data.map((d,i)=>{
    const el=document.createElement('button');
    el.type='button';el.dataset.part=i;
    el.innerHTML='<span class="pt-lbl">'+partData(i)[0]+'</span><svg width="1" height="1" aria-hidden="true"><path/><circle r="4.25"/></svg>';
    el.onclick=()=>select(i);
    $('#pointers').appendChild(el);
    return {el,lbl:el.querySelector('.pt-lbl'),path:el.querySelector('path'),dot:el.querySelector('circle')};
  });
  function updatePlayback(){
    const el=getEL();
    $('#smallPlay').innerHTML='<svg class="icon i-'+(running?'pause':'play')+'" aria-hidden="true" viewBox="0 0 24 24"><path d="'+(running?'M8 5v14M16 5v14':'M6 4L20 12 6 20Z')+'"/></svg>';
    $('#play').title=running?(el?.paused||'暂停'):(el?.running||'播放');
    $('#play').setAttribute('aria-label',$('#play').title);
    $('#play').setAttribute('aria-pressed',String(running));
    $('#smallPlay').setAttribute('aria-label',$('#play').title);
    $('#running').textContent=running?(el?.running||'运行中'):(el?.paused||'已暂停');
    lab.classList.toggle('paused',!running);
    for(const [index,radians] of [[1,.81],[2,1.76]]){
      const g=$('#g'+index);
      const rpm=running?radians*rate*60/TAU:0;
      g.querySelector('strong').textContent=rpm.toFixed(1);
      g.querySelector('.value').style.strokeDasharray=(260*rpm/36)+' 360';
    }
    document.querySelectorAll('[data-speed]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===speedIndex)));
    $('#smallSpeed').textContent=names[speedIndex];
    dirty=true;
  }
  function markDirty(){
    dirty=true;
    if(!ready)return;
    model.doors.forEach(d=>d.visible=mode==='whole'&&!solo);
    model.modules.forEach((g,i)=>{
      g.visible=!solo||part===i;
      g.userData.uniforms.emphasis.value=solo?0:part===i?.73:hover===i?.46:0;
      g.userData.uniforms.fade.value=part>=0&&!solo&&part!==i?.79:0;
    });
    flow.visible=air&&!solo;
  }
  function turnOrbit(v){orbit=v;pressed('#spin',v);dirty=true}
  function resetView(){
    yaw=solo?-.54:-.655;pitch=.272;zoom=1;turnOrbit(false);hover=-1;markDirty()
  }
  function showSplit(t){
    const n=Math.round(t*100);
    $('#split').value=n;
    $('#split').style.setProperty('--val',n+'%');
    $('output').textContent=n+'%';
  }
  function showMode(){
    const el=getEL();
    pressed('#whole',mode==='whole');pressed('#cut',mode==='cut');pressed('#explode',mode==='explode');
    pressed('#air',air);$('#legend').hidden=!air;$('.hint').hidden=air;
    pressed('#solo',solo);
    $('#solo span').textContent=solo?(el?.soloOn||'全部部件'):(el?.soloOff||'单独查看');
    $('#solo').title=$('#solo span').textContent;
    $('#solo').setAttribute('aria-label',$('#solo').title);
    markDirty()
  }
  function setMode(next,t=0,snap=false){
    if(solo){solo=false;resetView()}
    mode=next;
    goal=t;
    if(snap||reduced.matches)gap=goal;
    if(next!=='cut')air=false;
    if(next==='whole'&&part>=0)closePanel();
    showSplit(gap);showMode()
  }
  function airflow(){
    air=!air;
    if(air){
      setMode('cut',0,true);
      resetView();
      if(!running){running=true;updatePlayback()}
    }
    showMode()
  }
  function openPanel(catalog){
    panel.hidden=false;
    panel.classList.toggle('catalog',catalog);
    lab.classList.add('inspect');
    turnOrbit(false);hover=-1;zoom=1;
    content.scrollTop=0;
  }
  function showList(){
    openPanel(true);part=-1;solo=false;
    content.replaceChildren();
    data.forEach((_,i)=>{
      const d=partData(i);
      const b=document.createElement('button');b.type='button';
      b.innerHTML='<span>'+d[0]+'</span><small>'+d[2]+'</small>';
      b.onclick=()=>select(i);
      content.appendChild(b)
    });
    showMode()
  }
  function select(i){
    openPanel(false);part=(i+data.length)%data.length;
    const [label,en,role,summary,how,tip]=partData(part);
    const tipHead=getEL()?.tipTitle||'观察提示';
    content.innerHTML='<h2>'+label+'</h2><div class="en-name">'+en.toUpperCase()+'</div><p>'+summary+'</p><h3>'+role+'</h3><p>'+how+'</p><p class="tip"><strong>'+tipHead+'</strong>'+tip+'</p>';
    if(mode==='whole'&&part>1&&part!==7)mode='cut';
    if(part===8&&!solo&&ready){solo=true;air=false}
    if(solo)resetView();
    showMode()
  }
  function closePanel(){
    panel.hidden=true;lab.classList.remove('inspect');part=-1;
    if(solo){solo=false;resetView()}
    hover=-1;showMode()
  }
  function isolate(){
    if(part<0)return;
    solo=!solo;air=false;
    if(!solo&&part===8)setMode('explode',1);
    resetView();showMode()
  }
  $('#play').onclick=()=>{running=!running;updatePlayback()};
  function speedChanged(i){
    speedIndex=i;rate=speeds[i];updatePlayback()
  }
  document.querySelectorAll('[data-speed]').forEach((el,i)=>el.onclick=()=>speedChanged(i));
  $('#smallPlay').onclick=()=>$('#play').click();
  $('#smallSpeed').onclick=()=>speedChanged((speedIndex+1)%speeds.length);
  $('#split').oninput=e=>{const x=Number(e.target.value)/100;setMode(x?'explode':'cut',x,true)};
  $('#whole').onclick=()=>setMode('whole');
  $('#cut').onclick=()=>setMode('cut');
  $('#explode').onclick=()=>setMode('explode',1);
  $('#air').onclick=airflow;
  $('#spin').onclick=()=>turnOrbit(!orbit);
  $('#marks').onclick=()=>{marks=!marks;pressed('#marks',marks);dirty=true};
  function scale(k){zoom=clamp(zoom*k,.48,3.4);dirty=true}
  $('#plus').onclick=()=>scale(1.22);$('#minus').onclick=()=>scale(1/1.22);
  $('#reset').onclick=resetView;
  $('#parts').onclick=()=>panel.hidden?showList():closePanel();
  $('#exit').onclick=closePanel;$('#indexParts').onclick=showList;
  $('#solo').onclick=isolate;
  $('#prev').onclick=()=>select(part-1);$('#next').onclick=()=>select(part+1);
  $('#guide').onclick=()=>$('#instructions').showModal();
  function screenButton(){
    const expanded=!!document.fullscreenElement||document.body.classList.contains('expanded');
    const b=$('#fullscreen');b.title=expanded?'退出全屏':'全屏';b.setAttribute('aria-label',b.title);
    b.querySelector('path').setAttribute('d',expanded?'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
    dirty=true
  }
  $('#fullscreen').onclick=async()=>{
    if(document.body.classList.contains('expanded'))document.body.classList.remove('expanded');
    else if(document.fullscreenElement)await document.exitFullscreen();
    else try{await document.documentElement.requestFullscreen()}catch{document.body.classList.add('expanded')}
    screenButton()
  };
  document.addEventListener('fullscreenchange',screenButton);
  const instructions=$('#instructions');
  instructions.addEventListener('close',()=>{dirty=true});
  updatePlayback();
  // Two sets of streamlines. These show direction and the route of each flow, not CFD.
  function makeFlow(T){
    const group=new T.Group(), timing={value:0};
    group.userData.time=timing;
    function paths(count,cold) {
      const pts=[],coords=[],indices=[];
      const path=cold?[[-6.16,1.45],[-5,1.4],[-4.1,1.402],[-3.48,1.45],[-2,1.49],[-1,1.506],[1.32,1.56],[4,1.72],[5.5,1.83]]:
         [[-6.16,.89],[-4.22,.85],[-3.35,.79],[-2.4,.801],[-.55,.744],[.08,.689],[.78,.693],[1.74,.796],[2.64,.823],[3.36,.815],[4.52,.674],[5.86,.685]];
      for(let k=0;k<count;k++){
        const a=(k+.5)/count*TAU,baseline=cold?.017:.022;
        const spline=new T.CatmullRomCurve3(path.map(([x,r])=>new T.Vector3(x,r*sin(a),r*cos(a))));
        const curve=new T.TubeGeometry(spline,92,baseline,5,false),start=pts.length/3;
        const pos=curve.attributes.position;
        for(let j=0;j<pos.count;j++){
          const x=pos.getX(j);
          pts.push(x,pos.getY(j),pos.getZ(j));
          coords.push(x,k*.317)
        }
        for(let j of curve.index.array)indices.push(j+start);
        curve.dispose()
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
      g.setAttribute('timecode',new T.Float32BufferAttribute(coords,2));
      g.setIndex(indices);
      const mat=new T.ShaderMaterial({
        uniforms:{phase:timing,cold:{value:+cold}},transparent:true,depthWrite:false,depthTest:false,
        vertexShader:`attribute vec2 timecode;varying vec2 mark;
          void main(){mark=timecode;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float phase,cold;varying vec2 mark;
          void main(){
            float x=mark.x;
            float f=fract(.59*x-phase+mark.y);
            float d=smoothstep(.58,.94,f)*(1.-smoothstep(.945,1.,f));
            vec3 hot=mix(vec3(.015,.84,.89),vec3(1.,.31,.044),smoothstep(-.45,.12,x));
            vec3 col=mix(hot,vec3(.12,.5,1.),cold);
            float edge=smoothstep(-6.16,-5.75,x)*(1.-smoothstep(5.,5.83,x));
            gl_FragColor=vec4(col+.19*d,(.126+.843*d)*edge);
          }`
      });
      const object=new T.Mesh(g,mat);object.renderOrder=2;group.add(object)
    }
    paths(12,true);paths(8,false);
    return group
  }
  // Fit the projected envelopes of the modules; keep room for the drawer and labels.
  const bounds=[[-4.94,-4.19,2.06],[-4.87,-3.43,2.06],[-3.46,-1.86,2.05],[-2.3,-.53,1.17],[-.53,.926,1.15],[.92,1.74,1.1],[1.74,3.32,1.34],[3.32,5.12,1.29],[-4.09,3.33,.196]];
  function dockTop(){
    return $(air?'#legend':'#caseDock').getBoundingClientRect().top
  }
  function fit(){
    const phone=mobile(),inspecting=!panel.hidden;

    const horizontal=h<500;
    const roll=phone?-clamp((h/w-.87)*.89,.15,.91):0;
    const spread=solo?0:gap*gap*(3-2*gap);
    camera.rotation.set(-pitch+spread*.133,yaw+spread*.418,roll-spread*.044,'YXZ');
    camera.position.set(0,0,24).applyQuaternion(camera.quaternion);
    camera.updateMatrixWorld();
    const m=camera.matrixWorld.elements,x=m[0],y=m[4];
    const extents=k=>{
      let a=99,b=-99;
      bounds.forEach(([near,far,r],i)=>{
        if(solo&&i!==part)return;
        const span=r*sqrt(Math.max(0,1-k*k)),move=model.gap[i]*gap;
        a=Math.min(a,Math.min(near*k,far*k)+move*k-span);
        b=Math.max(b,Math.max(near*k,far*k)+move*k+span);
      });
      if(air){a=Math.min(a,-abs6(k));b=Math.max(b,abs6(k))}
      return [a,b]
    };
    function abs6(k){return Math.abs(k)*6+1.6*sqrt(Math.max(0,1-k*k))}
    const [a,b]=extents(x),[c,d]=extents(y);
    const topEnd=$('.top-tools').getBoundingClientRect().bottom-canvas.getBoundingClientRect().top;
    let left=w*.061,right=w*.949,top=Math.max(topEnd+18,h*.197),bottom=h*.806;
    if(phone){
      left=17;right=w-17;top=topEnd+18;bottom=h-64;
    }else if(horizontal){left=20;right=w-20;top=topEnd+16;bottom=h-54}
    if(air)bottom-=phone?26:12;
    if(inspecting){top=topEnd+12;bottom=h-(phone?54:74)}
    bottom=Math.min(bottom,dockTop()-canvas.getBoundingClientRect().top-7);
    $('#zoomlevel').textContent=Math.round(zoom*100)+'%';
    const groups=document.querySelectorAll('#axes g');
    groups.forEach((g,index)=>{
      const xi=m[index],yi=-m[4+index],line=g.querySelector('line'),name=g.querySelector('text');
      line.setAttribute('x2',xi*26);line.setAttribute('y2',yi*26);
      name.setAttribute('x',xi*36);name.setAttribute('y',yi*36);
    });
    const px=zoom*Math.min((right-left)/Math.max(.3,b-a),Math.max(85,bottom-top)/Math.max(.3,d-c));
    const midX=(left+right)/2,midY=(top+bottom)/2;
    camera.left=(a+b)/2-midX/px;camera.right=camera.left+w/px;
    camera.top=(c+d)/2+midY/px;camera.bottom=camera.top-h/px;
    camera.updateProjectionMatrix();
  }
  // Labels track points in the engine coordinate system.
  const anchors=[
    [-4.779,1.25,1.325,-1,-.39],
    [-4.173,-.65,-.581,1,-.79],
    [-2.782,-.566,.686,1,.16],
    [-1.46,.653,.71,-1,-.2],
    [.188,-.352,.697,1,.05],
    [1.363,.686,.52,-1,.03],
    [2.56,-.646,.927,1,.15],
    [4.007,.681,.807,-1,.34],
    [-.329,.09,.16,-1,.255]
  ];
  function labels(){
    const phone=mobile(),occupied=[];
    const available=marks&&panel.hidden&&!orbit&&zoom<=1.45&&Math.abs(camera.matrixWorld.elements[8])<.89;
    if(!available){
      for(const {el} of allParts)el.hidden=true;
      return;
    }
    const peak=$('.top-tools').getBoundingClientRect().bottom-canvas.getBoundingClientRect().top;
    const floor=Math.min($('.tool-rail').getBoundingClientRect().top,dockTop())-canvas.getBoundingClientRect().top-7;
    const wall=$('.tool-rail').getBoundingClientRect();
    const topOffset=canvas.getBoundingClientRect().top;
    for(const i of [1,4,3,6,7,0,5,2,8]){
      const {el,path,dot}=allParts[i];
      const [x,y,z,sign,drift]=anchors[i];
      if(i===8&&(gap<.76||phone||w<835)||phone&&[0,2,5].includes(i)||mode==='whole'&&![0,1,2,7].includes(i)){el.hidden=true;continue}
      const [dx,dy,dz]=i===1?[-4.173+gap*.122,-.65-gap*.23,-.581+gap*1.3]:[x,y,z];
      const pt=new THREE.Vector3(dx+model.gap[i]*gap,dy,dz).project(camera);
      const ax=(pt.x+1)*w*.5,ay=(1-pt.y)*h*.5;
      if(ax<5||ax>w-5||ay<5||ay>h-6){el.hidden=true;continue}
      el.hidden=false;
      const bw=el.offsetWidth,bh=el.offsetHeight;
      const shoot=phone?([3,7].includes(i)?-1:1):sign;
      const shift=phone?(shoot<0?-1:1)*w*.27:drift*w*.115;
      const bx=clamp(ax+shift-bw*.5,9,w-bw-9);
      let offset=phone?40:Math.min(185,h*.195);
      if(i===1)offset*=1.12;
      if(i===8)offset*=.64;
      offset*=1-.16*gap;
      const edge=phone?peak+6:(bx<w*.30?peak+35:peak+15);
      let by=clamp(ay+shoot*offset-bh/2,edge,floor-bh);
      if(!phone&&i===2&&gap<.48)by=mix(floor-bh-3,by,gap/.48);
      if(!phone&&i===0)by=Math.max(edge,by-h*.056);
      const collision=()=>occupied.some(q=>bx<q.r+7&&bx+bw>q.l-7&&by<q.b+5&&by+bh>q.t-5);
      if(collision())by+=shoot*(bh+9);
      if(by<edge||by+bh>floor+1||collision()||bx+bw>wall.left-4&&by+bh>wall.top-topOffset-4&&by<wall.bottom-topOffset+4){
        el.hidden=true;continue
      }
      const px=ax-bx-1,py=ay-by-1;
      const ex=clamp(px,13,bw-15),ey=py<0?0:bh-2;
      if(py>=-8&&py<bh+8&&px>-8&&px<bw+8){el.hidden=true;continue}
      el.style.transform='translate('+Math.round(bx)+'px,'+Math.round(by)+'px)';
      path.setAttribute('d','M'+px+' '+py+' L'+ex+' '+mix(py,ey,.68)+' L'+ex+' '+ey);
      dot.setAttribute('cx',px);dot.setAttribute('cy',py);
      occupied.push({l:bx,t:by,r:bx+bw,b:by+bh})
    }
  }
  const pointers=new Map();
  let mouseDown=null,moved=false,hoverFrame;
  function hit(e){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-r.left)/w*2-1,y:1-(e.clientY-r.top)/h*2},camera);
    const object=ray.intersectObjects(model.hits.filter(o=>o.visible&&o.parent.visible),false)[0]?.object;
    return object?.userData.part??-1
  }
  function distance(){
    const [a,b]=pointers.values();
    return b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0;
  }
  function turn(dx,dy){
    yaw-=dx;pitch=clamp(pitch+dy,-1.48,1.48);dirty=true;
  }
  function input(){
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      cancelAnimationFrame(hoverFrame);
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===1){
        moved=false;mouseDown={x:e.clientX,y:e.clientY};turnOrbit(false)
      }else moved=true;
      canvas.classList.add('grabbing');hover=-1;markDirty()
    };
    canvas.onpointermove=e=>{
      if(!pointers.has(e.pointerId)){
        if(e.pointerType!=='mouse'||orbit||pointers.size)return;
        cancelAnimationFrame(hoverFrame);
        hoverFrame=requestAnimationFrame(()=>{
          const id=hit(e);
          if(id!==hover){
            hover=id;canvas.style.cursor=id>=0?'pointer':'grab';
            markDirty()
          }
        });
        return
      }
      const old=pointers.get(e.pointerId),dist=distance();
      if(Math.hypot(mouseDown.x-e.clientX,mouseDown.y-e.clientY)>5)moved=true;
      if(!moved)return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(dist)scale(distance()/dist);
      else turn((e.clientX-old.x)*.009,(e.clientY-old.y)*.008);
    };
    function release(e){
      if(!pointers.delete(e.pointerId))return;
      if(!pointers.size)canvas.classList.remove('grabbing');
      if(!moved&&e.type==='pointerup'){
        const id=hit(e);
        if(id!==-1)select(id);
        else if(!panel.hidden)closePanel()
      }
    }
    canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=release;
    canvas.onpointerleave=()=>{cancelAnimationFrame(hoverFrame);hover=-1;markDirty()};
    canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-clamp(e.deltaY,-135,135)*.0017))};
    canvas.ondblclick=()=>{if(panel.hidden)resetView()};
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||$('dialog[open]'))return;
    if(e.key==='Escape'){
      if(nav.classList.contains('open')){toggleMenu(false);return}
      if(solo)isolate();else if(!panel.hidden)closePanel();
      else if(document.body.classList.contains('expanded'))$('#fullscreen').click();else turnOrbit(false);
      return
    }
    if(!ready||e.target.tagName==='INPUT')return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)$('#play').click()}
    if(e.code==='KeyR')resetView();
    if(e.key==='+'||e.key==='=')scale(1.12);
    if(e.key==='-')scale(1/1.12);
    const moves={ArrowLeft:[-.08,0],ArrowRight:[.08,0],ArrowUp:[0,-.08],ArrowDown:[0,.08]};
    if(moves[e.key]){e.preventDefault();turnOrbit(false);turn(...moves[e.key])}
  });
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    $('.device-zoom').textContent=matchMedia('(pointer:coarse)').matches||mobile()?'双指':'滚轮';
    const quality=Math.min(Math.max(1.3,devicePixelRatio),1.85,Math.sqrt(2350000/Math.max(1,w*h)));
    renderer.setPixelRatio(quality);renderer.setSize(w,h,false);
    dirty=true;
  }
  document.addEventListener('visibilitychange',()=>last=performance.now());
  function animate(t){
    requestAnimationFrame(animate);
    const dt=clamp((t-last)*.001,0,.5);
    if(document.hidden||$('dialog[open]')){last=t;return}
    if(!ready||(!running&&!dirty&&!orbit&&gap===goal)){last=t;return}
    if(!dirty&&t-last<(mobile()?29:15))return;
    last=t;
    if(running){
      low=(low+dt*rate*.81)%TAU;high=(high+dt*rate*1.76)%TAU;clock=(clock+dt*rate*1.38)%100;
      model.turnShaft(low,high);flow.userData.time.value=clock
    }
    if(orbit){yaw+=dt*.29;dirty=true}
    if(gap!==goal){
      gap+=Math.sign(goal-gap)*Math.min(Math.abs(goal-gap),dt*1.06);
      if(Math.abs(gap-goal)<.001)gap=goal;
      showSplit(gap);dirty=true
    }
    if(dirty){
      model.separate(gap);fit();labels();dirty=false
    }
    renderer.render(scene,camera)
  }
  window.addEventListener('lv-lang-change',()=>{
    allParts.forEach((p,i)=>{if(p.lbl)p.lbl.textContent=partData(i)[0]});
    for(const a of caseCards){if(a.classList.contains('resume'))a.querySelector('small').textContent=getEL()?.resume||'继续演示'}
    if(!panel.hidden){if(part>=0)select(part);else showList()}
    updatePlayback();showMode();dirty=true;
  });
  function fallback(){
    lab.classList.add('no-3d');
    $('#running').textContent=getEL()?.staticCut||'静态剖视';$('#play').disabled=true;$('#pointers').hidden=true;
    lab.classList.add('paused');ready=false
  }
  try{
    const options={antialias:true,alpha:true,powerPreference:'high-performance'};
    const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
    if(!context||!window.THREE){fallback();return}
    const T=window.THREE;
    renderer=new T.WebGLRenderer({canvas,context,...options});
    camera=new T.OrthographicCamera(-6,6,4,-4,.01,60);
    ray=new T.Raycaster();scene=new T.Scene();
    model=window.makeTurbofan(T);scene.add(model.root);
    flow=makeFlow(T);scene.add(flow);
    ready=true;showMode();input();resize();
    new ResizeObserver(resize).observe(canvas);
    window.addEventListener('resize',resize);
    document.fonts.ready.then(()=>dirty=true);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
    canvas.addEventListener('webglcontextrestored',()=>{
      lab.classList.remove('no-3d');$('#pointers').hidden=false;
      ready=true;updatePlayback();markDirty()
    });
    const start=new URLSearchParams(location.search).get('view');
    if(start==='explode')setMode('explode',1,true);
    if(start==='flow')airflow();
    if(start==='whole')setMode('whole');
    restoreEngine();caseLinks();
    requestAnimationFrame(animate)
  }catch(err){console.warn(err);fallback()}
})();
