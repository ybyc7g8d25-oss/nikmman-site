/* «Как это работает» — сюда ведёт карточка «простые шаги…» с главной */
(function () {
  const { $ } = NK.util;
  const I = NK.icon;
  NK.layout({ header: "auto" });
  const clients = [
    ["search", "Найдите услугу", "Воспользуйтесь поиском или выберите категорию. Сравните исполнителей по рейтингу, отзывам и цене."],
    ["message", "Обсудите детали", "Напишите исполнителю в чат до заказа — уточните сроки, формат и пожелания."],
    ["shield", "Оплатите безопасно", "Деньги резервируются на платформе и не уходят исполнителю, пока вы не примете работу."],
    ["check", "Примите результат", "Проверьте работу, попросите правки, если нужно, и оставьте отзыв."],
  ];
  const fls = [
    ["user", "Заполните профиль", "Фото, описание, навыки и портфолио — сильный профиль получает в 3 раза больше заказов."],
    ["grid", "Опубликуйте услугу", "Опишите, что делаете, задайте три пакета с ценами и сроками, добавьте примеры работ."],
    ["bag", "Получайте заказы", "Отвечайте клиентам быстро — время ответа влияет на позицию в поиске."],
    ["dollar", "Выводите деньги", "После приёмки работы деньги доступны к выводу через 3 дня на карту или кошелёк."],
  ];
  const steps = (arr) => '<ol class="how-steps">' + arr.map((s, i) => '<li class="reveal"><span class="how-num">0' + (i + 1) + '</span><span class="how-ic">' + I(s[0]) + "</span><h3 class=\"h4\">" + s[1] + '</h3><p class="small muted">' + s[2] + "</p></li>").join("") + "</ol>";
  $("#main").innerHTML =
    '<section class="how-hero"><img src="assets/img/tips-steps.jpg" alt=""><div class="wrap"><p class="tiny" style="letter-spacing:.08em">ПРОСТЫЕ ШАГИ</p><h1 class="h1 mt-16">Как работает <span class="brand-word">НИКМАНН</span></h1><p class="lead mt-16">Безопасные сделки между клиентами и фрилансерами — от поиска до оплаты.</p>' +
    '<div class="tabs mt-32" data-tabs role="tablist"><button class="tab is-active" data-tab="clients">Для клиентов</button><button class="tab" data-tab="freelancers">Для фрилансеров</button></div></div></section>' +
    '<div class="wrap"><div data-panel="clients">' + steps(clients) + '<div class="center mt-48"><a class="btn btn-dark btn-lg" href="search.html">Найти исполнителя</a></div></div>' +
    '<div data-panel="freelancers" id="freelancers" hidden>' + steps(fls) + '<div class="center mt-48"><a class="btn btn-dark btn-lg" href="become-freelancer.html">Стать фрилансером</a></div></div>' +
    '<section class="section"><div class="how-safe panel-soft"><div><h2 class="h2-bold">Безопасная сделка</h2><p class="svc-text">Оплата хранится на платформе до тех пор, пока вы не подтвердите, что работа выполнена. Если что-то пошло не так — откройте спор, и поддержка поможет разобраться.</p><div class="row mt-24" style="flex-wrap:wrap"><a class="btn btn-light" href="info.html?p=security">Подробнее о безопасности</a><a class="btn btn-ghost" href="help.html">Вопросы и ответы</a></div></div><img src="assets/img/safe-3.jpg" alt=""></div></section></div>';
  if (location.hash === "#freelancers") $('[data-tab="freelancers"]').click();
  NK.bindReveal();
})();
