/*
 * BackgroundAnim.mount(host, kind, {autoplay: false}) returns {destroy()}.
 * kepler3         circular test particle, Kepler III and a common clock
 * ellipse         Kepler II, eccentric anomaly and vis-viva
 * radial_velocity circular reflex motion, small-companion Doppler amplitude
 * transit         projected circular orbit, uniform-disc intersection
 * angles          orthographic views and dot products of unit normals
 * methods         two point lenses, projected separation, Newtonian transit
 *                 timing and two-body astrometric reflex motion
 * hill            individual and mutual Hill radii for circular orbits
 * size_classes    project thresholds and a piecewise power-law illustration
 *
 * Sliders and labels use astronomical units. Dynamics use m, kg, s, radians.
 * The teaching convention P(1 AU, 1 solar mass) = 1 Julian year defines mu
 * for Kepler III. The three-body and exact two-body models use G explicitly.
 */
(function () {
  "use strict";

  const PI = Math.PI, TAU = 2 * PI, RAD = PI / 180;
  const DAY = 86400, YEAR = 365.25 * DAY, AU = 149597870700, PC = 648000 / PI * AU;
  const SUN = 1.98847e30, EARTH = 5.97217e24, JUP = 1.898125e27;
  const RS = 695700000, RE = 6378136.6, G = 6.67430e-11, C = 299792458;
  const MU = TAU * TAU * AU ** 3 / YEAR ** 2;
  const {sin, cos, sqrt, abs, atan2, asin, acos, hypot, log, exp, min, max} = Math;
  const clamp = (x, lo, hi) => max(lo, min(x, hi));
  const fraction = t => t - Math.floor(t);
  const period = (a, M) => TAU * sqrt(a ** 3 / (MU * M / SUN));
  const num = (x, n = 4) => String(Number(x.toPrecision(n)));
  const logPos = (x, a, b) => log(x / a) / log(b / a);
  const logValue = (f, a, b) => f <= 0 ? a : f >= 1 ? b : a * exp(f * log(b / a));
  const velocity = x => num(x, 4) + " m/s";
  const massLabel = m => m >= 0.1 * JUP / EARTH ? num(m * EARTH / JUP) + " M_Jup" : num(m) + " M⊕";
  const blue = "#1b64be", dark = "#182c42", teal = "#08796f", warm = "#a44c0c";
  const purple = "#7548a4", muted = "#516276", grid = "#d7dfea", red = "#b53343";
  const gold = "#ffcd71", sky = "#e0ecfb", mint = "#d3eeea", paper = "#f8f9fb";
  // Rounded from this site's solar_system table. Columns are name, a/AU,
  // period/yr, equatorial radius/R_Earth and mass/M_Earth.
  const solar = [
    ["Mercury 水星", .38709927, .2408467, .38264, .05527354],
    ["Venus 金星", .72333566, .61519726, .948835, .81499857],
    ["Earth 地球", 1.00000261, 1.0000174, 1, 1],
    ["Mars 火星", 1.52371034, 1.8808476, .532474, .107447],
    ["Jupiter 木星", 5.202887, 11.862615, 11.2089164, JUP / EARTH],
    ["Saturn 土星", 9.53667594, 29.447498, 9.449155, 95.160888],
    ["Uranus 天王星", 19.18916464, 84.016846, 4.007283, 14.535738],
    ["Neptune 海王星", 30.06992276, 164.79132, 3.882639, 17.147737]
  ];

  // All bilingual strings are internal constants or computed numbers.
  function words(s) {
    // Vertical bars in absolute values are part of the mathematics.
    const at = s.lastIndexOf("|");
    if (at < 0 || !/[\u3400-\u9fff]/.test(s.slice(at))) return s;
    return s.slice(0, at) + ' <span class="zh" lang="zh">' + s.slice(at + 1) + '</span>';
  }
  function add(parent, tag, name, message) {
    const el = document.createElement(tag);
    if (name) el.className = "ba-" + name;
    if (message) el.innerHTML = words(message);
    parent.appendChild(el);
    return el;
  }
  function button(parent, message, click, name) {
    const el = add(parent, "button", name, message);
    el.type = "button";
    el.addEventListener("click", click);
    return el;
  }

  // Drawing coordinates are CSS pixels. Resize the backing store only on change.
  function drawing(canvas, height) {
    const w = canvas.clientWidth, h = height(w), d = window.devicePixelRatio || 1;
    const W = Math.round(w * d), H = Math.round(h * d);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
      canvas.style.height = h + "px";
    }
    const c = canvas.getContext("2d");
    c.setTransform(W / w, 0, 0, H / h, 0, 0);
    c.clearRect(0, 0, w, h);
    c.lineCap = "round";
    c.lineJoin = "round";
    function finish(stroke, width, fill, dash) {
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        if (dash) c.setLineDash([5, 5]);
        c.stroke();
        if (dash) c.setLineDash([]);
      }
    }
    function path(points, stroke, width = 1.5, fill, dash) {
      c.beginPath();
      points.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y));
      finish(stroke, width, fill, dash);
    }
    function line(x, y, X, Y, color = grid, width = 1, dash) {
      path([[x, y], [X, Y]], color, width, null, dash);
    }
    function circle(x, y, r, fill, stroke, width = 1.5, dash) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      finish(stroke, width, fill, dash);
    }
    function arrow(x, y, X, Y, color, width = 2) {
      const a = atan2(Y - y, X - x), l = min(8, hypot(X - x, Y - y) / 3);
      line(x, y, X, Y, color, width);
      path([[X - l * cos(a - .45), Y - l * sin(a - .45)], [X, Y],
        [X - l * cos(a + .45), Y - l * sin(a + .45)]], color, width);
    }
    function text(str, x, y, color = muted, align = "center", size = 13, bold = false, limit = w) {
      c.fillStyle = color;
      c.textAlign = align;
      c.textBaseline = "middle";
      c.font = (bold ? "600 " : "") + size + "px " + font;
      c.fillText(str, x, y, limit);
    }
    const font = getComputedStyle(canvas).fontFamily;
    const star = (x, y, r = 10) => circle(x, y, r, gold, warm, 1.3);
    const planet = (x, y, color = blue, r = 7) => circle(x, y, r, color, "white", 1.6);
    return {w, h, c, line, path, arrow, text, circle, star, planet};
  }

  function sample(n, fn, a = 0, b = 1) {
    const points = [];
    for (let j = 0; j <= n; j++) points.push(fn(a + (b - a) * j / n));
    return points;
  }
  const splitHeight = h => w => w < 620 ? 2 * h : h;
  function split(p, fn, other) {
    const {c, w, h} = p, side = w >= 620, W = side ? w / 2 : w, H = side ? h : h / 2;
    fn(W, H);
    if (side) p.line(W, 14, W, h - 14);
    else p.line(14, H, w - 14, H);
    c.save();
    c.translate(side ? W : 0, side ? 0 : H);
    other(W, H);
    c.restore();
  }

  // Time series with normalized horizontal coordinate. A thin prediction
  // remains behind the trace so a paused reader can always see the scale.
  function plot(p, x, y, w, h, spec) {
    const left = x + 56, right = x + w - 19, top = y + 36, bottom = y + h - 29;
    const X = t => left + t * (right - left);
    const Y = v => bottom - (v - spec.lo) / (spec.hi - spec.lo) * (bottom - top);
    p.text(spec.title, x + 14, y + 16, dark, "left", 13, true, w - 28);
    (spec.ticks || [spec.lo, (spec.hi + spec.lo) / 2, spec.hi]).forEach(v => {
      p.line(left, Y(v), right, Y(v), grid);
      p.text(num(v, 3), left - 7, Y(v), muted, "right", 12, false, 46);
    });
    spec.labels.forEach((str, i, a) =>
      p.text(str, X(i / (a.length - 1)), bottom + 16, muted,
        i === 0 ? "left" : i === a.length - 1 ? "right" : "center", 12));
    if (spec.fn) {
      const point = t => [X(t), Y(spec.fn(t))], t = spec.t;
      p.path(sample(360, point), "#b4c9e2", 1.6);
      p.path(sample(1 + Math.ceil(360 * t), point, 0, t), blue, 2.4);
      p.line(X(t), top, X(t), bottom, muted, 1, true);
      p.planet(X(t), Y(spec.fn(t)), spec.color || blue, 5.5);
    }
    return {X, Y, top, bottom};
  }

  // One observer pair and at most one animation frame per mount. Switching
  // lessons replaces the local controls and their listeners together.
  function mount(host, kind, options = {}) {
    if (!Object.prototype.hasOwnProperty.call(lessons, kind)) throw new Error("Unknown BackgroundAnim kind " + kind);
    const root = document.createElement("div");
    root.className = "ba";
    host.appendChild(root);
    const pages = lessons[kind];
    const tabs = pages.length > 1 ? add(root, "div", "tabs") : null;
    const body = add(root, "div", "body");
    const auto = options.autoplay === undefined ?
      !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) : !!options.autoplay;
    let visible = !window.IntersectionObserver, dead = false, playing = auto;
    let last = null, request = 0, ui, current = 0;
    const switches = tabs ? pages.map(([title], i) => button(tabs, title, () => select(i))) : [];

    function paint() {
      if (!dead && ui.canvas.clientWidth >= 100) ui.draw(drawing(ui.canvas, ui.height));
    }
    function frame(now) {
      request = 0;
      if (last !== null) ui.time += (now - last) / 1000;
      last = now;
      paint();
      schedule();
    }
    function schedule() {
      if (dead || !visible || document.hidden || !playing || !ui.moving) {
        if (request) cancelAnimationFrame(request);
        request = 0;
        last = null;
      } else if (!request) request = requestAnimationFrame(frame);
    }
    function select(index) {
      current = index;
      last = null;
      switches.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
      body.textContent = "";
      const bar = add(body, "div", "toolbar"), hint = add(bar, "div", "try");
      const canvas = add(body, "canvas");
      canvas.setAttribute("role", "img");
      const stats = add(body, "div", "stats"), sliders = add(body, "div", "sliders");
      const actions = add(body, "div", "actions"), caption = add(body, "div", "caption");
      const formula = add(caption, "div", "formula"), note = add(caption, "div", "live");
      const take = add(body, "div", "take");
      const v = {}, controls = {}, outputs = [];
      function refresh(key) {
        if (ui.changed) ui.changed(key);
        Object.keys(controls).forEach(k => controls[k]());
        paint();
      }
      ui = {
        canvas, v, time: 0, refresh,
        range(key, name, low, high, start, unit, step) {
          const label = add(sliders, "label", "range");
          const title = add(label, "span", "", name);
          const out = add(label, "output"), input = add(label, "input");
          input.type = "range";
          input.name = key;
          input.setAttribute("aria-label", title.textContent);
          const logarithmic = step === "log";
          input.min = logarithmic ? 0 : low;
          input.max = logarithmic ? 10000 : high;
          input.step = logarithmic ? "any" : step;
          v[key] = start;
          controls[key] = () => {
            const x = v[key];
            input.value = logarithmic ? 10000 * logPos(x, low, high) : x;
            out.textContent = typeof unit === "function" ? unit(x) : num(x, 5) + (unit ? " " + unit : "");
            input.setAttribute("aria-valuetext", out.textContent);
          };
          input.addEventListener("input", () => {
            v[key] = logarithmic ? logValue(+input.value / 10000, low, high) : +input.value;
            refresh(key);
          });
          return input;
        },
        metrics(...titles) {
          titles.forEach(title => {
            const stat = add(stats, "div", "stat", title);
            outputs.push(add(stat, "strong"));
          });
        },
        show(...values) {
          values.forEach((value, i) => {
            if (outputs[i].textContent !== value) outputs[i].textContent = value;
          });
        },
        action: (title, fn) => button(actions, title, fn),
        lesson(prompt, equation, explanation, conclusion) {
          hint.innerHTML = words(prompt);
          canvas.setAttribute("aria-label", pages[index][0].replace("|", " ") + ". " + hint.textContent);
          formula.innerHTML = words(equation);
          explanation.forEach(s => add(caption, "div", "", s));
          take.innerHTML = words(conclusion);
        },
        note(s) {
          if (note.dataset.value === s) return;
          note.dataset.value = s;
          note.innerHTML = words(s);
        }
      };
      pages[index][1](ui);
      if (ui.moving) {
        const toggle = button(bar, "", () => {
          playing = !playing;
          update();
          schedule();
        }, "play");
        function update() {
          toggle.innerHTML = words(playing ? "Ⅱ Pause|暂停" : "▶ Play|播放");
        }
        update();
      }
      button(bar, "Reset|重置", () => { playing = auto; select(current); });
      refresh();
      schedule();
    }
    select(0);
    const observer = window.IntersectionObserver && new IntersectionObserver(events => {
      visible = events[events.length - 1].isIntersecting;
      schedule();
    });
    if (observer) observer.observe(root);
    const resize = window.ResizeObserver && new ResizeObserver(paint);
    if (resize) resize.observe(body);
    window.addEventListener("resize", paint);
    document.addEventListener("visibilitychange", schedule);
    return {destroy() {
      dead = true;
      schedule();
      if (resize) resize.disconnect();
      if (observer) observer.disconnect();
      window.removeEventListener("resize", paint);
      document.removeEventListener("visibilitychange", schedule);
      root.remove();
    }};
  }

  function starMass(u) { u.range("M", "Star mass M★|恒星质量", .1, 2, 1, "M☉", .01); }
  function distance(u, low, start) { u.range("a", "Distance a · log scale|轨道距离 · 对数刻度", low, 40, start, "AU", "log"); }
  const unitNote = "AU = Earth–Sun distance, M☉ = solar mass, d = day, yr = year.|AU 是日地距离，M☉ 是太阳质量，d 是天，yr 是年。";

  function kepler(u) {
    u.moving = true;
    u.height = splitHeight(300);
    distance(u, .02, .5);
    starMass(u);
    u.metrics("Period P|公转周期", "In years|以年计", "Speed v|公转速率", "10-day orbit|十天轨道", "1 s on screen|屏幕一秒");
    u.action("Earth’s orbit|地球轨道", () => { u.v.a = 1; u.v.M = 1; u.refresh(); });
    const tenDays = () => Math.cbrt(MU * u.v.M * (10 * DAY / TAU) ** 2);
    u.action("Set P to 10 days|设为十天周期", () => { u.v.a = tenDays() / AU; u.refresh(); });
    u.lesson("Double the distance. How many Earth years does one lap take?|把距离加倍，绕一圈要多少地球年？",
      "P = √(a³ / M★) &nbsp; · &nbsp; a = ∛(M★ P²) &nbsp; · &nbsp; v = 2πa/P",
      ["Use years for P, AU for circular orbit radius a and M☉ for M★. Planet mass is negligible.|P 用年，圆轨道半径 a 用 AU，恒星质量 M★ 用 M☉。忽略行星质量。",
        unitNote, "Both orbits share a clock. Ring sizes are compressed. The plot uses two log scales.|两轨道共用时钟，图中间距经过压缩。曲线图两轴均为对数刻度。"],
      "Farther planets move more slowly. A heavier star speeds them up, so a 10-day orbit depends on the star.|距离越远公转越慢，恒星越重公转越快。周期同为十天，轨道距离也会不同。");
    // Integrate both phases on the same clock. Changing the rate must not
    // retroactively move either planet through completed orbits.
    let previous = 0, earthPhase = 0, planetPhase = -.25;
    u.draw = p => {
      const a = u.v.a * AU, M = u.v.M * SUN, P = period(a, M), rate = min(P / 3, YEAR / 10);
      const elapsed = (u.time - previous) * rate;
      previous = u.time;
      earthPhase = fraction(earthPhase + elapsed / YEAR);
      planetPhase = fraction(planetPhase + elapsed / P);
      u.show(num(P / DAY, 5) + " d", num(P / YEAR, 5) + " yr", num(TAU * a / P / 1000) + " km/s",
        num(tenDays() / AU) + " AU", num(rate / DAY) + " d");
      split(p, (w, h) => {
        const x = w / 2, y = h / 2, R = min(w * .38, 114);
        p.text("● Selected planet 所选行星", x, 18, blue, "center", 13, true);
        p.text("○ Earth 地球  ·  1 AU, 1 M☉, 1 yr", x, h - 17, teal);
        function ring(r, phase, color, earth) {
          const angle = TAU * phase;
          p.circle(x, y, r, null, color, earth ? 1.6 : 1.3, earth);
          const X = x + r * cos(angle), Y = y - r * sin(angle);
          if (earth) p.circle(X, Y, 6, paper, teal, 3);
          else p.planet(X, Y);
        }
        ring(R * .66, earthPhase, teal, true);
        ring(R * (.66 + .09 * log(a / AU)), planetPhase, blue);
        p.star(x, y, 12);
      }, (w, h) => {
        const X = d => 48 + (w - 76) * logPos(d, .02, 40);
        const Y = t => h - 49 - (h - 99) * logPos(t, .001, 1000);
        p.text("P (yr 年)  ·  ● Solar System 太阳系", w / 2, 20, dark, "center", 13, true);
        [.001, .01, .1, 1, 10, 100, 1000].forEach(t => {
          p.line(X(.02), Y(t), X(40), Y(t));
          p.text(String(t), X(.02) - 6, Y(t), muted, "right", 12);
        });
        [.02, .1, 1, 10, 40].forEach(d => {
          p.line(X(d), Y(.001), X(d), Y(1000));
          p.text(String(d), X(d), h - 34, muted, "center", 12);
        });
        p.text("a (AU 天文单位)", w / 2, h - 14);
        p.line(X(.02), Y(period(.02 * AU, M) / YEAR), X(40), Y(period(40 * AU, M) / YEAR), blue, 2);
        solar.forEach(s => p.circle(X(s[1]), Y(s[2]), 4.1, dark, "white", 1));
        p.circle(X(a / AU), Y(P / YEAR), 7, null, blue, 3);
      });
    };
  }

  // Start Newton's method at pi on [0, 2pi] for reliable convergence at e=.9.
  function eccentricAnomaly(mean, e) {
    const M = TAU * fraction(mean / TAU);
    let E = PI;
    for (let i = 0; i < 14; i++) {
      const delta = (E - e * sin(E) - M) / (1 - e * cos(E));
      E -= delta;
      if (abs(delta) < 1e-13) break;
    }
    return E;
  }
  function ellipse(u) {
    u.moving = true;
    u.height = w => min(390, w + 52);
    u.range("e", "Eccentricity e|偏心率", 0, .9, .6, "", .01);
    u.metrics("Distance r|当前距离", "Speed v|当前速度", "Near / far speed|近远点速度比", "Each area|每块面积");
    u.lesson("Compare the arcs swept in the same 30.44 days.|比较同样约 30.44 天扫过的弧长。",
      "E − e sin E = 2πt/P &nbsp; · &nbsp; r = a(1 − e cos E) &nbsp; · &nbsp; v = √[GM★(2/r − 1/a)]",
      ["E is eccentric anomaly, t is time since closest approach, GM★ is the Sun’s gravitational parameter. a = 1 AU, P = 1 yr in 12 s.|E 为偏近点角，t 从近星点起算，GM★ 为太阳引力参数。半长轴为 1 天文单位，公转周期为 1 年，播放需 12 秒。",
        "Each shaded area is πa²√(1 − e²)/12, one twelfth of the ellipse. The star sits at a focus.|每块阴影为椭圆面积的十二分之一。恒星在焦点上。"],
      "At e = 0 the orbit is circular. Catalogues often assume zero eccentricity when the data cannot pin it down.|e = 0 是圆轨道。数据不足时，星表中的零偏心率常是预设值，并非测量结果。");
    u.draw = p => {
      const e = u.v.e, b = sqrt(1 - e * e), w = p.w, h = p.h, x = w / 2, y = h / 2;
      const A = min(x - 29, y - 49), F = x + A * e;
      const point = E => [x + A * cos(E), y - A * b * sin(E)];
      const meanPoint = m => point(eccentricAnomaly(m, e));
      const E = eccentricAnomaly(TAU * (u.time / 12 + .12), e);
      const r = AU * (1 - e * cos(E)), speed = sqrt(MU * (2 / r - 1 / AU));
      u.show(num(r / AU) + " AU", num(speed / 1000) + " km/s", num((1 + e) / (1 - e)) + "×", num(PI * b / 12) + " AU²");
      [[PI, teal, mint], [0, blue, sky]].forEach(([m, color, fill]) => {
        p.path([[F, y], ...sample(96, meanPoint, m - PI / 12, m + PI / 12), [F, y]], color, 1.4, fill);
      });
      p.path(sample(200, point, 0, TAU), dark, 1.7);
      p.line(x - A, y, x + A, y, muted, 1, true);
      p.line(x, y, x, h - 33, grid);
      p.line(x + A, y, x + A, h - 33, grid);
      p.arrow(x, h - 33, x + A, h - 33, muted, 1.4);
      p.line(F, y, ...point(E), blue, 1.7);
      p.star(F, y, min(9, A * .058));
      p.planet(...point(E), blue, 6);
      const side = min(A + 55, x - 56);
      p.text("Farthest 远星点", x - side, 17, teal, "center", 13, true);
      p.text(num(1 + e) + " AU", x - side, 35, teal);
      p.text("Closest 近星点", x + side, 17, blue, "center", 13, true);
      p.text(num(1 - e) + " AU", x + side, 35, blue);
      for (const sign of [-1, 1]) {
        const edge = x + sign * (A + 8);
        p.path([[x + sign * side, 48], [edge, 60], [edge, y], [edge - sign * 8, y]],
          sign < 0 ? teal : blue, 1, null, true);
      }
      p.text("Semi-major axis 半长轴  a = 1 AU", x, h - 14, dark);
      p.text("● Focus 焦点", x - 12, h - 36, warm, "right", 12, true);
      if (w >= 540) {
        p.text("P / 12", x - A - 22, y, teal, "right", 14, true);
        p.text("P / 12", x + A + 22, y, blue, "left", 14, true);
      }
    };
  }

  function radial(u) {
    u.moving = true;
    u.height = splitHeight(308);
    const v = u.v, limit = 13 * JUP / EARTH;
    u.range("m", "Planet mass m · log|行星质量 · 对数", .1, limit, JUP / EARTH, massLabel, "log");
    u.range("P", "Period P · log|周期 · 对数", 1, 30 * YEAR / DAY, solar[4][2] * YEAR / DAY,
      x => x < 365.25 ? num(x) + " d" : num(x * DAY / YEAR, 5) + " yr", "log");
    starMass(u);
    u.range("i", "Orbital inclination i|轨道倾角", 0, 90, 90, x => num(x, 6) + "°", "any");
    u.metrics("Semi-amplitude K|半振幅", "True speed v★|恒星实际速率", "Minimum m sin i|最小质量", "Velocity now|当前视向速度");
    let original = null, scale;
    const swap = u.action("Another planet with the same curve|换一颗曲线相同的行星", () => {
      if (original) {
        Object.assign(v, original);
        original = null;
      } else {
        original = {m: v.m, i: v.i};
        v.m = min(2 * v.m, limit);
        v.i = asin(original.m * sin(original.i * RAD) / v.m) / RAD;
      }
      u.refresh("swap");
    });
    function reference(index) {
      Object.assign(v, {m: solar[index][4], M: 1, P: solar[index][2] * YEAR / DAY, i: 90});
      u.refresh();
    }
    u.action("Earth|地球", () => reference(2));
    u.action("Jupiter|木星", () => reference(4));
    u.changed = key => {
      if (key !== "swap") original = null;
      swap.disabled = !original && (v.m >= limit || v.i === 0);
      swap.innerHTML = words(original ? "Return to first planet|换回原行星" :
        swap.disabled ? "Lower m or raise i to compare|减小质量或增大倾角后比较" :
          "Another planet with the same curve|换一颗曲线相同的行星");
      // Hold the vertical and spectral scales fixed when comparing twins.
      if (key !== "swap" && key !== "i") {
        // Keep nearby amplitudes on comparable axes across five decades.
        const V = speed(), decade = 10 ** Math.floor(Math.log10(V));
        scale = decade * [1, 2, 5, 10].find(k => k * decade >= V);
      }
      if (key === "i") scale = max(scale, speed() * sin(v.i * RAD));
    };
    function speed() {
      const m = v.m * EARTH, M = v.M * SUN, P = v.P * DAY;
      return 28.43 * (m / JUP) * (M / SUN) ** (-2 / 3) * (P / YEAR) ** (-1 / 3);
    }
    u.lesson("Lower i. Can you hide a heavier planet in the same signal?|降低倾角，更重的行星也能产生相同信号吗？",
      "K ≈ 28.43 m/s × (m sin i / M_Jup) × (M★ / M☉)<sup>−2/3</sup> × (P / yr)<sup>−1/3</sup>",
      ["Circular orbit. The curve and minimum mass assume m ≪ M★. The exact amplitude is v★ sin i, with v★ = (2πG/P)<sup>1/3</sup> m/(M★ + m)<sup>2/3</sup>. G is the gravitational constant.|圆轨道。曲线和最小质量假设行星质量远小于恒星质量。精确半振幅为实际速率 v★ 乘以 sin i，G 是引力常数。",
        "M_Jup, M⊕ and M☉ are Jupiter, Earth and solar masses. One period P takes 8 s.|M_Jup、M⊕、M☉ 分别是木星、地球和太阳质量。一个周期播放 8 秒。",
        "vᵣ = K sin(2πt/P). Spectral shift Δλ/λ ≈ vᵣ/c, with wavelength λ and light speed c. Ticks mark lines at rest.|t 是时间。光谱线的波长偏移取决于视向速度与光速之比。短刻度表示静止时的谱线。",
        "Edge-on (90°) solar examples, Jupiter ≈ 12.5 m/s and Earth ≈ 0.09 m/s. Face-on (0°) hides the wobble.|侧视太阳系，木星约 12.5 米/秒，地球约 0.09 米/秒。正面看轨道时测不到径向摆动。"],
      "The observer infers m sin i, a minimum mass. At i = 0° there is no radial velocity signal.|观测者只能推出最小质量 m sin i。倾角为零时没有视向速度信号。");
    u.draw = p => {
      const t = fraction(u.time / 8 + .14), a = t * TAU, V = speed(), K = V * sin(v.i * RAD), vr = K * sin(a);
      const m = v.m * EARTH, M = v.M * SUN, gain = .2 * M / m;
      const trueSpeed = Math.cbrt(TAU * G / (v.P * DAY)) * m / (M + m) ** (2 / 3);
      u.show(velocity(K), velocity(trueSpeed), massLabel(v.m * sin(v.i * RAD)), velocity(vr));
      u.note("Stellar orbit enlarged " + num(gain) + "×. A 20 px shift represents Δλ/λ = " +
        num(scale / C, 3) + ".|恒星轨道放大 " + num(gain) + " 倍。谱线移动 20 像素对应上述相对波长变化。");
      split(p, (w, h) => {
        const x = w / 2, y = 142, R = min(102, .355 * w);
        p.text("Top view 俯视  ·  + Centre of mass 质心", x, 18, dark, "center", 13, true, w - 14);
        p.circle(x, y, R, null, "#9cb5d2");
        p.circle(x, y, R / 5, null, warm, 1, true);
        p.line(x - R * cos(a), y - R * sin(a), x + R * .2 * cos(a), y + R * .2 * sin(a), grid);
        p.line(x - 5, y, x + 5, y, dark, 2);
        p.line(x, y - 5, x, y + 5, dark, 2);
        p.star(x + .2 * R * cos(a), y + .2 * R * sin(a), 10);
        p.planet(x - R * cos(a), y - R * sin(a));
        if (v.i > 0) p.arrow(x - R * sin(v.i * RAD), 262, x + R * sin(v.i * RAD), 262, muted);
        else p.circle(x, 262, 5, dark);
        p.text(v.i ? "To observer (projection) 朝观测者的投影" : "Observer above 正上方观测", x, 285, muted, "center", 13, false, w - 12);
      }, (w, h) => {
        const c = p.c, g = c.createLinearGradient(16, 0, w - 16, 0);
        ["#6988db", "#75bce8", "#c4dcd7", "#f4d387", "#ee8c72"].forEach((s, i) => g.addColorStop(i / 4, s));
        p.text("Blue · toward 蓝移", 16, 18, blue, "left", 12, true);
        p.text("Red · away 红移", w - 16, 18, red, "right", 12, true);
        c.fillStyle = g;
        c.fillRect(16, 34, w - 32, 36);
        [.13, .28, .32, .5, .72, .8, .86].forEach((f, i) => {
          const x = 16 + (w - 32) * f;
          p.line(x, 74, x, 80, muted, 1.6);
          const X = x + 20 * (vr / C) / (scale / C);
          p.line(X, 36, X, 68, dark, i % 2 ? 2 : 4);
        });
        plot(p, 0, 92, w, h - 92, {lo: -scale, hi: scale, title: "Radial velocity 视向速度 (m/s)",
          labels: ["0", "Time 时间", "P"], t, color: vr > 0 ? red : blue, fn: f => K * sin(TAU * f)});
      });
    };
  }

  // Intersection of two discs, in units of the stellar disc area. The
  // containment and disjoint cases also avoid division by zero at conjunction.
  function overlap(d, k) {
    if (d >= 1 + k) return 0;
    if (d <= abs(1 - k)) return min(1, k * k);
    const alpha = acos(clamp((d * d + 1 - k * k) / (2 * d), -1, 1));
    const beta = acos(clamp((d * d + k * k - 1) / (2 * d * k), -1, 1));
    return clamp((alpha - .5 * sin(2 * alpha) + k * k * (beta - .5 * sin(2 * beta))) / PI, 0, 1);
  }
  function transit(u) {
    const v = u.v;
    u.moving = true;
    u.height = () => 395;
    u.range("rp", "Planet radius Rₚ|行星半径", .5, 20, 11.2, "R⊕", "any");
    u.range("rs", "Star radius R★|恒星半径", .1, 2, 1, "R☉", .01);
    distance(u, .04, .1);
    u.range("b", "Impact parameter b|碰撞参数", 0, 3, .3, "", .01);
    u.metrics("Depth|凌星深度", "Depth (ppm)|百万分比", "Duration T|持续时间", "Chance ≈ R★/a|凌星概率", "Period P|周期");
    function acrossSun(index) {
      Object.assign(v, {rp: solar[index][3], rs: 1, a: solar[index][1], b: 0});
      u.refresh();
    }
    u.action("Earth across the Sun|地球凌日", () => acrossSun(2));
    u.action("Jupiter across the Sun|木星凌日", () => acrossSun(4));
    u.lesson("Move the path up until the dip disappears.|向上移动轨迹，直到亮度不再下降。",
      "k = Rₚ/R★ &nbsp; · &nbsp; depth = k² &nbsp; · &nbsp; b = a cos i / R★ &nbsp; · &nbsp; T = (P/π) arcsin √{[(1+k)² − b²] / [(a/R★)² − b²]}",
      ["Uniform disc, no limb darkening. k² applies when the whole planet fits. For grazing paths we use the actual overlap. T runs from first to last contact.|恒星圆面亮度均匀，无临边昏暗。行星完全进入时深度为 k²，擦边时按重叠面积算，T 从初亏到复圆。",
        "b is the smallest projected gap between centres in stellar radii, i the orbital inclination. A circular orbit about 1 M☉ has P² = a³ in years and AU.|b 为两中心最小投影距离与恒星半径之比，i 为轨道倾角。绕一个太阳质量恒星的圆轨道用年和天文单位计算。",
        "R⊕ and R☉ are Earth and solar radii. Across the Sun, Jupiter blocks ≈ 1% and Earth ≈ 0.008%. ppm means parts per million.|R⊕ 和 R☉ 分别为地球和太阳半径。木星遮住太阳约 1%，地球约 0.008%。ppm 表示百万分比。"],
      "Repeated dips give the period and, with the star’s size, the planet’s radius. They alone cannot weigh it. Most orbits miss.|多次凌星给出周期，已知恒星大小还能求行星半径。单靠亮度下降无法测质量。多数轨道不会凌星。");
    u.draw = p => {
      const a = v.a * AU, R = v.rs * RS, k = v.rp * RE / R, b = v.b, A = a / R, P = period(a, SUN);
      const depth = overlap(b, k), hit = b < 1 + k;
      const duration = hit ? P / PI * asin(sqrt(((1 + k) ** 2 - b * b) / (A * A - b * b))) : 0;
      const span = asin(1.52 * (1 + k) / A), windowTime = P * span / PI;
      const t = fraction(u.time / 9 + .48);
      const position = f => {
        const angle = (2 * f - 1) * span;
        return [A * sin(angle), b * cos(angle)];
      };
      const x = p.w / 2, size = min(77, (p.w - 20) / (3.04 * (1 + k) + 2 * k), 176 / (max(1, b + k) + max(1, k)));
      const y = 39 + (176 + size * (max(1, b + k) - max(1, k))) / 2;
      const screen = f => { const [X, Y] = position(f); return [x + X * size, y - Y * size]; };
      // Keep the same y scale for a grazing event as for a central one.
      const full = min(k * k, 1), ppm = full < .001, factor = ppm ? 1e6 : 100;
      const bound = [.00002,.0001,.0005,.002,.005,.02,.1,.5,1].find(z => z >= full);
      u.show(num(depth * 100) + "%", num(depth * 1e6, 5) + " ppm", num(duration / 3600) + " h",
        num(100 / A) + "%", num(P / DAY, 5) + " d");
      u.note("Area ratio k² = " + num(k * k * 100) + "%. Including grazing, chance = (R★ + Rₚ)/a = " +
        num((1 + k) * 100 / A) + "%.|面积比为 " + num(k * k * 100) + "%，计入擦边时的凌星概率为 " + num((1 + k) * 100 / A) + "%。");
      p.text(!hit ? "Miss 未凌星" : b > abs(1 - k) ? "Grazing 擦边凌星" : k > 1 ? "Full eclipse 全食" : "Transit 凌星",
        14, 18, dark, "left", 13, true);
      p.text("i = " + num(acos(b / A) / RAD, 5) + "°", p.w - 14, 18, muted, "right");
      p.circle(x, y, size, gold, warm, 1);
      p.path(sample(80, screen), muted, 1.3, null, true);
      p.line(x, y, x, y - b * size, dark, 1.2);
      if (b * size > 20) p.text("b", x + 9, y - b * size / 2, dark);
      p.circle(...screen(t), k * size, dark);
      const hours = num(windowTime / 7200, 3) + " h";
      // Negative loss keeps the light curve oriented like brightness. Keep a
      // finite scale on a miss, even when the planet is very small.
      plot(p, 0, 225, p.w, 170, {title: "Light change 亮度变化 (" + (ppm ? "ppm" : "%") + ")",
        lo: -bound * factor, hi: 0, t, labels: ["−" + hours, "Time 时间", "+" + hours],
        fn: f => -factor * overlap(hypot(...position(f)), k)});
    };
  }

  // Sky is XY. +Z points to the observer. A projected north-pointing
  // axis has azimuth zero. Positive azimuth turns towards screen right.
  const normal = (i, az) => [sin(i) * sin(az), sin(i) * cos(az), cos(i)];
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const between = (a, b) => acos(clamp(dot(a, b), -1, 1));
  function angles(u, mode) {
    const v = u.v, spin = mode === 1, pair = mode === 2;
    u.height = splitHeight(330);
    const degrees = x => num(x, 4) + "°";
    if (mode === 0) {
      u.range("i", "Orbital inclination i|轨道倾角", 0, 90, 60, degrees, 1);
      u.metrics("Inclination i|轨道倾角", "Apparent axis ratio|投影轴比", "Viewing angle|观察方向");
      u.lesson("Set i to 90° and look along the orbit.|把 i 调到 90°，沿轨道平面看。",
        "cos i = n · z &nbsp; · &nbsp; minor / major axis = |cos i|",
        ["n is the orbit’s unit normal, z the line of sight. Their angle equals the tilt between the orbit and the sky plane. The spin is aligned here.|n 为轨道单位法向量，z 为视线。两者夹角等于轨道面与天球面的夹角。这里自转轴与轨道轴重合。"],
        "The archive gives this inclination. At 0° we look face-on, at 90° edge-on, where a transit is possible.|星表记录的是这个倾角。0° 时正面看轨道，90° 时侧面看，可能发生凌星。");
    } else if (spin) {
      u.range("j", "Stellar spin inclination i★|自转轴倾角", 1, 179, 35, degrees, 1);
      u.range("lambda", "Projected obliquity λ|投影自转轨道夹角", -180, 180, 30, degrees, 1);
      u.metrics("True obliquity ψ|真实夹角", "Sky angle λ|投影夹角", "Orbit i|轨道倾角");
      u.lesson("Keep λ fixed and tilt the star’s spin axis.|固定 λ，改变恒星自转轴的倾角。",
        "cos ψ = cos i★ cos i + sin i★ sin i cos λ",
        ["ψ compares the spin and orbit axes in 3D. λ is the signed angle between their projected directions, drawn at fixed length on the sky. Here i = 89° and i★ is measured from the line of sight.|ψ 是自转轴与轨道轴的空间夹角，λ 是投影方向的有向夹角，天球面上用定长箭头表示方向。轨道倾角固定为 89°，i★ 从视线量起。"],
        "The same measured λ can fit many true spin–orbit angles ψ.|同一个测得的投影角 λ 可以对应许多真实的自转轨道夹角 ψ。");
    } else {
      u.range("i1", "Inclination i₁|轨道倾角一", 0, 180, 89, degrees, 1);
      u.range("i2", "Inclination i₂|轨道倾角二", 0, 180, 89, degrees, 1);
      u.range("node", "Node difference ΔΩ|升交点经度差", 0, 180, 60, degrees, 1);
      u.metrics("Mutual angle Φ|互倾角", "First orbit|第一条轨道", "Second orbit|第二条轨道");
      u.lesson("Keep both inclinations at 89°. Turn the second orbit.|两个倾角均保持 89°，转动第二条轨道。",
        "cos Φ = cos i₁ cos i₂ + sin i₁ sin i₂ cos ΔΩ",
        ["Φ is the angle between the two orbit axes. ΔΩ turns one line of nodes against the other on the sky. A node is where an orbit crosses the sky plane.|Φ 为两个轨道轴的夹角。轨道与天球面的交点叫交点，ΔΩ 表示两条交点线在天球面上的方位差。"],
        "The archive lists each orbit’s inclination to the sky. Even two 89° orbits can have a large mutual tilt.|星表记录的是各轨道相对天球面的倾角。两个 89° 的轨道也能有很大的互倾角。");
    }
    u.draw = p => {
      const i = (pair ? v.i1 : spin ? 89 : v.i) * RAD;
      const j = (pair ? v.i2 : spin ? v.j : v.i) * RAD;
      const az = (pair ? v.node : spin ? v.lambda : 0) * RAD;
      const n = normal(i, 0), m = normal(j, az), z = [0, 0, 1];
      const theta = mode ? between(n, m) : i;
      if (pair) u.show(degrees(theta / RAD), degrees(v.i1), degrees(v.i2));
      else if (spin) u.show(degrees(theta / RAD), degrees(v.lambda), "89°");
      else u.show(degrees(v.i), num(abs(cos(i)) < 1e-10 ? 0 : abs(cos(i))), v.i === 90 ? "Edge-on 侧视" : v.i === 0 ? "Face-on 正视" : "Tilted 倾斜");
      function view(w, h, front) {
        const x = w / 2, y = 155, r = min(99, w / 3.1);
        // Orthonormal screen basis. The right panel looks down +Z towards the star.
        const right = front ? [1, 0, 0] : [.8, 0, .6];
        const up = front ? [0, 1, 0] : [.36, .8, -.48];
        const proj = (a, scale = 1) => [x + r * scale * dot(a, right), y - r * scale * dot(a, up)];
        const plane = [[-1,-1,0], [1,-1,0], [1,1,0], [-1,1,0], [-1,-1,0]];
        p.path(plane.map(a => proj(a, 1.02)), "#b6cbe0", 1, "#e9f1fa");
        p.text(front ? "Sky plane 天球面" : "3D  ·  Sky plane 天球面", x, 18, dark, "center", 13, true);
        function axis(a, color, scale, dashed) {
          const end = proj(a, scale);
          p.line(...proj(a, -scale * .7), x, y, color, 1, true);
          if (dashed) p.line(x, y, ...end, color, 2, true);
          else p.arrow(x, y, ...end, color, 2.7);
        }
        function orbit(inc, omega, size, color) {
          // Rotate a circular orbit about its line of nodes.
          const at = t => proj([cos(omega) * cos(t) + sin(omega) * cos(inc) * sin(t),
            -sin(omega) * cos(t) + cos(omega) * cos(inc) * sin(t), -sin(inc) * sin(t)], size);
          p.path(sample(72, at, 0, PI), color, 1.7, null, true);
          p.path(sample(72, at, PI, TAU), color, 2.2);
          p.planet(...at(5.6), color, 5.5);
        }
        if (!front) {
          axis(z, dark, 1.45);
          const end = proj(z, 1.45);
          p.text("z", end[0] + 8, end[1] + 4, dark, "center", 14, true);
        }
        orbit(i, 0, pair ? .69 : .94, blue);
        if (pair) orbit(j, az, 1, purple);
        // In the mutual and i views the spin is aligned with the inner orbit.
        axis(n, blue, 1.08);
        axis(spin && front ? normal(PI / 2, az) : spin ? m : n, warm, .76, !spin);
        if (pair) axis(m, purple, 1.08);
        if (!front && theta > .001 && theta < PI - .001) {
          const a = mode ? n : z, b = mode ? m : n;
          p.path(sample(50, t => proj(a.map((q, k) =>
            (sin(theta - t) * q + sin(t) * b[k]) / sin(theta)), .4), 0, theta), dark, 2.2);
        }
        if (front && spin) p.path(sample(60, t => proj([sin(t), cos(t), 0], .32), 0, az), dark, 2);
        p.star(x, y, 8);
        p.text(front ? "z ⊙ Line of sight 视线朝外" : "z → Observer 沿视线指向观测者", x, h - 47, dark);
        p.text(front && spin ? "λ = " + degrees(v.lambda) : front ? "View from Earth 从地球看" :
          (pair ? "Φ" : spin ? "ψ" : "i") + " = " + degrees(theta / RAD), x, h - 21, dark, "center", 14, true);
      }
      split(p, (w,h) => view(w,h,false), (w,h) => view(w,h,true));
      u.note(pair ? "Blue = orbit 1, purple = orbit 2. The gold spin axis follows orbit 1.|蓝色为轨道一，紫色为轨道二。金色自转轴与第一轨道轴重合。" :
        "Blue = orbit and axis n. Gold = stellar spin axis. Pale blue = sky plane.|蓝色为轨道及其轴，金色为恒星自转轴，浅蓝色为天球面。");
    };
  }

  // Point-source binary lens in units of the host's angular Einstein radius.
  // For this particular wide, non-caustic track there are three images.
  // Newton iteration starts near the host's two images and the planet.
  function magnification(x, y, q, s) {
    const u = hypot(x, y), k = sqrt(1 + 4 / (u * u));
    const dx = x - s + 1 / s, d2 = dx * dx + y * y;
    const starts = [[x * (1 + k) / 2, y * (1 + k) / 2], [x * (1 - k) / 2, y * (1 - k) / 2],
      [s - q * dx / d2, -q * y / d2]];
    const images = [];
    function solve(X, Y) {
      for (let i = 0; i < 36; i++) {
        const D = X - s, r = 1 / (X * X + Y * Y), h = 1 / (D * D + Y * Y);
        const fx = X - X * r - q * D * h - x, fy = Y - Y * r - q * Y * h - y;
        const g = (X * X - Y * Y) * r * r + q * (D * D - Y * Y) * h * h;
        const b = 2 * Y * (X * r * r + q * D * h * h);
        const det = 1 - g * g - b * b;
        if (abs(fx) + abs(fy) < 1e-10) {
          if (images.every(a => hypot(X - a[0], Y - a[1]) > 1e-7)) images.push([X, Y, 1 / abs(det)]);
          return;
        }
        X -= ((1 - g) * fx - b * fy) / det;
        Y -= ((1 + g) * fy - b * fx) / det;
      }
    }
    starts.forEach(a => solve(...a));
    for (let j = 0; images.length < 3 && j < 48; j++) {
      const r = (.25 + Math.floor(j / 12) * .5) * sqrt(q);
      solve(s + r * cos(j * PI / 6), r * sin(j * PI / 6));
    }
    return images.reduce((sum, a) => sum + a[2], 0);
  }

  function lens(u) {
    u.moving = true;
    u.height = splitHeight(260);
    u.range("q", "Planet / star mass ratio q|行星与恒星质量比", .0001, .006, .005, "", .0001);
    u.metrics("Magnification A|放大率", "Projected gap s|投影间距", "Mass ratio q|质量比");
    u.lesson("Reduce the planet’s mass. Watch the short second peak.|减小行星质量，观察短暂的第二个峰。",
      "q = m/M★ &nbsp; · &nbsp; y = x − x/|x|² − q(x−s)/|x−s|² &nbsp; · &nbsp; A = Σ 1/|det(∂y/∂x)|",
      ["A foreground star and planet bend light from a background point source. x and y are image and source positions relative to the lens star. s points to its planet.|前景恒星和行星弯曲背景点光源的光线。x 和 y 是像和光源相对透镜恒星的位置，s 指向行星。",
        "Lengths use the star’s Einstein radius θᴱ. Add the area magnifications of all images using the Jacobian determinant. One crossing time tᴱ covers θᴱ.|以恒星爱因斯坦角半径为单位。用雅可比行列式计算各像的面积放大率并求和。tᴱ 为移动一个角半径所需时间。"],
      "Gives mass ratio and sky-projected separation / Usually does not give period or radius.|可得质量比和天球面投影间距，通常得不到周期或半径。");
    const s = 1.8, slope = (.055 - .32) / (s - 1 / s);
    const source = t => { const x = 4 * t - 1.7; return [x, .32 + slope * x]; };
    u.draw = p => {
      const t = fraction(u.time / 14 + .39), q = u.v.q;
      const mag = f => magnification(...source(f), q, s);
      u.show(num(mag(t)) + "×", "1.8 θᴱ", num(q));
      split(p, (w, h) => {
        const R = (w - 44) / 6.1, x = 22 + 2.4 * R, y = h / 2;
        const [dx, dy] = source(t), X = x - dx * R, Y = y + dy * R;
        p.text("● Source 背景光源", w / 2, 22, purple, "center", 13, true);
        p.text("● Lens 透镜恒星   +   ● Planet 行星", w / 2, h - 20, dark, "center", 13, true);
        p.arrow(w - 25, 60, 25, 60 - slope * (w - 50), muted, 1.4);
        p.line(X, Y, X + s * R, Y, muted, 1.2, true);
        p.star(X, Y, 8);
        p.planet(X + s * R, Y, blue, 5.5);
        p.planet(x, y, purple, 4 * sqrt(mag(t)));
      }, (w, h) => {
        const span = num(4 * hypot(1, slope), 3);
        plot(p, 0, 0, w, h, {lo: 1, hi: 3.5, title: "Magnification 放大率 (×)", ticks: [1, 2, 3],
          labels: ["0", "Time 时间", span + " tᴱ"], t, fn: mag});
      });
    };
  }

  const pcNote = "d is distance in parsecs (pc). At 1 pc, 1 AU spans 1 arcsecond (″) or 10⁶ microarcseconds (μas).|d 是距离，单位为秒差距。在一秒差距处，1 天文单位张角约一角秒，等于一百万微角秒。";
  const radiansToArcsec = 648000 / PI;
  function imaging(u) {
    u.moving = true;
    u.height = () => 294;
    u.range("a", "Orbit radius a|轨道半径", 5, 80, 30, "AU", 1);
    u.range("d", "Distance d|距离", 5, 50, 20, "pc", 1);
    let masked = true;
    const toggle = u.action("Uncover the star|移开遮光板", () => {
      masked = !masked;
      toggle.innerHTML = words(masked ? "Uncover the star|移开遮光板" : "Block the star|遮住恒星");
      u.refresh();
    });
    u.metrics("Projected gap ρ|投影间距", "Angular gap θ|角距离", "Brightness ratio|亮度比");
    u.lesson("Move the system farther away. When does the planet disappear?|把系统推远，行星何时消失？",
      "ρ = a √(cos² f + cos² i sin² f) &nbsp; · &nbsp; θ ≈ ρ/d",
      ["Circular orbit, phase f, inclination i = 65°. A coronagraph masks 0.35″. The illustration hides the planet in unblocked glare and enhances it after masking.|圆轨道，相位 f，倾角 65°。日冕仪遮住中心 0.35 角秒。示意图中强光淹没行星，遮光后增强行星亮度。",
        pcNote, "The planet emits 10⁻⁵ of the star’s light in this example. Estimating mass requires age and a cooling model.|例中行星亮度是恒星的十万分之一。推算质量需要年龄和冷却模型。"],
      "Gives projected separation and brightness / Does not give a direct mass.|可得投影间距和亮度，无法直接测得质量。");
    u.draw = p => {
      const f = TAU * (u.time / 18 + .08), a = u.v.a * AU, d = u.v.d * PC;
      const X = a * cos(f), Y = a * sin(f) * cos(65 * RAD), rho = hypot(X, Y);
      const angle = rho / d * radiansToArcsec, seen = masked && angle > .35;
      u.show(num(rho / AU) + " AU", num(angle) + "″", seen ? "0.00001" : "Hidden 被遮挡");
      const x = p.w / 2, y = p.h / 2, c = p.c;
      const radius = min(x - 22, 220), scale = radius / max(2.5, u.v.a / u.v.d);
      const toPx = radiansToArcsec * scale / d;
      c.fillStyle = "#142236";
      c.fillRect(0, 0, p.w, p.h);
      p.text(masked ? "Coronagraph on 已遮光" : "Star glare 恒星眩光", 15, 20, "white", "left", 13, true);
      if (masked) {
        p.circle(x, y, .35 * scale, "#060d17", "#98b2cf", 1);
        if (seen) p.circle(x + X * toPx, y - Y * toPx, 4.5, gold);
      } else {
        const halo = c.createRadialGradient(x, y, 8, x, y, radius * 1.2);
        halo.addColorStop(0, "#fffef5");
        halo.addColorStop(.25, "#f9dc9cbe");
        halo.addColorStop(1, "#f9dc9c00");
        p.circle(x, y, radius * 1.2, halo);
      }
      const bar = scale > 20 ? 1 : 5;
      p.line(16, p.h - 20, 16 + bar * scale, p.h - 20, "white", 2);
      p.text(bar + "″", 24 + bar * scale, p.h - 20, "white", "left");
    };
  }

  function astrometry(u) {
    u.moving = true;
    u.height = () => 270;
    u.range("d", "Distance d|距离", 5, 100, 10, "pc", 1);
    u.range("m", "Planet mass m|行星质量", .1, 5, 1, "M_Jup", .1);
    u.range("i", "Inclination i|轨道倾角", 0, 90, 40, x => x + "°", 1);
    u.metrics("Angular radius α|角半径", "Star’s orbit a★|恒星轨道半径", "Minor semi-axis|投影半短轴");
    u.lesson("Move the star twice as far away. Watch its wobble shrink.|把恒星移到两倍远，看摆动幅度如何变化。",
      "a★ = a m / (M★ + m) &nbsp; · &nbsp; α ≈ a★ / d &nbsp; · &nbsp; minor semi-axis = α |cos i|",
      ["A circular orbit with separation a = 5.2 AU, star mass M★ = 1 M☉ and planet mass m in Jupiter masses. The cross marks the centre of mass. The scale bar adjusts with the wobble.|圆轨道间距为 5.2 天文单位，恒星为一个太阳质量，行星质量以木星为单位。十字为质心。比例尺随摆幅调整。", pcNote],
      "Gives sky motion and inclination, hence mass with a full orbit, distance and stellar mass / Does not give radius.|可测天球面运动和倾角。已知完整轨道、距离与恒星质量可推算行星质量，无法测得半径。");
    u.draw = p => {
      const m = u.v.m * JUP, a = 5.2 * AU * m / (SUN + m), d = u.v.d * PC;
      const alpha = a / d * radiansToArcsec * 1e6, b = u.v.i === 90 ? 0 : cos(u.v.i * RAD);
      const x = p.w / 2, y = 137, unit = 250 + alpha;
      const R = 92 * alpha / unit;
      const point = f => [x + R * cos(f), y - R * b * sin(f)];
      u.show(num(alpha) + " μas", num(a / AU) + " AU", num(alpha * b) + " μas");
      p.text("Sky position 天球面位置", x, 18, dark, "center", 13, true);
      p.path(sample(160, point, 0, TAU), blue, 1.7, null, true);
      p.line(x - 5, y, x + 5, y, dark, 2);
      p.line(x, y - 5, x, y + 5, dark, 2);
      p.star(...point(TAU * (u.time / 9 + .08)), 6);
      p.line(x - 46, 241, x + 46, 241, muted, 2);
      p.text(num(unit) + " μas", x, 257);
    };
  }

  // Circular initial relative velocities. Compose three velocity Verlet
  // steps for fourth-order accuracy. Interpolate front crossings with a cubic
  // (observer on +X). Fit epoch and period by least squares before plotting O-C.
  function transits(outerMass, steps = 640) {
    const masses = [SUN, 5 * EARTH, outerMass], P = 10 * DAY, dt = P / steps;
    const r = [0], x = [0], y = [0], vx = [0], vy = [0];
    const ax = [], ay = [], events = [0], points = [];
    for (let j = 1; j <= 2; j++) {
      const T = j === 1 ? P : 21 * DAY, f = j === 1 ? 0 : PI / 2;
      r[j] = Math.cbrt(G * (SUN + masses[j]) * (T / TAU) ** 2);
      x[j] = r[j] * cos(f);
      y[j] = r[j] * sin(f);
      vx[j] = -TAU * y[j] / T;
      vy[j] = TAU * x[j] / T;
    }
    function gravity() {
      for (let j = 0; j < 3; j++) ax[j] = ay[j] = 0;
      for (let j = 0; j < 2; j++) {
        for (let k = j + 1; k < 3; k++) {
          const dx = x[k] - x[j], dy = y[k] - y[j];
          const g = G / (dx * dx + dy * dy) ** 1.5;
          ax[j] += dx * g * masses[k];
          ay[j] += dy * g * masses[k];
          ax[k] -= dx * g * masses[j];
          ay[k] -= dy * g * masses[j];
        }
      }
    }
    function verlet(h) {
      for (let j = 0; j < 3; j++) {
        vx[j] += ax[j] * h / 2;
        vy[j] += ay[j] * h / 2;
        x[j] += vx[j] * h;
        y[j] += vy[j] * h;
      }
      gravity();
      for (let j = 0; j < 3; j++) {
        vx[j] += ax[j] * h / 2;
        vy[j] += ay[j] * h / 2;
      }
    }
    const w = 1 / (2 - Math.cbrt(2));
    gravity();
    for (let step = 0; step <= 26 * steps; step++) {
      const Y = y[1] - y[0], slope = (vy[1] - vy[0]) * dt;
      points.push([x[1] - x[0], Y, x[2] - x[0], y[2] - y[0]]);
      verlet(w * dt);
      verlet((1 - 2 * w) * dt);
      verlet(w * dt);
      const next = y[1] - y[0];
      if (Y < 0 && next >= 0 && x[1] > x[0]) {
        const endSlope = (vy[1] - vy[0]) * dt;
        let low = 0, high = 1;
        for (let k = 0; k < 36; k++) {
          const f = (low + high) / 2, g = 1 - f;
          const offset = g*g*((1+2*f)*Y + f*slope) + f*f*((1+2*g)*next - g*endSlope);
          if (offset < 0) low = f;
          else high = f;
        }
        events.push(dt * (step + high));
      }
      if (events.length === 26) break;
    }
    const n = events.length, mid = (n - 1) / 2;
    const mean = events.reduce((s, t) => s + t, 0) / n;
    const fit = events.reduce((s, t, i) => s + t * (i - mid), 0) / (n * (n * n - 1) / 12);
    const residuals = events.map((t, i) => t - mean - fit * (i - mid));
    return {r, events, points, dt, residuals, fit};
  }
  function timing(u) {
    u.moving = true;
    u.height = splitHeight(267);
    u.range("m", "Outer planet mass|外行星质量", 1, 100, 35, "M⊕", 1);
    u.metrics("Early / late O−C|早到或迟到", "Transit number|凌星序号", "Fitted period|拟合周期", "Peak to peak|峰峰值");
    u.lesson("Increase the outer planet’s pull. Track the inner planet’s arrivals.|增加外行星的引力，观察内行星的凌星时刻。",
      "O − C = tₙ − (t₀ + nP) &nbsp; · &nbsp; F = Gm₁m₂ / r²",
      ["O is the observed transit time tₙ. C uses fitted start t₀ and period P, counting from n = 0. Negative means early. The dotted line joins individual events.|O 为观测时刻，C 由拟合起点和周期预测，从第 0 次计数。负值为早到，虚线连接各次凌星。",
        "Newtonian gravity between each pair of masses m₁, m₂ at separation r, with constant G. Initial periods 10 and 21 days, inner mass 5 Earths, star 1 Sun.|三体间逐对按牛顿引力定律计算，G 是引力常数，r 是间距。初始周期为 10 和 21 天，内行星为五个地球质量，恒星为一个太阳质量。"],
      "Gives mass constraints from transit timing variations without radial velocities / Does not give radius from timing alone.|凌星时间变化可约束质量，无需视向速度。仅凭时刻无法测得半径。");
    let data;
    u.changed = () => { data = transits(u.v.m * EARTH); };
    u.draw = p => {
      const {events, points, r, residuals, dt, fit} = data;
      const t = fraction(u.time / 30 + .26) * events[events.length - 1];
      let n = 0;
      while (n + 1 < events.length && t >= events[n + 1]) n++;
      const pos = points[min(points.length - 1, Math.round(t / dt))];
      const lo = min(...residuals), hi = max(...residuals);
      u.show((residuals[n] > 0 ? "+" : "") + num(residuals[n] / 60, 3) + " min", String(n),
        num(fit / DAY, 6) + " d", num((hi - lo) / 60) + " min");
      split(p, (w, h) => {
        const x = w / 2, y = h / 2, scale = 91 / r[2];
        p.text("Inner 内行星  ·  Outer 外行星", x, 19, dark, "center", 13, true);
        p.arrow(x, y, x + 116, y, muted, 1.6);
        p.text("→ Observer 观测者", x, h - 17);
        p.star(x, y);
        p.line(x + pos[0] * scale, y - pos[1] * scale, x + pos[2] * scale, y - pos[3] * scale, muted, 1, true);
        [0, 2].forEach(j => {
          p.circle(x, y, scale * r[1 + j / 2], null, "#bacadb", 1);
          p.planet(x + pos[j] * scale, y - pos[j + 1] * scale, j ? purple : blue, j ? 8 : 6);
        });
      }, (w, h) => {
        const bound = 24;
        const {X, Y} = plot(p, 0, 0, w, h, {lo: -bound, hi: bound, title: "O−C 时间偏差 (min 分钟)",
          labels: ["0", "Transit 凌星序号", "25"]});
        const dots = residuals.map((val, i) => [X(i / (events.length - 1)), Y(val / 60)]);
        p.path(dots, "#9db0c9", 1.4, null, true);
        dots.forEach((a, j) => p.circle(...a, j === n ? 5 : 2.9, j <= n ? blue : "white", blue, 1));
      });
    };
  }

  function hill(u) {
    const v = u.v;
    u.height = () => 329;
    u.range("m1", "Inner mass m₁ · log|内行星质量 · 对数", .1, 1000, solar[4][4], "M⊕", "log");
    u.range("m2", "Outer mass m₂ · log|外行星质量 · 对数", .1, 1000, solar[5][4], "M⊕", "log");
    u.range("a1", "Inner distance a₁|内轨道距离", .1, 19.95, solar[4][1], "AU", "any");
    u.range("a2", "Outer distance a₂|外轨道距离", .15, 20, solar[5][1], "AU", "any");
    starMass(u);
    u.changed = key => {
      if (key === "a1") v.a1 = min(v.a1, v.a2 - .05);
      if (key === "a2") v.a2 = max(v.a2, v.a1 + .05);
    };
    u.action("Jupiter and Saturn|木星与土星", () => {
      Object.assign(v, {a1: solar[4][1], a2: solar[5][1], m1: solar[4][4], m2: solar[5][4], M: 1});
      u.refresh();
    });
    u.metrics("Spacing Δ|间距", "Gap a₂ − a₁|轨道差", "Mutual Rₕ|相互希尔半径", "Inner R₁|内希尔半径", "Outer R₂|外希尔半径");
    u.lesson("Bring the orbits closer. How many mutual Hill radii fit?|拉近轨道，间隔还能容下几个相互希尔半径？",
      "Rⱼ ≈ aⱼ ∛[mⱼ/(3M★)] &nbsp; · &nbsp; Rₕ = ½(a₁ + a₂) ∛[(m₁ + m₂)/(3M★)] &nbsp; · &nbsp; Δ = (a₂ − a₁)/Rₕ",
      ["Each circle shows a Hill sphere in cross section, where a planet’s gravity can hold satellites against stellar tides. The gap and circles use the same scale.|圆为希尔球截面，行星引力可在此抵抗恒星潮汐，留住卫星。间距与圆半径等比例。",
        "j = 1, 2 labels the inner and outer circular orbits. m is in Earth masses M⊕, M★ in solar masses M☉. AU is the Earth–Sun distance.|下标 1、2 分别指内外圆轨道。行星质量用地球质量，恒星质量用太阳质量，天文单位为日地距离。"],
      "Small Δ means stronger mutual disturbances. Spacing alone cannot prove stability.|Δ 越小，行星相互扰动越强。仅凭间距不能判定稳定性。");
    u.draw = p => {
      const a = v.a1 * AU, b = v.a2 * AU, m = v.m1 * EARTH, n = v.m2 * EARTH, M = v.M * SUN;
      const R = a * Math.cbrt(m / (3 * M)), S = b * Math.cbrt(n / (3 * M));
      const H = (a + b) * .5 * Math.cbrt((m + n) / (3 * M)), gap = b - a;
      const au = value => num(value / AU) + " AU";
      u.show(num(gap / H) + " Rₕ", au(gap), au(H), au(R), au(S));
      const w = p.w, x = w / 2, y = 184, overview = (w - 62) / b;
      p.text("Orbital distances 轨道距离 (AU)", 14, 18, dark, "left", 13, true);
      p.line(31, 48, w - 31, 48, muted, 1.3);
      p.star(31, 48);
      p.planet(31 + a * overview, 48);
      p.planet(w - 31, 48, purple);
      p.line(14, 73, w - 14, 73);
      const scale = min((w - 50) / (gap + R + S), 72 / max(R, S, H / 2));
      const X = x - (gap + S - R) * scale / 2, Y = X + gap * scale;
      p.text("1  Inner 内行星", 16, 93, blue, "left", 13, true);
      p.text("2  Outer 外行星", w - 16, 93, purple, "right", 13, true);
      p.circle(X, y, R * scale, "#1b64be20", blue, 1.5);
      p.circle(Y, y, S * scale, "#7548a41f", purple, 1.5);
      p.line(X, y, X, 268, muted, 1, true);
      p.line(Y, y, Y, 268, muted, 1, true);
      p.line(X, 268, Y, 268, dark, 2);
      p.planet(X, y, blue, min(5, R * scale * .4));
      p.planet(Y, y, purple, min(5, S * scale * .4));
      const half = H * scale / 2;
      p.line(x - half, 292, x + half, 292, warm, 3);
      p.line(x - half, 287, x - half, 297, warm, 1.5);
      p.line(x + half, 287, x + half, 297, warm, 1.5);
      p.text("1 Rₕ = " + au(H), x, 312, warm, "center", 13, true);
    };
  }

  // Continuous power laws through illustrative (radius, mass) anchors in
  // Earth units. Interchanging the columns gives the exact inverse.
  const anchors = [[.3,.05], [1,1], [1.6,4.096], [6,4.096 * (6 / 1.6) ** 1.5], [25,5000]];
  function sizeMap(value, column) {
    const index = anchors.findIndex(a => a[column] >= value);
    const i = index < 0 ? anchors.length - 1 : max(1, index);
    const a = anchors[i - 1], b = anchors[i];
    return logValue(logPos(value, a[column], b[column]), a[1 - column], b[1 - column]);
  }
  function sizes(u) {
    const v = u.v;
    const axisWidth = w => w >= 760 ? w - min(320, w * .31) : w;
    u.height = w => w >= 760 ? 394 : 642;
    u.range("r", "Radius R|半径", .3, 25, 2.5, "R⊕", "any");
    u.range("m", "Mass m · log|质量 · 对数", .05, 5000, 8, "M⊕", "log");
    u.metrics("Radius tag|半径标签", "Radius group|半径分组", "Mass tag|质量标签", "Mass group|质量分组");
    u.lesson("Drag the outlined planet on either log scale.|在任一对数轴上拖动带圈的行星。",
      "m = m₀ (R/R₀)ᵝ &nbsp; · &nbsp; β = ln(m₁/m₀) / ln(R₁/R₀)",
      ["A rough average only. Join successive (R⊕, M⊕) pairs by power laws, using endpoints 0 and 1 in the formula.|仅为粗略平均。用分段幂律连接下列地球半径与地球质量数值对，公式下标 0、1 表示每段的两个端点。",
        "(0.3, 0.05) · (1, 1) · (1.6, 4.096) · (6, 4.096 × (6/1.6)<sup>1.5</sup>) · (25, 5000)",
        "S small, L large. T and V subdivide small radii, N and G subdivide large planets. Each boundary belongs to the upper bin.|S 小，L 大。T、V 细分小半径，N、G 细分大行星。等于边界时归入较大一组。"],
      "At 2.5 Earth radii this planet is L by radius but typically S by mass, about 8 Earth masses.|半径为地球的 2.5 倍时，按半径归 L，典型质量约为地球的 8 倍，按质量归 S。");
    const axes = [
      {key: "r", edges: [.3,1.6,2,6,25], tags: ["T","V","N","G"], split: 2, y: 101, column: 3, title: "Radius 半径 (R⊕)"},
      {key: "m", edges: [.05,10,50,5000], tags: ["S","N","G"], split: 10, y: 293, column: 4, title: "Mass 质量 (M⊕)"}
    ];
    // log and exp can round an exact boundary a few ulps to either side.
    function snap(a) {
      const edge = a.edges.find(b => abs(v[a.key] / b - 1) < 1e-12);
      if (edge) v[a.key] = edge;
    }
    u.changed = key => {
      if (key === "m") {
        snap(axes[1]);
        v.r = sizeMap(v.m, 1);
        snap(axes[0]);
      } else {
        snap(axes[0]);
        v.m = sizeMap(v.r, 0);
        snap(axes[1]);
      }
    };
    function tag(a) { return a.tags[a.edges.slice(1,-1).filter(b => v[a.key] >= b).length]; }
    const group = a => v[a.key] < a.split ? "S" : "L";
    const xPos = (w, a, val) => 25 + (w - 50) * logPos(val, a.edges[0], a.edges[a.edges.length - 1]);
    let dragging;
    const canvas = u.canvas;
    canvas.classList.add("ba-drag");
    function move(e) {
      if (!dragging) return;
      const a = dragging, rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, end = a.edges[a.edges.length - 1], w = axisWidth(rect.width);
      const snap = a.edges.find(b => abs(xPos(w, a, b) - x) < 3);
      v[a.key] = snap || logValue((x - 25) / (w - 50), a.edges[0], end);
      u.refresh(a.key);
    }
    canvas.addEventListener("pointerdown", e => {
      const y = e.clientY - canvas.getBoundingClientRect().top;
      if (e.clientX - canvas.getBoundingClientRect().left > axisWidth(canvas.clientWidth)) return;
      dragging = axes.find(a => abs(y - a.y) < 68);
      if (dragging) { canvas.setPointerCapture(e.pointerId); move(e); }
    });
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("lostpointercapture", () => { dragging = null; });
    u.draw = p => {
      const c = p.c, w = axisWidth(p.w);
      u.show(tag(axes[0]) + " · " + num(v.r) + " R⊕", group(axes[0]), tag(axes[1]) + " · " + num(v.m) + " M⊕", group(axes[1]));
      axes.forEach(a => {
        const y = a.y, X = val => xPos(w, a, val), end = a.edges[a.edges.length - 1];
        const cuts = [a.edges[0], a.split, end];
        p.text(a.title, 14, y - 82, dark, "left", 13, true);
        p.text(num(v[a.key], 5) + "  →  " + tag(a) + " / " + group(a), w - 14, y - 82, blue, "right", 13, true);
        ["S","L"].forEach((g, i) => {
          const x = X(cuts[i]), width = X(cuts[i + 1]) - x;
          c.fillStyle = i ? "#f4eafe" : sky;
          c.fillRect(x, y - 60, width, 22);
          p.text(g, x + width / 2, y - 49, i ? purple : blue, "center", 14, true);
        });
        a.tags.forEach((g, i) => {
          const x = X(a.edges[i]), width = X(a.edges[i + 1]) - x;
          p.text(g, x + width / 2, y - 20, dark, "center", 13, true);
        });
        a.edges.forEach(val => {
          const x = X(val);
          p.line(x, y - (val === a.split ? 61 : 34), x, y + 6, val === a.split ? dark : muted, val === a.split ? 2 : 1);
        });
        p.line(25, y, w - 25, y, muted, 1.5);
        // Keep the labels ordered and separate, even for Uranus and Neptune.
        const sorted = solar.slice().sort((s, t) => s[a.column] - t[a.column]);
        const step = min(72, (w - 12) / sorted.length);
        let previous = 6 - step / 2;
        sorted.forEach((s, j) => {
          const x = X(s[a.column]), names = s[0].split(" ");
          const tx = clamp(x, previous + step, w - 6 - (7.5 - j) * step);
          previous = tx;
          p.path([[x, y + 3], [x, y + 8], [tx, y + 45]], "#a1afc2", 1);
          p.circle(x, y, 4, dark, "white", 1);
          p.text(step < 48 ? names[0].slice(0, 2) : names[0], tx, y + 55, muted, "center", 12, false, step - 2);
          p.text(names[1], tx, y + 71, muted, "center", 12, false, step - 2);
        });
        // Clear the leaders immediately behind the boundary numbers.
        a.edges.forEach(val => {
          const tight = w < 500 && a.key === "r";
          const align = tight && val === 1.6 ? "right" : tight && val === 2 ? "left" : "center";
          const width = String(val).length * 7 + 3;
          c.fillStyle = paper;
          c.fillRect(X(val) - (align === "left" ? 0 : align === "right" ? width : width / 2), y + 10, width, 14);
          p.text(String(val), X(val), y + 17, dark, align, 12, true);
        });
        p.circle(X(v[a.key]), y, 9, "white", warm, 3);
        p.circle(X(v[a.key]), y, 4, warm);
      });
      // The linked marker follows the same piecewise power law both ways.
      const beside = w < p.w, x0 = beside ? w : 0, y0 = beside ? 0 : 394;
      const W = p.w - x0, center = x0 + W / 2;
      if (beside) p.line(x0, 12, x0, p.h - 12);
      else p.line(12, y0, w - 12, y0);
      p.text("Rough average 粗略平均", center, y0 + 20, dark, "center", 13, true);
      p.text("m (M⊕)", x0 + 18, y0 + 45, muted, "left", 12);
      const X = r => x0 + 44 + logPos(r, .3, 25) * (W - 66);
      const Y = m => p.h - 50 - logPos(m, .05, 5000) * (p.h - y0 - 115);
      [.05, 10, 50, 5000].forEach(m => {
        p.line(X(.3), Y(m), X(25), Y(m), m === 10 ? purple : grid, 1, m === 10);
        p.text(String(m), X(.3) - 5, Y(m), muted, "right", 12);
      });
      [.3, 2, 6, 25].forEach(r => {
        p.line(X(r), Y(.05), X(r), Y(5000), r === 2 ? blue : grid, 1, r === 2);
        p.text(String(r), X(r), p.h - 34, muted, "center", 12);
      });
      p.text("R (R⊕)", center, p.h - 14, muted, "center", 12);
      p.path(anchors.map(([r,m]) => [X(r),Y(m)]), dark, 2);
      p.planet(X(v.r), Y(v.m), warm, 6);
    };
  }

  const lessons = {
    kepler3: [["Kepler’s third law|开普勒第三定律", kepler]],
    ellipse: [["Eccentricity|偏心率", ellipse]],
    radial_velocity: [["Radial velocity|视向速度", radial]],
    transit: [["Transit|凌星", transit]],
    angles: [["Orbital inclination|轨道倾角", u => angles(u, 0)],
      ["Stellar obliquity|恒星自转轨道夹角", u => angles(u, 1)],
      ["Mutual inclination|互倾角", u => angles(u, 2)]],
    methods: [["Microlensing|引力微透镜", lens], ["Imaging|直接成像", imaging],
      ["Timing|凌星计时", timing], ["Astrometry|天体测量", astrometry]],
    hill: [["Hill radius|希尔半径", hill]],
    size_classes: [["Size classes|大小分类", sizes]]
  };
  window.BackgroundAnim = {mount, kinds: Object.keys(lessons)};
})();
