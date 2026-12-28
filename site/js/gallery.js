/* Data gallery: a search form that writes SQL, a box to edit the SQL, and the result as a table or as drawings.
   The form is built from the database's own "columns" table, so a new column appears here without any
   change to the code. Written in this file are only the shortcuts: the ready-made questions, the
   one-click conditions, and the plain-word guide to the quantities used most (GUIDE). */
(function () {
  "use strict";
  var state = { table: "systems", columns: {}, shown: [], rows: [], page: 0, view: "table", branch: "radius" };
  var PAGE = 50, DRAWN = 40;
  var TABLES = { planets: "one row per planet", systems: "one row per system", classes: "one row per system and branch (class and descriptors)" };
  var TABLE_WORDS = { planets: ["Planets", "行星"], systems: ["Systems", "系统：一颗恒星和它的行星"], classes: ["Classes", "已分类系统的类别"] };
  var DEFAULT_COLUMNS = {
    systems: ["system_id", "n_primary", "main_method", "first_year", "st_mass_host", "shortest_period_days", "longest_period_days",
              "largest_radius", "largest_mass", "radius_sample", "true_mass_sample", "minimum_mass_sample"],
    planets: ["pl_name", "system_id", "discoverymethod", "disc_year", "pl_orbper", "a_au", "pl_rade", "radius_status",
              "pl_bmasse", "mass_kind", "pl_orbeccen", "ecc_status"],
    classes: ["system_id", "branch", "n_members", "sequence", "primary_class", "sample", "content", "hot_giant", "compact",
              "largest_period_ratio", "ordering_score"]
  };
  var PRESETS = [
    ["Planets heavier than Earth (true mass)", "planets", [["pl_bmasse", ">=", "1"], ["mass_kind", "is", "true_mass"]], "pl_bmasse", "ASC"],
    ["Planets heavier than 100 Earth masses", "planets", [["pl_bmasse", ">=", "100"], ["mass_kind", "is", "true_mass"]], "pl_bmasse", "DESC"],
    ["Systems with 5 or more planets", "systems", [["n_primary", ">=", "5"]], "n_primary", "DESC"],
    ["Hot giants: 6 Earth radii or more, period under 10 days", "planets", [["pl_rade", ">=", "6"], ["radius_status", "is", "measured"], ["pl_orbper", "<=", "10"]], "pl_orbper", "ASC"],
    ["Planets with only a minimum mass", "planets", [["mass_kind", "is", "minimum_mass"]], "pl_bmasse", "DESC"],
    ["Systems with every radius and every true mass", "systems", [["common_sample", "=", "1"]], "n_primary", "DESC"],
    ["Planets around two stars", "planets", [["orbit_center", "is", "binary"]], "pl_name", "ASC"],
    ["Found since 2024", "planets", [["disc_year", ">=", "2024"]], "disc_year", "DESC"],
    ["Small planets far out: under 2 Earth radii, beyond 100 days", "planets", [["pl_rade", "<=", "2"], ["radius_status", "is", "measured"], ["pl_orbper", ">=", "100"]], "pl_orbper", "DESC"],
    ["The systems that have a class so far", "classes", [], "system_id", "ASC"]
  ];
  // One-click conditions of step 2: [words, Chinese note, conditions to add].
  var QUICK = {
    planets: [
      ["Heavier than Earth", "质量大于地球", [["pl_bmasse", ">=", "1"], ["mass_kind", "is", "true_mass"]]],
      ["Heavier than Jupiter", "质量大于木星", [["pl_bmasse", ">=", "318"], ["mass_kind", "is", "true_mass"]]],
      ["Larger than Earth", "半径大于地球", [["pl_rade", ">=", "1"], ["radius_status", "is", "measured"]]],
      ["Label S by radius", "按半径为 S", [["radius_group", "is", "S"]]],
      ["Label L by radius", "按半径为 L", [["radius_group", "is", "L"]]],
      ["Period under 10 days", "周期小于 10 天", [["pl_orbper", "<=", "10"]]],
      ["Found by transit", "凌星法发现", [["discoverymethod", "is", "Transit"]]],
      ["Found by radial velocity", "视向速度法发现", [["discoverymethod", "is", "Radial Velocity"]]],
      ["Found since 2020", "2020 年以来发现", [["disc_year", ">=", "2020"]]],
      ["Orbits two stars", "绕双星", [["orbit_center", "is", "binary"]]]
    ],
    systems: [
      ["2 or more planets", "两颗及以上行星", [["n_primary", ">=", "2"]]],
      ["5 or more planets", "五颗及以上", [["n_primary", ">=", "5"]]],
      ["In the radius sample", "半径样本", [["radius_sample", "=", "1"]]],
      ["In the true-mass sample", "真实质量样本", [["true_mass_sample", "=", "1"]]],
      ["In the common sample", "共同样本", [["common_sample", "=", "1"]]],
      ["Has a companion star", "有伴星", [["n_stars", ">=", "2"]]],
      ["Planets orbit two stars", "行星绕双星", [["orbit_center", "is", "binary"]]],
      ["Has a class so far", "已有类别", [["is_classified", "=", "1"]]]
    ],
    classes: [
      ["Radius branch", "半径分支", [["branch", "is", "radius"]]],
      ["Mass branch", "质量分支", [["branch", "is", "mass"]]],
      ["Class O", "O 类", [["primary_class", "is", "O"]]],
      ["Class U (cannot decide)", "U 类", [["primary_class", "is", "U"]]],
      ["Has a hot giant", "有热巨行星", [["hot_giant", "is", "yes"]]]
    ]
  };
  // The quantities used most, in plain words: [column, name, Chinese name, one sentence].
  var GUIDE = {
    planets: [
      ["pl_orbper", "Orbital period", "轨道周期", "Time for one trip around the star. Earth: 365 days."],
      ["a_au", "Distance from the star", "到恒星的距离", "1 AU is the distance from the Sun to the Earth."],
      ["pl_rade", "Radius", "半径", "Size of the planet. Earth = 1, Jupiter = 11.2."],
      ["radius_status", "Can the radius be used?", "半径能不能用", "“measured” comes from a transit. A limit, a model value or a missing value is not used."],
      ["pl_bmasse", "Mass", "质量", "Earth = 1, Jupiter = 318. Read it together with the kind of mass."],
      ["mass_kind", "Kind of mass", "质量的种类", "True mass; minimum mass (the real mass is this or more); a limit (only “below” or “above” a value); or missing."],
      ["radius_group", "Label by radius", "按半径的标签", "S below 2 Earth radii, L from 2, “?” without a measured radius."],
      ["mass_group", "Label by mass", "按质量的标签", "S below 10 Earth masses, L from 10, “?” without a usable mass."],
      ["pl_orbeccen", "Eccentricity", "偏心率", "How stretched the orbit is. 0 is a circle."],
      ["discoverymethod", "Discovery method", "发现方法", "How the planet was found: transit, radial velocity, imaging, microlensing and others."],
      ["disc_year", "Discovery year", "发现年份", "Year the planet was announced."],
      ["orbit_center", "What it orbits", "绕什么转", "One star, or both stars of a binary."],
      ["in_primary", "Used in the analysis?", "是否用于分析", "1 = used. 0 = a disputed planet, kept on file only."]
    ],
    systems: [
      ["n_primary", "Number of planets", "行星数", "Planets kept for the analysis (disputed ones are set aside)."],
      ["n_stars", "Number of stars", "恒星数", "2 or more means the host has a companion star."],
      ["orbit_center", "What the planets orbit", "行星绕什么转", "One star, or both stars of a binary."],
      ["main_method", "Main discovery method", "主要发现方法", "The method that found most of the planets."],
      ["first_year", "First discovery", "首次发现年份", "Year the first planet was announced."],
      ["st_mass_host", "Mass of the star", "恒星质量", "Sun = 1."],
      ["shortest_period_days", "Shortest period", "最短周期", "Period of the innermost planet."],
      ["longest_period_days", "Longest period", "最长周期", "Period of the outermost planet."],
      ["largest_radius", "Largest radius", "最大半径", "Largest measured radius among the planets, Earth = 1."],
      ["largest_mass", "Largest mass", "最大质量", "Largest usable mass (true or minimum), Earth = 1."],
      ["radius_sample", "In the radius sample?", "是否在半径样本", "1 if every planet has a measured period and radius."],
      ["true_mass_sample", "In the true-mass sample?", "是否在真实质量样本", "1 if every planet has a period and a true mass."],
      ["common_sample", "In the common sample?", "是否在共同样本", "1 if in both of the samples above."]
    ],
    classes: [
      ["branch", "Branch", "分支", "Which value labelled the planets: radius or mass."],
      ["sequence", "Sequence", "序列", "S, L or ? for each planet, from the inside out."],
      ["primary_class", "Class", "类别", "S, L, O (small inside larger), I (larger inside small), X (mixed), D (one planet), U (cannot decide)."],
      ["n_members", "Number of planets", "行星数", "Planets used for the class."],
      ["content", "Content", "组成", "Which finer tags occur: all-T, all-N, mixed and so on."],
      ["hot_giant", "Hot giant", "热巨行星", "yes if a giant planet has a period below 10 days."],
      ["compact", "Compact", "紧凑", "yes if every period is below 100 days."],
      ["largest_period_ratio", "Largest period ratio", "最大周期比", "Largest ratio of two neighbouring periods; above 5 counts as a large gap."],
      ["ordering_score", "Ordering score", "排序得分", "+1 for class O, −1 for class I, in between for X."]
    ]
  };
  var plain = {};                                 // column -> plain name, for the table that is chosen
  var OPS = {
    number: [[">=", "at least"], ["<=", "at most"], ["=", "equal to"], ["between", "between"], ["empty", "is empty"], ["filled", "is not empty"]],
    choice: [["is", "is"], ["is not", "is not"], ["empty", "is empty"]],
    text: [["contains", "contains"], ["is", "is exactly"], ["starts", "starts with"]]
  };
  function el(id) { return document.getElementById(id); }
  function quote(text) { return "'" + String(text).replace(/'/g, "''") + "'"; }

  // ---------- statistics ----------
  function stats() {
    var tiles = [
      ["SELECT COUNT(*) FROM planets", "planets in the archive copy", "档案库里的行星", "SELECT * FROM planets"],
      ["SELECT COUNT(*) FROM systems WHERE n_primary > 0", "systems kept for the analysis", "保留用于分析的系统", "systems", []],
      ["SELECT COUNT(*) FROM systems WHERE n_primary >= 2", "systems with 2 or more planets", "有两颗及以上行星", "systems", [["n_primary", ">=", "2"]]],
      ["SELECT COUNT(*) FROM systems WHERE n_primary = 1", "systems with one known planet", "只知道一颗行星", "systems", [["n_primary", "=", "1"]]],
      ["SELECT SUM(radius_sample) FROM systems", "radius sample: every planet has a measured radius", "半径样本", "systems", [["radius_sample", "=", "1"]]],
      ["SELECT SUM(true_mass_sample) FROM systems", "true-mass sample: every planet has a true mass", "真实质量样本", "systems", [["true_mass_sample", "=", "1"]]],
      ["SELECT SUM(minimum_mass_sample) FROM systems", "minimum-mass sample", "最小质量样本", "systems", [["minimum_mass_sample", "=", "1"]]],
      ["SELECT SUM(common_sample) FROM systems", "common sample: radius and true mass for every planet", "共同样本", "systems", [["common_sample", "=", "1"]]]
    ];
    el("stats").innerHTML = tiles.map(function (t, i) {
      return '<div class="tile" data-i="' + i + '"><div class="n">' + PA.int(PA.one(t[0])) + '</div><div class="l">' + t[1] + PA.zh(t[2]) + "</div></div>";
    }).join("");
    el("stats").addEventListener("click", function (event) {
      var tile = event.target.closest(".tile"); if (!tile) { return; }
      var t = tiles[Number(tile.getAttribute("data-i"))];
      if (t.length === 4) { setTable("planets"); setFilters([]); buildSql(); run(); }
      else { applyPreset(["", t[3], t[4], "system_id", "ASC"]); }
    });
    var charts = [
      ["Planets by discovery method", "按发现方法", "SELECT discoverymethod AS label, COUNT(*) AS n FROM planets GROUP BY 1 ORDER BY n DESC LIMIT 7",
        function (label) { return ["", "planets", [["discoverymethod", "is", label]], "disc_year", "DESC"]; }],
      ["Systems by number of planets", "按行星数", "SELECT n_primary AS label, COUNT(*) AS n FROM systems WHERE n_primary > 0 GROUP BY 1 ORDER BY 1",
        function (label) { return ["", "systems", [["n_primary", "=", String(label)]], "system_id", "ASC"]; }],
      ["Planets by what is known about the mass", "按质量的已知程度", "SELECT mass_kind AS label, COUNT(*) AS n FROM planets WHERE in_primary = 1 GROUP BY 1 ORDER BY n DESC",
        function (label) { return ["", "planets", [["mass_kind", "is", label]], "pl_bmasse", "DESC"]; }]
    ];
    el("charts").innerHTML = charts.map(function (c, i) {
      var rows = PA.q(c[2]), most = Math.max.apply(null, rows.map(function (r) { return r.n; }));
      return '<div class="chart"><h4>' + c[0] + PA.zh(c[1]) + "</h4>" + rows.map(function (r) {
        return '<div class="bar-row" data-c="' + i + '" data-label="' + PA.esc(r.label) + '"><span>' + PA.esc(PA.statusWord(String(r.label))) +
          '</span><i style="width:' + (100 * r.n / most).toFixed(1) + '%"></i><b>' + PA.int(r.n) + "</b></div>";
      }).join("") + "</div>";
    }).join("");
    el("charts").addEventListener("click", function (event) {
      var bar = event.target.closest(".bar-row"); if (!bar) { return; }
      applyPreset(charts[Number(bar.getAttribute("data-c"))][3](bar.getAttribute("data-label")));
    });
  }

  // ---------- the form ----------
  function setTable(name) {
    state.table = name;
    state.columns = {};
    PA.q("SELECT * FROM columns WHERE table_name = ? ORDER BY rowid", [name]).forEach(function (c) { state.columns[c.column_name] = c; });
    state.shown = DEFAULT_COLUMNS[name].filter(function (c) { return state.columns[c]; });
    plain = {};
    GUIDE[name].forEach(function (g) { plain[g[0]] = g[1]; });
    Array.prototype.forEach.call(el("table-choice").children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-t") === name ? "true" : "false"); });
    el("quick").innerHTML = QUICK[name].map(function (q, i) { return '<button data-i="' + i + '">+ ' + q[0] + PA.zh(q[1]) + "</button>"; }).join("");
    el("guide-note").innerHTML = "The " + GUIDE[name].length + " most used of the " + Object.keys(state.columns).length + " columns of <code>" + name +
      "</code>. Click a name to add it as a condition." + PA.zh("点名称即可把它加为条件");
    el("guide").innerHTML = GUIDE[name].map(function (g) {
      var c = state.columns[g[0]]; if (!c) { return ""; }
      var range = c.kind === "number" && c.smallest !== null ? PA.num(c.smallest) + " to " + PA.num(c.largest) + (c.unit ? " " + PA.esc(unitWord(c.unit)) : "") : "";
      return '<div class="g-row" data-c="' + g[0] + '"><div class="g-name">' + g[1] + PA.zh(g[2]) + '</div><div class="g-what">' + g[3] + '</div><div class="g-code"><code>' + g[0] + "</code>" +
        (range ? " · in the data: " + range : "") + "</div></div>";
    }).join("");
    el("sort-col").innerHTML = columnOptions(DEFAULT_COLUMNS[name][0]);
    var groups = {}, html = "";
    Object.keys(state.columns).forEach(function (key) { var c = state.columns[key]; (groups[c.column_group] = groups[c.column_group] || []).push(c); });
    Object.keys(groups).forEach(function (group) {
      html += '<div class="group">' + PA.esc(group) + "</div>";
      groups[group].forEach(function (c) {
        html += '<label title="' + PA.esc(c.meaning) + '"><input type="checkbox" value="' + c.column_name + '"' + (state.shown.indexOf(c.column_name) >= 0 ? " checked" : "") +
          "><code>" + c.column_name + '</code> <span class="muted">' + PA.esc(c.meaning) + "</span></label>";
      });
    });
    el("cols").innerHTML = html;
    countColumns();
  }
  function unitWord(unit) {
    return { day: "days", au: "AU", Rearth: "Earth radii", Mearth: "Earth masses", Msun: "solar masses", Rsun: "solar radii" }[unit] || unit;
  }
  // What a column is called in lists: its plain name if it has one, else the meaning from the data dictionary.
  function columnLabel(c) { return plain[c.column_name] || c.meaning.slice(0, 44); }
  function countColumns() { el("cols-count").textContent = "(" + state.shown.length + " of " + Object.keys(state.columns).length + " chosen)"; }
  function columnOptions(selected) {
    var groups = {}, html = "";
    Object.keys(state.columns).forEach(function (key) { var c = state.columns[key]; (groups[c.column_group] = groups[c.column_group] || []).push(c); });
    Object.keys(groups).forEach(function (group) {
      html += '<optgroup label="' + PA.esc(group) + '">';
      groups[group].forEach(function (c) {
        html += '<option value="' + c.column_name + '"' + (c.column_name === selected ? " selected" : "") + ">" + PA.esc(columnLabel(c)) + "  (" + c.column_name + ")</option>";
      });
      html += "</optgroup>";
    });
    return html;
  }
  function addFilter(column, op, value) {
    var row = document.createElement("div");
    row.className = "filter";
    row.innerHTML = '<select class="f-col">' + columnOptions(column || DEFAULT_COLUMNS[state.table][1]) + '</select><select class="f-op"></select><div class="f-val"></div>' +
      '<button class="x" title="Remove this condition">×</button><div class="hint"></div>';
    el("filters").appendChild(row);
    function refresh(keepOp, keepValue) {
      var c = state.columns[row.querySelector(".f-col").value];
      row.querySelector(".f-op").innerHTML = OPS[c.kind].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === keepOp ? " selected" : "") + ">" + o[1] + "</option>"; }).join("");
      var hint = "<b>" + c.column_name + "</b>: " + PA.esc(c.meaning) + (c.unit ? " (" + PA.esc(unitWord(c.unit)) + ")" : "") + ". ";
      if (c.kind === "number" && c.smallest !== null) { hint += "Values in the data run from <b>" + PA.num(c.smallest) + "</b> to <b>" + PA.num(c.largest) + "</b>. "; }
      if (c.empty_rows) { hint += PA.int(c.empty_rows) + " rows are empty."; }
      row.querySelector(".hint").innerHTML = hint;
      valueBox(keepValue);
    }
    function valueBox(keepValue) {
      var c = state.columns[row.querySelector(".f-col").value], op = row.querySelector(".f-op").value, box = row.querySelector(".f-val");
      if (op === "empty" || op === "filled") { box.innerHTML = ""; return; }
      if (c.kind === "choice") {
        box.innerHTML = '<select class="v">' + c.choices.split("|").map(function (choice) {
          return '<option value="' + PA.esc(choice) + '"' + (choice === keepValue ? " selected" : "") + ">" + PA.esc(PA.statusWord(choice)) + "</option>"; }).join("") + "</select>";
      } else if (c.kind === "number") {
        var place = c.smallest === null ? "" : PA.num(c.smallest) + " … " + PA.num(c.largest);
        box.innerHTML = op === "between"
          ? '<div class="two"><input class="v" type="number" step="any" placeholder="from"><input class="v2" type="number" step="any" placeholder="to"></div>'
          : '<input class="v" type="number" step="any" placeholder="' + place + '">';
        if (keepValue !== undefined) { box.querySelector(".v").value = keepValue; }
      } else {
        // text: offer every value that exists, so that nobody has to guess a star's name
        var id = "list-" + c.column_name;
        if (!el(id)) {
          var list = document.createElement("datalist"); list.id = id;
          list.innerHTML = PA.q("SELECT DISTINCT " + c.column_name + " AS v FROM " + state.table + " WHERE v IS NOT NULL ORDER BY 1 LIMIT 7000")
            .map(function (r) { return '<option value="' + PA.esc(r.v) + '">'; }).join("");
          document.body.appendChild(list);
        }
        box.innerHTML = '<input class="v" list="' + id + '" placeholder="type to see the names that exist" spellcheck="false">';
        if (keepValue !== undefined) { box.querySelector(".v").value = keepValue; }
      }
    }
    row.querySelector(".f-col").addEventListener("change", function () { refresh(); changed(); });
    row.querySelector(".f-op").addEventListener("change", function () { valueBox(); changed(); });
    row.querySelector(".f-val").addEventListener("input", changed);
    row.querySelector(".f-val").addEventListener("keydown", function (event) { if (event.key === "Enter") { buildSql(); run(); } });
    row.querySelector(".x").addEventListener("click", function () { row.remove(); changed(); });
    refresh(op, value);
  }
  function setFilters(list) { el("filters").innerHTML = ""; list.forEach(function (f) { addFilter(f[0], f[1], f[2]); }); }
  // Adds conditions without touching the others; a condition on the same column with the same operator is replaced.
  function addConditions(list) {
    list.forEach(function (f) {
      Array.prototype.forEach.call(el("filters").querySelectorAll(".filter"), function (row) {
        if (row.querySelector(".f-col").value === f[0] && row.querySelector(".f-op").value === f[1]) { row.remove(); }
      });
      addFilter(f[0], f[1], f[2]);
    });
    buildSql(); run();
  }
  function conditions() {
    var parts = [], used = [];
    Array.prototype.forEach.call(el("filters").children, function (row) {
      var name = row.querySelector(".f-col").value, c = state.columns[name], op = row.querySelector(".f-op").value;
      var v = row.querySelector(".v"), v2 = row.querySelector(".v2"), value = v ? v.value.trim() : "";
      if (op === "empty") { parts.push(name + " IS NULL"); }
      else if (op === "filled") { parts.push(name + " IS NOT NULL"); }
      else if (value === "") { return; }
      else if (c.kind === "number") {
        if (op === "between") { if (v2.value.trim() !== "") { parts.push(name + " BETWEEN " + Number(value) + " AND " + Number(v2.value)); } }
        else { parts.push(name + " " + op + " " + Number(value)); }
      }
      else if (op === "is") { parts.push(name + " = " + quote(value)); }
      else if (op === "is not") { parts.push(name + " <> " + quote(value)); }
      else if (op === "contains") { parts.push(name + " LIKE " + quote("%" + value + "%")); }
      else if (op === "starts") { parts.push(name + " LIKE " + quote(value + "%")); }
      used.push(name);
    });
    return { where: parts, used: used };
  }
  function buildSql() {
    var cond = conditions(), columns = state.shown.slice();
    cond.used.forEach(function (name) { if (columns.indexOf(name) < 0) { columns.push(name); } });
    var sql = "SELECT " + columns.join(", ") + "\nFROM " + state.table;
    if (cond.where.length) { sql += "\nWHERE " + cond.where.join("\n  AND "); }
    sql += "\nORDER BY " + el("sort-col").value + " " + el("sort-dir").value + "\nLIMIT " + el("limit").value;
    el("sql").value = sql;
    el("sql").style.height = "auto";
    el("sql").style.height = (el("sql").scrollHeight + 6) + "px";               // tall enough to show the whole query
  }
  var timer = null;
  function changed() { clearTimeout(timer); timer = setTimeout(function () { buildSql(); run(); }, 350); }
  function applyPreset(p) {
    setTable(p[1]); setFilters(p[2] || []);
    el("sort-col").value = p[3]; el("sort-dir").value = p[4];
    buildSql(); run();
  }

  // ---------- running and showing ----------
  function run() {
    var sql = el("sql").value, started = performance.now();
    try { state.rows = PA.q(sql); }
    catch (error) {
      state.rows = [];
      el("result-note").textContent = "";
      el("result").innerHTML = '<div class="sql-error">' + PA.esc(error.message) + "</div>";
      el("run-status").innerHTML = '<span class="bad">The SQL has an error; see below.</span>';
      el("pager").innerHTML = ""; return;
    }
    state.page = 0;
    var ms = Math.round(performance.now() - started);
    var hasSystem = state.rows.length && ("system_id" in state.rows[0]);
    var systems = hasSystem ? uniqueSystems().length : 0;
    el("result-title").innerHTML = "Result: " + PA.int(state.rows.length) + (state.rows.length === 1 ? " row" : " rows") +
      (hasSystem ? ' <span class="muted" style="font-weight:400;font-size:16px">in ' + PA.int(systems) + (systems === 1 ? " system" : " systems") + "</span>" : "");
    el("result-note").textContent = "Query took " + ms + " ms." + (state.rows.length >= Number((/LIMIT\s+(\d+)/i.exec(sql) || [0, 1e12])[1]) ? " The row limit was reached: there may be more." : "") +
      (hasSystem ? " Click a row to open the system." : "");
    el("run-status").innerHTML = "&#10003; " + PA.int(state.rows.length) + (state.rows.length === 1 ? " row" : " rows") + (hasSystem ? " in " + PA.int(systems) + (systems === 1 ? " system" : " systems") : "") +
      ' <span class="muted">· shown below' + PA.zh("结果在下方") + "</span>";
    show();
  }
  function uniqueSystems() {
    var seen = {}, list = [];
    state.rows.forEach(function (r) { if (r.system_id && !seen[r.system_id]) { seen[r.system_id] = 1; list.push(r.system_id); } });
    return list;
  }
  function cell(key, value) {
    if (PA.isNull(value)) { return '<td class="null">—</td>'; }
    var c = state.columns[key];
    if (key === "system_id") { return "<td>" + PA.systemLink(value) + "</td>"; }
    if (key === "primary_class") { return '<td><span class="cls ' + value + '">' + value + "</span></td>"; }
    if (key === "sequence" || key === "tag_sequence") { return '<td class="mono">' + PA.esc(value) + "</td>"; }
    if (/_status$|^mass_kind$/.test(key)) { return "<td>" + PA.statusChip(value) + "</td>"; }
    if (typeof value === "number") { return '<td class="num">' + (c && /^n_|_year$|sample$|^is_|flag$|^sy_/.test(key) ? value : PA.num(value)) + "</td>"; }
    return "<td>" + PA.esc(value) + "</td>";
  }
  function show() {
    var out = el("result"), rows = state.rows;
    var canDraw = rows.length && ("system_id" in rows[0]);
    el("branch-choice").hidden = !(state.view === "cards" && canDraw);
    if (!rows.length) { out.innerHTML = '<div class="note">No rows match. Loosen a condition, or check the range given under it.</div>'; el("pager").innerHTML = ""; return; }
    if (state.view === "cards" && canDraw) {
      var ids = uniqueSystems(), page = ids.slice(state.page * DRAWN, (state.page + 1) * DRAWN);
      out.innerHTML = '<div class="plot" id="drawn"></div>' + PA.legend(state.branch);
      PA.drawRows(el("drawn"), [PA.solarRow(state.branch)].concat(PA.systemRows(page, state.branch)), { branch: state.branch });
      pager(ids.length, DRAWN, "systems");
      return;
    }
    var keys = Object.keys(rows[0]), page2 = rows.slice(state.page * PAGE, (state.page + 1) * PAGE);
    var html = '<div class="table-wrap"><table class="data"><thead><tr>' + keys.map(function (k) {
      var c = state.columns[k];
      return '<th title="' + PA.esc(c ? c.meaning + (c.unit ? " (" + c.unit + ")" : "") : k) + '">' + k +
        (c ? '<span class="th-plain">' + PA.esc(columnLabel(c)) + (c.unit ? ", " + PA.esc(unitWord(c.unit)) : "") + "</span>" : "") + "</th>"; }).join("") + "</tr></thead><tbody>";
    page2.forEach(function (r) {
      html += "<tr" + (r.system_id ? ' class="click" data-id="' + PA.esc(r.system_id) + '"' : "") + ">" + keys.map(function (k) { return cell(k, r[k]); }).join("") + "</tr>";
    });
    out.innerHTML = html + "</tbody></table></div>";
    pager(rows.length, PAGE, "rows");
  }
  function pager(total, size, word) {
    var pages = Math.ceil(total / size);
    if (pages <= 1) { el("pager").innerHTML = ""; return; }
    el("pager").innerHTML = '<button class="btn" data-d="-1"' + (state.page === 0 ? " disabled" : "") + ">← Previous</button><span>" + word + " " +
      PA.int(state.page * size + 1) + " to " + PA.int(Math.min(total, (state.page + 1) * size)) + " of " + PA.int(total) +
      '</span><button class="btn" data-d="1"' + (state.page >= pages - 1 ? " disabled" : "") + ">Next →</button>";
  }
  function download() {
    if (!state.rows.length) { return; }
    var keys = Object.keys(state.rows[0]);
    var lines = [keys.join(",")].concat(state.rows.map(function (r) {
      return keys.map(function (k) { var v = r[k] === null ? "" : String(r[k]); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }));
    var link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    link.download = "query_result.csv"; link.click();
  }

  // ---------- start ----------
  PA.nav();
  PA.db().then(function () {
    stats();
    el("table-choice").innerHTML = Object.keys(TABLES).map(function (t) {
      return '<button data-t="' + t + '"><b>' + TABLE_WORDS[t][0] + "</b>" + PA.zh(TABLE_WORDS[t][1]) + "<span>" + TABLES[t] + " · " + PA.int(PA.one("SELECT COUNT(*) FROM " + t)) + " rows · table <code>" + t + "</code></span></button>"; }).join("");
    el("presets").innerHTML = PRESETS.map(function (p, i) { return '<button data-i="' + i + '">' + p[0] + "</button>"; }).join("");
    el("all-systems").innerHTML = PA.q("SELECT system_id FROM systems ORDER BY 1").map(function (r) { return '<option value="' + PA.esc(r.system_id) + '">'; }).join("");
    el("find-hint").innerHTML = PA.int(PA.one("SELECT COUNT(*) FROM systems")) + " names; start typing and pick one" + PA.zh("开始输入，然后从列表里选");
    setTable("systems"); setFilters([["n_primary", ">=", "4"]]);
    el("sort-col").value = "n_primary"; el("sort-dir").value = "DESC";
    var wanted = PA.param("sql");
    if (wanted) { el("sql").value = wanted; } else { buildSql(); }
    if (PA.param("view") === "drawings") {
      state.view = "cards";
      Array.prototype.forEach.call(el("view-choice").children, function (x) { x.setAttribute("aria-pressed", x.dataset.v === "cards" ? "true" : "false"); });
    }
    run();

    el("table-choice").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { setTable(b.dataset.t); setFilters([]); buildSql(); run(); } });
    el("quick").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { addConditions(QUICK[state.table][Number(b.dataset.i)][2]); } });
    el("guide").addEventListener("click", function (e) {
      var row = e.target.closest(".g-row"); if (!row) { return; }
      addFilter(row.getAttribute("data-c"));
      el("filters").lastChild.scrollIntoView({ block: "center" });
      var box = el("filters").lastChild.querySelector(".v"); if (box) { box.focus(); }
    });
    el("clear-filters").addEventListener("click", function () { setFilters([]); buildSql(); run(); });
    el("reset").addEventListener("click", function () { setTable("planets"); setFilters([]); el("sort-col").value = "pl_name"; el("sort-dir").value = "ASC"; buildSql(); run(); });
    el("copy-sql").addEventListener("click", function () {
      var done = function () { el("copy-sql").textContent = "Copied"; setTimeout(function () { el("copy-sql").textContent = "Copy the SQL"; }, 1200); };
      if (navigator.clipboard) { navigator.clipboard.writeText(el("sql").value).then(done, function () { el("sql").select(); }); } else { el("sql").select(); }
    });
    el("presets").addEventListener("click", function (e) { if (e.target.dataset.i) { applyPreset(PRESETS[Number(e.target.dataset.i)]); el("run").scrollIntoView({ block: "center" }); } });
    el("add-filter").addEventListener("click", function () { addFilter(); });
    ["sort-col", "sort-dir", "limit"].forEach(function (id) { el(id).addEventListener("change", function () { buildSql(); run(); }); });
    el("cols").addEventListener("change", function () {
      state.shown = Array.prototype.map.call(el("cols").querySelectorAll("input:checked"), function (i) { return i.value; });
      countColumns(); buildSql(); run();
    });
    el("run").addEventListener("click", run);
    el("from-form").addEventListener("click", function () { buildSql(); run(); });
    el("sql").addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { run(); } });
    el("view-choice").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      state.view = b.dataset.v; state.page = 0;
      Array.prototype.forEach.call(el("view-choice").children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      show();
    });
    el("branch-choice").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      state.branch = b.dataset.b;
      Array.prototype.forEach.call(el("branch-choice").children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      show();
    });
    el("pager").addEventListener("click", function (e) { if (e.target.dataset.d) { state.page += Number(e.target.dataset.d); show(); el("result-title").scrollIntoView({ block: "start" }); } });
    el("result").addEventListener("click", function (e) {
      var row = e.target.closest("tr.click"); if (row && !e.target.closest("a")) { location.href = PA.systemUrl(row.getAttribute("data-id")); }
    });
    el("download").addEventListener("click", download);
    function open() {
      var name = el("find-name").value.trim(); if (!name) { return; }
      var hit = PA.one("SELECT system_id FROM systems WHERE system_id = ? COLLATE NOCASE", [name]) ||
        PA.one("SELECT system_id FROM planets WHERE pl_name = ? COLLATE NOCASE OR hostname = ? COLLATE NOCASE LIMIT 1", [name, name]);
      if (hit) { location.href = PA.systemUrl(hit); }
      else { el("find-hint").innerHTML = 'No system is called "' + PA.esc(name) + '". Pick a name from the list.'; }
    }
    el("find-go").addEventListener("click", open);
    el("find-name").addEventListener("keydown", function (e) { if (e.key === "Enter") { open(); } });
  }).catch(function (error) { PA.fail(el("stats"), error); });
})();
