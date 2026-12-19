/* Festive Season - main.js (requires GSAP loaded before this module) */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const hasGsap = typeof gsap !== "undefined";
// proof-of-visit events (shows in GoatCounter -> Events once YOURCODE is set)
const track = (path, title) => { try { window.goatcounter?.count?.({ path, title, event: true }); } catch (_) {} };

const splitChars = (el) => {
  const text = el.textContent.trim();
  el.textContent = "";
  return [...text].map((c) => {
    const s = document.createElement("span");
    s.className = "char";
    s.textContent = c;
    s.setAttribute("aria-hidden", "true");
    s.style.whiteSpace = "pre";
    el.appendChild(s);
    return s;
  });
};

/* ---------- Preloader + hero intro ---------- */
function intro() {
  const preloader = $(".preloader");
  const finish = () => {
    preloader?.remove();
    document.body.classList.add("loaded");
  };
  if (!hasGsap || reduce) return finish();

  const h1Chars = splitChars($(".header h1"));
  const titleChars = splitChars($(".preloader-title")).map((c) => {
    c.className = "";
    c.style.display = "inline-block";
    return c;
  });
  const imgs = $$(".preloader-img");
  const counter = $(".preloader-counter p");
  const count = { v: 0 };

  // scatter spots (vw / vh offsets from centre)
  const spots = [[-34,-26],[30,-30],[-24,28],[34,24],[-8,-34],[12,34],[-40,2],[40,-2],[-16,-10],[18,8]];
  gsap.set(imgs, { xPercent: -50, yPercent: -50, scale: 0 });
  gsap.set(titleChars, { yPercent: 115 });
  gsap.set(".preloader-label, .preloader-footer, .preloader-counter", { opacity: 0 });
  gsap.set(h1Chars, { yPercent: 115 });
  gsap.set([".hero-eyebrow", ".hero-subtitle p", ".hero-description", ".hero-footer > *", ".nav-logo, .nav-season"], { opacity: 0 });
  gsap.set(".hero-subtitle p", { yPercent: 100 });
  gsap.set(".winter-star", { opacity: 0, scale: 0.3 });
  gsap.set(".hero-background-image", { scale: 1.3 });

  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

  tl.to(".preloader-label, .preloader-footer, .preloader-counter", { opacity: 1, duration: 0.6, stagger: 0.1 })
    .to(titleChars, { yPercent: 0, duration: 0.9, stagger: 0.04, ease: "power4.out" }, "<")
    .to(count, {
      v: 100, duration: 2.4, ease: "power2.inOut",
      onUpdate: () => (counter.textContent = String(Math.round(count.v)).padStart(3, "0")),
    }, 0.2)
    .to(imgs, {
      scale: 1, duration: 0.9, stagger: 0.17, ease: "back.out(1.4)",
      x: (i) => (spots[i][0] * innerWidth) / 100,
      y: (i) => (spots[i][1] * innerHeight) / 100,
      rotation: (i) => (i % 2 ? 4 : -4),
    }, 0.4)
    // exit
    .to(imgs, { scale: 0, duration: 0.6, stagger: { each: 0.05, from: "random" }, ease: "power3.in" }, "+=0.1")
    .to(titleChars, { yPercent: -115, duration: 0.6, stagger: 0.03, ease: "power3.in" }, "<0.2")
    .to(".preloader-label, .preloader-footer, .preloader-counter", { opacity: 0, duration: 0.4 }, "<")
    .to(preloader, { clipPath: "polygon(0 0,100% 0,100% 0,0 0)", duration: 1.1, ease: "power4.inOut" }, "-=0.1")
    .to(".hero-background-image", { scale: 1.05, duration: 2, ease: "power2.out" }, "<")
    .add(() => { preloader.remove(); document.body.classList.add("loaded"); })
    // hero reveal
    .to(".nav-logo, .nav-season", { opacity: 1, duration: 0.8, stagger: 0.06 }, "-=0.9")
    .to(".hero-eyebrow", { opacity: 1, duration: 0.8 }, "-=0.7")
    .to(h1Chars, { yPercent: 0, duration: 1.1, stagger: 0.05, ease: "power4.out" }, "-=0.7")
    .to(".hero-subtitle p", { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.12 }, "-=0.6")
    .to(".hero-description", { opacity: 1, duration: 0.8 }, "-=0.4")
    .to(".hero-footer > *", { opacity: 1, duration: 0.8, stagger: 0.1 }, "-=0.6")
    .to(".winter-star", { opacity: 1, scale: 0.5, duration: 1.4, ease: "elastic.out(1,.6)" }, "-=0.8")
    .add(() => {
      // gentle forever-twinkle on the star
      gsap.to(".winter-star-core", { scale: 1.5, opacity: 0.75, duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(".winter-star-rays", { scale: 1.1, opacity: 0.3, duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
    });

  // safety net so a broken image never traps the page
  setTimeout(() => { if (!document.body.classList.contains("loaded")) tl.progress(1); }, 14000);
}

/* ---------- Snow canvas (light: 3 batched draw calls) ---------- */
function snow() {
  const host = $(".snow-container");
  if (!host || reduce) return;
  const canvas = document.createElement("canvas");
  canvas.className = "snow-canvas";
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d", { alpha: true });
  let w, h, flakes = [], mx = 0.5, running = true;
  const layers = [{ a: 0.3, r: 1 }, { a: 0.55, r: 1.8 }, { a: 0.85, r: 2.8 }];

  const make = (layer, initial) => ({
    x: Math.random() * w, y: initial ? Math.random() * h : -10, layer,
    vy: 0.3 + layer * 0.55 + Math.random() * 0.3, p: Math.random() * 6.28,
  });
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(110, (w * h) / 16000));
    flakes = Array.from({ length: n }, (_, i) => make(i % 3, true));
  };
  resize();
  addEventListener("resize", resize);
  addEventListener("pointermove", (e) => (mx = e.clientX / w), { passive: true });
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(tick);
  });

  function tick() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    const wind = (mx - 0.5) * 1.2;
    for (let L = 0; L < 3; L++) {
      ctx.fillStyle = `rgba(235,242,255,${layers[L].a})`;
      const r = layers[L].r;
      ctx.beginPath();
      for (const f of flakes) {
        if (f.layer !== L) continue;
        f.p += 0.015;
        f.x += Math.sin(f.p) * 0.3 * (L + 1) * 0.5 + wind * (L + 1) * 0.5;
        f.y += f.vy;
        if (f.y > h + 10) { f.y = -10; f.x = Math.random() * w; }
        if (f.x < -10) f.x = w + 10; else if (f.x > w + 10) f.x = -10;
        ctx.moveTo(f.x + r, f.y);
        ctx.arc(f.x, f.y, r, 0, 6.283);
      }
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ---------- Cursor lights + parallax ---------- */
function pointerEffects() {
  if (!hasGsap || reduce || !fine) return;
  const glow = $(".snow-cursor-glow"), gold = $(".winter-golden-light");
  gsap.set([glow, gold], { x: innerWidth / 2, y: innerHeight / 2 });
  const gx = gsap.quickTo(glow, "x", { duration: 0.25, ease: "power3" });
  const gy = gsap.quickTo(glow, "y", { duration: 0.25, ease: "power3" });
  const lx = gsap.quickTo(gold, "x", { duration: 1.2, ease: "power3" });
  const ly = gsap.quickTo(gold, "y", { duration: 1.2, ease: "power3" });
  const bx = gsap.quickTo(".hero-background-image", "x", { duration: 1.4, ease: "power3" });
  const by = gsap.quickTo(".hero-background-image", "y", { duration: 1.4, ease: "power3" });
  const sx = gsap.quickTo(".winter-star", "x", { duration: 1.6, ease: "power3" });
  const sy = gsap.quickTo(".winter-star", "y", { duration: 1.6, ease: "power3" });
  const hx = gsap.quickTo(".hero-content", "x", { duration: 1.2, ease: "power3" });

  addEventListener("pointermove", (e) => {
    gsap.to([glow, gold], { opacity: 1, duration: 0.6, overwrite: "auto" });
    gx(e.clientX); gy(e.clientY); lx(e.clientX); ly(e.clientY);
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    bx(nx * -30); by(ny * -20); sx(nx * 40); sy(ny * 30); hx(nx * 10);
  }, { passive: true });
  document.addEventListener("pointerleave", () => gsap.to([glow, gold], { opacity: 0, duration: 0.6 }));
}

/* ---------- Floating golden orbs ---------- */
function orbs() {
  const box = $(".winter-atmosphere");
  if (!box || reduce) return;
  for (let i = 0; i < 10; i++) {
    const o = document.createElement("span");
    o.className = "winter-orb";
    o.style.cssText =
      `--orb-x:${Math.random() * 100}%;--orb-y:${30 + Math.random() * 65}%;` +
      `--orb-size:${2 + Math.random() * 4}px;--orb-duration:${6 + Math.random() * 8}s;` +
      `--orb-delay:${-Math.random() * 12}s;--orb-opacity:${0.25 + Math.random() * 0.5}`;
    box.appendChild(o);
  }
}

/* ---------- Wish widget ---------- */
function wishes() {
  const trigger = $(".wish-trigger"), modal = $(".wish-modal");
  const card = $(".wish-modal-card"), backdrop = $(".wish-modal-backdrop");
  const closeBtns = [$(".wish-close"), $(".wish-dismiss"), backdrop];
  const gen = $(".wish-generate"), text = $(".wish-result-text");
  const label = $(".wish-result-number"), count = $(".wish-attempts span");

  const pool = [
    "May your Christmas table be full and your home be loud with the people you love.",
    "May the new year bring you more calm mornings than rushed ones.",
    "Here's to good health for you and everyone under your roof in 2027.",
    "May you end this year at peace with what you did, and kind to yourself about what you didn't.",
    "May an old friend find their way back to you this year.",
    "Wishing you small joys every single day, and one big one when you least expect it.",
    "May the work you do in 2027 feel worth the effort, and the rest feel well earned.",
    "May you laugh until it hurts at least once a month.",
    "May you always have somewhere warm to come home to.",
    "Here's to starting again, however many times it takes. The new year is always willing.",
    "May your plans be kind to you, and when they aren't, may your people be.",
    "Wishing you a quiet moment this week to enjoy how far you've come.",
    "May this Christmas remind you that you are loved, and the new year give you time to believe it.",
    "May 2027 bring you a door that opens, a call that matters, and a day you won't forget.",
  ];
  const secret = "Seven wishes, and one for the road: whatever 2027 brings, you are not facing it alone. Merry Christmas and a happy new year.";
  let n = 0, last = -1, typing = null, opener = null;

  const type = (str) => {
    typing?.kill?.(); clearInterval(typing);
    if (!hasGsap || reduce) { text.textContent = str; return; }
    const o = { i: 0 };
    text.textContent = "";
    typing = gsap.to(o, {
      i: str.length, duration: Math.min(2.4, str.length * 0.035), ease: "none",
      onUpdate: () => (text.textContent = str.slice(0, Math.round(o.i))),
      onComplete: () => gen.classList.remove("is-busy"),
    });
  };

  const generate = () => {
    gen.classList.add("is-busy");
    n++;
    track(n === 7 ? "wish-secret-unlocked" : "wish-generated", n === 7 ? "Unlocked the last wish" : "Generated a wish");
    count.textContent = String(n).padStart(2, "0");
    let msg, tag;
    if (n === 7) {
      msg = secret; tag = "ONE LAST WISH";
      card.classList.add("wish-secret-unlocked");
    } else {
      let i; do { i = Math.floor(Math.random() * pool.length); } while (i === last);
      last = i; msg = pool[i]; tag = `WISH No. ${String(n).padStart(2, "0")}`;
      card.classList.remove("wish-secret-unlocked");
    }
    label.textContent = tag;
    if (hasGsap && !reduce) {
      gsap.fromTo(".wish-result", { scale: 0.96 }, { scale: 1, duration: 0.5, ease: "back.out(2)" });
      burst();
    }
    type(msg);
    if (n === 7) setTimeout(() => gen.classList.remove("is-busy"), 2600);
  };

  // little golden sparks from the button
  const burst = () => {
    const r = gen.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("span");
      s.textContent = "✦";
      s.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;color:#e4c99b;font-size:${8 + Math.random() * 10}px;pointer-events:none;z-index:400`;
      document.body.appendChild(s);
      gsap.to(s, {
        x: (Math.random() - 0.5) * 320, y: -60 - Math.random() * 180, rotation: Math.random() * 360,
        opacity: 0, duration: 1 + Math.random() * 0.8, ease: "power2.out", onComplete: () => s.remove(),
      });
    }
  };

  const focusables = () => $$("button", card).filter((b) => !b.disabled);
  const open = () => {
    opener = document.activeElement;
    track("wish-modal-opened", "Opened the 2027 wish");
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    if (hasGsap && !reduce) {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.5 });
      gsap.fromTo(card, { y: 50, scale: 0.92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.8, ease: "power4.out" });
      gsap.from(".wish-modal-card > *:not(.wish-close)", { y: 18, opacity: 0, duration: 0.6, stagger: 0.06, delay: 0.15, ease: "power2.out" });
    }
    $(".wish-generate").focus({ preventScroll: true });
  };
  const close = () => {
    const done = () => {
      modal.hidden = true;
      document.body.style.overflow = document.body.classList.contains("loaded") ? "" : "hidden";
      opener?.focus?.({ preventScroll: true });
    };
    if (hasGsap && !reduce) {
      gsap.to(card, { y: 30, scale: 0.95, opacity: 0, duration: 0.4, ease: "power3.in" });
      gsap.to(backdrop, { opacity: 0, duration: 0.4, onComplete: done });
    } else done();
  };

  trigger.addEventListener("click", open);
  gen.addEventListener("click", generate);
  closeBtns.forEach((b) => b.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") return close();
    if (e.key === "Tab") {
      const f = focusables(), first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });

  // widget slides in after the hero is ready
  if (hasGsap && !reduce) gsap.from(".wish-widget", { x: 80, opacity: 0, duration: 1, delay: 6.5, ease: "power3.out" });
}

