export function setupDrawer(menu, openButton, status) {
  const closeButton = menu.querySelector("[data-menu-close]");
  // 31 Dec 2026 (Nick): a menu never pages. When the rows do not fit, the
  // panel scrolls as one continuous list, exactly as the Portal drawer does.
  // Pagination was removed from the markup, this script and the stylesheet.

  const setMenu = (open) => {
    if (!menu || !openButton) return;
    menu.hidden = !open;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menu.inert = !open;
    openButton.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
    if (open) {
      const logo = menu.querySelector(".mobile-menu-logo");
      if (logo) logo.loading = "eager";
      if (menu.hidden) return;
      // Flush the close button's rendered state after removing hidden and inert.
      // Focus must not depend on an animation frame or a visibility transition.
      closeButton?.getBoundingClientRect();
      closeButton?.focus({ preventScroll: true });
    } else openButton.focus({ preventScroll: true });
  };

  closeButton?.addEventListener("click", () => setMenu(false));
  menu?.addEventListener("click", (event) => {
    const target = event.target;
    if (target === menu || target instanceof Element && target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (!menu?.classList.contains("is-open")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setMenu(false);
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = [...menu.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )].filter((element) => !element.hasAttribute("hidden") && element.getClientRects().length > 0);
    if (focusable.length === 0) {
      event.preventDefault();
      closeButton?.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !menu.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !menu.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  return () => setMenu(true);
}
