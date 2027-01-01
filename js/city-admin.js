/* Reported Open City chat lines on the admin page. */
(function () {
  "use strict";
  var NP = window.NPCME, t = NP.t, DB = window.NPDB, before = window.NPX && window.NPX.admin;
  if (!window.NPX) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) { e.textContent = text; e.setAttribute("dir", "auto"); } return e; }
  window.NPX.admin = function (box, rerender) {
    if (before) before(box, rerender);
    if (!DB.rpc) return;
    DB.rpc("city_reports").then(function (items) {
      if (!box.isConnected) return;
      var s = el("section", "card psec"); s.appendChild(el("h3", "", t("ct.reports") + " (" + items.length + ")"));
      items.forEach(function (m) {
        var d = el("div", "entry"), row = el("div", "row"); d.appendChild(el("div", "tag", "@" + m.handle)); d.appendChild(el("p", "", m.body));
        [["ch.delete", true], ["ad.dismiss", false]].forEach(function (a) { var b = el("button", "btn", t(a[0])); b.type = "button"; b.addEventListener("click", function () { DB.rpc("city_moderate", { m: m.id, remove: a[1] }).then(rerender).catch(function () { NP.toast(t("er.server")); }); }); row.appendChild(b); });
        d.appendChild(row); s.appendChild(d);
      });
      if (!items.length) s.appendChild(el("p", "verdict", t("ad.none")));
      box.appendChild(s);
    }).catch(function () {});
  };
})();
