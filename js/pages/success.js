/* Успешная оплата */
(function () {
  const { $, esc, param, fmtDate } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  const o = NK.state().orders.find((x) => x.id === param("id"));
  if (!o) { location.replace("orders.html"); return; }
  NK.layout({ header: "auto", cats: false });
  const f = NK.fl(o.seller) || {};
  const chat = NK.state().chats.find((c) => c.with === o.seller);

  $("#main").innerHTML = '<div class="wrap success">' +
    '<div class="success-ic">' + I("check") + "</div>" +
    '<h1 class="h2-bold">Заказ оплачен</h1><p class="lead mt-8">Номер заказа <b>' + o.id + "</b></p>" +
    '<div class="panel success-card"><div class="row"><img class="success-thumb" src="' + NK.cover(NK.svc(o.svc) || {}, 0) + '" alt=""><div class="grow"><p class="small">' + esc(o.title) + '</p><p class="tiny muted mt-8">Пакет «' + esc(o.pkgName) + "» · исполнитель " + esc(f.name) + '</p></div><b>' + NK.money(o.price + o.fee) + "</b></div>" +
    '<div class="divider"></div><div class="row-between small"><span class="muted">Срок сдачи</span><b>' + fmtDate(o.due) + "</b></div></div>" +
    '<ol class="next-steps"><li><b>Исполнитель изучит требования</b><span>Он уже получил уведомление и может задать уточняющие вопросы в чате.</span></li><li><b>Работа в процессе</b><span>Следите за статусом на странице заказа — мы пришлём уведомление, когда работа будет сдана.</span></li><li><b>Вы принимаете работу</b><span>Только после этого деньги переходят исполнителю. Если нужны правки — запросите их в заказе.</span></li></ol>' +
    '<div class="row success-actions"><a class="btn btn-dark" href="order.html?id=' + o.id + '">Перейти к заказу</a><a class="btn btn-light" href="messages.html' + (chat ? "?chat=" + chat.id : "") + '">' + I("message", "ic-sm") + 'Написать исполнителю</a><a class="btn btn-ghost" href="catalog.html">К услугам</a></div></div>';
})();
