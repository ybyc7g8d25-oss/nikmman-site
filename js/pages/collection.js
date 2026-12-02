/* Подборка (вкладки «Объявления» и «Фрилансеры») */
(function () {
  const { $, $$, esc, param } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  NK.layout({ header: "auto" });
  const S = NK.state();
  const id = param("id") || "all";
  const isAll = id === "all";
  const col = isAll ? { name: "Всё избранное", svcs: S.favs, fls: S.favFl } : S.collections.find((c) => c.id === id);
  if (!col) { location.replace("favorites.html"); return; }
  let tab = param("tab") === "fl" ? "fl" : "svc";

  function render() {
    if (isAll) { col.svcs = S.favs; col.fls = S.favFl; }
    const svcs = col.svcs.map(NK.svc).filter(Boolean);
    const fls = col.fls.map(NK.fl).filter(Boolean);
    $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Избранное", "favorites.html"], [col.name]]) +
      '<div class="row-between page-title"><h1 class="h1">' + esc(col.name) + "</h1>" + (isAll ? "" : '<button class="btn btn-light btn-pill" id="add">' + I("plus", "ic-sm") + "Добавить из избранного</button>") + "</div>" +
      '<div class="underline-tabs mt-24" data-tabs><button class="tab' + (tab === "svc" ? " is-active" : "") + '" data-tab="svc">Объявления<span class="tab-count">' + svcs.length + '</span></button><button class="tab' + (tab === "fl" ? " is-active" : "") + '" data-tab="fl">Фрилансеры<span class="tab-count">' + fls.length + "</span></button></div>" +
      '<div data-panel="svc"' + (tab === "svc" ? "" : " hidden") + ">" + (svcs.length ? '<div class="svc-grid mt-32">' + svcs.map((s) => '<div class="col-item">' + NK.cardHTML(s) + (isAll ? "" : '<button class="remove-link" data-rm-svc="' + s.id + '">' + I("x", "ic-xs") + "Убрать из подборки</button>") + "</div>").join("") + "</div>"
        : '<div class="empty"><div class="empty-ic">' + I("heart") + "</div><h3>Здесь пока пусто</h3><p>Нажмите на сердечко на карточке услуги, чтобы сохранить её.</p><a class=\"btn btn-dark\" href=\"catalog.html\">Смотреть услуги</a></div>") + "</div>" +
      '<div data-panel="fl"' + (tab === "fl" ? "" : " hidden") + ">" + (fls.length ? '<div class="fl-grid mt-32">' + fls.map((f) => '<article class="fl-mini"><a class="stretched" href="freelancer.html?id=' + f.id + '" aria-label="' + esc(f.name) + '"></a><span class="avatar" style="--size:64px;background:' + f.color + '">' + esc(f.name[0]) + '</span><div class="grow"><b>' + esc(f.name) + '</b><p class="tiny muted">' + esc(f.title) + '</p><span class="rating small">' + I("star", "ic-xs") + f.rating + '<span class="count">(' + f.reviews + ')</span></span></div><button class="icon-btn fav-inline is-on" data-rm-fl="' + f.id + '" aria-label="Убрать фрилансера">' + I("heart") + "</button></article>").join("") + "</div>"
        : '<div class="empty"><div class="empty-ic">' + I("user") + "</div><h3>Нет сохранённых фрилансеров</h3><p>Откройте профиль фрилансера и нажмите на сердечко.</p></div>") + "</div></div>";

    $("[data-tabs]").addEventListener("tabchange", (e) => { tab = e.detail; });
    $$("[data-rm-svc]").forEach((b) => b.addEventListener("click", () => { col.svcs = col.svcs.filter((x) => x !== b.dataset.rmSvc); NK.save(); render(); NK.toast("Убрано из подборки"); }));
    $$("[data-rm-fl]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); col.fls = col.fls.filter((x) => x !== b.dataset.rmFl); if (isAll) S.favFl = col.fls; NK.save(); render(); }));
    const add = $("#add");
    if (add) add.addEventListener("click", () => {
      const opts = S.favs.map(NK.svc).filter(Boolean);
      NK.modal({ title: "Добавить в «" + col.name + "»", size: "lg",
        body: opts.length ? '<div class="pick-list">' + opts.map((s) => '<label class="pick"><input type="checkbox" value="' + s.id + '"' + (col.svcs.includes(s.id) ? " checked" : "") + '><img src="' + NK.cover(s, 0) + '" alt=""><span class="small">' + esc(s.title) + "</span></label>").join("") + "</div>" : '<p class="muted">В избранном пока ничего нет.</p>',
        actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Сохранить</button>',
        onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => { col.svcs = $$("input:checked", m).map((i) => i.value); NK.save(); close(); render(); }) });
    });
  }
  render();
  document.addEventListener("click", (e) => { if (e.target.closest("[data-fav]") && isAll) setTimeout(render, 50); });
})();
