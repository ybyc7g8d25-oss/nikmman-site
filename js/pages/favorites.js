/* Подборки избранного
   API: GET /collections · POST /collections · PATCH /collections/:id · DELETE /collections/:id */
(function () {
  const { $, $$, esc, uid, plural } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  NK.layout({ header: "auto" });
  const S = NK.state();

  function mosaic(ids) {
    const pics = ids.slice(0, 4).map((id) => NK.svc(id)).filter(Boolean);
    let h = "";
    for (let i = 0; i < 4; i++) h += pics[i] ? '<img src="' + NK.cover(pics[i], 0) + '" alt="">' : "<span></span>";
    return '<div class="mosaic">' + h + "</div>";
  }
  function render() {
    const all = { id: "all", name: "Всё избранное", svcs: S.favs, fls: S.favFl, fixed: true };
    const cols = [all].concat(S.collections);
    const recs = NK.services().filter((s) => !S.favs.includes(s.id)).slice(0, 4);
    $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Избранное"]]) +
      '<div class="row-between page-title"><div><h1 class="h1">Подборки</h1><p class="small muted mt-8">Собирайте подборки избранного</p></div><button class="btn btn-light btn-pill" id="create">' + I("plus", "ic-sm") + "Создать подборку</button></div>" +
      '<div class="col-grid mt-32">' + cols.map((c) => '<article class="col-card">' + '<a href="collection.html?id=' + c.id + '" class="stretched" aria-label="' + esc(c.name) + '"></a>' + mosaic(c.svcs) +
        '<div class="col-body"><b>' + esc(c.name) + "</b><span>Объявления (" + c.svcs.length + ")</span><span>Фрилансеры (" + c.fls.length + ")</span>" +
        (c.fixed ? "" : '<div class="dd col-more"><button class="icon-btn" data-dd aria-label="Действия с подборкой">' + I("more") + '</button><div class="dd-panel right"><button class="dd-item" data-rename="' + c.id + '">' + I("edit") + 'Переименовать</button><button class="dd-item" data-del="' + c.id + '">' + I("trash") + "Удалить</button></div></div>") + "</div></article>").join("") + "</div>" +
      '<section class="cat-section"><h2 class="h3">Рекомендации в ваши подборки</h2><div class="svc-grid mt-24">' + recs.map(NK.cardHTML).join("") + "</div></section></div>";

    $("#create").addEventListener("click", () => nameModal("Новая подборка", "", (name) => { S.collections.push({ id: uid("col"), name: name, svcs: [], fls: [] }); NK.save(); render(); NK.toast("Подборка создана"); }));
    $$("[data-rename]").forEach((b) => b.addEventListener("click", () => { const c = S.collections.find((x) => x.id === b.dataset.rename); nameModal("Переименовать подборку", c.name, (name) => { c.name = name; NK.save(); render(); }); }));
    $$("[data-del]").forEach((b) => b.addEventListener("click", () => NK.confirm({ title: "Удалить подборку?", text: "Сами услуги останутся в избранном.", ok: "Удалить", danger: true, onOk: () => { S.collections = S.collections.filter((x) => x.id !== b.dataset.del); NK.save(); render(); } })));
  }
  function nameModal(title, val, cb) {
    NK.modal({ title: title, body: '<form id="nm" novalidate><div class="field"><label for="nm-i">Название</label><input class="input" id="nm-i" data-rule="required" value="' + esc(val) + '" placeholder="Например, «Ребрендинг кофейни»"></div></form>',
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Сохранить</button>',
      onOpen: (m, close) => { const ok = () => { if (!NK.validate(m.querySelector("#nm"))) return; cb(m.querySelector("#nm-i").value.trim()); close(); }; m.querySelector("[data-ok]").addEventListener("click", ok); m.querySelector("#nm").addEventListener("submit", (e) => { e.preventDefault(); ok(); }); } });
  }
  render();
  // Перерисовка после лайка в рекомендациях
  document.addEventListener("click", (e) => { if (e.target.closest("[data-fav]")) setTimeout(render, 50); });
})();
