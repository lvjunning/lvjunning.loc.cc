(() => {
 const cases=document.querySelectorAll('[data-case]'),links=document.querySelectorAll('.track a');
 for(const b of cases)b.onclick=()=>{
  for(const t of cases)t.setAttribute('aria-pressed',String(t===b));
  for(const panel of document.querySelectorAll('[data-brief]')) panel.hidden=panel.dataset.brief!==b.dataset.case;
  for(const a of links)a.href=siteDir('./projects/'+b.dataset.case+'/')+a.search+a.hash
 }
})();
