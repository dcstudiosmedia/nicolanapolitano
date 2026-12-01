// Nicola Napolitano — pulviscolo di luce, scorrimento morbido e capitoli che si aprono scorrendo
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desktop = matchMedia("(min-width: 821px)");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  $("[data-year]").textContent = new Date().getFullYear();

  // parole che si accendono, anche dentro il corsivo
  $$("[data-words]").forEach((el) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/([ \t\n]+)/).forEach((part) => {
          if (!part) return;
          if (/^[ \t\n]+$/.test(part)) { frag.append(part); return; }
          const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.append(s);
        });
        n.replaceWith(frag);
      } else walk(n);
    });
    walk(el);
  });
  const light = (el, p) => {
    const ws = el._w || (el._w = $$(".w", el));
    const n = Math.round(clamp(p, 0, 1) * ws.length);
    ws.forEach((w, i) => w.classList.toggle("on", i < n));
  };

  // le parole di HVCKLIFE lettera per lettera, ognuna nella sua finestrella
  $$(".company__words li").forEach((li) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach((c) => {
          const m = document.createElement("span"); m.className = "lm";
          const s = document.createElement("span"); s.className = "lc"; s.textContent = c;
          m.append(s); frag.append(m);
        });
        n.replaceWith(frag);
      } else walk(n);
    });
    walk(li);
  });
  const fitAll = () => {};




  // si parte quando ci sono font e foto
  const fig = $(".hero__figure");
  Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => (fig.complete ? r() : (fig.onload = fig.onerror = r))),
  ]).then(() => {
    fitAll();
    requestAnimationFrame(() => document.body.classList.add("is-ready"));
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
  fitAll();

  // ---------- scorrimento ----------
  gsap.registerPlugin(ScrollTrigger);
  // sul telefono la barra di Safari che appare e sparisce non deve far ricalcolare la pagina
  ScrollTrigger.config({ ignoreMobileResize: true });
  const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
  let lenis = null;
  // scorrimento morbido solo con la rotellina del computer: sul telefono resta quello naturale
  if (!reduce && !touch && window.Lenis) {
    lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    e.preventDefault();
    const target = id === "#top" ? 0 : $(id);
    lenis ? lenis.scrollTo(target, { duration: 2 }) : (id === "#top" ? scrollTo(0, 0) : $(id).scrollIntoView());
  }));


  if (reduce) {
    $$("[data-words]").forEach((el) => light(el, 1));
    return;
  }

  // ---------- l'apertura si sfoca mentre arriva «The start» ----------
  // dipende solo da quanto si è scorso: in cima la foto è sempre nitida, anche su iPhone
  // stessa sfocatura vera su computer e telefono
  const heroStage = $(".hero__stage");
  let lastBlur = -1, queued = false;
  const paint = () => {
    queued = false;
    const p = clamp(scrollY / (innerHeight * 0.9), 0, 1);
    const v = Math.round(p * 100) / 100;
    if (v === lastBlur) return;
    lastBlur = v;
    heroStage.style.filter = v ? `blur(${(v * 16).toFixed(1)}px)` : "";
  };
  const blurHero = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener("scroll", blurHero, { passive: true });
  if (lenis) lenis.on("scroll", blurHero);
  paint();

  // ---------- capitoli della storia: foto ferme, il testo si accende scorrendo ----------
  {
    // il titolo si decifra lettera per lettera
    const ch = $(".chapter"), title = $(".chapter__title", ch);
    const htmlA = title.innerHTML, htmlB = '<span class="sans">Today</span>';
    const textA = $(".chapter__text--a", ch), textB = $(".chapter__text--b", ch);
    const glyphs = "abcdefghijklmnopqrstuvwxyz";
    let raf = 0;
    // le lettere si compongono da sinistra; quelle ancora da decifrare restano grigie e cambiano piano
    const decode = (html, plain) => {
      cancelAnimationFrame(raf);
      const from = title.textContent, t0 = performance.now(), dur = 1100, n = Math.max(from.length, plain.length);
      const rnd = Array.from({ length: n }, () => glyphs[(Math.random() * glyphs.length) | 0]);
      let last = 0;
      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        if (t - last > 55) { for (let i = 0; i < n; i++) if (Math.random() < 0.35) rnd[i] = glyphs[(Math.random() * glyphs.length) | 0]; last = t; }
        const len = Math.round(from.length + (plain.length - from.length) * e);
        let out = "";
        for (let i = 0; i < len; i++) {
          const c = plain[i] || "";
          if (c === " ") { out += " "; continue; }
          out += e * (len + 3) > i + 3 ? c : `<span class="dec">${rnd[i]}</span>`;
        }
        title.innerHTML = out;
        if (p < 1) raf = requestAnimationFrame(step); else title.innerHTML = html;
      };
      raf = requestAnimationFrame(step);
    };
    let b = false;
    const pinST = ScrollTrigger.create({
      trigger: ch, start: "top top", end: "+=220%", pin: true, anticipatePin: 1,
      onUpdate: (s) => {
        const p = s.progress, nowB = p >= 0.5;
        if (nowB !== b) {
          b = nowB;
          ch.classList.toggle("is-b", b);
          textA.classList.toggle("was-b", !b);
          decode(b ? htmlB : htmlA, b ? "Today" : "The start");
        }
        light(textA, p / 0.42);
        light(textB, (p - 0.52) / 0.4);
      },
    });
    // finito «Today», mentre la storia sale via si sfoca come l'apertura
    const chStage = $(".chapter__stage", ch);
    let lastCh = -1;
    ScrollTrigger.create({
      trigger: ch, start: () => pinST.end, end: () => pinST.end + innerHeight * 0.9, invalidateOnRefresh: true,
      onUpdate: (st) => {
        const v = Math.round(st.progress * 100) / 100;
        if (v === lastCh) return;
        lastCh = v;
        chStage.style.filter = v ? `blur(${(v * 16).toFixed(1)}px)` : "";
      },
      onLeaveBack: () => { lastCh = 0; chStage.style.filter = ""; },
    });
  }


  // ---------- chiusura ----------
  $$(".closing__line").forEach((l) => ScrollTrigger.create({ trigger: l, start: "top 80%", end: "bottom 50%", onUpdate: (s) => light(l, s.progress) }));

  // ---------- company: la schermata si ferma e dall'icona escono le tre parole ----------
  const icon = $(".company__icon"), words = $$(".company__words li");
  // l'icona parte dal posto della prima parola e scende un gradino alla volta, lasciando le parole dietro di sé
  const midOf = (el) => (el.tagName === "LI" ? el.parentElement.offsetTop + el.offsetTop : el.offsetTop) + el.offsetHeight / 2;
  const stepY = (i) => (i < words.length ? midOf(words[i]) - midOf(icon) : 0);
  // basta un gesto: quando la sezione arriva a metà schermo le tre parole escono di fila da sole
  const ctl = gsap.timeline({ paused: true, scrollTrigger: { trigger: ".company__stage", start: "top 45%", toggleActions: "play none none reverse", invalidateOnRefresh: true } });
  gsap.set(icon, { y: () => stepY(0) });
  // l'icona compare già mentre si arriva, non solo quando la schermata si ferma
  gsap.fromTo(icon, { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: ".company", start: "top 85%", end: "top 30%", scrub: true } });
  ctl.set(icon, { y: () => stepY(0) }, 0);
  const iconArt = $("svg", icon);
  words.forEach((li, i) => {
    const at = 0.1 + i * 0.42, last = i === words.length - 1;
    if (!last) ctl.to(icon, { y: () => stepY(i + 1), duration: 0.5, ease: "power3.inOut" }, at);
    else {
      // l'ultimo gradino è una caduta: si alza un attimo, poi precipita con la gravità
      ctl.to(icon, { y: () => stepY(i) - icon.offsetHeight * 0.22, duration: 0.32, ease: "power2.out" }, at)
        .to(icon, { y: () => stepY(i + 1), duration: 0.42, ease: "power3.in" }, at + 0.32)
        .addLabel("impact", at + 0.74);
    }
    ctl.fromTo($$(".lc", li), { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.022, ease: "power3.out" }, at + 0.1);
  });

  // ---------- dopo l'ultima parola il verde dell'icona si allarga e riempie la pagina ----------
  const flood = $(".flood"), fl = { p: 0 }, root = document.documentElement, footSocial = $(".footer");
  const paintFlood = () => {
    const p = fl.p;
    document.documentElement.style.setProperty("--fp", clamp((p - 0.25) / 0.5, 0, 1).toFixed(3));
    document.body.classList.toggle("is-green", p > 0.92);
    if (p <= 0) { flood.style.visibility = "hidden"; root.style.setProperty("--ffp", "0"); return; }
    const r0 = icon.getBoundingClientRect();
    const cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    // quanto serve per coprire anche l'angolo più lontano dello schermo
    const far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
    const start = r0.width * 0.3;
    const r = start + (far - start) * p;
    flood.style.visibility = "visible";
    flood.style.clipPath = `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
    // quando il bordo del verde passa sulle icone social, diventano nere subito
    const fr = footSocial.getBoundingClientRect();
    const dNear = Math.hypot(Math.max(Math.abs(cx - (fr.left + fr.width / 2)) - fr.width / 2, 0), fr.top - cy);
    const dFar = Math.hypot(Math.max(Math.abs(cx - fr.left), Math.abs(cx - fr.right)), fr.bottom + 30 - cy);
    root.style.setProperty("--ffp", clamp((r - dNear) / Math.max(dFar - dNear, 1), 0, 1).toFixed(3));
  };
  // all'impatto l'icona si schiaccia e rimbalza, e dal punto dove tocca esplode il verde
  ctl.set(iconArt, { transformOrigin: "50% 100%" }, 0)
    .to(iconArt, { scaleY: 0.78, scaleX: 1.14, duration: 0.09, ease: "power2.out" }, "impact")
    .to(iconArt, { scaleY: 1, scaleX: 1, duration: 0.9, ease: "elastic.out(1.1, .35)" }, "impact+=0.09")
    .call(() => { if (!ctl.reversed()) floodTo(1); }, null, "impact");
  // il verde segue la direzione: scendendo esplode, appena si risale si richiude nell'icona
  let floodOn = false;
  function floodTo(v) {
    floodOn = v === 1;
    gsap.to(fl, v ? { p: 1, duration: 1.5, ease: "expo.out", overwrite: true, onUpdate: paintFlood }
                  : { p: 0, duration: 0.75, ease: "power3.inOut", overwrite: true, onUpdate: paintFlood });
  }
  ScrollTrigger.create({
    trigger: ".company", start: "top bottom", end: "max",
    onUpdate: (st) => {
      if (st.direction < 0 && floodOn) floodTo(0);
      else if (st.direction > 0 && !floodOn && ctl.progress() > 0 && ctl.time() >= ctl.labels.impact && !ctl.reversed()) floodTo(1);
    },
    onLeaveBack: () => floodOn && floodTo(0),
  });
  // mentre si scorre il cerchio resta centrato sull'icona
  gsap.ticker.add(() => { if (fl.p > 0) paintFlood(); });

  // l'ultima schermata (parole, icona e fondo pagina) sta tutta in uno schermo, col blocco centrato
  const setFh = () => document.documentElement.style.setProperty("--fh", $(".footer").offsetHeight + "px");
  setFh(); addEventListener("load", setFh);

  // si ricalcola solo se cambia la larghezza (girando il telefono), non quando Safari mostra o nasconde la barra
  let lastW = innerWidth;
  addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; setFh(); fitAll(); ScrollTrigger.refresh(); });
  // il carattere può arrivare dopo: quando cambia l'altezza dei testi si ricalcola dove si ferma la storia
  const relayout = () => { fitAll(); ScrollTrigger.refresh(); };
  if (document.fonts) document.fonts.addEventListener("loadingdone", relayout);
  addEventListener("load", relayout);
  // controllo di sicurezza: se il blocco della storia non coincide più con il capitolo, si ricalcola subito
  const pinCheck = () => {
    const st = ScrollTrigger.getAll().find((s) => s.pin), ch = $(".chapter");
    if (!st) return;
    const real = (ch.parentElement.classList.contains("pin-spacer") ? ch.parentElement : ch).getBoundingClientRect().top + scrollY;
    if (Math.abs(st.start - real) > 2) ScrollTrigger.refresh();
  };
  ScrollTrigger.addEventListener("scrollStart", pinCheck);
  [300, 1200, 3000].forEach((t) => setTimeout(pinCheck, t));
})();
