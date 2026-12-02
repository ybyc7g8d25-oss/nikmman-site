/* Страницы входа и регистрации — та же карточка, что и во всплывающем окне.
   Используются, когда на вход переводит ссылка (например, закрытый раздел → login.html?next=…).
   Логика формы — NK.bindAuth в js/app.js */
(function () {
  const { $, param } = NK.util;
  const next = param("next");
  if (NK.isLogged()) { location.replace(next || "catalog.html"); return; }
  NK.layout({ header: "guest", footer: false });
  const mode = location.pathname.endsWith("register.html") ? "register" : "login";
  $("#main").innerHTML = '<div class="auth-page-wrap"><div class="modal modal-auth auth-static">' + NK.authCardHTML(mode, { role: param("role") }) + "</div></div>";
  NK.bindAuth($(".auth-card"), mode, { next: next, role: param("role") });
})();
