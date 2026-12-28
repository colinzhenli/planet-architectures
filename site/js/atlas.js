/* Atlas: many systems drawn as rows under the Solar System (the layout of the guideline's comparison figure). */
(function () {
  "use strict";
  var state = { branch: "radius", page: 0 };
  var SETS = [
    ["classified", "Systems that have a class, grouped by class", "is_classified = 1"],
    ["multi", "All systems with 2 or more planets", "n_primary >= 2"],
    ["radius", "Radius sample: every planet has a measured radius", "radius_sample = 1"],
    ["true", "True-mass sample: every planet has a true mass", "true_mass_sample = 1"],
    ["minimum", "Minimum-mass sample", "minimum_mass_sample = 1"],
    ["common", "Common sample: radius and true mass for every planet", "common_sample = 1"],
    ["none", "Systems with 2 or more planets that are in no sample", "n_primary >= 2 AND radius_sample = 0 AND true_mass_sample = 0 AND minimum_mass_sample = 0"],
    ["single", "Systems with one known planet", "n_primary = 1"]
  ];
  var CLASS_NAMES = { S: "only small planets", L: "only larger planets", O: "small inside larger (the Solar System's order)", I: "larger inside small",
    X: "interleaved", U: "unresolved: a planet has no usable value", D: "one planet known" };
  function el(id) { return document.getElementById(id); }
  function where() {
    var set = SETS.filter(function (s) { return s[0] === el("set").value; })[0];
    var sql = set[2];
    if (el("method").value) { sql += " AND main_method = '" + el("method").value.replace(/'/g, "''") + "'"; }
    return sql;
  }
  function draw() {
    var branch = state.branch, size = Number(el("size").value), panels = el("panels");
    var total = PA.one("SELECT COUNT(*) FROM systems WHERE " + where());
    var locked = !PA.settings.full_catalog_approved;
    el("gate").hidden = !(locked && el("set").value === "classified");
    el("gate").innerHTML = "<b>Only the pilot systems have a class so far.</b> The class of every other system is locked until the main research " +
      "question is agreed with the supervisor; choose another set above to see all systems drawn without classes." +
      PA.zh("目前只有试点系统有类别。其余系统的类别要等主问题商定后才计算；在上面换一个集合，可以看到所有系统（不带类别）。");
    if (el("set").value === "classified") {
      // one panel per class, each with its own Solar System row, as the guideline asks
      var rows = PA.q("SELECT c.system_id, c.primary_class FROM classes c JOIN systems s ON s.system_id = c.system_id WHERE c.branch = ? AND " +
        where().replace(/\b(is_classified|main_method)\b/g, "s.$1") + " ORDER BY c.system_id", [branch]);
      el("count").textContent = rows.length + " systems";
      panels.innerHTML = "";
      ["S", "L", "O", "I", "X", "U", "D"].forEach(function (letter) {
        var ids = rows.filter(function (r) { return r.primary_class === letter; }).map(function (r) { return r.system_id; });
        if (!ids.length) { return; }
        var box = document.createElement("div");
        box.innerHTML = '<h3><span class="cls ' + letter + '">' + letter + "</span> " + CLASS_NAMES[letter] + ' <span class="muted" style="font-weight:400">· ' + ids.length +
          (ids.length === 1 ? " system" : " systems") + '</span></h3><div class="plot"></div>';
        panels.appendChild(box);
        PA.drawRows(box.querySelector(".plot"), [PA.solarRow(branch)].concat(PA.systemRows(ids, branch)), { branch: branch });
      });
      el("pager").innerHTML = "";
    } else {
      var pages = Math.max(1, Math.ceil(total / size));
      state.page = Math.min(state.page, pages - 1);
      var ids2 = PA.q("SELECT system_id FROM systems WHERE " + where() + " ORDER BY " + el("sort").value + " LIMIT " + size + " OFFSET " + state.page * size)
        .map(function (r) { return r.system_id; });
      el("count").textContent = PA.int(total) + " systems";
      panels.innerHTML = '<div class="plot"></div>';
      PA.drawRows(panels.firstChild, [PA.solarRow(branch)].concat(PA.systemRows(ids2, branch)), { branch: branch });
      el("pager").innerHTML = pages <= 1 ? "" : '<button class="btn" data-d="-1"' + (state.page === 0 ? " disabled" : "") + ">← Previous</button><span>systems " +
        PA.int(state.page * size + 1) + " to " + PA.int(Math.min(total, (state.page + 1) * size)) + " of " + PA.int(total) + " · page " + (state.page + 1) + " of " + pages +
        '</span><button class="btn" data-d="1"' + (state.page >= pages - 1 ? " disabled" : "") + ">Next →</button>";
    }
    el("legend").innerHTML = PA.legend(branch);
  }
  PA.nav();
  PA.db().then(function () {
    el("set").innerHTML = SETS.map(function (s) {
      return '<option value="' + s[0] + '">' + s[1] + " (" + PA.int(PA.one("SELECT COUNT(*) FROM systems WHERE " + s[2])) + ")</option>"; }).join("");
    el("method").innerHTML += PA.q("SELECT main_method AS m, COUNT(*) AS n FROM systems GROUP BY 1 ORDER BY n DESC").map(function (r) {
      return '<option value="' + PA.esc(r.m) + '">' + PA.esc(r.m) + " (" + PA.int(r.n) + ")</option>"; }).join("");
    if (PA.param("set")) { el("set").value = PA.param("set"); }
    if (PA.param("branch") === "mass") { state.branch = "mass"; el("branch").children[0].setAttribute("aria-pressed", "false"); el("branch").children[1].setAttribute("aria-pressed", "true"); }
    draw();
    ["set", "method", "sort", "size"].forEach(function (id) { el(id).addEventListener("change", function () { state.page = 0; draw(); }); });
    el("branch").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      state.branch = b.dataset.b;
      Array.prototype.forEach.call(el("branch").children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      draw();
    });
    el("pager").addEventListener("click", function (e) { if (e.target.dataset.d) { state.page += Number(e.target.dataset.d); draw(); window.scrollTo(0, 0); } });
    el("save").addEventListener("click", function () {
      var svgs = el("panels").querySelectorAll("svg"); if (!svgs.length) { return; }
      var link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svgs[0])], { type: "image/svg+xml" }));
      link.download = "atlas_" + el("set").value + "_" + state.branch + "_page" + (state.page + 1) + ".svg"; link.click();
    });
  }).catch(function (error) { PA.fail(el("panels"), error); });
})();
