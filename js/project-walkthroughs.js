(()=>{
const career=document.querySelector('#careerWalkthrough'),check=document.querySelector('#researchCheck');
if(career){
 const steps=[['职业定位','目标岗位是 AI 产品经理。先选一个熟悉的场景，从做过的客服产品入手。'],['能力评估','已有用户调研和需求分析经验。简历中还找不到评估模型回答质量的例子。'],['成长路线','先收集客服问答样本，再定义错误类型，最后对比两个模型的回答。'],['今日行动','挑 5 条客服问答，逐条标出事实错误、遗漏条件或没有依据。把结果整理成一张评测表。']];
 career.innerHTML='<small>交互示例 · 两年传统产品经验</small><div>'+steps.map(([t])=>'<button>'+t+'</button>').join('')+'</div><p aria-live="polite"></p><button>下一步 →</button>';
 const buttons=career.querySelectorAll('button');
 function show(n){
   buttons.forEach((b,i)=>{if(i<4){b.setAttribute('aria-pressed',i===n);b.onclick=()=>show(i)}});
   career.querySelector('p').textContent=steps[n][1];
   buttons[4].textContent=n===3?'重新体验':'下一步 →';buttons[4].onclick=()=>show((n+1)%4);
 }
 show(0);
}
if(check){
 const samples=[['上市公司营收','全年营收','公司年报','同一财年','可引用年报原表','已核对'],['字节营收估算','集团收入估算','两家媒体给出不同估值','同一年度','仅注明估算区间，保留分歧','来源矛盾'],['行业渗透率','分母不明确','样例未提供原始出处','统计年份未知','删除该数字，列为待确认问题','未披露']];
 check.innerHTML='<small>基于项目样例的演示，非实时检索</small><div>'+samples.map(([t])=>'<button>'+t+'</button>').join('')+'</div><p aria-live="polite"></p><button>开始核查</button>';
 const buttons=check.querySelectorAll('button'),result=check.querySelector('p');
 let timer;
 function select(n){
  clearInterval(timer);result.textContent='未核对';result.style.color='inherit';
  buttons.forEach((b,i)=>{if(i<3){b.setAttribute('aria-pressed',i===n);b.onclick=()=>select(i)}});
  buttons[3].disabled=false;
  buttons[3].onclick=()=>{
   buttons[3].disabled=true;result.textContent='';let i=0;
   timer=setInterval(()=>{
    result.append(['口径 · ','原始来源 · ','时间 · ','引用建议 · ','结论 · '][i]+samples[n][++i],document.createElement('br'));
    if(i===5){clearInterval(timer);buttons[3].disabled=false;result.style.color=['#096549','#953628','#805411'][n]}
   },350);
  };
 }
 select(0);
}
const dialog=document.querySelector('dialog');
if(!dialog)return;
const shots=[...document.querySelectorAll('.steps [data-shot]')];
const items=shots.length?shots:[...document.querySelectorAll('main button img')];
const img=dialog.querySelector('img');
function move(d){
 const index=items.findIndex(x=>shots.length?x.getAttribute('aria-pressed')==='true':x.src===img.src);
 const item=items[(index+d+items.length)%items.length];
 if(shots.length)item.click();
 const source=shots.length?document.querySelector('#screen'):item;
 img.src=source.src;img.alt=source.alt;
}
for(const d of [-1,1]){
 const btn=document.createElement('button');btn.className='gallery-arrow';btn.textContent=d<0?'←':'→';btn.ariaLabel=d<0?'上一张':'下一张';
 btn.onclick=e=>{e.stopPropagation();move(d)};dialog.append(btn);
}
dialog.onkeydown=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)};
let start;
img.ontouchstart=e=>start=e.touches[0].clientX;
img.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>45){if(e.cancelable)e.preventDefault();move(dx>0?-1:1)}};
})();
