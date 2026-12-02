/* Мастер создания / редактирования услуги
   API: POST /me/services · PATCH /me/services/:id · POST /me/services/:id/images
   В боевой версии после «Опубликовать» услуга уходит на модерацию (статус pending → active / revision / rejected). */
(function () {
  const { $, $$, esc, param, uid } = NK.util;
  const I = NK.icon;
  if (!NK.requireFreelancer()) return;
  NK.layout({ header: "seller" });
  const S = NK.state();
  const editing = S.myServices.find((s) => s.id === param("id"));
  const cats = NK.data.categories.filter((c) => c.slug !== "popular");
  const d = editing ? JSON.parse(JSON.stringify(editing)) : {
    id: uid("my"), title: "", cat: "design", sub: "", tags: [], description: "", images: [], status: "draft", views: 0, orders: 0, cancels: 0, created: Date.now(),
    packages: [
      { key: "basic", name: "Базовый", price: 20, days: 3, revisions: 1, desc: "", features: [] },
      { key: "standard", name: "Стандарт", price: 45, days: 5, revisions: 3, desc: "", features: [] },
      { key: "premium", name: "Премиум", price: 90, days: 7, revisions: 99, desc: "", features: [] },
    ],
  };
  const steps = ["Обзор", "Цены", "Описание", "Галерея", "Публикация"];
  let step = 0;

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Фриланс", "seller-profile.html"], ["Услуги", "services.html"], [editing ? "Редактирование" : "Новая услуга"]]) +
    '<h1 class="h1 page-title">' + (editing ? "Редактирование услуги" : "Новая услуга") + '</h1><ol class="wizard-steps" id="wsteps"></ol><div class="wizard" id="wbody"></div>' +
    '<div class="wizard-nav"><button class="btn btn-light" id="prev">' + I("arrowL", "ic-sm") + 'Назад</button><span class="grow"></span><button class="btn btn-ghost" id="draft">Сохранить черновик</button><button class="btn btn-dark" id="next">Далее' + I("arrowR", "ic-sm") + "</button></div></div>";

  const subsFor = (slug) => (NK.cat(slug) || { subs: [] }).subs;
  const views = [
    () => '<div class="form-grid"><div class="field"><label for="w-title">Название услуги</label><input class="input" id="w-title" data-rule="required min:15" maxlength="90" value="' + esc(d.title) + '" placeholder="Я сделаю…"><span class="field-hint">Начните с «Я сделаю…» или «Нарисую…» — так понятнее, что получит клиент. <span id="tcount">0</span>/90</span></div>' +
      '<div class="form-grid-2"><div class="field"><label for="w-cat">Категория</label><select class="select" id="w-cat">' + cats.map((c) => '<option value="' + c.slug + '"' + (c.slug === d.cat ? " selected" : "") + ">" + c.name + '</option>').join("") + '</select></div><div class="field"><label for="w-sub">Подкатегория</label><select class="select" id="w-sub" data-rule="required"></select></div></div>' +
      '<div class="field"><label for="w-tag">Теги для поиска</label><div class="tag-input" id="tag-box"><input id="w-tag" placeholder="Введите тег и нажмите Enter"></div><span class="field-hint">До 5 тегов</span></div></div>',
    () => '<div class="pkg-editor">' + d.packages.map((p, i) => '<div class="pkg-col"><h3 class="h4">' + p.name + '</h3><div class="field"><label>Что входит</label><input class="input" data-p="' + i + '" data-k="desc" value="' + esc(p.desc) + '" placeholder="Кратко о пакете" data-rule="required"></div><div class="field"><label>Срок, дней</label><input class="input" type="number" min="1" max="60" data-p="' + i + '" data-k="days" value="' + p.days + '" data-rule="required number"></div><div class="field"><label>Правки</label><select class="select" data-p="' + i + '" data-k="revisions">' + [0, 1, 2, 3, 5, 99].map((r) => '<option value="' + r + '"' + (r === p.revisions ? " selected" : "") + ">" + (r === 99 ? "Без ограничений" : r) + "</option>").join("") + '</select></div><div class="field"><label>Цена, $</label><input class="input" type="number" min="5" data-p="' + i + '" data-k="price" value="' + p.price + '" data-rule="required number"></div><div class="field"><label>Пункты (каждый с новой строки)</label><textarea class="textarea" data-p="' + i + '" data-k="features" placeholder="Исходники\nМокапы">' + esc(p.features.join("\n")) + "</textarea></div></div>").join("") + "</div>" +
      '<p class="small muted mt-16">' + I("help", "ic-xs", ' style="display:inline;vertical-align:-2px"') + " Совет: базовый пакет делайте доступным — он приводит новых клиентов, а премиум — для тех, кому нужно «под ключ».</p>",
    () => '<div class="field"><label for="w-desc">Описание услуги</label><textarea class="textarea" id="w-desc" data-rule="required min:80" maxlength="2000" style="min-height:240px" placeholder="Что именно вы сделаете, как проходит работа, что нужно от клиента">' + esc(d.description) + '</textarea><span class="field-hint"><span id="dcount">0</span>/2000 · минимум 80 символов</span></div>',
    () => '<label class="uploader" id="w-up">' + I("image") + '<b class="small">Перетащите изображения или нажмите, чтобы выбрать</b><p class="tiny muted mt-8">До 6 изображений · первое станет обложкой · рекомендуем 1280×768</p><input type="file" accept="image/*" multiple></label><div class="thumbs" id="w-thumbs"></div>' +
      '<p class="small muted mt-16">Нет картинок под рукой? Ничего страшного — пока будет показана обложка по категории.</p>',
    () => { const prev = Object.assign({}, d, { fl: "me", price: d.packages[0].price, rating: 0, reviews: 0 }); return '<div class="publish"><div style="max-width:300px;pointer-events:none" aria-hidden="true">' + NK.cardHTML(prev) + '</div><div><h3 class="h3">Всё готово!</h3><p class="svc-text">Проверьте карточку слева — так её увидят клиенты в поиске. После публикации услуга появится в каталоге (в боевой версии — после быстрой модерации).</p><ul class="pkg-list">' + d.packages.map((p) => "<li>" + I("check", "ic-sm") + "<b>" + p.name + "</b>&nbsp;— " + NK.money(p.price) + ", " + p.days + " дн.</li>").join("") + "</ul></div></div>"; },
  ];

  function collect() {
    if (step === 0) { d.title = $("#w-title").value.trim(); d.cat = $("#w-cat").value; d.sub = $("#w-sub").value; }
    if (step === 1) $$("[data-p]").forEach((el) => { const p = d.packages[+el.dataset.p], k = el.dataset.k; p[k] = k === "features" ? el.value.split("\n").map((x) => x.trim()).filter(Boolean) : k === "desc" ? el.value.trim() : +el.value; });
    if (step === 2) d.description = $("#w-desc").value.trim();
  }
  function show() {
    $("#wsteps").innerHTML = steps.map((s, i) => '<li class="' + (i < step ? "is-done" : i === step ? "is-now" : "") + '"><button type="button" data-go="' + i + '"' + (i > step ? " disabled" : "") + "><span>" + (i < step ? I("check", "ic-xs") : i + 1) + "</span>" + s + "</button></li>").join("");
    $("#wbody").innerHTML = '<form id="wform" novalidate>' + views[step]() + "</form>";
    $("#prev").style.visibility = step ? "visible" : "hidden";
    $("#next").innerHTML = step === steps.length - 1 ? "Опубликовать" + I("check", "ic-sm") : "Далее" + I("arrowR", "ic-sm");
    if (step === 0) {
      const fillSubs = () => { $("#w-sub").innerHTML = subsFor($("#w-cat").value).map((s) => "<option" + (s === d.sub ? " selected" : "") + ">" + s + "</option>").join(""); };
      fillSubs(); $("#w-cat").addEventListener("change", () => { d.sub = ""; fillSubs(); });
      const t = $("#w-title"), c = $("#tcount"); const upd = () => (c.textContent = t.value.length); t.addEventListener("input", upd); upd();
      const box = $("#tag-box"), inp = $("#w-tag");
      const drawTags = () => { $$(".tag", box).forEach((x) => x.remove()); d.tags.forEach((tg, i) => inp.insertAdjacentHTML("beforebegin", '<span class="tag">' + esc(tg) + '<button type="button" data-rmtag="' + i + '" aria-label="Удалить тег">' + I("x", "ic-xs") + "</button></span>")); };
      drawTags();
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); const v = inp.value.trim().replace(/,/g, ""); if (v && d.tags.length < 5 && !d.tags.includes(v)) { d.tags.push(v); drawTags(); } inp.value = ""; } if (e.key === "Backspace" && !inp.value && d.tags.length) { d.tags.pop(); drawTags(); } });
      box.addEventListener("click", (e) => { const b = e.target.closest("[data-rmtag]"); if (b) { d.tags.splice(+b.dataset.rmtag, 1); drawTags(); } else inp.focus(); });
    }
    if (step === 2) { const t = $("#w-desc"), c = $("#dcount"); const upd = () => (c.textContent = t.value.length); t.addEventListener("input", upd); upd(); }
    if (step === 3) {
      const draw = () => { $("#w-thumbs").innerHTML = d.images.map((src, i) => '<div class="thumb"><img src="' + src + '" alt="">' + (i === 0 ? '<span class="cover-badge">Обложка</span>' : "") + '<button type="button" data-rmimg="' + i + '" aria-label="Удалить">' + I("x") + "</button></div>").join(""); };
      draw();
      NK.bindUploader($("#w-up"), (list) => { d.images = d.images.concat(list.splice(0)).slice(0, 6); draw(); }, 6);
      $("#w-thumbs").addEventListener("click", (e) => { const b = e.target.closest("[data-rmimg]"); if (b) { d.images.splice(+b.dataset.rmimg, 1); draw(); } });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function persist(status) {
    d.status = status;
    const i = S.myServices.findIndex((s) => s.id === d.id);
    if (i >= 0) S.myServices[i] = d; else S.myServices.unshift(d);
    try { NK.save(); } catch (e) { NK.toast("Слишком большие картинки для демо-хранилища"); }
  }
  $("#next").addEventListener("click", () => {
    if (!NK.validate($("#wform"))) return;
    collect();
    if (step < steps.length - 1) { step++; show(); return; }
    persist("active");
    NK.notify("Услуга «" + d.title.slice(0, 40) + "…» опубликована", "service.html?id=" + d.id);
    NK.toast("Услуга опубликована!");
    setTimeout(() => (location.href = "services.html"), 700);
  });
  $("#prev").addEventListener("click", () => { collect(); if (step) { step--; show(); } });
  $("#draft").addEventListener("click", () => { collect(); if (!d.title) d.title = "Черновик без названия"; persist(editing && editing.status !== "draft" ? editing.status : "draft"); NK.toast("Черновик сохранён"); setTimeout(() => (location.href = "services.html?tab=" + d.status), 600); });
  $("#wsteps").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (!b || b.disabled) return; collect(); step = +b.dataset.go; show(); });
  show();
})();
