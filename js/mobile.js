/* =========================================================
   НИКМАНН — мобильное приложение (кликабельный прототип)
   Одностраничное приложение на хеш-адресах:
   app.html#/home, #/svc/s1, #/chat/c1 …
   Данные и вход общие с сайтом: ядро js/app.js + демо-данные js/data.js
   (localStorage «nikmann:v1»). Места для бэкенда помечены // API:
   ========================================================= */
(function () {
  "use strict";
  const NK = window.NK;
  const D = NK.data;
  const { esc, plural, uid } = NK.util;
  const I = NK.icon;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const S = () => NK.state();
  const view = $("#view");
  const tabbar = $("#tabbar");
  const phone = $("#phone");
  // Тосты ядра (NK.toast) ищут .toast-root — создаём его внутри рамки телефона
  if (!$(".toast-root")) { const tr = document.createElement("div"); tr.className = "toast-root"; tr.setAttribute("role", "status"); tr.setAttribute("aria-live", "polite"); phone.appendChild(tr); }

  /* ---------------- Мелочи ---------------- */
  const raw = (name) => I(name).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const DAY = 864e5;
  const dateRu = (t) => new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  const dateNum = (t) => new Date(t).toLocaleDateString("ru-RU");
  const timeRu = (t) => new Date(t).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  function ago(t) {
    const d = Date.now() - t;
    if (d < 6e4) return "только что";
    if (d < 36e5) return Math.round(d / 6e4) + " мин назад";
    if (new Date(t).toDateString() === new Date().toDateString()) return timeRu(t);
    if (new Date(t + DAY).toDateString() === new Date().toDateString()) return "вчера";
    return new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  }
  function dayLabel(t) {
    if (new Date(t).toDateString() === new Date().toDateString()) return "Сегодня";
    if (new Date(t + DAY).toDateString() === new Date().toDateString()) return "Вчера";
    return dateRu(t);
  }
  const av = (u, size, cls) => {
    u = u || {};
    const photo = u.photo ? ";background-image:url('" + u.photo + "')" : "";
    return '<span class="av' + (cls ? " " + cls : "") + (u.lastSeen === "в сети" ? " online" : "") + '" style="--s:' + size + "px;--c:" + (u.color || "#9a9a9f") + photo + '">' + (u.photo ? "" : esc((u.name || "?").charAt(0))) + "</span>";
  };
  const stars = (rating, count) => '<span class="stars">' + I("star") + (rating ? Number(rating).toFixed(1) : "—") + (count ? ' <span class="count">(' + esc(count) + ")</span>" : "") + "</span>";
  const empty = (icon, title, text, btn) => '<div class="empty">' + I(icon) + "<b>" + esc(title) + "</b>" + (text ? "<p>" + esc(text) + "</p>" : "") + (btn || "") + "</div>";
  const qs = (q) => { const s = q && q.toString(); return s ? "?" + s : ""; };

  // Иллюстрации: зелёные «человечки» с атрибутом
  function illu(extra, variant) {
    const tint = variant ? "#e8f3ff" : "#eaf6ef";
    const stroke = variant ? "#3c78c3" : "#2f8a5b";
    return '<svg class="illu" viewBox="0 0 132 82" aria-hidden="true">' +
      '<ellipse cx="66" cy="48" rx="60" ry="32" fill="' + tint + '"/><circle cx="20" cy="18" r="3" fill="' + tint + '"/><circle cx="116" cy="14" r="2.6" fill="' + tint + '"/>' +
      '<g fill="#fff" stroke="' + stroke + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="42" cy="34" r="8"/><path d="M27 66c0-9 6.7-15 15-15s15 6 15 15z"/></g>' +
      '<rect x="66" y="20" width="44" height="44" rx="14" fill="#fff" stroke="' + stroke + '" stroke-opacity=".25"/>' +
      '<svg x="76" y="30" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' + stroke + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + raw(extra) + "</svg></svg>";
  }

  /* ---------------- Переопределения ядра сайта ---------------- */
  // На сайте эти функции открывают окна и ведут на html-страницы; в приложении — свои экраны.
  function needAuth(text) { if (text) NK.toast(text); go("/welcome?next=" + encodeURIComponent(cur()), false); }
  NK.authPrompt = needAuth;
  NK.logout = function () { S().user = null; NK.save(); go("/", true); };
  NK.openChat = openChat;

  /* ---------------- Роутер ---------------- */
  const routes = [];
  function route(pattern, fn, opt) {
    const keys = [];
    const re = new RegExp("^" + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return "([^/]+)"; }) + "$");
    routes.push({ re: re, keys: keys, fn: fn, opt: opt || {} });
  }
  const cur = () => location.hash.slice(1) || "/";
  function parse() {
    const h = cur(); const i = h.indexOf("?");
    return { path: i < 0 ? h : h.slice(0, i), q: new URLSearchParams(i < 0 ? "" : h.slice(i + 1)) };
  }
  let depth = 0;
  const scrollMemo = {};
  function go(path, replace) {
    scrollMemo[depth] = view.scrollTop;
    if (replace) history.replaceState({ d: depth }, "", "#" + path);
    else history.pushState({ d: ++depth }, "", "#" + path);
    render();
  }
  // Назад: по истории приложения, а если экран открыт по прямой ссылке — на родительский экран
  function back(fallback) { if (depth > 0) history.back(); else go(fallback || "/home", true); }
  window.addEventListener("popstate", function (e) {
    depth = (e.state && e.state.d) || 0;
    render("back");
  });
  const refresh = () => render("same");

  function render(mode) {
    closeSheet(true);
    const p = parse();
    let r = null; const params = {};
    for (const x of routes) {
      const m = p.path.match(x.re);
      if (m) { r = x; x.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); break; }
    }
    if (!r) { go(NK.isLogged() ? "/home" : "/", true); return; }
    if (r.opt.auth && !NK.isLogged()) { go("/welcome?next=" + encodeURIComponent(cur()), true); return; }
    if (r.opt.guest && NK.isLogged()) { go(p.q.get("next") || "/home", true); return; }
    const keep = mode ? view.scrollTop : 0;
    const out = r.fn(params, p.q) || {};
    const cls = "screen" + (out.full ? " full" : "") + (mode === "back" ? " fade" : mode === "same" ? " still" : "");
    view.innerHTML = '<div class="' + cls + '">' + (out.html || "") + "</div>";
    tabs(r.opt.tab);
    view.scrollTop = mode === "back" ? (scrollMemo[depth] || 0) : mode === "same" ? keep : 0;
    if (out.bind) out.bind(view.firstElementChild, params, p.q);
    document.title = (out.title ? out.title + " — " : "") + "НИКМАНН";
  }

  /* ---------------- Нижнее меню ---------------- */
  const TABS = [["home", "/home", "home", "Главная"], ["orders", "/orders", "bag", "Заказы"], ["chats", "/chats", "mail", "Чаты"], ["me", "/me", "user", "Профиль"]];
  function tabs(active) {
    if (!active) { tabbar.hidden = true; return; }
    tabbar.hidden = false;
    const st = S();
    const unread = NK.isLogged() ? st.chats.reduce((a, c) => a + (c.unread || 0), 0) : 0;
    tabbar.innerHTML = TABS.map(function (t) {
      return '<a class="tab' + (t[0] === active ? " is-active" : "") + '" href="#' + t[1] + '" aria-label="' + t[3] + '"' + (t[0] === active ? ' aria-current="page"' : "") + ">" + I(t[2]) +
        (t[0] === "chats" && unread ? '<span class="badge">' + unread + "</span>" : "") + "</a>";
    }).join("");
  }

  /* ---------------- Нижние шторки ---------------- */
  let sheetEl = null;
  function sheet(inner, onOpen) {
    closeSheet(true);
    const w = document.createElement("div");
    w.className = "sheet-wrap";
    w.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div>' + inner + "</div>";
    phone.appendChild(w);
    sheetEl = w;
    requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add("is-open")));
    w.addEventListener("click", (e) => { if (e.target === w || e.target.closest("[data-close]")) closeSheet(); });
    if (onOpen) onOpen(w.querySelector(".sheet"), closeSheet);
    return w;
  }
  function closeSheet(now) {
    const w = sheetEl; if (!w) return; sheetEl = null;
    if (now === true) { w.remove(); return; }
    w.classList.remove("is-open"); setTimeout(() => w.remove(), 280);
  }
  // Выбор из списка
  function pick(title, options, current, onPick) {
    sheet('<div class="sheet-title">' + esc(title) + "</div>" + options.map(function (o) {
      const on = o[0] === current;
      return '<button class="sheet-opt' + (on ? " is-on" : "") + (o[3] ? " " + o[3] : "") + '" data-v="' + esc(o[0]) + '">' + (o[2] ? I(o[2], "ic-sm") : "") + '<span class="grow">' + esc(o[1]) + "</span>" + (on ? I("check", "ic-sm") : "") + "</button>";
    }).join(""), function (el, close) {
      $$(".sheet-opt", el).forEach((b) => b.addEventListener("click", () => { close(); onPick(b.dataset.v); }));
    });
  }
  function confirmSheet(title, text, ok, onOk, danger) {
    sheet('<div class="sheet-title">' + esc(title) + '</div><p class="sheet-text">' + esc(text) + '</p><div class="btn-row"><button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" id="sh-ok"' + (danger ? ' style="background:var(--red)"' : "") + ">" + esc(ok) + "</button></div>",
      (el, close) => $("#sh-ok", el).addEventListener("click", () => { close(); onOk(); }));
  }
  function promptSheet(title, label, value, onSave, o) {
    o = o || {};
    sheet('<div class="sheet-title">' + esc(title) + '</div><form id="sh-f" novalidate><div class="field"><label for="sh-in">' + esc(label) + "</label>" +
      (o.area ? '<textarea class="textarea" id="sh-in" placeholder="' + esc(o.ph || "") + '">' + esc(value || "") + "</textarea>" : '<input class="input" id="sh-in" value="' + esc(value || "") + '" placeholder="' + esc(o.ph || "") + '"' + (o.type ? ' type="' + o.type + '"' : "") + ">") +
      '<span class="field-err" id="sh-err"></span></div><button class="btn btn-dark btn-block" type="submit">' + esc(o.ok || "Сохранить") + "</button></form>",
      function (el, close) {
        const inp = $("#sh-in", el);
        setTimeout(() => inp.focus(), 300);
        $("#sh-f", el).addEventListener("submit", function (e) {
          e.preventDefault();
          const v = inp.value.trim();
          if (!v && !o.optional) { $("#sh-err", el).textContent = "Заполните поле"; inp.classList.add("is-error"); return; }
          if (o.check) { const err = o.check(v); if (err) { $("#sh-err", el).textContent = err; inp.classList.add("is-error"); return; } }
          close(); onSave(v);
        });
      });
  }

  /* ---------------- Общие блоки ---------------- */
  function top(title, o) {
    o = o || {};
    return '<header class="topbar"><div>' + (o.noBack ? "" : '<button class="icon-btn" data-back="' + esc(o.back || "/home") + '" aria-label="Назад">' + I("arrowL") + "</button>") +
      '</div><div class="topbar-title">' + esc(title || "") + '</div><div class="topbar-actions">' + (o.right || "") + "</div></header>";
  }
  const favBtn = (id, cls) => { const on = NK.isLogged() && NK.isFav(id); return '<button class="' + cls + (on ? " is-on" : "") + '" data-mfav="' + id + '" aria-pressed="' + on + '" aria-label="В избранное">' + I("heart") + "</button>"; };
  function svcCard(s, cls) {
    const f = NK.fl(s.fl) || { name: "—" };
    return '<a class="svc' + (cls ? " " + cls : "") + '" href="#/svc/' + s.id + '"><div class="svc-img"><img src="' + NK.cover(s, 0) + '" alt="" loading="lazy">' + favBtn(s.id, "svc-fav") + "</div>" +
      '<div class="svc-by">' + av(f, 18, "sq") + esc(f.name) + '</div><p class="svc-title">' + esc(s.title) + "</p>" +
      '<div class="svc-foot"><span class="svc-price"><small>От </small>' + NK.money(s.packages[0].price) + "</span>" + stars(s.rating, s.reviews) + "</div></a>";
  }
  const ST = { active: ["В процессе", "st-active"], delivered: ["Сдан", "st-delivered"], done: ["Завершён", "st-done"], cancel: ["Отменён", "st-cancel"] };
  const orderPeer = (o) => (o.seller === "me" ? { name: o.buyer, color: o.buyerColor || "#8bab4e" } : NK.fl(o.seller) || { name: "—" });
  function ordCard(o) {
    const s = NK.svc(o.svc);
    const peer = orderPeer(o);
    const due = o.status === "done" ? "Завершён " + dateNum(o.doneAt || o.due) : o.status === "cancel" ? "Отменён" : "До " + dateNum(o.due);
    return '<a class="ord" href="#/order/' + o.id + '"><div class="ord-img"><img src="' + (s ? NK.cover(s, 0) : "assets/img/cat-web.jpg") + '" alt=""></div><div class="ord-body">' +
      '<div class="ord-top"><span class="ord-by">' + av(peer, 16, "sq") + esc(peer.name) + '</span><span class="badge-st ' + ST[o.status][1] + '">' + ST[o.status][0] + "</span></div>" +
      '<div class="ord-price">' + NK.money(o.price) + '</div><p class="ord-title">' + esc(o.title) + '</p><p class="ord-due">' + due + "</p></div></a>";
  }
  function hsec(title, list, more) {
    return '<section class="sec"><div class="sec-head"><h2 class="h2">' + esc(title) + "</h2>" + (more ? '<a class="link" href="' + more + '">Все</a>' : "") + '</div><div class="hscroll">' + list.map((s) => svcCard(s)).join("") + "</div></section>";
  }
  const legal = '<p class="legal">Присоединяясь, вы соглашаетесь с <a href="#/info/terms">Условиями предоставления услуг</a> НИКМАНН и время от времени получаете от нас электронные письма. Пожалуйста, ознакомьтесь с нашей <a href="#/info/privacy">Политикой конфиденциальности</a>, чтобы узнать, как мы используем ваши персональные данные.</p>';
  const SOC = { vk: ["ВКонтакте", "VK ID"], tg: ["Telegram", "Telegram Login"] };
  const socBtn = (k, label) => '<button type="button" class="soc-btn" data-soc="' + k + '">' + ((NK.socIcons || {})[SOC[k][0]] || "") + esc(label) + "</button>";
  const notFound = () => ({ html: top("", { back: "/home" }) + empty("search", "Ничего не найдено", "Возможно, страница была удалена.", '<a class="btn btn-dark" href="#/home">На главную</a>') });

  /* ---------------- Действия ---------------- */
  // API: POST /favorites/:id · DELETE /favorites/:id
  function toggleFav(id) {
    if (!NK.isLogged()) { needAuth("Войдите, чтобы сохранять услуги в избранное"); return; }
    const st = S(); const on = !st.favs.includes(id);
    if (on) st.favs.unshift(id);
    else { st.favs = st.favs.filter((x) => x !== id); st.collections.forEach((c) => { c.svcs = c.svcs.filter((x) => x !== id); }); }
    NK.save();
    $$('[data-mfav="' + id + '"]').forEach((b) => { b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
    NK.toast(on ? "Добавлено в избранное" : "Удалено из избранного");
    if (/^\/(col|favs)/.test(parse().path)) refresh();
  }
  // API: POST /chats { with } → { id }
  function openChat(flId, topic) {
    if (!NK.isLogged()) { needAuth("Войдите, чтобы написать фрилансеру"); return; }
    const st = S();
    let c = st.chats.find((x) => x.with === flId);
    if (!c) { c = { id: uid("c"), with: flId, topic: topic || "Новый диалог", unread: 0, msgs: [] }; st.chats.unshift(c); NK.save(); }
    go("/chat/" + c.id);
  }
  function openChatByName(name, color, topic) {
    const st = S();
    let c = st.chats.find((x) => !x.with && x.withName === name);
    if (!c) { c = { id: uid("c"), with: null, withName: name, withColor: color, topic: topic || "Заказ", unread: 0, msgs: [] }; st.chats.unshift(c); NK.save(); }
    go("/chat/" + c.id);
  }
  function addToCollection(svcId) {
    if (!NK.isLogged()) { needAuth("Войдите, чтобы собирать подборки"); return; }
    const st = S();
    const opts = st.collections.map((c) => [c.id, c.name + (c.svcs.includes(svcId) ? " — уже здесь" : ""), "grid"]).concat([["__new", "Новая подборка", "plus"]]);
    pick("Добавить в подборку", opts, null, function (v) {
      const put = (c) => { if (!c.svcs.includes(svcId)) c.svcs.unshift(svcId); if (!st.favs.includes(svcId)) st.favs.unshift(svcId); NK.save(); NK.toast("Добавлено в «" + c.name + "»"); $$('[data-mfav="' + svcId + '"]').forEach((b) => b.classList.add("is-on")); };
      if (v === "__new") promptSheet("Новая подборка", "Название", "", (name) => { const c = { id: uid("col"), name: name, svcs: [], fls: [] }; st.collections.push(c); put(c); }, { ph: "Например: Ребрендинг кофейни", ok: "Создать" });
      else put(st.collections.find((c) => c.id === v));
    });
  }

  /* ---------------- Клики по приложению ---------------- */
  phone.addEventListener("click", function (e) {
    const t = e.target;
    const f = t.closest("[data-mfav]"); if (f) { e.preventDefault(); e.stopPropagation(); toggleFav(f.dataset.mfav); return; }
    const so = t.closest("[data-soc]"); if (so) { e.preventDefault(); const k = SOC[so.dataset.soc]; NK.toast("Вход через " + k[0] + " подключит программист (" + k[1] + ")"); return; }
    const b = t.closest("[data-back]"); if (b) { e.preventDefault(); back(b.dataset.back); return; }
    const a = t.closest('a[href^="#/"]');
    if (a) { e.preventDefault(); const to = a.getAttribute("href").slice(1); if (to === cur()) { view.scrollTo({ top: 0, behavior: "smooth" }); return; } go(to, a.hasAttribute("data-replace")); return; }
  });

  /* =========================================================
     ЭКРАНЫ
     ========================================================= */

  /* ---------- Заставка ---------- */
  route("/", () => ({
    full: true,
    html: '<section class="splash"><img class="splash-bg" src="assets/img/hero.jpg" alt=""><h1 class="splash-brand">НИКМАНН</h1><p class="splash-tag">Находи проекты или людей под задачу.</p>' +
      '<div class="roles"><a class="role" href="#/welcome?role=buyer">' + illu("search") + '<b>Я покупатель</b><span>Ищу исполнителей для своих задач</span></a>' +
      '<a class="role" href="#/welcome?role=seller">' + illu("trend") + '<b>Я фрилансер</b><span>Предлагаю свои услуги на платформе</span></a></div>' +
      '<a class="splash-login" href="#/login">Войти</a></section>',
  }), { guest: true });

  /* ---------- Вход и регистрация ---------- */
  const authShell = (inner, backTo) => '<section class="auth">' + inner + '<button class="back-link" data-back="' + esc(backTo) + '">' + I("left", "ic-sm") + "Назад</button></section>";
  const RULES = [[/.{8,}/, "Не менее 8 символов"], [/[A-ZА-ЯЁ]/, "Хотя бы одна заглавная буква"], [/[a-zа-яё]/, "Хотя бы одна строчная буква"], [/\d/, "Хотя бы одна цифра"]];
  const emailField = '<div class="field"><label for="a-email">Электронная почта</label><input class="input" id="a-email" type="email" inputmode="email" autocomplete="email" placeholder="name@email.com"><span class="field-err" data-err="email"></span></div>';
  const passField = (reg) => '<div class="field"><label for="a-pass">Пароль</label><div class="pass-wrap"><input class="input" id="a-pass" type="password" autocomplete="' + (reg ? "new-password" : "current-password") + '"' + (reg ? ' placeholder="Придумайте пароль"' : "") + '><button type="button" class="pass-eye" aria-label="Показать пароль">' + I("eye", "ic-sm") + '</button></div><span class="field-err" data-err="pass"></span></div>';

  route("/welcome", (p, q) => ({
    title: "Добро пожаловать",
    html: authShell('<p class="auth-hello">Добро пожаловать на</p><div class="auth-brand brand-word">НИКМАНН</div>' +
      '<div class="soc-stack">' + socBtn("vk", "Войти с помощью ВКонтакте") + socBtn("tg", "Войти с помощью Telegram") + "</div>" +
      '<a class="auth-email" href="#/register' + qs(q) + '">Использовать электронную почту</a>' + legal, "/"),
  }), { guest: true });

  route("/register", (p, q) => ({
    title: "Регистрация",
    html: authShell('<p class="auth-hello">Добро пожаловать на</p><div class="auth-brand brand-word">НИКМАНН</div>' +
      '<h1 class="auth-title">Создать аккаунт</h1><p class="auth-sub">Уже есть аккаунт? <a class="link" href="#/login' + qs(q) + '" data-replace>Войдите</a></p>' +
      '<form class="auth-form" novalidate>' + emailField + passField(true) + '<ul class="rules">' + RULES.map((r) => "<li>" + I("check") + r[1] + "</li>").join("") + "</ul>" +
      '<button class="btn btn-dark btn-block" type="submit">Продолжить</button></form>' +
      '<div class="auth-or">или</div><div class="soc-row">' + socBtn("vk", "ВКонтакте") + socBtn("tg", "Telegram") + "</div>" + legal, "/welcome" + qs(q)),
    bind: (el) => bindAuth(el, "register", q),
  }), { guest: true });

  route("/login", (p, q) => ({
    title: "Вход",
    html: authShell('<p class="auth-hello">С возвращением на</p><div class="auth-brand brand-word">НИКМАНН</div>' +
      '<h1 class="auth-title">Войти в аккаунт</h1><p class="auth-sub">Нет аккаунта? <a class="link" href="#/register' + qs(q) + '" data-replace>Создайте!</a></p>' +
      '<form class="auth-form" novalidate>' + emailField + passField(false) + '<div class="auth-forgot"><a class="link" href="#/reset">Забыли пароль?</a></div>' +
      '<button class="btn btn-dark btn-block" type="submit">Продолжить</button></form>' +
      '<div class="auth-or">или</div><div class="soc-row">' + socBtn("vk", "ВКонтакте") + socBtn("tg", "Telegram") + "</div>" +
      '<p class="demo">Демо-вход: <button type="button" data-demo="buyer">покупатель</button> · <button type="button" data-demo="seller">фрилансер</button></p>', "/"),
    bind: (el) => bindAuth(el, "login", q),
  }), { guest: true });

  // API: POST /auth/register · POST /auth/login
  function bindAuth(el, mode, q) {
    const email = $("#a-email", el), pass = $("#a-pass", el);
    const err = (k, t) => { const e = $('[data-err="' + k + '"]', el); e.textContent = t || ""; (k === "email" ? email : pass).classList.toggle("is-error", !!t); };
    $(".pass-eye", el).addEventListener("click", function () { const show = pass.type === "password"; pass.type = show ? "text" : "password"; this.setAttribute("aria-label", show ? "Скрыть пароль" : "Показать пароль"); });
    const rules = $$(".rules li", el);
    const checkRules = () => rules.forEach((li, i) => li.classList.toggle("ok", RULES[i][0].test(pass.value)));
    if (mode === "register") pass.addEventListener("input", checkRules);
    email.addEventListener("input", () => err("email"));
    pass.addEventListener("input", () => err("pass"));
    const finish = (freelancer, isNew) => {
      const next = q.get("next");
      if (isNew && q.get("role") === "seller") { go("/onboard", true); return; }
      go(next && next.charAt(0) === "/" ? next : "/home", true);
      NK.toast(isNew ? "Аккаунт создан. Добро пожаловать!" : "Вы вошли в аккаунт");
    };
    $(".auth-form", el).addEventListener("submit", function (e) {
      e.preventDefault();
      let ok = true;
      if (!/^\S+@\S+\.\S{2,}$/.test(email.value.trim())) { err("email", email.value.trim() ? "Проверьте адрес почты" : "Введите почту"); ok = false; }
      if (mode === "register" && !RULES.every((r) => r[0].test(pass.value))) { err("pass", "Пароль не подходит под требования ниже"); ok = false; }
      if (mode === "login" && pass.value.length < 6) { err("pass", pass.value ? "Минимум 6 символов" : "Введите пароль"); ok = false; }
      if (!ok) return;
      const btn = $("button[type=submit]", el); btn.disabled = true; btn.textContent = mode === "register" ? "Создаём аккаунт…" : "Входим…";
      setTimeout(() => { NK.login({ email: email.value.trim() }); finish(false, mode === "register"); }, 700);
    });
    $$("[data-demo]", el).forEach((b) => b.addEventListener("click", () => { NK.login({ email: "vendi@nikmann.ru", name: "Vendi", freelancer: b.dataset.demo === "seller" }); finish(); }));
  }

  route("/reset", () => ({
    title: "Восстановление пароля",
    html: authShell('<h1 class="auth-title" style="margin-top:0">Восстановление пароля</h1><p class="auth-sub">Пришлём ссылку для нового пароля на почту, указанную при регистрации.</p>' +
      '<form class="auth-form" novalidate>' + emailField + '<button class="btn btn-dark btn-block" type="submit">Отправить ссылку</button></form><div id="rs-ok"></div>', "/login"),
    bind: function (el) {
      // API: POST /auth/reset
      $(".auth-form", el).addEventListener("submit", function (e) {
        e.preventDefault();
        const v = $("#a-email", el).value.trim();
        const er = $('[data-err="email"]', el);
        if (!/^\S+@\S+\.\S{2,}$/.test(v)) { er.textContent = "Проверьте адрес почты"; return; }
        er.textContent = "";
        $("#rs-ok", el).innerHTML = '<div class="box" style="margin:18px 0 0"><b>Письмо отправлено</b><p>Проверьте ' + esc(v) + " — ссылка действует 24 часа.</p></div>";
      });
    },
  }), { guest: true });

  /* ---------- «Ваш опыт фриланса» ---------- */
  const EXP = [["new", "Я новичок", "Ещё не работал на фрилансе", "sparkle"], ["online", "Онлайн фрилансер", "Уже работаю с клиентами онлайн", "globe"], ["offline", "Фриланс оффлайн", "Работаю с клиентами вживую", "briefcase"], ["both", "Оффлайн и онлайн", "Есть опыт и онлайн, и оффлайн", "swap"]];
  route("/onboard", () => ({
    title: "Ваш опыт фриланса",
    html: '<section class="auth" style="padding-top:calc(40px + var(--safe-t))"><h1 class="h1">Ваш опыт фриланса</h1><p class="auth-sub muted" style="margin-top:8px">Подскажем, с чего начать, и подберём первые заказы</p>' +
      '<div class="exp-grid">' + EXP.map((x, i) => '<button class="exp" data-exp="' + x[0] + '">' + illu(x[3], i % 2) + "<b>" + x[1] + "</b><span>" + x[2] + "</span></button>").join("") + "</div>" +
      '<button class="btn btn-dark btn-block" id="ob-go" disabled style="margin-top:24px">Продолжить</button>' +
      '<button class="back-link" data-back="/home">' + I("left", "ic-sm") + "Назад</button></section>",
    bind: function (el) {
      let val = null;
      $$("[data-exp]", el).forEach((b) => b.addEventListener("click", () => { val = b.dataset.exp; $$("[data-exp]", el).forEach((x) => x.classList.toggle("is-on", x === b)); $("#ob-go", el).disabled = false; }));
      // API: POST /me/freelancer { experience }
      $("#ob-go", el).addEventListener("click", function () {
        const u = S().user;
        const first = !u.isFreelancer;
        u.isFreelancer = true; u.experience = val;
        if (first) NK.seedSeller();
        NK.save();
        NK.toast("Готово! Теперь вы фрилансер");
        go("/home", true);
      });
    },
  }), { auth: true });

  /* ---------- Главная ---------- */
  route("/home", () => {
    const st = S(), logged = NK.isLogged(), u = st.user;
    const all = NK.services().filter((s) => !s.mine);
    const current = logged ? st.orders.filter((o) => o.buyer === "me" && (o.status === "active" || o.status === "delivered")) : [];
    const recent = (st.recent || []).map(NK.svc).filter(Boolean).slice(0, 10);
    const liked = logged ? st.favs.map(NK.svc).filter(Boolean).slice(0, 10) : [];
    const popular = all.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 10);
    const newN = logged ? st.notifs.filter((n) => !n.read).length : 0;
    return {
      title: "Главная",
      html: '<div class="home-head"><a class="search" href="#/search" aria-label="Поиск">' + I("search") + '<span class="input" style="display:flex;align-items:center;color:var(--soft)">Поиск по задачам и специалистам</span></a>' +
        (logged ? '<a class="icon-btn" href="#/notifs" aria-label="Уведомления">' + I("bell") + (newN ? '<span class="dot"></span>' : "") + "</a>" : '<a class="btn btn-dark btn-sm" href="#/welcome">Войти</a>') + "</div>" +
        (logged && u.isFreelancer && !u.about ? '<a class="banner" href="seller-profile.html" target="_blank" rel="noopener">' + I("user") + '<span class="grow"><b>Дополните информацию</b><span>Сделайте это в браузерной версии</span></span>' + I("right", "ic-sm") + "</a>" : "") +
        '<section class="sec"><div class="sec-head"><h2 class="h2">Рекомендованные категории</h2></div><div class="hscroll cats">' +
        D.spheres.map((c) => '<a class="cat" style="--c:' + c.color + '" href="#/search?cat=' + c.cat + (c.sub ? "&sub=" + encodeURIComponent(c.sub) : "") + '"><b>' + esc(c.name) + '</b><img src="' + c.img + '" alt="" loading="lazy"></a>').join("") + "</div></section>" +
        (current.length ? '<section class="sec"><div class="sec-head"><h2 class="h2">Текущие заказы</h2><a class="link" href="#/orders">Смотреть все</a></div><div class="list">' + current.slice(0, 2).map(ordCard).join("") + "</div></section>" : "") +
        (recent.length ? hsec("Недавно просмотренное", recent) : "") +
        (liked.length ? hsec("Недавно понравившееся", liked, "#/favs") : "") +
        hsec(recent.length || liked.length ? "Популярные услуги" : "Популярные услуги", popular, "#/search") +
        (!logged ? '<div class="banner" style="margin-top:26px">' + I("sparkle") + '<span class="grow"><b>Сохраняйте и заказывайте</b><span>Войдите, чтобы оформлять заказы и писать фрилансерам</span></span><a class="btn btn-dark btn-sm" href="#/welcome">Войти</a></div>' : ""),
    };
  }, { tab: "home" });

  /* ---------- Поиск ---------- */
  const SORTS = { rec: "Рекомендуемые", rating: "Высокий рейтинг", cheap: "Сначала дешевле", exp: "Сначала дороже" };
  route("/search", (p, q) => {
    const text = (q.get("q") || "").trim(), cat = q.get("cat") || "", sub = q.get("sub") || "", sort = q.get("sort") || "rec";
    let list = NK.services().filter((s) => !s.mine);
    if (cat) list = list.filter((s) => s.cat === cat);
    if (sub) list = list.filter((s) => s.sub === sub);
    if (text) {
      const t = text.toLowerCase();
      list = list.filter((s) => (s.title + " " + s.sub + " " + ((NK.fl(s.fl) || {}).name || "") + " " + (s.tags || []).join(" ") + " " + ((NK.cat(s.cat) || {}).name || "")).toLowerCase().includes(t));
    }
    const price = (s) => s.packages[0].price;
    if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sort === "cheap") list.sort((a, b) => price(a) - price(b));
    if (sort === "exp") list.sort((a, b) => price(b) - price(a));
    const c = NK.cat(cat);
    const cats = [["", "Все"]].concat(D.categories.filter((x) => x.slug !== "popular").map((x) => [x.slug, x.name]));
    return {
      title: "Поиск",
      html: '<div class="search-head"><div class="row"><button class="icon-btn" data-back="/home" aria-label="Назад">' + I("arrowL") + '</button><form class="search" id="sf" role="search">' + I("search") +
        '<input class="input" type="search" name="q" value="' + esc(text) + '" placeholder="Поиск по задачам и специалистам" enterkeyhint="search" autocomplete="off" aria-label="Поиск"></form></div>' +
        '<div class="chips">' + cats.map((x) => '<button class="pill' + (x[0] === cat ? " is-active" : "") + '" data-cat="' + x[0] + '">' + esc(x[1]) + "</button>").join("") + "</div>" +
        (c && c.subs ? '<div class="chips" style="margin-top:8px">' + c.subs.map((x) => '<button class="pill' + (x === sub ? " is-active" : "") + '" data-sub="' + esc(x) + '" style="height:30px;font-weight:500">' + esc(x) + "</button>").join("") + "</div>" : "") + "</div>" +
        '<div class="res-bar"><span>' + list.length + " " + plural(list.length, ["услуга", "услуги", "услуг"]) + '</span><button id="sort">' + I("sort", "ic-sm") + SORTS[sort] + "</button></div>" +
        (list.length ? '<div class="list">' + list.map((s) => svcCard(s, "svc-row")).join("") + "</div>" : empty("search", "Ничего не нашли", "Попробуйте другой запрос или уберите фильтры.", '<button class="btn btn-dark" id="s-reset">Сбросить фильтры</button>')),
      bind: function (el) {
        const inp = $("input", el);
        const upd = (k, v) => { const n = new URLSearchParams(q); if (v) n.set(k, v); else n.delete(k); if (k === "cat") n.delete("sub"); go("/search" + qs(n), true); };
        let tm = null;
        inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { const pos = inp.selectionStart; upd("q", inp.value.trim()); const ni = $("#sf input"); if (ni) { ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (e) { /* ок */ } } }, 450); });
        $("#sf", el).addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(tm); upd("q", inp.value.trim()); inp.blur(); });
        $$("[data-cat]", el).forEach((b) => b.addEventListener("click", () => upd("cat", b.dataset.cat)));
        $$("[data-sub]", el).forEach((b) => b.addEventListener("click", () => upd("sub", b.dataset.sub === sub ? "" : b.dataset.sub)));
        $("#sort", el).addEventListener("click", () => pick("Сортировка", Object.keys(SORTS).map((k) => [k, SORTS[k]]), sort, (v) => upd("sort", v === "rec" ? "" : v)));
        const rs = $("#s-reset", el); if (rs) rs.addEventListener("click", () => go("/search", true));
        if (!text && !cat && !q.get("keep")) { inp.focus(); }
        const a = $(".pill.is-active", el); if (a && a.dataset.cat) a.scrollIntoView({ inline: "center", block: "nearest" });
      },
    };
  });

  /* ---------- Страница услуги ---------- */
  const REV_BARS = [7, 4, 3, 2, 1];
  route("/svc/:id", (p, q) => {
    const s = NK.svc(p.id); if (!s) return notFound();
    const f = NK.fl(s.fl) || { name: "—" };
    const st = S();
    st.recent = [s.id].concat((st.recent || []).filter((x) => x !== s.id)).slice(0, 12); NK.save();
    const G = NK.coverCount(s);
    const imgs = Array.from({ length: G }, (_, i) => NK.cover(s, i));
    let pi = Math.max(0, s.packages.findIndex((x) => x.key === q.get("pkg")));
    const port = Array.from(new Set(NK.services().filter((x) => x.fl === s.fl).flatMap((x) => [NK.cover(x, 0), NK.cover(x, 1)]))).slice(0, 6);
    const revCount = typeof s.reviews === "number" ? s.reviews : REV_BARS.reduce((a, b) => a + b, 0);
    const mine = s.fl === "me";
    const pkgBody = (k) => {
      const x = s.packages[k];
      return '<div class="pkg-price">' + NK.money(x.price) + '</div><div class="pkg-name">' + esc(x.name) + ": " + esc((s.sub || "").toLowerCase()) + '</div><p class="pkg-text">' + esc(x.desc) + "</p>" +
        '<div class="pkg-meta"><span>' + I("clock", "ic-sm") + x.days + " " + plural(x.days, ["день", "дня", "дней"]) + " работы</span><span>" + I("check", "ic-sm") + (x.revisions >= 99 ? "Безлимит правок" : x.revisions + " " + plural(x.revisions, ["правка", "правки", "правок"])) + "</span></div>" +
        '<button class="pkg-inc" aria-expanded="false">Включено в заказ ' + I("down", "ic-xs") + '</button><ul class="pkg-feats" hidden>' + x.features.map((ft) => "<li>" + I("check") + esc(ft) + "</li>").join("") + "</ul>" +
        (mine ? '<a class="btn btn-light btn-block" href="service-new.html?id=' + s.id + '" target="_blank" rel="noopener">Редактировать в браузере</a>' : '<button class="btn btn-dark btn-block" id="buy"><span class="grow"></span>Продолжить<span class="grow"></span>' + I("right", "ic-sm") + "</button>");
    };
    const revHTML = (list) => list.map((r) => '<article class="rev"><div class="rev-head">' + av({ name: r.author, color: r.color }, 32) + '<div class="grow"><b>' + esc(r.author) + '</b><span class="tiny muted">' + esc(r.country) + '</span></div><div style="text-align:right">' + NK.starsHTML(r.stars) + '<div class="tiny muted">' + esc(r.when) + "</div></div></div>" +
      "<p>" + esc(r.text) + '</p><div class="rev-meta"><div><b>' + esc(r.price) + "</b>Цена</div><div><b>" + esc(r.duration) + "</b>Продолжительность</div></div></article>").join("");
    let revSort = "useful", revShown = 2;
    const sortedRevs = () => { const l = D.reviews.slice(); if (revSort === "high") l.sort((a, b) => b.stars - a.stars); if (revSort === "low") l.sort((a, b) => a.stars - b.stars); if (revSort === "new") l.reverse(); return l; };
    return {
      title: s.title,
      html: top("", { back: "/home", right: '<button class="icon-btn" id="share" aria-label="Поделиться">' + I("share") + "</button>" + favBtn(s.id, "icon-btn") + '<button class="icon-btn" id="more" aria-label="Ещё">' + I("more") + "</button>" }) +
        '<div class="gal"><div class="gal-track" id="gt">' + imgs.map((u, i) => '<img src="' + u + '" alt="Пример работы ' + (i + 1) + '"' + (i ? ' loading="lazy"' : "") + ">").join("") + "</div>" +
        '<span class="gal-count" id="gc">1 из ' + G + "</span>" + (G > 1 ? '<button class="gal-next" id="gn" aria-label="Следующее фото">' + I("right", "ic-sm") + "</button>" : "") + "</div>" +
        (G > 1 ? '<div class="gal-thumbs">' + imgs.map((u, i) => '<button class="' + (i ? "" : "is-on") + '" data-g="' + i + '" aria-label="Фото ' + (i + 1) + '"><img src="' + u + '" alt=""></button>').join("") + "</div>" : "") +
        '<h1 class="svc-h1">' + esc(s.title) + '</h1><p class="svc-desc is-clamped" id="desc">' + esc(s.description || "") + '</p><button class="more-btn" id="desc-more">Подробнее</button>' +
        '<a class="seller" href="#/fl/' + esc(s.fl) + '">' + av(f, 46) + '<span class="grow"><b>' + esc(f.name) + "</b>" + stars(f.rating || s.rating, (f.reviews || s.reviews || 0) + " " + plural(+f.reviews || 5, ["отзыв", "отзыва", "отзывов"])) + "</span>" + I("right", "ic-sm") + "</a>" +
        '<div class="pkg"><div class="pkg-tabs" role="tablist">' + s.packages.map((x, i) => '<button role="tab" class="' + (i === pi ? "is-on" : "") + '" data-pkg="' + i + '">' + esc(x.name) + "</button>").join("") + '</div><div class="pkg-body" id="pkgb">' + pkgBody(pi) + "</div></div>" +
        (mine ? "" : '<div class="pad" style="margin-top:12px"><button class="btn btn-line btn-block" id="contact">' + I("message", "ic-sm") + "Написать фрилансеру</button></div>") +
        (port.length ? '<section class="sec"><div class="sec-head"><h2 class="h2">Портфолио</h2><a class="link" href="#/fl/' + esc(s.fl) + '">Все</a></div><div class="hscroll port">' + port.map((u) => '<img src="' + u + '" alt="" loading="lazy">').join("") + "</div></section>" : "") +
        '<section class="sec"><div class="sec-head"><h2 class="h2">Отзывы</h2></div>' +
        (s.reviews ? '<div class="rev-sum">' + NK.starsHTML(s.rating) + "<span>" + esc(s.reviews) + " " + plural(revCount, ["отзыв", "отзыва", "отзывов"]) + "</span></div>" +
          '<div class="rev-bars">' + REV_BARS.map((n, i) => '<div class="rev-bar"><span>' + (5 - i) + "★</span><i><b style=\"width:" + Math.round((n / REV_BARS[0]) * 76) + '%"></b></i><span>(' + n + ")</span></div>").join("") + "</div>" +
          '<button class="sort-btn" id="rsort">' + I("sort", "ic-xs") + 'Сортировка</button><div id="revs">' + revHTML(sortedRevs().slice(0, revShown)) + "</div>" +
          '<div style="text-align:center;margin-top:14px"><button class="pill" id="rmore">Ещё отзывы</button></div>'
          : '<p class="text-block muted">У этой услуги пока нет отзывов.</p>') + "</section>",
      bind: function (el) {
        // галерея
        const tr = $("#gt", el), gc = $("#gc", el);
        const idx = () => Math.round(tr.scrollLeft / tr.clientWidth);
        tr.addEventListener("scroll", () => { const i = idx(); gc.textContent = i + 1 + " из " + G; $$("[data-g]", el).forEach((b, k) => b.classList.toggle("is-on", k === i)); }, { passive: true });
        const gn = $("#gn", el); if (gn) gn.addEventListener("click", () => { const i = (idx() + 1) % G; tr.scrollTo({ left: i * tr.clientWidth, behavior: "smooth" }); });
        $$("[data-g]", el).forEach((b) => b.addEventListener("click", () => tr.scrollTo({ left: +b.dataset.g * tr.clientWidth, behavior: "smooth" })));
        // описание
        const desc = $("#desc", el), dm = $("#desc-more", el);
        if (desc.scrollHeight <= desc.clientHeight + 2) dm.hidden = true;
        dm.addEventListener("click", () => { const c = desc.classList.toggle("is-clamped"); dm.textContent = c ? "Подробнее" : "Свернуть"; });
        // пакеты
        const bindPkg = () => {
          const inc = $(".pkg-inc", el);
          inc.addEventListener("click", () => { const open = inc.getAttribute("aria-expanded") !== "true"; inc.setAttribute("aria-expanded", String(open)); $(".pkg-feats", el).hidden = !open; });
          const b = $("#buy", el);
          if (b) b.addEventListener("click", () => { const url = "/checkout/" + s.id + "?pkg=" + s.packages[pi].key; if (!NK.isLogged()) { NK.toast("Войдите, чтобы оформить заказ"); go("/welcome?next=" + encodeURIComponent(url)); return; } go(url); });
        };
        bindPkg();
        $$("[data-pkg]", el).forEach((b) => b.addEventListener("click", () => { pi = +b.dataset.pkg; $$("[data-pkg]", el).forEach((x) => x.classList.toggle("is-on", x === b)); $("#pkgb", el).innerHTML = pkgBody(pi); bindPkg(); }));
        const ct = $("#contact", el); if (ct) ct.addEventListener("click", () => openChat(s.fl, s.sub));
        $("#share", el).addEventListener("click", NK.share);
        $("#more", el).addEventListener("click", () => pick("Услуга", [["col", "Добавить в подборку", "grid"], ["fl", "Профиль фрилансера", "user"], ["share", "Поделиться", "share"], ["report", "Пожаловаться", "flag", "danger"]], null, function (v) {
          if (v === "col") addToCollection(s.id);
          if (v === "fl") go("/fl/" + s.fl);
          if (v === "share") NK.share();
          if (v === "report") promptSheet("Пожаловаться", "Что не так с услугой?", "", () => NK.toast("Спасибо! Модераторы проверят услугу"), { area: true, ok: "Отправить", ph: "Опишите проблему" });
        }));
        // отзывы
        const rs = $("#rsort", el);
        if (rs) {
          const redraw = () => { $("#revs", el).innerHTML = revHTML(sortedRevs().slice(0, revShown)); $("#rmore", el).hidden = revShown >= D.reviews.length; };
          rs.addEventListener("click", () => pick("Сортировка отзывов", [["useful", "Сначала полезные"], ["new", "Сначала новые"], ["high", "Высокая оценка"], ["low", "Низкая оценка"]], revSort, (v) => { revSort = v; redraw(); }));
          $("#rmore", el).addEventListener("click", () => { revShown += 2; redraw(); });
        }
      },
    };
  });

  /* ---------- Профиль фрилансера ---------- */
  route("/fl/:id", (p) => {
    const f = NK.fl(p.id); if (!f) return notFound();
    const list = NK.services().filter((s) => s.fl === p.id);
    const me = p.id === "me";
    return {
      title: f.name,
      html: top("", { back: "/home", right: '<button class="icon-btn" id="share" aria-label="Поделиться">' + I("share") + "</button>" }) +
        '<div class="fl-hero">' + av(f, 88) + '<h1 class="h1">' + esc(f.name) + "</h1><p>" + esc(f.title || "Фрилансер") + '</p><div style="margin-top:6px">' + stars(f.rating, f.reviews ? f.reviews + " " + plural(f.reviews, ["отзыв", "отзыва", "отзывов"]) : "") + "</div>" +
        (f.level && f.level !== "Новичок" ? '<span class="lvl">' + I(f.level === "Топ" ? "star" : "check", "ic-xs") + esc(f.level) + "</span>" : "") + "</div>" +
        (me ? "" : '<div class="pad btn-row" style="margin-top:18px"><button class="btn btn-dark" id="msg">' + I("message", "ic-sm") + 'Написать</button><button class="btn btn-light" id="save">' + I("heart", "ic-sm") + "Сохранить</button></div>") +
        '<div class="fl-facts"><div>Страна<b>' + esc(f.country || "—") + "</b></div><div>На платформе с<b>" + esc(f.since || "2026") + "</b></div><div>Отвечает за<b>" + esc(f.response || "—") + "</b></div><div>Был в сети<b>" + esc(f.lastSeen || "—") + "</b></div></div>" +
        (f.about ? '<section class="sec"><div class="sec-head"><h2 class="h2">О себе</h2></div><p class="text-block">' + esc(f.about) + "</p></section>" : "") +
        (f.skills && f.skills.length ? '<section class="sec"><div class="sec-head"><h2 class="h2">Навыки</h2></div><div class="tags">' + f.skills.map((x) => "<span>" + esc(x) + "</span>").join("") + "</div></section>" : "") +
        '<section class="sec"><div class="sec-head"><h2 class="h2">Услуги</h2><span class="small muted">' + list.length + "</span></div>" + (list.length ? '<div class="list">' + list.map((s) => svcCard(s, "svc-row")).join("") + "</div>" : '<p class="text-block muted">Пока нет опубликованных услуг.</p>') + "</section>",
      bind: function (el) {
        $("#share", el).addEventListener("click", NK.share);
        const m = $("#msg", el); if (m) m.addEventListener("click", () => openChat(f.id, f.title));
        const sv = $("#save", el);
        if (sv) {
          const paint = () => { const on = NK.isLogged() && (S().favFl || []).includes(f.id); sv.classList.toggle("btn-dark", on); sv.classList.toggle("btn-light", !on); sv.lastChild.textContent = on ? "Сохранён" : "Сохранить"; };
          paint();
          sv.addEventListener("click", () => { if (!NK.isLogged()) { needAuth("Войдите, чтобы сохранять фрилансеров"); return; } const st = S(); st.favFl = st.favFl || []; const on = !st.favFl.includes(f.id); st.favFl = on ? [f.id].concat(st.favFl) : st.favFl.filter((x) => x !== f.id); NK.save(); paint(); NK.toast(on ? "Фрилансер сохранён" : "Удалён из сохранённых"); });
        }
      },
    };
  });

  /* ---------- Детали заказа и оплата ---------- */
  route("/checkout/:id", (p, q) => {
    const s = NK.svc(p.id); if (!s) return notFound();
    const f = NK.fl(s.fl) || { name: "—" };
    let pk = s.packages.find((x) => x.key === q.get("pkg")) || s.packages[0];
    let method = "card";
    const sum = () => '<div class="co-row"><span>Пакет «' + esc(pk.name) + "»</span><b>" + NK.money(pk.price) + '</b></div><div class="co-row"><span>Сервисный сбор</span><span>' + NK.money(NK.fee(pk.price)) + '</span></div><div class="co-row"><span>Срок выполнения</span><span>' + pk.days + " " + plural(pk.days, ["день", "дня", "дней"]) + "</span></div>";
    return {
      title: "Детали заказа",
      html: top("Детали заказа", { back: "/svc/" + s.id }) +
        '<div class="gal"><div class="gal-track"><img src="' + NK.cover(s, 0) + '" alt=""></div></div>' +
        '<h1 class="svc-h1">' + esc(s.title) + '</h1><div class="seller">' + av(f, 40) + '<span class="grow"><b>' + esc(f.name) + "</b>" + stars(f.rating, f.reviews ? f.reviews + " " + plural(f.reviews, ["отзыв", "отзыва", "отзывов"]) : "") + "</span></div>" +
        '<div class="pkg" style="margin-top:18px"><div class="pkg-tabs">' + s.packages.map((x) => '<button class="' + (x.key === pk.key ? "is-on" : "") + '" data-k="' + x.key + '">' + esc(x.name) + '</button>').join("") + '</div><div class="pkg-body" id="sum" style="padding-top:6px;padding-bottom:6px">' + sum() + "</div></div>" +
        '<section class="sec pad"><h2 class="h3">Требования к заказу</h2><div class="field" style="margin-top:10px"><textarea class="textarea" id="brief" placeholder="Опишите задачу — исполнитель увидит это сразу после оплаты"></textarea></div></section>' +
        '<section class="sec pad"><h2 class="h3" style="margin-bottom:10px">Способ оплаты</h2>' +
        '<button class="pay-opt is-on" data-m="card"><span class="radio"></span><span class="grow">Банковская карта<small>Visa, Mastercard, МИР — данные вводятся в окне платёжной системы</small></span>' + I("card", "ic-sm") + "</button>" +
        '<button class="pay-opt" data-m="sbp"><span class="radio"></span><span class="grow">СБП<small>Оплата по QR-коду через приложение банка</small></span>' + I("grid", "ic-sm") + "</button></section>" +
        '<div class="pay-bar" style="margin-top:24px"><div class="co-total" style="margin:0 0 12px;padding:0;border:0"><span>Общая цена</span><span id="total">' + NK.money(pk.price + NK.fee(pk.price)) + "</span></div>" +
        '<button class="btn btn-dark btn-block" id="pay">Оплатить</button>' +
        '<p class="legal">Нажимая кнопку, вы соглашаетесь с <a href="#/info/terms">условиями использования</a> и условиями оплаты НИКМАНН. Деньги поступят исполнителю только после того, как вы примете работу.</p>' +
        '<div class="safe">' + I("shield") + "Безопасная и защищённая оплата</div></div>",
      bind: function (el) {
        $$("[data-k]", el).forEach((b) => b.addEventListener("click", () => { pk = s.packages.find((x) => x.key === b.dataset.k); $$("[data-k]", el).forEach((x) => x.classList.toggle("is-on", x === b)); $("#sum", el).innerHTML = sum(); $("#total", el).textContent = NK.money(pk.price + NK.fee(pk.price)); history.replaceState(history.state, "", "#/checkout/" + s.id + "?pkg=" + pk.key); }));
        $$("[data-m]", el).forEach((b) => b.addEventListener("click", () => { method = b.dataset.m; $$("[data-m]", el).forEach((x) => x.classList.toggle("is-on", x === b)); }));
        // API: POST /orders { service_id, package, brief } → { order_id, payment_url } — дальше виджет платёжного провайдера
        $("#pay", el).addEventListener("click", function () {
          this.disabled = true; this.textContent = "Проводим оплату…";
          setTimeout(() => {
            const st = S();
            const o = NK.mkOrder(s.id, pk.key, { buyer: "me", seller: s.fl, status: "active", brief: $("#brief", el).value.trim(), payMethod: method });
            st.orders.unshift(o);
            if (!st.chats.find((c) => c.with === s.fl)) st.chats.unshift({ id: uid("c"), with: s.fl, topic: s.sub, unread: 0, msgs: [] });
            NK.notify("Заказ " + o.id + " оплачен. Исполнитель уже получил уведомление.", "order.html?id=" + o.id);
            NK.save();
            go("/paid/" + o.id, true);
          }, 1200);
        });
      },
    };
  }, { auth: true });

  route("/paid/:id", (p) => {
    const o = S().orders.find((x) => x.id === p.id); if (!o) return notFound();
    const f = NK.fl(o.seller) || { name: "Исполнитель" };
    return {
      title: "Заказ оплачен",
      full: true,
      html: '<div class="ok-screen"><span class="ok-ic">' + I("check") + '</span><h1 class="h1">Заказ оплачен</h1><p>Номер заказа ' + esc(o.id) + ". " + esc(f.name) + " уже получил уведомление и скоро приступит к работе.</p>" +
        '<div class="btns"><a class="btn btn-dark btn-block" href="#/order/' + o.id + '" data-replace>Открыть заказ</a><button class="btn btn-light btn-block" id="msg">Написать исполнителю</button><a class="btn btn-line btn-block" href="#/home" data-replace>На главную</a></div></div>',
      bind: (el) => $("#msg", el).addEventListener("click", () => openChat(o.seller, o.title)),
    };
  }, { auth: true });

  /* ---------- Заказы ---------- */
  const OF = { all: "Все", active: "В процессе", delivered: "Сданные", done: "Завершённые", cancel: "Отменённые" };
  route("/orders", (p, q) => {
    const st = S(), u = st.user;
    const side = q.get("side") === "sell" && u.isFreelancer ? "sell" : "buy";
    const f = OF[q.get("f")] ? q.get("f") : "all";
    const srt = q.get("sort") || "new";
    let list = st.orders.filter((o) => (side === "sell" ? o.seller === "me" : o.buyer === "me"));
    if (f !== "all") list = list.filter((o) => o.status === f);
    list.sort(srt === "due" ? (a, b) => a.due - b.due : srt === "price" ? (a, b) => b.price - a.price : (a, b) => b.created - a.created);
    const link = (k, v) => { const n = new URLSearchParams(q); if (v) n.set(k, v); else n.delete(k); return "#/orders" + qs(n); };
    return {
      title: "Заказы",
      html: top("Заказы", { noBack: true }) +
        (u.isFreelancer ? '<div class="seg"><a href="' + link("side", "") + '" data-replace class="' + (side === "buy" ? "is-on" : "") + '">Покупки</a><a href="' + link("side", "sell") + '" data-replace class="' + (side === "sell" ? "is-on" : "") + '">Продажи</a></div>' : "") +
        '<div class="res-bar" style="padding-top:0"><button id="of">' + esc(OF[f]) + " " + I("down", "ic-xs") + '</button><button class="icon-btn" id="os" aria-label="Сортировка" style="width:34px;height:34px">' + I("filter", "ic-sm") + "</button></div>" +
        (list.length ? '<div class="list" style="gap:12px">' + list.map(ordCard).join("") + "</div>"
          : empty("bag", f === "all" ? "Заказов пока нет" : "Нет заказов с таким статусом", side === "buy" ? "Найдите услугу и оформите первый заказ — он появится здесь." : "Когда клиент купит вашу услугу, заказ появится здесь.", side === "buy" ? '<a class="btn btn-dark" href="#/search">Найти услугу</a>' : "")),
      bind: function (el) {
        $("#of", el).addEventListener("click", () => pick("Статус заказа", Object.keys(OF).map((k) => [k, OF[k]]), f, (v) => go(link("f", v === "all" ? "" : v).slice(1), true)));
        $("#os", el).addEventListener("click", () => pick("Сортировка", [["new", "Сначала новые"], ["due", "По сроку сдачи"], ["price", "Сначала дороже"]], srt, (v) => go(link("sort", v === "new" ? "" : v).slice(1), true)));
      },
    };
  }, { auth: true, tab: "orders" });

  route("/order/:id", (p) => {
    const st = S();
    const o = st.orders.find((x) => x.id === p.id); if (!o) return notFound();
    const s = NK.svc(o.svc);
    const sell = o.seller === "me";
    const peer = orderPeer(o);
    const lvl = { active: 2, delivered: 3, done: 4, cancel: 1 }[o.status];
    const text = {
      active: sell ? "Сдайте работу до " + dateRu(o.due) + ". Клиент получит уведомление." : "Исполнитель работает над заказом. Срок — до " + dateRu(o.due) + ".",
      delivered: sell ? "Работа сдана. Ждём, пока клиент её проверит." : "Исполнитель сдал работу. Проверьте результат и примите заказ — только после этого деньги поступят исполнителю.",
      done: "Заказ завершён. " + (o.review ? "Спасибо за отзыв!" : sell ? "" : "Оцените работу — это поможет другим клиентам."),
      cancel: "Заказ отменён. Деньги вернутся на карту в течение 5 рабочих дней.",
    }[o.status];
    let actions = "";
    if (!sell && o.status === "active") actions = '<button class="btn btn-dark btn-block" data-a="chat">' + I("message", "ic-sm") + 'Написать исполнителю</button><button class="btn btn-line btn-block" data-a="cancel">Отменить заказ</button>';
    if (!sell && o.status === "delivered") actions = '<button class="btn btn-dark btn-block" data-a="accept">Принять работу</button>' + (o.revisionsLeft > 0 ? '<button class="btn btn-line btn-block" data-a="revise">Запросить правки · осталось ' + (o.revisionsLeft >= 99 ? "∞" : o.revisionsLeft) + "</button>" : "") + '<button class="btn btn-light btn-block" data-a="chat">Написать исполнителю</button>';
    if (!sell && o.status === "done") actions = (o.review ? "" : '<button class="btn btn-dark btn-block" data-a="review">Оставить отзыв</button>') + (s ? '<a class="btn btn-line btn-block" href="#/svc/' + s.id + '">Заказать снова</a>' : "");
    if (!sell && o.status === "cancel" && s) actions = '<a class="btn btn-dark btn-block" href="#/svc/' + s.id + '">Открыть услугу</a>';
    if (sell && o.status === "active") actions = '<button class="btn btn-dark btn-block" data-a="deliver">' + I("upload", "ic-sm") + 'Сдать работу</button><button class="btn btn-line btn-block" data-a="chat">Написать клиенту</button>';
    if (sell && o.status !== "active") actions = '<button class="btn btn-line btn-block" data-a="chat">Написать клиенту</button>';
    return {
      title: "Заказ " + o.id,
      html: top("Заказ " + o.id, { back: "/orders" }) +
        '<div class="pad" style="margin-top:6px">' + ordCard(o).replace('<a class="ord"', '<div class="ord"').replace(/<\/a>$/, "</div>") + "</div>" +
        (o.status === "cancel" ? "" : '<div class="steps">' + ["Оплачен", "В работе", "Сдан", "Принят"].map((x, i) => '<div class="step' + (i < lvl ? " done" : "") + '"><i></i>' + x + "</div>").join("") + "</div>") +
        '<div class="box"><b>' + esc(ST[o.status][0]) + "</b><p>" + esc(text) + "</p></div>" +
        (actions ? '<div class="pad" style="display:flex;flex-direction:column;gap:10px;margin-top:16px">' + actions + "</div>" : "") +
        (o.files && o.files.length ? '<section class="sec pad"><h2 class="h3">Файлы</h2>' + o.files.map((x) => '<div class="file-row">' + I("file", "ic-sm") + '<span class="grow">' + esc(x.name) + '<span class="tiny muted" style="display:block">' + esc(x.size || "") + '</span></span><button class="icon-btn" data-dl="' + esc(x.name) + '" aria-label="Скачать">' + I("download", "ic-sm") + "</button></div>").join("") + "</section>" : "") +
        '<section class="sec pad"><h2 class="h3">Детали</h2><div style="margin-top:4px"><div class="co-row"><span>' + (sell ? "Клиент" : "Исполнитель") + "</span><b>" + esc(peer.name) + '</b></div><div class="co-row"><span>Пакет</span><span>' + esc(o.pkgName) + '</span></div><div class="co-row"><span>Стоимость</span><span>' + NK.money(o.price) + "</span></div>" +
        (sell ? "" : '<div class="co-row"><span>Сервисный сбор</span><span>' + NK.money(o.fee) + "</span></div>") + '<div class="co-row"><span>Оформлен</span><span>' + dateRu(o.created) + '</span></div><div class="co-row"><span>Срок сдачи</span><span>' + dateRu(o.due) + "</span></div></div></section>" +
        (o.brief ? '<section class="sec pad"><h2 class="h3">Требования</h2><p class="small" style="margin-top:8px">' + esc(o.brief) + "</p></section>" : "") +
        (o.review ? '<section class="sec pad"><h2 class="h3">Ваш отзыв</h2><div style="margin-top:8px">' + NK.starsHTML(o.review.stars) + '</div><p class="small" style="margin-top:6px">' + esc(o.review.text || "") + "</p></section>" : "") +
        '<section class="sec"><div class="sec-head"><h2 class="h3">История</h2></div><ul class="tl">' + o.history.slice().reverse().map((h) => "<li>" + esc(h.text) + "<span>" + dateRu(h.t) + ", " + timeRu(h.t) + "</span></li>").join("") + "</ul></section>",
      bind: function (el) {
        const save = (status, note, extra) => { o.status = status; o.history.push({ t: Date.now(), text: note }); Object.assign(o, extra || {}); NK.save(); refresh(); };
        $$("[data-dl]", el).forEach((b) => b.addEventListener("click", () => NK.toast("Файл «" + b.dataset.dl + "» скачается после подключения хранилища")));
        // API: PATCH /orders/:id { status } · POST /orders/:id/review
        const A = {
          chat: () => (sell ? openChatByName(peer.name, peer.color, o.title) : openChat(o.seller, o.title)),
          cancel: () => confirmSheet("Отменить заказ?", "Деньги вернутся на карту в течение 5 рабочих дней. Исполнитель получит уведомление.", "Отменить заказ", () => { save("cancel", "Заказ отменён клиентом"); NK.toast("Заказ отменён"); }, true),
          accept: () => confirmSheet("Принять работу?", "Деньги поступят исполнителю. Если что-то не так — лучше запросить правки.", "Принять", () => { save("done", "Работа принята", { doneAt: Date.now() }); NK.toast("Заказ завершён"); setTimeout(A.review, 350); }),
          revise: () => promptSheet("Запросить правки", "Что нужно изменить?", "", (v) => { save("active", "Запрошены правки: " + v.slice(0, 80), { revisionsLeft: o.revisionsLeft >= 99 ? 99 : o.revisionsLeft - 1, due: Date.now() + 2 * DAY }); NK.toast("Запрос отправлен исполнителю"); }, { area: true, ok: "Отправить", ph: "Например: сделать логотип чуть крупнее и добавить тёмную версию" }),
          deliver: () => promptSheet("Сдать работу", "Комментарий для клиента", "", (v) => { o.files = (o.files || []).concat([{ name: "result_v" + ((o.files || []).length + 1) + ".zip", size: "6,4 МБ" }]); save("delivered", "Работа сдана" + (v ? ": " + v.slice(0, 60) : "")); NK.toast("Работа отправлена клиенту"); }, { area: true, ok: "Сдать работу", optional: true, ph: "Что сделано, как пользоваться файлами" }),
          review: () => {
            let val = 5;
            sheet('<div class="sheet-title">Оцените работу</div><p class="sheet-text">' + esc(peer.name) + ' · «' + esc(o.title.slice(0, 50)) + '»</p><div class="stars-pick">' + [1, 2, 3, 4, 5].map((n) => '<button class="is-on" data-st="' + n + '" aria-label="' + n + '">' + I("star") + "</button>").join("") + '</div><textarea class="textarea" id="rv" placeholder="Расскажите, как прошла работа"></textarea><button class="btn btn-dark btn-block" id="rv-ok">Отправить отзыв</button>',
              function (sh, close) {
                $$("[data-st]", sh).forEach((b) => b.addEventListener("click", () => { val = +b.dataset.st; $$("[data-st]", sh).forEach((x) => x.classList.toggle("is-on", +x.dataset.st <= val)); }));
                $("#rv-ok", sh).addEventListener("click", () => { close(); o.review = { stars: val, text: $("#rv", sh).value.trim() }; o.history.push({ t: Date.now(), text: "Вы оставили отзыв: " + val + "★" }); NK.save(); refresh(); NK.toast("Спасибо за отзыв!"); });
              });
          },
        };
        $$("[data-a]", el).forEach((b) => b.addEventListener("click", () => A[b.dataset.a]()));
      },
    };
  }, { auth: true });

  /* ---------- Чаты ---------- */
  const lastMsg = (c) => c.msgs[c.msgs.length - 1];
  route("/chats", (p, q) => {
    const st = S();
    const f = q.get("f") || "all";
    const t = (q.get("q") || "").toLowerCase();
    let list = st.chats.slice();
    if (f === "unread") list = list.filter((c) => c.unread);
    if (t) list = list.filter((c) => { const pr = NK.chatPeer(c); return (pr.name + " " + c.topic + " " + c.msgs.map((m) => m.text || m.file || "").join(" ")).toLowerCase().includes(t); });
    list.sort((a, b) => ((lastMsg(b) || {}).t || 0) - ((lastMsg(a) || {}).t || 0));
    const link = (k, v) => { const n = new URLSearchParams(q); if (v) n.set(k, v); else n.delete(k); return "#/chats" + qs(n); };
    const unreadN = st.chats.filter((c) => c.unread).length;
    return {
      title: "Чат",
      html: top("Чат", { noBack: true }) +
        '<div class="pad"><form class="search" id="cf" role="search">' + I("search") + '<input class="input" type="search" value="' + esc(q.get("q") || "") + '" placeholder="Поиск по задачам и специалистам" aria-label="Поиск по чатам"></form></div>' +
        '<div class="chips" style="margin:12px 0 6px"><a class="pill' + (f === "all" ? " is-active" : "") + '" href="' + link("f", "") + '" data-replace>Все</a><a class="pill' + (f === "unread" ? " is-active" : "") + '" href="' + link("f", "unread") + '" data-replace>Непрочитанные' + (unreadN ? " · " + unreadN : "") + "</a></div>" +
        (list.length ? list.map(function (c) {
          const pr = NK.chatPeer(c);
          const m = lastMsg(c);
          const svc = c.with ? NK.services().find((x) => x.fl === c.with) : null;
          return '<a class="chat-row' + (c.unread ? " is-unread" : "") + '" href="#/chat/' + c.id + '"><span class="chat-thumb">' + (svc ? '<img src="' + NK.cover(svc, 0) + '" alt="">' + av(pr, 22) : av(pr, 52)) + "</span>" +
            '<span class="chat-main"><span class="chat-top"><b>' + esc(pr.name) + "</b><time>" + (m ? ago(m.t) : "") + '</time></span><span class="chat-topic" style="display:block">' + esc(c.topic || "") + "</span>" +
            '<span class="chat-last"><span>' + (m ? (m.from === "me" ? "Вы: " : "") + esc(m.text || "📎 " + (m.file || "")) : "Начните переписку") + "</span>" + (c.unread ? '<span class="unread">' + c.unread + "</span>" : "") + "</span></span></a>";
        }).join("") : empty("mail", t || f !== "all" ? "Ничего не найдено" : "Сообщений пока нет", t || f !== "all" ? "" : "Напишите фрилансеру со страницы услуги — переписка появится здесь.", t || f !== "all" ? "" : '<a class="btn btn-dark" href="#/search">Найти фрилансера</a>')),
      bind: function (el) {
        const inp = $("#cf input", el);
        let tm = null;
        const upd = () => { const n = new URLSearchParams(q); if (inp.value.trim()) n.set("q", inp.value.trim()); else n.delete("q"); go("/chats" + qs(n), true); const ni = $("#cf input"); if (ni && document.activeElement !== ni) { ni.focus(); const l = ni.value.length; try { ni.setSelectionRange(l, l); } catch (e) { /* ок */ } } };
        inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(upd, 400); });
        $("#cf", el).addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(tm); upd(); });
      },
    };
  }, { auth: true, tab: "chats" });

  route("/chat/:id", (p) => {
    const st = S();
    const c = st.chats.find((x) => x.id === p.id); if (!c) return notFound();
    if (c.unread) { c.unread = 0; NK.save(); }
    const pr = NK.chatPeer(c);
    const msgsHTML = () => {
      let last = "";
      return c.msgs.map(function (m) {
        const d = new Date(m.t).toDateString();
        const sep = d !== last ? '<div class="day">' + dayLabel(m.t) + "</div>" : ""; last = d;
        const body = (m.quote ? '<div class="tiny" style="opacity:.7;border-left:2px solid currentColor;padding-left:6px;margin-bottom:4px">' + esc(m.quote) + "</div>" : "") + (m.file ? '<div class="msg-file" style="display:flex;align-items:center;gap:6px">' + I("file", "ic-sm") + esc(m.file) + "</div>" : "") + (m.text ? esc(m.text).replace(/\n/g, "<br>") : "");
        return sep + '<div class="msg ' + (m.from === "me" ? "me" : "them") + '">' + body + "<time>" + timeRu(m.t) + "</time></div>";
      }).join("") || '<div class="empty" style="margin-top:auto;margin-bottom:auto">' + I("message") + "<b>Начните переписку</b><p>Опишите задачу, сроки и бюджет — " + esc(pr.name) + " ответит в чате.</p></div>";
    };
    return {
      title: pr.name,
      full: true,
      html: '<div class="conv"><div class="conv-head"><button class="icon-btn" data-back="/chats" aria-label="Назад">' + I("arrowL") + "</button>" +
        (c.with ? '<a class="who" href="#/fl/' + c.with + '">' : '<div class="who">') + av(pr, 38) + "<div style=\"min-width:0\"><b>" + esc(pr.name) + "</b><span>" + esc(c.topic || "") + (pr.lastSeen ? " · " + (pr.lastSeen === "в сети" ? "в сети" : "был(а) " + esc(pr.lastSeen)) : "") + "</span></div>" + (c.with ? "</a>" : "</div>") +
        '<button class="icon-btn" id="cm" aria-label="Ещё">' + I("more") + "</button></div>" +
        '<div class="conv-body" id="cb">' + msgsHTML() + "</div>" +
        '<form class="composer" id="cmp"><button type="button" class="icon-btn" id="att" aria-label="Прикрепить">' + I("plus") + '</button><textarea id="ct" rows="1" placeholder="Сообщение" aria-label="Сообщение"></textarea><button class="send" type="submit" aria-label="Отправить">' + I("send") + "</button></form></div>",
      bind: function (el) {
        const body = $("#cb", el), ta = $("#ct", el);
        const down = () => { body.scrollTop = body.scrollHeight; };
        down();
        const redraw = (typing) => { body.innerHTML = msgsHTML() + (typing ? '<div class="typing"><i></i><i></i><i></i></div>' : ""); down(); };
        // API: POST /chats/:id/messages; ответы — WebSocket
        const send = (msg) => {
          c.msgs.push(Object.assign({ from: "me", t: Date.now() }, msg)); NK.save(); redraw(true);
          NK.fakeReply(c, () => { if (parse().path === "/chat/" + c.id) { c.unread = 0; NK.save(); redraw(false); } });
        };
        ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 110) + "px"; });
        ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); $("#cmp", el).requestSubmit(); } });
        $("#cmp", el).addEventListener("submit", (e) => { e.preventDefault(); const v = ta.value.trim(); if (!v) { ta.focus(); return; } ta.value = ""; ta.style.height = "auto"; send({ text: v }); ta.focus(); });
        $("#att", el).addEventListener("click", () => pick("Прикрепить", [["photo", "Фото или видео", "image"], ["file", "Файл", "file"]], null, (v) => send({ file: v === "photo" ? "IMG_" + Math.floor(1000 + Math.random() * 8999) + ".jpg" : "Бриф.pdf" })));
        $("#cm", el).addEventListener("click", () => pick(pr.name, (c.with ? [["fl", "Профиль фрилансера", "user"]] : []).concat([["clear", "Очистить переписку", "trash", "danger"]]), null, function (v) {
          if (v === "fl") go("/fl/" + c.with);
          if (v === "clear") confirmSheet("Очистить переписку?", "Сообщения удалятся только у вас.", "Очистить", () => { c.msgs = []; NK.save(); redraw(false); }, true);
        }));
      },
    };
  }, { auth: true });

  /* ---------- Профиль (вкладка) ---------- */
  route("/me", () => {
    const st = S(), u = st.user;
    const newN = st.notifs.filter((n) => !n.read).length;
    const row = (href, icon, label, val, ext) => '<a class="menu-row" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + I(icon, "ic-sm") + '<span class="grow">' + label + "</span>" + (val ? '<span class="val">' + val + "</span>" : "") + I("right") + "</a>";
    return {
      title: "Профиль",
      html: '<div class="me-head"><a href="#/settings/profile">' + av(Object.assign({ lastSeen: "в сети" }, u), 52) + '</a><a class="grow" href="#/settings/profile"><b>' + esc(u.name) + "</b><span>@" + esc(u.handle) + (u.isFreelancer ? " · фрилансер" : "") + "</span></a>" +
        '<a class="icon-btn" href="#/notifs" aria-label="Уведомления">' + I("bell") + (newN ? '<span class="dot"></span>' : "") + "</a></div>" +
        '<div class="menu-group"><div class="menu-cap">Общее</div>' + row("#/favs", "heart", "Избранное", st.favs.length || "") + row("#/orders", "bag", "Заказы", st.orders.filter((o) => o.buyer === "me").length || "") + row("#/notifs", "bell", "Уведомления", newN ? newN + " новых" : "") + "</div>" +
        '<div class="menu-group"><div class="menu-cap">Фриланс</div>' + (u.isFreelancer ? row("#/orders?side=sell", "briefcase", "Мои продажи", st.orders.filter((o) => o.seller === "me").length || "") + row("#/fl/me", "user", "Как меня видят клиенты") + row("seller-profile.html", "globe", "Кабинет фрилансера", "в браузере", true) : row("#/onboard", "sparkle", "Стать фрилансером")) + "</div>" +
        '<div class="menu-group"><div class="menu-cap">Настройки</div>' + row("#/settings", "settings", "Параметры") + row("#/account", "user", "Аккаунт") + "</div>" +
        '<div class="menu-group"><div class="menu-cap">Ресурсы</div>' + row("#/support", "help", "Поддержка") + row("#/info/terms", "file", "Условия пользования") + row("index.html", "globe", "Открыть сайт", "", true) + "</div>" +
        '<div class="menu-group"><button class="menu-row danger" id="out">' + I("logout", "ic-sm") + '<span class="grow">Выйти</span></button></div>',
      bind: (el) => $("#out", el).addEventListener("click", () => confirmSheet("Выйти из аккаунта?", "Данные сохранятся — войти можно в любой момент.", "Выйти", NK.logout)),
    };
  }, { auth: true, tab: "me" });

  /* ---------- Подборки (избранное) ---------- */
  function colCard(c) {
    const items = c.svcs.map(NK.svc).filter(Boolean);
    const cells = [0, 1, 2, 3].map((i) => (items[i] ? '<img src="' + NK.cover(items[i], 0) + '" alt="" loading="lazy">' : "<i></i>")).join("");
    return '<a class="col-card" href="#/col/' + c.id + '"><div class="col-grid">' + cells + '</div><div class="col-info"><div><b>' + esc(c.name) + "</b><span>Объявления (" + items.length + ")</span><span>Фрилансеры (" + (c.fls || []).length + ")</span></div>" +
      (c.id === "all" ? "" : '<button class="icon-btn" data-colmenu="' + c.id + '" aria-label="Действия с подборкой" style="margin:-8px -8px -8px 0">' + I("more") + "</button>") + "</div></a>";
  }
  function colMenu(id) {
    const st = S(); const c = st.collections.find((x) => x.id === id); if (!c) return;
    pick(c.name, [["rename", "Переименовать", "edit"], ["delete", "Удалить подборку", "trash", "danger"]], null, function (v) {
      if (v === "rename") promptSheet("Переименовать", "Название подборки", c.name, (name) => { c.name = name; NK.save(); refresh(); });
      if (v === "delete") confirmSheet("Удалить подборку?", "Услуги останутся в избранном.", "Удалить", () => { st.collections = st.collections.filter((x) => x.id !== id); NK.save(); if (parse().path === "/favs") refresh(); else back("/favs"); NK.toast("Подборка удалена"); }, true);
    });
  }
  route("/favs", () => {
    const st = S();
    const all = { id: "all", name: "Все сохранённые", svcs: st.favs, fls: st.favFl || [] };
    return {
      title: "Подборки",
      html: top("Подборки", { back: "/me", right: '<button class="icon-btn" id="newcol" aria-label="Создать подборку">' + I("plus") + "</button>" }) +
        '<div class="list" style="gap:14px;margin-top:6px">' + [all].concat(st.collections).map(colCard).join("") + "</div>",
      bind: function (el) {
        $$("[data-colmenu]", el).forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); colMenu(b.dataset.colmenu); }));
        $("#newcol", el).addEventListener("click", () => promptSheet("Новая подборка", "Название", "", (name) => { st.collections.push({ id: uid("col"), name: name, svcs: [], fls: [] }); NK.save(); refresh(); NK.toast("Подборка создана"); }, { ph: "Например: Ребрендинг кофейни", ok: "Создать" }));
      },
    };
  }, { auth: true });

  route("/col/:id", (p, q) => {
    const st = S();
    const c = p.id === "all" ? { id: "all", name: "Все сохранённые", svcs: st.favs, fls: st.favFl || [] } : st.collections.find((x) => x.id === p.id);
    if (!c) return notFound();
    const srt = q.get("sort") || "new";
    let items = c.svcs.map(NK.svc).filter(Boolean);
    if (srt === "cheap") items.sort((a, b) => a.packages[0].price - b.packages[0].price);
    if (srt === "exp") items.sort((a, b) => b.packages[0].price - a.packages[0].price);
    const fls = (c.fls || []).map(NK.fl).filter(Boolean);
    return {
      title: c.name,
      html: top(c.name, { back: "/favs", right: '<button class="icon-btn" id="cs" aria-label="Сортировка">' + I("filter") + "</button>" + (c.id === "all" ? "" : '<button class="icon-btn" id="cmn" aria-label="Ещё">' + I("more") + "</button>") }) +
        (items.length ? '<div class="list" style="gap:12px;margin-top:6px">' + items.map(function (s) {
          const f = NK.fl(s.fl) || { name: "—" };
          return '<a class="fav-row" href="#/svc/' + s.id + '"><div class="ord-img"><img src="' + NK.cover(s, 0) + '" alt=""></div><div class="ord-body"><div class="ord-top"><span class="ord-by">' + av(f, 16, "sq") + esc(f.name) + "</span>" + favBtn(s.id, "icon-btn") + '</div><div class="ord-price" style="margin-top:0">' + NK.money(s.packages[0].price) + '</div><p class="ord-title" style="white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">' + esc(s.title) + "</p></div></a>";
        }).join("") + "</div>" : empty("heart", "Здесь пока пусто", "Нажимайте ♡ на карточках услуг, чтобы сохранять их.", '<a class="btn btn-dark" href="#/search">Найти услуги</a>')) +
        (fls.length ? '<section class="sec"><div class="sec-head"><h2 class="h2">Фрилансеры</h2></div>' + fls.map((f) => '<a class="chat-row" href="#/fl/' + f.id + '">' + av(f, 46) + '<span class="chat-main"><span class="chat-top"><b>' + esc(f.name) + '</b></span><span class="chat-topic" style="display:block">' + esc(f.title || "") + "</span></span>" + I("right", "ic-sm") + "</a>").join("") + "</section>" : ""),
      bind: function (el) {
        $("#cs", el).addEventListener("click", () => pick("Сортировка", [["new", "Сначала новые"], ["cheap", "Сначала дешевле"], ["exp", "Сначала дороже"]], srt, (v) => go("/col/" + c.id + (v === "new" ? "" : "?sort=" + v), true)));
        const m = $("#cmn", el); if (m) m.addEventListener("click", () => colMenu(c.id));
      },
    };
  }, { auth: true });

  /* ---------- Параметры ---------- */
  const CUR = { USD: "Доллар США ($)", RUB: "Рубль (₽)", EUR: "Евро (€)" };
  const pickCurrency = () => pick("Валюта", Object.keys(CUR).map((k) => [k, CUR[k]]), S().settings.currency || "USD", (v) => { S().settings.currency = v; NK.save(); refresh(); NK.toast("Цены показаны в: " + CUR[v]); });
  route("/settings", () => {
    const st = S();
    const row = (href, icon, label, val) => '<a class="menu-row" href="' + href + '">' + I(icon, "ic-sm") + '<span class="grow">' + label + "</span>" + (val ? '<span class="val">' + val + "</span>" : "") + I("right") + "</a>";
    return {
      title: "Параметры",
      html: top("Параметры", { back: "/me" }) + '<div class="menu-group" style="margin-top:4px">' +
        row("#/settings/profile", "user", "Персональная информация") + row("#/settings/security", "lock", "Безопасность") + row("#/settings/notifs", "bell", "Уведомления") + row("#/settings/verify", "shield", "Верификация", st.user.phone ? "" : "1 шаг") +
        '<button class="menu-row" id="cur">' + I("dollar", "ic-sm") + '<span class="grow">Валюта</span><span class="val">' + (st.settings.currency || "USD") + "</span>" + I("right") + "</button>" +
        '<button class="menu-row" id="lang">' + I("globe", "ic-sm") + '<span class="grow">Язык</span><span class="val">Русский</span>' + I("right") + "</button></div>",
      bind: function (el) {
        $("#cur", el).addEventListener("click", pickCurrency);
        $("#lang", el).addEventListener("click", () => pick("Язык", [["ru", "Русский"], ["en", "English — скоро"]], "ru", (v) => { if (v === "en") NK.toast("Английская версия появится после запуска"); }));
      },
    };
  }, { auth: true });

  function readPhoto(file, cb) {
    const r = new FileReader();
    r.onload = function () {
      const img = new Image();
      img.onload = function () { const c = document.createElement("canvas"); const k = 160 / Math.max(img.width, img.height); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", 0.85)); };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }
  route("/settings/profile", () => {
    const u = S().user;
    const f = (k, label, val) => '<div class="edit-row"><div class="grow"><small>' + label + "</small><span>" + esc(val || "—") + '</span></div><button class="edit-btn" data-ed="' + k + '" aria-label="Изменить: ' + label + '">' + I("edit") + "</button></div>";
    return {
      title: "Профиль",
      html: top("Профиль", { back: "/settings" }) +
        '<div class="me-head" style="padding-top:8px"><label style="position:relative;cursor:pointer">' + av(u, 64) + '<input type="file" accept="image/*" id="ph" hidden><span class="edit-btn" style="position:absolute;right:-4px;bottom:-4px;width:26px;height:26px;border-radius:50%;border:2px solid #fff">' + I("camera") + '</span></label><div class="grow"><b>' + esc(u.name) + "</b><span>@" + esc(u.handle) + "</span></div></div>" +
        '<section class="sec"><div class="menu-cap">Информация</div>' + f("name", "Отображаемое имя", u.name) + f("handle", "Имя пользователя", "@" + u.handle) + f("country", "Страна", u.country) + f("about", "О себе", u.about ? u.about.slice(0, 70) + (u.about.length > 70 ? "…" : "") : "") + "</section>",
      bind: function (el) {
        // API: PATCH /me { name, handle, country, about } · POST /me/photo
        $("#ph", el).addEventListener("change", function () { const file = this.files[0]; if (!file) return; readPhoto(file, (url) => { u.photo = url; NK.save(); refresh(); NK.toast("Фото обновлено"); }); });
        const cfg = {
          name: ["Отображаемое имя", u.name, {}],
          handle: ["Имя пользователя", u.handle, { check: (v) => (/^[a-z0-9_.]{3,20}$/i.test(v.replace(/^@/, "")) ? "" : "Латиница, цифры, точка или _, от 3 до 20 символов") }],
          country: ["Страна", u.country, {}],
          about: ["О себе", u.about, { area: true, optional: true, ph: "Чем вы занимаетесь и чем можете помочь" }],
        };
        $$("[data-ed]", el).forEach((b) => b.addEventListener("click", () => { const k = b.dataset.ed, x = cfg[k]; promptSheet(x[0], x[0], x[1], (v) => { u[k] = k === "handle" ? v.replace(/^@/, "").toLowerCase() : v; NK.save(); refresh(); NK.toast("Сохранено"); }, x[2]); }));
      },
    };
  }, { auth: true });

  route("/settings/security", () => ({
    title: "Безопасность",
    html: top("Безопасность", { back: "/settings" }) +
      '<form class="auth-form pad" id="pw" novalidate style="margin-top:8px"><div class="field"><label for="p0">Текущий пароль</label><input class="input" id="p0" type="password" autocomplete="current-password"></div>' +
      '<div class="field"><label for="p1">Новый пароль</label><input class="input" id="p1" type="password" autocomplete="new-password" placeholder="Минимум 8 символов, буквы и цифры"></div>' +
      '<div class="field"><label for="p2">Повторите пароль</label><input class="input" id="p2" type="password" autocomplete="new-password"><span class="field-err" id="pe"></span></div>' +
      '<button class="btn btn-dark btn-block" type="submit">Сменить пароль</button></form>' +
      '<div class="menu-group" style="margin-top:24px"><button class="menu-row" id="sess">' + I("logout", "ic-sm") + '<span class="grow">Выйти на всех других устройствах</span>' + I("right") + "</button></div>",
    bind: function (el) {
      // API: POST /me/password
      $("#pw", el).addEventListener("submit", function (e) {
        e.preventDefault();
        const p0 = $("#p0", el).value, p1 = $("#p1", el).value, p2 = $("#p2", el).value, pe = $("#pe", el);
        if (!p0) { pe.textContent = "Введите текущий пароль"; return; }
        if (!RULES.every((r) => r[0].test(p1))) { pe.textContent = "Новый пароль: от 8 символов, заглавная и строчная буквы, цифра"; return; }
        if (p1 !== p2) { pe.textContent = "Пароли не совпадают"; return; }
        pe.textContent = ""; this.reset(); NK.toast("Пароль изменён");
      });
      $("#sess", el).addEventListener("click", () => confirmSheet("Завершить другие сеансы?", "На остальных устройствах нужно будет войти заново.", "Завершить", () => NK.toast("Другие сеансы завершены")));
    },
  }), { auth: true });

  route("/settings/notifs", () => {
    const n = S().settings.notif = Object.assign({ orders: true, messages: true, reviews: true, news: false }, S().settings.notif);
    const L = [["orders", "Заказы и сроки", "Статусы, сдача работы, напоминания"], ["messages", "Сообщения", "Новые сообщения в чатах"], ["reviews", "Отзывы", "Когда вам оставили отзыв"], ["news", "Акции и подборки", "Новости платформы и советы"]];
    return {
      title: "Уведомления",
      html: top("Уведомления", { back: "/settings" }) + '<div class="menu-group" style="margin-top:4px">' + L.map((x) => '<label class="menu-row" style="min-height:64px"><span class="grow">' + x[1] + '<span class="tiny muted" style="display:block">' + x[2] + '</span></span><span class="toggle"><input type="checkbox" data-n="' + x[0] + '"' + (n[x[0]] ? " checked" : "") + "><span></span></span></label>").join("") + "</div>",
      // API: PATCH /me/notifications
      bind: (el) => $$("[data-n]", el).forEach((c) => c.addEventListener("change", () => { n[c.dataset.n] = c.checked; NK.save(); })),
    };
  }, { auth: true });

  route("/settings/verify", () => {
    const u = S().user;
    const step = (ok, title, text, btn) => '<div class="edit-row"><span class="notif" style="padding:0;border:0;width:auto"><span class="ic-wrap" style="' + (ok ? "background:#dff1e6;color:var(--green)" : "") + '">' + I(ok ? "check" : "shield", "ic-sm") + '</span></span><div class="grow"><span style="font-weight:600">' + title + '</span><small>' + text + "</small></div>" + (btn || "") + "</div>";
    return {
      title: "Верификация",
      html: top("Верификация", { back: "/settings" }) + '<p class="text-block muted" style="margin:4px 0 8px">Подтверждённый аккаунт вызывает больше доверия и защищает ваши сделки.</p>' +
        step(true, "Электронная почта", esc(u.email)) +
        step(!!u.phone, "Телефон", u.phone ? esc(u.phone) : "Для входа и уведомлений", u.phone ? "" : '<button class="btn btn-dark btn-sm" id="ph">Добавить</button>') +
        step(false, "Документ", "Паспорт или ID — загружается в браузерной версии", '<a class="btn btn-light btn-sm" href="settings.html" target="_blank" rel="noopener">Открыть</a>'),
      bind: function (el) {
        // API: POST /me/phone → SMS-код
        const b = $("#ph", el); if (b) b.addEventListener("click", () => promptSheet("Номер телефона", "Телефон", "+7 ", (v) => { u.phone = v; NK.save(); refresh(); NK.toast("Телефон добавлен"); }, { type: "tel", ok: "Получить код", check: (v) => (v.replace(/\D/g, "").length >= 10 ? "" : "Проверьте номер") }));
      },
    };
  }, { auth: true });

  route("/account", () => {
    const st = S(), u = st.user;
    return {
      title: "Аккаунт",
      html: top("Аккаунт", { back: "/me" }) + '<div class="menu-group" style="margin-top:4px">' +
        '<div class="menu-row">' + I("mail", "ic-sm") + '<span class="grow">Почта</span><span class="val">' + esc(u.email) + "</span></div>" +
        '<button class="menu-row" id="cur">' + I("dollar", "ic-sm") + '<span class="grow">Валюта</span><span class="val">' + (st.settings.currency || "USD") + "</span>" + I("right") + "</button>" +
        '<a class="menu-row" href="#/settings/security">' + I("lock", "ic-sm") + '<span class="grow">Пароль и сеансы</span>' + I("right") + "</a></div>" +
        '<div class="menu-group"><button class="menu-row" id="out">' + I("logout", "ic-sm") + '<span class="grow">Выйти</span></button><button class="menu-row danger" id="del">' + I("trash", "ic-sm") + '<span class="grow">Удалить аккаунт</span></button></div>',
      bind: function (el) {
        $("#cur", el).addEventListener("click", pickCurrency);
        $("#out", el).addEventListener("click", () => confirmSheet("Выйти из аккаунта?", "Данные сохранятся — войти можно в любой момент.", "Выйти", NK.logout));
        // API: DELETE /me
        $("#del", el).addEventListener("click", () => confirmSheet("Удалить аккаунт?", "Заказы, переписка и избранное удалятся без возможности восстановления.", "Удалить", () => { NK.reset(); go("/", true); NK.toast("Аккаунт удалён"); }, true));
      },
    };
  }, { auth: true });

  /* ---------- Уведомления ---------- */
  function appHref(h) {
    const m = String(h || "").match(/^(\w[\w-]*)\.html(?:\?(.*))?$/); if (!m) return null;
    const p = new URLSearchParams(m[2] || "");
    if (m[1] === "order" && p.get("id")) return "/order/" + p.get("id");
    if (m[1] === "messages") return p.get("chat") ? "/chat/" + p.get("chat") : "/chats";
    if (m[1] === "orders") return "/orders";
    if (m[1] === "profile" || m[1] === "settings") return "/settings/profile";
    if (m[1] === "service" && p.get("id")) return "/svc/" + p.get("id");
    return null;
  }
  route("/notifs", () => {
    const st = S();
    return {
      title: "Уведомления",
      html: top("Уведомления", { back: "/home", right: st.notifs.some((n) => !n.read) ? '<button class="link small" id="ra" style="padding:0 8px">Прочитать все</button>' : "" }) +
        (st.notifs.length ? st.notifs.map((n) => '<button class="notif' + (n.read ? "" : " is-new") + '" data-nt="' + n.id + '"><span class="ic-wrap">' + I(/заказ/i.test(n.text) ? "bag" : /сообщ/i.test(n.text) ? "mail" : "bell", "ic-sm") + "</span><span><p>" + esc(n.text) + "</p><time>" + ago(n.t) + "</time></span></button>").join("") : empty("bell", "Уведомлений нет", "Здесь появятся новости о заказах и сообщениях.")),
      bind: function (el) {
        const ra = $("#ra", el); if (ra) ra.addEventListener("click", () => { st.notifs.forEach((n) => (n.read = true)); NK.save(); refresh(); });
        $$("[data-nt]", el).forEach((b) => b.addEventListener("click", () => { const n = st.notifs.find((x) => x.id === b.dataset.nt); n.read = true; NK.save(); const to = appHref(n.href); if (to) go(to); else refresh(); }));
      },
    };
  }, { auth: true });

  /* ---------- Поддержка и правила ---------- */
  route("/support", () => ({
    title: "Поддержка",
    html: top("Поддержка", { back: "/me" }) + '<p class="text-block muted" style="margin:4px 0 10px">Ответы на частые вопросы. Не нашли ответ — напишите нам, отвечаем в среднем за 15 минут.</p>' +
      D.faq.map((x) => '<details class="faq"><summary>' + esc(x.q) + I("down") + "</summary><p>" + esc(x.a) + "</p></details>").join("") +
      '<div class="pad" style="margin-top:20px"><button class="btn btn-dark btn-block" id="sup">' + I("message", "ic-sm") + "Написать в поддержку</button></div>",
    bind: (el) => $("#sup", el).addEventListener("click", () => openChatByName("Поддержка НИКМАНН", "#1e1e1e", "Вопрос в поддержку")),
  }), { auth: true });

  route("/info/:key", (p) => {
    const x = D.info[p.key]; if (!x) return notFound();
    return {
      title: x.title,
      html: top(x.title, { back: NK.isLogged() ? "/me" : "/" }) + '<div class="pad" style="margin-top:6px">' + (x.kicker ? '<p class="tiny muted" style="letter-spacing:.08em;text-transform:uppercase">' + esc(x.kicker) + "</p>" : "") + '<h1 class="h1" style="font-size:20px;margin-top:4px">' + esc(x.title) + '</h1><p class="small muted" style="margin-top:8px">' + esc(x.lead || "") + "</p></div>" +
        (x.body || []).map((b) => '<section class="sec"><div class="sec-head"><h2 class="h3">' + esc(b[0]) + '</h2></div><p class="text-block">' + esc(b[1]) + "</p></section>").join(""),
    };
  });

  /* ---------------- Старт ---------------- */
  history.replaceState({ d: 0 }, "", location.hash || (NK.isLogged() ? "#/home" : "#/"));
  render();

  // Подсказка для разработчика: всё приложение — в этом файле, экраны регистрируются через route()
  NK.app = { go: go, back: back, render: render };
})();
