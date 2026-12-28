/* Data gallery: a search form that writes SQL, a box to edit the SQL, and the result as a table or as drawings.
   Nothing about the tables is written in this file: the form is built from the database's own
   "columns" table, so a new column appears here without any change to the code. */
(function () {
  "use strict";
  var state = { table: "systems", columns: {}, shown: [], rows: [], page: 0, view: "table", branch: "radius" };
  var PAGE = 50, DRAWN = 40;
  var TABLES = { systems: "one row per system", planets: "one row per planet", classes: "one row per system and branch (class and descriptors)" };
  var DEFAULT_COLUMNS = {
    systems: ["system_id", "n_primary", "main_method", "first_year", "st_mass_host", "shortest_period_days", "longest_period_days",
              "largest_radius", "largest_mass", "radius_sample", "true_mass_sample", "minimum_mass_sample"],
    planets: ["pl_name", "system_id", "discoverymethod", "disc_year", "pl_orbper", "a_au", "pl_rade", "radius_status",
              "pl_bmasse", "mass_kind", "pl_orbeccen", "ecc_status"],
    classes: ["system_id", "branch", "n_members", "sequence", "primary_class", "sample", "content", "hot_giant", "compact",
              "largest_period_ratio", "ordering_score"]
  };
  var PRESETS = [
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
    Array.prototype.forEach.call(el("table-choice").children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-t") === name ? "true" : "false"); });
    el("table-hint").textContent = TABLES[name] + ", " + PA.int(PA.one("SELECT COUNT(*) FROM " + name)) + " rows, " + Object.keys(state.columns).length + " columns";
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
  function countColumns() { el("cols-count").textContent = "(" + state.shown.length + " of " + Object.keys(state.columns).length + " chosen)"; }
  function columnOptions(selected) {
    var groups = {}, html = "";
    Object.keys(state.columns).forEach(function (key) { var c = state.columns[key]; (groups[c.column_group] = groups[c.column_group] || []).push(c); });
    Object.keys(groups).forEach(function (group) {
      html += '<optgroup label="' + PA.esc(group) + '">';
      groups[group].forEach(function (c) {
        html += '<option value="' + c.column_name + '"' + (c.column_name === selected ? " selected" : "") + ">" + c.column_name + " · " + PA.esc(c.meaning.slice(0, 46)) + "</option>";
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
      var hint = "<b>" + c.column_name + "</b>: " + PA.esc(c.meaning) + (c.unit ? " (" + PA.esc(c.unit) + ")" : "") + ". ";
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
  }
  var timer = null;
  function changed() { clearTimeout(timer); timer = setTimeout(function () { buildSql(); run(); }, 350); }
  function applyPreset(p) {
    setTable(p[1]); setFilters(p[2] || []);
    el("sort-col").value = p[3]; el("sort-dir").value = p[4];
    buildSql(); run();
    if (p[0]) { el("result-title").scrollIntoView({ block: "start" }); }
  }

  // ---------- running and showing ----------
  function run() {
    var sql = el("sql").value, started = performance.now();
    try { state.rows = PA.q(sql); }
    catch (error) {
      state.rows = [];
      el("result-note").textContent = "";
      el("result").innerHTML = '<div class="sql-error">' + PA.esc(error.message) + "</div>";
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
      return '<th title="' + PA.esc(c ? c.meaning + (c.unit ? " (" + c.unit + ")" : "") : k) + '">' + k + "</th>"; }).join("") + "</tr></thead><tbody>";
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
    el("table-choice").innerHTML = Object.keys(TABLES).map(function (t) { return '<button data-t="' + t + '">' + t + "</button>"; }).join("");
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

    el("table-choice").addEventListener("click", function (e) { if (e.target.dataset.t) { setTable(e.target.dataset.t); setFilters([]); buildSql(); run(); } });
    el("presets").addEventListener("click", function (e) { if (e.target.dataset.i) { applyPreset(PRESETS[Number(e.target.dataset.i)]); } });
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
