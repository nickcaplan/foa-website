import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
const source = await readFile(new URL("../src/lib/mobile-drawer-fit.js", import.meta.url), "utf8");
const script = source.replace(/^export function setupDrawer/m, "function setupDrawer");

function harness() {
  const frames = [];
  const classes = new Set();
  const focus = [];
  let dismiss;
  const menu = {
    hidden: true,
    inert: true,
    classList: {
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
      contains: (name) => classes.has(name),
    },
    getBoundingClientRect() { return { width: 300, height: 500 }; },
    setAttribute() {},
    addEventListener() {},
    querySelector: (selector) => selector === "[data-menu-close]" ? closeButton : null,
  };
  const openButton = { setAttribute() {}, addEventListener() {}, focus: () => focus.push("open") };
  const closeButton = {
    addEventListener(type, handler) { if (type === "click") dismiss = handler; },
    getBoundingClientRect() {
      assert.equal(menu.hidden, false);
      assert.equal(menu.inert, false);
      assert.equal(classes.has("is-open"), true);
      return { width: 40, height: 40 };
    },
    focus: () => focus.push("close"),
  };
  const document = {
    fonts: { ready: Promise.resolve() },
    body: { classList: { toggle() {} } },
    addEventListener() {},
  };
  const context = vm.createContext({
    document,
    menu,
    openButton,
    ResizeObserver: class { observe() {} },
    requestAnimationFrame: (callback) => frames.push(callback),
    getComputedStyle: () => ({ visibility: classes.has("is-open") ? "visible" : "hidden" }),
  });
  const openMenu = vm.runInContext(`${script}\nsetupDrawer(menu, openButton)`, context);
  return {
    menu,
    focus,
    frames,
    setMenu: (open) => open ? openMenu() : dismiss(),
  };
}

test("menu reveals and renders the close button before focusing without a queued frame", () => {
  const { menu, focus, frames, setMenu } = harness();
  setMenu(true);
  assert.equal(menu.inert, false);
  assert.equal(menu.hidden, false);
  assert.equal(frames.length, 0);
  assert.deepEqual(focus, ["close"]);
});

test("closing hides and inerts the menu with no deferred focus to steal focus back", () => {
  const { menu, focus, frames, setMenu } = harness();
  setMenu(true);
  setMenu(false);
  assert.equal(menu.inert, true);
  assert.equal(menu.hidden, true);
  assert.equal(frames.length, 0);
  assert.deepEqual(focus, ["close", "open"]);
});

test("repeated menu opening and closing returns focus without queuing callbacks", () => {
  const { menu, focus, frames, setMenu } = harness();
  setMenu(true);
  setMenu(false);
  setMenu(true);
  setMenu(false);

  assert.equal(menu.inert, true);
  assert.equal(menu.hidden, true);
  assert.equal(frames.length, 0);
  assert.deepEqual(focus, ["close", "open", "close", "open"]);
});
