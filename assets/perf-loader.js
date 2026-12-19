/* Non-blocking 3D viewport loading progress indicator for heavy WebGL scenes */
(() => {
  const host = document.querySelector('#viewbox') || document.querySelector('.model-space') || document.querySelector('body[data-light] main');
  const canvas = document.querySelector('#machine, #viewer, #world');
  if (!host || !canvas) return;

  const TEXT = {
    zh: '正在载入三维网格…',
    en: 'Loading 3D Mesh…',
    ja: '3Dメッシュを読込中…'
  };

  const style = document.createElement('style');
  style.textContent = `
    .webgl-loader{position:absolute;left:50%;top:16px;transform:translateX(-50%);z-index:25;display:inline-flex;align-items:center;gap:9px;padding:6px 14px;border-radius:999px;background:rgba(12,19,35,.82);border:1px solid rgba(155,178,228,.3);color:#e3ecff;font:600 12px/1.3 system-ui,-apple-system,sans-serif;backdrop-filter:blur(8px);pointer-events:none;transition:opacity .32s ease,transform .32s ease}
    .webgl-loader.done{opacity:0;transform:translate(-50%,-6px)}
    .webgl-spinner{width:13px;height:13px;border-radius:50%;border:2px solid rgba(255,193,126,.28);border-top-color:#ffc17e;animation:lvspin .75s linear infinite}
    @keyframes lvspin{to{transform:rotate(360deg)}}
  `;
  document.head.appendChild(style);

  const computedPos = getComputedStyle(host).position;
  if (computedPos === 'static') host.style.position = 'relative';

  const pill = document.createElement('div');
  pill.className = 'webgl-loader';
  pill.setAttribute('role', 'status');
  const lang = document.documentElement.dataset.lang || 'zh';
  pill.innerHTML = `<i class="webgl-spinner" aria-hidden="true"></i><span>${TEXT[lang] || TEXT.zh}</span>`;
  host.appendChild(pill);

  let dismissed = false;
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    pill.classList.add('done');
    setTimeout(() => pill.remove(), 380);
  }

  function checkReady() {
    const noGpu = document.querySelector('#noGPU:not([hidden])');
    const fallback = document.querySelector('.fallback');
    const fallbackVisible = fallback && getComputedStyle(fallback).display !== 'none' && getComputedStyle(fallback).opacity !== '0';
    if (noGpu || fallbackVisible || (canvas.width > 2 && canvas.height > 2)) {
      requestAnimationFrame(() => setTimeout(dismiss, 140));
      return true;
    }
    return false;
  }

  if (!checkReady()) {
    const timer = setInterval(() => {
      if (checkReady()) clearInterval(timer);
    }, 120);
    window.addEventListener('load', () => setTimeout(() => { clearInterval(timer); dismiss(); }, 600), { once: true });
    setTimeout(() => { clearInterval(timer); dismiss(); }, 4500);
  }
})();