/* ---------- Finale: slideshow + wishes + fireworks ---------- */
function finale() {
  const scene = $(".finale"), openBtn = $(".next-btn"), backBtn = $(".finale-back");
  if (!scene || !openBtn) return;
  const slidesBox = $(".finale-slides"), fw = $(".fireworks"), ctx = fw.getContext("2d");
  const xmas = splitChars($(".finale-xmas")), ny = splitChars($(".finale-ny"));
  // Every photo fills the screen. If a face or subject is cut off, change that photo's focal point:
  // "center 20%" = look higher up, "center 60%" = look lower down.
  const FOCUS = { 7: "center 25%", 9: "center 20%" };
  const layers = Array.from({ length: 10 }, (_, i) => {
    const n = i + 1, src = `images/img${n}.jpg`;
    const d = document.createElement("div");
    d.className = "finale-slide";
    slidesBox.appendChild(d);
    const im = new Image();                       // only shown once fully loaded
    im.onload = () => {
      d.style.backgroundImage = `url(${src})`;
      d.style.backgroundSize = "cover";
      d.style.backgroundPosition = FOCUS[n] || "center 35%";
      d.dataset.ready = "1";
    };
    im.src = src;
    return d;
  });
  let captionsOn = false, isOpen = false, idx = -1, z = 1, slideTimer, cdTimer, raf, tl;
  let W, H, shells = [], sparks = [], nextLaunch = 0;

  /* slideshow: crossfade + slow push-in (transform/opacity only) */
  /* a short message for each photo (line n goes with images/img n.jpg) - edit freely */
  const MESSAGES = [
    ["GRATITUDE", "Be grateful for how far you've come."],
    ["FAMILY", "Hold your people a little closer."],
    ["REST", "Rest is part of the work."],
    ["FORGIVENESS", "Forgive. Let the old year go lighter."],
    ["KINDNESS", "Kindness costs nothing and changes everything."],
    ["LIGHT", "Be the light someone is looking for."],
    ["HOPE", "The hard days passed. Good ones are coming."],
    ["COURAGE", "Dream bigger. Start smaller. Start today."],
    ["HOME", "Home is wherever you are loved."],
    ["NEW BEGINNINGS", "A new year is a blank page. Write boldly."],
  ];
  const capTag = $(".finale-cap-tag"), capLine = $(".finale-cap-line");
  const setCaption = (i) => {
    const [tag, line] = MESSAGES[i] || MESSAGES[0];
    const build = () => {
      capTag.textContent = tag;
      capLine.textContent = "";
      return line.split(" ").map((w) => {
        const s = document.createElement("span");
        s.className = "cw"; s.textContent = w;
        capLine.append(s, " ");
        return s;
      });
    };
    if (!hasGsap || reduce) { build(); return; }
    gsap.killTweensOf([capTag, capLine, ".cw"]);
    gsap.to([capTag, capLine], {
      opacity: 0, duration: 0.4, overwrite: true,
      onComplete: () => {
        const words = build();
        gsap.set([capTag, capLine], { opacity: 1 });
        gsap.fromTo(capTag, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6 });
        gsap.fromTo(words, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.09, ease: "power3.out" });
      },
    });
  };

  const show = () => {
    const prev = layers[idx];
    let next = idx;
    for (let k = 0; k < layers.length; k++) {      // next photo that has finished loading
      next = (next + 1) % layers.length;
      if (layers[next].dataset.ready) break;
    }
    if (!layers[next].dataset.ready || (next === idx && idx >= 0)) return;
    idx = next;
    const el = layers[idx];
    if (captionsOn) setCaption(idx);
    el.style.zIndex = ++z;
    if (hasGsap && !reduce) {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 1.6, ease: "power1.inOut" });
      gsap.fromTo(el, { scale: 1.05 }, { scale: 1, duration: 6, ease: "none" });
      if (prev) gsap.delayedCall(1.7, () => gsap.set(prev, { opacity: 0 }));
    } else {
      el.style.opacity = 1;
      if (prev) prev.style.opacity = 0;
    }
  };

  /* countdown to 1 Jan 2027 (visitor's local time) */
  const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
  const tickCd = () => {
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
    for (const k in v) $(`[data-u="${k}"]`).textContent = String(v[k]).padStart(2, "0");
    if (s === 0) $(".finale-cd-label").textContent = "IT'S 2027. HAPPY NEW YEAR!";
  };

  /* fireworks: rockets rise, burst into gold sparks, trails fade out */
  const sizeFw = () => { W = fw.width = innerWidth; H = fw.height = innerHeight; };
  const colors = ["#f0d49e", "#fff4d9", "#c8ad80", "#cfe3ff", "#ffffff"];
  const burst = (x, y) => {
    const c = colors[(Math.random() * colors.length) | 0], n = 55;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283, sp = 1.5 + Math.random() * 3.2;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c });
    }
  };
  const fwTick = (t) => {
    if (!isOpen) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.22)";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    if (t > nextLaunch && sparks.length < 500) {
      shells.push({ x: W * (0.15 + Math.random() * 0.7), y: H, ty: H * (0.12 + Math.random() * 0.35), vy: -(7 + Math.random() * 3) });
      nextLaunch = t + 700 + Math.random() * 900;
    }
    ctx.fillStyle = "#fff4d9";
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      s.y += s.vy; s.vy *= 0.985;
      ctx.fillRect(s.x, s.y, 2, 6);
      if (s.y <= s.ty || s.vy > -1.5) { burst(s.x, s.y); shells.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.045; p.life -= 0.014;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(fwTick);
  };

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    track("greeting-opened", "Opened the greeting");
    scene.style.visibility = "visible";
    sizeFw(); ctx.clearRect(0, 0, W, H);
    captionsOn = false; capTag.textContent = capLine.textContent = "";
    idx = -1; show(); slideTimer = setInterval(show, 4800);
    const kick = setInterval(() => { if (idx >= 0 || !isOpen) clearInterval(kick); else show(); }, 400);
    tickCd(); cdTimer = setInterval(tickCd, 1000);
    if (!hasGsap || reduce) {
      scene.style.opacity = 1; $(".hero").style.visibility = "hidden";
      captionsOn = true; setCaption(idx); return;
    }
    gsap.set(xmas, { yPercent: 115 });
    gsap.set(ny, { yPercent: 115 });
    gsap.set([".finale-kicker", ".finale-cd-label", ".finale-countdown", ".finale-back", ".finale-caption"], { opacity: 0, y: 12 });
    tl = gsap.timeline({ defaults: { ease: "power3.out" } })
      .to(scene, { opacity: 1, duration: 1.4, ease: "power2.inOut" })
      .set(".hero", { visibility: "hidden" })
      .to(".finale-kicker", { opacity: 1, y: 0, duration: 0.9 }, "-=0.3")
      .to(xmas, { yPercent: 0, duration: 1.1, stagger: 0.045, ease: "power4.out" }, "-=0.4")
      .to(ny, { yPercent: 0, duration: 1, stagger: 0.035, ease: "power4.out" }, "+=0.5")
      .add(() => { nextLaunch = 0; raf = requestAnimationFrame(fwTick); }, "<0.2")
      .to([".finale-cd-label", ".finale-countdown"], { opacity: 1, y: 0, duration: 0.9, stagger: 0.15 }, "-=0.2")
      .add(() => { captionsOn = true; setCaption(idx); gsap.to(".finale-caption", { opacity: 1, y: 0, duration: 0.8 }); }, "+=0.2")
      .to(".finale-back", { opacity: 1, y: 0, duration: 0.8 }, "+=0.6");
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false; captionsOn = false;
    capTag.textContent = capLine.textContent = "";
    tl?.kill(); clearInterval(slideTimer); clearInterval(cdTimer); cancelAnimationFrame(raf);
    shells = []; sparks = [];
    $(".hero").style.visibility = "";
    const done = () => { scene.style.visibility = "hidden"; layers.forEach((l) => (l.style.opacity = 0)); };
    if (hasGsap && !reduce) gsap.to(scene, { opacity: 0, duration: 1, onComplete: done });
    else { scene.style.opacity = 0; done(); }
  };

  openBtn.addEventListener("click", open);
  backBtn.addEventListener("click", close);
  addEventListener("resize", () => isOpen && sizeFw());
}

