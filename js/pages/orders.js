/* Список заказов
   Покупатель видит свои покупки, фрилансер — входящие заказы.
   API: GET /orders?role=buyer|seller&status=&q= */
(function () {
  const { $, $$, esc, param, fmtShort } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  NK.layout({ header: "auto", cats: false });
  const S = NK.state();
  const seller = NK.mode() === "seller";
  const mine = S.orders.filter((o) => (seller ? o.seller === "me" : o.buyer === "me"));
  const tabs = [
    { key: "active", name: "Активные", head: "Активные заказы", empty: "Нет активных заказов.", f: (o) => o.status === "active" || o.status === "delivered" },
    { key: "past", name: "Прошлые", head: "Прошлые заказы", empty: "Здесь появятся закрытые заказы.", f: (o) => o.status === "done" || o.status === "cancel" },
    { key: "done", name: "Завершенные", head: "Завершенные заказы", empty: "Нет завершённых заказов.", f: (o) => o.status === "done" },
    { key: "cancel", name: "Отмененные", head: "Отмененные заказы", empty: "Нет отменённых заказов.", f: (o) => o.status === "cancel" },
  ];
  let tab = param("tab") === "delivered" ? "active" : tabs.find((t) => t.key === param("tab")) ? param("tab") : "active";
  let q = "";

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs(seller ? [["Фриланс", "seller-profile.html"], ["Заказы"]] : [["Профиль", "profile.html"], ["Заказы"]]) +
    '<div class="row-between page-title"><h1 class="h1">Заказы</h1><label class="line-search"><input type="search" id="q" placeholder="Поиск по заказам..." aria-label="Поиск по заказам">' + I("search", "ic-sm") + "</label></div>" +
    '<div class="tabs mt-24" data-tabs role="tablist">' + tabs.map((t) => '<button class="tab' + (t.key === tab ? " is-active" : "") + '" role="tab" data-tab="' + t.key + '">' + t.name + '<span class="tab-count">' + mine.filter(t.f).length + "</span></button>").join("") + "</div>" +
    '<div class="table-card mt-32"><div class="table-card-head"><span id="thead"></span>' + (seller ? "" : '<a class="btn btn-light btn-sm" href="catalog.html">' + I("plus", "ic-sm") + "Новый заказ</a>") + '</div><div class="table-scroll"><table class="table"><thead><tr><th>' + (seller ? "Покупатель" : "Исполнитель") + "</th><th style='text-align:left'>Заказ</th><th>Общее</th><th>Время</th><th>Статус</th></tr></thead><tbody id=\"rows\"></tbody></table></div><div id=\"empty\"></div></div></div>";

  function render() {
    const t = tabs.find((x) => x.key === tab);
    const list = mine.filter(t.f).filter((o) => !q || (o.title + " " + o.id + " " + (o.buyer || "") + " " + ((NK.fl(o.seller) || {}).name || "")).toLowerCase().includes(q));
    $("#thead").textContent = t.head.toUpperCase();
    $("#rows").innerHTML = list.map((o) => {
      const who = seller ? { name: o.buyer, color: o.buyerColor || "#999" } : NK.fl(o.seller) || { name: "—", color: "#999" };
      const left = Math.ceil((o.due - Date.now()) / 864e5);
      const time = o.status === "active" ? (left >= 0 ? "осталось " + left + " дн." : "просрочен") : o.status === "delivered" ? "сдан" : fmtShort(o.created);
      return '<tr class="is-link" data-href="order.html?id=' + o.id + '" tabindex="0"><td><span class="row"><span class="avatar" style="--size:32px;background:' + who.color + '">' + esc(who.name[0]) + "</span>" + esc(who.name) + '</span></td><td style="max-width:320px;text-align:left"><b class="small">' + o.id + '</b><br><span class="tiny muted">' + esc(o.title) + "</span></td><td><b>" + NK.money(seller ? o.price : o.price + o.fee) + "</b></td><td>" + time + '</td><td><span class="status ' + NK.statusClass(o.status) + '">' + NK.statusText(o.status) + "</span></td></tr>";
    }).join("");
    $("#empty").innerHTML = list.length ? "" : '<div class="table-empty">' + (q ? "Ничего не найдено." : t.empty) + (!seller && tab === "active" && !q ? ' <a class="link" href="catalog.html">Найти услугу</a>' : "") + "</div>";
  }
  render();
  $("[data-tabs]").addEventListener("tabchange", (e) => { tab = e.detail; render(); history.replaceState(null, "", "orders.html?tab=" + tab); });
  $("#q").addEventListener("input", (e) => { q = e.target.value.trim().toLowerCase(); render(); });
  $("#rows").addEventListener("click", (e) => { const tr = e.target.closest("[data-href]"); if (tr) location.href = tr.dataset.href; });
  $("#rows").addEventListener("keydown", (e) => { if (e.key === "Enter") { const tr = e.target.closest("[data-href]"); if (tr) location.href = tr.dataset.href; } });
})();
