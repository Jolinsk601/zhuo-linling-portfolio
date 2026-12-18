const nav=document.querySelector('.site-nav');
function updateNav(){nav.classList.toggle('past',scrollY>32)}
window.addEventListener('scroll',updateNav,{passive:true});
updateNav();
const tip=document.createElement('div');
tip.className='tip';
tip.hidden=true;
document.body.append(tip);
let timer;
function hide(){clearTimeout(timer);tip.hidden=true}
function show(el){
  hide();
  timer=setTimeout(()=>{
    const rect=el.getBoundingClientRect();
    tip.textContent=el.dataset.tip;
    tip.hidden=false;
    tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,rect.left+rect.width/2-tip.offsetWidth/2))+'px';
    tip.style.top=(rect.top>tip.offsetHeight+16?rect.top-tip.offsetHeight-8:rect.bottom+8)+'px';
  },400);
}
document.querySelectorAll('[data-tip]').forEach(el=>{
  el.onpointerenter=e=>{if(e.pointerType==='mouse'&&!e.buttons)show(el)};
  el.addEventListener('pointerdown',e=>e.pointerType==='touch'?show(el):hide());
  el.onpointermove=e=>{if(e.buttons) hide()};
  el.onfocus=()=>{if(el.matches(':focus-visible'))show(el)};
  el.onblur=el.onpointerleave=el.onpointerup=el.onpointercancel=hide;
});
window.addEventListener('scroll',hide,{passive:true});
document.querySelectorAll('[data-copy]').forEach(button=>{
  button.onclick=async()=>{
    const value=button.previousElementSibling.textContent;
    try{await navigator.clipboard.writeText(value);button.textContent='已复制 ✓';setTimeout(()=>button.textContent='复制',2000)}
    catch{window.prompt('复制联系方式',value)}
  };
});
