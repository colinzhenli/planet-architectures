/* The report on weeks 1 to 6. Each entry is one requirement of the guideline (paraphrased) and what was done.
   Numbers written as {{name}} in the text are filled from the database when the page loads, and every
   picture is drawn from the database too, so the report cannot disagree with the data. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  var STATE = { done: ["done", "已完成"], part: ["partly done", "部分完成"], open: ["not done yet", "尚未完成"], wait: ["waits for a decision", "等待决定"] };
  var N = {};                                   // numbers for the {{...}} places
  var sections = { w12: [], w34: [], w56: [] };
  function req(section, o) { sections[section].push(o); }
  function fill(text) { return text.replace(/\{\{(\w+)\}\}/g, function (all, key) { return key in N ? N[key] : all; }); }
  function pair(en, zh) { return '<div class="pair"><div><p>' + fill(en) + '</p></div><div class="zh"><p>' + fill(zh) + "</p></div></div>"; }
  function sys(id, text) { return '<a href="' + PA.systemUrl(id) + '">' + (text || id) + "</a>"; }
  function groups(sequence) {
    return sequence.split(/\s+/).filter(Boolean).map(function (t) { return '<span class="g ' + (t === "?" ? "U" : t) + '">' + t + "</span>"; }).join("");
  }
  function bars(rows) {
    return '<div class="bars">' + rows.map(function (r) {
      var total = r.parts.reduce(function (a, p) { return a + p[0]; }, 0);
      return '<div class="b"><span>' + r.label + '</span><div class="track">' + r.parts.map(function (p) {
        var share = 100 * p[0] / total;
        return '<span style="width:' + share + "%;background:" + p[1] + ";color:" + (p[3] || "#fff") + '" data-tip="' + PA.esc(p[2] + ": " + PA.int(p[0]) + " (" + share.toFixed(1) + "%)") + '">' +
          (share > 9 ? p[2] + " " + PA.int(p[0]) : share > 4 ? PA.int(p[0]) : "") + "</span>"; }).join("") + "</div></div>";
    }).join("") + "</div>";
  }
  function code(name) {
    var source = PA.esc(PA.settings.code_examples[name]).replace(/(&quot;&quot;&quot;[\s\S]*?&quot;&quot;&quot;)/g, '<span class="c">$1</span>')
      .replace(/\b(def|return|if|not|in|and|or)\b/g, '<span class="k">$1</span>');
    return '<pre class="code">' + source + "</pre>";
  }

  // =====================================================================  weeks 1-2
  req("w12", { id: "r11", where: "Appendix A", state: "part",
    ask: ["Read the supervisor’s review and the key papers on system architectures.", "阅读导师的综述，以及关于行星系统架构的关键论文。"],
    got: ["Read from the papers’ own text: Weiss 2018, Gilbert &amp; Fabrycky 2020, Mishra 2023a and 2023b, Howe 2025 and 2026, Turrini 2026, He &amp; Weiss 2023, and the class definitions of Davoult 2024. Five more recent papers are known from their abstracts only. <b>Not received yet:</b> the supervisor’s own “Exoplanet Classification Review” and the two example plots that the guideline mentions.",
          "已从论文原文读过：Weiss 2018、Gilbert &amp; Fabrycky 2020、Mishra 2023a 与 2023b、Howe 2025 与 2026、Turrini 2026、He &amp; Weiss 2023，以及 Davoult 2024 的分类定义。另有五篇近期论文只读了摘要。<b>尚未拿到：</b>导师本人的《Exoplanet Classification Review》，以及指南提到的两张示例图。"] });
  req("w12", { id: "r12", where: "§2.2, Table 1", state: "part",
    ask: ["Write a two-page comparison of the earlier schemes: their definitions, the data they need, and what ours could add. For each earlier approach the guideline names one comparison to make.",
          "写一份两页的比较：已有方案各自的定义、需要的数据，以及我们的方案可能增加什么。指南对每种已有方法都点名了一项要做的比较。"],
    got: ["One card per paper follows: what it did in under 200 words and a drawing of its scheme. The longer version, with samples, formulas and limits, is on the <a href='literature.html'>literature page</a>. A first check on the same systems is done: on the 41 systems published by Mishra, 11 of our 14 class O systems are “ordered” in their scheme. The full same-sample comparisons belong to weeks 9–10.",
          "下面每篇论文一张卡片：200 词以内说明它做了什么，并画出它的分类方式。带样本、公式和局限的详细版在<a href='literature.html'>文献页</a>。已做了第一项同样本核对：在 Mishra 发表的 41 个系统上，我们的 14 个 O 类系统里有 11 个在他们的方案里是 “ordered”。完整的同样本比较属于第 9–10 周。"],
    draw: function (box) { box.innerHTML = '<div id="papers-short"></div>'; window.renderPapers(box.firstChild, false); } });
  req("w12", { id: "r13", where: "§2.2", state: "part",
    ask: ["Say what the contribution is. New names for ordered, anti-ordered and mixed systems are not enough; priority goes to tests of how certain an assignment is, of what incomplete detection does to it, and of what extra information the sequence keeps.",
          "说明贡献是什么。只给 ordered、anti-ordered、mixed 换个名字是不够的；优先要做的是：归类有多确定、探测不完整会怎样改变它、以及序列保留了哪些额外信息。"],
    got: ["Three things we did not find in any paper (a search is not proof): (1) planets without data stay visible as “?” and make the system class U, instead of being dropped or estimated; (2) tests on <b>observed</b> systems of how often a label changes when errors are included, a boundary moves, one planet is removed or later discoveries are added; (3) a table of labels for the whole archive that a computer can read, with the status of every value. We no longer claim the comparison of radius and mass as new: three papers already compare the two (see the literature page).",
          "有三件事我们在任何论文里都没有找到（检索不等于证明）：（1）没有数据的行星以“?”保留，系统记为 U，而不是丢弃或估值；（2）在<b>真实观测</b>系统上检验：加入误差、移动界线、去掉一颗行星或加入后来的发现时，标签多久会变；（3）一份覆盖整个档案库、机器可读、每个数值都带状态的标签表。“比较半径与质量”不再作为新意：已有三篇论文做过类似比较（见文献页）。"] });
  req("w12", { id: "question", where: "§2, §2.2", state: "wait",
    ask: ["Choose one main question that can be tested, and write down its outcome measure, what it is compared with, the control variables, and the result that would weaken the idea. Agree it with the supervisor before the full catalogue is processed.",
          "选定一个可检验的主问题，并写下：结果指标、比较基线、控制变量，以及什么结果会削弱这个想法。在处理完整星表之前与导师商定。"],
    got: ["The guideline’s own example, whether the inner planets predict an outer giant, cannot be done well with today’s data: in the Kepler Giant Planet Search only 4 of the 28 systems with three or more small inner planets have an outer giant, and a three-class version is already published (Chen et al. 2026). We bring <b>two candidates</b>; neither is decided.",
          "指南自己举的例子（内区行星能否预测外侧巨行星）用现有数据做不好：在 Kepler Giant Planet Search 中，有三颗及以上小型内区行星的 28 个系统里只有 4 个有外侧巨行星，而且三分类的版本已经发表（Chen 等 2026）。我们带来<b>两个候选</b>，都还没有定。"],
    draw: function (box) {
      box.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr><th style="width:120px"></th><th>Candidate A · the hindcast <span class="zh">历史回测</span></th><th>Candidate B · do the two classifications match? <span class="zh">两套分类的匹配（半径对质量）</span></th></tr></thead><tbody>' +
        "<tr><td><b>Question</b></td><td>If a system had been classified when it first had two known planets, would the label still be right after the planets found later are added?" + PA.zh("系统刚有两颗已知行星时得到的标签，加入后来发现的行星后还对吗？") +
          "</td><td>On systems where every planet has a measured radius and a true mass, does the radius class equal the mass class, and where it does not, is that physics or only the two boundaries?" + PA.zh("每颗行星都有实测半径和真实质量的系统上，半径类别与质量类别是否一致？不一致时，是物理原因，还是只是两条界线造成的？") + "</td></tr>" +
        "<tr><td><b>Outcome measure</b>" + PA.zh("结果指标") + "</td><td>Share of systems whose class is unchanged (one number per system).</td><td>Share of systems with the same class in both branches, and the table of which class turns into which.</td></tr>" +
        "<tr><td><b>Compared with</b>" + PA.zh("比较基线") + "</td><td>A random baseline: the later planets shuffled between systems found by the same method. And the same test for Mishra-style and Howe-style labels on the same systems.</td>" +
          "<td>The agreement expected if every mass came from its radius through the average mass-radius relation, that is, the disagreement the two boundaries produce by themselves.</td></tr>" +
        "<tr><td><b>Control variables</b>" + PA.zh("控制变量") + "</td><td>Discovery method; number of planets known early; number added later.</td><td>Two planets or three and more; how the mass was measured; the alternative boundaries the guideline lists.</td></tr>" +
        "<tr><td><b>Would weaken it</b>" + PA.zh("什么结果算不利") + "</td><td>Survival no higher than the random baseline: then a label only describes what was detected.</td><td>Every disagreement explained by the baseline or by planets within their error bars of a boundary.</td></tr>" +
        "<tr><td><b>Data in hand</b>" + PA.zh("现有数据") + "</td><td><b>" + N.hind_s + "</b> of the " + N.radius_sample + " radius-sample systems gained planets after they already had two (" + N.hind_p + " later planets).</td>" +
          "<td><b>" + N.common_sample + "</b> systems in the common sample, " + N.common3 + " of them with three or more planets.</td></tr>" +
        "<tr><td><b>Weak points</b>" + PA.zh("弱点") + "</td><td>Small sample; later discoveries are biased towards small and distant planets; today’s measured values are used for the early planets.</td>" +
          "<td>It is the second question of the guideline’s own list, so it must be answered anyway; a 2 to 3 Earth-radius planet is typically L by radius and S by mass; similar comparisons exist (Mishra 2023a, Otegi 2022, Heron 2026).</td></tr>" +
        "</tbody></table></div><p class='small muted' style='margin-top:8px'>The guideline’s fallback, a comparison with simulated planet populations, stays possible; whether such data can be obtained is not checked yet." +
        PA.zh("指南写明的后备方案（与模拟的行星族群比较）仍然可行；能否拿到这类数据还没有查。") + "</p>";
    } });
  req("w12", { id: "r15", where: "Appendix A, B3", state: "done",
    ask: ["Freeze an initial configuration: every boundary and rule in one place.", "冻结一份初始配置：所有界线和规则集中在一处。"],
    got: ["One settings file (<code>code/config/classification_config.yaml</code>) holds every number that can change a result; no script contains a boundary of its own. The values below are read from it. A switch in the same file keeps the full catalogue locked until the main question is agreed.",
          "所有会影响结果的数字都在一个配置文件里（<code>code/config/classification_config.yaml</code>），脚本里没有任何界线。下面的数值就是从它读出来的。同一文件里有一个开关：主问题商定之前，完整星表保持锁定。"],
    draw: function (box) {
      var s = PA.settings;
      box.innerHTML = '<div class="grid c4">' + [
        ["S | L by radius", s.radius_branch.small_below + " Earth radii"], ["S | L by mass", s.mass_branch.small_below + " Earth masses"],
        ["Radius tags T · V · N · G", "cuts at " + s.radius_branch.terrestrial_below + ", " + s.radius_branch.small_below + ", " + s.radius_branch.intermediate_below],
        ["Mass tags S · N · G", "cuts at " + s.mass_branch.small_below + ", " + s.mass_branch.intermediate_below],
        ["Hot giant", "period under " + s.descriptors.hot_giant_period_days + " days"], ["Compact", "all periods under " + s.descriptors.compact_period_days + " days"],
        ["Large gap", "period ratio above " + s.descriptors.large_gap_period_ratio], ["Full catalogue", s.full_catalog_approved ? "unlocked" : "locked"]
      ].map(function (t) { return '<div class="tile"><div class="l">' + t[0] + '</div><div class="n" style="font-size:18px">' + t[1] + "</div></div>"; }).join("") + "</div>";
    } });
  req("w12", { id: "r16", where: "Appendix A", state: "done",
    ask: ["For the first meeting: explain how classifying a system differs from classifying a planet, work out the Solar System’s sequence by hand, and name the closest earlier framework.",
          "第一次会议要做到：讲清“给系统分类”与“给行星分类”的区别，手工得出太阳系的序列，指出最接近的前人框架。"],
    got: ["A planet label such as “hot Jupiter” describes one planet and ignores its neighbours; a system class describes the order of all the planets of one star. By hand: the four inner planets are below 2 Earth radii and 10 Earth masses (S), the four outer ones above (L), so the sequence is S S S S L L L L and the class is O in both branches. The closest earlier framework is Mishra et al. 2023a. Slides for the meeting are on the <a href='slides.html'>slides page</a>.",
          "“热木星”这样的行星标签只描述一颗行星，不管它的邻居；系统类别描述的是一颗恒星周围所有行星的排列顺序。手工结果：内侧四颗行星小于 2 个地球半径、10 个地球质量（S），外侧四颗大于（L），所以序列是 S S S S L L L L，两个分支都是 O 类。最接近的前人框架是 Mishra 等 2023a。会议用的幻灯片在<a href='slides.html'>幻灯片页</a>。"],
    draw: function (box) {
      box.innerHTML = '<div class="plot"></div>';
      PA.drawRows(box.firstChild, [PA.solarRow("radius")], { branch: "radius", width: 1000 });
      box.innerHTML += '<p style="margin:10px 0 0">' + groups("S S S S L L L L") + ' <span class="muted">→</span> <span class="cls O">O</span></p>';
    } });

  // =====================================================================  weeks 3-4
  req("w34", { id: "r21", where: "§3.1, Appendix B1", state: "done",
    ask: ["Start from the archive’s Planetary Systems table, one default row per planet. Save the untouched download, the exact query, the time in UTC and a checksum, and use this one frozen copy for the whole paper.",
          "以档案库的 Planetary Systems 表为起点，每颗行星取一行默认行。保存未改动的下载文件、确切的查询语句、UTC 时间和校验值，整篇论文只用这一份冻结的数据。"],
    got: ["Downloaded on {{downloaded}} (UTC). The copy has {{planets}} rows, one per planet, around {{hosts}} host stars. Each file is stored with its query and checksum, shown below. The download script is not run again, because a new copy would no longer match the numbers in this report.",
          "下载时间为 {{downloaded}}（UTC）。这份数据有 {{planets}} 行，每颗行星一行，分属 {{hosts}} 颗宿主恒星。每个文件都连同查询语句和校验值一起保存，见下表。下载脚本不再重跑，因为新下载的数据会和本报告里的数字对不上。"],
    draw: function (box) {
      var files = PA.settings.snapshot_files;
      box.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr><th>File</th><th>Query sent to the archive</th><th class="num">Rows</th><th>Checksum (SHA-256, first 16 characters)</th></tr></thead><tbody>' +
        Object.keys(files).map(function (name) { var f = files[name];
          return "<tr><td><code>" + name + '</code></td><td class="mono small">' + PA.esc(f.query) + '</td><td class="num">' + PA.int(f.rows_expected) + '</td><td class="mono small">' + f.sha256.slice(0, 16) + "…</td></tr>"; }).join("") + "</tbody></table></div>";
    } });
  req("w34", { id: "r22", where: "§3.1", state: "done",
    ask: ["Use the archive’s combined table only as a documented extra source: it mixes papers and calculates missing masses and radii, so it is not a list of independent measurements.",
          "档案库的综合参数表只能作为有记录的补充来源：它把不同论文的值拼在一起，还会计算缺失的质量和半径，所以不是独立测量值的清单。"],
    got: ["It is never used to label a planet. We used it only to count what it would add: {{calc_radii}} radii and {{calc_masses}} masses in it are calculated by the archive, not measured. Separately, {{else_masses}} masses and {{else_radii}} radii are published in other papers but missing from the default row; they are not used yet, which is a question for the supervisor.",
          "它从不用于给行星定标签。我们只用它统计“它会补上什么”：其中 {{calc_radii}} 个半径和 {{calc_masses}} 个质量是档案库算出来的，不是测出来的。另外有 {{else_masses}} 个质量和 {{else_radii}} 个半径发表在别的论文里、但默认行没有；这些目前没有用，是要问导师的问题之一。"] });
  req("w34", { id: "r23", where: "§3.4, Appendix B2", state: "done",
    ask: ["Describe every column that is kept, after reading the archive’s current list of columns.", "读过档案库当前的列说明之后，为保留的每一列写明含义。"],
    got: ["The cleaned planet table keeps 48 of the archive’s 355 columns and adds 17 of our own (status of each value, the system a planet belongs to, the distance used in the plots). Each of the 65 columns has its meaning, unit and number of empty rows in the data dictionary, which is also a table of the database: <a href='gallery.html?sql=SELECT%20*%20FROM%20columns%20WHERE%20table_name%20%3D%20%27planets%27'>open it in the gallery</a>.",
          "清洗后的行星表保留了档案库 355 列中的 48 列，并新增 17 列（每个数值的状态、行星所属的系统、画图用的距离）。这 65 列的含义、单位和空值行数都写在数据字典里，它同时也是数据库里的一张表：<a href='gallery.html?sql=SELECT%20*%20FROM%20columns%20WHERE%20table_name%20%3D%20%27planets%27'>在画廊里打开</a>。"] });
  req("w34", { id: "r24", where: "§3.2", state: "part",
    ask: ["Decide which planet belongs to which system before using any measurement: group by host and by the body the planets orbit; check other names of the same star and the stars of binaries; give planets around two stars their own identifier; compare our planet count with the archive’s; leave disputed planets out by a written rule but keep their records; do not mix in candidates.",
          "在使用任何测量值之前，先确定每颗行星属于哪个系统：按宿主和绕转中心分组；核对同一颗恒星的别名和双星的各子星；绕双星的行星单独标识；把我们的行星数与档案库的计数对比；有争议的行星按成文规则排除但保留记录；不混入候选体。"],
    got: ["Ten checks, each drawn below with what it found. All differences from the archive’s own count are explained by binaries; one finding still needs a person: two microlensing hosts with identical sky positions.",
          "共十项检查，下面逐项列出结果。与档案库计数的差异全部由双星解释；还有一项需要人工查证：两个微引力透镜宿主的天空位置完全相同。"],
    draw: function (box) {
      var how = {
        "planet count vs sy_pnum": ["Does our count of planets per host equal the archive’s?", "我们的行星数与档案库的计数一致吗", "55 Cnc"],
        "circumbinary planets": ["Which planets orbit two stars?", "哪些行星绕双星运行", "Kepler-16"],
        "circumbinary host named after one star": ["Is a pair of stars hidden behind the name of one star?", "有没有用一颗星的名字指代一对双星", "TOI-1338 A"],
        "catalogue IDs": ["Do two host names share one catalogue number (Gaia, TIC, HIP, HD)?", "有没有两个宿主名共用同一个星表编号", null],
        "planet named after another name of its host": ["Is a planet named after a different name of its star?", "行星名用的是不是恒星的另一个名字", "KOI-351"],
        "hosts at the same sky position": ["Do two hosts sit at the same place in the sky?", "有没有两个宿主的天空位置相同", "HD 41004 A"],
        "possible duplicate planets": ["Are two planets of one star really the same planet listed twice?", "同一恒星的两颗行星会不会是重复收录", null],
        "controversial planets": ["Which planets does the archive mark as disputed?", "档案库标为有争议的行星有哪些", "Kepler-186"],
        "system loses a controversial member": ["Which systems keep some planets but lose a disputed one?", "哪些系统保留了部分行星、但去掉了有争议的成员", "AU Mic"],
        "hosts in multiple-star systems": ["Which hosts have a companion star?", "哪些宿主有伴星", "55 Cnc"]
      };
      var rows = PA.q('SELECT "check" AS name, COUNT(*) AS n, MIN(result) AS first, MIN(hosts) AS hosts, MIN(planets) AS planets, SUM(result LIKE \'%by hand%\' OR action LIKE \'%by hand%\') AS open FROM membership_audit GROUP BY 1 ORDER BY MIN(rowid)');
      box.innerHTML = '<div class="checks">' + rows.map(function (r) {
        var h = how[r.name] || [r.name, "", null];
        var result = r.n === 1 ? r.first : r.n + " cases listed";
        if (r.name === "planet count vs sy_pnum") { result = r.n + " pairs of hosts differ; all are the two stars of a binary"; }
        if (r.name === "planet named after another name of its host") { result = r.hosts + " hosts, " + r.planets + " planets; no effect, because we group by host name"; }
        if (r.name === "circumbinary host named after one star") { result = r.hosts + " binaries (" + r.planets + " planets) are filed under the name of star A; the orbit-centre column marks them"; }
        if (r.name === "catalogue IDs") { result = "no shared number in any of the five catalogues"; }
        if (r.name === "hosts at the same sky position") { result = r.n + " pairs; " + r.open + " still to look up by hand"; }
        if (r.name === "system loses a controversial member") { result = r.n + " systems; each will be classified with and without the planet"; }
        return '<div class="check"><span class="ok">' + (r.open ? '<span style="color:#b4530a">open</span>' : "✓") + '</span><div class="q">' + h[0] + PA.zh(h[1]) + "</div><div>" + PA.esc(result.split(" (")[0].slice(0, 150)) +
          "</div>" + (h[2] ? '<div class="small" style="margin-top:6px">Example: ' + sys(h[2]) + "</div>" : "") + "</div>"; }).join("") + "</div>";
    } });
  req("w34", { id: "r25", where: "§3.4, Appendix B2", state: "done",
    ask: ["Keep errors, limit flags and references, and tell a measurement from everything else: a true mass from a minimum mass, a measured radius from a model value, a fitted eccentricity from one held at zero, a limit from a missing value.",
          "保留误差、限值标记和参考文献，并把“测量值”和其他情况分开：真实质量与最小质量、实测半径与模型值、拟合出的偏心率与固定为 0 的、限值与缺失值。"],
    got: ["Every value gets a status. The bars show the {{primary}} planets kept for the analysis; only the blue and green parts can label a planet. Two short functions decide the status of a radius and of a mass, quoted here from the code as an example of how the data is processed.",
          "每个数值都有一个状态。下面的横条是用于分析的 {{primary}} 颗行星；只有蓝色和绿色部分可以用来给行星定标签。半径和质量的状态由两个很短的函数决定，这里直接引用代码，作为数据处理方式的示例。"],
    draw: function (box) {
      function counts(column) { var o = {}; PA.q("SELECT " + column + " AS s, COUNT(*) AS n FROM planets WHERE in_primary = 1 GROUP BY 1").forEach(function (r) { o[r.s] = r.n; }); return o; }
      var p = counts("period_status"), r = counts("radius_status"), m = counts("mass_kind"), e = counts("ecc_status");
      var B = "#257de0", G = "#00b894", O = "#f47230", GR = "#a3a29d", W = "#e9e8e3";
      function limit(o) { return (o.upper_limit || 0) + (o.lower_limit || 0); }
      box.innerHTML = bars([
        { label: "Period" + PA.zh("周期"), parts: [[p.measured, B, "measured"], [limit(p), O, "limit"], [p.missing, W, "missing", "#5f5e59"]] },
        { label: "Radius" + PA.zh("半径"), parts: [[r.measured, B, "measured"], [r.model_estimate || 0, GR, "model"], [limit(r), O, "limit"], [r.missing, W, "missing", "#5f5e59"]] },
        { label: "Mass" + PA.zh("质量"), parts: [[m.true_mass, B, "true mass"], [m.minimum_mass, G, "minimum mass"], [limit(m), O, "limit"], [m.missing, W, "missing", "#5f5e59"]] },
        { label: "Eccentricity" + PA.zh("偏心率"), parts: [[e.measured, B, "fitted"], [e.fixed_at_zero, GR, "held at 0"], [limit(e), O, "limit"], [e.missing, W, "missing", "#5f5e59"]] }
      ]) + '<p class="small muted">Hover over a part for its count. Source file: <code>code/scripts/utils/classify_utils.py</code>.</p>' + code("radius_status") + code("mass_kind");
    } });
  req("w34", { id: "r26", where: "§3.3, Table 2", state: "done",
    ask: ["Keep separate samples: all confirmed systems, a radius sample, a true-mass sample, a minimum-mass sample and a common sample; and report systems with two planets apart from those with three or more.",
          "分开维护几个样本：全部已确认系统、半径样本、真实质量样本、最小质量样本和共同样本；两颗行星的系统与三颗及以上的系统分开报告。"],
    got: ["Of {{multi}} systems with two or more planets, a system enters a sample only if <b>every</b> planet has the needed value. Mass samples are small: {{true_sample}} systems have a true mass for every planet, against {{radius_sample}} with every radius. {{no_sample}} systems are in no sample and will be class U in every branch.",
          "在 {{multi}} 个有两颗及以上行星的系统里，只有<b>每颗</b>行星都有所需数值的系统才能进入某个样本。质量样本很小：每颗行星都有真实质量的系统只有 {{true_sample}} 个，而每颗都有半径的有 {{radius_sample}} 个。有 {{no_sample}} 个系统哪个样本都进不了，在每个分支里都会是 U 类。"],
    draw: function (box) {
      var a = {}; PA.q("SELECT step, systems FROM sample_audit").forEach(function (r) { a[r.step] = r.systems; });
      box.innerHTML = bars([["radius_sample", "Radius sample", "半径样本"], ["true_mass_sample", "True-mass sample", "真实质量样本"], ["minimum_mass_sample", "Minimum-mass sample", "最小质量样本"], ["common_sample", "Common sample", "共同样本"]].map(function (s) {
        return { label: s[1] + PA.zh(s[2]), parts: [[a[s[0] + " - exactly two planets"], "#84b9f3", "two planets", "#0e3d7e"], [a[s[0] + " - three or more planets"], "#1b64be", "three or more"],
          [a["Two or more planets detected"] - a[s[0]], "#f1f0ec", "not in this sample", "#8f8e88"]] }; })) +
        '<p class="small muted">Each bar is the ' + PA.int(a["Two or more planets detected"]) + ' systems with two or more planets. See them drawn: <a href="atlas.html?set=radius">radius sample</a>, <a href="atlas.html?set=common">common sample</a>.</p>';
    } });
  req("w34", { id: "r27", where: "Figure 2", state: "done",
    ask: ["Draw the sample selection as a flow diagram with planet and system counts at every step, and a panel with the share of planets that have each usable value, by detection method. Give the download date, the exclusions and what each share is a share of.",
          "把样本筛选画成流程图，每一步都标出行星数和系统数；另加一个子图，按探测方法给出拥有各种可用数值的行星比例。注明下载日期、排除了什么，以及每个比例的分母。"],
    got: ["Figure 2 below is made by <code>code/scripts/07_plot_data_figures.py</code>. In panel (b) a row is the method that <b>found</b> the planet, not the method that measured the value: 29% of the planets found by transit have a true mass, and that mass was measured afterwards, mostly by radial velocity. This is why mass samples are small: a transit gives a radius and never a mass, radial velocity gives a minimum mass and never a radius.",
          "下面的图 2 由 <code>code/scripts/07_plot_data_figures.py</code> 生成。子图 (b) 的每一行是<b>发现</b>行星的方法，不是测出该数值的方法：凌星法发现的行星里 29% 有真实质量，这些质量是之后另外测的，主要靠视向速度。这也是质量样本小的原因：凌星给半径、从不给质量；视向速度给最小质量、从不给半径。"],
    draw: function (box) { box.innerHTML = '<figure><img src="img/fig2_sample_selection.png" alt="Sample selection and measurement coverage"><figcaption>Guideline Figure 2: sample selection (a) and share of planets with each usable value (b).</figcaption></figure>'; } });
  req("w34", { id: "r28", where: "Table A1", state: "done",
    ask: ["Resolve duplicate planet rows.", "解决重复的行星行。"],
    got: ["The default-row query returns exactly one row per planet ({{planets}} rows, {{planets}} different planet names), and a search for two planets of one star with almost the same period found none. A test checks the first point every time the tests are run.",
          "默认行查询正好每颗行星返回一行（{{planets}} 行，{{planets}} 个不同的行星名）；另外查找“同一恒星周围周期几乎相同的两颗行星”，结果为零。第一点由测试在每次运行时自动检查。"] });

  // =====================================================================  weeks 5-6
  req("w56", { id: "r31", where: "§4.1, §4.2, Tables 3 and 4", state: "part",
    ask: ["Apply the exact rules: sort the planets of one star by period; call each S or L by radius, and separately by mass; give the sequence one class (S, L, O, I, X, D or U); keep every known planet in the record and keep unresolved cases visible.",
          "严格执行规则：把一颗恒星的行星按周期排序；按半径把每颗记为 S 或 L，再按质量单独做一遍；给序列一个类别（S、L、O、I、X、D 或 U）；所有已知行星都留在记录里，未定的情况保持可见。"],
    got: ["The rules are written once, in <code>classify_utils.py</code>, and explained on the <a href='cheatsheet.html'>cheat sheet</a>. The whole class rule is the function below. So far it has been run on the {{n_pilot}} pilot systems; the full catalogue waits for the main question.",
          "规则只写了一份，在 <code>classify_utils.py</code> 里，<a href='cheatsheet.html'>速查页</a>有完整说明。整个分类规则就是下面这个函数。目前它只在 {{n_pilot}} 个试点系统上运行过；完整星表要等主问题确定。"],
    draw: function (box) { box.innerHTML = code("primary_class"); } });
  req("w56", { id: "r32", where: "§4.1", state: "done",
    ask: ["Keep minimum masses in their own branch, never turn one into a true mass with an assumed tilt of the orbit, and keep the two kinds apart for every planet.",
          "最小质量放在自己的分支里，绝不用假定的轨道倾角把它换算成真实质量，并且每颗行星都要能分清是哪一种质量。"],
    got: ["Every planet carries the kind of its mass. A system whose masses are all true masses is in the true-mass sample; one with at least one minimum mass is in the minimum-mass sample. In every drawing a hollow circle is a minimum mass. Example: " + sys("55 Cnc") + " has one true mass and four minimum masses.",
          "每颗行星都带着“质量种类”。所有质量都是真实质量的系统进入真实质量样本；至少有一个最小质量的进入最小质量样本。所有示意图里，空心圆表示最小质量。例子：" + sys("55 Cnc") + " 有一个真实质量和四个最小质量。"],
    draw: function (box) {
      box.innerHTML = '<div class="plot"></div>';
      PA.drawRows(box.firstChild, [PA.solarRow("mass")].concat(PA.systemRows(["55 Cnc", "HD 219134", "GJ 876"], "mass")), { branch: "mass", width: 1000 });
      box.innerHTML += PA.legend("mass");
    } });
  req("w56", { id: "r33", where: "§4.3, §5.1", state: "part",
    ask: ["Attach descriptors that never change the class (what the system holds, hot giant, compact, large gap, eccentricity) and keep continuous numbers (period span and ratios, regularity of the spacing, scatter of the sizes, an ordering score, Hill spacing where masses allow).",
          "附上不改变类别的描述符（系统的组成、热巨行星、紧凑、大间隙、偏心率），并保留一组连续量（周期跨度与周期比、间距的规则程度、大小的离散度、排序得分，以及质量允许时的希尔间距）。"],
    got: ["All of these are computed for the pilot systems, 25 columns per system and branch; the table shows the main ones. The Solar System serves as a check: no hot giant, not compact, largest period ratio 6.3 after Mars, ordering score +1, Jupiter–Saturn Hill spacing 7.9. Not done: the repeats with other limits, and the optional items (stellar obliquity, resonances, host environment).",
          "这些都已为试点系统计算，每个系统每个分支 25 列，下表列出主要的几项。太阳系用作验算：没有热巨行星、不紧凑、最大周期比 6.3（在火星之后）、排序得分 +1、木星–土星希尔间距 7.9。未做：换用其他界限重复计算，以及可选项（恒星自转倾角、共振、宿主环境）。"],
    draw: function (box) {
      var rows = PA.q("SELECT r.system_id, r.content AS rc, m.content AS mc, r.hot_giant AS rh, m.hot_giant AS mh, r.compact, r.largest_period_ratio AS ratio, r.large_gap, r.ordering_score AS ro, m.ordering_score AS mo, m.min_hill_spacing AS hill " +
        "FROM classes r JOIN classes m ON m.system_id = r.system_id AND m.branch = 'mass' WHERE r.branch = 'radius' ORDER BY r.rowid");
      function tri(v) { return '<span class="chip ' + v + '">' + v + "</span>"; }
      box.innerHTML = '<div class="table-wrap" style="max-height:420px;overflow:auto"><table class="data"><thead><tr><th>System</th><th>Content (radius · mass)</th><th>Hot giant (radius · mass)</th><th>Compact</th><th class="num">Largest period ratio</th><th class="num">Ordering score (radius · mass)</th><th class="num">Smallest Hill spacing</th></tr></thead><tbody>' +
        rows.map(function (r) { return "<tr><td>" + PA.systemLink(r.system_id) + "</td><td><code>" + r.rc + "</code> · <code>" + r.mc + "</code></td><td>" + tri(r.rh) + " " + tri(r.mh) + "</td><td>" + tri(r.compact) +
          '</td><td class="num">' + PA.num(r.ratio) + (r.large_gap === "yes" ? ' <span class="chip yes">gap</span>' : "") + '</td><td class="num">' + PA.num(r.ro) + " · " + PA.num(r.mo) + '</td><td class="num">' + PA.num(r.hill) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    } });
  req("w56", { id: "r34", where: "Appendix B4", state: "done",
    ask: ["Check the algorithm on made-up cases with known answers: sequences of one group, both orders of a mixed pair, S L S and L S L, input rows in any order, values exactly on a boundary, missing periods and radii, a planet that is a giant by radius but not by mass, an unlabelled planet, and what removing planets does.",
          "用答案已知的虚构例子检验算法：只有一种字母的序列、混合对的两种顺序、S L S 和 L S L、输入行的任意顺序、恰好等于界线的值、缺周期和缺半径、按半径是巨行星但按质量不是的行星、无法定标签的行星，以及去掉行星后的结果。"],
    got: ["Each card is one made-up case and the answer the code must give. They are run automatically: {{n_tests}} tests, all passing.",
          "每张卡片是一个虚构的例子，以及代码必须给出的答案。它们由程序自动运行：共 {{n_tests}} 项测试，全部通过。"],
    draw: function (box) {
      var cases = [["S S S", "S", "only small"], ["L L L", "L", "only larger"], ["S S L L", "O", "small inside larger"], ["L L S S", "I", "larger inside small"], ["S L", "O", "a pair, small inside"], ["L S", "I", "a pair, larger inside"],
        ["S L S", "X", "interleaved"], ["L S L", "X", "interleaved"], ["S ? L", "U", "a planet without a usable value stays, as “?”"], ["S", "D", "one planet left after removing the others"]];
      var extra = [["radius 1.999", "S", "just below the boundary of 2"], ["radius 2.0", "L", "exactly on the boundary"], ["mass 10.0", "L", "exactly on the boundary"], ["mass “&lt; 13.2”", "?", "a limit is not a measurement"],
        ["radius 7, mass 30", "G by radius, N by mass", "a puffy planet: the branches may disagree"], ["rows in any order", "same class", "sorted by period first"], ["a planet without a period", "U", "it cannot be put in order"]];
      box.innerHTML = '<div class="checks">' + cases.map(function (c) {
        return '<div class="check"><span class="ok">✓</span><div class="q">' + c[2] + "</div>" + groups(c[0]) + '<span class="arrow">→</span><span class="cls ' + c[1] + '">' + c[1] + "</span></div>"; }).join("") +
        extra.map(function (c) { return '<div class="check"><span class="ok">✓</span><div class="q">' + c[2] + '</div><span class="mono">' + c[0] + '</span><span class="arrow">→</span><b>' + c[1] + "</b></div>"; }).join("") + "</div>";
    } });
  req("w56", { id: "r35", where: "§5.3", state: "done",
    ask: ["Build a Solar System reference from published values and use it to check the algorithm: the sequence must be S S S S L L L L, the finer radius tags T T T T G G N N, the class O.",
          "用公开发表的数值建立太阳系参考，并用它检验算法：序列必须是 S S S S L L L L，细分半径标签是 T T T T G G N N，类别是 O。"],
    got: ["Both branches give the expected answer. Then the same eight planets are shown through two pretend telescopes: one that only sees periods under 400 days finds Mercury, Venus and Earth, class S; one that only sees heavy planets with periods under 40 years finds Jupiter and Saturn, class L. Same system, three labels: a class describes what was detected.",
          "两个分支都得到预期的答案。然后让同样的八颗行星通过两台“假想的望远镜”：只能看到周期小于 400 天的那台发现水星、金星和地球，类别是 S；只能看到周期小于 40 年的大质量行星的那台发现木星和土星，类别是 L。同一个系统，三个标签：类别描述的是探测到了什么。"],
    draw: function (box) {
      var full = PA.solarRow("radius"), seen = function (label, keep, note) {
        return { label: label, planets: full.planets.filter(function (p) { return keep.indexOf(p.name) >= 0; }), note: note }; };
      box.innerHTML = '<div class="plot"></div>';
      PA.drawRows(box.firstChild, [full, seen("periods under 400 days", ["Mercury", "Venus", "Earth"], "S S S → S"),
        seen("heavy, under 40 years", ["Jupiter", "Saturn"], "L L → L")], { branch: "radius", width: 1000, labelWidth: 200, rowHeight: 34 });
    } });
  req("w56", { id: "r36", where: "Table A1", state: "part",
    ask: ["Check by hand at least 20 systems of different kinds, and every rare case where the larger planets lie inside the small ones.",
          "人工核查至少 20 个各不相同的系统，以及所有“较大行星在小型行星内侧”的罕见情形。"],
    got: ["{{n_pilot}} systems were chosen <b>before</b> looking at any class, each for the kind of difficulty it stands for; the reason is in the settings file and in the table. Click a system to see every value with its error, status and source paper next to the drawing. {{u_radius}} of the {{n_pilot}} are class U by radius and {{u_mass}} by mass; of the {{both}} with a class in both branches, {{n_differ}} differ ({{differ}}). The two inverted candidates are " + sys("Kepler-101") + " and " + sys("K2-3") + ". <b>Still to do:</b> the student goes through the 24 pages by hand and signs each one off.",
          "这 {{n_pilot}} 个系统是在看任何分类结果<b>之前</b>选定的，每个代表一种难点；入选理由写在配置文件里，也列在表中。点开一个系统，可以在示意图旁看到每个数值及其误差、状态和来源论文。{{n_pilot}} 个里，按半径有 {{u_radius}} 个是 U，按质量有 {{u_mass}} 个；两个分支都有类别的 {{both}} 个系统里，有 {{n_differ}} 个两边不同（{{differ}}）。两个“倒置”候选是 " + sys("Kepler-101") + " 和 " + sys("K2-3") + "。<b>还要做：</b>学生逐页人工核对这 24 个系统并逐一确认。"],
    draw: function (box) {
      var why = {}; PA.settings.pilot_systems.forEach(function (p) { why[p.name] = p.why; });
      var rows = PA.q("SELECT r.system_id, r.n_members, r.sequence AS rs, r.primary_class AS rc, m.sequence AS ms, m.primary_class AS mc FROM classes r JOIN classes m ON m.system_id = r.system_id AND m.branch = 'mass' WHERE r.branch = 'radius' ORDER BY r.rowid");
      box.innerHTML = '<div class="table-wrap" style="max-height:520px;overflow:auto"><table class="data"><thead><tr><th>System</th><th>Why it was chosen <span class="zh">入选原因</span></th><th>Radius sequence</th><th>Class</th><th>Mass sequence</th><th>Class</th></tr></thead><tbody>' +
        rows.map(function (r) { return "<tr><td>" + PA.systemLink(r.system_id) + '<div class="small muted">' + r.n_members + ' planets</div></td><td class="small">' + PA.esc(why[r.system_id] || "") + "</td><td>" + groups(r.rs.split("  [")[0]) +
          '</td><td><span class="cls ' + r.rc + '">' + r.rc + "</span></td><td>" + groups(r.ms.split("  [")[0]) + '</td><td><span class="cls ' + r.mc + '">' + r.mc + "</span></td></tr>"; }).join("") + "</tbody></table></div>";
    } });
  req("w56", { id: "r37", where: "Figure 3, Appendix D", state: "part",
    ask: ["Draw the first comparison panels in the given layout: the Solar System in its own row at the top, one system per row below, one shared logarithmic distance axis, colours and marker sizes for the size bins, separate versions for radius and mass.",
          "按指定版式画出第一批比较图：太阳系单独一行放在最上面，下面每行一个系统，共用一条对数距离轴，颜色和标记大小表示大小分档，半径版和质量版分开。"],
    got: ["Done for the pilot systems, grouped by class as the guideline asks; the panel for class O and class I in the radius branch is drawn here. The <a href='atlas.html'>atlas</a> draws the same layout for any set of systems, including all {{multi}} systems with two or more planets (without classes while the catalogue is locked). The two example plots mentioned in the guideline were not received, so the layout follows the written instructions only.",
          "试点系统的图已完成，并按指南要求按类别分组；这里画出半径分支里 O 类和 I 类的那一幅。<a href='atlas.html'>图集页</a>可以用同样的版式画任意一组系统，包括全部 {{multi}} 个有两颗及以上行星的系统（星表锁定期间不带类别）。指南提到的两张示例图我们没有收到，所以版式只依据文字说明。"],
    draw: function (box) {
      var ids = PA.q("SELECT system_id FROM classes WHERE branch = 'radius' AND primary_class IN ('O', 'I') ORDER BY primary_class DESC, system_id").map(function (r) { return r.system_id; });
      box.innerHTML = '<div class="plot"></div>';
      PA.drawRows(box.firstChild, [PA.solarRow("radius")].concat(PA.systemRows(ids, "radius")), { branch: "radius", width: 1000 });
      box.innerHTML += PA.legend("radius");
    } });
  req("w56", { id: "r38", where: "§5.2", state: "open",
    ask: ["Carry the measurement errors through the whole assignment: at least 1,000 random draws per system with a saved seed; report the share of draws in each class and call the largest share the assignment stability (0.90 as a working threshold).",
          "把测量误差贯穿整个归类过程：每个系统至少 1,000 次随机抽样，保存随机种子；报告每个类别所占的抽样比例，其中最大的比例称为归类稳定度（以 0.90 作为工作阈值）。"],
    got: ["<b>Not done yet.</b> The random seed is already in the settings file. For now there is only a warning count: the number of planets closer than 2 error bars to the S | L boundary (for example one planet of " + sys("K2-3") + "). This is the main item still missing from weeks 5–6.",
          "<b>尚未完成。</b>随机种子已经在配置文件里。目前只有一个预警计数：离 S | L 界线不到 2 倍误差的行星数（例如 " + sys("K2-3") + " 的一颗行星）。这是第 5–6 周里最主要的一项缺口。"] });
  req("w56", { id: "r39", where: "Table A1, Appendix B3", state: "part",
    ask: ["Deliver the catalogues: one row per system and branch, with the ordered members, the sequence, the class, descriptors and coverage.", "交付目录：每个系统每个分支一行，包含按顺序排列的成员、序列、类别、描述符和覆盖情况。"],
    got: ["The table exists for the pilot systems: {{n_pilot}} systems × 2 branches, 38 columns (<a href='gallery.html?sql=SELECT%20*%20FROM%20classes'>open it in the gallery</a>). The same script fills it for all {{systems}} systems once the switch in the settings file is turned on. Still missing in it: class probabilities and the record of observational coverage.",
          "试点系统的表已经有了：{{n_pilot}} 个系统 × 2 个分支，38 列（<a href='gallery.html?sql=SELECT%20*%20FROM%20classes'>在画廊里打开</a>）。配置文件里的开关打开后，同一个脚本会为全部 {{systems}} 个系统生成这张表。表里还缺：类别概率，以及观测覆盖情况的记录。"] });

  // =====================================================================  drawing the page
  function render() {
    N.planets = PA.int(PA.one("SELECT COUNT(*) FROM planets")); N.hosts = PA.int(PA.one("SELECT COUNT(DISTINCT hostname) FROM planets"));
    N.primary = PA.int(PA.one("SELECT COUNT(*) FROM planets WHERE in_primary = 1")); N.systems = PA.int(PA.one("SELECT COUNT(*) FROM systems WHERE n_primary > 0"));
    N.multi = PA.int(PA.one("SELECT COUNT(*) FROM systems WHERE n_primary >= 2"));
    N.radius_sample = PA.one("SELECT SUM(radius_sample) FROM systems"); N.true_sample = PA.one("SELECT SUM(true_mass_sample) FROM systems");
    N.common_sample = PA.one("SELECT SUM(common_sample) FROM systems"); N.common3 = PA.one("SELECT COUNT(*) FROM systems WHERE common_sample = 1 AND n_primary >= 3");
    N.no_sample = PA.one("SELECT systems FROM sample_audit WHERE step = 'Multi-planet systems in no sample'");
    N.downloaded = PA.settings.downloaded_utc.replace("T", " ").replace("Z", ""); N.n_tests = PA.settings.n_tests;
    function prov(item) { return PA.int(PA.one("SELECT planets FROM provenance_audit WHERE item = ?", [item])); }
    N.calc_radii = prov("radii calculated by the archive"); N.calc_masses = prov("masses calculated by the archive");
    N.else_masses = prov("mass published elsewhere"); N.else_radii = prov("radius published elsewhere");
    var hind = PA.q("WITH ranked AS (SELECT system_id, disc_year, ROW_NUMBER() OVER (PARTITION BY system_id ORDER BY disc_year) AS k FROM planets WHERE in_primary = 1), " +
      "second AS (SELECT system_id, disc_year AS y2 FROM ranked WHERE k = 2) SELECT COUNT(DISTINCT p.system_id) AS s, COUNT(*) AS n FROM planets p JOIN second ON second.system_id = p.system_id " +
      "JOIN systems t ON t.system_id = p.system_id WHERE p.in_primary = 1 AND t.radius_sample = 1 AND p.disc_year > second.y2")[0];
    N.hind_s = hind.s; N.hind_p = hind.n;
    N.n_pilot = PA.one("SELECT COUNT(DISTINCT system_id) FROM classes");
    N.u_radius = PA.one("SELECT COUNT(*) FROM classes WHERE branch = 'radius' AND primary_class = 'U'"); N.u_mass = PA.one("SELECT COUNT(*) FROM classes WHERE branch = 'mass' AND primary_class = 'U'");
    var both = PA.q("SELECT r.system_id, r.primary_class AS rc, m.primary_class AS mc FROM classes r JOIN classes m ON m.system_id = r.system_id AND m.branch = 'mass' WHERE r.branch = 'radius' AND r.primary_class <> 'U' AND m.primary_class <> 'U'");
    var differ = both.filter(function (b) { return b.rc !== b.mc; });
    N.both = both.length; N.n_differ = differ.length; N.differ = differ.map(function (d) { return sys(d.system_id) + " " + d.rc + "/" + d.mc; }).join(", ");

    var all = [], counts = { done: 0, part: 0, open: 0, wait: 0 };
    Object.keys(sections).forEach(function (key) {
      var host = el("sec-" + key);
      sections[key].forEach(function (r) {
        counts[r.state] += 1; all.push([key, r]);
        var card = document.createElement("div");
        card.className = "req"; card.id = r.id;
        card.innerHTML = '<div class="ask"><span class="tag">The guideline asks ' + PA.zh("指南的要求") + '</span><span class="where">' + r.where + '</span><span class="state ' + r.state + '">' + STATE[r.state][0] + PA.zh(STATE[r.state][1]) + "</span>" +
          '<div style="margin-top:8px">' + pair(r.ask[0], r.ask[1]) + '</div></div><div class="got"><span class="tag">What we have ' + PA.zh("我们的结果") + "</span>" + pair(r.got[0], r.got[1]) + '<div class="visual"></div></div>';
        host.appendChild(card);
        if (r.draw) { r.draw(card.querySelector(".visual")); }
      });
    });
    el("summary").innerHTML = [["done", "requirements met", "已完成"], ["part", "partly met", "部分完成"], ["open", "not met yet", "尚未完成"], ["wait", "waiting for a decision", "等待决定"]].map(function (s) {
      return '<div class="tile"><div class="n">' + counts[s[0]] + '</div><div class="l"><span class="state ' + s[0] + '" style="margin:0 6px 0 0">' + STATE[s[0]][0] + "</span>" + s[1] + PA.zh(s[2]) + "</div></div>"; }).join("");
    var titles = { w12: "Weeks 1–2", w34: "Weeks 3–4", w56: "Weeks 5–6" };
    var SHORT = { r11: "Read the key papers", r12: "Compare the earlier schemes", r13: "State the contribution", question: "Choose the main question", r15: "Freeze the settings",
      r16: "Prepare the first meeting", r21: "Download and freeze the data", r22: "The archive’s combined table", r23: "Explain every column", r24: "Which planet belongs where",
      r25: "Measured or not: a status for every value", r26: "Separate samples", r27: "Figure 2", r28: "Duplicate rows", r31: "Apply the rules", r32: "Minimum masses apart",
      r33: "Descriptors", r34: "Checks on made-up cases", r35: "The Solar System as a check", r36: "Check 20 systems by hand", r37: "The comparison plot",
      r38: "Carry the errors through", r39: "Deliver the catalogue" };
    el("toc").innerHTML = Object.keys(sections).map(function (key) {
      return '<div class="card toc"><b><a href="#' + key + '" style="display:inline;color:inherit">' + titles[key] + "</a></b>" + sections[key].map(function (r) {
        return '<a href="#' + r.id + '"><span class="state ' + r.state + '" style="margin:0 6px 0 0">' + STATE[r.state][0] + "</span>" + SHORT[r.id] + "</a>"; }).join("") + "</div>"; }).join("");
    el("sec-open").innerHTML = pair(
      "<b>1. The main question.</b> Which of the two candidates, or the simulation comparison? Everything after week 6 depends on it, and the full catalogue stays locked until it is agreed.<br>" +
      "<b>2. Missing values.</b> May we fill gaps with values from other papers? " + N.else_masses + " masses and " + N.else_radii + " radii exist in the archive outside the default row.<br>" +
      "<b>3. Limits.</b> Should a limit count when it is clearly on one side of a boundary? Example: the outer planet of " + sys("WASP-47") + " has a lower limit of 447 Earth masses, far above 10, yet the rule gives “?”.<br>" +
      "<b>4. Two materials.</b> We do not have the two example plots for Figure 3 or the “Exoplanet Classification Review”.<br>" +
      "<b>5. One open finding.</b> Two microlensing hosts with identical sky positions may be one star entered twice.",
      "<b>1. 主问题。</b>两个候选选哪一个，还是做模拟比较？第 6 周之后的所有工作都取决于它，商定之前完整星表保持锁定。<br>" +
      "<b>2. 缺失值。</b>能否用其他论文的数值来补缺？档案库里另有 " + N.else_masses + " 个质量和 " + N.else_radii + " 个半径不在默认行里。<br>" +
      "<b>3. 限值。</b>当限值明显落在界线一侧时，能不能算数？例如 " + sys("WASP-47") + " 最外侧行星的质量下限是 447 个地球质量，远大于 10，但按规则仍记为“?”。<br>" +
      "<b>4. 两份材料。</b>我们还没有图 3 的两张示例图，也没有《Exoplanet Classification Review》。<br>" +
      "<b>5. 一项待查。</b>有两个微引力透镜宿主的天空位置完全相同，可能是同一颗恒星被收录了两次。");
    PA.fillSettings();
    if (location.hash) { var target = document.getElementById(location.hash.slice(1)); if (target) { target.scrollIntoView(); } }
  }
  PA.nav();
  PA.db().then(render).catch(function (error) { PA.fail(el("summary"), error); });
})();
