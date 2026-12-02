/* Сообщения
   API: GET /chats · GET /chats/:id/messages · POST /chats/:id/messages · WebSocket для новых сообщений */
(function () {
  const { $, $$, esc, param, fmtTime, fmtDate } = NK.util;
  const I = NK.icon;
  if (!NK.requireAuth()) return;
  NK.layout({ header: "auto", cats: false, footer: false });
  const S = NK.state();
  let cur = S.chats.find((c) => c.id === param("chat")) || (window.innerWidth > 900 ? S.chats[0] : null);
  let filter = "all", q = "", replyTo = null;

  $("#main").innerHTML = '<div class="wrap">' + NK.crumbs([["Сообщения"]]) +
    '<div class="chat-app' + (cur ? " has-chat" : "") + '" id="app">' +
      '<aside class="chat-list"><h1 class="h3">Чат</h1><p class="tiny muted">Уточните условия сделки</p>' +
        '<div class="row-between mt-16"><div class="dd"><button class="sort-btn" data-dd style="border:0;padding-left:0"><span id="flabel">Все сообщения</span>' + I("down", "ic-xs") + '</button><div class="dd-panel"><button class="dd-item" data-filter="all">Все сообщения</button><button class="dd-item" data-filter="unread">Непрочитанные</button><button class="dd-item" data-filter="starred">Избранные</button></div></div>' +
        '<button class="icon-btn" id="search-toggle" aria-label="Поиск по чатам">' + I("search", "ic-sm") + '</button></div><input class="input" id="chat-q" placeholder="Поиск по имени" hidden style="min-height:38px;margin-top:8px"><ul id="threads" class="threads"></ul></aside>' +
      '<section class="chat-main" id="chat-main"></section>' +
      '<aside class="chat-info" id="chat-info"></aside>' +
    "</div></div>";

  function threads() {
    let list = S.chats.filter((c) => (filter === "unread" ? c.unread : filter === "starred" ? c.starred : true));
    if (q) list = list.filter((c) => NK.chatPeer(c).name.toLowerCase().includes(q));
    $("#threads").innerHTML = list.length ? list.map((c) => {
      const f = NK.chatPeer(c); const last = c.msgs[c.msgs.length - 1];
      return '<li><button class="thread' + (cur && c.id === cur.id ? " is-active" : "") + '" data-chat="' + c.id + '"><span class="avatar' + (f.lastSeen === "в сети" ? " is-online" : "") + '" style="--size:40px;background:' + f.color + '">' + esc(f.name[0]) + '</span><span class="grow"><span class="row-between"><b>' + esc(f.name) + (c.starred ? " ★" : "") + "</b>" + (last ? '<span class="tiny muted">' + fmtTime(last.t) + "</span>" : "") + '</span><em>' + esc(c.topic) + '</em><span class="thread-last">' + (last ? (last.from === "me" ? "Вы: " : "") + esc(last.text || "📎 Файл") : "Нет сообщений") + "</span></span>" + (c.unread ? '<span class="count-badge" style="position:static">' + c.unread + "</span>" : "") + "</button></li>";
    }).join("") : '<li class="tiny muted" style="padding:20px 4px">Чатов не найдено</li>';
  }

  function chat() {
    const main = $("#chat-main"), info = $("#chat-info");
    $("#app").classList.toggle("has-chat", !!cur);
    if (!cur) { main.innerHTML = '<div class="empty" style="margin:auto"><div class="empty-ic">' + I("message") + "</div><h3>Выберите диалог</h3><p>Или найдите исполнителя и нажмите «Связаться».</p><a class=\"btn btn-dark\" href=\"search.html\">Найти исполнителя</a></div>"; info.innerHTML = ""; return; }
    cur.unread = 0; NK.save();
    const left = S.chats.reduce((a, c) => a + (c.unread || 0), 0);
    $$(".site-header .count-badge").forEach((b) => { if (left) b.textContent = left; else b.hidden = true; });
    const f = NK.chatPeer(cur);
    let lastDay = "";
    const msgs = cur.msgs.map((m, i) => {
      const day = fmtDate(m.t); let sep = "";
      if (day !== lastDay) { sep = '<div class="day-sep">' + day + "</div>"; lastDay = day; }
      return sep + '<div class="msg ' + (m.from === "me" ? "from-me" : "") + '">' + (m.from !== "me" ? '<span class="avatar" style="--size:32px;background:' + f.color + '">' + esc(f.name[0]) + "</span>" : "") +
        '<div class="bubble">' + (m.quote ? '<div class="quote">' + esc(m.quote) + "</div>" : "") + (m.file ? '<div class="msg-file">' + I("file", "ic-sm") + esc(m.file) + "</div>" : "") + (m.text ? "<p>" + esc(m.text) + "</p>" : "") + '<span class="msg-time">' + fmtTime(m.t) + "</span></div>" +
        '<button class="msg-reply" data-reply="' + i + '" aria-label="Ответить">' + I("reply", "ic-xs") + "</button></div>";
    }).join("");
    main.innerHTML = '<header class="chat-head"><button class="icon-btn" id="back" aria-label="Назад к списку">' + I("arrowL") + '</button><span class="avatar" style="--size:44px;background:' + f.color + '">' + esc(f.name[0]) + '</span><div class="grow"><b>' + esc(f.name) + ' <span class="tiny muted" style="font-weight:400">' + (f.lastSeen === "в сети" ? "в сети" : "был(а) " + esc(f.lastSeen || "недавно")) + '</span></b><p class="small">' + esc(cur.topic) + "</p></div>" +
      '<button class="icon-btn" id="star" aria-label="В избранные чаты" aria-pressed="' + !!cur.starred + '">' + (cur.starred ? '<svg class="ic" viewBox="0 0 24 24" fill="#f2b01e"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>' : I("star", "ic", ' style="color:transparent;stroke:#000"')) + "</button>" +
      '<div class="dd"><button class="icon-btn" data-dd aria-label="Ещё">' + I("more") + '</button><div class="dd-panel right">' + (f.id ? '<a class="dd-item" href="freelancer.html?id=' + f.id + '">' + I("user") + "Профиль</a>" : "") + '<button class="dd-item" id="mark-unread">' + I("mail") + 'Отметить непрочитанным</button><button class="dd-item" id="del-chat">' + I("trash") + "Удалить чат</button></div></div></header>" +
      '<div class="msgs" id="msgs">' + (msgs || '<p class="center muted small" style="margin:auto">Напишите первое сообщение — например, опишите задачу и сроки.</p>') + '<div class="typing" id="typing" hidden><span></span><span></span><span></span></div></div>' +
      '<div class="reply-bar" id="reply-bar" hidden></div>' +
      '<form class="composer" id="composer"><label class="icon-btn" aria-label="Прикрепить файл">' + I("plus") + '<input type="file" id="file" hidden></label><input class="composer-input" id="text" placeholder="Сообщение" autocomplete="off" aria-label="Сообщение"><label class="icon-btn" aria-label="Отправить фото">' + I("camera") + '<input type="file" accept="image/*" id="photo" hidden></label><button type="button" class="icon-btn" id="mic" aria-label="Голосовое">' + I("mic") + '</button><button class="icon-btn send-btn" aria-label="Отправить">' + I("send", "ic-sm") + "</button></form>";
    info.innerHTML = '<h2 class="h4">О собеседнике</h2><p class="small mt-8"><b>' + esc(f.name) + '</b></p><dl class="info-dl"><dt>Страна</dt><dd>' + esc(f.country || "—") + "</dd>" + (f.langs || []).map((l) => "<dt>" + esc(l[0]) + "</dt><dd>" + esc(l[1]) + "</dd>").join("") + '</dl><div class="divider"></div><dl class="info-dl"><dt>Время ответа</dt><dd>' + esc(f.response || "—") + "</dd>" + (f.rating ? "<dt>Рейтинг</dt><dd>★ " + f.rating + ' <span class="muted">(' + f.reviews + ")</span></dd>" : "") + "</dl>" +
      (f.id ? '<a class="btn btn-light btn-block btn-sm mt-24" href="freelancer.html?id=' + f.id + '">Открыть профиль</a>' : "");
    const box = $("#msgs"); box.scrollTop = box.scrollHeight;
    bindChat();
    threads();
  }

  function send(text, file) {
    if (!text && !file) return;
    cur.msgs.push({ from: "me", text: text, file: file, quote: replyTo, t: Date.now() });
    replyTo = null; NK.save(); chat();
    $("#text").focus();
    const typing = $("#typing"); setTimeout(() => { if (typing) { typing.hidden = false; $("#msgs").scrollTop = 1e6; } }, 500);
    const c = cur;
    NK.fakeReply(c, () => { if (cur === c) chat(); else threads(); });
  }
  function bindChat() {
    $("#composer").addEventListener("submit", (e) => { e.preventDefault(); const v = $("#text").value.trim(); send(v); });
    $("#file").addEventListener("change", (e) => { const fl = e.target.files[0]; if (fl) send("", fl.name); });
    $("#photo").addEventListener("change", (e) => { const fl = e.target.files[0]; if (fl) send("", fl.name); });
    $("#mic").addEventListener("click", () => NK.toast("Голосовые сообщения подключит программист"));
    $("#back").addEventListener("click", () => { cur = null; history.replaceState(null, "", "messages.html"); chat(); threads(); });
    $("#star").addEventListener("click", () => { cur.starred = !cur.starred; NK.save(); chat(); });
    $("#mark-unread").addEventListener("click", () => { cur.unread = 1; NK.save(); const c = cur; cur = null; chat(); threads(); NK.toast("Чат «" + NK.chatPeer(c).name + "» отмечен непрочитанным"); });
    $("#del-chat").addEventListener("click", () => NK.confirm({ title: "Удалить чат?", text: "История переписки будет удалена только у вас.", ok: "Удалить", danger: true, onOk: () => { S.chats = S.chats.filter((c) => c !== cur); NK.save(); cur = null; chat(); threads(); } }));
    $$("[data-reply]").forEach((b) => b.addEventListener("click", () => {
      const m = cur.msgs[+b.dataset.reply]; replyTo = (m.text || m.file || "").slice(0, 80);
      const bar = $("#reply-bar"); bar.hidden = false; bar.innerHTML = I("reply", "ic-sm") + '<span class="grow">' + esc(replyTo) + '</span><button class="icon-btn" aria-label="Отменить ответ">' + I("x", "ic-sm") + "</button>";
      bar.querySelector("button").addEventListener("click", () => { replyTo = null; bar.hidden = true; });
      $("#text").focus();
    }));
  }

  $("#threads").addEventListener("click", (e) => { const b = e.target.closest("[data-chat]"); if (!b) return; cur = S.chats.find((c) => c.id === b.dataset.chat); history.replaceState(null, "", "messages.html?chat=" + cur.id); chat(); });
  $$("[data-filter]").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.filter; $("#flabel").textContent = b.textContent; b.closest(".dd").classList.remove("is-open"); threads(); }));
  $("#search-toggle").addEventListener("click", () => { const i = $("#chat-q"); i.hidden = !i.hidden; if (!i.hidden) i.focus(); });
  $("#chat-q").addEventListener("input", (e) => { q = e.target.value.trim().toLowerCase(); threads(); });
  threads(); chat();
})();
