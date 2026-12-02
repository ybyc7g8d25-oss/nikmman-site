/* Настройки
   API: PATCH /me · POST /me/password · PATCH /me/notifications · POST /me/verification · DELETE /me */
(function () {
  const { $, $$, esc, param } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  NK.layout({ header: "auto", cats: false });
  const S = NK.state();
  const u = S.user;
  const tabs = [["personal", "Персональная информация"], ["security", "Безопасность"], ["notifications", "Уведомления"], ["verification", "Верификация"]];
  const tab = tabs.find((t) => t[0] === param("tab")) ? param("tab") : "personal";

  const fields = [
    { key: "fullName", label: "Полное имя", empty: "Имя не указано", type: "text", rule: "required min:2" },
    { key: "email", label: "Электронная почта", empty: "", type: "email", rule: "required email" },
    { key: "phone", label: "Телефон", empty: "Телефон не указан", type: "tel", rule: "required min:10" },
    { key: "visibility", label: "Видимость", empty: "", type: "select", options: ["Все пользователи", "Только мои заказчики", "Скрыт из поиска"] },
    { key: "tz", label: "Часовой пояс", empty: "Москва (UTC+3)", type: "select", options: ["Калининград (UTC+2)", "Москва (UTC+3)", "Самара (UTC+4)", "Екатеринбург (UTC+5)", "Новосибирск (UTC+7)", "Владивосток (UTC+10)"] },
  ];
  const notifRows = [["orders", "Заказы", "Новые заказы, сдача работы, изменения статуса"], ["messages", "Сообщения", "Новые сообщения в чате"], ["reviews", "Отзывы", "Когда вам оставили отзыв"], ["news", "Новости и акции", "Подборки, советы и предложения платформы"]];

  const personal = '<div class="settings-list">' + fields.map((f) => '<div class="set-row" data-key="' + f.key + '"><div class="set-view"><div class="row-between"><b>' + f.label + '</b><button class="link small" data-edit>Изменить</button></div><p class="set-val">' + esc(u[f.key] || f.empty || "—") + "</p></div></div>").join("") + "</div>";
  const security = '<div class="settings-list"><form class="set-block" id="pass-form" novalidate><b>Пароль</b><p class="small muted">Последнее изменение — при регистрации</p><div class="form-grid mt-16" style="max-width:420px"><div class="field"><label for="p0">Текущий пароль</label><input class="input" type="password" id="p0" autocomplete="current-password" data-rule="required"></div><div class="field"><label for="p1">Новый пароль</label><input class="input" type="password" id="p1" autocomplete="new-password" data-rule="required min:8"></div><div class="field"><label for="p2">Повторите пароль</label><input class="input" type="password" id="p2" autocomplete="new-password" data-rule="required same:p1"></div><button class="btn btn-dark" type="submit" style="justify-self:start">Обновить пароль</button></div></form>' +
    '<div class="set-block row-between"><div><b>Двухфакторная аутентификация</b><p class="small muted">Код из SMS при входе с нового устройства</p></div><label class="switch"><input type="checkbox" id="twofa"' + (u.twofa ? " checked" : "") + '><span></span></label></div>' +
    '<div class="set-block"><b>Активные сеансы</b><ul class="sessions mt-16"><li>' + I("grid", "ic-sm") + '<span class="grow"><b class="small">Этот браузер</b><br><span class="tiny muted">Сейчас · Россия</span></span><span class="status status-done">Текущий</span></li><li id="s2">' + I("grid", "ic-sm") + '<span class="grow"><b class="small">iPhone · Safari</b><br><span class="tiny muted">2 дня назад · Россия</span></span><button class="btn btn-light btn-sm" data-end>Завершить</button></li></ul></div>' +
    '<div class="set-block"><b style="color:var(--c-red)">Удаление аккаунта</b><p class="small muted">Все данные, заказы и переписка будут удалены без возможности восстановления.</p><button class="btn btn-danger btn-sm mt-16" id="del-acc">Удалить аккаунт</button></div></div>';
  const notifications = '<div class="settings-list"><div class="notif-head"><span></span><span>Email</span><span>Push</span></div>' + notifRows.map((r) => '<div class="notif-row"><div><b>' + r[1] + '</b><p class="small muted">' + r[2] + '</p></div><label class="switch"><input type="checkbox" data-n="' + r[0] + '"' + (S.settings.notif[r[0]] ? " checked" : "") + '><span></span></label><label class="switch"><input type="checkbox" data-np="' + r[0] + '"' + (S.settings.notif[r[0] + "Push"] !== false && S.settings.notif[r[0]] ? " checked" : "") + "><span></span></label></div>").join("") + "</div>";
  const v = u.verification || {};
  const verification = '<div class="settings-list"><ol class="verify">' +
    '<li class="is-done"><span>' + I("check", "ic-xs") + '</span><div><b>Электронная почта</b><p class="small muted">' + esc(u.email) + " подтверждена</p></div></li>" +
    '<li class="' + (u.phone ? "is-done" : "") + '"><span>' + (u.phone ? I("check", "ic-xs") : "2") + '</span><div><b>Телефон</b><p class="small muted">' + (u.phone ? esc(u.phone) + " подтверждён" : 'Добавьте номер во вкладке «Персональная информация»') + "</p></div></li>" +
    '<li class="' + (v.doc ? "is-done" : "") + '"><span>' + (v.doc ? I("check", "ic-xs") : "3") + '</span><div class="grow"><b>Документ, удостоверяющий личность</b><p class="small muted">' + (v.doc ? "Документ на проверке — обычно до 24 часов" : "Паспорт или ID-карта. Фото должно быть чётким, без бликов.") + "</p>" +
    (v.doc ? "" : '<label class="uploader mt-16" id="doc-up">' + I("upload") + '<b class="small">Загрузите фото документа</b><p class="tiny muted mt-8">JPG или PNG, до 10 МБ</p><input type="file" accept="image/*"></label>') + "</div></li></ol>" +
    '<p class="small muted mt-24">' + I("lock", "ic-xs", ' style="display:inline;vertical-align:-2px"') + " Документы видят только сотрудники службы проверки. После верификации у вас появится значок «Проверен».</p></div>";

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Профиль", NK.mode() === "seller" ? "seller-profile.html" : "profile.html"], ["Настройки"]]) +
    '<h1 class="h1 page-title">Настройки</h1><div class="tabs mt-32" data-tabs role="tablist">' + tabs.map((t) => '<button class="tab' + (t[0] === tab ? " is-active" : "") + '" role="tab" data-tab="' + t[0] + '">' + t[1] + "</button>").join("") + "</div>" +
    '<div class="settings-wrap"><div data-panel="personal"' + (tab === "personal" ? "" : " hidden") + ">" + personal + '</div><div data-panel="security"' + (tab === "security" ? "" : " hidden") + ">" + security + '</div><div data-panel="notifications"' + (tab === "notifications" ? "" : " hidden") + ">" + notifications + '</div><div data-panel="verification"' + (tab === "verification" ? "" : " hidden") + ">" + verification + "</div></div></div>";

  $("[data-tabs]").addEventListener("tabchange", (e) => history.replaceState(null, "", "settings.html?tab=" + e.detail));

  // Персональные данные: редактирование прямо в строке
  $$(".set-row").forEach((row) => row.addEventListener("click", (e) => {
    if (!e.target.closest("[data-edit]")) return;
    const f = fields.find((x) => x.key === row.dataset.key);
    const val = u[f.key] || (f.type === "select" ? f.empty || f.options[0] : "");
    row.innerHTML = '<form class="set-edit" novalidate><div class="field"><label for="e-' + f.key + '"><b>' + f.label + "</b></label>" +
      (f.type === "select" ? '<select class="select" id="e-' + f.key + '">' + f.options.map((o) => "<option" + (o === val ? " selected" : "") + ">" + o + "</option>").join("") + "</select>" : '<input class="input" id="e-' + f.key + '" type="' + f.type + '" value="' + esc(val) + '"' + (f.rule ? ' data-rule="' + f.rule + '"' : "") + (f.type === "tel" ? ' placeholder="+7 900 000-00-00"' : "") + ">") +
      '</div><div class="row mt-16"><button class="btn btn-dark btn-sm" type="submit">Сохранить</button><button class="btn btn-ghost btn-sm" type="button" data-cancel>Отмена</button></div></form>';
    const form = row.querySelector("form");
    form.querySelector("input, select").focus();
    const restore = () => { row.innerHTML = '<div class="set-view"><div class="row-between"><b>' + f.label + '</b><button class="link small" data-edit>Изменить</button></div><p class="set-val">' + esc(u[f.key] || f.empty || "—") + "</p></div>"; };
    form.addEventListener("submit", (ev) => { ev.preventDefault(); if (!NK.validate(form)) return; u[f.key] = form.querySelector("input, select").value.trim(); NK.save(); restore(); NK.toast("Сохранено"); });
    form.querySelector("[data-cancel]").addEventListener("click", restore);
  }));

  // Безопасность
  $("#pass-form").addEventListener("submit", (e) => { e.preventDefault(); if (!NK.validate(e.target)) return; e.target.reset(); NK.toast("Пароль обновлён"); });
  $("#twofa").addEventListener("change", (e) => { u.twofa = e.target.checked; NK.save(); NK.toast(u.twofa ? "Двухфакторная защита включена" : "Двухфакторная защита выключена"); });
  const end = $("[data-end]"); if (end) end.addEventListener("click", () => { $("#s2").remove(); NK.toast("Сеанс завершён"); });
  $("#del-acc").addEventListener("click", () => NK.confirm({ title: "Удалить аккаунт?", text: "Это действие нельзя отменить. Все заказы, переписка и услуги будут удалены.", ok: "Удалить навсегда", danger: true, onOk: () => { NK.reset(); location.href = "index.html"; } }));

  // Уведомления
  $$("[data-n]").forEach((c) => c.addEventListener("change", () => { S.settings.notif[c.dataset.n] = c.checked; NK.save(); NK.toast("Настройки уведомлений сохранены"); }));
  $$("[data-np]").forEach((c) => c.addEventListener("change", () => { S.settings.notif[c.dataset.np + "Push"] = c.checked; NK.save(); NK.toast("Настройки уведомлений сохранены"); }));

  // Верификация
  const up = $("#doc-up");
  if (up) NK.bindUploader(up, () => { u.verification = { doc: true, at: Date.now() }; NK.save(); NK.toast("Документ отправлен на проверку"); setTimeout(() => (location.href = "settings.html?tab=verification"), 600); }, 1);
})();
