/* Заработок
   API: GET /me/earnings · GET /me/transactions · POST /me/payout-methods · POST /me/withdrawals · GET /me/reports/income?from=&to= */
(function () {
  const { $, $$, esc, fmtShort, fmtDate } = NK.util;
  const I = NK.icon;
  if (!NK.requireFreelancer()) return;
  NK.layout({ header: "seller" });
  const S = NK.state();
  S.withdrawals = S.withdrawals || [];
  const NET = 0.9; // фрилансер получает 90% (комиссия платформы 10%)

  function calc() {
    const sold = S.orders.filter((o) => o.seller === "me");
    const earned = sold.filter((o) => o.status === "done").reduce((a, o) => a + o.price * NET, 0);
    const pending = sold.filter((o) => o.status === "delivered").reduce((a, o) => a + o.price * NET, 0);
    const active = sold.filter((o) => o.status === "active").reduce((a, o) => a + o.price * NET, 0);
    const withdrawn = S.withdrawals.reduce((a, w) => a + w.amount, 0);
    const spent = S.orders.filter((o) => o.buyer === "me" && o.status !== "cancel").reduce((a, o) => a + o.price + o.fee, 0);
    return { earned, pending, active, withdrawn, spent, available: Math.max(0, earned - withdrawn), sold };
  }
  function render() {
    const c = calc();
    const tx = c.sold.filter((o) => o.status === "done").map((o) => ({ t: o.history[o.history.length - 1].t, desc: "Оплата заказа", from: o.buyer, order: o.id, amount: o.price * NET }))
      .concat(S.withdrawals.map((w) => ({ t: w.t, desc: "Вывод средств", from: w.method, order: "—", amount: -w.amount }))).sort((a, b) => b.t - a.t);
    const m = S.payout;
    $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Фриланс", "seller-profile.html"], ["Заработок"]]) + '<h1 class="h1 page-title">Заработок</h1>' +
      '<div class="earn-grid mt-32"><div class="panel earn-main"><span class="earn-label">Доступный баланс</span><b class="earn-big">' + NK.money(c.available) + '</b>' +
        (m ? '<p class="small mt-16 row">' + I("card", "ic-sm") + esc(m.label) + ' <button class="link small" id="change-m">изменить</button></p>' : "") +
        '<div class="earn-actions">' + (m ? '<button class="btn btn-dark" id="withdraw"' + (c.available < 1 ? " disabled" : "") + ">Вывести средства</button>" : '<button class="btn btn-dark" id="add-method">Добавить метод вывода</button>') + "</div></div>" +
      '<div class="panel earn-pair"><div><span class="earn-label">Находятся в обработке</span><b class="earn-mid">' + NK.money(c.pending) + '</b></div><div><span class="earn-label">Активные заказы</span><b class="earn-mid">' + NK.money(c.active) + "</b></div></div>" +
      '<div class="panel earn-pair"><div><span class="earn-label">Общий заработок</span><b class="earn-mid">' + NK.money(c.earned) + '</b></div><div><span class="earn-label">Общие расходы</span><b class="earn-mid">' + NK.money(c.spent) + "</b></div></div></div>" +

      '<div class="table-card mt-48"><div class="table-card-head">Заказы и операции</div><div class="table-scroll"><table class="table"><thead><tr><th>Дата</th><th>Описание</th><th>От</th><th>Заказ</th><th>Сумма</th></tr></thead><tbody>' +
      tx.map((x) => "<tr><td>" + fmtShort(x.t) + "</td><td>" + x.desc + "</td><td>" + esc(x.from) + "</td><td>" + (x.order !== "—" ? '<a class="link" href="order.html?id=' + x.order + '">' + x.order + "</a>" : "—") + '</td><td><b style="color:' + (x.amount < 0 ? "var(--c-red)" : "var(--c-green)") + '">' + (x.amount < 0 ? "−" : "+") + NK.money(Math.abs(x.amount)) + "</b></td></tr>").join("") +
      "</tbody></table></div>" + (tx.length ? "" : '<div class="table-empty">Начните работу! <a class="link" href="services.html">Ваши услуги</a></div>') + "</div>" +

      '<h2 class="h2-bold mt-48">Финансовая документация</h2><div class="doc-grid mt-32"><div class="panel"><h3 class="panel-title">Отчет о доходах</h3><p class="panel-sub">Выберите диапазон дат и скачайте выписку с кратким обзором вашего годового дохода.</p><button class="btn btn-light btn-pill mt-24" id="report">' + I("calendar", "ic-sm") + 'Выбрать дату</button></div>' +
      '<div class="panel is-disabled"><h3 class="panel-title">Отчет W-9</h3><p class="panel-sub">Необходимо, только для граждан США.</p><div class="row mt-24" style="flex-wrap:wrap"><button class="btn btn-light btn-pill" disabled>Выбрать дату</button><span class="tiny muted" style="max-width:240px">Вы указали, что вы не являетесь гражданином США.</span></div></div></div></div>';
    bind(c);
  }

  function methodModal() {
    NK.modal({ title: "Метод вывода", text: "Куда переводить заработанные деньги. Вывод занимает 1–3 рабочих дня.",
      body: '<form id="pm" class="form-grid" novalidate><label class="radio-card"><input type="radio" name="t" value="card" checked> Банковская карта</label><label class="radio-card"><input type="radio" name="t" value="yoomoney"> ЮMoney</label><label class="radio-card"><input type="radio" name="t" value="paypal"> PayPal</label>' +
        '<div class="field"><label for="pm-v" id="pm-l">Номер карты</label><input class="input" id="pm-v" data-rule="required min:6" inputmode="numeric" placeholder="0000 0000 0000 0000"></div><p class="tiny muted">' + I("lock", "ic-xs", ' style="display:inline;vertical-align:-2px"') + " В боевой версии реквизиты хранит платёжный провайдер, а не сайт.</p></form>",
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Сохранить</button>',
      onOpen: (m, close) => {
        const lab = { card: ["Номер карты", "0000 0000 0000 0000"], yoomoney: ["Номер кошелька", "4100 …"], paypal: ["Email PayPal", "name@example.com"] };
        $$("input[name=t]", m).forEach((r) => r.addEventListener("change", () => { $("#pm-l", m).textContent = lab[r.value][0]; $("#pm-v", m).placeholder = lab[r.value][1]; }));
        $("[data-ok]", m).addEventListener("click", () => {
          if (!NK.validate($("#pm", m))) return;
          const t = $("input[name=t]:checked", m).value, v = $("#pm-v", m).value.replace(/\s/g, "");
          S.payout = { type: t, label: (t === "card" ? "Карта •••• " : t === "yoomoney" ? "ЮMoney •••• " : "PayPal ") + (t === "paypal" ? v : v.slice(-4)) };
          NK.save(); close(); render(); NK.toast("Метод вывода сохранён");
        });
      } });
  }
  function bind(c) {
    const am = $("#add-method"); if (am) am.addEventListener("click", methodModal);
    const cm = $("#change-m"); if (cm) cm.addEventListener("click", methodModal);
    const w = $("#withdraw");
    if (w) w.addEventListener("click", () => NK.modal({ title: "Вывод средств", text: "Доступно " + NK.money(c.available) + " · на " + S.payout.label,
      body: '<form id="wd" novalidate><div class="field"><label for="wd-a">Сумма, $</label><input class="input" id="wd-a" type="number" min="1" max="' + c.available.toFixed(2) + '" step="0.01" value="' + c.available.toFixed(2) + '" data-rule="required number"></div></form>',
      actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Вывести</button>',
      onOpen: (m, close) => $("[data-ok]", m).addEventListener("click", () => {
        if (!NK.validate($("#wd", m))) return;
        const a = Math.min(+$("#wd-a", m).value, c.available);
        if (!(a >= 1)) { NK.toast("Минимальная сумма — 1$"); return; }
        S.withdrawals.push({ t: Date.now(), amount: a, method: S.payout.label }); NK.save(); close(); render(); NK.toast("Заявка на вывод " + NK.money(a) + " создана");
      }) }));
    $("#report").addEventListener("click", () => {
      const y = new Date().getFullYear();
      NK.modal({ title: "Отчёт о доходах", text: "Выписка скачается в формате CSV (открывается в Excel).",
        body: '<form id="rp" class="form-grid-2" novalidate><div class="field"><label for="rp-f">С</label><input class="input" type="date" id="rp-f" value="' + y + '-01-01" data-rule="required"></div><div class="field"><label for="rp-t">По</label><input class="input" type="date" id="rp-t" value="' + new Date().toISOString().slice(0, 10) + '" data-rule="required"></div></form>',
        actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>' + I("download", "ic-sm") + "Скачать</button>",
        onOpen: (m, close) => $("[data-ok]", m).addEventListener("click", () => {
          if (!NK.validate($("#rp", m))) return;
          const from = +new Date($("#rp-f", m).value), to = +new Date($("#rp-t", m).value) + 864e5;
          const rows = [["Дата", "Описание", "Покупатель", "Заказ", "Сумма, USD"]].concat(c.sold.filter((o) => o.status === "done" && o.created >= from && o.created <= to).map((o) => [fmtDate(o.created), o.title, o.buyer, o.id, (o.price * NET).toFixed(2)]));
          const csv = "﻿" + rows.map((r) => r.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(";")).join("\n");
          const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "nikmman-income-report.csv"; document.body.appendChild(a); a.click(); a.remove();
          close(); NK.toast("Отчёт скачан");
        }) });
    });
  }
  render();
})();
