/* Профиль фрилансера (кабинет)
   API: GET/PATCH /me/freelancer · POST /me/portfolio · POST /me/works · POST /me/education · POST /me/skills */
(function () {
  const { $, $$, esc, uid } = NK.util;
  const I = NK.icon;
  if (!NK.requireFreelancer()) return;
  const S = NK.state();
  const u = S.user;
  if (NK.mode() !== "seller") { u.mode = "seller"; NK.save(); }
  NK.layout({ header: "seller" });
  const LEVELS = ["Начинающий", "Средний", "Эксперт"];
  ["portfolio", "works", "education", "skills", "certs"].forEach((k) => (u[k] = u[k] || []));

  function tasks() {
    return [
      ["Добавьте фото профиля", !!u.photo, "photo"], ["Заполните описание", (u.about || "").length > 40, "about"], ["Добавьте портфолио", u.portfolio.length > 0, "portfolio"],
      ["Добавьте сертификацию", u.certs.length > 0, "cert"], ["Укажите опыт работы", u.works.length > 0, "work"], ["Добавьте образование", u.education.length > 0, "edu"],
      ["Добавьте 3 навыка", u.skills.length >= 3, "skill"], ["Опубликуйте услугу", S.myServices.some((s) => s.status === "active"), "service"],
      ["Укажите языки", (u.langs || []).length > 0, "langs"], ["Пройдите верификацию", !!(u.verification && u.verification.doc), "verify"],
    ];
  }
  const sectionEmpty = (title, text, btn, act) => '<section class="panel"><h2 class="panel-title">' + title + '</h2><p class="panel-sub">' + text + '</p><button class="btn btn-light mt-24" data-act="' + act + '">' + I("plus", "ic-sm") + btn + "</button></section>";

  function render() {
    const t = tasks(); const done = t.filter((x) => x[1]).length;
    const myRev = NK.data.reviews.slice(1, 4);
    $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Фриланс", "seller-profile.html"], ["Профиль"]]) +
      '<div class="prof-layout"><div class="prof-main">' +
        '<div class="fl-hero"><label class="avatar-up"><span class="avatar" style="' + NK.avStyle(u, 120) + ';background-color:#d9a8a8">' + esc(u.name[0]) + '</span><span class="avatar-up-ic" title="Загрузить фото">' + I("image", "ic-sm") + '</span><input type="file" accept="image/*" id="photo" hidden></label>' +
        '<div><h1 class="fl-name">' + esc(u.name) + ' <button class="icon-btn" data-act="name" aria-label="Изменить имя">' + I("edit", "ic-sm") + '</button></h1><p class="fl-handle">@' + esc(u.handle) + '</p><p class="fl-loc">' + I("pin", "ic-sm") + '<span class="link">' + esc(u.country) + '</span></p><a class="small link mt-8" style="display:inline-block" href="freelancer.html?id=me&preview=1">Как видят клиенты →</a></div></div>' +

        '<section class="panel mt-32"><div class="row-between"><h2 class="panel-title">Описание</h2><button class="icon-btn" data-act="about" aria-label="Изменить описание">' + I("edit", "ic-sm") + '</button></div><p class="svc-text">' + (u.about ? esc(u.about) : '<span class="muted">Расскажите о себе: чем занимаетесь, в чём сильны, как работаете с клиентами.</span>') + "</p></section>" +

        (u.portfolio.length ? '<section class="panel"><div class="row-between"><h2 class="panel-title">Портфолио</h2><button class="btn btn-light btn-sm" data-act="portfolio">' + I("plus", "ic-sm") + 'Добавить</button></div><div class="pf-grid mt-24">' + u.portfolio.map((p, i) => '<figure class="pf-item"><img src="' + (p.img || NK.cover({ id: "p" + i, cat: p.cat || "design" }, i % 3)) + '" alt=""><figcaption><b class="small">' + esc(p.title) + '</b><button class="icon-btn" data-del="portfolio" data-i="' + i + '" aria-label="Удалить">' + I("trash", "ic-xs") + "</button></figcaption></figure>").join("") + "</div></section>"
          : sectionEmpty("Портфолио", "Добавьте свое портфолио, это сильно помогает привлекать клиентов.", "Добавить портфолио", "portfolio")) +

        (u.works.length ? '<section class="panel"><div class="row-between"><h2 class="panel-title">Опыт работы</h2><button class="btn btn-light btn-sm" data-act="work">' + I("plus", "ic-sm") + 'Добавить</button></div><ul class="exp-list mt-24">' + u.works.map((w, i) => '<li><span class="file-ic">' + I("briefcase", "ic-sm") + '</span><div class="grow"><b>' + esc(w.role) + "</b> · " + esc(w.company) + '<p class="tiny muted">' + esc(w.period) + "</p>" + (w.text ? '<p class="small mt-8">' + esc(w.text) + "</p>" : "") + '</div><button class="icon-btn" data-del="works" data-i="' + i + '" aria-label="Удалить">' + I("trash", "ic-xs") + "</button></li>").join("") + "</ul></section>"
          : sectionEmpty("Опыт работы", "Добавьте информацию о ваших прошлых проектах, это помогает привлекать клиентов.", "Добавить работы", "work")) +

        (u.education.length ? '<section class="panel"><div class="row-between"><h2 class="panel-title">Образование</h2><button class="btn btn-light btn-sm" data-act="edu">' + I("plus", "ic-sm") + 'Добавить</button></div><ul class="exp-list mt-24">' + u.education.map((w, i) => '<li><span class="file-ic">' + I("file", "ic-sm") + '</span><div class="grow"><b>' + esc(w.place) + '</b><p class="tiny muted">' + esc(w.spec) + " · " + esc(w.year) + '</p></div><button class="icon-btn" data-del="education" data-i="' + i + '" aria-label="Удалить">' + I("trash", "ic-xs") + "</button></li>").join("") + "</ul></section>"
          : sectionEmpty("Образование", "Добавьте информацию об образовании или курсах.", "Добавить", "edu")) +

        '<section class="panel"><h2 class="panel-title">Ваши навыки</h2><div class="skill-grid mt-24">' + u.skills.map((s, i) => '<div class="skill-card"><div><b>' + esc(s.name) + "</b><span>" + esc(s.level) + '</span></div><div class="dd"><button class="icon-btn" data-dd aria-label="Действия">' + I("more") + '</button><div class="dd-panel right"><button class="dd-item" data-act="skill" data-i="' + i + '">' + I("edit") + 'Изменить</button><button class="dd-item" data-del="skills" data-i="' + i + '">' + I("trash") + "Удалить</button></div></div></div>").join("") + "</div>" +
          '<button class="btn btn-light mt-24" data-act="skill">' + I("plus", "ic-sm") + "Добавить навыки</button></section>" +
      "</div>" +
      '<aside class="prof-aside"><div class="panel"><div class="row-between"><b class="h4">Сила профиля</b><span class="strength"><b>' + done + "</b> / 10</span></div><p class=\"small muted mt-8\">Сильный профиль вызывает больше доверия у клиентов.</p><div class=\"progress mt-24\"><span style=\"width:" + done * 10 + '%"></span></div>' +
        '<div class="todo-btns mt-24">' + t.filter((x) => !x[1]).slice(0, 2).map((x) => '<button class="btn btn-light btn-block" data-act="' + x[2] + '">' + x[0] + "</button>").join("") + "</div>" +
        '<button class="link small center mt-16" style="display:block;margin-inline:auto" id="all-tasks">Показать все (' + t.length + ')</button><ul class="todo mt-16" id="tasks" hidden>' + t.map((x) => '<li class="' + (x[1] ? "is-done" : "") + '"><span>' + I(x[1] ? "check" : "plus", "ic-xs") + "</span>" + (x[1] ? x[0] : '<button class="link" data-act="' + x[2] + '">' + x[0] + "</button>") + "</li>").join("") + "</ul></div>" +
        '<div class="panel mt-32"><h2 class="h4 center">Отзывы</h2><p class="center small mt-8">' + NK.starsHTML(4.3) + ' 4.3</p><ul class="mini-reviews mt-24">' + myRev.map((r) => '<li><div class="row"><span class="avatar" style="--size:34px;background:' + r.color + '">' + esc(r.author[0]) + '</span><div><b class="tiny">' + esc(r.author) + '</b><p class="tiny muted">' + esc(r.when) + ' | <b style="color:#000">Дизайн логотипа</b></p></div></div><p class="mt-8">' + NK.starsHTML(r.stars) + '</p><p class="small mt-8">' + esc(r.text) + "</p></li>").join("") + '</ul><a class="link small center mt-24" style="display:block" href="freelancer.html?id=me&preview=1#reviews-sec">Показать все (21)</a></div>' +
      "</aside></div></div>";
    bind();
  }

  function form(title, body, onSave, text) {
    return NK.modal({ title: title, text: text, size: "lg", body: '<form id="sf" class="form-grid" novalidate>' + body + "</form>",
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Сохранить</button>',
      onOpen: (m, close) => { if (m._init) m._init(m); m.querySelector("[data-ok]").addEventListener("click", () => { if (!NK.validate(m.querySelector("#sf"))) return; if (onSave(m) === false) return; NK.save(); close(); render(); NK.toast("Профиль обновлён"); }); } }).el;
  }
  const cats = NK.data.categories.filter((c) => c.slug !== "popular");
  const actions = {
    photo: () => $("#photo").click(),
    name: () => form("Имя и никнейм", '<div class="form-grid-2"><div class="field"><label for="f-n">Имя</label><input class="input" id="f-n" data-rule="required" value="' + esc(u.name) + '"></div><div class="field"><label for="f-h">Никнейм</label><input class="input" id="f-h" data-rule="required min:3" value="' + esc(u.handle) + '"></div></div><div class="field"><label for="f-t">Специализация</label><input class="input" id="f-t" value="' + esc(u.title || "") + '" placeholder="Например: дизайнер логотипов"></div>',
      (m) => { u.name = $("#f-n", m).value.trim(); u.handle = $("#f-h", m).value.trim().replace(/^@/, ""); u.title = $("#f-t", m).value.trim(); }),
    about: () => { const m = form("Описание", '<div class="field"><label for="f-a">О себе</label><textarea class="textarea" id="f-a" data-rule="required min:40" maxlength="1200" style="min-height:180px">' + esc(u.about || "") + '</textarea><span class="field-hint"><span id="cnt">0</span> / 1200 · минимум 40 символов</span></div>', (m) => { u.about = $("#f-a", m).value.trim(); });
      const ta = $("#f-a", m), c = $("#cnt", m); const upd = () => (c.textContent = ta.value.length); ta.addEventListener("input", upd); upd(); },
    portfolio: () => {
      let imgs = [];
      const m = form("Добавьте новый проект в портфолио", '<div class="field"><label for="f-pt">Название проекта</label><input class="input" id="f-pt" data-rule="required min:3" placeholder="Например: логотип для кофейни"></div><div class="field"><label for="f-pc">Категория</label><select class="select" id="f-pc">' + cats.map((c) => '<option value="' + c.slug + '">' + c.name + "</option>").join("") + '</select></div><div class="field"><label for="f-pd">Описание</label><textarea class="textarea" id="f-pd" placeholder="Задача, что сделали, результат"></textarea></div>' +
        '<label class="uploader" id="pf-up">' + I("image") + '<b class="small">Перетащите изображения или нажмите, чтобы выбрать</b><p class="tiny muted mt-8">До 6 изображений, JPG или PNG</p><input type="file" accept="image/*" multiple></label><div class="thumbs" id="pf-thumbs"></div>',
        (m) => { u.portfolio.push({ id: uid("pf"), title: $("#f-pt", m).value.trim(), cat: $("#f-pc", m).value, text: $("#f-pd", m).value.trim(), img: imgs[0] || "", imgs: imgs }); }, "Покажите клиентам примеры работ — это главный фактор выбора исполнителя.");
      NK.bindUploader($("#pf-up", m), (list) => { imgs = list; $("#pf-thumbs", m).innerHTML = list.map((src) => '<div class="thumb"><img src="' + src + '" alt=""></div>').join(""); }, 6);
    },
    cert: () => form("Сертификат", '<div class="field"><label for="f-cn">Название</label><input class="input" id="f-cn" data-rule="required" placeholder="Например: Google UX Design"></div><div class="form-grid-2"><div class="field"><label for="f-co">Кем выдан</label><input class="input" id="f-co" data-rule="required"></div><div class="field"><label for="f-cy">Год</label><input class="input" id="f-cy" data-rule="required number" inputmode="numeric" maxlength="4"></div></div>',
      (m) => { u.certs.push({ name: $("#f-cn", m).value.trim(), org: $("#f-co", m).value.trim(), year: $("#f-cy", m).value.trim() }); }),
    work: () => form("Опыт работы", '<div class="form-grid-2"><div class="field"><label for="f-wr">Должность / роль</label><input class="input" id="f-wr" data-rule="required" placeholder="Дизайнер"></div><div class="field"><label for="f-wc">Компания или проект</label><input class="input" id="f-wc" data-rule="required"></div></div><div class="field"><label for="f-wp">Период</label><input class="input" id="f-wp" data-rule="required" placeholder="2022 — сейчас"></div><div class="field"><label for="f-wt">Чем занимались</label><textarea class="textarea" id="f-wt"></textarea></div>',
      (m) => { u.works.push({ role: $("#f-wr", m).value.trim(), company: $("#f-wc", m).value.trim(), period: $("#f-wp", m).value.trim(), text: $("#f-wt", m).value.trim() }); }),
    edu: () => form("Образование", '<div class="field"><label for="f-ep">Учебное заведение или курс</label><input class="input" id="f-ep" data-rule="required"></div><div class="form-grid-2"><div class="field"><label for="f-es">Специальность</label><input class="input" id="f-es" data-rule="required"></div><div class="field"><label for="f-ey">Год окончания</label><input class="input" id="f-ey" data-rule="required number" inputmode="numeric" maxlength="4"></div></div>',
      (m) => { u.education.push({ place: $("#f-ep", m).value.trim(), spec: $("#f-es", m).value.trim(), year: $("#f-ey", m).value.trim() }); }),
    skill: (i) => { const s = i != null ? u.skills[i] : { name: "", level: "Эксперт" };
      form(i != null ? "Изменить навык" : "Добавить навык", '<div class="field"><label for="f-sn">Навык</label><input class="input" id="f-sn" data-rule="required" value="' + esc(s.name) + '" placeholder="Например: Figma" list="skill-sug"><datalist id="skill-sug">' + ["Figma", "Illustrator", "Photoshop", "Брендинг", "Типографика", "Веб-дизайн", "UX/UI", "After Effects", "Копирайтинг"].map((x) => "<option value=\"" + x + "\">").join("") + '</datalist></div><div class="field"><span class="field-label">Уровень</span><div class="role-pick" style="grid-template-columns:repeat(3,1fr)">' + LEVELS.map((l) => '<label class="radio-card"><input type="radio" name="lv" value="' + l + '"' + (l === s.level ? " checked" : "") + "> " + l + "</label>").join("") + "</div></div>",
        (m) => { const v = { name: $("#f-sn", m).value.trim(), level: $("input[name=lv]:checked", m).value }; if (i != null) u.skills[i] = v; else u.skills.push(v); }); },
    service: () => (location.href = "service-new.html"),
    langs: () => (location.href = "profile.html"),
    verify: () => (location.href = "settings.html?tab=verification"),
  };

  function bind() {
    $("#photo").addEventListener("change", (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 260; const k = Math.min(img.width, img.height); c.getContext("2d").drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, 260, 260); u.photo = c.toDataURL("image/jpeg", 0.8); NK.save(); location.reload(); }; img.src = r.result; }; r.readAsDataURL(f);
    });
    $("#all-tasks").addEventListener("click", function () { const t = $("#tasks"); t.hidden = !t.hidden; this.textContent = t.hidden ? "Показать все (10)" : "Скрыть"; });
  }
  // Один обработчик на всю страницу (элементы внутри перерисовываются)
  $("#main").addEventListener("click", (e) => {
    const a = e.target.closest("[data-act]");
    if (a && actions[a.dataset.act]) { e.preventDefault(); actions[a.dataset.act](a.dataset.i != null ? +a.dataset.i : undefined); return; }
    const d = e.target.closest("[data-del]");
    if (d) NK.confirm({ title: "Удалить запись?", ok: "Удалить", danger: true, onOk: () => { u[d.dataset.del].splice(+d.dataset.i, 1); NK.save(); render(); } });
  });
  render();
})();
