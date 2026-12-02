/* Помощь / FAQ — сюда ведёт поле «остались вопросы? спросите, что угодно» с главной
   API: GET /help/articles?q= · POST /support/tickets */
(function () {
  const { $, $$, esc, param } = NK.util;
  const I = NK.icon;
  NK.layout({ header: "auto" });
  const faq = NK.data.faq;
  const groups = Array.from(new Set(faq.map((f) => f.group)));
  let q = param("q") || "", group = "";

  $("#main").innerHTML = '<section class="help-hero"><div class="wrap"><h1 class="h1">Чем вам помочь?</h1><form class="hero-search mt-32" id="hs" role="search" style="margin-inline:auto"><input type="search" id="hq" placeholder="спросите, что угодно" value="' + esc(q) + '" aria-label="Поиск по вопросам"><button aria-label="Найти">' + I("search") + "</button></form>" +
    '<div class="chip-row mt-24" style="justify-content:center" id="groups"><button class="chip is-active" data-g="">Все</button>' + groups.map((g) => '<button class="chip" data-g="' + g + '">' + g + "</button>").join("") + "</div></div></section>" +
    '<div class="wrap help-wrap" id="all"><div id="faq"></div>' +
    '<section class="panel-soft mt-48 help-contact"><div><h2 class="h3">Не нашли ответ?</h2><p class="small muted mt-8">Напишите в поддержку — отвечаем ежедневно с 9:00 до 23:00 по Москве.</p></div><button class="btn btn-dark" id="ticket">' + I("message", "ic-sm") + "Написать в поддержку</button></section></div>";

  function render() {
    const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const list = faq.filter((f) => (!group || f.group === group) && (!words.length || words.some((w) => (f.q + " " + f.a).toLowerCase().includes(w.slice(0, Math.max(3, w.length - 2))))));
    $("#faq").innerHTML = (q ? '<p class="small muted">Найдено: ' + list.length + "</p>" : "") + (list.length ? '<div class="accordion">' + list.map((f, i) => '<details class="acc"' + (q && i === 0 ? " open" : "") + '><summary>' + esc(f.q) + I("down", "ic-sm") + '</summary><div class="acc-body"><p>' + esc(f.a) + '</p><p class="tiny muted mt-16">Ответ помог? <button class="link" data-useful="1">Да</button> · <button class="link" data-useful="0">Нет</button></p></div></details>').join("") + "</div>"
      : '<div class="empty"><div class="empty-ic">' + I("help") + "</div><h3>Ничего не нашли</h3><p>Попробуйте другие слова или напишите в поддержку.</p></div>");
  }
  render();
  $("#hs").addEventListener("submit", (e) => { e.preventDefault(); q = $("#hq").value.trim(); render(); history.replaceState(null, "", "help.html" + (q ? "?q=" + encodeURIComponent(q) : "")); });
  $("#hq").addEventListener("input", (e) => { q = e.target.value.trim(); render(); });
  $("#groups").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (!b) return; group = b.dataset.g; $$("#groups .chip").forEach((c) => c.classList.toggle("is-active", c === b)); render(); });
  $("#faq").addEventListener("click", (e) => { const b = e.target.closest("[data-useful]"); if (b) { b.parentElement.textContent = b.dataset.useful === "1" ? "Спасибо за оценку!" : "Спасибо! Мы улучшим этот ответ."; } });
  $("#ticket").addEventListener("click", () => NK.modal({ title: "Обращение в поддержку",
    body: '<form id="tk" class="form-grid" novalidate>' + (NK.isLogged() ? "" : '<div class="field"><label for="tk-e">Email для ответа</label><input class="input" id="tk-e" type="email" data-rule="required email"></div>') + '<div class="field"><label for="tk-s">Тема</label><select class="select" id="tk-s"><option>Проблема с заказом</option><option>Оплата и возврат</option><option>Аккаунт и вход</option><option>Другое</option></select></div><div class="field"><label for="tk-t">Сообщение</label><textarea class="textarea" id="tk-t" data-rule="required min:10" placeholder="Опишите вопрос подробно, укажите номер заказа, если есть">' + esc(q) + "</textarea></div></form>",
    actions: '<button class="btn btn-light" data-close>Отмена</button><button class="btn btn-dark" data-ok>Отправить</button>',
    onOpen: (m, close) => m.querySelector("[data-ok]").addEventListener("click", () => { if (!NK.validate(m.querySelector("#tk"))) return; close(); NK.toast("Обращение отправлено. Ответим в течение дня"); }) }));
})();
