/* Shared code of the project page: top bar, database access, and the 2D system plot.
   Plain JavaScript, no build step. Everything hangs off one object, PA. */
(function () {
  "use strict";
  var PA = window.PA = {};

  PA.PAGES = [["index.html", "Home"], ["gallery.html", "Data gallery"], ["atlas.html", "Atlas"],
              ["report.html", "Report"], ["reading_report.html", "Read-through"], ["literature.html", "Literature"], ["cheatsheet.html", "Cheat sheet"],
              ["background.html", "Background"], ["slides.html", "Slides"]];
  PA.BIN_COLORS = ["#2a78d6", "#3a9a5b", "#7b2fa8", "#e34948"];   // the Python figures use the same four
  PA.UNTYPED = "#8a8985";
  PA.STAR = "#e3a008";                                             // the star mark at the start of every row
  var CDN_SQL = "https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/";

  // ---------- small helpers ----------
  PA.esc = function (text) {
    return String(text == null ? "" : text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  PA.isNull = function (v) { return v === null || v === undefined || (typeof v === "number" && isNaN(v)); };
  // A number with about four significant digits, without trailing zeros.
  PA.num = function (v, digits) {
    if (PA.isNull(v)) { return "—"; }
    if (typeof v !== "number") { return PA.esc(v); }
    if (v === 0) { return "0"; }
    var a = Math.abs(v);
    if (a >= 100000 || a < 0.001) { return v.toExponential(2).replace("e+", "e"); }
    var text = Number(v.toPrecision(digits || 4)).toString();
    return a >= 1000 ? Number(text).toLocaleString("en-US") : text;
  };
  PA.int = function (v) { return PA.isNull(v) ? "—" : Number(v).toLocaleString("en-US"); };
  PA.param = function (name) { return new URLSearchParams(location.search).get(name); };
  PA.systemUrl = function (id) { return "system.html?id=" + encodeURIComponent(id); };
  PA.systemLink = function (id, text) { return '<a href="' + PA.systemUrl(id) + '">' + PA.esc(text || PA.showName(id)) + "</a>"; };
  // The archive files Kepler-90 under its other name, KOI-351.
  PA.showName = function (id) { return id === "KOI-351" ? "Kepler-90 (KOI-351)" : id; };
  PA.zh = function (text) { return ' <span class="zh">' + text + "</span>"; };

  // ---------- top bar and footer ----------
  PA.nav = function () {
    var here = location.pathname.split("/").pop() || "index.html";
    if (here === "system.html") { here = "gallery.html"; }
    var html = '<div class="in"><a class="brand" href="index.html">Planetary-system architectures</a>';
    PA.PAGES.forEach(function (p) {
      html += '<a class="item' + (p[0] === here ? " here" : "") + '" href="' + p[0] + '">' + p[1] + "</a>";
    });
    html += '<span class="grow"></span><button id="zh-toggle" title="Show or hide the Chinese notes">中文注释</button></div>';
    var bar = document.createElement("nav");
    bar.id = "nav"; bar.innerHTML = html;
    document.body.insertBefore(bar, document.body.firstChild);
    var off = false;
    try { off = localStorage.getItem("pa-no-zh") === "1"; } catch (e) {}
    document.body.classList.toggle("no-zh", off);
    document.getElementById("zh-toggle").addEventListener("click", function () {
      var now = !document.body.classList.contains("no-zh");
      document.body.classList.toggle("no-zh", now);
      try { localStorage.setItem("pa-no-zh", now ? "1" : "0"); } catch (e) {}
    });
    var tip = document.createElement("div"); tip.id = "tip"; document.body.appendChild(tip);
    document.addEventListener("mousemove", function (event) {
      var target = event.target.closest ? event.target.closest("[data-tip]") : null;
      if (!target) { tip.style.display = "none"; return; }
      tip.innerHTML = target.getAttribute("data-tip");
      tip.style.display = "block";
      var x = event.clientX + 14, y = event.clientY + 14;
      if (x + tip.offsetWidth > window.innerWidth - 8) { x = event.clientX - tip.offsetWidth - 10; }
      if (y + tip.offsetHeight > window.innerHeight - 8) { y = event.clientY - tip.offsetHeight - 10; }
      tip.style.left = x + "px"; tip.style.top = y + "px";
    });
    var foot = document.createElement("footer");
    foot.innerHTML = 'Data: NASA Exoplanet Archive, Planetary Systems table, frozen copy of <span id="foot-snapshot">2026-11-23</span>. ' +
      "Every number on these pages is read from <code>data/planets.sqlite</code>, which " +
      "<code>code/scripts/12_build_site_database.py</code> builds from that copy.";
    document.body.appendChild(foot);
  };

  // ---------- the database (SQLite in the browser, through sql.js) ----------
  var dbPromise = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src; s.onload = resolve; s.onerror = function () { reject(new Error("could not load " + src)); };
      document.head.appendChild(s);
    });
  }
  PA.db = function () {
    if (dbPromise) { return dbPromise; }
    // sql.js comes from the internet, so the page needs a connection.
    dbPromise = loadScript(CDN_SQL + "sql-wasm.js")
      .then(function () {
        return Promise.all([window.initSqlJs({ locateFile: function (f) { return CDN_SQL + f; } }),
                            fetch("data/planets.sqlite").then(function (r) {
                              if (!r.ok) { throw new Error("data/planets.sqlite not found: run step 12 first"); }
                              return r.arrayBuffer();
                            })]);
      }).then(function (parts) {
        PA._db = new parts[0].Database(new Uint8Array(parts[1]));
        PA.settings = {};
        PA.q("SELECT key, value FROM meta").forEach(function (row) { PA.settings[row.key] = JSON.parse(row.value); });
        var foot = document.getElementById("foot-snapshot");
        if (foot) { foot.textContent = PA.settings.snapshot; }
        return PA._db;
      });
    return dbPromise;
  };
  // Runs one SQL statement and returns the rows as objects. Call after PA.db() has resolved.
  PA.q = function (sql, params) {
    var statement = PA._db.prepare(sql), rows = [];
    if (params) { statement.bind(params); }
    while (statement.step()) { rows.push(statement.getAsObject()); }
    statement.free();
    return rows;
  };
  PA.one = function (sql, params) { var rows = PA.q(sql, params); return rows.length ? rows[0][Object.keys(rows[0])[0]] : null; };
  PA.fail = function (element, error) {
    element.innerHTML = '<div class="note warn"><b>The data could not be loaded.</b> ' + PA.esc(error.message) +
      ". Open the page through a local web server (see the README), not by double-clicking the file.</div>";
  };

  // ---------- planets as marks ----------
  PA.binIndex = function (value, edges) {
    var n = 0; edges.forEach(function (edge) { if (value >= edge) { n += 1; } }); return n;
  };
  var STATUS_WORDS = { measured: "measured", upper_limit: "upper limit", lower_limit: "lower limit", missing: "missing",
    model_estimate: "from a model, not measured", true_mass: "true mass", minimum_mass: "minimum mass (M sin i)",
    fixed_at_zero: "held at 0 in the fit" };
  PA.statusWord = function (status) { return STATUS_WORDS[status] || status; };
  PA.statusChip = function (status) {
    var kind = { measured: "measured", true_mass: "measured", minimum_mass: "minimum", upper_limit: "limit", lower_limit: "limit",
      model_estimate: "model", fixed_at_zero: "model", missing: "missing" }[status] || "model";
    return '<span class="chip ' + kind + '">' + PA.statusWord(status) + "</span>";
  };
  // One planet of the planets table -> what the 2D plot needs, for one branch.
  PA.mark = function (p, branch) {
    var usable, value, hollow = false;
    if (branch === "radius") { usable = p.radius_status === "measured"; value = p.pl_rade; }
    else { usable = p.mass_kind === "true_mass" || p.mass_kind === "minimum_mass"; value = p.pl_bmasse; hollow = p.mass_kind === "minimum_mass"; }
    var tip = "<b>" + PA.esc(p.pl_name) + "</b><br>" +
      '<span class="k">period</span> ' + PA.num(p.pl_orbper) + " d<br>" +
      '<span class="k">distance</span> ' + PA.num(p.a_au) + " AU (" + PA.esc(p.a_source) + ")<br>" +
      '<span class="k">radius</span> ' + PA.num(p.pl_rade) + " R⊕ · " + PA.statusWord(p.radius_status) + "<br>" +
      '<span class="k">mass</span> ' + PA.num(p.pl_bmasse) + " M⊕ · " + PA.statusWord(p.mass_kind) + "<br>" +
      '<span class="k">found by</span> ' + PA.esc(p.discoverymethod) + ", " + p.disc_year;
    return { name: p.pl_name, a: p.a_au, value: value, usable: usable, hollow: hollow, tip: tip };
  };
  PA.solarRow = function (branch) {
    var planets = PA.q("SELECT * FROM solar_system ORDER BY a_au").map(function (s) {
      var value = branch === "radius" ? s.radius_rearth : s.mass_mearth;
      return { name: s.name, a: s.a_au, value: value, usable: true, hollow: false,
        tip: "<b>" + s.name + "</b><br>" + PA.num(s.a_au) + " AU · " + PA.num(s.radius_rearth) + " R⊕ · " + PA.num(s.mass_mearth) + " M⊕" };
    });
    return { label: "Solar System", solar: true, planets: planets, note: "S S S S L L L L → O" };
  };
  // The star mark of a row: "single", "pair" (the planets orbit both stars of a binary)
  // or "companion" (the planets orbit one star, and that star has a companion star).
  PA.starKind = function (system) {
    if (system.orbit_center === "binary") { return "pair"; }
    return system.n_stars > 1 ? "companion" : "single";
  };
  var STAR_TIPS = { single: "One star", pair: "The planets orbit both stars of a binary",
    companion: "The planets orbit this star; it has a companion star" };
  PA.starMark = function (kind, cx, cy) {
    var c = PA.STAR, tip = ' data-tip="' + STAR_TIPS[kind] + '"';
    if (kind === "pair") {
      return "<g" + tip + '><circle cx="' + (cx - 3.6) + '" cy="' + cy + '" r="3.3" fill="' + c + '"/><circle cx="' + (cx + 3.6) + '" cy="' + cy + '" r="3.3" fill="' + c + '"/></g>';
    }
    if (kind === "companion") {
      return "<g" + tip + '><circle cx="' + (cx - 2.5) + '" cy="' + cy + '" r="3.6" fill="' + c + '"/><circle cx="' + (cx + 4.6) + '" cy="' + (cy - 4.6) + '" r="2.2" fill="#fff" stroke="' + c + '" stroke-width="1.4"/></g>';
    }
    return "<circle" + tip + ' cx="' + cx + '" cy="' + cy + '" r="3.6" fill="' + c + '"/>';
  };

  // ---------- the 2D plot: one system per row on a shared logarithmic distance axis ----------
  // rows: [{label, href, solar, stars, planets: [PA.mark(...)], note}];  options: {branch, labelWidth, noteWidth, width, rowHeight}
  // stars is "single", "pair" or "companion" (see PA.starKind); a row without it is drawn with one star.
  PA.drawRows = function (element, rows, options) {
    var o = options || {};
    var branch = o.branch || "radius";
    var display = PA.settings.display;
    var edges = branch === "radius" ? display.radius_bin_edges : display.mass_bin_edges;
    var areas = display.marker_areas;
    var lo = display.axis_limits_au[0], hi = display.axis_limits_au[1];
    rows.forEach(function (row) { row.planets.forEach(function (p) {
      if (!PA.isNull(p.a) && p.a > 0) { lo = Math.min(lo, p.a * 0.8); hi = Math.max(hi, p.a * 1.25); }
    }); });
    var labelW = o.labelWidth || 170, noteW = o.noteWidth === undefined ? 230 : o.noteWidth;
    var width = o.width || Math.max(760, element.clientWidth - 26);
    var rowH = o.rowHeight || 26, solarH = 64, top = 8, axisH = 46;
    var plotW = width - labelW - noteW - (noteW ? 16 : 36), x0 = labelW;      // room for the last axis label
    var height = top + axisH;
    rows.forEach(function (row) { height += row.solar ? solarH : rowH; });
    function x(a) { return x0 + plotW * (Math.log10(a) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)); }
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + " " + height + '">'];
    // light vertical guides at the powers of ten
    var ticks = [];
    for (var e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e += 1) { ticks.push(Math.pow(10, e)); }
    ticks.forEach(function (t) {
      s.push('<line x1="' + x(t) + '" y1="' + top + '" x2="' + x(t) + '" y2="' + (height - axisH) + '" stroke="#f0efea"/>');
    });
    var y = top;
    rows.forEach(function (row) {
      var h = row.solar ? solarH : rowH, cy = y + (row.solar ? h - 16 : h / 2);
      if (row.solar) {
        s.push('<rect x="0" y="' + y + '" width="' + width + '" height="' + h + '" fill="#f3f2ee"/>');
        s.push('<line x1="0" y1="' + (y + h) + '" x2="' + width + '" y2="' + (y + h) + '" stroke="#8f8e88" stroke-width="0.8"/>');
      } else {
        s.push('<line x1="' + x0 + '" y1="' + cy + '" x2="' + (x0 + plotW) + '" y2="' + cy + '" stroke="#e4e3df"/>');
      }
      s.push(PA.starMark(row.stars || "single", x0 - 9, cy));
      var label = '<text x="' + (labelW - 24) + '" y="' + (cy + 4) + '" text-anchor="end" font-size="12.5" fill="' +
        (row.href ? "#1b64be" : "#1c1c1a") + '"' + (row.solar ? ' font-weight="600"' : "") + ">" + PA.esc(row.label) + "</text>";
      s.push(row.href ? '<a href="' + PA.esc(row.href) + '">' + label + "</a>" : label);
      var notDrawn = 0;
      // large planets first, so that small ones stay visible on top
      var order = row.planets.slice().sort(function (a, b) { return (b.usable ? b.value : -1) - (a.usable ? a.value : -1); });
      order.forEach(function (p) {
        if (PA.isNull(p.a) || !(p.a > 0)) { notDrawn += 1; return; }
        var px = x(p.a), tip = ' data-tip="' + PA.esc(p.tip || p.name) + '"';
        if (!p.usable) {
          s.push('<g' + tip + ' stroke="' + PA.UNTYPED + '" stroke-width="1.6"><circle cx="' + px + '" cy="' + cy + '" r="8" fill="transparent" stroke="none"/>' +
            '<line x1="' + (px - 4) + '" y1="' + (cy - 4) + '" x2="' + (px + 4) + '" y2="' + (cy + 4) + '"/>' +
            '<line x1="' + (px - 4) + '" y1="' + (cy + 4) + '" x2="' + (px + 4) + '" y2="' + (cy - 4) + '"/></g>');
          return;
        }
        var bin = PA.binIndex(p.value, edges), color = PA.BIN_COLORS[bin], r = Math.sqrt(areas[bin] / Math.PI) * 1.3;
        s.push('<circle' + tip + ' cx="' + px + '" cy="' + cy + '" r="' + r.toFixed(1) + '" fill="' + (p.hollow ? "#fff" : color) +
          '" stroke="' + (p.hollow ? color : "#fff") + '" stroke-width="' + (p.hollow ? 1.7 : 0.9) + '"/>');
        if (row.solar) {
          s.push('<text transform="translate(' + (px + 2) + "," + (cy - 11) + ') rotate(-50)" font-size="10.5" fill="#5f5e59">' + PA.esc(p.name) + "</text>");
        }
      });
      var note = row.note || "";
      if (notDrawn) { note += (note ? "  " : "") + "(" + notDrawn + " not drawn: no distance)"; }
      if (noteW) {
        s.push('<text x="' + (x0 + plotW + 14) + '" y="' + (cy + 4) + '" font-size="11.5" fill="#1c1c1a" font-family="SF Mono, Menlo, Consolas, monospace">' + PA.esc(note) + "</text>");
      }
      y += h;
    });
    // axis
    var ay = height - axisH + 4;
    s.push('<line x1="' + x0 + '" y1="' + ay + '" x2="' + (x0 + plotW) + '" y2="' + ay + '" stroke="#8f8e88"/>');
    ticks.forEach(function (t) {
      s.push('<line x1="' + x(t) + '" y1="' + ay + '" x2="' + x(t) + '" y2="' + (ay + 5) + '" stroke="#8f8e88"/>');
      s.push('<text x="' + x(t) + '" y="' + (ay + 18) + '" text-anchor="middle" font-size="11.5" fill="#5f5e59">' + (t >= 1 ? t : Number(t.toPrecision(1))) + "</text>");
    });
    s.push('<text x="' + (x0 + plotW / 2) + '" y="' + (ay + 36) + '" text-anchor="middle" font-size="12" fill="#1c1c1a">Distance from the star (AU, 1 AU = Sun to Earth), logarithmic</text>');
    s.push("</svg>");
    element.innerHTML = s.join("");
  };
  // The legend that goes with PA.drawRows.
  PA.legend = function (branch) {
    var display = PA.settings.display;
    var edges = branch === "radius" ? display.radius_bin_edges : display.mass_bin_edges;
    var unit = branch === "radius" ? "Earth radii" : "Earth masses";
    var names = ["below " + edges[0], edges[0] + " to " + edges[1], edges[1] + " to " + edges[2], edges[2] + " or more"];
    var html = '<div class="legend"><span>Planet ' + branch + " (" + unit + "):</span>";
    names.forEach(function (name, i) { html += '<span><i style="background:' + PA.BIN_COLORS[i] + '"></i>' + name + "</span>"; });
    if (branch === "mass") { html += '<span><i style="background:#fff;box-shadow:inset 0 0 0 1.7px #5f5e59"></i>hollow: minimum mass' + PA.zh("空心：最小质量") + "</span>"; }
    html += '<span><b style="color:' + PA.UNTYPED + '">×</b> no usable ' + branch + PA.zh("没有可用的值") + "</span>";
    html += "<span>Blue and green are S, purple and red are L" + (branch === "mass" ? " (S below " + PA.settings.mass_branch.small_below + ")" : "") + ".</span></div>";
    function star(kind, words, zh) {
      return '<span><svg width="22" height="16" viewBox="0 0 22 16" style="vertical-align:-3px">' + PA.starMark(kind, 10, 9) + "</svg>" + words + PA.zh(zh) + "</span>";
    }
    html += '<div class="legend"><span>Start of a row:</span>' + star("single", "one star", "单星") +
      star("pair", "the planets orbit both stars of a binary", "行星绕双星运行") +
      star("companion", "the planets orbit this star, which has a companion star", "行星绕这颗星，它另有伴星") +
      "<span>Dot size names the bin, not the real size.</span></div>";
    return html;
  };
  // Rows for PA.drawRows from a list of system names (planets of the primary analysis only).
  PA.systemRows = function (ids, branch) {
    if (!ids.length) { return []; }
    var marks = ids.map(function () { return "?"; }).join(",");
    var planets = PA.q("SELECT * FROM planets WHERE in_primary = 1 AND system_id IN (" + marks + ") ORDER BY pl_orbper", ids);
    var classes = {};
    PA.q("SELECT system_id, sequence, primary_class FROM classes WHERE branch = ? AND system_id IN (" + marks + ")", [branch].concat(ids))
      .forEach(function (c) { classes[c.system_id] = c; });
    var stars = {};
    PA.q("SELECT system_id, orbit_center, n_stars FROM systems WHERE system_id IN (" + marks + ")", ids)
      .forEach(function (system) { stars[system.system_id] = PA.starKind(system); });
    return ids.map(function (id) {
      var mine = planets.filter(function (p) { return p.system_id === id; });
      var c = classes[id];
      return { label: PA.showName(id), href: PA.systemUrl(id), stars: stars[id], planets: mine.map(function (p) { return PA.mark(p, branch); }),
        note: c ? c.sequence.split("  [")[0] + " → " + c.primary_class : mine.length + (mine.length === 1 ? " planet" : " planets") };
    });
  };
})();

/* Fills every element that has data-set="a.b" with that value from the settings stored in the database,
   so that the text of a page can never disagree with the configuration file. */
PA.fillSettings = function () {
  Array.prototype.forEach.call(document.querySelectorAll("[data-set]"), function (node) {
    var value = PA.settings;
    node.getAttribute("data-set").split(".").forEach(function (key) { value = value == null ? value : value[key]; });
    if (value !== undefined && value !== null) { node.textContent = value; }
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-sql]"), function (node) {
    try { node.textContent = PA.int(PA.one(node.getAttribute("data-sql"))); } catch (error) { node.textContent = "?"; }
  });
};
