/* 404 */
(function () {
  const I = NK.icon;
  NK.layout({ header: "auto" });
  NK.util.$("#main").innerHTML = '<div class="wrap empty" style="padding:120px 20px"><p class="brand-word" style="font-size:96px;line-height:1">404</p><h1 class="h2-bold mt-24">Страница не найдена</h1><p>Возможно, ссылка устарела или услуга была удалена.</p><div class="row" style="justify-content:center;flex-wrap:wrap;margin-top:24px"><a class="btn btn-dark" href="index.html">На главную</a><a class="btn btn-light" href="search.html">' + I("search", "ic-sm") + "Поиск услуг</a></div></div>";
})();
