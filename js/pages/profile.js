/* Профиль покупателя
   API: GET /me · PATCH /me · POST /me/avatar */
(function () {
  const { $, $$, esc } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  NK.layout({ header: "auto" });
  const S = NK.state();
  const u = S.user;
  const LANG_LEVELS = ["Носитель", "Свободный", "Разговорный", "Базовый"];
  const GOALS = ["Некоммерческие потребности", "Для своего бизнеса", "Для компании, в которой работаю", "Для клиентов (я агентство)"];
  const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

  function strength() {
    const checks = [u.name, u.handle, u.country, u.photo, u.fullName, u.langs && u.langs.length, u.hours, u.goal, u.about, u.phone];
    return checks.filter(Boolean).length;
  }
  function render() {
    const sc = strength();
    $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Профиль"]]) +
      '<div class="prof-layout"><div class="prof-main">' +
        '<div class="fl-hero"><label class="avatar-up"><span class="avatar" style="' + NK.avStyle(u, 130) + '">' + esc(u.name[0]) + '</span><span class="avatar-up-ic" title="Загрузить фото">' + I("camera", "ic-sm") + '</span><input type="file" accept="image/*" id="photo" hidden></label>' +
        '<div><h1 class="fl-name">' + esc(u.name) + ' <button class="icon-btn" id="edit-name" aria-label="Изменить имя">' + I("edit", "ic-sm") + '</button></h1><p class="fl-handle">@' + esc(u.handle) + '</p><p class="fl-loc">' + I("pin", "ic-sm") + '<button class="link" id="edit-country">' + esc(u.country) + "</button></p></div></div>" +

        '<section class="panel mt-32"><h2 class="panel-title">Коммуникация</h2>' +
          '<div class="prof-row"><span class="small">Языки для общения</span><button class="small link" id="edit-langs">Изменить</button></div><ul class="lang-list">' + u.langs.map((l) => "<li><b>" + esc(l[0]) + '</b> <span class="muted">(' + esc(l[1].toLowerCase()) + ")</span></li>").join("") + "</ul>" +
          '<div class="prof-row mt-32"><span class="small">Рабочие часы</span></div>' + (u.hours ? '<p class="small"><b>' + esc(u.hours) + '</b> <button class="small link" id="edit-hours">Изменить</button></p>' : '<button class="small link muted" id="edit-hours">Добавить график</button>') +
          '<div class="prof-row mt-32"><span class="small">Цель на платформе</span><button class="small link" id="edit-goal">Изменить</button></div><p class="small"><b>' + esc(u.goal) + "</b></p></section>" +

        '<section class="panel"><h2 class="panel-title">Отзывы от фрилансеров</h2><div class="review-summary mt-16">' + NK.starsHTML(4.3) + ' 4.3<span>17 отзывов</span></div>' + NK.ratingBars([7, 4, 3, 2, 1]) + '<div class="mt-32">' + NK.reviewsHTML(NK.data.reviews.slice(0, 2)) + "</div></section>" +
      "</div>" +
      '<aside class="prof-aside"><div class="panel"><div class="row-between"><b class="h4">Профиль</b><span class="strength"><b>' + sc + "</b> / 10</span></div><p class=\"small muted mt-8\">Дополните информацию о профиле</p><div class=\"progress mt-24\"><span style=\"width:" + sc * 10 + '%"></span></div>' +
        '<ul class="todo mt-24">' + [["Загрузите фото", !!u.photo, "photo"], ["Укажите полное имя", !!u.fullName, "settings"], ["Добавьте рабочие часы", !!u.hours, "hours"], ["Добавьте телефон", !!u.phone, "settings"]].map((t) => '<li class="' + (t[1] ? "is-done" : "") + '"><span>' + I(t[1] ? "check" : "plus", "ic-xs") + "</span>" + (t[1] ? t[0] : '<button class="link" data-todo="' + t[2] + '">' + t[0] + "</button>") + "</li>").join("") + "</ul></div>" +
        (u.isFreelancer ? '<a class="btn btn-light btn-block mt-16" href="seller-profile.html">' + I("briefcase", "ic-sm") + "Профиль фриланса</a>" : '<div class="panel-soft mt-16"><b class="h4">Станьте фрилансером</b><p class="small muted mt-8">Продавайте свои услуги на НИКММАН — это бесплатно.</p><a class="btn btn-dark btn-block mt-16" href="become-freelancer.html">Начать</a></div>') +
      "</aside></div></div>";
    bind();
  }

  function modal(title, body, onSave) {
    return NK.modal({ title: title, body: '<form id="pf" class="form-grid" novalidate>' + body + "</form>",
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Сохранить</button>',
      onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => { if (!NK.validate(m.querySelector("#pf"))) return; onSave(m); NK.save(); close(); render(); NK.toast("Сохранено"); }) }).el;
  }
  function bind() {
    $("#photo").addEventListener("change", (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 260; const k = Math.min(img.width, img.height); c.getContext("2d").drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, 260, 260); u.photo = c.toDataURL("image/jpeg", 0.8); NK.save(); location.reload(); }; img.src = r.result; }; r.readAsDataURL(f);
    });
    $("#edit-name").addEventListener("click", () => modal("Имя и никнейм", '<div class="field"><label for="f-n">Имя</label><input class="input" id="f-n" data-rule="required" value="' + esc(u.name) + '"></div><div class="field"><label for="f-h">Никнейм</label><div class="input-icon"><span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);opacity:.5">@</span><input class="input" id="f-h" data-rule="required min:3" value="' + esc(u.handle) + '" style="padding-left:32px"></div></div>',
      (m) => { u.name = m.querySelector("#f-n").value.trim(); u.handle = m.querySelector("#f-h").value.trim().replace(/^@/, ""); }));
    $("#edit-country").addEventListener("click", () => modal("Страна", '<div class="field"><label for="f-c">Страна</label><select class="select" id="f-c">' + ["Россия", "Беларусь", "Казахстан", "Узбекистан", "Армения", "Грузия", "Другая"].map((c) => "<option" + (c === u.country ? " selected" : "") + ">" + c + "</option>").join("") + "</select></div>", (m) => { u.country = m.querySelector("#f-c").value; }));
    $("#edit-goal").addEventListener("click", () => modal("Цель на платформе", GOALS.map((g) => '<label class="radio-card"><input type="radio" name="g" value="' + g + '"' + (g === u.goal ? " checked" : "") + "> " + g + "</label>").join(""), (m) => { u.goal = m.querySelector("input:checked").value; }));
    $("#edit-langs").addEventListener("click", () => {
      const row = (l) => '<div class="lang-row"><input class="input" value="' + esc(l[0]) + '" placeholder="Язык"><select class="select">' + LANG_LEVELS.map((x) => "<option" + (x === l[1] ? " selected" : "") + ">" + x + "</option>").join("") + '</select><button type="button" class="icon-btn" data-rm aria-label="Удалить">' + I("x", "ic-sm") + "</button></div>";
      const m = modal("Языки для общения", '<div id="langs">' + u.langs.map(row).join("") + '</div><button type="button" class="btn btn-light btn-sm" id="add-lang">' + I("plus", "ic-sm") + "Добавить язык</button>", (m) => { u.langs = $$(".lang-row", m).map((r) => [r.querySelector("input").value.trim(), r.querySelector("select").value]).filter((l) => l[0]); });
      m.addEventListener("click", (e) => { if (e.target.closest("[data-rm]")) e.target.closest(".lang-row").remove(); if (e.target.closest("#add-lang")) $("#langs", m).insertAdjacentHTML("beforeend", row(["", "Разговорный"])); });
    });
    const hours = () => {
      const h = u.hoursData || { days: [0, 1, 2, 3, 4], from: "10:00", to: "19:00" };
      modal("Рабочие часы", '<div class="field-label">Дни</div><div class="day-pick">' + DAYS.map((d, i) => '<label><input type="checkbox" value="' + i + '"' + (h.days.includes(i) ? " checked" : "") + "><span>" + d + "</span></label>").join("") + '</div><div class="form-grid-2"><div class="field"><label for="f-from">С</label><input class="input" type="time" id="f-from" value="' + h.from + '"></div><div class="field"><label for="f-to">До</label><input class="input" type="time" id="f-to" value="' + h.to + '"></div></div><p class="field-hint">Время по вашему часовому поясу</p>',
        (m) => { const days = $$(".day-pick input:checked", m).map((i) => +i.value); u.hoursData = { days: days, from: m.querySelector("#f-from").value, to: m.querySelector("#f-to").value }; u.hours = days.map((d) => DAYS[d]).join(", ") + " · " + u.hoursData.from + "–" + u.hoursData.to; });
    };
    $("#edit-hours").addEventListener("click", hours);
    $$("[data-todo]").forEach((b) => b.addEventListener("click", () => { const t = b.dataset.todo; if (t === "photo") $("#photo").click(); else if (t === "hours") hours(); else location.href = "settings.html"; }));
  }
  render();
})();
