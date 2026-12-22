/* About page: contact form check. Shows an error under each field that needs a fix,
   then opens the visitor's e-mail app with the message ready to send (no server). */
(function () {
  "use strict";
  var form = document.querySelector("[data-contact]");
  if (!form) return;
  var status = form.querySelector(".form-status");
  function check(field, ok, msg) {
    var wrap = field.closest(".field"), err = wrap.querySelector(".err");
    wrap.classList.toggle("has-error", !ok);
    field.setAttribute("aria-invalid", String(!ok));
    err.textContent = ok ? "" : msg;
    return ok;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var n = form.elements.name, m = form.elements.email, t = form.elements.message;
    var ok = check(n, n.value.trim().length > 1, "Please enter your name.");
    ok = check(m, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.value.trim()), "Enter a full email address, for example name@example.com") && ok;
    ok = check(t, t.value.trim().length >= 10, "Write at least 10 characters.") && ok;
    if (!ok) { status.textContent = "Fields marked in red need a fix."; form.querySelector("[aria-invalid=true]").focus(); return; }
    var to = form.getAttribute("data-to");
    location.href = "mailto:" + to + "?subject=" + encodeURIComponent("Blue Whale Sanctuary: message from " + n.value.trim()) +
      "&body=" + encodeURIComponent(t.value.trim() + "\n\n" + n.value.trim() + " · " + m.value.trim());
    status.textContent = "Thank you! Your e-mail app should open with the message ready to send.";
  });
})();
