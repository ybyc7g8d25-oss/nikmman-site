/* Страница заказа: статус, сдача работы, приёмка, правки, отзыв
   API: GET /orders/:id · POST /orders/:id/deliver · POST /orders/:id/accept
        POST /orders/:id/revision · POST /orders/:id/cancel · POST /orders/:id/review · POST /orders/:id/dispute */
(function () {
  const { $, $$, esc, param, fmtDate, fmtShort, fmtTime, plural } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  const S = NK.state();
  const o = S.orders.find((x) => x.id === param("id"));
  if (!o) { location.replace("orders.html"); return; }
  NK.layout({ header: "auto", cats: false });
  const asSeller = o.seller === "me";
  const svc = NK.svc(o.svc) || {};
  const other = asSeller ? { name: o.buyer, color: o.buyerColor || "#999", title: "Покупатель" } : NK.fl(o.seller) || {};
  const steps = ["Оплачен", "В работе", "Сдан", "Завершён"];
  const stepIdx = { active: 1, delivered: 2, done: 3, cancel: -1 }[o.status];
  const log = (text) => o.history.push({ t: Date.now(), text: text });
  const save = () => { NK.save(); location.reload(); };

  function actions() {
    if (o.status === "cancel") return '<div class="notice notice-red">' + I("x", "ic-sm") + "Заказ отменён. Деньги возвращены на карту покупателя.</div>";
    if (asSeller) {
      if (o.status === "active") return '<button class="btn btn-dark" data-act="deliver">' + I("upload", "ic-sm") + 'Сдать работу</button><button class="btn btn-light" data-act="chat">Написать покупателю</button>';
      if (o.status === "delivered") return '<div class="notice">' + I("clock", "ic-sm") + 'Работа сдана. Ждём, пока покупатель её примет — обычно до 3 дней.</div><button class="btn btn-ghost btn-sm demo-btn" data-act="demo-accept">Демо: покупатель принял работу</button>';
      return '<div class="notice notice-green">' + I("check", "ic-sm") + "Заказ завершён. " + NK.money(o.price * 0.9) + ' зачислено на баланс (за вычетом комиссии 10%).</div><a class="btn btn-light" href="earnings.html">Открыть заработок</a>';
    }
    if (o.status === "active") return '<div class="notice">' + I("clock", "ic-sm") + "Исполнитель работает над заказом. Срок — до " + fmtDate(o.due) + '.</div><button class="btn btn-light" data-act="chat">' + I("message", "ic-sm") + 'Написать исполнителю</button><button class="btn btn-danger" data-act="cancel">Отменить заказ</button><button class="btn btn-ghost btn-sm demo-btn" data-act="demo-deliver">Демо: исполнитель сдал работу</button>';
    if (o.status === "delivered") return '<div class="notice notice-yellow">' + I("bell", "ic-sm") + 'Исполнитель сдал работу. Проверьте результат и примите заказ или попросите правки.</div><button class="btn btn-dark" data-act="accept">' + I("check", "ic-sm") + 'Принять работу</button><button class="btn btn-light" data-act="revision"' + (o.revisionsLeft <= 0 ? " disabled" : "") + ">" + I("refresh", "ic-sm") + "Запросить правки" + (o.revisionsLeft < 99 ? " (" + o.revisionsLeft + ")" : "") + '</button><button class="btn btn-ghost" data-act="dispute">Открыть спор</button>';
    return o.review ? "" : '<div class="notice notice-green">' + I("check", "ic-sm") + 'Заказ завершён. Оставьте отзыв — это поможет другим покупателям.</div><button class="btn btn-dark" data-act="review">' + I("star", "ic-sm") + "Оставить отзыв</button>";
  }

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Заказы", "orders.html"], [o.id]]) +
    '<div class="row-between page-title"><div><h1 class="h2-bold">Заказ ' + o.id + '</h1><p class="small muted mt-8">Создан ' + fmtDate(o.created) + '</p></div><span class="status ' + NK.statusClass(o.status) + '" style="font-size:14px;padding:8px 16px">' + NK.statusText(o.status) + "</span></div>" +
    '<div class="order-page"><div class="order-main">' +
      (o.status !== "cancel" ? '<ol class="stepper">' + steps.map((s, i) => '<li class="' + (i < stepIdx ? "is-done" : i === stepIdx ? "is-now" : "") + '"><span>' + (i < stepIdx || o.status === "done" ? I("check", "ic-xs") : i + 1) + "</span>" + s + "</li>").join("") + "</ol>" : "") +
      '<div class="order-actions">' + actions() + "</div>" +
      (o.files.length ? '<section class="panel mt-32"><h2 class="panel-title">Результат работы</h2>' + (o.deliveryNote ? '<p class="svc-text">' + esc(o.deliveryNote) + "</p>" : "") + '<ul class="file-list mt-16">' + o.files.map((fl) => '<li><span class="file-ic">' + I("file", "ic-sm") + '</span><span class="grow"><b class="small">' + esc(fl.name) + '</b><br><span class="tiny muted">' + esc(fl.size) + '</span></span><button class="icon-btn" data-dl="' + esc(fl.name) + '" aria-label="Скачать">' + I("download", "ic-sm") + "</button></li>").join("") + "</ul></section>" : "") +
      (o.review ? '<section class="panel mt-32"><h2 class="panel-title">Ваш отзыв</h2><p class="mt-16">' + NK.starsHTML(o.review.stars) + '</p><p class="svc-text">' + esc(o.review.text) + "</p></section>" : "") +
      '<section class="panel mt-32"><h2 class="panel-title">Требования к заказу</h2><p class="svc-text">' + (o.brief ? esc(o.brief) : '<span class="muted">Покупатель не добавил описание.</span>') + "</p></section>" +
      '<section class="panel mt-32"><h2 class="panel-title">История заказа</h2><ul class="timeline mt-16">' + o.history.slice().reverse().map((h) => "<li><b>" + esc(h.text) + '</b><span class="tiny muted">' + fmtShort(h.t) + ", " + fmtTime(h.t) + "</span></li>").join("") + "</ul></section>" +
    "</div>" +
    '<aside class="order-aside"><div class="panel"><img class="order-thumb" src="' + NK.cover(svc, 0) + '" alt=""><a class="small mt-16" style="display:block" href="service.html?id=' + o.svc + '">' + esc(o.title) + "</a>" +
      '<div class="sum-rows mt-16"><div class="row-between"><span>Пакет</span><b>' + esc(o.pkgName) + '</b></div><div class="row-between"><span>Стоимость</span><b>' + NK.money(o.price) + "</b></div>" + (asSeller ? '<div class="row-between"><span>Вы получите</span><b>' + NK.money(o.price * 0.9) + "</b></div>" : '<div class="row-between"><span>Сервисный сбор</span><b>' + NK.money(o.fee) + '</b></div><div class="row-between"><span>Итого оплачено</span><b>' + NK.money(o.price + o.fee) + "</b></div>") +
      '<div class="row-between"><span>Срок сдачи</span><b>' + fmtShort(o.due) + '</b></div><div class="row-between"><span>Правки</span><b>' + (o.revisionsLeft >= 99 ? "без ограничений" : o.revisionsLeft + " " + plural(o.revisionsLeft, ["осталась", "осталось", "осталось"])) + "</b></div></div></div>" +
      '<div class="panel mt-16"><p class="tiny muted">' + (asSeller ? "ПОКУПАТЕЛЬ" : "ИСПОЛНИТЕЛЬ") + '</p><div class="row mt-16"><span class="avatar" style="--size:48px;background:' + other.color + '">' + esc((other.name || "?")[0]) + '</span><div><b>' + esc(other.name) + '</b><p class="tiny muted">' + esc(other.title || "") + "</p></div></div>" +
      '<button class="btn btn-light btn-block mt-16" data-act="chat">' + I("message", "ic-sm") + "Открыть чат</button>" + (asSeller ? "" : '<a class="btn btn-ghost btn-block btn-sm" href="freelancer.html?id=' + o.seller + '">Профиль исполнителя</a>') + "</div>" +
      '<a class="help-link" href="help.html">' + I("help", "ic-sm") + "Нужна помощь с заказом?</a></aside></div></div>";

  $("#main").addEventListener("click", (e) => {
    const dl = e.target.closest("[data-dl]"); if (dl) { NK.toast("Файл «" + dl.dataset.dl + "» скачается после подключения хранилища"); return; }
    const b = e.target.closest("[data-act]"); if (!b) return;
    const a = b.dataset.act;
    if (a === "chat") { if (asSeller) { let c = S.chats.find((x) => x.withName === o.buyer); if (!c) { c = { id: NK.util.uid("c"), withName: o.buyer, withColor: o.buyerColor, topic: o.title.slice(0, 40), unread: 0, msgs: [] }; S.chats.unshift(c); NK.save(); } location.href = "messages.html?chat=" + c.id; } else NK.openChat(o.seller, svc.sub); }
    if (a === "cancel") NK.confirm({ title: "Отменить заказ?", text: "Деньги вернутся на карту в течение 5 рабочих дней. Это действие нельзя отменить.", ok: "Отменить заказ", danger: true, onOk: () => { o.status = "cancel"; log("Заказ отменён покупателем, деньги возвращены"); save(); } });
    if (a === "demo-deliver") { o.status = "delivered"; o.files = [{ name: "result_v" + (o.history.length) + ".zip", size: "5,1 МБ" }]; o.deliveryNote = "Готово! Во вложении все файлы. Если нужно что-то поправить — напишите."; log("Исполнитель сдал работу"); NK.notify("Исполнитель сдал заказ " + o.id, "order.html?id=" + o.id); save(); }
    if (a === "accept") NK.confirm({ title: "Принять работу?", text: "Деньги будут переведены исполнителю. После этого запросить правки будет нельзя.", ok: "Принять", onOk: () => { o.status = "done"; log("Работа принята покупателем"); NK.save(); reviewModal(); } });
    if (a === "review") reviewModal();
    if (a === "revision") NK.modal({ title: "Запросить правки", text: "Опишите, что нужно изменить. Исполнитель получит уведомление.",
      body: '<form id="rv" novalidate><div class="field"><label for="rv-t">Что поправить</label><textarea class="textarea" id="rv-t" data-rule="required min:10" placeholder="Например: сделать шрифт жирнее, убрать градиент"></textarea></div></form>',
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Отправить</button>',
      onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => { if (!NK.validate(m.querySelector("#rv"))) return; o.status = "active"; if (o.revisionsLeft < 99) o.revisionsLeft--; log("Запрошены правки: " + m.querySelector("#rv-t").value.trim()); close(); save(); }) });
    if (a === "dispute") NK.modal({ title: "Открыть спор", text: "Поддержка изучит переписку и файлы заказа и примет решение в течение 3 рабочих дней.",
      body: '<form id="ds" novalidate><div class="field"><label for="ds-t">Опишите проблему</label><textarea class="textarea" id="ds-t" data-rule="required min:10"></textarea></div></form>',
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Открыть спор</button>',
      onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => { if (!NK.validate(m.querySelector("#ds"))) return; log("Открыт спор"); NK.save(); close(); NK.toast("Спор открыт. Поддержка ответит в течение 3 дней"); setTimeout(() => location.reload(), 900); }) });
    if (a === "deliver") deliverModal();
    if (a === "demo-accept") { o.status = "done"; log("Работа принята покупателем"); NK.notify("Покупатель принял заказ " + o.id + ". Деньги зачислены.", "earnings.html"); save(); }
  });

  function reviewModal() {
    let stars = 5;
    NK.modal({ title: "Оцените работу", text: "Ваш отзыв увидят другие покупатели на странице исполнителя.",
      body: '<div class="star-pick" role="radiogroup" aria-label="Оценка">' + [1, 2, 3, 4, 5].map((n) => '<button type="button" data-star="' + n + '" aria-label="' + n + '">' + I("star") + "</button>").join("") + '</div><form id="rw" class="mt-24" novalidate><div class="field"><label for="rw-t">Отзыв</label><textarea class="textarea" id="rw-t" data-rule="required min:5" placeholder="Что понравилось, что можно улучшить"></textarea></div></form>',
      actions: '<button class="btn btn-light" data-close>Позже</button><button class="btn btn-dark" data-ok>Опубликовать</button>',
      onOpen: (m, close) => {
        const paint = () => $$("[data-star]", m).forEach((b) => b.classList.toggle("is-on", +b.dataset.star <= stars));
        paint();
        $$("[data-star]", m).forEach((b) => b.addEventListener("click", () => { stars = +b.dataset.star; paint(); }));
        m.querySelector("[data-ok]").addEventListener("click", () => { if (!NK.validate(m.querySelector("#rw"))) return; o.review = { stars: stars, text: m.querySelector("#rw-t").value.trim() }; log("Покупатель оставил отзыв"); close(); NK.toast("Спасибо за отзыв!"); save(); });
        m.closest(".modal-root").addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target.classList.contains("modal-root") || e.target.closest(".modal-close")) setTimeout(() => location.reload(), 220); });
      } });
  }
  function deliverModal() {
    let names = [];
    NK.modal({ title: "Сдать работу", text: "Прикрепите файлы и напишите комментарий для покупателя.",
      body: '<form id="dv" class="form-grid" novalidate><div class="field"><label for="dv-t">Комментарий</label><textarea class="textarea" id="dv-t" data-rule="required min:5" placeholder="Что сделано, как пользоваться файлами"></textarea></div>' +
        '<label class="uploader">' + I("upload") + '<b class="small">Перетащите файлы или нажмите, чтобы выбрать</b><p class="tiny muted mt-8">ZIP, PDF, PNG, MP4 — до 1 ГБ</p><input type="file" multiple></label><ul class="file-list" id="dv-files"></ul></form>',
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Отправить покупателю</button>',
      onOpen: (m, close) => {
        const inp = m.querySelector("input[type=file]");
        inp.addEventListener("change", () => { names = names.concat(Array.from(inp.files).map((f) => ({ name: f.name, size: (f.size / 1048576).toFixed(1).replace(".", ",") + " МБ" }))); m.querySelector("#dv-files").innerHTML = names.map((f) => "<li><span class=\"file-ic\">" + I("file", "ic-sm") + "</span><b class=\"small\">" + esc(f.name) + '</b><span class="tiny muted">' + f.size + "</span></li>").join(""); });
        m.querySelector("[data-ok]").addEventListener("click", () => {
          if (!NK.validate(m.querySelector("#dv"))) return;
          if (!names.length) { NK.toast("Прикрепите хотя бы один файл"); return; }
          o.status = "delivered"; o.files = names; o.deliveryNote = m.querySelector("#dv-t").value.trim(); log("Исполнитель сдал работу"); close(); save();
        });
      } });
  }
})();
