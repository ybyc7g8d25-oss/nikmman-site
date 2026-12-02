/* Поиск и страница категории
   Параметры URL: q, cat, sub, sort, budget, days, rating, level, page
   API: GET /services?q=&cat=&sub=&sort=&price_min=&price_max=&days=&rating=&level=&page= */
(function () {
  const { $, $$, esc, param, plural } = NK.util;
  const I = NK.icon;
  const cat = NK.cat(param("cat") || "");
  NK.layout({ header: "auto", activeCat: cat ? cat.slug : "" });

  const st = {
    q: param("q") || "", cat: cat && cat.slug !== "popular" ? cat.slug : "", sub: param("sub") || "", sort: param("sort") || (cat && cat.slug === "popular" ? "popular" : "relevance"),
    budget: param("budget") || "", days: param("days") || "", rating: param("rating") || "", level: param("level") || "", page: +(param("page") || 1),
  };
  const PER = 12;
  // Фильтры: подпись кнопки + варианты. Пустое значение = «любой»
  const FILTERS = [
    { key: "budget", label: "Бюджет", opts: { "": "Любой", "0-30": "до 30$", "30-80": "30–80$", "80-150": "80–150$", "150-": "от 150$" } },
    { key: "days", label: "Срок", opts: { "": "Любой", "1": "до 1 дня", "3": "до 3 дней", "7": "до 7 дней" } },
    { key: "rating", label: "Рейтинг", opts: { "": "Любой", "4.5": "4.5 и выше", "4.8": "4.8 и выше" } },
    { key: "level", label: "Уровень", opts: { "": "Любой", "Топ": "Топ", "Проверен": "Проверен", "Новичок": "Новичок" } },
  ];
  const sortOpt = { relevance: "По релевантности", popular: "Популярные", rating: "По рейтингу", cheap: "Сначала дешевле", expensive: "Сначала дороже" };

  const title = st.q ? "Результаты по запросу «" + st.q + "»" : cat ? cat.name : "Все услуги";
  const crumbs = [["Услуги", "search.html"]]; if (cat) crumbs.push([cat.name, "search.html?cat=" + cat.slug]); if (st.sub) crumbs.push([st.sub]); if (st.q) crumbs.push(["Поиск"]);

  const optList = (key, opts) => Object.keys(opts).map((k) => '<button class="dd-item' + (st[key] === k ? " is-current" : "") + '" data-fk="' + key + '" data-fv="' + esc(k) + '">' + esc(opts[k]) + (st[key] === k ? I("check", "ic-sm", ' style="margin-left:auto"') : "") + "</button>").join("");
  function filtersHTML() {
    return FILTERS.map((f) => '<div class="dd"><button class="filter-btn' + (st[f.key] ? " is-set" : "") + '" data-dd aria-haspopup="true">' + f.label + (st[f.key] ? ": " + esc(f.opts[st[f.key]]) : "") + I("down", "ic-xs") + '</button><div class="dd-panel">' + optList(f.key, f.opts) + "</div></div>").join("") +
      (FILTERS.some((f) => st[f.key]) ? '<button class="reset-link" id="reset">' + I("x", "ic-xs") + "Сбросить фильтры</button>" : "");
  }
  const sortHTML = () => '<div class="dd"><button class="filter-btn" data-dd aria-haspopup="true"><span class="sort-lbl">Сортировка:</span> <b>' + sortOpt[st.sort] + "</b>" + I("down", "ic-xs") + '</button><div class="dd-panel right">' + optList("sort", sortOpt) + "</div></div>";

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs(crumbs) +
    '<h1 class="h1 page-title">' + esc(title) + "</h1>" +
    (cat && cat.slug !== "popular" ? '<nav class="sub-tabs" id="subs" aria-label="Подкатегории"><a class="sub-tab' + (!st.sub ? " is-active" : "") + '" href="search.html?cat=' + cat.slug + '">Все</a>' + cat.subs.map((s) => '<a class="sub-tab' + (st.sub === s ? " is-active" : "") + '" href="search.html?cat=' + cat.slug + "&sub=" + encodeURIComponent(s) + '">' + esc(s) + "</a>").join("") + "</nav>" : "") +
    '<div class="filter-row"><div class="filters" id="filters"></div><div class="sort-box" id="sort"></div></div>' +
    '<p class="results-count" id="count"></p>' +
    '<div class="svc-grid" id="results"></div><nav class="pager" id="pager" aria-label="Страницы"></nav></div>';

  function apply() {
    const q = st.q.toLowerCase();
    let list = NK.services().filter((s) => {
      const f = NK.fl(s.fl) || {};
      if (st.cat && s.cat !== st.cat) return false;
      if (st.sub && s.sub !== st.sub) return false;
      if (q) { const words = q.split(/\s+/).filter(Boolean); const hay = (s.title + " " + s.sub + " " + (NK.cat(s.cat) || {}).name + " " + f.name + " " + (f.skills || []).join(" ")).toLowerCase(); if (!words.some((w) => hay.includes(w.slice(0, Math.max(4, w.length - 2))))) return false; }
      if (st.budget) { const [a, b] = st.budget.split("-"); if (s.price < +a || (b && s.price > +b)) return false; }
      if (st.days && s.packages[0].days > +st.days) return false;
      if (st.rating && s.rating < +st.rating) return false;
      if (st.level && f.level !== st.level) return false;
      return true;
    });
    const num = (r) => (r === "1k+" ? 1000 : +r || 0);
    if (st.sort === "popular") list.sort((a, b) => num(b.reviews) - num(a.reviews));
    if (st.sort === "rating") list.sort((a, b) => b.rating - a.rating);
    if (st.sort === "cheap") list.sort((a, b) => a.price - b.price);
    if (st.sort === "expensive") list.sort((a, b) => b.price - a.price);

    const pages = Math.max(1, Math.ceil(list.length / PER));
    if (st.page > pages) st.page = pages;
    const slice = list.slice((st.page - 1) * PER, st.page * PER);
    $("#count").textContent = list.length + " " + plural(list.length, ["услуга", "услуги", "услуг"]);
    $("#results").innerHTML = slice.length ? slice.map(NK.cardHTML).join("") :
      '<div class="empty" style="grid-column:1/-1"><div class="empty-ic">' + I("search") + "</div><h3>Ничего не нашлось</h3><p>Попробуйте изменить запрос или сбросить фильтры.</p>" +
      '<div class="chip-row" style="justify-content:center;margin-top:20px">' + ["логотип", "монтаж", "перевод", "сайт"].map((w) => '<a class="chip" href="search.html?q=' + w + '">' + w + "</a>").join("") + "</div></div>";
    $("#pager").innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => '<button class="pager-btn' + (i + 1 === st.page ? " is-active" : "") + '" data-page="' + (i + 1) + '">' + (i + 1) + "</button>").join("") : "";
    $("#filters").innerHTML = filtersHTML();
    $("#sort").innerHTML = sortHTML();
    syncUrl();
  }
  function syncUrl() {
    const p = new URLSearchParams();
    ["q", "sub", "budget", "days", "rating", "level"].forEach((k) => st[k] && p.set(k, st[k]));
    if (param("cat")) p.set("cat", param("cat"));
    if (st.sort !== "relevance") p.set("sort", st.sort);
    if (st.page > 1) p.set("page", st.page);
    history.replaceState(null, "", "search.html" + (p.toString() ? "?" + p : ""));
  }
  // Выбор варианта в меню фильтра / сортировки и сброс (элементы перерисовываются, поэтому слушаем #main)
  $("#main").addEventListener("click", (e) => {
    const o = e.target.closest("[data-fk]");
    if (o) { st[o.dataset.fk] = o.dataset.fv; st.page = 1; apply(); return; }
    if (e.target.closest("#reset")) { FILTERS.forEach((f) => (st[f.key] = "")); st.page = 1; apply(); }
  });
  $("#pager").addEventListener("click", (e) => { const b = e.target.closest("[data-page]"); if (!b) return; st.page = +b.dataset.page; apply(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  apply();
})();
