// Guided visits share the existing place catalog and camera.
function campusVisits({places,select,light,openRoute,icon,copyView,capture}) {
  const $=s=>document.querySelector(s);
  const dialog=$('#visitBook'), page=$('#visitPage'), tabs=$('#visitTabs');
  const tours=[
    ['初到南昌校区','gate',0,[
      ['gate','从校名石向里看，找到主楼与校门的中轴线。'],
      ['one','沿两翼围出的庭院看向南边，找一找通往湖边的路。'],
      ['food23','把视角转向东边。食堂旁边的湖，就是下一站。'],
      ['yi','顺着折桥找到六角亭，给第一次校园之行留张明信片。']]],
    ['两湖之间的黄昏','lian',1,[
      ['yi','从六角亭沿湖岸看过去，观察夕阳下水面的倒影。'],
      ['business','怡心湖以南，商学院与图书馆相邻。试着找出两座楼之间的路。'],
      ['library','沿东北方向望去，寻找另一片水面。'],
      ['lian','在临水长廊和喷泉之间选个角度，切换到夜景再看一次。']]],
    ['从课堂到车间','lab',0,[
      ['lab','从高层主楼往下看，留意裙楼逐级降低的轮廓。'],
      ['two','比较两处教学空间的院落形状，哪座楼的庭院更封闭？'],
      ['library','图书馆西边就是上一站，拉高视角看看它们之间的距离。'],
      ['work','来到校区西南角，看看实训中心与公寓区的相对位置。']]],
    ['夜跑前的校园','field',2,[
      ['three','从教学楼向东看，寻找露天球场。'],
      ['gym','沿东侧道路往南看，下一站的跑道在哪里？'],
      ['field','试试俯视视角，辨认看台、跑道与足球场。'],
      ['lian','从运动区回到湖畔，选一个能看见灯光的角度结束夜游。']]]
  ];
  const clues=[
    ['哪片水面上有折桥与六角亭？','yi','lian','library'],
    ['哪座建筑位于商学院南侧、2 号教学楼东侧？','library','two','gym'],
    ['哪里能同时看到环形跑道、足球场和西侧看台？','field','gym','three'],
    ['哪栋楼位于校区西北侧，有阶梯状裙楼？','lab','one','business'],
    ['哪处湖畔有喷泉、圆形广场和临水长廊？','lian','yi','gate'],
    ['到校区西南角参加工程实践，应该去哪里？','work','lab','three']
  ];
  const key='jxust.visits.v1';
  const ids=Object.keys(places);
  let saved={},persistent=true;
  try {saved=JSON.parse(localStorage.getItem(key)||'{}')||{}} catch {persistent=false}
  const valid=list=>new Set(Array.isArray(list)?list.filter(id=>ids.includes(id)):[]);
  const seen=valid(saved.seen), solved=valid(saved.solved);
  let active=null, question=0;
  function store(){
    try {localStorage.setItem(key,JSON.stringify({seen:[...seen],solved:[...solved]}))}
    catch {persistent=false}
  }
  function open(tab=0){
    $('#visitCount').textContent=seen.size+' / '+ids.length+' 处足迹';
    [...tabs.children].forEach((el,i)=>el.setAttribute('aria-pressed',i===tab));
    if(tab===0) {
      page.innerHTML='<div class="tourGrid">'+tours.map(([name,img,mode,stops],i)=>{
        const count=stops.filter(([id])=>seen.has(id)).length;
        return `<button data-tour="${i}"><img alt="" src="../assets/view-${img}.webp"><span>${['日间','黄昏','夜景'][mode]} · ${count}/4</span><strong>${name}</strong><small>${stops.map(([id])=>places[id].title).join(' → ')}</small></button>`;
      }).join('')+'</div><p>每条主题游有四站。逐站切换视角，也可随时步行漫游。右侧的相机仍可保存无字风景。</p>';
      page.querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>go(+b.dataset.tour,0,true));
    } else if(tab===1) {
      quiz();
    } else {
      page.innerHTML=`<progress max="${ids.length}" value="${seen.size}"></progress><p>${seen.size===ids.length?'全部到访，校园足迹已集齐！':'打开地点详情即可盖章。点击任意地点，回到三维校园。'}${persistent?'进度保存在当前浏览器。':'仅本次浏览有效。'}</p><div class="stamps">${ids.map(id=>`<button data-id="${id}" class="${seen.has(id)?'visited':''}">${icon(places[id].sym)}${places[id].title}<small>${seen.has(id)?'已到访':'未探索'}</small></button>`).join('')}</div>`;
      page.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{dialog.close();active=null;select(b.dataset.id)});
    }
    if(!dialog.open) dialog.showModal();
    page.scrollTop=0;
  }
  function quiz(){
    const [text,id,...others]=clues[question];
    const options=others.slice();
    options.splice([1,2,0,2,1,0][question],0,id);
    page.innerHTML=`<div class="riddle"><small>第 ${question+1} / ${clues.length} 题　·　已解开 ${clues.filter(c=>solved.has(c[1])).length} 题</small><h3>${text}</h3>${options.map(k=>`<button data-guess="${k}">${places[k].title}</button>`).join('')}<p role="status"></p><button id="skipClue">换一题 →</button></div>`;
    $('#skipClue').onclick=()=>{question=(question+1)%clues.length;quiz()};
    const feedback=page.querySelector('[role=status]');
    page.querySelectorAll('[data-guess]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.guess;
      if(k!==id){b.disabled=true;feedback.textContent=places[k].desc+' 再试一次。';return}
      solved.add(id);store();
      feedback.textContent='答对了！'+places[id].desc;
      page.querySelectorAll('[data-guess]').forEach(el=>el.disabled=true);
      b.disabled=false;b.className='correct';b.textContent='在校园中查看'+places[id].title+' ↗';
      b.onclick=()=>{dialog.close();active={quiz:true,id};select(id)};
      page.querySelector('.riddle small').textContent='已解开 '+clues.filter(c=>solved.has(c[1])).length+' / '+clues.length+' 题';
    });
  }
  function go(index,step,initial=false){
    if(!Number.isInteger(index)||!tours[index]||!Number.isInteger(step)||!tours[index][3][step]) return false;
    const [, ,mode,stops]=tours[index];
    if(dialog.open) dialog.close();
    if(initial) light(mode);
    active={index,step,id:stops[step][0]};
    select(active.id);
    return true;
  }
  function detail(p){
    seen.add(p.id);store();
    const content=$('#placeContent');
    if(active?.id!==p.id) active=null;
    const bar=document.createElement('div');
    bar.className='visitBar';
    bar.innerHTML='<button data-book>✓ 足迹 '+seen.size+'/'+ids.length+'</button><button data-card>'+icon('photo')+'制作明信片</button>';
    content.querySelector('.actions').before(bar);
    bar.querySelector('[data-book]').onclick=()=>open(2);
    bar.querySelector('[data-card]').onclick=()=>postcard(p);
    if(!active) return;
    const {index,step,quiz:isQuiz}=active;
    const guide=document.createElement('div');
    guide.className='visitStep';
    content.querySelector('h2').after(guide);
    if(isQuiz){
      guide.innerHTML='<button>线索挑战 · 下一题 →</button>';
      guide.firstChild.onclick=()=>{question=(question+1)%clues.length;open(1)};
      return;
    }
    const [name,,,stops]=tours[index];
    guide.innerHTML=`<div><button data-list>${name} · ${step+1}/4</button><button data-next>${step===3?'结束游览':'下一站 →'}</button></div><p>${stops[step][1]}</p><div><button data-prev>${step?'← 上一站':'所有主题'}</button>${step<3?'<button data-path>沿路去下一站</button>':''}<button data-share>分享本站</button></div>`;
    guide.querySelector('[data-list]').onclick=()=>open(0);
    guide.querySelector('[data-next]').onclick=()=>{
      if(step<3) go(index,step+1);
      else {active=null;select('all');open(0)}
    };
    guide.querySelector('[data-prev]').onclick=()=>step?go(index,step-1):open(0);
    if(step<3) guide.querySelector('[data-path]').onclick=()=>{
      const id=stops[step+1][0];
      active={index,step:step+1,id};
      openRoute(p.id,id);
    };
    guide.querySelector('[data-share]').onclick=()=>copyView({tour:index,stop:step});
  }

  function postcard(p){
    const surface=capture();
    if(!surface) return;
    const modal=$('#postcard');
    const canvas=$('#cardPreview'), ctx=canvas.getContext('2d');
    const input=$('#cardText'),status=$('#cardStatus');
    const w=canvas.width=1440;
    const h=Math.round(w*surface.height/surface.width);
    canvas.height=h+266;
    ctx.drawImage(surface,0,0,w,h);
    input.value='在南昌校区，留下这一刻。';
    const stamp=new Date().toLocaleDateString('zh-CN');
    function draw(){
      ctx.fillStyle='#f9f6ee';ctx.fillRect(0,h,w,266);
      ctx.fillStyle='#4238a5';ctx.font='bold 30px system-ui';
      ctx.fillText('JXUST   /   NANCHANG                                      '+stamp,58,h+58);
      ctx.fillStyle='#172e47';ctx.font='bold 55px system-ui';
      ctx.fillText(p.title,58,h+138);
      ctx.font='34px system-ui';ctx.fillText(input.value,58,h+210,920);
      ctx.textAlign='right';ctx.font='bold 32px system-ui';
      ctx.fillText('江西理工大学 · 南昌校区',1380,h+139);
      ctx.font='24px system-ui';ctx.fillText('数字校园原作 邵首纯  /  lvjunning.cn',1380,h+209);
      ctx.textAlign='left';
    }
    input.oninput=draw;draw();status.textContent='';
    $('#downloadCard').onclick=()=>{
      canvas.toBlob(blob=>{
        if(!blob){status.textContent='保存失败，请重试';return}
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);link.download='JXUST-'+p.title+'.jpg';link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      },'image/jpeg',.95);
    };
    modal.onclose=()=>{canvas.width=canvas.height=1};
    modal.showModal();
  }
  [...tabs.children].forEach((el,i)=>el.onclick=()=>open(i));
  $('#exploreCampus').onclick=()=>open();
  function follow(params,mode){
    if(!params.has('tour')||!params.has('stop')) return;
    go(Number(params.get('tour')),Number(params.get('stop')),mode<0);
  }
  return {detail,follow,reset(){active=null}};
}
