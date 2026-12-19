(()=>{
 const disk=location.protocol==='file:';
 if(!disk&&location.pathname.endsWith('/index.html')){
  history.replaceState(history.state,'',location.pathname.slice(0,-10)+location.search+location.hash)
 }
 if(disk)for(const a of document.querySelectorAll('a[href]')){
  const href=a.getAttribute('href');
  if(/^\.{1,2}\//.test(href)&&a.pathname.endsWith('/'))a.setAttribute('href',href.replace(/\/(?=[?#]|$)/,'/index.html'))
 }
 window.siteDir=path=>disk?path+'index.html':path;
})();