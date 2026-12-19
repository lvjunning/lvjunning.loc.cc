(() => {
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const theme = $('.theme');
  function applyTheme() {
    const dark = root.dataset.theme === 'dark';
    theme.setAttribute('aria-pressed',String(dark));
    theme.title=dark?'切换浅色模式':'切换深色模式';
    $('meta[name="theme-color"]').content=dark?'#11121c':'#ffffff';
  }
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme==='dark'?'light':'dark';
    try { localStorage.setItem('lv-theme',root.dataset.theme) } catch {}
    applyTheme();
  };
  applyTheme();
  const menu = $('.nav-toggle');
  const showMenu = open => {
    menu.setAttribute('aria-expanded',String(open));
    $('#navigation').classList.toggle('open',open);
  };
  menu.onclick = () => showMenu(menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',ev=>{
    if(!menu.contains(ev.target))showMenu(false);
  });
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
      showMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin',ev=>{
    if(!ev.target.closest('.site-header'))showMenu(false);
  });
  if (typeof HTMLDialogElement!=='undefined') {
    $('[data-contact]').onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();
      $('.contact-modal').showModal();
    };
    if($('.diagram'))$('.diagram').onclick=()=>$('.lightbox').showModal();
    $$('dialog:not(#infoBox)').forEach(d=>{
      d.querySelector('.dismiss').onclick=()=>d.close();
      d.addEventListener('click',e=>{
        if(e.target===d && !d.matches(':hover'))d.close();
        else if(e.target===d){
          const box=d.getBoundingClientRect();
          if(e.clientX<box.left || e.clientY<box.top || e.clientX>box.right || e.clientY>box.bottom)d.close();
        }
      });
    });
  }
  $$('button.copy').forEach(b=>{
    const block=b.closest('.contact-details');
    const link=block.querySelector('.address a');
    const status=block.querySelector('.copy-status');
    let timer;
    b.onclick=async()=>{
      try {
        await navigator.clipboard.writeText(link.textContent);
        status.textContent='邮箱地址已复制';
        block.classList.add('copied');
      } catch {
        const range=document.createRange();
        range.selectNodeContents(link);
        const selection=getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent='已选中邮箱，请手动复制';
      }
      clearTimeout(timer);
      timer=setTimeout(()=>{status.textContent='';block.classList.remove('copied')},2600);
    };
  });
  function selectButton(button){
    button.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
  }
  $$('[data-filter]').forEach(btn=>btn.onclick=()=>{
    selectButton(btn);
    $$('[data-group]').forEach(card=>{
      card.hidden=btn.dataset.filter!=='all' && card.dataset.group!==btn.dataset.filter;
    });
    const feature=$('.campus-feature');
    if(feature)feature.hidden=btn.dataset.filter==='nx';
  });
  const detail={
    slot:'外轮廓先向轴线凹入，再回到原来的半径。中间的槽底与两侧槽壁绕轴旋转，就形成了环槽。',
    step:'沿轴线从左向右，两段外圆的半径发生变化。中间连接它们的过渡端面与相邻外圆一起形成台阶。',
    end:'左侧竖直轮廓垂直于旋转轴线。它绕轴旋转后，形成了零件最左侧的环形端面。',
    inner:'这两段轮廓平行于中心线，材料位于远离轴线的一侧。这里对应的是贯穿零件的圆柱内壁。'
  };
  $$('[data-feature]').forEach(b=>b.onclick=()=>{
    selectButton(b);
    const key=b.dataset.feature;
    $('#interpret').textContent=detail[key];
    $$('[data-line]').forEach(line=>line.classList.toggle('active',line.dataset.line===key));
  });
  $('[data-feature="slot"]')?.click();
})();
