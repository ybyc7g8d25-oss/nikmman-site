/* Рекомендации (главная после входа) */
(function () {
  const { $, $$, esc } = NK.util;
  const I = NK.icon;
  NK.layout({ header: "auto" });
  const all = NK.services();
  const S = NK.state();

  const recCats = [
    { name: "Дизайн логотипа", icon: "sparkle", filter: (s) => s.sub === "Дизайн логотипа" || s.cat === "design" },
    { name: "Разработка сайта", icon: "grid", filter: (s) => /Веб|сайт/i.test(s.sub + s.title) },
    { name: "Маркетинг", icon: "trend", filter: (s) => s.cat === "business" || s.cat === "writing" },
    { name: "Финансы", icon: "chart", filter: (s) => s.cat === "finance" || s.cat === "data" },
  ];
  const verified = ["s1", "s5", "s7", "s4"].map((id) => all.find((s) => s.id === id)).filter(Boolean);
  const popular = ["s12", "s9", "s15", "s18"].map((id) => all.find((s) => s.id === id)).filter(Boolean);
  const best = NK.data.freelancers.slice().sort((a, b) => b.rating - a.rating).slice(0, 6);

  const profileIncomplete = NK.isLogged() && !(S.user.about && S.user.skills && S.user.skills.length);

  $("#main").innerHTML =
    '<div class="wrap">' +
    (profileIncomplete || !NK.isLogged() ? '<a class="rec-note" href="' + (NK.isLogged() ? "profile.html" : "register.html") + '"><span class="tiny muted">РЕКОМЕНДОВАНО ДЛЯ ВАС</span><span class="row" style="margin-top:8px">' + I("user", "ic") + '<span><b class="rec-note-title">' + (NK.isLogged() ? "Добавьте информацию о профиле" : "Создайте аккаунт") + '</b><span class="small muted">' + (NK.isLogged() ? "Это делает рекомендации более точными" : "И получайте подборки под ваши задачи") + "</span></span></span></a>" : "") +

    '<section class="cat-section"><div class="row-between"><h1 class="h2-bold">Рекомендованные вам категории</h1><div class="carousel-btns"><button class="round-btn" data-carousel="#rec-track" data-dir="prev" aria-label="Назад">' + I("left") + '</button><button class="round-btn dark" data-carousel="#rec-track" data-dir="next" aria-label="Вперёд">' + I("right") + "</button></div></div>" +
    '<div class="rec-layout"><div class="rec-cats" role="tablist">' + recCats.map((c, i) => '<button class="rec-cat' + (i === 0 ? " is-active" : "") + '" role="tab" data-rec="' + i + '">' + I(c.icon) + esc(c.name) + "</button>").join("") + "</div>" +
    '<div class="carousel"><div class="carousel-track rec-track" id="rec-track"></div></div></div></section>' +

    '<section class="cat-section"><div class="row-between"><div><h2 class="h3">Верифицированные профи в категории <b>«дизайн и сайты»</b></h2><p class="small muted mt-8">Надёжные специалисты, которым доверяют</p></div><a class="show-all" href="search.html?cat=design">Показать всех' + I("right", "ic-sm") + "</a></div>" +
    '<div class="svc-grid mt-24">' + verified.map(NK.cardHTML).join("") + "</div></section>" +

    '<section class="cat-section"><div class="row-between"><div><h2 class="h3">Самые популярные услуги на платформе</h2><p class="small muted mt-8">Фрилансеры, к которым обращаются чаще всех</p></div><a class="show-all" href="search.html?sort=popular">Показать всех' + I("right", "ic-sm") + "</a></div>" +
    '<div class="svc-grid mt-24">' + popular.map(NK.cardHTML).join("") + "</div></section>" +

    '<section class="cat-section"><div class="row-between"><div><h2 class="h2-bold">Лучшие фрилансеры месяца</h2><p class="small muted mt-8">Исполнители с лучшими показателями и отзывами в этом месяце</p></div><div class="carousel-btns"><button class="round-btn" data-carousel="#best-track" data-dir="prev" aria-label="Назад">' + I("left") + '</button><button class="round-btn dark" data-carousel="#best-track" data-dir="next" aria-label="Вперёд">' + I("right") + "</button></div></div>" +
    '<div class="carousel mt-24"><div class="carousel-track best-track" id="best-track">' + best.map((f) =>
      '<a class="best-card" href="freelancer.html?id=' + f.id + '"><span class="avatar' + (f.lastSeen === "в сети" ? " is-online" : "") + '" style="--size:78px;background:' + f.color + '">' + esc(f.name[0]) + '</span>' + (f.level ? '<span class="best-level">' + esc(f.level) + "</span>" : "") + '<b>' + esc(f.name) + '</b><span class="small">' + esc(f.title) + '</span><span class="rating">' + I("star", "ic-xs") + f.rating.toFixed(1) + '<span class="count">(' + f.reviews + ')</span></span><span class="best-cta">Смотреть профиль' + I("arrowR", "ic-sm") + "</span></a>").join("") + "</div></div></section>" +
    "</div>";

  function renderRec(i) {
    const list = all.filter(recCats[i].filter).slice(0, 6);
    $("#rec-track").innerHTML = list.map(NK.cardHTML).join("");
    $("#rec-track").scrollLeft = 0;
  }
  renderRec(0);
  $$(".rec-cat").forEach((b) => b.addEventListener("click", () => {
    $$(".rec-cat").forEach((x) => x.classList.toggle("is-active", x === b));
    renderRec(+b.dataset.rec);
  }));
})();
