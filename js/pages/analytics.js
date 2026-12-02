/* Аналитика фрилансера
   Данные демонстрационные. API: GET /me/analytics?period=7|30|90 → { days: [{ date, views, clicks, orders, revenue }], services: [...] } */
(function () {
  const { $, $$, esc, fmtShort } = NK.util;
  const I = NK.icon;
  if (!NK.requireFreelancer()) return;
  NK.layout({ header: "seller" });
  const S = NK.state();
  let period = 30;

  // Детерминированные «случайные» данные, чтобы графики не прыгали при перезагрузке
  function series(n) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const t = Date.now() - i * 864e5;
      const views = Math.round(40 + 30 * Math.sin(i / 4) + rnd() * 35 + (n - i) * 0.6);
      const orders = Math.max(0, Math.round(views / 45 + rnd() * 1.6 - 0.6));
      out.push({ t: t, views: views, clicks: Math.round(views * (0.18 + rnd() * 0.08)), orders: orders, revenue: orders * (30 + Math.round(rnd() * 40)) });
    }
    return out;
  }
  const sum = (arr, k) => arr.reduce((a, x) => a + x[k], 0);

  function lineChart(data, key, label) {
    const W = 760, H = 240, P = { l: 44, r: 12, t: 16, b: 28 };
    const max = Math.max.apply(null, data.map((d) => d[key])) * 1.15 || 1;
    const x = (i) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
    const y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
    const pts = data.map((d, i) => x(i).toFixed(1) + "," + y(d[key]).toFixed(1)).join(" ");
    const ticks = [0, 0.5, 1].map((k) => Math.round(max * k / 1.15));
    const every = Math.ceil(data.length / 6);
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + label + '" data-key="' + key + '">' +
      ticks.map((v) => '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="grid"/><text x="' + (P.l - 8) + '" y="' + (y(v) + 4) + '" class="axis" text-anchor="end">' + v + "</text>").join("") +
      data.map((d, i) => (i % every === 0 ? '<text x="' + x(i) + '" y="' + (H - 8) + '" class="axis" text-anchor="middle">' + fmtShort(d.t) + "</text>" : "")).join("") +
      '<polygon points="' + P.l + "," + (H - P.b) + " " + pts + " " + x(data.length - 1) + "," + (H - P.b) + '" class="area"/><polyline points="' + pts + '" class="line"/>' +
      '<line class="cross" y1="' + P.t + '" y2="' + (H - P.b) + '" x1="0" x2="0" visibility="hidden"/><circle class="dot" r="5" visibility="hidden"/>' +
      '<rect class="hit" x="' + P.l + '" y="0" width="' + (W - P.l - P.r) + '" height="' + H + '" fill="transparent"/></svg>';
  }
  function barChart(data, key, label) {
    const W = 760, H = 200, P = { l: 30, r: 8, t: 12, b: 26 };
    const max = Math.max.apply(null, data.map((d) => d[key])) || 1;
    const bw = (W - P.l - P.r) / data.length;
    const every = Math.ceil(data.length / 6);
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + label + '">' +
      '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + (H - P.b) + '" y2="' + (H - P.b) + '" class="grid"/>' +
      data.map((d, i) => { const h = (d[key] / max) * (H - P.t - P.b); const bx = P.l + i * bw + 1; return '<g class="bar-g" data-i="' + i + '"><rect x="' + bx + '" y="0" width="' + (bw - 2) + '" height="' + H + '" fill="transparent"/>' + (d[key] ? '<rect class="bar" x="' + bx + '" y="' + (H - P.b - h) + '" width="' + Math.max(2, bw - 2) + '" height="' + h + '" rx="' + Math.min(4, bw / 3) + '"/>' : "") + "</g>" + (i % every === 0 ? '<text x="' + (bx + bw / 2) + '" y="' + (H - 6) + '" class="axis" text-anchor="middle">' + fmtShort(d.t) + "</text>" : ""); }).join("") + "</svg>";
  }

  function render() {
    const d = series(period);
    const views = sum(d, "views"), clicks = sum(d, "clicks"), orders = sum(d, "orders"), rev = sum(d, "revenue");
    const mine = S.myServices.filter((s) => s.status === "active");
    $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Фриланс", "seller-profile.html"], ["Аналитика"]]) +
      '<div class="row-between page-title"><h1 class="h1">Аналитика</h1><div class="tabs" role="tablist" id="period">' + [[7, "7 дней"], [30, "30 дней"], [90, "90 дней"]].map((p) => '<button class="tab' + (p[0] === period ? " is-active" : "") + '" data-p="' + p[0] + '">' + p[1] + "</button>").join("") + "</div></div>" +
      '<p class="small muted mt-8">Демонстрационные данные — в боевой версии приходят с сервера.</p>' +
      '<div class="kpi-grid mt-32">' + [["Просмотры", views.toLocaleString("ru-RU"), "eye"], ["Клики по услугам", clicks.toLocaleString("ru-RU"), "grid"], ["Заказы", orders, "bag"], ["Конверсия в заказ", ((orders / clicks) * 100).toFixed(1) + "%", "trend"], ["Доход", NK.money(rev * 0.9, { round: true }), "dollar"], ["Рейтинг", "4.3 ★", "star"]].map((k) => '<div class="kpi"><span class="kpi-l">' + I(k[2], "ic-sm") + k[0] + "</span><b>" + k[1] + "</b></div>").join("") + "</div>" +
      '<section class="panel mt-32"><div class="row-between"><h2 class="panel-title">Просмотры услуг</h2><button class="link small" data-table="views">Показать таблицей</button></div><div class="chart-wrap mt-24" id="c-views">' + lineChart(d, "views", "Просмотры по дням") + '<div class="tip" hidden></div></div><div class="data-table" id="t-views" hidden></div></section>' +
      '<section class="panel"><div class="row-between"><h2 class="panel-title">Заказы по дням</h2><button class="link small" data-table="orders">Показать таблицей</button></div><div class="chart-wrap mt-24" id="c-orders">' + barChart(d, "orders", "Заказы по дням") + '<div class="tip" hidden></div></div><div class="data-table" id="t-orders" hidden></div></section>' +
      '<div class="table-card mt-48"><div class="table-card-head">Эффективность услуг</div><div class="table-scroll"><table class="table"><thead><tr><th>Услуга</th><th>Просмотры</th><th>Заказы</th><th>Конверсия</th><th>Цена от</th></tr></thead><tbody>' +
      (mine.length ? mine.map((s, i) => { const v = Math.round(views / (i + 1.4)), o = Math.max(1, Math.round(orders / (i + 1.6))); return '<tr><td><a class="link small" href="service.html?id=' + s.id + '">' + esc(s.title) + "</a></td><td>" + v + "</td><td>" + o + "</td><td>" + ((o / v) * 100).toFixed(1) + "%</td><td>" + NK.money(s.packages[0].price) + "</td></tr>"; }).join("") : '<tr><td colspan="5" class="table-empty">Опубликуйте услугу, чтобы увидеть статистику. <a class="link" href="service-new.html">Создать</a></td></tr>') +
      "</tbody></table></div></div></div>";

    bindLine($("#c-views"), d, "views", (p) => fmtShort(p.t) + ": <b>" + p.views + "</b> просмотров");
    bindBars($("#c-orders"), d, (p) => fmtShort(p.t) + ": <b>" + p.orders + "</b> заказ(ов)");
    $$("[data-p]").forEach((b) => b.addEventListener("click", () => { period = +b.dataset.p; render(); }));
    $$("[data-table]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.table, t = $("#t-" + k); t.hidden = !t.hidden; b.textContent = t.hidden ? "Показать таблицей" : "Скрыть таблицу";
      if (!t.hidden) t.innerHTML = '<div class="table-scroll" style="max-height:260px"><table class="table" style="min-width:0"><thead><tr><th>Дата</th><th>' + (k === "views" ? "Просмотры" : "Заказы") + "</th></tr></thead><tbody>" + d.slice().reverse().map((p) => "<tr><td>" + fmtShort(p.t) + "</td><td>" + p[k] + "</td></tr>").join("") + "</tbody></table></div>";
    }));
  }
  function place(wrap, tip, clientX, clientY, html) {
    const r = wrap.getBoundingClientRect();
    tip.hidden = false; tip.innerHTML = html;
    const x = Math.min(r.width - tip.offsetWidth - 4, Math.max(4, clientX - r.left + 12));
    tip.style.left = x + "px"; tip.style.top = Math.max(0, clientY - r.top - 44) + "px";
  }
  function bindLine(wrap, data, key, fmt) {
    const svg = $("svg", wrap), tip = $(".tip", wrap), cross = $(".cross", svg), dot = $(".dot", svg);
    const pts = $(".line", svg).getAttribute("points").split(" ").map((p) => p.split(",").map(Number));
    const move = (e) => {
      const r = svg.getBoundingClientRect(); const sx = ((e.clientX - r.left) / r.width) * 760;
      let i = 0; pts.forEach((p, k) => { if (Math.abs(p[0] - sx) < Math.abs(pts[i][0] - sx)) i = k; });
      cross.setAttribute("x1", pts[i][0]); cross.setAttribute("x2", pts[i][0]); cross.setAttribute("visibility", "visible");
      dot.setAttribute("cx", pts[i][0]); dot.setAttribute("cy", pts[i][1]); dot.setAttribute("visibility", "visible");
      place(wrap, tip, e.clientX, e.clientY, fmt(data[i]));
    };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerleave", () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); });
  }
  function bindBars(wrap, data, fmt) {
    const tip = $(".tip", wrap);
    $$(".bar-g", wrap).forEach((g) => {
      g.addEventListener("pointermove", (e) => { $$(".bar-g", wrap).forEach((x) => x.classList.toggle("is-dim", x !== g)); place(wrap, tip, e.clientX, e.clientY, fmt(data[+g.dataset.i])); });
    });
    wrap.addEventListener("pointerleave", () => { tip.hidden = true; $$(".bar-g", wrap).forEach((x) => x.classList.remove("is-dim")); });
  }
  render();
})();
