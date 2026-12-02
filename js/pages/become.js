/* «Стать фрилансером» — онбординг
   API: POST /me/freelancer { title, about, skills, langs } */
(function () {
  const { $, $$, esc } = NK.util;
  const I = NK.icon;
  NK.layout({ header: "auto" });
  const S = NK.state();

  // Гость видит лендинг с призывом зарегистрироваться
  if (!NK.isLogged()) {
    $("#main").innerHTML = '<section class="how-hero"><img src="assets/img/fl-pay.jpg" alt=""><div class="wrap"><p class="tiny" style="letter-spacing:.08em">ДЛЯ ФРИЛАНСЕРОВ</p><h1 class="h1 mt-16">Зарабатывайте на своих навыках</h1><p class="lead mt-16">Реальные заказы, защищённая оплата и никаких посредников.</p><div class="row mt-32" style="flex-wrap:wrap"><a class="btn btn-dark btn-lg" href="register.html?role=seller&next=become-freelancer.html">Зарегистрироваться</a><a class="btn btn-light btn-lg" href="login.html?next=become-freelancer.html">У меня есть аккаунт</a></div></div></section>' +
      '<div class="wrap"><div class="perk-grid section">' + NK.data.forFreelancers.map((c) => '<a class="perk" href="info.html?p=' + c.key + '"><img src="' + c.img + '" alt=""><span><small class="tiny muted">' + c.kicker + "</small><b>" + esc(c.title) + "</b></span></a>").join("") + "</div></div>";
    return;
  }
  if (S.user.isFreelancer) { location.replace("seller-profile.html"); return; }

  const u = S.user;
  const data = { title: "", about: "", skills: [], cat: "design" };
  const steps = ["О себе", "Навыки", "Готово"];
  let step = 0;
  const cats = NK.data.categories.filter((c) => c.slug !== "popular");

  $("#main").innerHTML = '<div class="wrap onboard"><h1 class="h1 page-title">Станьте фрилансером</h1><p class="lead mt-8">Три коротких шага — и вы сможете публиковать услуги.</p><ol class="wizard-steps" id="ws"></ol><div class="wizard" id="wb"></div><div class="wizard-nav"><button class="btn btn-light" id="prev">' + I("arrowL", "ic-sm") + 'Назад</button><span class="grow"></span><button class="btn btn-dark" id="next">Далее' + I("arrowR", "ic-sm") + "</button></div></div>";

  const views = [
    () => '<form id="f" class="form-grid" novalidate><div class="field"><label for="b-t">Ваша специализация</label><input class="input" id="b-t" data-rule="required min:3" value="' + esc(data.title) + '" placeholder="Например: дизайнер логотипов"></div><div class="field"><label for="b-c">Основная категория</label><select class="select" id="b-c">' + cats.map((c) => '<option value="' + c.slug + '"' + (c.slug === data.cat ? " selected" : "") + ">" + c.name + "</option>").join("") + '</select></div><div class="field"><label for="b-a">Расскажите о себе</label><textarea class="textarea" id="b-a" data-rule="required min:40" placeholder="Опыт, сильные стороны, как работаете с клиентами (минимум 40 символов)">' + esc(data.about) + "</textarea></div></form>",
    () => { const sug = (NK.cat(data.cat) || { subs: [] }).subs.concat(["Figma", "Photoshop", "Коммуникация"]); return '<form id="f" novalidate><p class="field-label">Выберите навыки (минимум 1)</p><div class="chip-row mt-16" id="sk">' + sug.map((s) => '<button type="button" class="chip' + (data.skills.includes(s) ? " is-active" : "") + '" data-s="' + esc(s) + '">' + esc(s) + "</button>").join("") + '</div><div class="field mt-24"><label for="b-own">Своего навыка нет в списке?</label><div class="row"><input class="input" id="b-own" placeholder="Введите навык"><button type="button" class="btn btn-light" id="add-own">Добавить</button></div></div></form>'; },
    () => '<div class="center" style="padding:20px 0"><div class="success-ic">' + I("check") + '</div><h2 class="h2-bold">Профиль фрилансера создан!</h2><p class="svc-text" style="margin-inline:auto">Теперь опубликуйте первую услугу — клиенты найдут вас через поиск и категории.</p></div>',
  ];
  function show() {
    $("#ws").innerHTML = steps.map((s, i) => '<li class="' + (i < step ? "is-done" : i === step ? "is-now" : "") + '"><button type="button" disabled><span>' + (i < step ? I("check", "ic-xs") : i + 1) + "</span>" + s + "</button></li>").join("");
    $("#wb").innerHTML = views[step]();
    $("#prev").style.visibility = step === 1 ? "visible" : "hidden";
    $("#next").innerHTML = step === 2 ? "Создать первую услугу" + I("arrowR", "ic-sm") : step === 1 ? "Стать фрилансером" + I("check", "ic-sm") : "Далее" + I("arrowR", "ic-sm");
    if (step === 1) {
      $("#sk").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (!b) return; const s = b.dataset.s; data.skills = data.skills.includes(s) ? data.skills.filter((x) => x !== s) : data.skills.concat(s); b.classList.toggle("is-active"); });
      $("#add-own").addEventListener("click", () => { const v = $("#b-own").value.trim(); if (!v) return; data.skills.push(v); show(); });
    }
  }
  $("#next").addEventListener("click", () => {
    if (step === 0) { if (!NK.validate($("#f"))) return; data.title = $("#b-t").value.trim(); data.cat = $("#b-c").value; data.about = $("#b-a").value.trim(); step = 1; show(); return; }
    if (step === 1) {
      if (!data.skills.length) { NK.toast("Выберите хотя бы один навык"); return; }
      Object.assign(u, { isFreelancer: true, mode: "seller", title: data.title, about: data.about, skills: data.skills.map((s) => ({ name: s, level: "Эксперт" })) });
      NK.notify("Вы стали фрилансером! Опубликуйте первую услугу.", "service-new.html");
      NK.save(); step = 2; show(); return;
    }
    location.href = "service-new.html";
  });
  $("#prev").addEventListener("click", () => { step = 0; show(); });
  show();
})();
