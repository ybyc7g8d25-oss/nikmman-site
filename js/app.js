/* =========================================================
   НИКМАНН — ядро фронтенда
   - состояние пользователя (localStorage — временная замена серверу)
   - шапка / подвал / мобильное меню
   - карточки услуг, модальные окна, уведомления (тосты)
   Все места, где нужен бэкенд, помечены комментарием  // API:
   ========================================================= */
(function () {
  "use strict";
  const NK = window.NK;
  const D = NK.data;

  /* ---------------- Утилиты ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const param = (k) => new URLSearchParams(location.search).get(k);
  const uid = (p) => (p || "id") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const plural = (n, f) => { n = Math.abs(n) % 100; const n1 = n % 10; if (n > 10 && n < 20) return f[2]; if (n1 > 1 && n1 < 5) return f[1]; if (n1 === 1) return f[0]; return f[2]; };
  const now = () => Date.now();
  const fmtDate = (t) => new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  const fmtShort = (t) => new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  const fmtTime = (t) => new Date(t).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  const page = () => (location.pathname.split("/").pop() || "index.html");
  NK.util = { $, $$, esc, param, uid, plural, fmtDate, fmtShort, fmtTime };

  /* ---------------- Хранилище ---------------- */
  // API: всё состояние ниже в боевой версии хранится на сервере.
  const KEY = "nikmman:v1";
  const OLD_KEY = "nikmann:v1"; // прежнее имя ключа — забираем сохранённые демо-данные один раз
  const store = {
    read() { try { return JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY)) || null; } catch (e) { return null; } },
    write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* приватный режим — работаем в памяти */ } },
  };
  function freshState() {
    return { user: null, favs: [], favFl: [], collections: [], orders: [], chats: [], notifs: [], myServices: [], payout: null, settings: { currency: "USD", lang: "RU", notif: { orders: true, messages: true, reviews: true, news: false } } };
  }
  let S = store.read() || freshState();
  NK.state = () => S;
  NK.save = () => store.write(S);
  NK.reset = () => { S = freshState(); NK.save(); };

  /* ---------------- Деньги ---------------- */
  const RATES = { USD: [1, "$", 2], RUB: [92, "₽", 0], EUR: [0.92, "€", 2] };
  NK.money = function (usd, opts) {
    const cur = S.settings.currency || "USD";
    const r = RATES[cur] || RATES.USD;
    const v = usd * r[0];
    const digits = opts && opts.round ? 0 : r[2];
    const num = v.toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace(",", ".");
    return num + r[1];
  };
  NK.fee = (price) => Math.round((price * 0.1 + 1.5) * 100) / 100; // сервисный сбор с клиента (заглушка)

  /* ---------------- Иконки ---------------- */
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    down: '<path d="m6 9 6 6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', left: '<path d="m15 18-6-6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>', arrowL: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    dollar: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    swap: '<path d="M7 16H3l4 4M3 16h14a4 4 0 0 0 4-4M17 8h4l-4-4M21 8H7a4 4 0 0 0-4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    share: '<path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
    clip: '<path d="m21.4 11-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8"/>',
    reply: '<path d="M9 14 4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
    play: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z" fill="currentColor"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    filter: '<path d="M3 5h18M6 12h12M10 19h4"/>', sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="currentColor" stroke="none"/>',
  };
  NK.icon = function (name, cls, extra) {
    return '<svg class="' + (cls || "ic") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || "") + ">" + (P[name] || "") + "</svg>";
  };
  const I = NK.icon;

  NK.starsHTML = function (val) {
    let h = '<span class="stars" aria-label="Рейтинг ' + val + ' из 5">';
    for (let i = 1; i <= 5; i++) {
      const fill = val >= i ? 1 : val >= i - 0.5 ? 0.5 : 0;
      const gid = "g" + i + String(val).replace(".", "") + Math.random().toString(36).slice(2, 5);
      h += '<svg viewBox="0 0 24 24"><defs><linearGradient id="' + gid + '"><stop offset="' + fill * 100 + '%" stop-color="#222325"/><stop offset="' + fill * 100 + '%" stop-color="#d8dade"/></linearGradient></defs><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="url(#' + gid + ')"/></svg>';
    }
    return h + "</span>";
  };

  /* ---------------- Обложки услуг ----------------
     Пока у демо-услуг нет своих работ, берём картинки, подходящие по категории.
     API: в боевой версии — изображения, загруженные исполнителем (svc.images). */
  const COVER_POOL = {
    design: ["cat-web", "cat-interior", "tips-steps"], video: ["cat-video", "cat-web"], writing: ["cat-writing", "tips-efficiency"],
    business: ["cat-finance", "tips-steps"], finance: ["cat-finance", "tips-efficiency"], data: ["cat-finance", "cat-web"],
    ai: ["cat-writing", "tips-steps"], music: ["cat-video", "cat-writing"], popular: ["cat-web"],
  };
  const poolFor = (svc) => COVER_POOL[svc.cat] || COVER_POOL.popular;
  const hash = (str) => String(str || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  NK.coverCount = (svc) => (svc.images && svc.images.length ? svc.images.length : poolFor(svc).length);
  NK.cover = function (svc, i) {
    i = i || 0;
    if (svc.images && svc.images.length) return svc.images[i % svc.images.length];
    const pool = poolFor(svc);
    return "assets/img/" + pool[(hash(svc.id) + i) % pool.length] + ".jpg";
  };

  /* ---------------- Доступ к данным ---------------- */
  NK.cat = (slug) => D.categories.find((c) => c.slug === slug);
  NK.fl = function (id) {
    if (id === "me" && S.user) return Object.assign({ id: "me", rating: 0, reviews: 0, level: "Новичок", lastSeen: "в сети", response: "—", langs: [["Русский", "Носитель"]] }, S.user, { skills: (S.user.skills || []).map((s) => s.name) });
    return D.freelancers.find((f) => f.id === id);
  };
  NK.services = function () {
    const mine = (S.myServices || []).filter((s) => s.status === "active").map((s) => Object.assign({ fl: "me", rating: 0, reviews: 0, mine: true }, s, { price: s.packages[0].price }));
    return D.services.concat(mine);
  };
  NK.svc = (id) => NK.services().find((s) => s.id === id) || (S.myServices || []).find((s) => s.id === id);
  // Собеседник в чате: фрилансер из базы или покупатель (для кабинета фрилансера)
  NK.chatPeer = (c) => (c.with ? NK.fl(c.with) : null) || { id: null, name: c.withName || "Пользователь", color: c.withColor || "#999", lastSeen: "недавно", country: "—", langs: [] };

  /* ---------------- Пользователь ---------------- */
  NK.isLogged = () => !!S.user;
  NK.mode = () => (S.user && S.user.isFreelancer && S.user.mode === "seller" ? "seller" : "buyer");
  NK.requireAuth = function () {
    if (!NK.isLogged()) { location.replace("login.html?next=" + encodeURIComponent(page() + location.search)); return false; }
    return true;
  };
  NK.requireFreelancer = function () {
    if (!NK.requireAuth()) return false;
    if (!S.user.isFreelancer) { location.replace("become-freelancer.html"); return false; }
    return true;
  };
  // API: POST /auth/login, POST /auth/register
  NK.login = function (data) {
    const name = data.name || (data.email ? data.email.split("@")[0] : "Vendi");
    S.user = {
      name: name.charAt(0).toUpperCase() + name.slice(1), handle: (data.handle || name).toLowerCase().replace(/[^a-z0-9_.]/g, "") || "user",
      email: data.email || "qwerty@gmail.com", fullName: "", color: "#b77777", country: "Россия", joined: now(),
      isFreelancer: !!data.freelancer, mode: data.freelancer ? "seller" : "buyer",
      about: data.freelancer ? D.freelancers[0].about : "", skills: data.freelancer ? [{ name: "Дизайн", level: "Эксперт" }] : [],
      langs: [["Русский", "Носитель"], ["Английский", "Разговорный"]], hours: "", goal: "Некоммерческие потребности",
      portfolio: [], works: [], education: [], certs: [], visibility: "Все пользователи",
    };
    if (!S.seeded) seedDemo(!!data.freelancer);
    NK.save();
  };
  NK.logout = function () { S.user = null; NK.save(); location.href = "index.html"; };
  NK.setMode = function (m) { if (!S.user) return; S.user.mode = m; NK.save(); location.href = m === "seller" ? "seller-profile.html" : "catalog.html"; };

  function seedDemo(asFreelancer) {
    S.seeded = true;
    const t = now(), day = 864e5;
    S.orders = [
      mkOrder("s1", "standard", { buyer: "me", seller: "san", status: "active", created: t - 1 * day }),
      mkOrder("s9", "basic", { buyer: "me", seller: "maria", status: "delivered", created: t - 4 * day }),
      mkOrder("s12", "basic", { buyer: "me", seller: "anna", status: "done", created: t - 20 * day }),
    ];
    S.chats = [
      { id: "c1", with: "dmitry", topic: "Дизайн логотипа", unread: 0, msgs: [
        { from: "them", text: "Здравствуйте! Посмотрел ваш бриф — интересная задача.", t: t - 2 * day },
        { from: "me", text: "Добрый день! Сколько концепций вы покажете?", t: t - 2 * day + 6e5 },
        { from: "them", text: "В пакете «Стандарт» — три концепции, потом дорабатываем выбранную.", t: t - 2 * day + 9e5 } ] },
      { id: "c2", with: "alexey", topic: "Дизайн логотипа", unread: 1, msgs: [
        { from: "them", text: "Хотел бы уточнить детали логотипа для компании.", t: t - 3 * 36e5 } ] },
      { id: "c3", with: "san", topic: "Дизайн логотипа", unread: 0, msgs: [
        { from: "me", text: "Привет! Можно добавить в заказ вариант на тёмном фоне?", t: t - day },
        { from: "them", text: "Да, конечно, пришлю вместе с основными вариантами.", t: t - day + 12e5 } ] },
    ];
    S.notifs = [
      { id: uid("n"), text: "Мария сдала заказ «Монтаж ролика» — проверьте результат", href: "order.html?id=" + S.orders[1].id, t: t - 2 * 36e5, read: false },
      { id: uid("n"), text: "Новое сообщение от Алексея", href: "messages.html?chat=c2", t: t - 3 * 36e5, read: false },
      { id: uid("n"), text: "Добро пожаловать на НИКМАНН! Заполните профиль, чтобы получать точные рекомендации.", href: "profile.html", t: t - 5 * 36e5, read: true },
    ];
    S.collections = [{ id: "col1", name: "Проект 1", svcs: ["s1", "s5", "s2", "s6"], fls: ["san"] }];
    S.favs = ["s1", "s5", "s2", "s6"];
    S.favFl = ["san"];
    if (asFreelancer) seedSeller();
  }
  function seedSeller() {
    const t = now(), day = 864e5;
    if (!S.myServices.length) {
      S.myServices.push({ id: uid("my"), title: "Нарисую минималистичный логотип и фирменные цвета.", cat: "design", sub: "Дизайн логотипа", status: "active", views: 128, orders: 2, cancels: 0, created: t - 10 * day,
        description: "Создам логотип в минималистичном стиле: 3 концепции, доработка выбранной, исходники во всех форматах.", tags: ["логотип", "минимализм"], images: [],
        packages: [ { key: "basic", name: "Базовый", price: 25, days: 3, revisions: 1, desc: "1 концепция", features: ["1 вариант", "PNG/JPG", "1 правка"] },
          { key: "standard", name: "Стандарт", price: 55, days: 5, revisions: 3, desc: "3 концепции", features: ["3 варианта", "Все форматы", "3 правки", "Мокапы"] },
          { key: "premium", name: "Премиум", price: 100, days: 7, revisions: 99, desc: "Под ключ", features: ["5 вариантов", "Все форматы", "Безлимит правок", "Брендбук-мини"] } ] });
    }
    const my = S.myServices[0];
    S.orders.push(mkOrder(my.id, "standard", { buyer: "Алексей", buyerColor: "#8bab4e", seller: "me", status: "active", created: t - 2 * day }));
    S.orders.push(mkOrder(my.id, "basic", { buyer: "Beal", buyerColor: "#d6a1b8", seller: "me", status: "done", created: t - 14 * day }));
  }
  NK.seedSeller = seedSeller;

  function mkOrder(svcId, pkgKey, o) {
    const svc = NK.svc(svcId) || S.myServices.find((s) => s.id === svcId);
    const pkg = svc.packages.find((p) => p.key === pkgKey) || svc.packages[0];
    const created = o.created || now();
    const ord = Object.assign({
      id: "NK-" + Math.floor(10000 + Math.random() * 89999), svc: svcId, title: svc.title, pkg: pkg.key, pkgName: pkg.name,
      price: pkg.price, fee: NK.fee(pkg.price), days: pkg.days, revisionsLeft: pkg.revisions, created: created, due: created + pkg.days * 864e5,
      brief: "", files: [], history: [{ t: created, text: "Заказ оплачен и создан" }],
    }, o);
    if (ord.status === "delivered") { ord.history.push({ t: created + 2 * 864e5, text: "Исполнитель сдал работу" }); ord.files = [{ name: "result_v1.zip", size: "4,2 МБ" }]; }
    if (ord.status === "done") { ord.history.push({ t: created + 2 * 864e5, text: "Исполнитель сдал работу" }, { t: created + 3 * 864e5, text: "Работа принята" }); ord.files = [{ name: "final.zip", size: "8,9 МБ" }]; }
    return ord;
  }
  NK.mkOrder = mkOrder;

  NK.notify = function (text, href) {
    S.notifs.unshift({ id: uid("n"), text: text, href: href || "#", t: now(), read: false });
    NK.save();
  };

  /* ---------------- Избранное ---------------- */
  NK.isFav = (id) => S.favs.includes(id);
  NK.toggleFav = function (id) {
    if (!NK.isLogged()) { NK.authPrompt("Войдите, чтобы сохранять услуги в избранное"); return null; }
    const on = !NK.isFav(id);
    if (on) S.favs.push(id); else { S.favs = S.favs.filter((x) => x !== id); S.collections.forEach((c) => { c.svcs = c.svcs.filter((x) => x !== id); }); }
    NK.save();
    NK.toast(on ? "Добавлено в избранное" : "Удалено из избранного", on ? { href: "favorites.html", label: "Открыть" } : null);
    return on;
  };

  /* ---------------- Тосты ---------------- */
  NK.toast = function (text, link) {
    let root = $(".toast-root");
    if (!root) { root = document.createElement("div"); root.className = "toast-root"; root.setAttribute("role", "status"); root.setAttribute("aria-live", "polite"); document.body.appendChild(root); }
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = I("check") + "<span>" + esc(text) + "</span>" + (link ? '<a href="' + esc(link.href) + '">' + esc(link.label) + "</a>" : "");
    root.appendChild(el);
    setTimeout(() => { el.style.transition = "opacity .3s"; el.style.opacity = "0"; setTimeout(() => el.remove(), 300); }, 3200);
  };

  /* ---------------- Модальные окна ---------------- */
  NK.modal = function (o) {
    const root = document.createElement("div");
    root.className = "modal-root";
    root.innerHTML = '<div class="modal ' + (o.size === "lg" ? "modal-lg" : "") + (o.cls ? " " + o.cls : "") + '" role="dialog" aria-modal="true" aria-labelledby="' + (o.labelledby || "mt") + '">' +
      '<button class="modal-close" type="button" aria-label="Закрыть">' + I("x") + "</button>" +
      (o.title ? '<h2 class="modal-title" id="mt">' + esc(o.title) + "</h2>" : "") +
      (o.text ? '<p class="modal-text">' + esc(o.text) + "</p>" : "") +
      (o.body ? '<div class="modal-body">' + o.body + "</div>" : "") +
      (o.actions ? '<div class="modal-actions">' + o.actions + "</div>" : "") + "</div>";
    document.body.appendChild(root);
    document.body.classList.add("is-locked");
    const prev = document.activeElement;
    requestAnimationFrame(() => root.classList.add("is-open"));
    const close = () => { root.classList.remove("is-open"); document.body.classList.remove("is-locked"); setTimeout(() => root.remove(), 200); document.removeEventListener("keydown", onKey); if (prev && prev.focus) prev.focus(); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    root.addEventListener("click", (e) => { if (e.target === root || e.target.closest(".modal-close") || e.target.closest("[data-close]")) close(); });
    setTimeout(() => { const f = root.querySelector("input, textarea, select, .modal-actions .btn-dark"); if (f) f.focus(); }, 60);
    if (o.onOpen) o.onOpen(root.querySelector(".modal"), close);
    return { el: root.querySelector(".modal"), close: close };
  };
  NK.confirm = function (o) {
    return NK.modal({ title: o.title, text: o.text, actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn ' + (o.danger ? "btn-danger" : "btn-dark") + '" data-ok>' + esc(o.ok || "Подтвердить") + "</button>",
      onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => { close(); o.onOk && o.onOk(); }) });
  };
  // Раньше показывали «Нужен вход» — теперь сразу открываем окно входа
  NK.authPrompt = function (text) { NK.openAuth("login", { note: text }); };

  /* ---------------- Окно входа / регистрации ----------------
     API: POST /auth/login · POST /auth/register · POST /auth/reset · OAuth: ВКонтакте (VK ID), Telegram Login */
  const SOC = NK.socIcons = {
    "ВКонтакте": '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#0077FF" fill-rule="evenodd" clip-rule="evenodd" d="M1.40589 1.40589C0 2.81177 0 5.0745 0 9.6V10.4C0 14.9255 0 17.1882 1.40589 18.5941C2.81177 20 5.0745 20 9.6 20H10.4C14.9255 20 17.1882 20 18.5941 18.5941C20 17.1882 20 14.9255 20 10.4V9.6C20 5.0745 20 2.81177 18.5941 1.40589C17.1882 0 14.9255 0 10.4 0H9.6C5.0745 0 2.81177 0 1.40589 1.40589ZM3.37505 6.08337C3.48338 11.2834 6.08337 14.4084 10.6417 14.4084H10.9001V11.4334C12.5751 11.6 13.8417 12.825 14.35 14.4084H16.7167C16.0667 12.0417 14.3583 10.7334 13.2916 10.2334C14.3583 9.61671 15.8583 8.11671 16.2166 6.08337H14.0666C13.5999 7.73337 12.2168 9.23337 10.9001 9.37504V6.08337H8.75V11.85C7.41667 11.5167 5.73338 9.90004 5.65837 6.08337H3.37505Z"/></svg>',
    Telegram: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#2AABEE" fill-rule="evenodd" clip-rule="evenodd" d="M20 10C20 15.5228 15.5228 20 10 20C4.47715 20 0 15.5228 0 10C0 4.47715 4.47715 0 10 0C15.5228 0 20 4.47715 20 10ZM10.3584 7.38244C9.38571 7.787 7.44178 8.62433 4.52658 9.89443C4.05319 10.0827 3.80521 10.2668 3.78264 10.4469C3.74449 10.7512 4.12559 10.8711 4.64456 11.0343C4.71515 11.0565 4.78829 11.0795 4.86328 11.1038C5.37386 11.2698 6.06069 11.464 6.41774 11.4717C6.74162 11.4787 7.10311 11.3452 7.5022 11.0711C10.226 9.2325 11.632 8.30317 11.7203 8.28314C11.7825 8.26901 11.8688 8.25123 11.9273 8.3032C11.9858 8.35518 11.98 8.4536 11.9738 8.48C11.9361 8.64095 10.4401 10.0317 9.66593 10.7515C9.42459 10.9759 9.25339 11.135 9.2184 11.1714C9.14 11.2528 9.06011 11.3298 8.98332 11.4038C8.50897 11.8611 8.15326 12.204 9.00301 12.764C9.41137 13.0331 9.73814 13.2556 10.0641 13.4776C10.4201 13.7201 10.7752 13.9619 11.2347 14.2631C11.3517 14.3398 11.4635 14.4195 11.5724 14.4971C11.9867 14.7925 12.359 15.0578 12.8188 15.0155C13.086 14.9909 13.3621 14.7397 13.5022 13.9903C13.8335 12.2193 14.4847 8.38205 14.6352 6.80081C14.6484 6.66227 14.6318 6.48498 14.6185 6.40715C14.6051 6.32931 14.5773 6.21842 14.4761 6.13633C14.3563 6.03911 14.1714 6.01861 14.0886 6.02007C13.7125 6.0267 13.1355 6.22735 10.3584 7.38244Z"/></svg>'
  };
  const eyeBtn = '<button type="button" class="pass-eye" aria-label="Показать пароль">' + I("eye", "ic-sm") + "</button>";
  function authView(mode, o) {
    o = o || {};
    if (mode === "reset") return '<h2 class="auth-title" id="auth-t">Восстановить пароль</h2><p class="auth-sub">Пришлём ссылку для сброса пароля на вашу почту.</p>' +
      '<form class="auth-form" novalidate><div class="field"><label for="a-email">Электронная почта</label><input class="input" id="a-email" type="email" autocomplete="email" data-rule="required email" placeholder="name@email.com" value="' + esc(o.email || "") + '"></div>' +
      '<button class="btn btn-dark btn-block" type="submit">Отправить ссылку</button></form><p class="auth-sub mt-24"><button class="link" type="button" data-auth-mode="login">← Вернуться ко входу</button></p>';
    const reg = mode === "register";
    return '<h2 class="auth-title" id="auth-t">' + (reg ? "Создать аккаунт" : "Войти в аккаунт") + "</h2>" +
      '<p class="auth-sub">' + (reg ? 'Уже есть аккаунт? <button class="link" type="button" data-auth-mode="login">Войдите!</button>' : 'Нет аккаунта? <button class="link" type="button" data-auth-mode="register">Создайте!</button>') + "</p>" +
      (o.note ? '<p class="auth-note">' + esc(o.note) + "</p>" : "") +
      '<form class="auth-form" novalidate>' +
      // Регистрация: те же поля, что у входа (почта + пароль). Роль не спрашиваем —
      // фрилансером становятся позже через «Стать фрилансером» (или ссылкой register.html?role=seller)
      '<div class="field"><label for="a-email">Электронная почта</label><input class="input" id="a-email" type="email" autocomplete="email" data-rule="required email" placeholder="name@email.com"></div>' +
      '<div class="field"><label for="a-pass">Пароль</label><div class="pass-wrap"><input class="input" id="a-pass" type="password" autocomplete="' + (reg ? "new-password" : "current-password") + '" data-rule="required min:' + (reg ? 8 : 6) + '"' + (reg ? ' placeholder="Минимум 8 символов"' : "") + ">" + eyeBtn + "</div>" +
      (reg ? '<div class="pass-meter"><span></span></div>' : '<div class="auth-forgot"><button class="link" type="button" data-auth-mode="reset">Забыли пароль?</button></div>') + "</div>" +
      '<button class="btn btn-brand btn-block auth-submit" type="submit">Продолжить</button></form>' +
      '<div class="auth-or2">или</div><div class="auth-soc">' + Object.keys(SOC).map((k) => '<button type="button" class="soc-btn" data-social="' + k + '">' + SOC[k] + k + "</button>").join("") + "</div>" +
      '<p class="auth-legal">Присоединяясь, вы соглашаетесь с <a href="info.html?p=terms" target="_blank">Условиями предоставления услуг</a> НИКМАНН и время от времени получаете от нас электронные письма. Пожалуйста, ознакомьтесь с нашей <a href="info.html?p=privacy" target="_blank">Политикой конфиденциальности</a>, чтобы узнать, как мы используем ваши персональные данные.</p>' +
      '<p class="auth-demo">Демо-вход для проверки: <button type="button" class="link" data-demo="buyer">покупатель</button> · <button type="button" class="link" data-demo="seller">фрилансер</button></p>';
  }
  NK.authCardHTML = function (mode, o) {
    return '<div class="auth-card"><div class="auth-side"><img src="assets/img/auth.png" alt=""><div class="auth-side-txt"><h2>Начните свой путь к успеху</h2><ul>' +
      ["Работайте с профессионалами", "Найдите специалистов для любых задач", "Экономьте время без потери качества"].map((t) => "<li>" + I("check", "ic-sm") + t + "</li>").join("") +
      '</ul></div></div><div class="auth-main" data-auth-body>' + authView(mode, o) + "</div></div>";
  };
  // Подключает логику к карточке входа. o.next — куда перейти после входа
  NK.bindAuth = function (card, mode, o) {
    o = o || {};
    const body = $("[data-auth-body]", card);
    const done = (freelancer, isNew) => {
      if (freelancer && isNew) { location.href = "become-freelancer.html"; return; }
      if (o.next) { location.href = o.next; return; }
      if (freelancer) { location.href = "seller-profile.html"; return; }
      const p = page();
      location.href = ["index.html", "login.html", "register.html", ""].includes(p) ? "catalog.html" : p + location.search;
    };
    function render(m, extra) {
      mode = m;
      body.innerHTML = authView(m, Object.assign({}, o, extra));
      const form = $("form", body);
      const meter = $(".pass-meter span", body);
      if (meter) $("#a-pass", body).addEventListener("input", (e) => { const v = e.target.value; let sc = 0; if (v.length >= 8) sc++; if (/[A-ZА-Я]/.test(v)) sc++; if (/\d/.test(v)) sc++; if (/[^\w]/.test(v)) sc++; meter.style.width = sc * 25 + "%"; meter.style.background = ["#e05252", "#e05252", "#e0a052", "#7cbf5e", "#3e9b6b"][sc]; });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!NK.validate(form)) return;
        const email = $("#a-email", body).value.trim();
        if (m === "reset") { body.innerHTML = '<h2 class="auth-title" id="auth-t">Проверьте почту</h2><p class="auth-sub">Мы отправили ссылку для сброса пароля на <b>' + esc(email) + '</b>.</p><button class="btn btn-dark btn-block mt-32" type="button" data-auth-mode="login">Вернуться ко входу</button>'; return; }
        const btn = $(".auth-submit", body); btn.disabled = true; btn.textContent = "Секунду…";
        const role = m === "register" && o.role === "seller" ? "seller" : "buyer";
        setTimeout(() => {
          NK.login({ email: email, name: "" });
          if (m === "register") NK.toast("Аккаунт создан! Добро пожаловать");
          done(role === "seller", m === "register");
        }, 500);
      });
      const f = $("input:not([type=radio])", body); if (f) setTimeout(() => f.focus(), 60);
    }
    card.addEventListener("click", (e) => {
      const sw = e.target.closest("[data-auth-mode]"); if (sw) { const em = $("#a-email", body); render(sw.dataset.authMode, { email: em ? em.value : "", note: "" }); return; }
      const eye = e.target.closest(".pass-eye"); if (eye) { const i = eye.previousElementSibling; i.type = i.type === "password" ? "text" : "password"; return; }
      const so = e.target.closest("[data-social]"); if (so) { NK.toast("Вход через " + so.dataset.social + " подключит программист (OAuth)"); return; }
      const dm = e.target.closest("[data-demo]"); if (dm) { NK.login({ email: "qwerty@gmail.com", name: "Vendi", handle: "vendi", freelancer: dm.dataset.demo === "seller" }); done(dm.dataset.demo === "seller", false); }
    });
    render(mode);
  };
  NK.openAuth = function (mode, o) {
    o = o || {};
    if (!o.next && o.note) o.next = page() + location.search; // вход ради действия — вернуться на ту же страницу
    NK.modal({ cls: "modal-auth", labelledby: "auth-t", body: NK.authCardHTML(mode || "login", o), onOpen: (m) => NK.bindAuth($(".auth-card", m), mode || "login", o) });
  };

  /* ---------------- Формы: простая валидация ---------------- */
  NK.validate = function (form) {
    let ok = true;
    $$("[data-rule]", form).forEach((inp) => {
      const field = inp.closest(".field");
      const rules = inp.dataset.rule.split(" ");
      const v = (inp.value || "").trim();
      let err = "";
      rules.forEach((r) => {
        if (err) return;
        if (r === "required" && !v) err = "Заполните поле";
        else if (r === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) err = "Проверьте email";
        else if (r.startsWith("min:") && v && v.length < +r.slice(4)) err = "Минимум " + r.slice(4) + " " + plural(+r.slice(4), ["символ", "символа", "символов"]);
        else if (r === "card" && v.replace(/\s/g, "").length !== 16) err = "Номер карты — 16 цифр";
        else if (r === "exp" && !/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/.test(v)) err = "Формат ММ / ГГ";
        else if (r === "cvc" && !/^\d{3}$/.test(v)) err = "3 цифры";
        else if (r === "number" && v && isNaN(+v)) err = "Только число";
        else if (r === "check" && !inp.checked) err = "Нужно согласие";
        else if (r.startsWith("same:") && v !== ($("#" + r.slice(5), form) || {}).value) err = "Пароли не совпадают";
      });
      if (field) {
        field.classList.toggle("has-error", !!err);
        let e = $(".field-error", field);
        if (!e && err) { e = document.createElement("div"); e.className = "field-error"; field.appendChild(e); }
        if (e) e.textContent = err;
      }
      if (err) { if (ok) inp.focus(); ok = false; }
    });
    return ok;
  };
  document.addEventListener("input", (e) => {
    const f = e.target.closest(".field.has-error");
    if (f) { f.classList.remove("has-error"); const er = $(".field-error", f); if (er) er.textContent = ""; }
  });

  /* ---------------- ШАПКА ---------------- */
  const logoHTML = (href, label) => '<a class="logo" href="' + href + '" aria-label="' + label + '"><img src="assets/icons/logo.svg" alt=""><span class="brand-word logo-word">НИКМАНН</span></a>';
  const searchFormHTML = (cls) => '<form class="header-search' + (cls ? " " + cls : "") + '" action="search.html" role="search"><input name="q" type="search" placeholder="Найти услугу или специалиста…" aria-label="Поиск" value="' + esc(param("q") || "") + '"><button type="submit" aria-label="Найти">' + I("search") + "</button></form>";
  const catBar = (active) => '<div class="cat-bar"><div class="wrap"><nav class="cat-scroll" aria-label="Категории">' +
    D.categories.map((c) => '<a class="cat-link' + (active === c.slug ? " is-active" : "") + '" href="search.html?cat=' + c.slug + '">' + esc(c.name) + "</a>").join("") +
    '</nav><button class="cat-next" type="button" aria-label="Ещё категории">' + I("right") + "</button></div></div>";

  // Стиль аватара пользователя: цвет или загруженное фото
  NK.avStyle = (u, size) => "--size:" + size + "px;background:" + u.color + (u.photo ? " url(" + u.photo + ") center/cover" : "") + ";" + (u.photo ? "color:transparent" : "");
  function userMenu() {
    const u = S.user, seller = NK.mode() === "seller";
    return '<div class="dd"><button class="avatar is-online" style="' + NK.avStyle(u, 35) + '" data-dd aria-label="Меню профиля" aria-haspopup="true">' + esc(u.name[0]) + "</button>" +
      '<div class="dd-panel right" style="width:300px">' +
      '<div class="dd-user"><span class="avatar" style="' + NK.avStyle(u, 44) + '">' + esc(u.name[0]) + '</span><div><b>' + esc(u.name) + '</b><div class="small muted">' + (seller ? "Фрилансер" : "Покупатель") + "</div></div></div>" +
      (seller ? '<a class="dd-item" href="seller-profile.html">' + I("user") + "Профиль фриланса</a>" :
        '<a class="dd-item" href="profile.html">' + I("user") + "Профиль</a>" + (u.isFreelancer ? '<a class="dd-item" href="seller-profile.html">' + I("briefcase") + "Профиль фриланса</a>" : "")) +
      '<a class="dd-item" href="settings.html">' + I("settings") + "Настройки</a>" +
      '<button class="dd-item" data-lang>' + I("globe") + 'Язык<span class="dd-meta">Русский</span></button>' +
      '<button class="dd-item" data-currency>' + I("dollar") + 'Валюта<span class="dd-meta">' + S.settings.currency + "</span></button>" +
      '<div class="dd-sep"></div>' +
      (u.isFreelancer ? '<button class="dd-switch" data-switch="' + (seller ? "buyer" : "seller") + '">' + (seller ? "Покупатель" : "Фрилансер") + I("swap", "ic-sm") + "</button>"
        : '<a class="dd-switch" href="become-freelancer.html">Стать фрилансером' + I("arrowR", "ic-sm") + "</a>") +
      '<button class="dd-item" data-logout>' + I("logout") + "Выйти</button></div></div>";
  }
  function msgDropdown() {
    const unread = S.chats.reduce((a, c) => a + (c.unread || 0), 0);
    const list = S.chats.slice(0, 3).map((c) => {
      const f = NK.chatPeer(c); const last = c.msgs[c.msgs.length - 1] || {};
      return '<a class="msg-preview" href="messages.html?chat=' + c.id + '"><span class="avatar" style="--size:38px;background:' + f.color + '">' + esc((f.name || "?")[0]) + '</span><div class="grow"><b>' + esc(f.name) + (c.unread ? ' <span style="color:var(--c-red)">•</span>' : "") + "</b><em>" + esc(c.topic) + "</em><span>" + esc(last.text || "") + "</span></div></a>";
    }).join("");
    return '<div class="dd"><button class="icon-btn" data-dd aria-label="Сообщения">' + I("mail") + (unread ? '<span class="count-badge">' + unread + "</span>" : "") + "</button>" +
      '<div class="dd-panel right dd-wide"><div class="dd-head">Сообщения (' + unread + ")</div>" + (list || '<div class="dd-empty">' + I("message") + "Пока нет сообщений</div>") +
      '<div class="dd-sep"></div><a class="btn btn-dark btn-sm btn-block" href="messages.html">Перейти в чат</a></div></div>';
  }
  function notifDropdown() {
    const unread = S.notifs.filter((n) => !n.read).length;
    const list = S.notifs.slice(0, 5).map((n) => '<a class="dd-item" href="' + esc(n.href) + '" data-notif="' + n.id + '" style="align-items:flex-start">' + '<span style="width:8px;height:8px;border-radius:50%;margin-top:8px;flex:none;background:' + (n.read ? "transparent" : "var(--c-red)") + '"></span><span><span style="display:block;font-size:14px">' + esc(n.text) + '</span><span class="tiny muted">' + fmtShort(n.t) + ", " + fmtTime(n.t) + "</span></span></a>").join("");
    return '<div class="dd"><button class="icon-btn" data-dd aria-label="Уведомления">' + I("bell") + (unread ? '<span class="dot-badge"></span>' : "") + "</button>" +
      '<div class="dd-panel right dd-wide"><div class="row-between" style="padding:6px 8px 4px"><span class="dd-head" style="padding:0">Уведомления</span>' + (unread ? '<button class="small link" data-readall>Прочитать все</button>' : "") + "</div>" +
      (list || '<div class="dd-empty">' + I("bell") + "Новых уведомлений нет</div>") + "</div></div>";
  }
  function ordersDropdown() {
    const mine = S.orders.filter((o) => o.buyer === "me" && (o.status === "active" || o.status === "delivered"));
    const list = mine.slice(0, 4).map((o) => { const f = NK.fl(o.seller) || {}; return '<a class="msg-preview" href="order.html?id=' + o.id + '"><span class="avatar" style="--size:38px;background:' + f.color + '">' + esc((f.name || "?")[0]) + '</span><div class="grow"><b>' + esc(o.title) + '</b><span>' + statusText(o.status) + " · до " + fmtShort(o.due) + "</span></div></a>"; }).join("");
    return '<div class="dd hide-md"><button class="orders-pill" data-dd>Заказы</button><div class="dd-panel right dd-wide"><div class="dd-head">Заказы</div>' +
      (list || '<div class="dd-empty">' + I("bag") + "Активных заказов нет</div>") + '<div class="dd-sep"></div><a class="btn btn-light btn-sm btn-block" href="orders.html">Все заказы</a></div></div>';
  }
  const statusText = (s) => ({ active: "В работе", delivered: "Сдан, ждёт проверки", done: "Завершён", cancel: "Отменён" }[s] || s);
  NK.statusText = statusText;
  NK.statusClass = (s) => ({ active: "status-active", delivered: "status-delivered", done: "status-done", cancel: "status-cancel" }[s] || "");

  function headerGuest() {
    const isHome = page() === "index.html" || page() === "";
    const dd = (label, items) => '<div class="dd"><button class="nav-ghost" data-dd>' + label + I("down", "ic-xs") + '</button><div class="dd-panel">' + items.map((i) => '<a class="dd-item" href="' + i[1] + '">' + I(i[2]) + i[0] + "</a>").join("") + "</div></div>";
    const catMega = '<div class="dd"><button class="nav-ghost" data-dd>Каталог' + I("down", "ic-xs") + '</button><div class="dd-panel mega">' +
      D.categories.filter((c) => c.slug !== "popular").map((c) => '<a class="dd-item" href="search.html?cat=' + c.slug + '">' + esc(c.name) + '<span class="dd-meta">' + c.subs.length + "</span></a>").join("") +
      '<div class="dd-sep" style="grid-column:1/-1"></div><a class="dd-item" href="search.html" style="grid-column:1/-1;font-weight:600;color:var(--c-ink)">' + I("grid") + 'Смотреть все услуги' + I("arrowR", "ic-sm", ' style="margin-left:auto"') + "</a></div></div>";
    return '<div class="header-bar"><div class="wrap">' +
      logoHTML("index.html", "НИКМАНН — на главную") +
      searchFormHTML(isHome ? "is-hero-hidden" : "") +
      '<div class="header-spacer"></div>' +
      '<nav class="header-nav" aria-label="Основное меню">' +
      catMega +
      dd("Фрилансерам", [["Стать фрилансером", "become-freelancer.html", "briefcase"], ["Как начать зарабатывать", "how-it-works.html#freelancers", "trend"], ["Сообщество", "info.html?p=community", "user"], ["События", "info.html?p=events", "calendar"]]) +
      '<a class="nav-ghost" href="how-it-works.html">Как это работает</a>' +
      "</nav>" +
      '<button class="lang-btn hide-md" data-lang>' + I("globe", "ic-sm") + "RU</button>" +
      '<a class="nav-login hide-md" href="login.html" data-auth="login">Войти</a>' +
      '<a class="login-btn" href="register.html" data-auth="register">Присоединиться</a>' +
      '<button class="icon-btn burger" data-burger aria-label="Меню">' + I("menu") + "</button></div></div>";
  }
  function headerBuyer() {
    return '<div class="header-bar"><div class="wrap">' +
      logoHTML("catalog.html", "НИКМАНН — на главную") +
      searchFormHTML("") +
      '<div class="header-spacer"></div><div class="header-actions">' +
      '<a class="icon-btn hide-md" href="favorites.html" aria-label="Избранное">' + I("heart") + "</a>" + msgDropdown() + notifDropdown() + ordersDropdown() + userMenu() +
      '<button class="icon-btn burger" data-burger aria-label="Меню">' + I("menu") + "</button></div></div></div>";
  }
  function headerSeller() {
    const dd = (label, items) => '<div class="dd"><button class="nav-pill" data-dd>' + label + I("down") + '</button><div class="dd-panel">' + items.map((i) => '<a class="dd-item" href="' + i[1] + '">' + I(i[2]) + i[0] + "</a>").join("") + "</div></div>";
    return '<div class="header-bar"><div class="wrap">' +
      logoHTML("seller-profile.html", "НИКМАНН — кабинет фрилансера") +
      '<nav class="header-nav" aria-label="Кабинет">' +
      dd("Бизнес", [["Профиль", "seller-profile.html", "user"], ["Заказы", "orders.html", "bag"], ["Услуги", "services.html", "grid"], ["Заработок", "earnings.html", "dollar"]]) + '<span class="nav-sep"></span>' +
      dd("Заказы", [["Активные", "orders.html?tab=active", "clock"], ["Сданные", "orders.html?tab=delivered", "upload"], ["Завершённые", "orders.html?tab=done", "check"], ["Отменённые", "orders.html?tab=cancel", "x"]]) + '<span class="nav-sep"></span>' +
      dd("Аналитика", [["Обзор", "analytics.html", "chart"], ["Заработок", "earnings.html", "dollar"], ["Услуги", "services.html", "grid"]]) +
      '</nav><div class="header-spacer"></div><div class="header-actions">' + msgDropdown() + notifDropdown() + userMenu() +
      '<button class="icon-btn burger" data-burger aria-label="Меню">' + I("menu") + "</button></div></div></div>";
  }
  function mobileMenu() {
    const L = (t, h) => '<a href="' + h + '">' + t + I("right", "ic-sm") + "</a>";
    let h = '<div class="mobile-menu" id="mobile-menu" aria-hidden="true"><div class="mobile-menu-head"><a class="logo" href="index.html"><img src="assets/icons/logo.svg" alt=""><span class="brand-word" style="font-size:18px">НИКМАНН</span></a><button class="icon-btn" data-burger-close aria-label="Закрыть меню">' + I("x") + "</button></div>";
    if (NK.isLogged()) {
      h += '<form action="search.html" class="input-icon" role="search">' + I("search") + '<input class="input" name="q" type="search" placeholder="Поиск по задачам и специалистам"></form><nav>';
      if (NK.mode() === "seller") h += '<div class="mm-group">Кабинет фрилансера</div>' + L("Профиль", "seller-profile.html") + L("Заказы", "orders.html") + L("Услуги", "services.html") + L("Заработок", "earnings.html") + L("Аналитика", "analytics.html");
      else h += '<div class="mm-group">Мой аккаунт</div>' + L("Рекомендации", "catalog.html") + L("Заказы", "orders.html") + L("Избранное", "favorites.html") + L("Профиль", "profile.html");
      h += L("Сообщения", "messages.html") + L("Настройки", "settings.html");
      h += S.user.isFreelancer ? '<button data-switch="' + (NK.mode() === "seller" ? "buyer" : "seller") + '">Переключиться: ' + (NK.mode() === "seller" ? "покупатель" : "фрилансер") + I("swap", "ic-sm") + "</button>" : L("Стать фрилансером", "become-freelancer.html");
      h += '<div class="mm-group">Категории</div>' + D.categories.map((c) => L(c.name, "search.html?cat=" + c.slug)).join("");
      h += '<button data-logout>Выйти' + I("logout", "ic-sm") + "</button></nav>";
    } else {
      h += '<div class="row" style="gap:10px"><a class="btn btn-dark grow" href="login.html" data-auth="login">Войти</a><a class="btn btn-light grow" href="register.html" data-auth="register">Регистрация</a></div><nav>';
      h += '<div class="mm-group">Клиентам</div>' + L("Найти фрилансера", "search.html") + L("Как это работает", "how-it-works.html") + L("Вопросы и ответы", "help.html");
      h += '<div class="mm-group">Фрилансерам</div>' + L("Стать фрилансером", "become-freelancer.html") + L("Сообщество", "info.html?p=community");
      h += '<div class="mm-group">Категории</div>' + D.categories.map((c) => L(c.name, "search.html?cat=" + c.slug)).join("") + "</nav>";
    }
    return h + "</div>";
  }

  function footer() {
    const col = (t, items) => "<div><h4>" + t + "</h4><ul>" + items.map((i) => '<li><a href="' + i[1] + '">' + esc(i[0]) + "</a></li>").join("") + "</ul></div>";
    return '<div class="wrap"><div class="footer-cols">' +
      col("Категории", D.categories.filter((c) => c.slug !== "popular").map((c) => [c.name, "search.html?cat=" + c.slug])) +
      col("Для клиентов", [["Устройство НИКМАНН", "info.html?p=device"], ["Вопросы", "help.html"], ["Ответы", "help.html#all"], ["Найти фрилансера", "search.html"]]) +
      col("Для фрилансеров", [["Стать фрилансером", "become-freelancer.html"], ["Сообщество", "info.html?p=community"], ["События", "info.html?p=events"]]) +
      col("Компания", [["О платформе", "info.html?p=about"], ["Помощь", "help.html"], ["Безопасность", "info.html?p=security"], ["Доверие", "info.html?p=trust"], ["Конфиденциальность", "info.html?p=privacy"], ["Новости", "info.html?p=news"], ["Приложение", "info.html?p=app"], ["Условия", "info.html?p=terms"], ["Анонсы", "info.html?p=announcements"]]) +
      '</div><div class="footer-bottom"><div class="footer-brand"><span class="brand-word">НИКМАНН</span><span>© 2026</span></div>' +
      '<div class="footer-tools"><a class="soc" href="#" data-soon="Telegram-канал" aria-label="Telegram"><img src="assets/icons/telegram.svg" alt=""></a><a class="soc" href="#" data-soon="Сообщество ВКонтакте" aria-label="ВКонтакте"><img src="assets/icons/vk.svg" alt=""></a>' +
      '<div class="dd"><button class="soc" data-dd aria-label="Другие соцсети">' + I("more") + '</button><div class="dd-panel right" style="top:auto;bottom:calc(100% + 10px);min-width:200px"><a class="dd-item" href="#" data-soon="YouTube-канал">YouTube</a><a class="dd-item" href="#" data-soon="Канал в Дзене">Дзен</a><a class="dd-item" href="#" data-soon="Rutube-канал">Rutube</a></div></div>' +
      '<span class="vsep"></span><button data-lang>' + I("globe") + "RU</button><button data-currency>" + I("dollar") + S.settings.currency + "</button></div></div></div>";
  }

  /* ---------------- Сборка страницы ---------------- */
  // NK.layout({ header: 'auto'|'guest'|'buyer'|'seller'|'none', cats: true, activeCat, footer: true })
  NK.layout = function (o) {
    o = o || {};
    let kind = o.header || "auto";
    if (kind === "auto") kind = !NK.isLogged() ? "guest" : NK.mode() === "seller" ? "seller" : "buyer";
    const hdr = $("#site-header");
    if (hdr && kind !== "none") {
      hdr.className = "site-header";
      hdr.innerHTML = (kind === "guest" ? headerGuest() : kind === "seller" ? headerSeller() : headerBuyer()) + (o.cats !== false && kind !== "seller" ? catBar(o.activeCat) : "");
      document.body.insertAdjacentHTML("beforeend", mobileMenu());
    }
    const ftr = $("#site-footer");
    if (ftr && o.footer !== false) { ftr.className = "site-footer"; ftr.innerHTML = footer(); }
    bindCatBar();
    bindHeaderScroll();
    bindReveal();
  };
  function bindHeaderScroll() {
    const hdr = $("#site-header");
    if (!hdr) return;
    const heroSearch = $(".hero-search");
    const hs = $(".header-search", hdr);
    const onScroll = () => {
      hdr.classList.toggle("is-scrolled", window.scrollY > 12);
      if (hs && heroSearch) {
        const r = heroSearch.getBoundingClientRect();
        hs.classList.toggle("is-hero-hidden", r.bottom > 80);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  NK.crumbs = function (items) {
    return '<nav class="crumbs" aria-label="Хлебные крошки"><a href="' + (NK.isLogged() ? (NK.mode() === "seller" ? "seller-profile.html" : "catalog.html") : "index.html") + '" aria-label="Главная">' + I("home") + "</a>" +
      items.map((it, i) => '<span class="sep">/</span>' + (it[1] && i < items.length - 1 ? '<a href="' + it[1] + '">' + esc(it[0]) + "</a>" : "<span>" + esc(it[0]) + "</span>")).join("") + "</nav>";
  };

  function bindCatBar() {
    const sc = $(".cat-scroll"), nx = $(".cat-next");
    if (!sc || !nx) return;
    const upd = () => { const end = sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 4; sc.classList.toggle("at-end", end); nx.style.display = sc.scrollWidth > sc.clientWidth + 4 ? "" : "none"; nx.innerHTML = end ? I("left") : I("right"); };
    nx.addEventListener("click", () => { const end = sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 4; sc.scrollBy({ left: end ? -sc.scrollWidth : sc.clientWidth * 0.7 }); });
    sc.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    upd();
    // Прокручиваем к активной категории, только если она не видна целиком
    const act = $(".cat-link.is-active", sc); if (act && act.offsetLeft + act.offsetWidth > sc.clientWidth - 48) { sc.scrollLeft = act.offsetLeft - 40; upd(); }
  }
  function bindReveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-in")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
  }
  NK.bindReveal = bindReveal;

  /* ---------------- Глобальные клики ---------------- */
  document.addEventListener("click", function (e) {
    const t = e.target;
    // выпадающие меню
    const ddBtn = t.closest("[data-dd]");
    if (ddBtn) {
      const dd = ddBtn.closest(".dd"); const open = dd.classList.contains("is-open");
      $$(".dd.is-open").forEach((d) => d.classList.remove("is-open"));
      if (!open) {
        dd.classList.add("is-open");
        // На телефоне меню фиксированное — ставим его сразу под нажатой кнопкой
        const panel = $(".dd-panel", dd);
        if (panel && getComputedStyle(panel).position === "fixed") {
          const r = ddBtn.getBoundingClientRect();
          const below = r.bottom + 8, h = panel.offsetHeight;
          panel.style.top = (below + h > innerHeight - 8 ? Math.max(8, r.top - h - 8) : below) + "px";
          panel.style.bottom = "auto";
        } else if (panel) { panel.style.top = ""; panel.style.bottom = ""; }
      }
      ddBtn.setAttribute("aria-expanded", String(!open));
      e.preventDefault(); return;
    }
    if (!t.closest(".dd-panel")) $$(".dd.is-open").forEach((d) => d.classList.remove("is-open"));

    if (t.closest("[data-burger]")) { const m = $("#mobile-menu"); m.classList.add("is-open"); m.setAttribute("aria-hidden", "false"); document.body.classList.add("is-locked"); return; }
    if (t.closest("[data-burger-close]")) { const m = $("#mobile-menu"); m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true"); document.body.classList.remove("is-locked"); return; }
    if (t.closest("[data-logout]")) { NK.logout(); return; }
    // Кнопки «войти» / «Регистрация» открывают окно поверх страницы (ссылки на login.html остаются запасным вариантом)
    const au = t.closest("[data-auth]");
    if (au && !NK.isLogged()) { e.preventDefault(); const mm = $("#mobile-menu.is-open"); if (mm) $("[data-burger-close]").click(); NK.openAuth(au.dataset.auth || "login", { role: au.dataset.role }); return; }
    const sw = t.closest("[data-switch]"); if (sw) { NK.setMode(sw.dataset.switch); return; }
    if (t.closest("[data-readall]")) { S.notifs.forEach((n) => (n.read = true)); NK.save(); $$(".dot-badge").forEach((b) => b.remove()); t.closest("[data-readall]").remove(); $$("[data-notif] > span:first-child").forEach((s) => (s.style.background = "transparent")); return; }
    const nt = t.closest("[data-notif]"); if (nt) { const n = S.notifs.find((x) => x.id === nt.dataset.notif); if (n) { n.read = true; NK.save(); } }
    const soon = t.closest("[data-soon]"); if (soon) { e.preventDefault(); NK.toast(soon.dataset.soon + " — ссылка появится после запуска"); return; }
    if (t.closest("[data-lang]")) {
      NK.modal({ title: "Язык интерфейса", body: '<div class="form-grid"><label class="radio-card"><input type="radio" name="lang" checked> Русский</label><label class="radio-card"><input type="radio" name="lang" value="en"> English <span class="small muted" style="margin-left:auto">скоро</span></label></div>',
        actions: '<button class="btn btn-dark" data-close>Готово</button>', onOpen: (m) => m.querySelector('[value="en"]').addEventListener("change", () => NK.toast("Английская версия появится позже")) });
      return;
    }
    if (t.closest("[data-currency]")) {
      NK.modal({ title: "Валюта", text: "Цены будут показаны в выбранной валюте (курс для примера).", body: '<div class="form-grid">' + Object.keys(RATES).map((c) => '<label class="radio-card"><input type="radio" name="cur" value="' + c + '"' + (S.settings.currency === c ? " checked" : "") + "> " + c + ' <span class="small muted" style="margin-left:auto">' + RATES[c][1] + "</span></label>").join("") + "</div>",
        actions: '<button class="btn btn-dark" data-ok>Применить</button>', onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => { S.settings.currency = m.querySelector("input:checked").value; NK.save(); close(); location.reload(); }) });
      return;
    }
    // избранное на карточке
    const fav = t.closest("[data-fav]");
    if (fav) { e.preventDefault(); e.stopPropagation(); const on = NK.toggleFav(fav.dataset.fav); if (on !== null) $$('[data-fav="' + fav.dataset.fav + '"]').forEach((b) => { b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); }); return; }
    // листалка картинок внутри карточки
    const arr = t.closest(".svc-arrow");
    if (arr) { e.preventDefault(); e.stopPropagation(); slideCard(arr.closest(".svc-media"), arr.classList.contains("next") ? 1 : -1); return; }
    // карусели
    const cb = t.closest("[data-carousel]");
    if (cb) { const tr = $(cb.dataset.carousel); if (tr) tr.scrollBy({ left: (cb.dataset.dir === "prev" ? -1 : 1) * tr.clientWidth * 0.9 }); return; }
    // табы
    const tab = t.closest("[data-tab]");
    if (tab) {
      const group = tab.closest("[data-tabs]");
      $$("[data-tab]", group).forEach((b) => { b.classList.toggle("is-active", b === tab); b.setAttribute("aria-selected", String(b === tab)); });
      const scope = group.dataset.tabs ? $(group.dataset.tabs) : document;
      $$("[data-panel]", scope).forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
      group.dispatchEvent(new CustomEvent("tabchange", { detail: tab.dataset.tab }));
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $$(".dd.is-open").forEach((d) => d.classList.remove("is-open")); const m = $("#mobile-menu.is-open"); if (m) $("[data-burger-close]").click(); } });

  function slideCard(media, dir) {
    const sl = $(".svc-slides", media); const n = sl.children.length;
    let i = (+media.dataset.i || 0) + dir; i = (i + n) % n; media.dataset.i = i;
    sl.style.transform = "translateX(" + -i * 100 + "%)";
    $$(".svc-dots i", media).forEach((d, k) => d.classList.toggle("is-on", k === i));
  }

  /* ---------------- Карточка услуги ---------------- */
  NK.cardHTML = function (s) {
    const f = NK.fl(s.fl) || { name: "—" };
    const on = NK.isFav(s.id);
    const online = f.lastSeen === "в сети";
    const n = s.images && s.images.length > 1 ? Math.min(5, s.images.length) : 1;
    const slides = Array.from({ length: n }, (_, i) => '<img src="' + NK.cover(s, i) + '" alt=""' + (i ? ' loading="lazy"' : "") + ">").join("");
    const days = s.packages && s.packages[0] ? s.packages[0].days : 3;
    const badge = f.level === "Топ"
      ? '<span class="svc-level is-top">' + I("star", "ic-2xs") + "Топ</span>"
      : f.level === "Проверен"
        ? '<span class="svc-level is-pro">' + I("check", "ic-2xs") + "Проверен</span>"
        : "";
    return '<article class="svc-card">' +
      '<a class="stretched" href="service.html?id=' + s.id + '" aria-label="' + esc(s.title) + '"></a>' +
      '<div class="svc-media"><div class="svc-slides">' + slides + "</div>" +
      (n > 1 ? '<button class="svc-arrow prev" type="button" aria-label="Предыдущее фото">' + I("left") + '</button><button class="svc-arrow next" type="button" aria-label="Следующее фото">' + I("right") + "</button>" +
        '<div class="svc-dots">' + Array.from({ length: n }, (_, i) => "<i" + (i ? "" : ' class="is-on"') + "></i>").join("") + "</div>" : "") +
      '<button class="fav-btn' + (on ? " is-on" : "") + '" type="button" data-fav="' + s.id + '" aria-pressed="' + on + '" aria-label="В избранное">' + I("heart") + "</button></div>" +
      '<div class="svc-body"><a class="svc-seller" href="' + (s.fl === "me" ? "seller-profile.html" : "freelancer.html?id=" + s.fl) + '"><span class="avatar-sq' + (online ? " is-online" : "") + '" style="background:' + (f.color || "#262626") + '">' + esc(f.name[0]) + '</span><span class="svc-seller-name">' + esc(f.name) + "</span>" + badge + "</a>" +
      '<p class="svc-title">' + esc(s.title) + "</p>" +
      '<div class="svc-meta-row"><span class="rating">' + I("star", "ic-xs") + '<b>' + (s.rating ? s.rating.toFixed(1) : "Новая") + "</b>" + (s.reviews ? '<span class="count">(' + s.reviews + ")</span>" : "") + "</span></div>" +
      '<div class="svc-foot"><span class="svc-delivery">' + I("clock", "ic-xs") + "от " + days + " дн.</span><span class=\"svc-price\">От <b>" + NK.money(s.price, { round: true }) + "</b></span></div></div></article>";
  };

  /* ---------------- Отзывы ---------------- */
  NK.reviewsHTML = function (list) {
    return list.map((r) => '<article class="review"><div class="review-head"><span class="avatar" style="--size:36px;background:' + r.color + '">' + esc(r.author[0]) + '</span><div><b>' + esc(r.author) + "</b><small>" + esc(r.country) + '</small></div><div class="meta">' + NK.starsHTML(r.stars) + " <b>" + r.stars + "</b><br>" + esc(r.when) + "</div></div>" +
      '<p class="review-text">' + esc(r.text) + '</p><div class="review-facts"><div><b>' + esc(r.price) + "</b>Цена</div><div><b>" + esc(r.duration) + "</b>Продолжительность</div></div></article>").join("");
  };
  NK.ratingBars = function (counts) {
    const max = Math.max(1, Math.max.apply(null, counts));
    return '<div class="bars">' + [5, 4, 3, 2, 1].map((s, i) => '<button class="bar-row" data-filter-stars="' + s + '"><span>' + s + ' ★</span><span class="track"><span style="width:' + Math.round((counts[i] / max) * 100) + '%"></span></span><span class="muted">(' + counts[i] + ")</span></button>").join("") + "</div>";
  };

  /* ---------------- Загрузка картинок (превью в браузере) ---------------- */
  // API: в боевой версии файлы отправляются на сервер (multipart/form-data)
  NK.bindUploader = function (root, onChange, max) {
    const input = $("input[type=file]", root);
    const files = [];
    const add = (list) => Array.from(list).slice(0, (max || 6) - files.length).forEach((f) => {
      if (!/^image\//.test(f.type)) { NK.toast("Можно загружать только изображения"); return; }
      const r = new FileReader();
      r.onload = () => { downscale(r.result, (url) => { files.push(url); onChange(files); }); };
      r.readAsDataURL(f);
    });
    input.addEventListener("change", () => { add(input.files); input.value = ""; });
    root.addEventListener("dragover", (e) => { e.preventDefault(); root.classList.add("is-drag"); });
    root.addEventListener("dragleave", () => root.classList.remove("is-drag"));
    root.addEventListener("drop", (e) => { e.preventDefault(); root.classList.remove("is-drag"); add(e.dataTransfer.files); });
    return files;
  };
  function downscale(url, cb) { // уменьшаем, чтобы влезть в localStorage
    const img = new Image();
    img.onload = () => { const w = Math.min(800, img.width), h = Math.round(img.height * (w / img.width)); const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h); try { cb(c.toDataURL("image/jpeg", 0.75)); } catch (e) { cb(url); } };
    img.onerror = () => cb(url);
    img.src = url;
  }

  /* ---------------- Открыть чат с фрилансером ---------------- */
  // API: POST /chats { with, topic } → { id }
  NK.openChat = function (flId, topic) {
    if (!NK.isLogged()) { NK.authPrompt("Войдите, чтобы написать фрилансеру"); return; }
    let c = S.chats.find((x) => x.with === flId);
    if (!c) { c = { id: uid("c"), with: flId, topic: topic || "Новый диалог", unread: 0, msgs: [] }; S.chats.unshift(c); NK.save(); }
    location.href = "messages.html?chat=" + c.id;
  };
  NK.share = function () {
    const url = location.href;
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(() => {}); return; }
    try { navigator.clipboard.writeText(url).then(() => NK.toast("Ссылка скопирована")); } catch (e) { NK.toast("Ссылка: " + url); }
  };

  /* ---------------- Чат: имитация ответа собеседника ---------------- */
  // API: в боевой версии — WebSocket/long-polling, ответы пишет живой человек.
  NK.fakeReply = function (chat, cb) {
    const answers = ["Принято, спасибо! Посмотрю и вернусь с ответом сегодня.", "Да, так можно сделать. Добавлю в работу.", "Отличный вопрос — пришлю пару вариантов на выбор.", "Хорошо, договорились."];
    setTimeout(() => { chat.msgs.push({ from: "them", text: answers[Math.floor(Math.random() * answers.length)], t: now() }); NK.save(); cb && cb(); }, 1600);
  };
})();
