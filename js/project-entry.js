(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  const key = 'portfolio:project-entry';
  const titles = {
    'aigc-platform': 'AIGC 虚拟内容生产平台',
    'career-os': '职引 Career OS',
    'friend-manual': '朋友说明书',
    xinjian: '心笺',
    quicklyseek: 'QuicklySeek'
  };
  const project = path => titles[path.match(/\/projects\/([\w-]+)\/$/)?.[1]];
  function curtain(title, entering) {
    const panel = document.createElement('div');
    panel.className = 'project-curtain';
    panel.setAttribute('aria-hidden','true');
    panel.textContent = title;
    document.body.append(panel);
    const transform = entering ? ['translateY(0)','translateY(-101%)'] : ['translateY(101%)','translateY(0)'];
    panel.animate({transform}, {duration:300,delay:entering?100:0,easing:'cubic-bezier(.65,0,.25,1)',fill:'both'});
    return panel;
  }
  const title = project(location.pathname);
  if (title) {
    try {
      const entry = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (entry?.path !== location.pathname || Date.now()-entry.time > 5000 ||
          performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
      const panel = curtain(title,true);
      setTimeout(()=>panel.remove(),420);
    } catch { /* Storage disabled: keep native navigation. */ }
    return;
  }
  let pending;
  function clear() {
    clearTimeout(pending);
    pending = null;
    document.querySelector('.project-curtain')?.remove();
  }
  addEventListener('pageshow',clear);
  addEventListener('pagehide',clear);
  document.addEventListener('click',event=>{
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || link.target || link.hasAttribute('download') ||
        link.origin !== location.origin || !project(link.pathname) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try { sessionStorage.removeItem(key); } catch { return; }
    event.preventDefault();
    if (pending) return;
    curtain(project(link.pathname),false);
    pending = setTimeout(()=>{
      try {sessionStorage.setItem(key,JSON.stringify({path:link.pathname,time:Date.now()}))} catch {}
      location.assign(link.href);
      setTimeout(clear,1500);
    },300);
  });
})();
