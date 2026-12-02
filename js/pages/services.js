/* Мои услуги
   API: GET /me/services?status= · PATCH /me/services/:id { status } · DELETE /me/services/:id */
(function () {
  const { $, $$, esc, param } = NK.util;
  const I = NK.icon;
  if (!NK.requireFreelancer()) return;
  NK.layout({ header: "seller" });
  const S = NK.state();
  const tabs = [["active", "Активные", "Нет активных услуг."], ["pending", "Ожидается оплата", "Нет услуг, ожидающих оплаты."], ["revision", "Запрос коррекции", "Модерация не просила правок."], ["draft", "Черновики", "Черновиков нет."], ["rejected", "Отказ", "Отклонённых услуг нет."], ["paused", "Пауза", "Нет услуг на паузе."]];
  let tab = tabs.find((t) => t[0] === param("tab")) ? param("tab") : "active";

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Фриланс", "seller-profile.html"], ["Услуги"]]) +
    '<div class="row-between page-title"><h1 class="h1">Услуги</h1><a class="btn btn-dark btn-pill" href="service-new.html">' + I("plus", "ic-sm") + "Создать</a></div>" +
    '<div class="tabs mt-24" data-tabs role="tablist" id="tabs"></div>' +
    '<div class="table-card mt-32"><div class="table-card-head"><span id="thead"></span></div><div class="table-scroll"><table class="table"><thead><tr><th>Услуга</th><th>Просмотры</th><th>Заказы</th><th>Отмена</th><th>Цена от</th><th></th></tr></thead><tbody id="rows"></tbody></table></div><div id="empty"></div></div></div>';

  function render() {
    $("#tabs").innerHTML = tabs.map((t) => '<button class="tab' + (t[0] === tab ? " is-active" : "") + '" role="tab" data-tab="' + t[0] + '">' + t[1] + '<span class="tab-count">' + S.myServices.filter((s) => s.status === t[0]).length + "</span></button>").join("");
    const t = tabs.find((x) => x[0] === tab);
    const list = S.myServices.filter((s) => s.status === tab);
    $("#thead").textContent = (t[1] + " услуги").toUpperCase();
    $("#rows").innerHTML = list.map((s) => '<tr><td><a class="row" href="service.html?id=' + s.id + '" style="min-width:300px"><img class="svc-thumb" src="' + NK.cover(s, 0) + '" alt=""><span class="small" style="text-align:left">' + esc(s.title) + "</span></a></td><td>" + (s.views || 0) + "</td><td>" + (s.orders || 0) + "</td><td>" + (s.cancels || 0) + "</td><td><b>" + NK.money(s.packages[0].price) + "</b></td>" +
      '<td><div class="dd"><button class="icon-btn" data-dd aria-label="Действия">' + I("more") + '</button><div class="dd-panel right"><a class="dd-item" href="service.html?id=' + s.id + '">' + I("eye") + 'Открыть</a><a class="dd-item" href="service-new.html?id=' + s.id + '">' + I("edit") + "Редактировать</a>" +
      (s.status === "active" ? '<button class="dd-item" data-st="paused" data-id="' + s.id + '">' + I("clock") + "Приостановить</button>" : s.status === "paused" || s.status === "draft" ? '<button class="dd-item" data-st="active" data-id="' + s.id + '">' + I("check") + (s.status === "draft" ? "Опубликовать" : "Возобновить") + "</button>" : "") +
      '<button class="dd-item" data-del="' + s.id + '" style="color:var(--c-red)">' + I("trash") + "Удалить</button></div></div></td></tr>").join("");
    $("#empty").innerHTML = list.length ? "" : '<div class="table-empty">' + t[2] + (tab === "active" ? ' <a class="link" href="service-new.html">Создать первую услугу</a>' : "") + "</div>";
  }
  render();
  $("#tabs").addEventListener("tabchange", (e) => { tab = e.detail; render(); history.replaceState(null, "", "services.html?tab=" + tab); });
  $("#main").addEventListener("click", (e) => {
    const st = e.target.closest("[data-st]");
    if (st) { const s = S.myServices.find((x) => x.id === st.dataset.id); s.status = st.dataset.st; NK.save(); render(); NK.toast(s.status === "active" ? "Услуга опубликована" : "Услуга приостановлена"); }
    const d = e.target.closest("[data-del]");
    if (d) NK.confirm({ title: "Удалить услугу?", text: "Она исчезнет из поиска. Активные заказы по ней сохранятся.", ok: "Удалить", danger: true, onOk: () => { S.myServices = S.myServices.filter((x) => x.id !== d.dataset.del); NK.save(); render(); } });
  });
})();
