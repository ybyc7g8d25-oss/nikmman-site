/* Публичный профиль фрилансера
   API: GET /freelancers/:id, GET /freelancers/:id/services, GET /freelancers/:id/reviews */
(function () {
  const { $, $$, esc, param, plural } = NK.util;
  const I = NK.icon;
  const id = param("id") || "san";
  const preview = id === "me";
  if (preview && !param("preview")) { location.replace("seller-profile.html"); return; }
  const f = NK.fl(id);
  if (!f) { location.replace("404.html"); return; }
  NK.layout({ header: "auto" });
  document.title = f.name + " — фрилансер НИКММАН";
  const S = NK.state();
  const svcs = NK.services().filter((s) => s.fl === id);
  const allReviews = NK.data.reviews.concat(NK.data.reviews.map((r) => Object.assign({}, r, { when: "3 месяца назад" })));
  let shownReviews = 2, starFilter = 0, sortMode = "default";
  const favFl = () => S.favFl.includes(id);

  $("#main").innerHTML = '<div class="wrap">' +
    (preview ? '<div class="notice mt-24">' + I("eye", "ic-sm") + 'Так ваш профиль видят клиенты. <a class="link" href="seller-profile.html">Вернуться к редактированию</a></div>' : "") +
    '<div class="fl-page"><div class="fl-left">' +
      '<div class="fl-hero"><span class="avatar" style="--size:clamp(88px,10vw,130px);background:' + f.color + '">' + esc(f.name[0]) + '</span><div><h1 class="fl-name">' + esc(f.name) + '</h1><p class="fl-handle">@' + esc(f.handle) + '</p><p class="rating mt-8">' + I("star", "ic-xs") + f.rating + '<span class="count">(' + f.reviews + ')</span></p><p class="fl-loc">' + I("pin", "ic-sm") + '<a class="link" href="search.html?q=' + encodeURIComponent(f.country) + '">' + esc(f.country) + "</a></p></div>" +
      "</div>" +

      '<section class="fl-sec"><h2 class="h3">Обо мне</h2><p class="svc-text">' + esc(f.about) + "</p></section>" +
      '<section class="fl-sec"><h2 class="h3">Навыки</h2><div class="chip-row mt-16" id="skills">' + f.skills.map((s, i) => '<a class="chip' + (i > 2 ? " extra-skill" : "") + '"' + (i > 2 ? " hidden" : "") + ' href="search.html?q=' + encodeURIComponent(s) + '">' + esc(s) + "</a>").join("") + (f.skills.length > 3 ? '<button class="link" id="more-skills" style="font-weight:700">+' + (f.skills.length - 3) + "</button>" : "") + "</div></section>" +
      '<section class="fl-sec"><h2 class="h3">Языки</h2><ul class="lang-list mt-16">' + f.langs.map((l) => "<li><b>" + esc(l[0]) + "</b> <span class=\"muted\">(" + esc(l[1].toLowerCase()) + ")</span></li>").join("") + "</ul></section>" +
    "</div>" +
    '<aside class="fl-card-aside">' + '<div class="fl-actions"><button class="icon-btn" id="share" aria-label="Поделиться">' + I("share") + '</button><button class="icon-btn fav-inline' + (favFl() ? " is-on" : "") + '" id="fav-fl" aria-pressed="' + favFl() + '" aria-label="Сохранить фрилансера">' + I("heart") + '</button><button class="icon-btn" id="report" aria-label="Пожаловаться">' + I("flag") + "</button></div>" + '<div class="panel-soft"><div class="row"><span class="avatar" style="--size:80px;background:' + f.color + '">' + esc(f.name[0]) + '</span><div><b class="h4">' + esc(f.name) + '</b><p class="tiny muted mt-8">Был в сети ' + esc(f.lastSeen) + '</p><p class="tiny muted">Среднее время ответа ' + esc(f.response) + "</p></div></div>" +
      '<button class="btn btn-light btn-block btn-pill mt-24" id="contact">Связаться<span class="grow"></span>' + I("right", "ic-sm") + "</button></div></aside></div>" +

    '<section class="fl-sec"><h2 class="h2-bold">Все мои услуги</h2>' + (svcs.length ? '<div class="svc-grid mt-24" id="svcs">' + svcs.map(NK.cardHTML).join("") + "</div>" : '<p class="muted mt-16">Фрилансер пока не опубликовал услуги.</p>') +
    (svcs.length > 4 ? '<button class="link mt-24" id="all-svcs" style="font-weight:600">Показать все (' + svcs.length + ")</button>" : "") + "</section>" +

    '<section class="fl-sec fl-reviews" id="reviews-sec"><h2 class="h2-bold">Отзывы</h2><div class="review-summary mt-16">' + NK.starsHTML(f.rating) + " " + f.rating + "<span>" + f.reviews + " " + plural(f.reviews, ["отзыв", "отзыва", "отзывов"]) + "</span></div>" + NK.ratingBars([7, 4, 3, 2, 1]) +
    '<div class="dd mt-32" style="display:inline-block"><button class="sort-btn" data-dd>' + I("sort", "ic-xs") + '<span id="sort-label">По умолчанию</span>' + I("down", "ic-xs") + '</button><div class="dd-panel"><button class="dd-item" data-sort="default">По умолчанию</button><button class="dd-item" data-sort="best">Сначала положительные</button><button class="dd-item" data-sort="worst">Сначала отрицательные</button></div></div>' +
    '<div id="filter-note"></div><div class="mt-16" id="reviews"></div><div class="center mt-24"><button class="btn btn-outline btn-pill" id="more-reviews">Ещё отзывы</button></div></section></div>';

  // Услуги: показываем 4, остальные по кнопке
  const cards = $$("#svcs .svc-card");
  cards.forEach((c, i) => { if (i > 3) c.hidden = true; });
  const allBtn = $("#all-svcs"); if (allBtn) allBtn.addEventListener("click", () => { cards.forEach((c) => (c.hidden = false)); allBtn.remove(); });
  const ms = $("#more-skills"); if (ms) ms.addEventListener("click", () => { $$(".extra-skill").forEach((c) => (c.hidden = false)); ms.remove(); });

  function renderReviews() {
    let list = allReviews.filter((r) => !starFilter || r.stars === starFilter);
    if (sortMode === "best") list = list.slice().sort((a, b) => b.stars - a.stars);
    if (sortMode === "worst") list = list.slice().sort((a, b) => a.stars - b.stars);
    $("#reviews").innerHTML = list.length ? NK.reviewsHTML(list.slice(0, shownReviews)) : '<p class="muted">Нет отзывов с такой оценкой.</p>';
    $("#more-reviews").hidden = shownReviews >= list.length;
    $("#filter-note").innerHTML = starFilter ? '<p class="small mt-16">Показаны отзывы на ' + starFilter + '★ · <button class="link" id="clear-f">сбросить</button></p>' : "";
    const cf = $("#clear-f"); if (cf) cf.addEventListener("click", () => { starFilter = 0; renderReviews(); });
  }
  renderReviews();
  $("#more-reviews").addEventListener("click", () => { shownReviews += 3; renderReviews(); });
  $$("[data-filter-stars]").forEach((b) => b.addEventListener("click", () => { starFilter = +b.dataset.filterStars; shownReviews = 3; renderReviews(); }));
  $$("[data-sort]").forEach((b) => b.addEventListener("click", () => { sortMode = b.dataset.sort; $("#sort-label").textContent = b.textContent; b.closest(".dd").classList.remove("is-open"); renderReviews(); }));

  $("#contact").addEventListener("click", () => (preview ? NK.toast("Это кнопка для клиентов") : NK.openChat(id, (svcs[0] || {}).sub)));
  $("#share").addEventListener("click", NK.share);
  $("#fav-fl").addEventListener("click", function () {
    if (!NK.isLogged()) { NK.authPrompt("Войдите, чтобы сохранять фрилансеров"); return; }
    const on = !favFl();
    S.favFl = on ? S.favFl.concat(id) : S.favFl.filter((x) => x !== id);
    NK.save(); this.classList.toggle("is-on", on); this.setAttribute("aria-pressed", String(on));
    NK.toast(on ? "Фрилансер сохранён в избранное" : "Удалён из избранного");
  });
  $("#report").addEventListener("click", () => NK.modal({
    title: "Пожаловаться на профиль", text: "Модераторы проверят жалобу в течение 24 часов.",
    body: '<form class="form-grid" id="rep"><label class="radio-card"><input type="radio" name="r" checked> Мошенничество</label><label class="radio-card"><input type="radio" name="r"> Чужие работы в портфолио</label><label class="radio-card"><input type="radio" name="r"> Оскорбления или спам</label><div class="field"><label for="rep-t">Комментарий</label><textarea class="textarea" id="rep-t" placeholder="Опишите, что произошло"></textarea></div></form>',
    actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-send>Отправить</button>',
    onOpen: (m, close) => m.querySelector("[data-send]").addEventListener("click", () => { close(); NK.toast("Жалоба отправлена. Спасибо!"); }),
  }));
})();
