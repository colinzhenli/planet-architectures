/* One system: header, class in both branches, 2D rows, 3D model, planet table, descriptors, raw values. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  function value(v, up, down, limit, digits) {
    if (PA.isNull(v)) { return '<span class="null">—</span>'; }
    var text = (limit === 1 ? "&lt; " : limit === -1 ? "&gt; " : "") + PA.num(v, digits);
    if (!limit && !PA.isNull(up) && !PA.isNull(down)) { text += '<span class="err">+' + PA.num(up, 2) + " −" + PA.num(Math.abs(down), 2) + "</span>"; }
    return text;
  }
  function groups(sequence) {
    return sequence.split(/\s+/).filter(Boolean).map(function (token) {
      if (token === "S" || token === "L") { return '<span class="g ' + token + '">' + token + "</span>"; }
      if (token === "?") { return '<span class="g U">?</span>'; }
      return '<span class="muted small">' + PA.esc(token) + "</span>";
    }).join("");
  }
  var YES = { yes: "yes", no: "no", unknown: "unknown" };
  function tri(v) { return '<span class="chip ' + (YES[v] || "unknown") + '">' + PA.esc(v == null ? "unknown" : v) + "</span>"; }

  // A top view of the stars of the system, each with the orbits of its planets. Not to scale:
  // the archive table we use has no distance between the two stars.
  // stars: [{name, href, here, pair, planets: [{bin, usable}], note}]
  function starsDiagram(stars, caption) {
    var width = 760, height = 230, cy = 104, step = width / stars.length, out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + " " + height + '" width="100%" style="display:block;margin:0 auto;max-width:' + width + 'px">');
    if (stars.length > 1) {
      out.push('<line x1="' + (step / 2) + '" y1="' + cy + '" x2="' + (step * 1.5) + '" y2="' + cy + '" stroke="#b9b8b3" stroke-dasharray="4 5"/>');
      out.push('<text x="' + step + '" y="' + (cy - 8) + '" text-anchor="middle" font-size="11.5" fill="#8f8e88">separation: not in our data</text>');
    }
    stars.forEach(function (star, i) {
      var cx = step * (i + 0.5), n = star.planets.length, gap = Math.min(15, 70 / Math.max(n, 1));
      out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (20 + n * gap + 6) + '" fill="#fff"/>');
      star.planets.forEach(function (planet, k) {
        var r = 20 + (k + 1) * gap, angle = -0.5 + k * 2.4, px = cx + r * Math.cos(angle), py = cy + r * Math.sin(angle);
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#d9d7cf"/>');
        out.push('<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4.2" fill="' + (planet.usable ? PA.BIN_COLORS[planet.bin] : PA.UNTYPED) + '" stroke="#fff"/>');
      });
      if (star.pair) {
        out.push('<circle cx="' + (cx - 6.5) + '" cy="' + cy + '" r="6.5" fill="' + PA.STAR + '"/><circle cx="' + (cx + 6.5) + '" cy="' + cy + '" r="6.5" fill="' + PA.STAR + '"/>');
      } else if (star.hollow) {
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="#fff" stroke="' + PA.STAR + '" stroke-width="2"/>');
      } else {
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="' + PA.STAR + '"/>');
      }
      var name = '<text x="' + cx + '" y="' + (height - 26) + '" text-anchor="middle" font-size="14" font-weight="600" fill="' + (star.href ? "#1b64be" : "#1c1c1a") + '">' + PA.esc(star.name) + "</text>";
      out.push(star.href ? '<a href="' + star.href + '">' + name + "</a>" : name);
      out.push('<text x="' + cx + '" y="' + (height - 8) + '" text-anchor="middle" font-size="12" fill="#5f5e59">' + PA.esc(star.note) + "</text>");
    });
    out.push("</svg>");
    return '<div class="card binary">' + out.join("") + '<p class="small muted" style="margin:6px 0 0">' + caption + "</p></div>";
  }
  function diagramPlanets(list) {
    return list.map(function (p) {
      return { usable: p.radius_status === "measured", bin: PA.binIndex(p.pl_rade, PA.settings.display.radius_bin_edges) };
    });
  }

  PA.nav();
  PA.db().then(function () {
    var id = PA.param("id") || "TRAPPIST-1";
    var system = PA.q("SELECT * FROM systems WHERE system_id = ? COLLATE NOCASE", [id])[0];
    if (!system) { el("head").innerHTML = '<div class="note warn">No system is called "' + PA.esc(id) + '". <a href="gallery.html">Back to the gallery</a>.</div>'; return; }
    id = system.system_id;
    document.title = PA.showName(id) + " · Planetary-system architectures";
    var planets = PA.q("SELECT * FROM planets WHERE system_id = ? ORDER BY (pl_orbper IS NULL), pl_orbper, pl_name", [id]);
    var kept = planets.filter(function (p) { return p.in_primary; });
    var classes = {};
    PA.q("SELECT * FROM classes WHERE system_id = ?", [id]).forEach(function (c) { classes[c.branch] = c; });
    var pilot = (PA.settings.pilot_systems || []).filter(function (p) { return p.name === id; })[0];
    var starKind = PA.starKind(system);
    // The other star of the binary, when it has planets of its own (found by the membership audit).
    var partner = null, pairCount = null;
    PA.q("SELECT hosts, planets FROM membership_audit WHERE \"check\" = 'planet count vs sy_pnum'").forEach(function (row) {
      var names = row.hosts.split(" + ");
      if (names.indexOf(id) >= 0) { partner = names.filter(function (n) { return n !== id; })[0]; pairCount = row.planets; }
    });
    var partnerPlanets = partner ? PA.q("SELECT * FROM planets WHERE system_id = ? AND in_primary = 1 ORDER BY (pl_orbper IS NULL), pl_orbper", [partner]) : [];

    // ----- header -----
    var samples = [["radius_sample", "radius sample"], ["true_mass_sample", "true-mass sample"], ["minimum_mass_sample", "minimum-mass sample"], ["common_sample", "common sample"]]
      .filter(function (s) { return system[s[0]]; }).map(function (s) { return '<span class="chip measured">' + s[1] + "</span>"; });
    var head = '<div class="kicker"><a href="gallery.html">Data gallery</a> / system</div><h1>' + PA.esc(PA.showName(id)) + "</h1>" +
      '<div class="sys-chips"><span class="chip">' + system.n_primary + (system.n_primary === 1 ? " planet" : " planets") + " used</span>" +
      (system.n_controversial ? '<span class="chip limit">' + system.n_controversial + " disputed, set aside</span>" : "") +
      '<span class="chip">' + PA.esc(system.methods) + "</span>" +
      '<span class="chip">found ' + system.first_year + (system.last_year !== system.first_year ? "–" + system.last_year : "") + "</span>" +
      (system.orbit_center === "binary" ? '<span class="chip minimum">planets orbit two stars</span>' : "") +
      (system.n_stars > 1 ? '<span class="chip">' + system.n_stars + " stars in the system</span>" : "") +
      (samples.length ? samples.join("") : system.n_primary >= 2 ? '<span class="chip unknown">in no sample</span>' : "") + "</div>";
    if (pilot) { head += '<div class="note"><b>Pilot system.</b> Chosen in advance because: ' + PA.esc(pilot.why) + ".</div>"; }
    head += '<div class="sys-facts">' + [
      ["Host star mass", PA.num(system.st_mass_host), "solar masses", "恒星质量"], ["Star temperature", PA.num(system.st_teff), "K", "恒星温度"],
      ["Star radius", PA.num(system.st_rad), "solar radii", "恒星半径"], ["Metal content [Fe/H]", PA.num(system.st_met), "dex", "金属丰度"],
      ["Shortest period", PA.num(system.shortest_period_days), "days", "最短周期"], ["Longest period", PA.num(system.longest_period_days), "days", "最长周期"]
    ].map(function (f) { return '<div class="tile"><div class="n">' + f[1] + '</div><div class="l">' + f[0] + " (" + f[2] + ")" + PA.zh(f[3]) + "</div></div>"; }).join("") + "</div>";
    head += '<p class="small muted" style="margin-top:10px">Archive page: <a target="_blank" rel="noopener" href="https://exoplanetarchive.ipac.caltech.edu/overview/' +
      encodeURIComponent(system.hostname) + '">NASA Exoplanet Archive overview of ' + PA.esc(system.hostname) + "</a></p>";
    // ----- the stars: a binary is drawn, not only counted -----
    var n = function (count) { return count + (count === 1 ? " planet" : " planets"); };
    if (partner) {
      head += "<h2>The two stars" + PA.zh("双星：两颗恒星各有自己的行星") + "</h2>" + starsDiagram([
        { name: id, here: true, planets: diagramPlanets(kept), note: n(kept.length) + " · this page" },
        { name: partner, href: PA.systemUrl(partner), planets: diagramPlanets(partnerPlanets), note: n(partnerPlanets.length) + " · open its page" }],
        "<b>" + PA.esc(id) + "</b> and <b>" + PA.esc(partner) + "</b> are the two stars of one binary, and each has planets of its own. The archive counts the planets of both stars together: " +
        "every planet row says <code>sy_pnum = " + pairCount + "</code>. We keep one system per star, because a planet orbits one star and a class describes the order around that star." +
        PA.zh("档案库把两颗星的行星合在一起计数（每行都写 sy_pnum = " + pairCount + "）；我们按恒星分开，每颗星一个系统。") + " Drawing not to scale; dot colours are the radius bins.");
    } else if (starKind === "pair") {
      head += "<h2>The two stars" + PA.zh("双星：行星绕两颗恒星运行") + "</h2>" + starsDiagram([
        { name: id, here: true, pair: true, planets: diagramPlanets(kept), note: n(kept.length) + " around both stars" }],
        "The planets of this system orbit <b>both stars</b> of a close binary (the archive’s circumbinary flag). The pair is one centre and the system gets its own identifier." +
        PA.zh("这些行星绕一对密近双星运行；这对双星当作一个中心，系统单独标识。") + " Drawing not to scale; dot colours are the radius bins.");
    } else if (starKind === "companion") {
      var others = system.n_stars - 1;
      head += "<h2>The stars" + PA.zh("这颗恒星另有伴星") + "</h2>" + starsDiagram([
        { name: id, here: true, planets: diagramPlanets(kept), note: n(kept.length) + " · this page" },
        { name: others === 1 ? "companion star" : others + " companion stars", hollow: true, planets: [], note: "no planets in the archive" }],
        "The archive lists " + system.n_stars + " stars in this stellar system (<code>sy_snum</code>). The planets orbit <b>" + PA.esc(id) + "</b>; no planet is listed for the other " +
        (others === 1 ? "star" : "stars") + "." + PA.zh("档案库记录这个恒星系统有 " + system.n_stars + " 颗恒星；行星都绕 " + PA.esc(id) + "，其余恒星没有已知行星。") + " Drawing not to scale.");
    }
    el("head").innerHTML = head;

    // ----- class in both branches -----
    var html = '<div class="branches">';
    [["radius", "Radius branch", "半径分支", "S below 2 Earth radii, L from 2"], ["mass", "Mass branch", "质量分支", "S below 10 Earth masses, L from 10"]].forEach(function (b) {
      var c = classes[b[0]], placed = kept.filter(function (p) { return p.period_status === "measured"; });
      html += '<div class="card branch"><h4>' + b[1] + PA.zh(b[2]) + ' <span class="muted small" style="font-weight:400">' + b[3] + "</span></h4>";
      if (c) {
        html += '<div class="seq">' + groups(c.sequence.split("  [")[0]) + '<span class="arrow">→</span><span class="cls ' + c.primary_class + '">' + c.primary_class + "</span></div>" +
          '<div class="why">Finer tags: <span class="mono">' + PA.esc(c.tag_sequence.split("  [")[0]) + "</span>" +
          (c.reason_if_unresolved ? " · class U because: " + PA.esc(c.reason_if_unresolved) : "") +
          (c.sample ? " · in the " + c.sample.replace(/_/g, " ") : "") + (c.n_near_boundary ? " · " + c.n_near_boundary + " planet(s) within 2 error bars of the boundary" : "") + "</div>";
      } else {
        var sequence = placed.map(function (p) { return p[b[0] + "_group"]; }).join(" ");
        html += '<div class="seq">' + groups(sequence || "?") + '<span class="arrow">→</span><span class="cls locked">class locked</span></div>' +
          '<div class="why">Planet labels are shown; the class of this system is not assigned yet. The full catalogue stays locked until ' +
          "the main research question is agreed with the supervisor." + PA.zh("行星标签已显示；系统的类别要等主问题商定后才会计算。") + "</div>";
      }
      html += "</div>";
    });
    el("classes").innerHTML = html + "</div>";

    // ----- 2D -----
    ["radius", "mass"].forEach(function (branch) {
      var c = classes[branch];
      var row = { label: PA.showName(id) + " · " + branch, stars: starKind, planets: kept.map(function (p) { return PA.mark(p, branch); }),
        note: c ? c.sequence.split("  [")[0] + " → " + c.primary_class : "" };
      var rows = [PA.solarRow(branch), row];
      if (partner) {                                    // the other star of the binary, as its own row
        var other = PA.systemRows([partner], branch)[0];
        other.label = partner + " · other star";
        rows.push(other);
      }
      PA.drawRows(el("plot-" + branch), rows, { branch: branch, rowHeight: 44, labelWidth: 190 });
      el("legend-" + branch).innerHTML = PA.legend(branch);
    });

    // ----- 3D -----
    if (window.System3D && window.THREE) {
      var data = {
        name: PA.showName(id),
        star: { mass_msun: system.st_mass_host, teff_k: system.st_teff, radius_rsun: system.st_rad, pair: starKind === "pair",
          note: starKind === "pair" ? "two stars at the centre, not to scale"
            : partner ? "one star of a binary; " + partner + " has " + n(partnerPlanets.length) + " of its own"
            : starKind === "companion" ? "has a companion star without known planets" : "" },
        planets: planets.map(function (p) {
          return { name: p.pl_name, letter: p.pl_name.split(" ").pop(), period_days: p.period_status === "measured" ? p.pl_orbper : null,
            a_au: p.a_au, a_source: p.a_source, radius_rearth: p.pl_rade, radius_status: p.radius_status, mass_mearth: p.pl_bmasse, mass_kind: p.mass_kind,
            eccentricity: p.pl_orbeccen, ecc_status: p.ecc_status, inclination_deg: p.pl_orbincl, radius_group: p.radius_group, mass_group: p.mass_group,
            radius_tag: p.radius_tag, mass_tag: p.mass_tag, discovery_method: p.discoverymethod, discovery_year: p.disc_year, in_primary: !!p.in_primary };
        }),
        solar: PA.q("SELECT name, a_au, period_days, radius_rearth, mass_mearth FROM solar_system ORDER BY a_au"),
        settings: { radius_small_below: PA.settings.radius_branch.small_below, mass_small_below: PA.settings.mass_branch.small_below,
          radius_bins: PA.settings.display.radius_bin_edges, mass_bins: PA.settings.display.mass_bin_edges }
      };
      try { window.System3D.mount(el("view3d"), data, {}); }
      catch (error) { el("view3d").innerHTML = '<div class="note warn">The 3D view could not start: ' + PA.esc(error.message) + "</div>"; }
    } else {
      el("view3d").innerHTML = '<div class="note warn">The 3D view needs three.js, which is loaded from the internet (cdn.jsdelivr.net). It did not load.</div>';
    }

    // ----- planet table -----
    var t = '<div class="table-wrap"><table class="data planets"><thead><tr><th>Planet</th><th class="num">Period (days)</th><th class="num">Distance (AU)</th>' +
      '<th class="num">Radius (Earth)</th><th>Radius is</th><th>R</th><th class="num">Mass (Earth)</th><th>Mass is</th><th>M</th>' +
      '<th class="num">Eccentricity</th><th>Eccentricity is</th><th>Found by</th><th>Source of the values</th></tr></thead><tbody>';
    planets.forEach(function (p) {
      t += "<tr" + (p.in_primary ? "" : ' class="out" title="Disputed planet: kept on file, not used"') + "><td><b>" + PA.esc(p.pl_name) + "</b>" + (p.in_primary ? "" : ' <span class="chip limit">disputed</span>') + "</td>" +
        '<td class="num">' + value(p.pl_orbper, p.pl_orbpererr1, p.pl_orbpererr2, p.pl_orbperlim, 6) + "</td>" +
        '<td class="num">' + PA.num(p.a_au) + ' <span class="err">' + PA.esc(p.a_source) + "</span></td>" +
        '<td class="num">' + value(p.pl_rade, p.pl_radeerr1, p.pl_radeerr2, p.pl_radelim) + "</td><td>" + PA.statusChip(p.radius_status) + "</td><td>" + groups(p.radius_group) + "</td>" +
        '<td class="num">' + value(p.pl_bmasse, p.pl_bmasseerr1, p.pl_bmasseerr2, p.pl_bmasselim) + "</td><td>" + PA.statusChip(p.mass_kind) + "</td><td>" + groups(p.mass_group) + "</td>" +
        '<td class="num">' + value(p.pl_orbeccen, p.pl_orbeccenerr1, p.pl_orbeccenerr2, p.pl_orbeccenlim) + "</td><td>" + PA.statusChip(p.ecc_status) + "</td>" +
        "<td>" + PA.esc(p.discoverymethod) + ", " + p.disc_year + '</td><td class="muted small">' + PA.esc(p.pl_refname || "") + "</td></tr>";
    });
    el("planets").innerHTML = t + '</tbody></table></div><p class="small muted" style="margin-top:8px">R and M are the planet’s group in the radius and the mass branch. ' +
      "Only a measured radius, a true mass or a minimum mass gives a group; a limit or a model value gives “?”." +
      PA.zh("只有实测半径、真实质量或最小质量才能定组；限值或模型值记为“?”。") + "</p>";

    // ----- descriptors -----
    if (classes.radius) {
      var r = classes.radius, m = classes.mass;
      var items = [
        ["Content", "<code>" + r.content + "</code> by radius · <code>" + m.content + "</code> by mass", "组成"],
        ["Hot giant (giant planet under " + PA.settings.descriptors.hot_giant_period_days + " days)", "radius " + tri(r.hot_giant) + " mass " + tri(m.hot_giant), "热巨行星"],
        ["Compact (every period under " + PA.settings.descriptors.compact_period_days + " days)", tri(r.compact), "紧凑"],
        ["Largest period ratio", PA.isNull(r.largest_period_ratio) ? "—" : PA.num(r.largest_period_ratio) + " after " + PA.esc(r.largest_gap_after) + " " + tri(r.large_gap), "最大周期比；大于 " + PA.settings.descriptors.large_gap_period_ratio + " 算大间隙"],
        ["Period span (powers of ten)", PA.num(r.log_period_span), "周期跨度"],
        ["Median period ratio · scatter of the spacing", PA.num(r.median_period_ratio) + " · " + PA.num(r.spacing_scatter), "周期比中位数 · 间距离散度"],
        ["Size scatter", "radius " + PA.num(r.size_scatter) + " · mass " + PA.num(m.size_scatter), "大小离散度（对数）"],
        ["Ordering score (+1 = O, −1 = I)", "radius " + PA.num(r.ordering_score) + " · mass " + PA.num(m.ordering_score), "排序得分"],
        ["Fitted eccentricities", r.n_eccentricities_measured + " of " + r.n_members + (PA.isNull(r.max_eccentricity) ? "" : ", largest " + PA.num(r.max_eccentricity)) + " · high: " + tri(r.high_eccentricity), "拟合偏心率"],
        ["Smallest Hill spacing", PA.isNull(m.min_hill_spacing) ? "—" : PA.num(m.min_hill_spacing) + " (" + m.n_hill_pairs + " pairs)", "最小希尔间距"]
      ];
      el("descriptors").innerHTML = "<h2>Descriptors" + PA.zh("描述符：不改变类别的附加说明") + '</h2><div class="desc-grid">' + items.map(function (i) {
        return '<div class="tile"><div class="l">' + i[0] + PA.zh(i[2]) + '</div><div style="margin-top:5px">' + i[1] + "</div></div>"; }).join("") +
        '</div><p class="small muted" style="margin-top:8px">What each descriptor means: <a href="cheatsheet.html#descriptors">cheat sheet</a>.</p>';
    }

    // ----- raw values, with the meaning of every column -----
    var meaning = {};
    PA.q("SELECT column_name, meaning, unit FROM columns WHERE table_name = 'planets'").forEach(function (c) { meaning[c.column_name] = c.meaning + (c.unit ? " (" + c.unit + ")" : ""); });
    var raw = '<div class="table-wrap"><table class="data"><thead><tr><th>column</th>' + planets.map(function (p) { return "<th>" + PA.esc(p.pl_name) + "</th>"; }).join("") + "<th>meaning</th></tr></thead><tbody>";
    Object.keys(planets[0]).forEach(function (key) {
      raw += "<tr><td>" + key + "</td>" + planets.map(function (p) { return PA.isNull(p[key]) ? '<td class="null">—</td>' : "<td>" + (typeof p[key] === "number" ? PA.num(p[key], 6) : PA.esc(p[key])) + "</td>"; }).join("") +
        '<td class="meaning">' + PA.esc(meaning[key] || "") + "</td></tr>";
    });
    el("raw").innerHTML = raw + "</tbody></table></div>";

    // ----- previous and next -----
    var before = PA.one("SELECT system_id FROM systems WHERE system_id < ? ORDER BY system_id DESC LIMIT 1", [id]);
    var after = PA.one("SELECT system_id FROM systems WHERE system_id > ? ORDER BY system_id LIMIT 1", [id]);
    el("pager").innerHTML = (before ? '<a class="btn" href="' + PA.systemUrl(before) + '">← ' + PA.esc(before) + "</a>" : "<span></span>") +
      '<a class="btn" href="gallery.html">Back to the gallery</a>' + (after ? '<a class="btn" href="' + PA.systemUrl(after) + '">' + PA.esc(after) + " →</a>" : "<span></span>");
  }).catch(function (error) { PA.fail(el("head"), error); });
})();
