(() => {
  const MAIN_TXT = "牛郎织女";
  const SUB_TXT = "鹊桥、星河、喜鹊";
  const stage = document.getElementById("stage");
  if (!stage) return;
  const phaseLabel = document.getElementById("phaseLabel");
  const tierL3 = document.getElementById("tierL3");
  const boxMain = document.getElementById("boxMain");
  const boxSub = document.getElementById("boxSub");
  const txtMain = document.getElementById("txtMain");
  const txtSub = document.getElementById("txtSub");
  const curMain = document.getElementById("curMain");
  const curSub = document.getElementById("curSub");
  const styleGold = document.getElementById("styleGold");
  const genBtn = document.getElementById("genBtn");
  const trackFill = document.getElementById("trackFill");
  const progressBar = document.getElementById("progressBar");
  const approveDock = document.getElementById("approveDock");
  const nodes = [0,1,2].map(i => document.getElementById("node" + i));
  const aps = [1,2].map(i => document.getElementById("ap" + i));
  const jumpBtns = stage.closest(".aigc-stage").querySelectorAll(".step-jump");

  let timers = [];
  let rafId = null;

  function clearAll() {
    timers.forEach(clearTimeout);
    timers = [];
    if (rafId) cancelAnimationFrame(rafId);
  }
  function schedule(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function setAct(n, label) {
    const caption=document.querySelector('#demoCaption');
    if(caption) caption.textContent=['运营选定价格、主角和场景','平台拼装提示词并选择生成流程','确认关键帧，生成并审核不同规格','礼物入库，按标签查找'][n-1];
    stage.setAttribute("data-act", String(n));
    phaseLabel.textContent = label;
    jumpBtns.forEach(b => b.classList.toggle("active", b.dataset.jump === String(n)));
  }
  function setNode(idx, st) {
    nodes[idx].classList.remove("active", "done");
    if (st) nodes[idx].classList.add(st);
  }

  function startSequence() {
    clearAll();
    setAct(1, "1/4 · 运营结构化提需表单");
    tierL3.classList.remove("selected");
    styleGold.classList.remove("selected");
    genBtn.classList.remove("lit");
    boxMain.classList.remove("typing");
    boxSub.classList.remove("typing");
    txtMain.textContent = "";
    txtSub.textContent = "";
    curMain.classList.add("hidden");
    curSub.classList.add("hidden");
    trackFill.style.width = "0%";
    nodes.forEach((_, i) => setNode(i, ""));
    approveDock.classList.remove("show");
    aps.forEach(a => a.classList.remove("ok"));

    const TOTAL = 15200;
    const t0 = performance.now();
    function tick(now) {
      const pct = Math.min(100, ((now - t0) / TOTAL) * 100);
      progressBar.style.width = pct + "%";
      if (pct < 100) rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    // Act 1: Structured form filling (0 - 3000ms)
    schedule(() => { tierL3.classList.add("selected"); }, 320);

    schedule(() => {
      boxMain.classList.add("typing");
      curMain.classList.remove("hidden");
    }, 650);
    for (let i = 1; i <= MAIN_TXT.length; i++) {
      schedule(() => { txtMain.textContent = MAIN_TXT.slice(0, i); }, 680 + i * 110);
    }

    schedule(() => {
      boxMain.classList.remove("typing");
      curMain.classList.add("hidden");
      boxSub.classList.add("typing");
      curSub.classList.remove("hidden");
    }, 1220);
    for (let i = 1; i <= SUB_TXT.length; i++) {
      schedule(() => { txtSub.textContent = SUB_TXT.slice(0, i); }, 1260 + i * 95);
    }

    schedule(() => {
      boxSub.classList.remove("typing");
      curSub.classList.add("hidden");
      styleGold.classList.add("selected");
    }, 2200);

    schedule(() => { genBtn.classList.add("lit"); }, 2650);

    // Act 2: Auto-assembled Prompt + 3-step V2 pipeline (3100 - 6300ms)
    schedule(() => {
      setAct(2, "2/4 · 自动拼装 Prompt · 路由 V2 管线编排");
      setNode(0, "active");
      trackFill.style.width = "16%";
    }, 3150);

    schedule(() => {
      setNode(0, "done"); setNode(1, "active");
      trackFill.style.width = "55%";
    }, 4150);

    schedule(() => {
      setNode(1, "done"); setNode(2, "active");
      trackFill.style.width = "100%";
    }, 5150);

    // Act 3: Qixi Finale + PRD Approval Order (6200 - 9800ms)
    schedule(() => {
      setNode(2, "done");
      setAct(3, "3/4 · 成片生成 · 派生全规格并审核入库");
    }, 6200);

    schedule(() => { approveDock.classList.add("show"); aps[0].classList.add("ok"); }, 7450);
    schedule(() => { aps[1].classList.add("ok"); }, 8450);

    // Act 4: Live Gift Library landing (9800 - 15200ms)
    schedule(() => {
      setAct(4, "4/4 · 已自动落位直播间礼物库（按创建时间倒序）");
    }, 9800);

    schedule(startSequence, TOTAL);
  }

  jumpBtns.forEach(btn => {
    btn.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation();
      clearAll();
      const j = Number(btn.dataset.jump);
      if (j === 1) {
        tierL3.classList.add("selected");
        txtMain.textContent = MAIN_TXT;
        txtSub.textContent = SUB_TXT;
        curMain.classList.add("hidden");
        curSub.classList.add("hidden");
        styleGold.classList.add("selected");
        genBtn.classList.add("lit");
        setAct(1, "1/4 · 运营结构化提需表单");
        progressBar.style.width = "20%";
      } else if (j === 2) {
        trackFill.style.width = "100%";
        setNode(0, "done"); setNode(1, "done"); setNode(2, "active");
        setAct(2, "2/4 · 自动拼装 Prompt · 路由 V2 管线编排");
        progressBar.style.width = "42%";
      } else if (j === 3) {
        setAct(3, "3/4 · 成片生成 · 派生全规格并审核入库");
        approveDock.classList.add("show");
        aps.forEach(a => a.classList.add("ok"));
        progressBar.style.width = "65%";
      } else if (j === 4) {
        setAct(4, "4/4 · 已自动落位直播间礼物库（按创建时间倒序）");
        progressBar.style.width = "100%";
      }
    });
  });

  // Stardust Canvas for Act 3
  const canvas = document.getElementById("qixiCanvas");
  const ctx = canvas.getContext("2d");
  let pts = [];
  function resize() {
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width * devicePixelRatio;
    canvas.height = r.height * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    pts = Array.from({ length: 55 }, () => ({
      x: Math.random() * r.width, y: Math.random() * r.height,
      rad: Math.random() * 1.9 + 0.5,
      vx: (Math.random() - 0.5) * 0.22, vy: -Math.random() * 0.35 - 0.08,
      a: Math.random() * 0.7 + 0.25
    }));
  }
  resize();
  window.addEventListener("resize", resize);
  function loop() {
    if(stage.classList.contains("demo-paused"))return requestAnimationFrame(loop);
    const r = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.y < -8) { p.y = r.height + 8; p.x = Math.random() * r.width; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.rad, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245, 208, 138, ${p.a})`;
      ctx.fill();
    }
    requestAnimationFrame(loop);
  }
  const play=document.querySelector('#demoToggle');
  if(!play){loop();startSequence();return}
  let paused=false;
  function stop(){
    paused=true;
    play.textContent='重新播放';
    stage.classList.add('demo-paused');
  }
  jumpBtns.forEach(b=>b.addEventListener('click',stop));
  play.onclick=()=>{
    if(!paused){clearAll();stop();return}
    paused=false;stage.classList.remove('demo-paused');play.textContent='暂停演示';startSequence();
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)jumpBtns[0].click();
  else {loop();startSequence()}
})();
