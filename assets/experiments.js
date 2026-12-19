(() => {
  const tr = (zh,en,ja) => ({zh,en,ja}[document.documentElement.dataset.lang] || zh);
  const pane = key => document.querySelector('[data-lab-pane="'+key+'"]');
  const svg = content => '<svg viewBox="0 0 480 330" aria-hidden="true">'+content+'</svg>';
  const line = (a,b,color,width=2) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${width}"/>`;
  const ink='var(--ink)', accent='var(--violet)', muted='var(--grey)', teal='#139d91', orange='#db7834';
  function mount(key,title,description) {
    const root=pane(key);
    root.innerHTML=`<div class="experiment"><div class="plot"></div><div class="settings">
      <h2>${title}</h2><p>${description}</p><div class="params"></div>
      <output></output><div class="operate"></div></div></div>`;
    return selector=>root.querySelector(selector);
  }
  function slider($,name,min,max,value,step=1) {
    const label=document.createElement('label');
    label.innerHTML=`<span>${name}</span><b>${value}</b><input type="range" min="${min}" max="${max}" value="${value}" step="${step}">`;
    $('.params').append(label);
    const input=label.querySelector('input');
    input.addEventListener('input',()=>label.querySelector('b').textContent=input.value);
    return input;
  }
  let stop=()=>{};
  function transport($,key,input,delay,draw) {
    const play=tr('播放','Play','再生'), pause=tr('暂停','Pause','一時停止');
    $('.operate').innerHTML=`<button>${play}</button><button>${tr('单步','Step','次へ')}</button><button>${tr('复位','Reset','リセット')}</button>`;
    const [run,next,reset]=$('.operate').children;
    let timer;
    const halt=()=>{clearInterval(timer);timer=null;run.textContent=play};
    function update(value) {
      input.value=value;
      input.dispatchEvent(new Event('input'));
    }
    function advance() {
      if(pane(key).hidden || document.hidden) return halt();
      update(+input.value+1);
    }
    input.oninput=()=>{if(input.value===input.max) halt();draw(+input.value)};
    run.onclick=()=>{
      if(timer) return halt();
      stop(); stop=halt;
      if(input.value===input.max) update(input.min);
      run.textContent=pause;
      timer=setInterval(advance,delay);
    };
    next.onclick=()=>{halt();advance()};
    reset.onclick=()=>{halt();update(input.min)};
    update(input.value);
  }

  // Search the nozzle AAG for an OD–flat–fillet triangle using a fixed pattern order.
  function match() {
    const $=mount('match',tr('哪块平面与圆弧相邻？','Which flat meets the fillet?','丸みに接する平面は？'),
      tr('VF2-H 简化示例。按外圆、平面、圆弧的顺序匹配，要求三者两两相邻。绿色为已匹配，橙色虚线为缺失的边。','Simplified VF2-H example. Match a cylinder, flat and fillet with all three edges present. Green marks matches, dashed orange marks missing edges.','VF2-H の簡略例。外周、平面、丸みの順に全辺を確認。緑は一致、橙の破線は不足した辺です。'));
    const nodes=[[235,167,'#136','OD'],[123,76,'#150','PLANE'],[73,220,'#135','PLANE'],[253,274,'#133','PLANE'],[385,171,'#131','PLANE'],[316,57,'#130','R1']];
    const edges=[[0,1],[0,2],[0,3],[0,4],[0,5],[4,5]];
    const frames=[], path=[];
    function search(depth) {
      for(const [i,node] of nodes.entries()) {
        if(node[3]!==['OD','PLANE','R1'][depth] || path.includes(i)) continue;
        const missing=path.find(j=>!edges.some(e=>e.includes(i)&&e.includes(j)));
        frames.push({selected:[...path],i,missing});
        if(missing!==undefined) continue;
        path.push(i);
        if(depth===2 || search(depth+1)) return true;
        path.pop();
        frames.push({selected:[...path],i,back:true});
      }
      return false;
    }
    search(0);
    const frame=slider($,tr('搜索步骤','Search step','探索手順'),1,frames.length,1);
    transport($,'match',frame,930,n=>{
      const {selected:prior,i,missing,back}=frames[n-1];
      const selected=[...prior];
      const bad=missing!==undefined;
      if(!bad&&!back) selected.push(i);
      let graph=edges.map(([a,b])=>line(nodes[a],nodes[b],selected.includes(a)&&selected.includes(b)?teal:muted,2)).join('');
      if(bad) graph+='<g stroke-dasharray="6 6">'+line(nodes[i],nodes[missing],orange,3)+'</g>';
      graph+=nodes.map(([x,y,id,type],j)=>{
        const color=selected.includes(j)?teal:i===j?orange:muted;
        return `<g transform="translate(${x} ${y})"><circle r="37" fill="var(--paper)" stroke="${color}" stroke-width="${i===j?5:2}"/><text fill="${ink}" text-anchor="middle"><tspan x="0">${id}</tspan><tspan x="0" dy="17" font-size="11">${type}</tspan></text></g>`;
      }).join('');
      $('.plot').innerHTML=svg(graph);
      $('output').textContent=bad?nodes[missing][2]+' ↔ '+nodes[i][2]+tr(' 缺边',' missing edge',' 辺なし'):
        back?tr('回溯，撤销 ','Backtrack from ','戻る ')+nodes[i][2]:
        selected.map(j=>nodes[j][2]).join(' → ')+(n===frames.length?' ✓':'');

    });
  }

  function cloud() {
    const $=mount('cloud',tr('保留轮廓，剔除孤立点','Filter isolated points','孤立点の除去'),
      tr('合成的三维环形点云。统计半径内的其他点，邻居不足的点标为橙色。半径过小也会误删环面上的点。','Count neighbors in a synthetic 3D ring. Orange points are rejected. Small radii can discard surface points too.','合成した環状点群で近傍点を数えます。橙は除外点。半径が小さいと表面の点も失います。'));
    const radius=slider($,tr('搜索半径','Radius','半径'),3,24,12);
    const threshold=slider($,tr('最少邻居数','Min. neighbors','最小近傍数'),1,14,4);
    const angle=slider($,tr('视角 (°)','View (°)','視角 (°)'),0,90,46);
    let seed=137;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    const points=Array.from({length:1120},(_,i)=>{
      if(i>=1000) return [random()*240-120,random()*220-110,random()*126-63];
      const a=i%100*Math.PI/50,b=Math.floor(i/100)*Math.PI/5,r=78+12*Math.cos(b)+random();
      return [r*Math.cos(a),r*Math.sin(a),12*Math.sin(b)+random()];
    });
    const neighbors=points.map(()=>[]);
    points.forEach(([x,y,z],i)=>{
      for(let j=0;j<i;j++){
        const [u,v,w]=points[j],d=(x-u)**2+(y-v)**2+(z-w)**2;
        if(d<=24**2){neighbors[i].push(d);neighbors[j].push(d)}
      }

    });
    neighbors.forEach(row=>row.sort((a,b)=>a-b));
    function render() {
      let count=0;
      const a=angle.value*Math.PI/180;
      const dots=points.map(([x,y,z],i)=>{
        const keep=neighbors[i][threshold.value-1]<=radius.value**2;
        if(keep) count++;
        return `<circle cx="${240+x*1.23}" cy="${165+(y*Math.cos(a)-z*Math.sin(a))*1.23}" r="${keep?2.5:1.9}" fill="${keep?teal:orange}" opacity=".82"/>`;
      });
      $('.plot').innerHTML=svg(dots.join(''));
      $('output').textContent=tr('保留 ','Kept ','保持 ')+count+' / 1120 · '+tr('剔除 ','Removed ','除外 ')+(1120-count);
    }
    radius.oninput=threshold.oninput=angle.oninput=render;
    render();
  }

  function cut() {
    const $=mount('cut',tr('步距如何影响残留？','How does stepover affect stock?','ピッチと削り残し'),
      tr('俯视示意，紫色为刀具扫过的区域。调整步距和刀径，观察相邻刀路间的残留。覆盖率按平面网格估算，不含切深与碰撞检查。','Purple shows the cutter sweep. Compare gaps between passes. Coverage is estimated on a 2D grid, without depth or collision checks.','紫は工具の通過範囲。平面格子による概算で、切削深さや干渉は扱いません。'));
    const diameter=slider($,tr('刀径','Diameter','工具径'),4,16,10);
    const pitch=slider($,tr('步距','Stepover','ピッチ'),3,18,12);
    const progress=slider($,tr('路径进度 (%)','Travel (%)','進捗 (%)'),0,100,62);
    // First contact distance at each cell center, in model units.
    const W=100,H=60,scale=2;
    let path,length,arrival;
    function plan(){
      const r=diameter.value/2;
      path=[]; length=0;
      arrival=new Float32Array(W*H*scale*scale).fill(Infinity);
      let right=true;
      for(let y=r;;y=Math.min(H-r,y+Number(pitch.value))){
        path.push([right?r:W-r,y],[right?W-r:r,y]);
        if(y===H-r) break;
        right=!right;
      }
      for(let i=1;i<path.length;i++){
        const [x,y]=path[i-1], [u,v]=path[i], len=Math.hypot(u-x,v-y);
        const dx=(u-x)/len,dy=(v-y)/len;
        for(let j=0;j<arrival.length;j++){
          const a=(j%(W*scale)+.5)/scale-x,b=(Math.floor(j/(W*scale))+.5)/scale-y;
          const along=a*dx+b*dy, offset=a*dy-b*dx;
          if(Math.abs(offset)>r) continue;
          const half=Math.sqrt(r*r-offset*offset);
          if(along+half>=0 && along-half<=len)
            arrival[j]=Math.min(arrival[j],length+Math.max(0,along-half));
        }
        length+=len;
      }
      render(+progress.value);
    }
    function render(percent){
      const travel=length*percent/100;
      let left=travel,done=[path[0]],count=0;
      for(let i=1;i<path.length;i++){
        const [x,y]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-y);
        const t=Math.min(left/len,1);
        done.push([x+(u-x)*t,y+(v-y)*t]);
        left-=len;
        if(left<=0) break;
      }
      const [x,y]=done[done.length-1];
      if(percent) for(const d of arrival) if(d<=travel) count++;
      $('.plot').innerHTML=svg(`<g transform="translate(40 45) scale(4)">
        <rect width="100" height="60" fill="var(--rule)"/>
        <polyline points="${path.join(' ')}" fill="none" stroke="${muted}" stroke-dasharray="1 1" stroke-width=".45"/>
        <polyline points="${done.join(' ')}" fill="none" stroke="${accent}" stroke-opacity="${percent ? .42 : 0}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${diameter.value}"/>
        <polyline points="${done.join(' ')}" fill="none" stroke="${accent}" stroke-width=".6"/>
        <circle cx="${x}" cy="${y}" r="${diameter.value/2}" fill="${orange}" fill-opacity=".7" stroke="${ink}" stroke-width=".5"/>
        <circle cx="${x}" cy="${y}" r=".85" fill="${ink}"/></g>`);
      $('output').textContent=tr('覆盖 ','Coverage ','被覆率 ')+(count*100/arrival.length).toFixed(1)+'% · '+path.length/2+tr(' 道',' passes',' 経路');
    }
    diameter.oninput=pitch.oninput=plan;
    plan();
    transport($,'cut',progress,85,render);
  }
  const factories={match,cloud,cut};
  function activate() {
    stop();
    for(const [key,create] of Object.entries(factories)){
      const root=pane(key);
      if(root.hidden) continue;
      const lang=document.documentElement.dataset.lang || 'zh';
      if(root.dataset.locale===lang) continue;
      const values=Array.from(root.querySelectorAll('input'),input=>input.value);
      create();
      root.dataset.locale=lang;
      root.querySelectorAll('input').forEach((input,i)=>{
        if(values[i]!==undefined){input.value=values[i];input.dispatchEvent(new Event('input'))}
      });
    }
  }
  document.querySelectorAll('[data-lab-tool]').forEach(b=>b.addEventListener('click',activate));
  window.addEventListener('lv-lang-change',activate);
  activate();
})();
