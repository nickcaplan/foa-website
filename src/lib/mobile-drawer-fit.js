export function setupDrawer(menu, openButton, status) {
  const closeButton = menu.querySelector("[data-menu-close]");
  const panel = menu.querySelector("[data-drawer-panel]");
  const header = panel?.querySelector(".mobile-menu-head");
  const rows = [...(panel?.querySelectorAll("[data-drawer-row]") ?? [])];
  const pager = panel?.querySelector("[data-drawer-pager]");
  const previous = pager?.querySelector("[data-drawer-previous]");
  const next = pager?.querySelector("[data-drawer-next]");
  const pageNumber = pager?.querySelector("[data-drawer-page]");
  let pages = [rows];
  let activePage = 0;

  function showPage(index, moveFocus = false) {
    if (!pager || !previous || !next || !pageNumber) return;
    activePage = Math.max(0, Math.min(index, pages.length - 1));
    const visible = pages[activePage];
    for (const row of rows) row.hidden = !visible.includes(row);
    pager.hidden = pages.length < 2;
    previous.disabled = activePage === 0;
    next.disabled = activePage === pages.length - 1;
    const label = `${activePage + 1} of ${pages.length}`;
    if (pageNumber.textContent !== label) pageNumber.textContent = label;
    if (moveFocus) visible[0]?.focus({ preventScroll: true });
  }

  function fitDrawer(keepPage = true) {
    if (!menu.classList.contains("is-open") || !panel || !header || !pager || !rows.length) return;
    const focused = document.activeElement;
    const anchor = focused instanceof HTMLAnchorElement && rows.includes(focused)
      ? focused : keepPage ? pages[activePage]?.[0] : undefined;
    // Measure the real, wrapping labels at the open panel's current width and
    // text size. Restore the active page synchronously before the next paint.
    for (const row of rows) row.hidden = false;
    pager.hidden = true;
    const rect = panel.getBoundingClientRect();
    const gutter = Number.parseFloat(getComputedStyle(panel).paddingBottom);
    const space = rect.bottom - gutter - header.getBoundingClientRect().bottom;
    const heights = rows.map(row => {
      const css = getComputedStyle(row);
      return row.getBoundingClientRect().height + Number.parseFloat(css.marginTop) + Number.parseFloat(css.marginBottom);
    });
    pages = [rows];
    if (heights.reduce((sum, height) => sum + height, 0) > space) {
      pager.hidden = false;
      const available = space - pager.getBoundingClientRect().height;
      const groups = [];
      // Keep the end of navigation and its two related calls to action together
      // when they fit on the same page. Smaller windows may need independent rows.
      const actionStart = rows.findIndex(row => row.classList.contains("mobile-menu-action"));
      const keepTogetherFrom = Math.max(0, actionStart - 1);
      const tailHeight = actionStart < 0 ? 0 : heights.slice(keepTogetherFrom).reduce((total, height) => total + height, 0);
      let batch = [];
      let used = 0;
      rows.forEach((row, i) => {
        const needed = i === keepTogetherFrom && tailHeight <= available ? Math.max(heights[i], tailHeight) : heights[i];
        if (batch.length && used + needed > available) {
          groups.push(batch);
          batch = [];
          used = 0;
        }
        batch.push(row);
        used += heights[i];
      });
      if (batch.length) groups.push(batch);
      if (heights.some(height => height > available)) {
        // There is insufficient space even for one row with the controls.
        // Do not leave a clipped or inaccessible drawer open.
        setMenu(false);
        if (status) status.textContent = "The menu needs more height. Make the window taller or rotate your device.";
        return;
      }
      pages = groups;
    }
    const matching = pages.findIndex(group => anchor && group.includes(anchor));
    showPage(matching < 0 ? 0 : matching);
    if (focused instanceof HTMLElement && menu.contains(focused) && !focused.getClientRects().length) {
      (pages[activePage][0] ?? closeButton)?.focus({ preventScroll: true });
    }
  }

  previous?.addEventListener("click", () => showPage(activePage - 1, true));
  next?.addEventListener("click", () => showPage(activePage + 1, true));
  const resizeProbe = panel?.querySelector("[data-drawer-resize-probe]");
  const fitObserver = new ResizeObserver(() => fitDrawer());
  if (panel) fitObserver.observe(panel);
  if (header) fitObserver.observe(header);
  if (resizeProbe) fitObserver.observe(resizeProbe);
  void document.fonts.ready.then(() => fitDrawer());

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
      fitDrawer(false);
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
