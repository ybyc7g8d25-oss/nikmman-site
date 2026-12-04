/* Единый шаблон информационных страниц (ссылки из подвала и карточки «для фрилансеров»)
   info.html?p=about|device|security|trust|privacy|terms|news|announcements|app|community|events|skills|protect|support|custom|chat|pay */
(function () {
  const { $, esc, param } = NK.util;
  const I = NK.icon;
  const key = param("p") || "about";
  const p = NK.data.info[key];
  if (!p) { location.replace("404.html"); return; }
  NK.layout({ header: "auto" });
  document.title = p.title + " — НИКММАН";

  const card = NK.data.forFreelancers.find((c) => c.key === key);
  const heroImg = card ? card.img : (p.img || "");
  const heroImgBg = card ? "#ececf0" : (p.imgBg || "#f7f8fa");
  const relatedKeys = card
    ? NK.data.forFreelancers.map((c) => c.key).filter((k) => k !== key)
    : ["about", "device", "security", "trust", "privacy", "terms"].filter((k) => k !== key).slice(0, 5);

  const ctaBtn = p.cta
    ? (p.ctaHref
      ? '<a class="btn btn-dark btn-lg" href="' + p.ctaHref + '">' + esc(p.cta) + I("arrowR", "ic-sm") + "</a>"
      : '<button class="btn btn-dark btn-lg" id="cta">' + esc(p.cta) + "</button>")
    : "";

  const heroHTML =
    '<section class="info-hero' + (heroImg ? " has-media" : "") + '">' +
      '<div class="info-hero-body">' +
        (p.kicker ? '<p class="info-kicker">' + esc(p.kicker) + "</p>" : "") +
        '<h1 class="h1 info-h1">' + esc(p.title) + "</h1>" +
        '<p class="info-lead">' + esc(p.lead) + "</p>" +
        (ctaBtn ? '<div class="info-hero-actions">' + ctaBtn + (card ? '<a class="btn btn-outline btn-lg" href="become-freelancer.html">Стать фрилансером</a>' : "") + "</div>" : "") +
      "</div>" +
      (heroImg ? '<div class="info-hero-media' + (card ? " is-portrait" : "") + '" style="background:' + heroImgBg + '"><img src="' + heroImg + '" alt=""></div>' : "") +
    "</section>";

  const highlightsHTML = p.highlights
    ? '<div class="info-highlights">' + p.highlights.map((h) =>
        '<div class="info-hl"><b>' + esc(h[0]) + "</b><span>" + esc(h[1]) + "</span></div>"
      ).join("") + "</div>"
    : "";

  const bodyHTML = p.body
    ? '<div class="info-blocks">' + p.body.map((b, i) =>
        '<section class="info-block">' +
          '<span class="info-num">0' + (i + 1) + "</span>" +
          '<div class="info-block-body">' +
            '<h2 class="h3">' + esc(b[0]) + "</h2>" +
            '<p class="info-text">' + esc(b[1]) + "</p>" +
            (b[2] && b[2].length ? '<ul class="info-list">' + b[2].map((li) => "<li>" + I("check", "ic-xs") + "<span>" + esc(li) + "</span></li>").join("") + "</ul>" : "") +
          "</div>" +
        "</section>"
      ).join("") + "</div>"
    : "";

  const postsHTML = p.posts
    ? '<div class="posts">' + p.posts.map((x) =>
        '<article class="post"><span class="tiny muted">' + esc(x[0]) + '</span><h2 class="h4 mt-8">' + esc(x[1]) + '</h2><p class="info-text mt-8">' + esc(x[2]) + "</p>" +
        (key === "events" ? '<button class="btn btn-dark btn-sm mt-16" data-reg>Зарегистрироваться</button>' : "") + "</article>"
      ).join("") + "</div>"
    : "";

  const bottomCardHTML = card
    ? '<div class="info-cta-card"><div><h2 class="h3">Начните зарабатывать на НИКММАН</h2><p class="small muted mt-8">Регистрация и публикация услуг бесплатны — комиссия берётся только с завершённых заказов.</p></div><a class="btn btn-dark btn-lg" href="become-freelancer.html">Стать фрилансером</a></div>'
    : '<div class="info-cta-card"><div><h2 class="h3">Готовы попробовать платформу?</h2><p class="small muted mt-8">Выберите специалиста в каталоге или разместите свои услуги за 5 минут.</p></div><div class="row" style="flex-wrap:wrap"><a class="btn btn-dark btn-lg" href="search.html">Смотреть каталог</a><a class="btn btn-outline btn-lg" href="help.html">Центр помощи</a></div></div>';

  $("#main").innerHTML =
    '<div class="wrap">' +
      NK.crumbs([[card ? "Для фрилансеров" : "Компания", card ? "index.html#for-freelancers" : "info.html?p=about"], [p.title]]) +
      heroHTML +
      highlightsHTML +
      '<div class="info-layout">' +
        '<article class="article">' + bodyHTML + postsHTML + bottomCardHTML + "</article>" +
        '<aside class="info-aside">' +
          '<div class="panel info-nav-card">' +
            '<p class="info-aside-title">' + (card ? "Все преимущества" : "Ещё по теме") + "</p>" +
            "<ul>" + relatedKeys.map((k) => '<li><a href="info.html?p=' + k + '">' + esc(NK.data.info[k].title) + I("right", "ic-xs") + "</a></li>").join("") + "</ul>" +
          "</div>" +
          '<div class="panel-soft info-help-card mt-16">' +
            '<b class="h4">Нужна помощь?</b>' +
            '<p class="small muted mt-8">Ответы на частые вопросы и связь со службой поддержки.</p>' +
            '<a class="btn btn-outline btn-sm btn-block mt-16" href="help.html">Перейти в помощь</a>' +
          "</div>" +
        "</aside>" +
      "</div>" +
    "</div>";

  const cta = $("#cta");
  if (cta) {
    cta.addEventListener("click", () => NK.modal({
      title: "Сообщим о запуске",
      body: '<form id="ns" novalidate><div class="field"><label for="ns-e">Email</label><input class="input" id="ns-e" type="email" data-rule="required email" value="' + esc(NK.isLogged() ? NK.state().user.email : "") + '"></div></form>',
      actions: '<button class="btn btn-dark" data-ok>Подписаться</button>',
      onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => {
        if (!NK.validate(m.querySelector("#ns"))) return;
        close();
        NK.toast("Готово! Напишем, когда приложение выйдет");
      }),
    }));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-reg]");
    if (b) {
      b.textContent = "Вы зарегистрированы ✓";
      b.disabled = true;
      NK.toast("Ссылка на трансляцию придёт на почту");
    }
  });
})();
