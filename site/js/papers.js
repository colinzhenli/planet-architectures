/* The papers of the literature review: one entry per paper, used by literature.html (full) and report.html (short).
   Each entry: what the paper did in at most 200 words, a small drawing of its scheme, the details, and how it relates to our classes.
   The summaries were compiled from the papers' own text (arXiv sources and journal pages) in November 2026;
   entries marked "abstract only" were not read in full. Check a paper before quoting it. */
(function () {
  "use strict";
  var INK = "#1c1c1a", SOFT = "#5f5e59", LINE = "#d9d7cf", BLUE = "#2a78d6", RED = "#d83b3a", PURPLE = "#7b2fa8", GREY = "#b9b8b3";
  function svg(height, body) { return '<svg viewBox="0 0 420 ' + height + '" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="inherit">' + body + "</svg>"; }
  function text(x, y, t, size, fill, anchor, weight) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 11) + '" fill="' + (fill || SOFT) + '" text-anchor="' + (anchor || "start") + '"' + (weight ? ' font-weight="' + weight + '"' : "") + ">" + t + "</text>";
  }
  // a row of planets: xs = positions, rs = radii in pixels
  function strip(y, xs, rs, color, label) {
    var s = '<line x1="60" y1="' + y + '" x2="400" y2="' + y + '" stroke="' + LINE + '"/><circle cx="52" cy="' + y + '" r="5" fill="#f2b632"/>';
    xs.forEach(function (x, i) { s += '<circle cx="' + x + '" cy="' + y + '" r="' + rs[i] + '" fill="' + (Array.isArray(color) ? color[i] : color) + '"/>'; });
    return s + (label ? text(8, y - 12, label, 10.5, INK, "start", 600) : "");
  }
  function box(x, y, w, h, t, fill, sub) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="' + (fill || "#fff") + '" stroke="' + LINE + '"/>' +
      text(x + w / 2, y + (sub ? h / 2 - 2 : h / 2 + 4), t, 11, INK, "middle", 600) + (sub ? text(x + w / 2, y + h / 2 + 12, sub, 9.5, SOFT, "middle") : "");
  }
  function arrow(x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + SOFT + '" marker-end="url(#ah)"/>'; }
  var DEFS = '<defs><marker id="ah" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="' + SOFT + '"/></marker></defs>';

  window.PAPERS = [
    { id: "weiss2018", kind: "measure", title: "Weiss et al. 2018: “peas in a pod”",
      cite: "L. M. Weiss and 12 co-authors, AJ 155, 48 (California-Kepler Survey V)",
      en: "The paper that started the subject. In 355 Kepler systems with 909 planets, neighbouring planets tend to have similar sizes: the radii of adjacent planets are correlated (r about 0.65), and when two neighbours differ, the outer one is the larger in 65% of pairs. In systems with three or more planets the spacing is regular too: one period ratio predicts the next (r about 0.46). Of the planet pairs, 93% are at least 10 mutual Hill radii apart. The authors test the pattern against random draws of radii with the same detection limits. Whether it is partly a detection effect was argued for years (Zhu 2020 and Murchikova & Tremaine 2020 against; Weiss & Petigura 2020 for). It is a statistical regularity of the whole sample, not a label for a single system.",
      zh: "开创性的一篇。在 355 个开普勒系统里，相邻行星大小相近（相关系数约 0.65），间距也有规律。它给出的是整个样本的统计规律，不是给单个系统贴标签。",
      viz: svg(150, strip(40, [95, 135, 180, 232, 292], [6, 6.5, 6, 7, 6.5], BLUE, "typical system: similar sizes, regular spacing") +
        strip(100, [90, 112, 200, 300, 330], [3, 11, 5, 14, 4], GREY, "what random sizes and spacings would look like") +
        text(210, 138, "size of one planet predicts its neighbour: r ≈ 0.65", 11, INK, "middle")),
      cap: "A statistical pattern, not a classification.",
      details: "<b>Sample.</b> 909 planets in 355 multi-planet systems with Keck spectra of the host star; only pairs that would still be detected with their positions swapped. " +
        "<b>Numbers.</b> size ratio outer/inner: mean 1.29, median 1.14; only 7.8% of the planets are larger than 4 Earth radii, so the pattern is about sub-Neptunes. " +
        "<b>Data needed.</b> radii and periods (masses for the Hill spacing come from a mass-radius relation).",
      relation: "We must not present size similarity or regular spacing as new. Our size scatter, spacing scatter and Hill spacing descriptors measure the same things per system, so the two can be compared directly." },

    { id: "gilbert2020", kind: "measure", title: "Gilbert & Fabrycky 2020: measures of a system’s structure",
      cite: "G. J. Gilbert & D. C. Fabrycky, AJ 159, 281",
      en: "Instead of classes, six numbers per system, borrowed from information theory. Dynamical mass: total planet mass over stellar mass. Mass partitioning Q: 0 when all planets weigh the same, near 1 when one planet dominates. Monotonicity M: positive when mass grows outwards, negative when it shrinks, from the rank correlation of mass with orbital order. Characteristic spacing: the mean mutual Hill spacing. Gap complexity C: 0 for evenly spaced orbits, larger when one gap is much wider than the others; it needs three planets. Flatness: how well one common tilt explains the transit durations. For 335 Kepler systems, 72% of those with three or more planets have M above 0, and C is near zero for most with a long tail. Clustering in these numbers gives one main population and a minority (about 20%) that probably hides undetected planets in its gaps.",
      zh: "不分类，而是给每个系统算六个连续指标：质量分配 Q、单调性 M（质量随距离增大则为正）、间隙复杂度 C（间距均匀则为 0）等。",
      viz: svg(165, strip(34, [100, 150, 200, 250, 300], [6, 6, 6, 6, 6], BLUE, "gap complexity C ≈ 0: even spacing") +
        strip(84, [92, 118, 144, 300, 330], [6, 6, 6, 6, 6], BLUE, "C large: one wide gap (a missing planet?)") +
        strip(134, [100, 150, 200, 250, 300], [3.5, 5, 7, 9.5, 12], PURPLE, "monotonicity M &gt; 0: mass grows outwards") + ""),
      cap: "Continuous measures; two clusters appear afterwards.",
      details: "<b>Sample.</b> 864 planets in 335 systems (129 with three or more planets). <b>Masses</b> are not measured: every radius is converted with a mass-radius-period relation. " +
        "<b>Formulas.</b> Q = N/(N−1) · Σ(m<sub>i</sub>* − 1/N)², with m<sub>i</sub>* the mass fractions; M = ρ<sub>Spearman</sub> · Q<sup>1/N</sup>; C from the normalised logarithmic period gaps. " +
        "<b>Data.</b> The table of all 335 systems is public.",
      relation: "Our ordering score is the two-group cousin of the monotonicity M, and the guideline asks us to compare the two on the same systems. M uses masses estimated from radii; our mass branch uses measured masses only." },

    { id: "mishra2023a", kind: "classes", title: "Mishra et al. 2023a: four architecture classes",
      cite: "L. Mishra, Y. Alibert, S. Udry, C. Mordasini, A&A 670, A68",
      en: "The closest earlier work to ours. Each system gets one of four classes from the masses of neighbouring planets. Two numbers decide. The coefficient of similarity C_S is the average of log10(mass of the next planet / mass of this planet) from the inside out: positive when mass grows outwards. The coefficient of variation C_V is the spread of the masses. Rule: C_S above +0.2 is ordered; below −0.2 is anti-ordered; in between, the system is similar when C_V is small and mixed when it is large. The Solar System is ordered. The scheme is scale-free: four Jupiters and four Earths are both similar. It is applied to 1,000 simulated systems and to 41 observed systems with four or more planets, where minimum masses are treated as masses. The same coefficients are computed for radius, mostly on simulated systems, but no class boundaries are set for radius.",
      zh: "与我们最接近的工作。用相邻行星的质量比定义四类：similar（相近）、ordered（向外增大）、anti-ordered（向外减小）、mixed（混合）。只看比值，不看绝对大小。",
      viz: svg(190, DEFS + '<line x1="30" y1="34" x2="390" y2="34" stroke="' + SOFT + '"/>' +
        '<rect x="30" y="24" width="120" height="20" fill="#fbdcdb"/><rect x="150" y="24" width="120" height="20" fill="#eeede9"/><rect x="270" y="24" width="120" height="20" fill="#dbe9fb"/>' +
        text(90, 38, "anti-ordered", 10.5, INK, "middle", 600) + text(210, 38, "similar or mixed", 10.5, INK, "middle", 600) + text(330, 38, "ordered", 10.5, INK, "middle", 600) +
        text(150, 58, "−0.2", 10, SOFT, "middle") + text(270, 58, "+0.2", 10, SOFT, "middle") + text(210, 14, "C_S: average log mass ratio, inner to outer", 10.5, SOFT, "middle") +
        strip(88, [110, 170, 230, 290], [5, 5.5, 5, 5.5], PURPLE, "similar") + strip(118, [110, 170, 230, 290], [3, 5, 8, 12], PURPLE, "ordered") +
        strip(148, [110, 170, 230, 290], [12, 8, 5, 3], PURPLE, "anti-ordered") + strip(178, [110, 170, 230, 290], [4, 12, 3, 9], PURPLE, "mixed")),
      cap: "Classes from mass ratios of neighbours; no fixed size boundary.",
      details: "<b>Rule.</b> C_S = log10(M<sub>outermost</sub> / M<sub>innermost</sub>) / (n − 1); similar if |C_S| ≤ 0.2 and C_V ≤ √(n−1)/2, mixed if C_V is larger. A two-planet system can never be mixed. " +
        "<b>Checks in the paper.</b> Solar System: C_S = 0.36, ordered; its inner four planets alone: similar; its outer four: anti-ordered. " +
        "<b>Radius.</b> Section 5.1 relates the radius and mass coefficients (correlation 0.89 for systems with two or more planets); a footnote leaves radius class boundaries to a future study. " +
        "<b>Limits.</b> No error propagation into the class, no test of what a missed planet does, systems with unknown masses are left out.",
      relation: "Our O is close to “ordered” but not the same: on Mishra’s own 41 systems, with their masses and a boundary of 10 Earth masses, 11 of our 14 O systems are “ordered” (our own check). Their “similar” spreads over our S, L, O and X, because we use a fixed boundary and they use ratios." },

    { id: "mishra2023b", kind: "classes", title: "Mishra et al. 2023b: how each class forms",
      cite: "L. Mishra, Y. Alibert, S. Udry, C. Mordasini, A&A 670, A69",
      en: "The second paper asks where the four classes come from, using 1,000 simulated systems around a Sun-like star. The starting disc decides the first split: about 99% of discs with less than about 200 Earth masses of solids end as similar systems, and so do over 98% of systems around metal-poor stars. Heavier discs produce the other three classes, and their later history tells them apart: the more planets a system loses in close encounters, the further it moves from mixed to anti-ordered to ordered (a typical ordered system ejected 23 bodies, a similar one none). The authors call the first effect nature and the second nurture. Everything is model output: the paper says its results hinge on the formation model, and the 41 observed systems are compared only by eye.",
      zh: "用 1,000 个模拟系统解释四类的成因：盘里固体少就形成 similar；固体多时，后期动力学相互作用越强，越偏向 ordered。结论依赖模型。",
      viz: svg(170, DEFS + box(10, 10, 150, 36, "disc with few solids", "#f7f6f2", "below ~200 Earth masses") + box(10, 110, 150, 36, "disc with many solids", "#f7f6f2", "above ~1 Jupiter mass") +
        arrow(160, 28, 250, 28) + box(254, 10, 150, 36, "similar", "#eeede9", "99% of such discs") +
        arrow(160, 128, 250, 86) + arrow(160, 128, 250, 128) + arrow(160, 128, 250, 162) +
        box(254, 70, 150, 30, "mixed", "#fff", "7 bodies ejected") + box(254, 106, 150, 30, "anti-ordered", "#fff", "14.5 ejected") + box(254, 142, 150, 26, "ordered · 23 ejected", "#dbe9fb")),
      cap: "Simulation result (Bern model): disc mass first, then violence.",
      details: "<b>Model.</b> Bern planet-formation model, 100 seed bodies per system, followed for 20 million years. <b>Prediction that can be tested.</b> Metal-poor stars should host mostly similar systems. " +
        "<b>Caveat stated by the authors.</b> The classes ignore absolute mass; a separate framework that is sensitive to it is announced.",
      relation: "This is the model for a simulation test, the guideline’s fallback for the main question: run our classes on simulated systems where every planet is known. Whether the simulated populations can be obtained is not checked yet." },

    { id: "howe2025", kind: "classes", title: "Howe et al. 2025: classes from inner and outer parts",
      cite: "A. R. Howe, J. C. Becker, C. C. Stark, F. C. Adams, AJ 169, 149",
      en: "A rule-based scheme for the whole archive: 4,259 systems, of which 78% have one planet and are not classified. A system with three or more planets is first cut into an inner and an outer part, at a period ratio above 5 where the next planet is Jupiter-sized and beyond 130 days. The inner part is then named by two yes-or-no questions: is there a Jupiter-sized planet (above 6 Earth radii) among the inner planets, and is there a period ratio above 5 among them? That gives closely spaced or gapped peas-in-a-pod systems, and closely spaced or gapped warm-Jupiter systems. Hot Jupiters, ultra-short periods and super-puffs are flags on top. About four fifths of the classifiable systems fall into one class, closely spaced peas in a pod. Missing radii or masses are filled in from a mass-radius relation, using the archive’s combined table.",
      zh: "覆盖整个档案库的规则式方案：先按周期间隙把系统分成内区和外区，再看内区有没有木星大小的行星、有没有大间隙。约八成可分类系统落在同一类里；缺失值用质量–半径关系补上。",
      viz: svg(190, DEFS + box(130, 6, 160, 28, "3 or more planets") + arrow(210, 34, 210, 50) +
        box(90, 52, 240, 30, "cut at a period ratio &gt; 5", "#f7f6f2", "outer part starts with a Jupiter beyond 130 d") + arrow(210, 82, 210, 98) +
        text(210, 110, "inner part: Jupiter-sized planet?   gap &gt; 5?", 10.5, INK, "middle", 600) +
        box(20, 120, 185, 28, "closely spaced peas in a pod", "#dbe9fb", "no · no  (about 80%)") + box(215, 120, 185, 28, "gapped peas in a pod", "#fff", "no · yes") +
        box(20, 154, 185, 28, "closely spaced warm Jupiter", "#fff", "yes · no") + box(215, 154, 185, 28, "gapped warm Jupiter", "#fff", "yes · yes")),
      cap: "A decision tree on periods and on one size cut (6 Earth radii).",
      details: "<b>Data.</b> Archive combined table of 24 September 2024; 73 planets removed; several values filled in or replaced by hand. <b>Planet types.</b> Earth below 1.75, sub-Neptune to 3.5, Neptune to 6, Jupiter above 6 Earth radii; only Jupiter or not enters the classes. " +
        "<b>Two-planet systems</b> get only three coarse classes. <b>Limits.</b> The authors call the 130-day limit arbitrary and over-fitted; the labels are published as figure rows, not as a table.",
      relation: "Our S, L, O, I and X can all occur inside Howe’s largest class, so our classes could split it. Kepler-11 is O for us and Howe’s prototype of peas in a pod. Howe fills gaps with estimated values; we keep such planets as “?” and the system as U." },

    { id: "howe2026", kind: "classes", title: "Howe et al. 2026: do the classes depend on the star?",
      cite: "A. R. Howe, J. C. Becker, F. C. Adams, AJ 171, 148",
      en: "The follow-up asks whether each class of the 2025 scheme prefers a kind of host star. For every class the authors compare the positions of its host stars in the plane of stellar mass and metal content with the positions of all hosts, using a nearest-neighbour statistic. Known trends come out clearly: Jupiter-sized planets are rare around light and metal-poor stars, almost all hosts above two solar masses have Jupiters, and Earth-only systems reach down to the lightest stars. Beyond that, most classes are consistent with being drawn from the general population of hosts with or without Jupiters. Our reading of their table: once you know whether a system has a giant, the finer architecture class says little more about the star.",
      zh: "续篇：各类别是否偏好某种恒星？除了已知的“巨行星偏好大质量、富金属恒星”之外，更细的类别与恒星性质关系很弱。",
      viz: svg(160, '<line x1="50" y1="130" x2="390" y2="130" stroke="' + SOFT + '"/><line x1="50" y1="130" x2="50" y2="14" stroke="' + SOFT + '"/>' +
        text(220, 150, "mass of the host star", 10.5, SOFT, "middle") + '<text transform="translate(18,74) rotate(-90)" font-size="10.5" fill="' + SOFT + '" text-anchor="middle">metal content</text>' +
        [[90, 100], [110, 82], [130, 108], [150, 90], [170, 76], [120, 60], [100, 118], [160, 104], [190, 96], [140, 72]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + BLUE + '" opacity="0.75"/>'; }).join("") +
        [[230, 60], [260, 44], [290, 66], [320, 38], [250, 76], [300, 50], [340, 58], [280, 30], [210, 70], [360, 42]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + RED + '" opacity="0.75"/>'; }).join("") +
        text(120, 28, "hosts without a Jupiter", 10.5, BLUE, "middle", 600) + text(310, 100, "hosts with a Jupiter", 10.5, RED, "middle", 600)),
      cap: "Schematic: the split that matters is giant or no giant.",
      details: "<b>Data.</b> Archive table of 2 October 2025; stars younger than 30 million years removed. <b>Method.</b> A two-sample nearest-neighbour statistic in the (stellar mass, metal content) plane, class by class. " +
        "<b>Read from</b> the accepted preprint; the printed version was not seen.",
      relation: "A warning for any test of ours that uses the host star: a class must add something beyond “has a giant planet”, or it only repeats the known giant-planet trend." },

    { id: "turrini2026", kind: "classes", title: "Turrini et al. 2026: two families of systems",
      cite: "D. Turrini, C. Danielski and 10 co-authors, Nature Astronomy (13 October 2026)",
      en: "Two families, split by one number: the total mass of the planets divided by the mass of the star. Among 298 archive systems with a distance and a mass (true or minimum) for every planet, this number has two peaks. The lower-mass family, below roughly 80 Earth masses around a Sun-like star, lives mostly around stars of solar mass or less, is tightly packed, follows the peas-in-a-pod pattern and is dynamically as calm as the Solar System. The high-mass family, above roughly 400 Earth masses, forms around metal-rich, heavier stars and is about ten times more excited. Systems in between are left out as uncertain. The authors say that the two peaks are probably connected to how the planets were found (transits against radial velocity), and they test their comparisons by redrawing every system’s values 10,000 times.",
      zh: "按“行星总质量 ÷ 恒星质量”把系统分成两族：低质量族排列紧密、动力学上平静；高质量族出现在富金属、更重的恒星周围，动力学上更“热”。作者承认双峰与发现方法有关。",
      viz: svg(160, '<line x1="30" y1="120" x2="400" y2="120" stroke="' + SOFT + '"/>' +
        '<path d="M40,120 C80,120 90,30 130,30 C170,30 175,112 205,112 C235,112 245,50 285,50 C325,50 340,120 390,120" fill="#eaf2fc" stroke="' + BLUE + '" stroke-width="1.6"/>' +
        '<rect x="170" y="14" width="72" height="106" fill="#eeede9" opacity="0.8"/>' + text(206, 28, "uncertain", 10, SOFT, "middle") +
        text(110, 142, "lower-mass family", 11, INK, "middle", 600) + text(310, 142, "high-mass family", 11, INK, "middle", 600) +
        text(215, 157, "total planet mass / stellar mass (logarithmic)", 10.5, SOFT, "middle")),
      cap: "Two peaks in one number; the middle is excluded.",
      details: "<b>Boundaries.</b> log10 of the mass ratio below −3.602 (lower-mass) and above −2.927 (high-mass), from a two-component mixture fit. <b>Other samples.</b> 189 systems with uniform stellar values, 89 with all eccentricities, 68 with true masses only. " +
        "<b>Data.</b> The four sample tables are public.",
      relation: "The guideline asks whether our classes split these families usefully on a common mass sample. Their sample is a ready list of systems with masses to try it on. It is not an ordering scheme: it ignores which planet is inside which." },

    { id: "heweiss2023", kind: "predict", title: "He & Weiss 2023: uneven inner gaps predict an outer giant",
      cite: "M. Y. He & L. M. Weiss, AJ 166, 36",
      en: "A prediction test, and the result our example question would have to beat. In the Kepler Giant Planet Search, 63 Kepler systems were followed for years with radial velocities, so both detections and non-detections of outer giants are known. Inner systems with an outer giant have a higher gap complexity, that is, more uneven spacing: the four systems with three or more small inner planets and an outer giant all have a gap complexity of 0.32 or more, while the median of the 22 systems without one is 0.06 and no system below 0.3 has a giant. Size similarity and size ordering of the inner planets show no such link; for monotonicity the test gives p = 0.99. The catch is the sample: four systems with a giant against 22 without (seven against 37 if two inner planets are enough).",
      zh: "一个预测检验：内区间距不均匀的系统更可能有外侧巨行星；而内区行星的大小顺序与外侧巨行星无关。样本很小（4 对 22）。",
      viz: svg(150, strip(40, [95, 125, 160, 200], [5, 5, 5, 5], BLUE, "even inner spacing: outer giant rare") +
        strip(100, [92, 110, 190, 212], [5, 5, 5, 5], BLUE, "uneven inner spacing: outer giant more likely") + '<circle cx="350" cy="100" r="13" fill="' + RED + '"/>' +
        text(350, 132, "outer giant", 10, RED, "middle", 600) + '<circle cx="350" cy="40" r="13" fill="none" stroke="' + GREY + '" stroke-dasharray="3 3"/>'),
      cap: "The predictor is the spacing, not the order of sizes.",
      details: "<b>Definitions.</b> Small planet: minimum mass below 50 Earth masses, or transiting and smaller than 4 Earth radii. Outer giant: 50 Earth masses to 13 Jupiter masses, outside every small planet. " +
        "<b>Test.</b> Two-sample tests on gap complexity: p about 0.02. <b>Sensitivity.</b> The survey reaches out to roughly 5 to 10 AU.",
      relation: "The guideline’s example question is whether our sequence predicts outer giants better than this. We checked the data: 4 systems with a giant among 28 with three or more small inner planets. Too few, and the ordering version already has a published null result here." },

    { id: "davoult2024", kind: "classes", title: "Davoult et al. 2024: a size boundary plus an order",
      cite: "A. Davoult, Y. Alibert, L. Mishra, A&A 689, A309",
      en: "The closest scheme in spirit to ours, built to ask which systems can host an Earth-like planet. A system is low-mass when its heaviest planet is at most 20 Earth masses; otherwise it is ordered, anti-ordered or mixed, from the slope of mass against distance. The important part for us is the second half of the paper: the authors pass simulated systems through a model of what a survey would detect and tabulate how often the class of the detected planets equals the class of the full system. That is the question “does a label survive missed planets?”, answered for simulated systems. The scheme uses masses, not radii, and is applied to 116 observed systems with three or more planets with masses.",
      zh: "思路上与我们最接近：先用质量界线（最重的行星不超过 20 个地球质量为“低质量”），再看质量随距离的斜率。它在模拟系统上回答了“漏掉行星后类别还对不对”。",
      viz: svg(150, DEFS + box(110, 8, 200, 30, "heaviest planet ≤ 20 Earth masses?") + arrow(160, 38, 100, 62) + arrow(260, 38, 320, 62) +
        box(30, 64, 140, 30, "low-mass", "#dbe9fb", "yes") + box(250, 64, 140, 30, "slope of mass with distance", "#f7f6f2", "no") +
        arrow(320, 94, 250, 116) + arrow(320, 94, 320, 116) + arrow(320, 94, 390, 116) +
        text(240, 132, "ordered", 10.5, INK, "middle", 600) + text(320, 132, "mixed", 10.5, INK, "middle", 600) + text(392, 132, "anti-ordered", 10.5, INK, "end", 600)),
      cap: "One mass boundary, then an ordering.",
      details: "<b>Read.</b> The class definitions were taken from the paper’s source; the rest of the paper was not studied in the same detail. <b>Difference.</b> A fitted slope rather than the order of two groups; mass only.",
      relation: "It did for simulated systems what our stability tests and the hindcast candidate would do for observed ones. It is the reference to cite and to compare numbers with." },

    { id: "chen2026", kind: "predict", title: "Chen et al. 2026: small-only, large-only or mixed, against cold Jupiters",
      cite: "Chen et al., ApJL 1002, L42",
      en: "A published version of the coarse label that our S, L and mixed classes would give, tested against outer giants. 109 transiting systems are split at the radius valley, near 1.9 Earth radii: 52 contain only sub-Neptunes, 28 only super-Earths and 29 both. Cold Jupiters are then counted in each group: 10 of the 52 sub-Neptune-only systems have one, 3 of the 28 super-Earth-only systems, and 3 of the 29 mixed ones. So the three-class version of “does the inner architecture tell you about an outer giant” exists already, with a boundary almost equal to our 2 Earth radii.",
      zh: "已发表的“三分类”检验：按半径谷（约 1.9 个地球半径）把 109 个系统分成只有超级地球、只有亚海王星、两者都有，再数各组里有冷木星的比例。",
      viz: svg(150, [["sub-Neptunes only", 52, 10, 30], ["super-Earths only", 28, 3, 70], ["both", 29, 3, 110]].map(function (g) {
          return text(8, g[3] + 4, g[0], 10.5, INK, "start", 600) + '<rect x="130" y="' + (g[3] - 9) + '" width="' + g[1] * 4.6 + '" height="18" rx="3" fill="#dbe9fb"/>' +
            '<rect x="130" y="' + (g[3] - 9) + '" width="' + g[2] * 4.6 + '" height="18" rx="3" fill="' + RED + '"/>' + text(136 + g[1] * 4.6, g[3] + 4, g[2] + " of " + g[1], 10.5, SOFT);
        }).join("") + text(130, 140, "red: systems with a cold Jupiter", 10.5, RED)),
      cap: "Counts quoted from our reading notes.",
      details: "<b>Note.</b> Only the numbers above were extracted; the paper’s methods were not studied in detail.",
      relation: "The S-only against L-only against mixed version of the outer-giant question is taken. A new test has to use the order (O, I, X) or something else this label does not have." },

    { id: "planets", kind: "planet", title: "Where the size boundaries come from",
      cite: "Fulton et al. 2017, AJ 154, 109 · Rogers 2015, ApJ 801, 41 · Chen & Kipping 2017, ApJ 834, 17",
      en: "Three single-planet results stand behind the boundaries. Fulton and co-authors found a gap in the sizes of small Kepler planets: few planets lie between about 1.5 and 2 Earth radii, with a peak of super-Earths below and a peak of sub-Neptunes above. Our S and L boundary at 2 Earth radii sits at the upper edge of that gap, and the tag V marks the gap itself. Rogers showed that most planets larger than about 1.6 Earth radii are too light for their size to be made of rock alone, which is why S means small and never rocky, and why the tag T stops at 1.6. Chen and Kipping fitted the average relation between mass and radius; on that average a planet of 2 Earth radii weighs about 5 Earth masses, so our radius and mass boundaries are not equivalent.",
      zh: "边界的来历：小型行星的半径分布在 1.5–2 个地球半径之间有一个“谷”（Fulton）；大于约 1.6 个地球半径的行星多半不是纯岩石（Rogers）；平均质量–半径关系（Chen & Kipping）说明 2 个地球半径大约对应 5 个地球质量。",
      viz: svg(150, '<line x1="30" y1="112" x2="400" y2="112" stroke="' + SOFT + '"/>' +
        '<path d="M40,112 C70,112 85,40 120,40 C150,40 160,92 185,92 C210,92 225,30 265,30 C310,30 340,112 395,112" fill="#eaf2fc" stroke="' + BLUE + '" stroke-width="1.6"/>' +
        '<line x1="150" y1="20" x2="150" y2="118" stroke="' + SOFT + '" stroke-dasharray="3 3"/><line x1="200" y1="14" x2="200" y2="118" stroke="' + INK + '" stroke-width="1.5"/>' +
        text(150, 130, "1.6", 10.5, SOFT, "middle") + text(200, 130, "2", 10.5, INK, "middle", 700) + text(110, 26, "super-Earths", 10.5, INK, "middle", 600) + text(290, 18, "sub-Neptunes", 10.5, INK, "middle", 600) +
        text(215, 146, "planet radius (Earth radii); S left of 2, L right of 2", 10.5, SOFT, "middle")),
      cap: "Schematic of the radius gap; the tag V is the strip between 1.6 and 2.",
      details: "<b>Status.</b> These three summaries are from general knowledge of the papers, not from the detailed reading notes; check the numbers before quoting them.",
      relation: "They justify the boundaries but also show their limit: a boundary inside a gap puts fewer planets near it, but planets near 2 Earth radii can still change group within their error bars." },

    { id: "recent", kind: "measure", title: "Recent papers on ordering and on missed planets (abstracts only)",
      cite: "Otegi et al. 2022, A&A 658, A107 · Lozovsky & Perets 2025, arXiv:2508.13274 · Heron, Wang & Petrovich 2026, arXiv:2611.23217 · Nesvorný et al. 2026, arXiv:2608.28548 · Turtelboom et al. 2025, arXiv:2409.03852",
      en: "Five papers we know only from their abstracts. Otegi and co-authors compare how alike the planets of one system are in radius and in mass, for 48 systems with both. Lozovsky and Perets find that inner planets tend to be smaller in Kepler systems with two to four planets, after accounting for detection. Heron and co-authors measure radius and mass ordering in compact systems and find less ordering near resonances, more clearly in radius than in mass. Nesvorný and co-authors model missed planets and state that a detected Kepler system has roughly an even chance of having lost an inner or middle planet, and that the size ordering is affected by such losses. Turtelboom and co-authors made predictions of additional planets for 52 TESS systems and checked them against planets found later: 24 systems gained 31 planets, and no model predicted them well.",
      zh: "五篇只读过摘要的近期论文：同一系统内行星在半径与质量上的相似度（Otegi）；内侧行星偏小（Lozovsky & Perets）；致密系统的半径与质量排序（Heron）；漏检行星对排序的影响（Nesvorný）；用后来的发现检验行星预测（Turtelboom）。",
      viz: svg(140, DEFS + strip(36, [100, 150, 205], [5, 6, 8], BLUE, "planets known first") + strip(96, [100, 150, 205, 300], [5, 6, 8, 4], [BLUE, BLUE, BLUE, RED], "after a later discovery") +
        arrow(210, 48, 210, 78) + text(300, 122, "does the label survive?", 10.5, RED, "middle", 600)),
      cap: "The design of Turtelboom et al., which our hindcast candidate borrows.",
      details: "<b>Status.</b> Abstracts only. The statements about radius against mass (Otegi, Heron) mean that a comparison of radius and mass patterns on the same systems is not new by itself.",
      relation: "They set the bar for both candidate questions: an ordering result must deal with missed planets, and a radius-against-mass result must say what it adds to these." }
  ];

  var KINDS = { classes: "classes", measure: "measures", predict: "prediction test", planet: "single planets" };
  // Draws the papers into an element. full = true adds the details (literature page); false is the short form (report).
  window.renderPapers = function (element, full) {
    element.innerHTML = window.PAPERS.map(function (p) {
      return '<div class="paper" id="' + p.id + '"><div><span class="kind ' + p.kind + '">' + KINDS[p.kind] + "</span><h3>" + p.title + '</h3><div class="cite">' + p.cite + "</div>" +
        "<p>" + p.en + '</p><p class="zh">' + p.zh + "</p>" + (full ? '<p class="small">' + p.details + "</p>" : "") +
        '<div class="rel"><b>For this project.</b> ' + p.relation + "</div></div>" +
        '<div><div class="viz">' + p.viz + '<div class="cap">' + p.cap + "</div></div>" +
        (full ? "" : '<p class="small muted" style="margin-top:8px"><a href="literature.html#' + p.id + '">More detail on this paper</a></p>') + "</div></div>";
    }).join("");
  };
})();