/* ---------- Background music ---------- */
function sound() {
  const btn = $(".sound-btn");
  if (!btn) return;
  const label = $(".sound-label", btn);
  const VOLUME = 0.45;
  const a = new Audio("audio/christmas.mp3");   // <- put your track here
  a.loop = true; a.preload = "auto"; a.volume = 0;
  let on = false;
  const saved = () => { try { return localStorage.getItem("fs-sound"); } catch (_) { return null; } };

  // no file = no button, so visitors never see a broken control
  a.addEventListener("error", () => {
    btn.hidden = true;
    console.warn("Music not found: add your track at audio/christmas.mp3");
  });

  const fade = (v, d, done) => {
    if (hasGsap) gsap.to(a, { volume: v, duration: d, overwrite: true, onComplete: done });
    else { a.volume = v; done?.(); }
  };

  const setOn = async (want, remember = true) => {
    if (want) {
      try { await a.play(); } catch (_) { return; }   // browser needs a click first
      fade(VOLUME, 1.6);
    } else {
      fade(0, 0.8, () => a.pause());
    }
    on = want;
    btn.setAttribute("aria-pressed", want);
    btn.classList.toggle("is-on", want);
    label.textContent = want ? "SOUND ON" : "SOUND OFF";
    if (remember) { try { localStorage.setItem("fs-sound", want ? "on" : "off"); } catch (_) {} }
    track(want ? "sound-on" : "sound-off", want ? "Turned sound on" : "Turned sound off");
  };

  btn.addEventListener("click", () => setOn(!on));

  // the first big button a visitor presses starts the music (unless they chose off before)
  $$(".next-btn, .wish-trigger").forEach((el) =>
    el.addEventListener("click", () => { if (!on && saved() !== "off") setOn(true, false); })
  );

  // pause when the tab is hidden
  document.addEventListener("visibilitychange", () => {
    if (!on) return;
    if (document.hidden) a.pause(); else a.play().catch(() => {});
  });
}

/* ---------- Init ---------- */
orbs();
snow();
pointerEffects();
wishes();
finale();
sound();
intro();