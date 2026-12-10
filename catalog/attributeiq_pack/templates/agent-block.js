(function () {
  /* Opens and closes the AttributeIQ details window. Theme- and framework-independent: one listener
     on the document, so it also works for blocks rendered after page load (client-side navigation,
     re-rendered product sections). Uses the browser's own <dialog>: Esc closes it, and so does a
     click outside the sheet. The text is already in the page HTML; this script never changes it.
     Contract: [data-hygaar-geo-open] opens the <dialog> inside the same [data-hygaar-geo-block];
     [data-hygaar-geo-close] closes it. */
  if (window.__hygaarGeoDialog) return;
  window.__hygaarGeoDialog = true;

  function close(dialog) {
    if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open");
    if (dialog.__hygaarOpener && dialog.__hygaarOpener.isConnected) dialog.__hygaarOpener.focus();
  }

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var opener = target.closest("[data-hygaar-geo-open]");
    if (opener) {
      var block = opener.closest("[data-hygaar-geo-block]");
      var dialog = block && block.querySelector("dialog");
      if (!dialog) return;
      dialog.__hygaarOpener = opener;
      if (typeof dialog.showModal === "function") { if (!dialog.open) dialog.showModal(); }
      else dialog.setAttribute("open", "");
      return;
    }
    var open = target.closest("dialog.hygaar-geo__dialog");
    if (open && (target === open || target.closest("[data-hygaar-geo-close]"))) close(open);
  });
})();
