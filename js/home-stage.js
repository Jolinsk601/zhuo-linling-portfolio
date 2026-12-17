(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const world = document.getElementById("toolboxWorld");
  const reset = document.querySelector(".toolbox-reset");
  if (world && reset) {
    const chips = [...world.querySelectorAll(".tool-chip")];
    if (reduceMotion) {
      world.classList.add("is-live");
    } else {
      const bodies = chips.map((el) => ({
        el,
        w: 80,
        h: 36,
        x: 0,
        y: -120,
        vx: 0,
        vy: 0,
        a: 0,
        va: 0,
        mass: 1,
        released: false,
        grabbed: false
      }));
      let drag = null;
      let startedAt = 0;
      let running = false;
      let dropOffset = 0;
      let awakeUntil = 0;
      let last = 0;

      function measure(b) {
        b.w = b.el.offsetWidth || b.w;
        b.h = b.el.offsetHeight || b.h;
        b.mass = Math.max(1, b.w * b.h);
      }

      function park(b, i) {
        measure(b);
        b.released = false;
        b.grabbed = false;
        b.vx = 0;
        b.vy = 0;
        b.va = 0;
        b.a = 0;
        b.x = b.w / 2 + 16;
        b.y = -70 - i * (b.h + 16);
        b.el.classList.remove("is-grabbed");
      }

      function dropOne(b, i) {
        const width = world.clientWidth || 320;
        measure(b);
        b.released = true;
        // Spread successive drops across the tray, with a fresh origin on reset.
        const fraction = (dropOffset + i * 0.618034 + Math.random() * 0.045) % 1;
        b.x = b.w / 2 + 8 + fraction * (width - b.w - 16);
        b.y = -b.h * 0.35;
        b.vx = (Math.random() - 0.5) * 110;
        b.vy = 60 + Math.random() * 140;
        b.a = (Math.random() - 0.5) * 0.55;
        b.va = (Math.random() - 0.5) * 1.4;
      }

      function paint(b) {
        b.el.style.transform = `translate3d(${b.x - b.w / 2}px, ${b.y - b.h / 2}px, 0) rotate(${b.a}rad)`;
        b.el.style.zIndex = b.grabbed ? "2000" : String(100 + Math.round(b.y));
      }

      function project(b, ax, ay) {
        const c = Math.cos(b.a);
        const s = Math.sin(b.a);
        const ext = Math.abs(c * ax + s * ay) * (b.w / 2) + Math.abs(-s * ax + c * ay) * (b.h / 2);
        const mid = b.x * ax + b.y * ay;
        return [mid - ext, mid + ext];
      }

      function solvePair(a, b) {
        if (!a.released || !b.released) return;
        if (Math.abs(a.x-b.x) > (a.w+b.w+a.h+b.h)/2 ||
            Math.abs(a.y-b.y) > (a.h+b.h+0.34*(a.w+b.w))/2) return;
        const dirs = [
          [Math.cos(a.a), Math.sin(a.a)],
          [-Math.sin(a.a), Math.cos(a.a)],
          [Math.cos(b.a), Math.sin(b.a)],
          [-Math.sin(b.a), Math.cos(b.a)]
        ];
        let overlap = Infinity;
        let nx = 0;
        let ny = 0;
        for (const [ax, ay] of dirs) {
          const pa = project(a, ax, ay);
          const pb = project(b, ax, ay);
          const hit = Math.min(pa[1], pb[1]) - Math.max(pa[0], pb[0]);
          if (hit <= 0) return;
          if (hit < overlap) {
            overlap = hit;
            nx = ax;
            ny = ay;
          }
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx * nx + dy * ny < 0) {
          nx = -nx;
          ny = -ny;
        }
        const invA = a.grabbed ? 0 : 1 / a.mass;
        const invB = b.grabbed ? 0 : 1 / b.mass;
        const inv = invA + invB;
        if (!inv) return;
        const relN = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        const bounce = relN < 0 ? -(1.08) * relN / inv : 0;
        const tx = -ny;
        const ty = nx;
        const relT = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
        const friction = Math.max(-bounce * 0.35, Math.min(bounce * 0.35, -relT / inv));
        const corr = Math.max(overlap - 0.4, 0) / inv;
        if (!a.grabbed) {
          a.x -= nx * corr * invA;
          a.y -= ny * corr * invA;
          a.vx -= (bounce * nx + friction * tx) * invA;
          a.vy -= (bounce * ny + friction * ty) * invA;
          a.va += (friction * invA) * 0.012;
        }
        if (!b.grabbed) {
          b.x += nx * corr * invB;
          b.y += ny * corr * invB;
          b.vx += (bounce * nx + friction * tx) * invB;
          b.vy += (bounce * ny + friction * ty) * invB;
          b.va -= (friction * invB) * 0.012;
        }
      }

      function solveWalls(b) {
        if (!b.released || b.grabbed) return;
        const width = world.clientWidth;
        const height = world.clientHeight;
        const c = Math.cos(b.a);
        const s = Math.sin(b.a);
        const extX = Math.abs(c) * b.w / 2 + Math.abs(s) * b.h / 2;
        const extY = Math.abs(s) * b.w / 2 + Math.abs(c) * b.h / 2;
        if (b.x - extX < 0) {
          b.x = extX;
          if (b.vx < 0) b.vx *= -0.38;
          b.va += 0.4;
        } else if (b.x + extX > width) {
          b.x = width - extX;
          if (b.vx > 0) b.vx *= -0.38;
          b.va -= 0.4;
        }
        if (b.y - extY < 0 && b.vy < 0) {
          b.y = extY;
          b.vy *= -0.16;
        }
        if (b.y + extY > height) {
          b.y = height - extY;
          if (b.vy > 0) b.vy *= -0.2;
          b.vx *= 0.82;
          b.va *= 0.86;
          if (Math.abs(b.vy) < 28) b.vy = 0;
        }
      }

      function step(dt) {
        const slices = 4;
        const h = dt / slices;
        for (let s = 0; s < slices; s += 1) {
          const now = performance.now();
          bodies.forEach((b, i) => {
            if (!b.released && startedAt && now - startedAt > i * 95) dropOne(b, i);
            if (!b.released || b.grabbed) return;
            b.vy += 2600 * h;
            b.vx *= 1 - Math.min(0.4, 0.55 * h);
            b.va *= 1 - Math.min(0.5, 1.4 * h);
            b.x += b.vx * h;
            b.y += b.vy * h;
            // Keep the labels readable, including after a fast throw.
            b.a = Math.max(-0.34, Math.min(0.34, b.a + b.va * h));
            if (Math.abs(b.a) >= 0.34) b.va *= -0.15;
            const speed = Math.hypot(b.vx, b.vy);
            if (speed > 1600) {
              b.vx = b.vx / speed * 1600;
              b.vy = b.vy / speed * 1600;
            }
          });
          for (let n = 0; n < 3; n += 1) {
            for (let i = 0; i < bodies.length; i += 1) {
              for (let j = i + 1; j < bodies.length; j += 1) solvePair(bodies[i], bodies[j]);
            }
            bodies.forEach(solveWalls);
          }
        }
        bodies.forEach(paint);
      }

      function frame(now) {
        if (!drag && now > awakeUntil) {
          running = false;
          return;
        }
        requestAnimationFrame(frame);
        const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
        last = now;
        step(dt);
      }

      function wake() {
        awakeUntil = performance.now() + 5000;
        if (!running) {
          running = true;
          last = performance.now();
          requestAnimationFrame(frame);
        }
      }

      function beginDrop() {
        dropOffset = Math.random();
        bodies.forEach(park);
        bodies.forEach(paint);
        world.classList.add("is-live");
        startedAt = performance.now();
        wake();
      }

      function point(event) {
        const rect = world.getBoundingClientRect();
        return { x: event.clientX - rect.left, y: event.clientY - rect.top };
      }

      world.addEventListener("pointerdown", (event) => {
        const chip = event.target.closest(".tool-chip");
        if (!chip || drag || event.button !== 0) return;
        const body = bodies.find((item) => item.el === chip);
        if (!body || !body.released) return;
        const p = point(event);
        drag = { body, id: event.pointerId, ox: p.x - body.x, oy: p.y - body.y, t: performance.now() };
        wake();
        body.grabbed = true;
        body.vx = 0;
        body.vy = 0;
        body.va = 0;
        chip.classList.add("is-grabbed");
        chip.setPointerCapture(event.pointerId);
      });

      world.addEventListener("pointermove", (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        const p = point(event);
        const now = performance.now();
        const dt = Math.max(0.016, (now - drag.t) / 1000);
        const x = Math.max(drag.body.w/2, Math.min(world.clientWidth-drag.body.w/2, p.x-drag.ox));
        const y = Math.max(drag.body.h/2, Math.min(world.clientHeight-drag.body.h/2, p.y-drag.oy));
        drag.body.vx = Math.max(-1600, Math.min(1600, (x - drag.body.x) / dt));
        drag.body.vy = Math.max(-1600, Math.min(1600, (y - drag.body.y) / dt));
        drag.body.va = drag.body.vx * 0.003;
        drag.body.x = x;
        drag.body.y = y;
        drag.t = now;
        paint(drag.body);
      });

      function release(event) {
        if (!drag || event.pointerId !== drag.id) return;
        if (performance.now() - drag.t > 90 || event.type === "pointercancel") {
          drag.body.vx = drag.body.vy = drag.body.va = 0;
        }
        wake();
        drag.body.grabbed = false;
        drag.body.el.classList.remove("is-grabbed");
        drag = null;
      }

      world.addEventListener("pointerup", release);
      world.addEventListener("pointercancel", release);
      world.addEventListener("lostpointercapture", release);
      reset.addEventListener("click", () => {
        drag = null;
        beginDrop();
      });

      bodies.forEach(park);
      bodies.forEach(paint);
      world.classList.add("is-live");

      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          beginDrop();
          observer.disconnect();
        }, { threshold: 0.28 });
        observer.observe(world);
      } else {
        beginDrop();
      }

      window.addEventListener("resize", () => {
        if (startedAt) wake();
        bodies.forEach((b) => {
          measure(b);
          solveWalls(b);
          paint(b);
        });
      }, { passive: true });
    }
  }

})();

(() => {
  const links = [...document.querySelectorAll(".project-index nav a")];
  const targets = links.map(link => document.querySelector(link.hash));
  function highlight() {
    let current = 0;
    targets.forEach((target, i) => {
      if (target.getBoundingClientRect().top <= innerHeight * 0.42) current = i;
    });
    links.forEach((link,i) => {
      if (current === i) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", highlight, {passive:true});
  window.addEventListener("resize", highlight);
  highlight();
})();
