(() => {
 const cases=document.querySelectorAll('[data-case]'),links=document.querySelectorAll('.track a');
 for(const b of cases)b.onclick=()=>{
  for(const t of cases)t.setAttribute('aria-pressed',String(t===b));
  for(const a of links)a.href='./'+b.dataset.case+'.html?stage='+a.dataset.step
 }
})();
