/* Страница услуги с пакетами
   API: GET /services/:id, GET /services/:id/reviews */
(function () {
  const { $, $$, esc, param, plural } = NK.util;
  const I = NK.icon;
  const s = NK.svc(param("id") || "") ;
  if (!s) { location.replace("404.html"); return; }
  const cat = NK.cat(s.cat) || {};
  const f = NK.fl(s.fl) || { name: "—" };
  NK.layout({ header: "auto", activeCat: s.cat });
  document.title = s.title + " — НИКММАН";
  const D = NK.data;
  const isMine = s.fl === "me";
  const reviews = s.reviews ? D.reviews : [];
  const similar = NK.services().filter((x) => x.cat === s.cat && x.id !== s.id).slice(0, 8);
  const fav = NK.isFav(s.id);
  const G = NK.coverCount(s); const gIdx = Array.from({ length: G }, (_, i) => i); // сколько разных фото в галерее
  let pkgIdx = Math.max(0, s.packages.findIndex((p) => p.key === param("pkg")));

  const pkgPanel = (p) => '<div class="pkg-price"><span class="h3">' + esc(p.name) + '</span><b>' + NK.money(p.price) + "</b></div><p class=\"small muted mt-8\">" + esc(p.desc) + "</p>" +
    '<div class="pkg-meta">' + I("clock", "ic-sm") + p.days + " " + plural(p.days, ["день", "дня", "дней"]) + " на выполнение" + "<span>" + I("refresh", "ic-sm") + (p.revisions >= 99 ? "Безлимит правок" : p.revisions + " " + plural(p.revisions, ["правка", "правки", "правок"])) + "</span></div>" +
    '<ul class="pkg-list">' + p.features.map((x) => "<li>" + I("check", "ic-sm") + esc(x) + "</li>").join("") + "</ul>";

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([[cat.name, "search.html?cat=" + s.cat], [s.sub, "search.html?cat=" + s.cat + "&sub=" + encodeURIComponent(s.sub)], ["Услуга"]]) +
    '<div class="svc-page">' +
    '<div class="svc-main">' +
      '<h1 class="h3 svc-h1">' + esc(s.title) + "</h1>" +
      '<div class="svc-by"><a class="row" href="' + (isMine ? "seller-profile.html" : "freelancer.html?id=" + s.fl) + '"><span class="avatar' + (f.lastSeen === "в сети" ? " is-online" : "") + '" style="--size:42px;background:' + f.color + '">' + esc(f.name[0]) + "</span><b>" + esc(f.name) + "</b></a>" +
      (f.level === "Топ" ? '<span class="svc-level is-top" style="margin-left:0">' + I("star", "ic-2xs") + "Топ</span>" : f.level === "Проверен" ? '<span class="svc-level is-pro" style="margin-left:0">' + I("check", "ic-2xs") + "Проверен</span>" : "") + '<span class="rating">' + I("star", "ic-xs") + "<b>" + (s.rating ? s.rating.toFixed(1) : "—") + '</b><span class="count">(' + (s.reviews || 0) + ")</span></span>" +
      '<span class="grow"></span><button class="icon-btn" id="share" aria-label="Поделиться">' + I("share") + '</button><button class="icon-btn fav-inline' + (fav ? " is-on" : "") + '" data-fav="' + s.id + '" aria-pressed="' + fav + '" aria-label="В избранное">' + I("heart") + "</button></div>" +

      '<div class="gallery"><div class="gallery-main"><div class="gallery-slides" id="g-slides">' + gIdx.map((i) => '<img src="' + NK.cover(s, i) + '" alt="Пример работы ' + (i + 1) + '">').join("") + "</div>" +
      (G > 1 ? '<button class="round-btn g-prev" aria-label="Предыдущее">' + I("left") + '</button><button class="round-btn g-next" aria-label="Следующее">' + I("right") + "</button>" : "") + "</div>" +
      '<div class="gallery-thumbs">' + gIdx.map((i) => '<button class="g-thumb' + (i === 0 ? " is-active" : "") + '" data-g="' + i + '" aria-label="Фото ' + (i + 1) + '"><img src="' + NK.cover(s, i) + '" alt=""></button>').join("") + "</div></div>" +

      '<section class="svc-block"><h2 class="h3">Об этой услуге</h2><p class="svc-text">' + esc(s.description) + "</p>" +
      (s.tags && s.tags.length ? '<div class="chip-row mt-16">' + s.tags.map((t) => '<a class="chip" href="search.html?q=' + encodeURIComponent(t) + '">' + esc(t) + "</a>").join("") + "</div>" : "") + "</section>" +

      '<section class="svc-block" id="compare"><h2 class="h3">Сравнение пакетов</h2><div class="table-card mt-24"><div class="table-scroll"><table class="table cmp-table"><thead><tr><th></th>' + s.packages.map((p) => "<th>" + esc(p.name) + "<br><b style=\"font-size:16px;color:#000\">" + NK.money(p.price) + "</b></th>").join("") + "</tr></thead><tbody>" +
      "<tr><td>Срок</td>" + s.packages.map((p) => "<td>" + p.days + " " + plural(p.days, ["день", "дня", "дней"]) + "</td>").join("") + "</tr>" +
      "<tr><td>Правки</td>" + s.packages.map((p) => "<td>" + (p.revisions >= 99 ? "∞" : p.revisions) + "</td>").join("") + "</tr>" +
      Array.from(new Set(s.packages.flatMap((p) => p.features))).map((feat) => "<tr><td>" + esc(feat) + "</td>" + s.packages.map((p) => "<td>" + (p.features.includes(feat) ? I("check", "ic-sm", ' style="margin:auto"') : '<span class="soft">—</span>') + "</td>").join("") + "</tr>").join("") +
      '<tr><td></td>' + s.packages.map((p, i) => '<td><button class="btn btn-brand btn-sm" data-buy="' + i + '">Выбрать</button></td>').join("") + "</tr></tbody></table></div></div></section>" +

      '<section class="svc-block"><h2 class="h3">О фрилансере</h2><div class="panel about-fl mt-24"><div class="row"><span class="avatar" style="--size:72px;background:' + f.color + '">' + esc(f.name[0]) + '</span><div><b class="h4">' + esc(f.name) + '</b><p class="small muted">' + esc(f.title || "") + '</p><span class="rating mt-8">' + I("star", "ic-xs") + (f.rating || "—") + '<span class="count">(' + (f.reviews || 0) + ")</span></span></div></div>" +
      '<div class="fl-facts"><div><span class="tiny muted">Страна</span><b>' + esc(f.country || "—") + '</b></div><div><span class="tiny muted">На платформе с</span><b>' + esc(f.since || "2026") + '</b></div><div><span class="tiny muted">Среднее время ответа</span><b>' + esc(f.response || "—") + '</b></div><div><span class="tiny muted">Был в сети</span><b>' + esc(f.lastSeen || "—") + "</b></div></div>" +
      '<p class="svc-text">' + esc(f.about || "") + '</p><div class="row mt-24" style="flex-wrap:wrap">' + (isMine ? '<a class="btn btn-dark" href="service-new.html?id=' + s.id + '">Редактировать услугу</a>' : '<button class="btn btn-dark" id="contact">Связаться</button><a class="btn btn-light" href="freelancer.html?id=' + s.fl + '">Профиль</a>') + "</div></div></section>" +

      '<section class="svc-block"><h2 class="h3">Отзывы</h2>' + (reviews.length ? '<div class="review-summary mt-16">' + NK.starsHTML(s.rating) + " " + s.rating.toFixed(1) + "<span>" + s.reviews + " " + plural(+s.reviews || 5, ["отзыв", "отзыва", "отзывов"]) + "</span></div>" + NK.ratingBars([7, 4, 3, 2, 1]) + '<div class="mt-32">' + NK.reviewsHTML(reviews.slice(0, 3)) + "</div>" : '<p class="muted mt-16">У этой услуги пока нет отзывов.</p>') + "</section>" +
    "</div>" +

    '<aside class="svc-aside"><div class="pkg-card"><div class="pkg-tabs" role="tablist">' + s.packages.map((p, i) => '<button class="pkg-tab' + (i === pkgIdx ? " is-active" : "") + '" role="tab" data-pkg="' + i + '">' + esc(p.name) + "</button>").join("") + "</div>" +
      '<div class="pkg-body" id="pkg-body">' + pkgPanel(s.packages[pkgIdx]) + "</div>" +
      '<div class="pkg-actions">' + (isMine ? '<a class="btn btn-dark btn-block" href="services.html">Это ваша услуга</a>' : '<button class="btn btn-brand btn-block" id="buy">Продолжить ' + I("arrowR", "ic-sm") + "</button>") + '<a class="btn btn-ghost btn-block btn-sm" href="#compare">Сравнить пакеты</a></div></div>' +
      (isMine ? "" : '<button class="btn btn-light btn-block mt-16" id="contact2">' + I("message", "ic-sm") + "Написать фрилансеру</button>") +
      '<p class="safe-note">' + I("shield", "ic-sm") + "Безопасная сделка: деньги получит исполнитель только после того, как вы примете работу.</p></aside>" +
    "</div>" +

    (similar.length ? '<section class="cat-section"><div class="row-between"><h2 class="h2-bold">Похожие услуги</h2><div class="carousel-btns"><button class="round-btn" data-carousel="#sim" data-dir="prev" aria-label="Назад">' + I("left") + '</button><button class="round-btn dark" data-carousel="#sim" data-dir="next" aria-label="Вперёд">' + I("right") + '</button></div></div><div class="carousel mt-24"><div class="carousel-track" id="sim">' + similar.map(NK.cardHTML).join("") + "</div></div></section>" : "") +
    "</div>";

  // Пакеты
  $$(".pkg-tab").forEach((b) => b.addEventListener("click", () => { pkgIdx = +b.dataset.pkg; $$(".pkg-tab").forEach((x) => x.classList.toggle("is-active", x === b)); $("#pkg-body").innerHTML = pkgPanel(s.packages[pkgIdx]); }));
  const buy = (i) => {
    if (isMine) return;
    const url = "checkout.html?id=" + s.id + "&pkg=" + s.packages[i].key;
    if (!NK.isLogged()) { location.href = "login.html?next=" + encodeURIComponent(url); return; }
    location.href = url;
  };
  const b = $("#buy"); if (b) b.addEventListener("click", () => buy(pkgIdx));
  $$("[data-buy]").forEach((x) => x.addEventListener("click", () => buy(+x.dataset.buy)));
  ["#contact", "#contact2"].forEach((id) => { const el = $(id); if (el) el.addEventListener("click", () => NK.openChat(s.fl, s.sub)); });
  $("#share").addEventListener("click", NK.share);

  // Галерея
  let gi = 0; const slides = $("#g-slides");
  if (G < 2) $(".gallery-thumbs").style.display = "none"; // одно фото — миниатюры не нужны
  const go = (i) => { gi = (i + G) % G; slides.style.transform = "translateX(" + -gi * 100 + "%)"; $$(".g-thumb").forEach((t, k) => t.classList.toggle("is-active", k === gi)); };
  if (G > 1) { $(".g-prev").addEventListener("click", () => go(gi - 1)); $(".g-next").addEventListener("click", () => go(gi + 1)); }
  $$(".g-thumb").forEach((t) => t.addEventListener("click", () => go(+t.dataset.g)));
  let x0 = null;
  slides.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  slides.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(gi + (dx < 0 ? 1 : -1)); x0 = null; });
})();
