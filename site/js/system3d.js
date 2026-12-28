/*
 * System3D.mount(container, data, options) -> { setOption(key, value), destroy() }
 * Options: branch ("radius" | "mass"), scale ("log" | "linear"), details,
 * solar, playing and legend (booleans), speed (0.25 to 4). Requires the global
 * THREE r140 and THREE.OrbitControls. Each mount owns its scene, UI and clock.
 *
 * Reading the figure, in code:
 *   classify / describe     usable values, S/L, limits and text for the cards
 *   distanceScale / point   AU -> semimajor axis, then ellipse about one focus
 *   makeTrack               solid measured, dashed assumed, dotted projected
 *   radiusPx / massColour   sqrt(radius) and a fixed logarithmic mass ramp
 *   makeBody / makeStar     wire cages, minimum-mass rings, temperature and light
 *   advance                compressed period -> mean anomaly -> Kepler's equation
 *   layoutLabels            project bodies, reserve badges, then fit extra text
 */
(function () {
  "use strict";

  const TAU = 2 * Math.PI;
  const positive = n => Number.isFinite(n) && n > 0;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const number = n => Number.isFinite(n) ? String(+n.toPrecision(5)) : "—";
  const escape = text => String(text == null ? "" : text).replace(/[&<>"]/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const zh = text => ' <span class="zh" lang="zh-Hans">(' + text + ')</span>';
  const words = {
    measured: "measured", model_estimate: "model estimate", missing: "missing",
    upper_limit: "upper limit", lower_limit: "lower limit", true_mass: "true mass",
    minimum_mass: "minimum mass (M sin i)", fixed_at_zero: "fixed at zero",
    projected: "sky-projected separation", derived: "derived", reported: "reported"
  };
  const signs = { upper_limit: "≤", lower_limit: "≥", minimum_mass: "≥", model_estimate: "≈" };
  const palette = ["#6960ca", "#498fd5", "#3bbeb4", "#b4d97c", "#ffec79"];
  const temperatures = [2500, 3800, 5200, 6500, 10000, 20000];
  const starColours = ["#ff6335", "#ff9e59", "#ffd38d", "#fff4da", "#d2e5ff", "#99bdff"];

  // Interpolate the same sRGB swatches as the HTML key.
  function ramp(colours, index) {
    const i = clamp(Math.floor(index), 0, colours.length - 2);
    return new THREE.Color(colours[i]).lerp(new THREE.Color(colours[i + 1]), clamp(index - i, 0, 1));
  }

  function massColour(m) {
    return positive(m) ? ramp(palette, Math.log10(m) + 1) : new THREE.Color("#a6afbd");
  }

  function stellarColour(k) {
    if (!positive(k)) return new THREE.Color("#d6d9de");
    let i = 0;
    while (i < temperatures.length - 2 && k > temperatures[i + 1]) i++;
    return ramp(starColours, i + (k - temperatures[i]) / (temperatures[i + 1] - temperatures[i]));
  }

  // Body sizes use a separate, fixed screen scale even while zooming the orbits.
  function radiusPx(r) { return 8 * Math.sqrt(r); }
  function starPx(r) { return positive(r) ? 17 * Math.pow(r, 0.3) : 14; }

  function classify(p, branch, limits) {
    const value = branch === "radius" ? p.radius : p.mass;
    if (!value) return "?";
    const group = p.data[branch + "_group"];
    return ["S", "L", "?"].includes(group) ? group : value < limits[branch] ? "S" : "L";
  }

  function describe(data, solar) {
    const d = data;
    const radiusStatus = positive(d.radius_rearth) ? (solar ? "measured" : d.radius_status) : "missing";
    const massKind = positive(d.mass_mearth) ? (solar ? "true_mass" : d.mass_kind) : "missing";
    const radius = radiusStatus === "measured" ? d.radius_rearth : null;
    const mass = ["true_mass", "minimum_mass"].includes(massKind) ? d.mass_mearth : null;
    const placed = positive(d.a_au);
    const projected = placed && d.a_source === "projected";
    const measured = d.ecc_status === "measured" && d.eccentricity >= 0 &&
      d.eccentricity < 1 && Number.isFinite(d.eccentricity);
    const assumed = placed && !projected && !measured && !solar;
    const disputed = d.in_primary === false || d.in_primary === 0;
    const period = positive(d.period_days) ? number(d.period_days) + " d" : "missing";
    const distance = placed ? number(d.a_au) + " AU" + (solar ? "" : " · " + words[d.a_source]) : "missing";
    const discovery = [d.discovery_method, d.discovery_year].filter(Boolean).join(" · ") || "missing";
    const name = d.name || d.letter || "Planet";
    function reading(n, unit, status) {
      if (!status || status === "missing") return "missing";
      return (signs[status] || "") + (Number.isFinite(n) ? number(n) + unit + " · " : "") + words[status];
    }
    const rows = [
      ["Radius", reading(d.radius_rearth, " R⊕", radiusStatus)],
      ["Mass", reading(d.mass_mearth, " M⊕", massKind)],
      ["Distance", distance], ["Period", period]
    ];
    if (!solar) {
      rows.push(["Eccentricity", reading(d.eccentricity, "", d.ecc_status) +
        (assumed ? " · assumed circular" : "")], ["Discovery", discovery]);
    }
    // Always show exceptions next to the badge, even with details switched off.
    const notes = [];
    if (!radius) notes.push(radiusStatus === "missing" ? "R missing" :
      (signs[radiusStatus] || "") + number(d.radius_rearth) + " R⊕" +
      (radiusStatus === "model_estimate" ? " model" : " limit"));
    if (!mass) notes.push(massKind === "missing" ? "M missing" :
      signs[massKind] + number(d.mass_mearth) + " M⊕ limit");
    if (massKind === "minimum_mass") notes.push("≥" + number(mass) + " M⊕");
    if (projected) notes.push("projected");
    if (disputed) notes.push("disputed, not used");
    return {
      data: d, name, solar, radius, mass, placed, projected, assumed, disputed, rows, notes,
      minimum: massKind === "minimum_mass", e: measured && !projected ? d.eccentricity : 0,
      px: radius ? radiusPx(radius) : 10,
      cycle: placed && !projected && positive(d.period_days) ? 16 * Math.pow(d.period_days, 0.25) : 0
    };
  }

  // Give the innermost axis at least 20% of the outermost one on log plots.
  // Both systems always share the same zero point. Only semimajor axes are
  // transformed: rescaling the instantaneous vector would distort the ellipse.
  function distanceScale(planets, scale) {
    const axes = planets.map(p => p.data.a_au);
    const lo = axes.length ? Math.min(...axes) : 1;
    const hi = axes.length ? Math.max(...axes) : 1;
    const zero = lo / Math.max(2.5, Math.pow(hi / lo, 0.25));
    const map = scale === "linear" ? a => a / hi : a => Math.log(a / zero) / Math.log(hi / zero);
    const ticks = [];
    if (!axes.length) return { map, ticks, zero };
    for (let k = Math.floor(Math.log10(lo)) - 1; k <= Math.ceil(Math.log10(hi)); k++) {
      const multiples = hi / lo < 40 ? [1, 2, 5] : [1];
      for (const m of multiples) {
        const au = +(m * Math.pow(10, k)).toPrecision(4);
        if (map(au) >= 0.06 && map(au) <= 1.08) ticks.push(au);
      }
    }
    return { map, ticks, zero };
  }

  // E is the eccentric anomaly, measured from the common illustrative periapsis.
  function point(p, E, out) {
    const z = p.axis * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
    return out.set(p.axis * (Math.cos(E) - p.e), z * Math.sin(p.tilt), z * Math.cos(p.tilt));
  }

  function advance(p, dt) {
    if (p.cycle) p.phase = (p.phase + dt * TAU / p.cycle) % TAU;
    let E = p.e < 0.8 ? p.phase : Math.PI;
    for (let i = 0; p.e && i < 12; i++) {
      const step = (E - p.e * Math.sin(E) - p.phase) / (1 - p.e * Math.cos(E));
      E -= step;
      if (Math.abs(step) < 1e-8) break;
    }
    point(p, E, p.body.position);
  }

  function makeTrack(p) {
    const points = [];
    for (let i = 0; i <= 384; i++) points.push(point(p, TAU * i / 384, new THREE.Vector3()));
    const style = {
      color: p.guide ? 0x6e9bb9 : p.projected ? 0xe8bc88 : 0xa4c6e7,
      transparent: true, opacity: p.guide ? 0.25 : p.disputed ? 0.21 : 0.56, depthWrite: false
    };
    const dashed = p.projected || p.assumed || p.solar;
    const material = dashed ? new THREE.LineDashedMaterial(style) : new THREE.LineBasicMaterial(style);
    const track = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
    if (dashed) track.computeLineDistances();
    track.renderOrder = p.guide ? -3 : -2;
    track.userData = { colour: material.color.clone(), opacity: material.opacity };
    return track;
  }

  function makeBody(p, sphere) {
    const body = new THREE.Group();
    const colour = p.solar ? new THREE.Color("#c5d9ed") : massColour(p.mass);
    if (p.radius) {
      const material = p.solar ? new THREE.MeshBasicMaterial({
        color: colour.clone().convertSRGBToLinear(), transparent: true, opacity: 0.26, depthWrite: false
      }) : new THREE.MeshPhongMaterial({
        color: colour.clone().convertSRGBToLinear(), specular: 0x0b0b0b, shininess: 16,
        transparent: p.disputed, opacity: p.disputed ? 0.4 : 1
      });
      body.add(new THREE.Mesh(sphere, material));
    } else {
      // Sparse meridians and parallels leave the centre visibly open.
      const vertices = [];
      for (let j = 0; j < 6; j++) {
        for (let i = 0; i < 48; i++) {
          for (const t of [i * TAU / 48, (i + 1) * TAU / 48]) {
            const a = j * Math.PI / 3, y = (j % 3 - 1) * 0.55, r = Math.sqrt(1 - y * y);
            if (j < 3) vertices.push(Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a));
            else vertices.push(r * Math.cos(t), y, r * Math.sin(t));
          }
        }
      }
      const grid = new THREE.BufferGeometry();
      grid.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      body.add(new THREE.LineSegments(grid, new THREE.LineBasicMaterial({
        color: colour.clone().convertSRGBToLinear(), transparent: true, depthWrite: false,
        opacity: p.disputed ? 0.23 : 0.72
      })));
    }
    if (p.minimum || p.solar) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(p.solar ? 0.94 : 1.28,
        p.solar ? 1 : 1.46, 80), new THREE.MeshBasicMaterial({
        color: colour.clone().convertSRGBToLinear(), transparent: true,
        opacity: p.solar || p.disputed ? 0.44 : 0.95, depthWrite: false
      }));
      body.add(ring);
      p.ring = ring; // face the camera, so minimum mass survives a change of view
    }
    return body;
  }

  function makeStar(star, sphere, scene, camera) {
    const colour = stellarColour(star.teff_k);
    const material = new THREE.ShaderMaterial({
      uniforms: { tint: { value: colour } },
      vertexShader: 'varying vec3 n; void main(){ n = normalMatrix * normal;' +
        'gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec3 n; uniform vec3 tint; void main(){' +
        'float mu = max(0., normalize(n).z);' +
        'gl_FragColor = vec4(mix(tint * (.78 + .22*mu), vec3(1.), .50*mu*mu), 1.); }'
    });
    const starBody = new THREE.Mesh(sphere, material);
    const disk = document.createElement("canvas");
    disk.width = disk.height = 256;
    const ctx = disk.getContext("2d");
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [r, alpha] of [[0, 1], [0.15, 0.6], [0.24, 0.22], [0.5, 0.055], [1, 0]]) {
      gradient.addColorStop(r, "rgba(255,255,255," + alpha + ")");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      color: colour.clone().convertSRGBToLinear(), map: new THREE.CanvasTexture(disk),
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true
    }));
    glow.scale.setScalar(12);
    glow.renderOrder = -1;
    starBody.add(glow);
    // Constant attenuation keeps the mass hues legible across the compressed map.
    const light = new THREE.PointLight(new THREE.Color(0xffffff).lerp(colour, 0.18), 1.16, 0, 0);
    // Weak fill reveals the curved night side without washing out the star-lit limb.
    const fill = new THREE.DirectionalLight(0xe2edff, 0.58);
    fill.position.set(-0.35, 0.65, 1);
    camera.add(fill, fill.target);
    scene.add(camera, starBody, light, new THREE.AmbientLight(0xffffff, 0.15));
    return starBody;
  }

  function release(root) {
    // The high-resolution unit sphere is shared by the bodies within one mount.
    const geometries = new Set(), materials = new Set();
    root.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    geometries.forEach(g => g.dispose());
    materials.forEach(m => {
      if (m.map) m.map.dispose();
      m.dispose();
    });
  }

  // All UI and label elements live below the mount, without global IDs.
  const icons = {
    pause: "M8 5v14M16 5v14", play: "M7 4l12 8-12 8z",
    solar: "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 12a9 9 0 1 1-9-9M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    details: "M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6",
    legend: "M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    fit: "M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5",
    reset: "M4 10a8 8 0 1 1 2 8M4 4v6h6",
    top: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M11 12h2",
    side: "M22 12a10 3 0 1 1-20 0 10 3 0 1 1 20 0M11 12h2",
    close: "M6 6l12 12M18 6L6 18"
  };
  function icon(key) {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="' + (key === "pause" ? 4 : 1.8) + '" stroke-linejoin="round" stroke-linecap="round" ' +
      'aria-hidden="true"><path d="' + icons[key] + '"/></svg>';
  }

  function badge(group) {
    return '<b class="s3-badge s3-' + (group === "?" ? "unknown" : group) + '">' + group + '</b>';
  }

  function sizeKey() {
    return [["Earth", 1], ["Neptune", 3.88], ["Jupiter", 11.21]].map(([name, r]) =>
      '<span><i style="width:' + (2 * radiusPx(r)) + 'px"></i>' + name + '</span>').join("");
  }

  function button(action, text, title) {
    return '<button type="button" data-action="' + action + '" title="' + escape(title || text) + '">' +
      (icons[action] ? icon(action) : "") + text + '</button>';
  }

  function panel(data) {
    const s = data.star || {};
    const star = [[s.mass_msun, " M☉"], [s.radius_rsun, " R☉"], [s.teff_k, " K"]]
      .map(([value, unit]) => number(value) + unit).join(" · ");
    return `
      <canvas class="s3-sky" aria-hidden="true"></canvas>
      <div class="s3-header">
        <div class="s3-title"><h3>${escape(data.name)}</h3><span>${star}${s.note ? " · " + escape(s.note) : ""}</span></div>
        <div class="s3-tools">
          <div class="s3-segment" role="group" aria-label="Distance scale">
            ${button("log", "Log", "Logarithmic distance")}${button("linear", "Linear", "Linear distance")}
          </div>
          ${button("solar", "Solar System", "Compare with the Solar System")}
          ${button("details", "Details", "Show secondary labels where space permits")}
          ${button("legend", "Legend", "Read the full figure legend")}
        </div>
      </div>
      <div class="s3-middle">
        <div class="s3-rail">
          <div class="s3-grouping">
            <div class="s3-segment" role="group" aria-label="Group by branch">
              ${button("radius", "Radius", "Radius branch")}${button("mass", "Mass", "Mass branch")}
            </div>
            <div class="s3-order"><span>Inner</span><i></i><span>Outer</span></div>
            <div class="s3-sequence" role="group" aria-label="Inner to outer sequence"></div>
            <div class="s3-threshold"></div>
          </div>
          <div class="s3-shelf" hidden><strong>Not placed</strong><span>No orbital distance</span></div>
          <div class="s3-key">
            <div class="s3-key-title">Radius <span>R⊕</span></div>
            <div class="s3-sizes">${sizeKey()}</div>
            <div class="s3-key-title">Mass <span>M⊕ · log</span></div>
            <div class="s3-ramp" style="background:linear-gradient(to right,${palette.join(",")})"></div>
            <div class="s3-ticks"><span>0.1</span><span>1</span><span>10</span><span>100</span><span>1k</span></div>
          </div>
        </div>
        <div class="s3-stage">
          <div class="s3-labels"></div>
        </div>
      </div>
      <div class="s3-band" aria-label="Planet details" hidden></div>
      <div class="s3-footer">
        <div class="s3-time">
          <button type="button" data-action="playing"></button>
          <input type="range" min="0.25" max="4" step="0.25" aria-label="Playback speed">
          <output></output>
        </div>
        <span class="s3-caption">Positions along the orbits are not real.</span>
        <div class="s3-views">
          ${button("top", "Top", "Top view")}${button("side", "Side", "Side view")}
          ${button("fit", "Fit", "Fit all orbits in the current view")}${button("reset", "Reset", "Reset view")}
        </div>
      </div>
      <aside class="s3-popover" hidden>
        <div class="s3-pop-head"><strong></strong>${button("close", "", "Close")}</div>
        <div class="s3-pop-content"></div>
      </aside>`;
  }

  function legend(limits, distances) {
    return `
      <h4>Groups ${zh("分组")}</h4>
      <p>${badge("S")} Below ${limits.radius} R⊕ on the radius branch or ${limits.mass} M⊕ on the mass branch.
      ${badge("L")} At or above the cutoff. ${badge("?")} No usable value.</p>
      <p>Read left to right by plotted distance, including projected values. Faded, disputed planets
      ${zh("有争议")} and unplaced planets are left out of the strip.</p>
      <h4>Bodies ${zh("天体")}</h4>
      <div class="s3-sizes">${sizeKey()}</div>
      <p>Radius ${zh("半径")} in Earth radii R⊕. Display radius = 8√R pixels, independent of orbit zoom.
      A wire globe marks an unknown size. A model estimate ${zh("模型估计")} or limit is text only.</p>
      <div class="s3-ramp" style="background:linear-gradient(to right,${palette.join(",")})"></div>
      <div class="s3-ticks"><span>0.1</span><span>1</span><span>10</span><span>100</span><span>1k</span></div>
      <p>Mass ${zh("质量")} in Earth masses M⊕. Colour follows log₁₀ M, capped at the ends.
      Unringed colour shows true mass ${zh("真实质量")}. A ring and ≥ show minimum mass
      ${zh("最小质量")}, M sin i. Grey means missing or a limit. ≤ upper limit ${zh("上限")}, ≥ lower limit ${zh("下限")}.</p>
      <p>Faint named ghosts are Solar System comparisons ${zh("太阳系对照")} on the same distance
      and size scales. Select one to read its mass.</p>
      <h4>Orbits ${zh("轨道")}</h4>
      <p>AU ${zh("天文单位")} = Earth–Sun distance. Faint circles mark AU.
      Only the semimajor axis a ${zh("半长轴")} is rescaled. Linear ${zh("线性")} uses a.
      Log ${zh("对数")} uses log₁₀(a / a₀). For this view a₀ ≈ ${number(distances.zero)} AU,
      chosen to keep the innermost axis at least 20% of the outermost.</p>
      <p><i class="s3-sample"></i> Measured eccentricity ${zh("偏心率")} places the star at one focus.<br>
      <i class="s3-sample s3-dash"></i> Assumed circular ${zh("假定圆轨道")} if fixed at zero, limited or missing.<br>
      <i class="s3-sample s3-dots"></i> Projected separation ${zh("投影距离")} only. The stationary dotted guide does not trace an orbit.</p>
      <p>Reported distances come from the catalogue. Derived distances ${zh("推算距离")} use period
      and stellar mass. Tilts are relative to the median known inclination ${zh("倾角")}.
      Unknown tilts use the reference plane. Solar comparisons follow circles in that plane.
      The ascending nodes ${zh("升交点")}
      and periapses ${zh("近星点")} are aligned for illustration.</p>
      <h4>Motion ${zh("公转")}</h4>
      <p>At 1×, one orbit takes 16 × P<sup>¼</sup> seconds for a period P ${zh("周期")} in days.
      Kepler’s equation sets the speed around the ellipse. Missing period means no motion.
      Starting phases are arbitrary. Positions along the orbits are not real.</p>
      <h4>Star ${zh("恒星")}</h4>
      <p>M☉ and R☉ are solar units. Star radius = 17 × (radius in R☉)<sup>0.3</sup> pixels.
      Temperature ${zh("温度")} runs from cool red to hot blue-white. Missing values use 14 pixels
      or neutral white. Body and orbit scales are separate. Background stars are illustrative.</p>`;
  }

  function table(rows) {
    return "<dl>" + rows.map(([key, value]) =>
      "<dt>" + escape(key) + "</dt><dd>" + escape(value) + "</dd>").join("") + "</dl>";
  }

  function card(p, limits) {
    const d = p.data, rows = p.rows.slice();
    if (p.solar) return "<p>Solar System comparison</p>" + table(rows);
    rows.push(["Inclination", Number.isFinite(d.inclination_deg) ? number(d.inclination_deg) + "°" : "missing"]);
    for (const key of ["radius", "mass"]) {
      const group = classify(p, key, limits);
      rows.push([key === "radius" ? "Radius group" : "Mass group", group + " · tag " +
        (group === "?" ? "?" : d[key + "_tag"] || "?")]);
    }
    return "<p>" + (p.disputed ? "disputed, not used" : "In primary sample") +
      (!p.placed ? " · Not placed — no orbital distance" : p.projected ? " · Stationary projection" : "") +
      "</p>" + table(rows);
  }

  // Background flecks are fixed, unlabelled and much fainter than any data mark.
  function sky(canvas, w, h, dpr) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    let seed = 37;
    function random() {
      seed = seed * 16807 % 2147483647;
      return seed / 2147483647;
    }
    ctx.fillStyle = "#d4e5ff";
    for (let i = 0; i < w * h / 850; i++) {
      ctx.globalAlpha = 0.12 + 0.49 * Math.pow(random(), 3);
      ctx.beginPath();
      ctx.arc(w * random(), h * random(), 0.32 + 0.71 * random(), 0, TAU);
      ctx.fill();
    }
  }


  function rect(x, y, w, h) { return { x, y, w, h }; }
  function intersects(a, b) {
    return a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 &&
      a.y < b.y + b.h + 3 && b.y < a.y + a.h + 3;
  }

  // Try eight directions near the anchor, then search the surrounding gaps.
  // Keep the last direction when possible to avoid jitter during playback.
  function place(label, anchor, gap, bounds, busy, important) {
    const w = label.offsetWidth, h = label.offsetHeight;
    const maxX = bounds.w - w - 2, maxY = bounds.h - h - 2;
    if (maxX < 0 || maxY < 0) return null;
    function candidate(dx, dy, r) {
      const x = anchor.x - w / 2 + dx * (r + w / 2);
      const y = anchor.y - h / 2 + dy * (r + h / 2);
      return rect(clamp(x, 2, maxX), clamp(y, 2, maxY), w, h);
    }
    const right = anchor.x < bounds.w / 2 ? -1 : 1;
    const down = anchor.y < bounds.h / 2 ? -1 : 1;
    const choices = [[right, 0], [-right, 0], [0, down], [0, -down],
      [right, down], [-right, down], [right, -down], [-right, -down]];
    if (label.lastDirection) choices.unshift(label.lastDirection);
    for (let extra = 0; extra <= 28; extra += 14) {
      for (const direction of choices) {
        const box = candidate(direction[0], direction[1], gap + extra);
        if (!busy.some(other => intersects(box, other))) {
          label.lastDirection = direction;
          return box;
        }
      }
    }
    if (!important) return null;
    // A nearest free rectangle lies against an edge of the stage or another
    // rectangle. This keeps leader lines short even in a crowded side view.
    const xs = [2, maxX, clamp(anchor.x - w / 2, 2, maxX)];
    const ys = [2, maxY, clamp(anchor.y - h / 2, 2, maxY)];
    for (const b of busy) {
      xs.push(b.x - w - 4, b.x + b.w + 4);
      ys.push(b.y - h - 4, b.y + b.h + 4);
    }
    let best = null, score = Infinity;
    for (const x of xs) {
      if (x < 2 || x > maxX) continue;
      for (const y of ys) {
        if (y < 2 || y > maxY) continue;
        const cost = (x + w / 2 - anchor.x) ** 2 + (y + h / 2 - anchor.y) ** 2;
        if (cost >= score) continue;
        const b = rect(x, y, w, h);
        if (busy.some(other => intersects(b, other))) continue;
        best = b;
        score = cost;
      }
    }
    return best;
  }

  function showAt(label, box) {
    label.classList.toggle("s3-visible", !!box);
    if (box) label.style.transform = "translate(" + Math.round(box.x) + "px," + Math.round(box.y) + "px)";
  }

  function leader(p, box, gap) {
    const dx = clamp(p.x, box.x, box.x + box.w) - p.x;
    const dy = clamp(p.y, box.y, box.y + box.h) - p.y;
    const length = Math.max(0, Math.hypot(dx, dy) - gap);
    p.line.style.transform = "translate(" + p.x + "px," + p.y + "px) rotate(" +
      Math.atan2(dy, dx) + "rad) translateX(" + gap + "px) scaleX(" + length + ")";
  }

  function layoutLabels(planets, guides, project, bounds, starSize, details, hover, pinned) {
    const centre = project(new THREE.Vector3());
    const busy = [rect(centre.x - starSize, centre.y - starSize, starSize * 2, starSize * 2)];
    for (const p of planets) {
      const pos = project(p.body.position);
      p.x = pos.x;
      p.y = pos.y;
      p.onScreen = p.x >= 0 && p.x <= bounds.w && p.y >= 0 && p.y <= bounds.h;
      if (!p.onScreen) continue;
      const r = p.px * (p.minimum ? 1.46 : 1) + 1;
      busy.push(rect(p.x - r, p.y - r, 2 * r, 2 * r));
    }
    // Own planets are stored first. Reserve all names and badges before details.
    for (const p of planets) {
      const gap = p.px * (p.minimum ? 1.46 : 1) + 2;
      const box = p.onScreen && place(p.label, p, gap + 9, bounds, busy, !p.solar);
      showAt(p.label, box);
      p.line.hidden = !box;
      p.labelBox = box;
      if (box) {
        busy.push(box);
        leader(p, box, gap);
      }
    }
    const ordered = hover ? [hover, ...planets.filter(p => p !== hover)] : planets;
    for (const p of ordered) {
      if (!p.placed) continue;
      let box = null;
      if (p.labelBox && p !== pinned && (p === hover || (details && !p.solar))) {
        const b = p.labelBox;
        box = place(p.extra, { x: b.x + b.w / 2, y: b.y + b.h / 2 },
          b.h / 2 + 4, bounds, busy, p === hover);
        if (box) busy.push(box);
      }
      showAt(p.extra, box);
    }
    for (const guide of guides) {
      let box = null;
      const w = guide.label.offsetWidth, h = guide.label.offsetHeight;
      for (const angle of [3.65, 5.82, 2.62, 0.52, 4.3, 1.05, 0, Math.PI]) {
        const pos = project(point(guide, angle, new THREE.Vector3()));
        const b = rect(pos.x - w / 2, pos.y - h / 2, w, h);
        if (b.x < 1 || b.y < 1 || b.x + w >= bounds.w || b.y + h >= bounds.h ||
            busy.some(other => intersects(b, other))) continue;
        box = b;
        busy.push(box);
        break;
      }
      showAt(guide.label, box);
    }
  }


  function mount(container, data, options) {
    const config = data.settings || {};
    const limits = {
      radius: positive(config.radius_small_below) ? config.radius_small_below : 2,
      mass: positive(config.mass_small_below) ? config.mass_small_below : 10
    };
    const state = { branch: "radius", scale: "log", solar: false, details: false,
      legend: false, playing: !window.matchMedia("(prefers-reduced-motion: reduce)").matches, speed: 1 };
    function assign(key, value) {
      if (key === "speed" && Number.isFinite(value)) state.speed = clamp(Math.round(value * 4) / 4, 0.25, 4);
      else if (key === "branch" && ["radius", "mass"].includes(value)) state.branch = value;
      else if (key === "scale" && ["log", "linear"].includes(value)) state.scale = value;
      else if (typeof state[key] === "boolean") state[key] = !!value;
    }
    Object.keys(options || {}).forEach(key => assign(key, options[key]));

    const root = document.createElement("section");
    root.className = "system3d";
    root.setAttribute("aria-label", data.name + " planetary system in 3D");
    root.innerHTML = panel(data);
    container.appendChild(root);
    const find = selector => root.querySelector(selector);
    const stage = find(".s3-stage"), labels = find(".s3-labels"), shelf = find(".s3-shelf");
    const sequence = find(".s3-sequence"), popover = find(".s3-popover"), band = find(".s3-band");
    const slider = find("input"), play = find('[data-action="playing"]');
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "Drag to rotate, pinch or scroll to zoom, right-drag or use two fingers to pan.");
    stage.prepend(canvas);
    if (!window.THREE || !THREE.OrbitControls || !(canvas.getContext("webgl2", { antialias: true, alpha: true }) ||
        canvas.getContext("webgl", { antialias: true, alpha: true }))) {
      root.textContent = "This viewer needs WebGL, three.js and OrbitControls. Check your browser and connection.";
      root.classList.add("s3-error");
      return { destroy: () => root.remove(), setOption: () => {} };
    }
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
    camera.position.set(0, 4.7, 8.83);
    const controls = new THREE.OrbitControls(camera, canvas);
    controls.screenSpacePanning = true;
    controls.zoomSpeed = 1.3;
    const sphere = new THREE.SphereGeometry(1, 56, 36);
    const star = makeStar(data.star || {}, sphere, scene, camera);
    const starSize = starPx((data.star || {}).radius_rsun);
    // Planets that orbit both stars of a binary: draw the pair side by side at the centre.
    const star2 = (data.star || {}).pair ? star.clone() : null;
    if (star2) scene.add(star2);
    const paths = new THREE.Group();
    scene.add(paths);

    const own = data.planets.map(p => describe(p, false));
    const placed = own.filter(p => p.placed).sort((a, b) => a.data.a_au - b.data.a_au);
    const solar = (data.solar || []).filter(p => positive(p.a_au)).map(p => describe(p, true));
    const all = placed.concat(solar);
    const angles = placed.filter(p => !p.projected).map(p => p.data.inclination_deg)
      .filter(Number.isFinite).sort((a, b) => a - b);
    const middle = Math.floor(angles.length / 2);
    const reference = angles.length ? (angles[middle] + angles[angles.length - 1 - middle]) / 2 : 0;
    let active, guides = [], distances, hover = null, pinned = null;
    let bounds = rect(0, 0, 0, 0), dpr = 0;
    let disposed = false, visible = !window.IntersectionObserver, frame = 0, previous = 0;
    let defaultView = true;

    function element(tag, className, parent) {
      const node = document.createElement(tag);
      node.className = className;
      parent.appendChild(node);
      return node;
    }
    const preview = element("div", "s3-extra s3-preview", root);

    function planetButton(p, className, parent) {
      const node = element("button", className, parent);
      node.type = "button";
      node.addEventListener("click", () => pin(p));
      node.addEventListener("pointerenter", event => {
        if (event.pointerType !== "touch") highlight(p);
      });
      node.addEventListener("pointerleave", () => highlight(null));
      node.addEventListener("focus", () => highlight(p));
      node.addEventListener("blur", () => highlight(null));
      if (p.disputed) node.classList.add("s3-disputed");
      return node;
    }

    all.forEach((p, index) => {
      p.tilt = !p.projected && Number.isFinite(p.data.inclination_deg) ?
        (p.data.inclination_deg - reference) * Math.PI / 180 : 0;
      p.phase = (0.37 + (p.solar ? 1.2 : 0) + index * 2.39996323) % TAU;
      p.body = makeBody(p, sphere);
      scene.add(p.body);
      p.line = element("i", "s3-leader", labels);
      p.label = planetButton(p, "s3-label" + (p.solar ? " s3-ghost" : ""), labels);
      p.extra = element("div", "s3-extra", labels);
      p.extra.innerHTML = "<strong>" + escape(p.name) + "</strong>" + table(p.rows);
      if (!p.solar) {
        p.summary = planetButton(p, "s3-summary", band);
        p.summary.innerHTML = p.extra.innerHTML;
      }
      p.focus = element("i", "s3-focus", labels);
      p.focus.style.width = (p.px * (p.minimum ? 3 : 2) + 10) + "px";
    });
    for (const p of own) {
      if (!p.placed) {
        shelf.hidden = false;
        p.shelf = planetButton(p, "s3-unplaced", shelf);
      }
    }
    for (const p of placed) {
      if (p.disputed) continue;
      p.strip = planetButton(p, "s3-entry", sequence);
      if (p.projected) p.strip.classList.add("s3-projected");
    }
    if (placed.some(p => p.assumed || p.projected)) {
      const key = element("div", "s3-orbit-key", find(".s3-grouping"));
      if (placed.some(p => p.assumed)) key.innerHTML = '<span><i class="s3-sample s3-dash"></i>Assumed circular</span>';
      if (placed.some(p => p.projected)) key.innerHTML += '<span><i class="s3-sample s3-dots"></i>Projected separation</span>';
    }

    function groupLabels() {
      const branch = state.branch, threshold = limits[branch] + (branch === "radius" ? " R⊕" : " M⊕");
      find(".s3-threshold").textContent = "S < " + threshold + "   ·   L ≥ " + threshold;
      for (const p of own.concat(solar)) {
        const group = classify(p, branch, limits);
        const short = escape(p.data.letter || p.name);
        const note = p.notes.map(t => "<small>" + escape(t) + "</small>").join("");
        const title = p.name + (p.solar ? " · Solar System" : " · " + branch + " group " + group);
        if (p.strip) {
          p.strip.innerHTML = badge(group) + "<span>" + short + "</span>";
          p.strip.setAttribute("aria-label", title);
        }
        const node = p.label || p.shelf;
        node.innerHTML = p.solar ? escape(p.name) :
          '<span class="s3-identity">' + (p.placed ? short : escape(p.name)) + badge(group) + "</span>" + note;
        node.setAttribute("aria-label", [title, ...p.notes].join(" · "));
      }
    }

    function updateControls() {
      for (const key of ["log", "linear", "radius", "mass", "solar", "details", "legend"]) {
        const on = state[key] === true || state.branch === key || state.scale === key;
        find('[data-action="' + key + '"]').setAttribute("aria-pressed", on);
      }
      play.innerHTML = icon(state.playing ? "pause" : "play");
      play.title = state.playing ? "Pause" : "Play";
      play.setAttribute("aria-label", play.title);
      slider.value = state.speed;
      find("output").textContent = state.speed + "×";
    }

    function updatePopover() {
      const item = pinned || (hover && !hover.placed ? hover : null);
      popover.hidden = !state.legend && !item;
      if (popover.hidden) return;
      popover.classList.toggle("s3-reading", state.legend);
      popover.classList.toggle("s3-left", !state.legend && item.placed && item.x > bounds.w * 0.6);
      find(".s3-pop-head strong").textContent = state.legend ? "Figure legend" : item.name;
      const content = find(".s3-pop-content");
      content.innerHTML = state.legend ? legend(limits, distances) : card(item, limits);
      content.scrollTop = 0;
    }

    function highlight(item) {
      if (hover === item) return;
      const shelfChange = (hover && !hover.placed) || (item && !item.placed);
      hover = item;
      if (item && item.placed) preview.innerHTML = item.extra.innerHTML;
      if (item && item.summary && !band.hidden) {
        const left = item.summary.offsetLeft;
        if (left < band.scrollLeft || left + item.summary.offsetWidth > band.scrollLeft + band.clientWidth) {
          band.scrollLeft = left;
        }
      }
      canvas.style.cursor = hover ? "pointer" : "grab";
      if (shelfChange && !pinned && !state.legend) updatePopover();
      requestDraw();
    }

    function pin(item) {
      pinned = pinned === item ? null : item;
      state.legend = false;
      updateControls();
      updatePopover();
      requestDraw();
    }

    function rebuild() {
      release(paths);
      paths.clear();
      guides.forEach(g => g.label.remove());
      active = state.solar ? all : placed;
      distances = distanceScale(active, state.scale);
      for (const p of all) {
        p.body.visible = !p.solar || state.solar;
        for (const node of [p.line, p.label, p.extra, p.focus]) node.hidden = !p.body.visible;
        if (!p.body.visible) {
          showAt(p.label, null);
          showAt(p.extra, null);
          if (hover === p) highlight(null);
          if (pinned === p) pinned = null;
          continue;
        }
        p.axis = distances.map(p.data.a_au);
        p.track = makeTrack(p);
        paths.add(p.track);
      }
      guides = distances.ticks.map(au => {
        const g = { axis: distances.map(au), guide: true, tilt: 0, e: 0 };
        g.label = element("span", "s3-au", labels);
        g.label.textContent = number(au) + " AU";
        paths.add(makeTrack(g));
        return g;
      });
      updatePopover();
      updateBand();
      fit();
    }

    // On narrow screens and crowded comparison plots, keep the second level
    // of labels in a scrollable row instead of suppressing every detail.
    function updateBand() {
      band.hidden = !state.details || !placed.length || (bounds.w >= 620 && !state.solar);
    }

    // Exact projected bounds of each ellipse, including the offset of its focus.
    // Fitting the full path also fits every subsequent phase of the animation.
    function fit() {
      if (!bounds.w || !bounds.h) return;
      camera.updateMatrixWorld();
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      function extent(v) {
        let min = 0, max = 0;
        for (const p of active.concat(guides)) {
          const centre = -v.x * p.axis * p.e;
          const across = v.y * Math.sin(p.tilt) + v.z * Math.cos(p.tilt);
          const radius = p.axis * Math.hypot(v.x, across * Math.sqrt(1 - p.e * p.e));
          min = Math.min(min, centre - radius);
          max = Math.max(max, centre + radius);
        }
        return { mid: (min + max) / 2, span: Math.max(max - min, 0.01) };
      }
      const x = extent(right), y = extent(up);
      const pad = Math.min(Math.min(bounds.w, bounds.h) * 0.32,
        2 * Math.max(41, starSize + 12, ...active.map(p => p.px + 14)));
      camera.zoom = active.length ? Math.min((bounds.w - pad) / x.span, (bounds.h - pad) / y.span) : 100;
      controls.minZoom = camera.zoom * 0.35;
      controls.maxZoom = camera.zoom * Math.max(100, 2 / Math.min(...active.map(p => p.axis)));
      camera.position.sub(controls.target);
      controls.target.copy(right.multiplyScalar(x.mid)).addScaledVector(up, y.mid);
      camera.position.add(controls.target);
      camera.updateProjectionMatrix();
      controls.update();
      requestDraw();
    }

    function view(action) {
      defaultView = action === "reset";
      controls.target.set(0, 0, 0);
      const elevation = Math.asin(clamp((bounds.h - 72) / Math.max(bounds.w - 72, 1), 0.33, 0.86));
      const angle = action === "top" ? Math.PI / 2 : action === "side" ? 0 : elevation;
      camera.position.set(0, 10 * Math.sin(angle), 10 * Math.cos(angle));
      controls.update();
      fit();
    }

    function resize() {
      if (disposed) return;
      const w = stage.clientWidth, h = stage.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      if (!w || !h || (bounds.w === w && bounds.h === h && ratio === dpr)) return;
      const changed = bounds.w !== w || bounds.h !== h;
      bounds = rect(0, 0, w, h);
      dpr = ratio;
      sky(find(".s3-sky"), root.clientWidth, root.clientHeight, dpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
      updateBand();
      if (changed && defaultView) view("reset");
      else if (changed) fit();
      requestDraw();
    }

    function project(position) {
      const point = position.clone().project(camera);
      return { x: (point.x + 1) * bounds.w / 2, y: (1 - point.y) * bounds.h / 2 };
    }

    function requestDraw() {
      if (!disposed && visible && !document.hidden && !frame && bounds.w) frame = requestAnimationFrame(draw);
    }

    function draw(time) {
      frame = 0;
      const dt = previous && state.playing ? (time - previous) / 1000 * state.speed : 0;
      previous = state.playing ? time : 0;
      if (dpr !== (window.devicePixelRatio || 1)) resize();
      camera.updateMatrixWorld();
      star.scale.setScalar(starSize / camera.zoom);
      if (star2) {
        star.scale.multiplyScalar(0.8);
        star2.scale.copy(star.scale);
        star.position.x = -1.1 * star.scale.x;
        star2.position.x = 1.1 * star.scale.x;
      }
      for (const p of active) {
        advance(p, dt);
        p.body.scale.setScalar(p.px / camera.zoom);
        if (p.ring) p.ring.quaternion.copy(camera.quaternion);
        const selected = hover === p || pinned === p;
        p.label.classList.toggle("s3-active", selected);
        if (p.strip) p.strip.classList.toggle("s3-active", selected);
        p.track.visible = !p.solar || selected;
        if (p.track.visible) {
          const mat = p.track.material, base = p.track.userData;
          mat.opacity = selected ? (p.disputed || p.solar ? 0.6 : 1) : base.opacity;
          mat.color.copy(base.colour);
          if (selected) mat.color.set(0xffffff);
          if (mat.isLineDashedMaterial) {
            mat.dashSize = (p.projected ? 1.5 : 6) / camera.zoom;
            mat.gapSize = (p.projected ? 4 : 4.5) / camera.zoom;
          }
        }
      }
      renderer.render(scene, camera);
      layoutLabels(active, guides, project, bounds, starSize, state.details && band.hidden,
        band.hidden || (hover && hover.solar) ? hover : null, pinned);
      // Even if no box fits between badges, hover still has a readable target.
      preview.classList.toggle("s3-visible", !!(hover && hover.placed && (band.hidden || hover.solar) &&
        !pinned && !state.legend && !hover.extra.classList.contains("s3-visible")));
      for (const p of active) {
        p.focus.hidden = !p.onScreen || (p !== hover && p !== pinned);
        if (!p.focus.hidden) p.focus.style.transform = "translate(" + p.x + "px," + p.y + "px) translate(-50%,-50%)";
      }
      if (state.playing && active.some(p => p.cycle)) requestDraw();
    }

    function visibility() {
      previous = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      requestDraw();
    }

    function setOption(key, value) {
      if (disposed || !Object.prototype.hasOwnProperty.call(state, key) || state[key] === value) return;
      assign(key, value);
      if (key === "branch") groupLabels();
      if (key === "details") updateBand();
      if (key === "playing") previous = 0;
      if (key === "scale" || key === "solar") rebuild();
      if (key === "legend") {
        if (state.legend) pinned = null;
        updatePopover();
      }
      updateControls();
      requestDraw();
    }

    // Pick against the same projected centres used for the HTML labels. Small
    // bodies and wire globes remain easy to select, including on touchscreens.
    function hit(event) {
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left, y = event.clientY - box.top;
      let best = Infinity, candidate = null;
      for (const p of active) {
        if (!p.onScreen) continue;
        const distance = Math.hypot(p.x - x, p.y - y);
        const radius = Math.max(p.px * (p.minimum ? 1.46 : 1) + 4, event.pointerType === "touch" ? 18 : 11);
        if (distance < radius && distance < best) {
          candidate = p;
          best = distance;
        }
      }
      return candidate;
    }

    let down = null;
    canvas.addEventListener("pointerdown", event => {
      down = event.isPrimary && event.button === 0 ?
        { x: event.clientX, y: event.clientY, item: hit(event) } : null;
    });
    canvas.addEventListener("pointermove", event => {
      if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) down = null;
      if (event.pointerType !== "touch") highlight(event.buttons ? null : hit(event));
    });
    canvas.addEventListener("pointerleave", () => highlight(null));
    canvas.addEventListener("pointercancel", () => { down = null; });
    canvas.addEventListener("pointerup", () => {
      if (down) pin(down.item);
      down = null;
    });
    function close() {
      highlight(null);
      pin(null);
    }
    slider.addEventListener("input", () => setOption("speed", Number(slider.value)));
    root.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
    root.addEventListener("click", event => {
      const node = event.target.closest("[data-action]");
      if (!node) return;
      const key = node.dataset.action;
      if (key === "close") close();
      else if (key === "fit") fit();
      else if (["top", "side", "reset"].includes(key)) view(key);
      else if (["log", "linear"].includes(key)) setOption("scale", key);
      else if (["radius", "mass"].includes(key)) setOption("branch", key);
      else setOption(key, !state[key]);
    });

    groupLabels();
    updateControls();
    rebuild();
    resize();
    controls.addEventListener("change", requestDraw);
    controls.addEventListener("start", () => { defaultView = false; });
    const resizer = window.ResizeObserver && new ResizeObserver(resize);
    if (resizer) resizer.observe(stage);
    const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      visibility();
    });
    if (observer) observer.observe(root);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    requestDraw();

    function destroy() {
      if (disposed) return;
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      if (resizer) resizer.disconnect();
      if (observer) observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      controls.removeEventListener("change", requestDraw);
      controls.dispose();
      release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      root.remove();
    }
    return { destroy, setOption };
  }

  window.System3D = { mount };
})();

