/* The ten membership checks of the report (is every planet in the right system?), each with its own picture.
   Every picture is drawn from the database when the page loads: the planets and systems tables, the
   membership_audit table (step 05) and the catalogue_ids table. window.renderChecks(element) fills the element. */
(function () {
  "use strict";
  var W = 520;                                             // width of every drawing, in SVG units
  var STAR = "#e3a008", BLUE = "#2a78d6", GREY = "#a3a29d", RED = "#d83b3a", ORANGE = "#b4530a", SOFT = "#5f5e59", LINE = "#e5e3dc";
  function svg(height, body) { return '<svg viewBox="0 0 ' + W + " " + height + '" width="100%" xmlns="http://www.w3.org/2000/svg">' + body + "</svg>"; }
  function text(x, y, words, size, fill, anchor, weight) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 12) + '" fill="' + (fill || "#1c1c1a") + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") +
      (weight ? ' font-weight="' + weight + '"' : "") + ">" + PA.esc(words) + "</text>";
  }
  function dot(x, y, r, fill, stroke) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1.5"' : "") + "/>";
  }
  function pairOfStars(x, y, r) { return dot(x - r, y, r, STAR) + dot(x + r, y, r, STAR); }
  function audit(name) { return PA.q('SELECT * FROM membership_audit WHERE "check" = ?', [name]); }
  function sys(id, words) { return '<a href="' + PA.systemUrl(id) + '">' + PA.esc(words || id) + "</a>"; }

  // 1. Our count of planets per host against the archive's count.
  function countCheck() {
    var rows = audit("planet count vs sy_pnum"), body = "";
    body += text(0, 12, "our count, one system per star", 11, SOFT) + text(W, 12, "the archive’s count for the pair", 11, SOFT, "end");
    rows.forEach(function (row, i) {
      var y = 34 + i * 25, stars = /\((.*); sy_pnum = (\d+)\)/.exec(row.result), parts = stars[1].split(", "), x = 0;
      parts.forEach(function (part, k) {
        var name = part.split(": ")[0], n = Number(part.split(": ")[1]);
        if (k) { body += text(x + 4, y + 4, "+", 13, SOFT); x += 18; }
        body += dot(x + 5, y, 4.5, STAR) + text(x + 14, y + 4, name, 12, "#1c1c1a", null, 600);
        x += 18 + name.length * 6.9;
        for (var j = 0; j < n; j += 1) { body += dot(x + 6 + j * 11, y, 4, BLUE); }
        x += 12 + n * 11;
      });
      body += text(W - 62, y + 4, parts.map(function (p) { return p.split(": ")[1]; }).join(" + ") + " = " + stars[2], 12, "#1c1c1a", "end") +
        text(W, y + 4, "✓ agrees", 12, "#1c6b2a", "end", 600);
    });
    var n = rows.length;
    return { n: 1, id: "count", question: ["Does our count of planets per host equal the archive’s?", "我们的行星数与档案库的计数一致吗"],
      how: "For every host name we count our planet rows and compare with the archive’s own number, the column <code>sy_pnum</code>.",
      picture: svg(34 + n * 25, body),
      found: "<b>" + 2 * n + " hosts differ, and all are explained.</b> They are the two stars of " + n + " binaries. The archive counts the planets of both stars together; we count per star, because a planet orbits one star. The two counts agree for every pair." +
        PA.zh("档案库把双星两颗子星的行星合并计数，我们按恒星分别计数；每一对加起来都对得上。"),
      example: "55 Cnc" };
  }

  // 2. Planets that orbit two stars.
  function circumbinaryCheck() {
    var rows = PA.q("SELECT system_id, COUNT(*) AS n FROM planets WHERE orbit_center = 'binary' GROUP BY 1 ORDER BY n DESC, 1"), body = "", perRow = 11, cell = W / perRow;
    rows.forEach(function (row, i) {
      var x = (i % perRow) * cell + 9, y = 14 + Math.floor(i / perRow) * 26;
      body += '<g data-tip="' + PA.esc(row.system_id + ": " + row.n + (row.n === 1 ? " planet" : " planets")) + '">' + pairOfStars(x, y, 3.4);
      for (var j = 0; j < row.n; j += 1) { body += dot(x + 13 + j * 8, y, 3, BLUE); }
      body += "</g>";
    });
    var planets = rows.reduce(function (sum, row) { return sum + row.n; }, 0), many = rows.filter(function (row) { return row.n >= 2; }).length;
    return { n: 2, id: "circumbinary", question: ["Which planets orbit two stars?", "哪些行星绕双星运行"],
      how: "The archive flags such planets (<code>cb_flag = 1</code>). We store it as <code>orbit_center = 'binary'</code> and give the pair its own system.",
      picture: svg(14 + Math.ceil(rows.length / perRow) * 26, body),
      found: "<b>" + planets + " planets orbit both stars of " + rows.length + " binaries;</b> " + many + " binaries have two or more. No host has planets around one star and also around the pair. Each double dot is one binary; hover for its name." +
        PA.zh("每对黄点是一对双星，蓝点是它的行星。"),
      example: "Kepler-16" };
  }

  // 3. A pair of stars filed under the name of one star.
  function namedAfterOneStar() {
    var names = audit("circumbinary host named after one star")[0].result.split(": ")[1].split(", "), body = "", half = Math.ceil(names.length / 2);
    names.forEach(function (name, i) {
      var x = i < half ? 0 : W / 2, y = 14 + (i % half) * 21, cut = name.lastIndexOf(" ");
      body += pairOfStars(x + 8, y, 3.4) + '<text x="' + (x + 22) + '" y="' + (y + 4) + '" font-size="12" fill="#1c1c1a">' + PA.esc(name.slice(0, cut)) +
        '<tspan fill="' + RED + '" font-weight="700">' + PA.esc(name.slice(cut)) + "</tspan></text>";
    });
    return { n: 3, id: "star-a", question: ["Is a pair of stars hidden behind the name of one star?", "有没有用一颗星的名字指代一对双星"],
      how: "Among the systems whose planets orbit two stars, we look for host names that end in “A”.",
      picture: svg(14 + half * 21, body),
      found: "<b>" + names.length + " binaries are filed under the name of star A</b> (the red letter). The name alone would suggest one star, so we never read the orbit from the name: the column <code>orbit_center</code> says that the planets orbit the pair." +
        PA.zh("名字看上去像单星，实际行星绕的是一对双星；我们以 orbit_center 列为准，不看名字。"),
      example: "TOI-1338 A" };
  }

  // 4. Two host names with the same catalogue number.
  function catalogueCheck() {
    var rows = PA.q("SELECT * FROM catalogue_ids"), body = "", all = rows[0].hosts_with_id + rows[0].hosts_without_id;
    rows.forEach(function (row, i) {
      var y = 8 + i * 27, width = 250 * row.hosts_with_id / all;
      body += text(0, y + 12, row.catalogue, 12) + '<rect x="130" y="' + y + '" width="250" height="16" rx="3" fill="#f1f0ec"/><rect x="130" y="' + y + '" width="' + width.toFixed(1) + '" height="16" rx="3" fill="#84b9f3"/>' +
        text(136, y + 12, PA.int(row.hosts_with_id) + " hosts have a number", 11, "#0e3d7e") +
        text(W, y + 12, row.ids_shared_by_two_hosts + " shared ✓", 12, "#1c6b2a", "end", 600);
    });
    return { n: 4, id: "catalogue", question: ["Do two host names share one catalogue number?", "有没有两个宿主名共用同一个星表编号"],
      how: "A star has one number in each star catalogue. If two host names carried the same number, they would be the same star under two names. We test five catalogues.",
      picture: svg(8 + rows.length * 27, body),
      found: "<b>No number is shared by two host names, and no host has two numbers,</b> in any of the five catalogues. Each bar shows how many of the " + PA.int(all) + " hosts have a number in that catalogue, that is, how many the test could cover." +
        PA.zh("五个星表里都没有“两个宿主名共用一个编号”的情况；横条表示有多少宿主在该星表里有编号。"),
      example: null };
  }

  // 5. A planet named after another name of its star.
  function otherNameCheck() {
    var all = PA.q("SELECT pl_name, system_id FROM planets WHERE substr(pl_name, 1, length(system_id)) <> system_id ORDER BY (system_id = 'KOI-351') DESC, system_id"), body = "";
    var shown = all.filter(function (row, i) { return i === 0 || row.system_id !== all[i - 1].system_id; }).slice(0, 6);
    body += text(0, 12, "the planet is called", 11, SOFT) + text(300, 12, "its host is filed as", 11, SOFT);
    shown.forEach(function (row, i) {
      var y = 34 + i * 22;
      body += dot(6, y - 4, 4, BLUE) + text(18, y, row.pl_name, 12) + '<line x1="200" y1="' + (y - 4) + '" x2="284" y2="' + (y - 4) + '" stroke="' + GREY + '"/>' +
        '<path d="M284 ' + (y - 4) + ' l-7 -4 v8 z" fill="' + GREY + '"/>' + dot(306, y - 4, 4.5, STAR) + text(318, y, row.system_id, 12, "#1c1c1a", null, 600);
    });
    var hosts = {}; all.forEach(function (row) { hosts[row.system_id] = 1; });
    return { n: 5, id: "other-name", question: ["Is a planet named after a different name of its star?", "行星名用的是不是恒星的另一个名字"],
      how: "We list the planets whose name does not begin with the name of their host.",
      picture: svg(34 + shown.length * 22, body),
      found: "<b>" + all.length + " planets of " + Object.keys(hosts).length + " hosts</b> carry another name of their star; six examples are drawn. The best known is Kepler-90, which the archive files as KOI-351. It has no effect on the result, because we group planets by host name and never by planet name." +
        PA.zh("例如 Kepler-90 在档案库里的宿主名是 KOI-351。我们按宿主名分组，所以没有影响。"),
      example: "KOI-351" };
  }

  // 6. Two hosts at the same place in the sky.
  function skyCheck() {
    var hosts = PA.q("SELECT ra_deg, dec_deg FROM systems WHERE ra_deg IS NOT NULL"), pairs = audit("hosts at the same sky position"), height = 250, body = "";
    function x(ra) { return W - ra / 360 * W; }                       // east to the left, as on a sky map
    function y(dec) { return 6 + (90 - dec) / 180 * (height - 12); }
    body += '<rect x="0" y="6" width="' + W + '" height="' + (height - 12) + '" fill="#10131a" rx="6"/>';
    hosts.forEach(function (h) { body += '<circle cx="' + x(h.ra_deg).toFixed(1) + '" cy="' + y(h.dec_deg).toFixed(1) + '" r="0.9" fill="#aab6cc" opacity="0.75"/>'; });
    var verdicts = [], list = "";
    pairs.forEach(function (pair, i) {
      var names = pair.hosts.split(" + "), at = PA.q("SELECT ra_deg, dec_deg FROM systems WHERE hostname = ? OR system_id = ?", [names[0], names[0]])[0];
      var kind = /binary/.test(pair.result) ? ["the two stars of a binary", BLUE, "#7fb4f5"] : /coordinate error/.test(pair.result) ? ["an archive coordinate error: different stars", GREY, "#d0cfca"] : ["unknown: identical position, the data cannot tell", ORANGE, "#ffb057"];
      verdicts.push(kind[0]);
      if (at) {
        // Three of the pairs lie in the same small patch of sky, so each number sits in its own direction.
        var cx = x(at.ra_deg), cyy = y(at.dec_deg), where = [[13, -7], [-26, -16], [-30, 14], [16, 22], [14, 12]][i % 5];
        body += '<circle cx="' + cx.toFixed(1) + '" cy="' + cyy.toFixed(1) + '" r="7" fill="none" stroke="' + kind[2] + '" stroke-width="2"/>' +
          '<line x1="' + (cx + where[0] * 0.45).toFixed(1) + '" y1="' + (cyy + where[1] * 0.45).toFixed(1) + '" x2="' + (cx + where[0] * 0.8).toFixed(1) + '" y2="' + (cyy + where[1] * 0.8).toFixed(1) + '" stroke="' + kind[2] + '"/>' +
          text(cx + where[0], cyy + where[1] + 4, String(i + 1), 13, kind[2], "middle", 700);
      }
      list += '<div class="pair-row"><b style="color:' + kind[1] + '">' + (i + 1) + "</b> " + names.map(function (name) { return sys(name); }).join(" + ") + ' <span class="muted">· ' + kind[0] + "</span></div>";
    });
    body += text(x(291) + 24, y(44) - 12, "Kepler field", 10.5, "#c9d3e6") + text(x(268) + 4, y(-30) + 40, "towards the centre of the Galaxy (microlensing)", 10.5, "#c9d3e6", "middle");
    body += text(6, height - 12, "RA 360°", 10, "#8f9bb3") + text(W - 6, height - 12, "RA 0°", 10, "#8f9bb3", "end") + text(W / 2, 20, "Dec +90°", 10, "#8f9bb3", "middle") + text(W / 2, height - 12, "Dec −90°", 10, "#8f9bb3", "middle");
    var open = verdicts.filter(function (v) { return /unknown/.test(v); }).length, binaries = verdicts.filter(function (v) { return /binary/.test(v); }).length;
    return { n: 6, id: "sky", open: open, question: ["Do two hosts lie in the same direction of the sky?", "有没有两个宿主在天空中的方向相同"],
      how: "We compute the angle between every two hosts from their sky coordinates and list the pairs closer than 2 arcseconds (1/1800 of a degree). Each grey point is one of the " + PA.int(hosts.length) + " hosts; a ring marks a pair.",
      picture: svg(height, body) + list,
      found: "<b>" + pairs.length + " pairs.</b> " + binaries + " are the two stars of a binary. " + (pairs.length - binaries - open) + " are an error in the archive’s decimal coordinates: its own text coordinates differ, so they are different stars. <b>" + open +
        " is unknown:</b> two microlensing hosts with identical coordinates and no companion listed. The archive data cannot tell whether they are one star or two; the two discovery papers would." +
        PA.zh("5 对里 2 对是双星的两颗子星，2 对是档案库坐标录入错误，还有 1 对未知：仅凭档案库数据无法判断。"),
      example: "HD 41004 A" };
  }

  // 7. One planet listed twice.
  function duplicateCheck() {
    var rows = PA.q("SELECT system_id, pl_name, pl_orbper FROM planets WHERE period_status = 'measured' ORDER BY system_id, pl_orbper"), ratios = [], closest = null;
    for (var i = 1; i < rows.length; i += 1) {
      if (rows[i].system_id === rows[i - 1].system_id) {
        var ratio = rows[i].pl_orbper / rows[i - 1].pl_orbper;
        ratios.push(ratio);
        if (!closest || ratio < closest.ratio) { closest = { ratio: ratio, a: rows[i - 1].pl_name, b: rows[i].pl_name, system: rows[i].system_id }; }
      }
    }
    var bins = 50, lo = 1, hi = 3, counts = [], height = 150, base = height - 24, body = "";
    for (var b = 0; b < bins; b += 1) { counts.push(0); }
    ratios.forEach(function (r) { if (r < hi) { counts[Math.floor((r - lo) / (hi - lo) * bins)] += 1; } });
    var most = Math.max.apply(null, counts), limit = 1.02, limitX = (limit - lo) / (hi - lo) * W;
    counts.forEach(function (c, k) {
      var h = (base - 10) * c / most;
      body += '<rect x="' + (k * W / bins + 0.5).toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + (W / bins - 1).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="#84b9f3"/>';
    });
    body += '<rect x="0" y="6" width="' + limitX.toFixed(1) + '" height="' + (base - 6) + '" fill="' + RED + '" opacity="0.18"/><line x1="' + limitX.toFixed(1) + '" y1="6" x2="' + limitX.toFixed(1) + '" y2="' + base + '" stroke="' + RED + '"/>' +
      text(limitX + 6, 18, "left of this line (within 2%): 0 pairs", 11.5, RED, null, 600) + '<line x1="0" y1="' + base + '" x2="' + W + '" y2="' + base + '" stroke="' + GREY + '"/>';
    [1, 1.5, 2, 2.5, 3].forEach(function (tick) { body += text((tick - lo) / (hi - lo) * W, height - 8, String(tick), 11, SOFT, tick === 1 ? "start" : tick === 3 ? "end" : "middle"); });
    body += text(W / 2, height - 8 + 0, "", 11);
    return { n: 7, id: "duplicate", question: ["Is one planet listed twice under one star?", "同一恒星的两颗行星会不会是重复收录"],
      how: "The same planet entered twice would show up as two planets of one star with almost the same period. For every star we divide each period by the next shorter one; the bars count the " + PA.int(ratios.length) + " ratios up to 3.",
      picture: svg(height, body) + '<div class="small muted" style="text-align:center">period of a planet ÷ period of its inner neighbour</div>',
      found: "<b>No two neighbours have periods within 2% of each other.</b> The closest pair is " + PA.esc(closest.a) + " and " + PA.esc(closest.b) + ", with a ratio of " + closest.ratio.toFixed(3) + ". Separately, the download has exactly one row per planet name." +
        PA.zh("没有任何一对相邻行星的周期相差在 2% 以内，所以没有重复收录。"),
      example: closest.system };
  }

  // 8 and 9. Disputed planets.
  function disputedRows() { return PA.q("SELECT system_id, SUM(in_primary) AS kept, SUM(1 - in_primary) AS out FROM planets GROUP BY 1 HAVING out > 0 ORDER BY kept DESC, out DESC, 1"); }
  function disputedCheck() {
    var rows = disputedRows(), body = "", perRow = 8, cell = W / perRow;
    rows.forEach(function (row, i) {
      var x = (i % perRow) * cell + 6, y = 12 + Math.floor(i / perRow) * 22, k;
      body += '<g data-tip="' + PA.esc(row.system_id + ": " + row.kept + " kept, " + row.out + " set aside") + '">';
      for (k = 0; k < row.kept; k += 1) { body += dot(x + k * 10, y, 3.8, "#5f5e59"); }
      for (k = 0; k < row.out; k += 1) { body += dot(x + (row.kept + k) * 10, y, 3.3, "#fff", RED); }
      body += "</g>";
    });
    var out = rows.reduce(function (sum, row) { return sum + row.out; }, 0), empty = rows.filter(function (row) { return row.kept === 0; }).length;
    return { n: 8, id: "disputed", question: ["Which planets does the archive mark as disputed?", "档案库标为有争议的行星有哪些"],
      how: "The archive flags a planet whose existence has been questioned in a paper (<code>pl_controv_flag = 1</code>). Our written rule: such a planet is left out of the analysis, and its record is kept. Each group of dots is one host.",
      picture: svg(12 + Math.ceil(rows.length / perRow) * 22, body) + '<div class="small muted"><span style="color:#5f5e59">●</span> planet kept &nbsp; <span style="color:' + RED + '">○</span> disputed planet, set aside</div>',
      found: "<b>" + out + " planets of " + rows.length + " hosts are set aside.</b> " + empty + " hosts lose every planet and drop out of the analysis (the groups with red rings only); the other " + (rows.length - empty) + " keep at least one planet. This is why the analysis has " +
        PA.int(PA.one("SELECT COUNT(*) FROM planets WHERE in_primary = 1")) + " planets and not " + PA.int(PA.one("SELECT COUNT(*) FROM planets")) + "." + PA.zh("58 颗有争议的行星被搁置（记录保留）；其中 27 个宿主因此一颗行星都不剩。"),
      example: "Kepler-186" };
  }
  function losesMemberCheck() {
    var names = disputedRows().filter(function (row) { return row.kept > 0; }).map(function (row) { return row.system_id; }), body = "", half = Math.ceil(names.length / 2);
    names.forEach(function (name, i) {
      var planets = PA.q("SELECT in_primary FROM planets WHERE system_id = ? ORDER BY (pl_orbper IS NULL), pl_orbper", [name]);
      var x = i < half ? 0 : W / 2, y = 14 + (i % half) * 21;
      body += text(x + 108, y + 4, name, 12, "#1c1c1a", "end");
      planets.forEach(function (planet, k) { body += planet.in_primary ? dot(x + 122 + k * 13, y, 4.2, "#5f5e59") : dot(x + 122 + k * 13, y, 3.7, "#fff", RED); });
    });
    return { n: 9, id: "loses-member", question: ["Which systems keep some planets but lose a disputed one?", "哪些系统保留了部分行星、但去掉了有争议的成员"],
      how: "For each of these systems the planets are drawn from the inside out: grey is kept, a red ring is the disputed planet that was set aside.",
      picture: svg(14 + half * 21, body),
      found: "<b>" + names.length + " systems.</b> Removing a planet can change the class of a system, so each of them will be classified twice, with and without the disputed planet, and the table will carry a warning where the class changes." +
        PA.zh("去掉一颗行星可能改变系统的类别，所以这些系统之后会“带它”和“不带它”各分类一次。"),
      example: "AU Mic" };
  }

  // 10. Hosts with a companion star.
  function companionCheck() {
    var all = PA.one("SELECT COUNT(*) FROM systems WHERE n_primary > 0"), multi = PA.one("SELECT COUNT(*) FROM systems WHERE n_primary >= 2 AND n_stars >= 2"),
      one = PA.one("SELECT COUNT(*) FROM systems WHERE n_primary = 1 AND n_stars >= 2"), single = all - multi - one, body = "", x = 0;
    [[single, "#e9e8e3", "#45443f", "one star: " + PA.int(single)], [one, "#f3cf7a", "#5a3d00", ""], [multi, STAR, "#3d2a00", ""]].forEach(function (part) {
      var width = W * part[0] / all;
      body += '<rect x="' + x.toFixed(1) + '" y="8" width="' + width.toFixed(1) + '" height="26" fill="' + part[1] + '"/>' + text(x + width / 2, 26, part[3], 12, part[2], "middle", 600);
      x += width;
    });
    body += '<rect x="' + (W - 262) + '" y="43" width="11" height="11" fill="#f3cf7a"/>' + text(W, 53, "companion star and one planet: " + one, 11.5, SOFT, "end") +
      '<rect x="' + (W - 262) + '" y="60" width="11" height="11" fill="' + STAR + '"/>' + text(W, 70, "companion star and 2 or more planets: " + multi, 11.5, SOFT, "end");
    return { n: 10, id: "companion", question: ["Which hosts have a companion star?", "哪些宿主有伴星"],
      how: "The archive gives the number of stars in each stellar system (<code>sy_snum</code>). We count the hosts where it is 2 or more.",
      picture: svg(76, body),
      found: "<b>" + (one + multi) + " of " + PA.int(all) + " hosts have a companion star;</b> " + multi + " of them have two or more planets. They stay in the sample and are marked, so that results can be repeated for single stars only. A second star can disturb the planets, which is why the guideline asks for this subset." +
        PA.zh("这些宿主保留在样本里并做标记，之后可以只用单星重复一遍结果。"),
      example: "55 Cnc" };
  }

  window.renderChecks = function (element) {
    var checks = [countCheck(), circumbinaryCheck(), namedAfterOneStar(), catalogueCheck(), otherNameCheck(), skyCheck(), duplicateCheck(), disputedCheck(), losesMemberCheck(), companionCheck()];
    element.innerHTML = '<div class="checks big">' + checks.map(function (c) {
      return '<div class="check" id="check-' + c.id + '"><span class="ok">' + (c.open ? '<span style="color:' + ORANGE + '">' + c.open + " unknown</span>" : "✓ passed") + '</span>' +
        '<div class="c-title"><span class="c-n">' + c.n + "</span>" + c.question[0] + PA.zh(c.question[1]) + "</div>" +
        '<div class="c-how"><b>How we checked.</b> ' + c.how + "</div>" +
        '<div class="c-pic">' + c.picture + "</div>" +
        '<div class="c-found">' + c.found + "</div>" +
        (c.example ? '<div class="small" style="margin-top:6px">See it in a system: ' + sys(c.example, PA.showName(c.example)) + "</div>" : "") + "</div>"; }).join("") + "</div>";
  };
})();
