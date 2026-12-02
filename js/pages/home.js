/* Главная страница */
(function () {
  const { $, $$, esc } = NK.util;
  const D = NK.data;
  NK.layout({ header: "auto" });

  $("#spheres").innerHTML = D.spheres.map((s) =>
    '<a class="sphere" style="background:' + s.color + '" href="search.html?cat=' + s.cat + (s.sub ? "&sub=" + encodeURIComponent(s.sub) : "") + '">' +
    '<div class="sphere-head"><h3>' + esc(s.name) + '</h3><span class="sphere-go" aria-hidden="true">' + NK.icon("arrowR", "ic-xs") + '</span></div><img src="' + s.img + '" alt="" loading="lazy"></a>').join("");

  // Витрина популярных услуг с быстрым переключением по категориям
  const gigTabs = [
    { key: "all", label: "Все популярные", filter: () => true },
    { key: "design", label: "Графика & Дизайн", filter: (s) => s.cat === "design" },
    { key: "video", label: "Видео & Анимация", filter: (s) => s.cat === "video" },
    { key: "writing", label: "Тексты & Перевод", filter: (s) => s.cat === "writing" },
    { key: "ai", label: "ИИ-сервисы", filter: (s) => s.cat === "ai" },
    { key: "business", label: "Бизнес & Финансы", filter: (s) => s.cat === "finance" || s.cat === "business" || s.cat === "data" },
  ];
  const allSvcs = NK.services();
  const featuredIds = ["s1", "s2", "s9", "s12", "s18", "s5", "s15", "s7"];
  function renderHomeGigs(key) {
    const t = gigTabs.find((x) => x.key === key) || gigTabs[0];
    let list;
    if (key === "all") {
      list = featuredIds.map((id) => allSvcs.find((s) => s.id === id)).filter(Boolean);
    } else {
      list = allSvcs.filter(t.filter).slice(0, 8);
    }
    $("#home-gigs").innerHTML = list.map(NK.cardHTML).join("");
  }
  $("#home-gig-tabs").innerHTML = gigTabs.map((t, i) =>
    '<button class="chip' + (i === 0 ? " is-active" : "") + '" type="button" role="tab" aria-selected="' + (i === 0) + '" data-hg="' + t.key + '">' + esc(t.label) + "</button>"
  ).join("");
  renderHomeGigs("all");
  $("#home-gig-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hg]");
    if (!b) return;
    $$("[data-hg]", $("#home-gig-tabs")).forEach((x) => {
      const on = x === b;
      x.classList.toggle("is-active", on);
      x.setAttribute("aria-selected", String(on));
    });
    renderHomeGigs(b.dataset.hg);
  });

  $("#safe-grid").innerHTML = D.safeDeals.map((c) =>
    '<a class="safe-card" href="' + c.href + '"><div class="safe-media"><img src="' + c.img + '" alt="" loading="lazy"></div><div class="safe-body"><h3>' + esc(c.title) + "</h3>" + (c.desc ? "<p>" + esc(c.desc) + "</p>" : "") + "</div></a>").join("");

  // Бегущая лента преимуществ для фрилансеров (все 6 карточек, кликабельные, без lazy-пустот)
  const card = (c, dup) => '<a class="fl-card" href="info.html?p=' + c.key + '"' + (dup ? ' aria-hidden="true" tabindex="-1"' : "") + '><img src="' + c.img + '" alt=""><span class="txt"><small>' + esc(c.kicker) + "</small><b>" + esc(c.title) + "</b></span></a>";
  $("#fl-row-1").innerHTML = D.forFreelancers.map((c) => card(c, false)).join("") + D.forFreelancers.map((c) => card(c, true)).join("");

  // Если уже вошли — кнопка «Присоединиться» ведёт в каталог
  if (NK.isLogged()) {
    const j = $("#join-btn");
    if (j) { j.textContent = "Перейти в каталог"; j.href = "catalog.html"; j.removeAttribute("data-auth"); }
  }

  // Раскрытие дополнительных тегов
  $("#tags-more").addEventListener("click", function () {
    const box = $("#hero-tags");
    const open = box.classList.toggle("is-open");
    this.setAttribute("aria-expanded", String(open));
  });

  // Видео о платформе
  $("#hero-play").addEventListener("click", () => NK.modal({
    title: "Как работает НИКМАНН", size: "lg",
    body: '<div style="aspect-ratio:16/9;border-radius:14px;overflow:hidden;position:relative;background:#141517"><img src="assets/img/hero.jpg" alt="" style="width:100%;height:100%;object-fit:cover;opacity:.45"><div style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;text-align:center;padding:24px"><div><b style="font-size:20px">Видео-презентация платформы</b><p class="small" style="margin-top:8px;opacity:.85">Положите видеофайл в assets/video/hero.mp4 — см. README</p></div></div></div>',
  }));
})();
