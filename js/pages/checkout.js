/* Оформление и оплата заказа
   API: POST /orders { service_id, package, brief } → { order_id, payment_url }
   Платёж: подключается платёжный провайдер (ЮKassa / CloudPayments / Stripe).
   ВАЖНО: в боевой версии данные карты вводятся только в виджете провайдера, не на нашем сервере. */
(function () {
  const { $, $$, esc, param } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  const s = NK.svc(param("id") || "");
  if (!s) { location.replace("search.html"); return; }
  NK.layout({ header: "none" });
  const f = NK.fl(s.fl) || {};
  let pkg = s.packages.find((p) => p.key === param("pkg")) || s.packages[0];

  $("#site-header").className = "site-header";
  $("#site-header").innerHTML = '<div class="header-bar"><div class="wrap"><a class="logo" href="service.html?id=' + s.id + '" aria-label="Назад к услуге"><img src="assets/icons/logo.svg" alt=""><span class="brand-word logo-word">НИКМАНН</span></a><div class="header-spacer"></div><span class="small muted hide-md row">' + I("lock", "ic-sm") + 'Защищённая оплата</span><span class="avatar" style="--size:35px;background:' + NK.state().user.color + '">' + esc(NK.state().user.name[0]) + "</span></div></div>";

  $("#main").innerHTML = '<div class="wrap"><a class="back-link" href="service.html?id=' + s.id + '">' + I("arrowL", "ic-sm") + "Назад к услуге</a>" +
    '<div class="checkout"><div class="checkout-main">' +
    '<h1 class="h4">Детали заказа</h1><div class="panel mt-16">' +
      '<p class="co-title">' + esc(s.title) + "</p>" +
      '<div class="co-gallery"><img id="co-main" src="' + NK.cover(s, 0) + '" alt=""></div><div class="co-thumbs">' + Array.from({ length: NK.coverCount(s) }, (_, i) => i).map((i) => '<button class="co-thumb' + (i === 0 ? " is-active" : "") + '" data-i="' + i + '" aria-label="Фото ' + (i + 1) + '"><img src="' + NK.cover(s, i) + '" alt=""></button>').join("") + "</div>" +
      '<div class="row mt-24"><span class="avatar" style="--size:52px;background:' + f.color + '">' + esc(f.name[0]) + '</span><div><b class="h4">' + esc(f.name) + '</b><p class="tiny muted">' + esc(f.title || "") + '</p><span class="rating small">' + I("star", "ic-xs") + (f.rating || "—") + '<span class="count">(' + (f.reviews || 0) + " отзыва)</span></span></div></div></div>" +

    '<h2 class="h4 mt-48">Требования к заказу</h2><div class="panel mt-16"><div class="field"><label for="brief">Опишите задачу — исполнитель увидит это сразу после оплаты</label><textarea class="textarea" id="brief" placeholder="Например: логотип для кофейни «Зерно», нравится минимализм, цвета — зелёный и бежевый"></textarea><span class="field-hint">Можно дополнить позже в чате заказа</span></div></div>' +

    '<h2 class="h4 mt-48">Метод оплаты</h2><div class="pay-methods mt-16">' +
      '<label class="pay-method is-open"><span class="row"><input type="radio" name="pay" value="card" checked> Банковская карта <span class="card-logos"><i style="background:#eb001b"></i><i style="background:#f79e1b;margin-left:-6px"></i><b>VISA</b><b style="color:#2a7d3b">МИР</b></span></span></label>' +
      '<form class="card-form" id="card-form" novalidate><div class="field"><label for="cn">Номер карты</label><div class="input-icon">' + I("card") + '<input class="input" id="cn" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" data-rule="required card" maxlength="19"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label for="ce">Дата окончания</label><input class="input" id="ce" inputmode="numeric" autocomplete="cc-exp" placeholder="ММ / ГГ" data-rule="required exp" maxlength="7"></div><div class="field"><label for="cc">Код безопасности</label><input class="input" id="cc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" data-rule="required cvc" maxlength="3"></div></div>' +
      '<div class="field"><label for="ch">Имя владельца</label><input class="input" id="ch" autocomplete="cc-name" placeholder="Иван Иванов" data-rule="required"></div></form>' +
      '<label class="pay-method"><span class="row"><input type="radio" name="pay" value="paypal"> <b style="color:#003087;font-style:italic">Pay</b><b style="color:#009cde;font-style:italic;margin-left:-12px">Pal</b></span></label>' +
      '<label class="pay-method"><span class="row"><input type="radio" name="pay" value="sbp"> СБП — оплата по QR-коду</span></label>' +
    "</div></div>" +

    '<aside class="checkout-aside"><div class="panel-soft"><div class="row-between"><b class="h4">Общая цена</b><b class="h4" id="total"></b></div><div class="divider"></div>' +
      '<div class="field"><label for="pkg">Пакет</label><select class="select" id="pkg">' + s.packages.map((p) => '<option value="' + p.key + '"' + (p.key === pkg.key ? " selected" : "") + ">" + esc(p.name) + " — " + NK.money(p.price) + "</option>").join("") + "</select></div>" +
      '<div class="sum-rows"><div class="row-between"><span id="pkg-label"></span><span id="pkg-price"></span></div><div class="row-between"><span>Комиссия сервиса</span><span id="fee"></span></div><div class="row-between"><span>Срок выполнения</span><span id="days"></span></div></div>' +
      '<button class="btn btn-brand btn-block mt-24" id="pay">Оплатить <span class="grow"></span>' + I("right", "ic-sm") + "</button>" +
      '<p class="tiny muted mt-16">Нажимая кнопку, вы соглашаетесь с <a class="link" href="info.html?p=terms" target="_blank">условиями использования</a> и условиями оплаты НИКМАНН.</p>' +
      '<p class="safe-note">' + I("shield", "ic-sm") + "Безопасная и защищенная оплата</p></div></aside></div></div>";

  function sum() {
    const fee = NK.fee(pkg.price);
    $("#pkg-label").textContent = "Выбранный пакет (" + pkg.name + ")";
    $("#pkg-price").textContent = NK.money(pkg.price);
    $("#fee").textContent = NK.money(fee);
    $("#days").textContent = pkg.days + " дн.";
    $("#total").textContent = NK.money(pkg.price + fee);
    history.replaceState(null, "", "checkout.html?id=" + s.id + "&pkg=" + pkg.key);
  }
  sum();
  $("#pkg").addEventListener("change", (e) => { pkg = s.packages.find((p) => p.key === e.target.value); sum(); });
  if (NK.coverCount(s) < 2) $(".co-thumbs").style.display = "none"; // одно фото — миниатюры не нужны
  $$(".co-thumb").forEach((t) => t.addEventListener("click", () => { $("#co-main").src = NK.cover(s, +t.dataset.i); $$(".co-thumb").forEach((x) => x.classList.toggle("is-active", x === t)); }));

  // Способ оплаты
  $$("input[name=pay]").forEach((r) => r.addEventListener("change", () => {
    $$(".pay-method").forEach((m) => m.classList.toggle("is-open", m.contains($("input[name=pay]:checked"))));
    $("#card-form").hidden = r.value !== "card";
  }));
  // Маски полей карты
  $("#cn").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim(); });
  $("#ce").addEventListener("input", (e) => { let v = e.target.value.replace(/\D/g, "").slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + " / " + v.slice(2); e.target.value = v; });
  $("#cc").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 3); });

  $("#pay").addEventListener("click", function () {
    const method = $("input[name=pay]:checked").value;
    if (method === "card" && !NK.validate($("#card-form"))) return;
    this.disabled = true; this.innerHTML = "Проводим оплату…";
    setTimeout(() => {
      const S = NK.state();
      const o = NK.mkOrder(s.id, pkg.key, { buyer: "me", seller: s.fl, status: "active", brief: $("#brief").value.trim(), payMethod: method });
      S.orders.unshift(o);
      if (!S.chats.find((c) => c.with === s.fl)) S.chats.unshift({ id: NK.util.uid("c"), with: s.fl, topic: s.sub, unread: 0, msgs: [] });
      NK.notify("Заказ " + o.id + " оплачен. Исполнитель уже получил уведомление.", "order.html?id=" + o.id);
      NK.save();
      location.href = "order-success.html?id=" + o.id;
    }, 1200);
  });
})();
