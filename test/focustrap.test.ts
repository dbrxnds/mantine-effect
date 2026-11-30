// @vitest-environment happy-dom
import { FocusTrap as MFocusTrap } from "@mantine/core"
import { Html, BrowserHost } from "@effect/ui/html"
import { HtmlScene } from "@effect/ui/html/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  activateFocusTrap,
  FocusTrap,
  FocusTrapInitialFocus,
  focusNode,
  scopeTab,
  TrapFocus
} from "../src/components/FocusTrap.ts"
import { expectParity, m } from "./parity.ts"

describe("FocusTrap parity", () => {
  it.effect("adds no markup", () =>
    expectParity(
      (h) => FocusTrap(h, { children: h.div.class("box").children(h.button("a")) }),
      m(MFocusTrap, null, m("div", { className: "box" }, m("button", null, "a")))
    ))
  it.effect("InitialFocus", () =>
    expectParity(
      (h) => FocusTrapInitialFocus(h).children("start"),
      m(MFocusTrap.InitialFocus, null, "start")
    ))
  it.effect("InitialFocus with Box props", () =>
    expectParity(
      (h) => FocusTrapInitialFocus(h, { className: "c", mt: "xs" }),
      m(MFocusTrap.InitialFocus, { className: "c", mt: "xs" })
    ))
})

const wait = (ms = 5) => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))

const tab = (shiftKey = false) => {
  const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true })
  document.activeElement?.dispatchEvent(event) ?? document.dispatchEvent(event)
  return event
}

const fixture = (html: string) => {
  document.body.innerHTML = html
  return document.getElementById("trap")!
}

const active = () => document.activeElement?.id

describe("focus trap (DOM)", () => {
  it.live("focuses the first tabbable element after a task", () =>
    Effect.gen(function*() {
      const node = fixture(`<button id="out">out</button><div id="trap"><span>x</span><button id="a">a</button><button id="b">b</button></div>`)
      const stop = activateFocusTrap(node)
      assert.notStrictEqual(active(), "a")
      yield* wait()
      assert.strictEqual(active(), "a")
      stop()
    }))

  it.live("prefers [data-autofocus]", () =>
    Effect.gen(function*() {
      const node = fixture(`<div id="trap"><button id="a">a</button><input id="i" data-autofocus /></div>`)
      const stop = activateFocusTrap(node)
      yield* wait()
      assert.strictEqual(active(), "i")
      stop()
    }))

  it("focuses the node itself when it's the only focusable element", () => {
    const node = fixture(`<div id="trap" tabindex="-1"><span>nothing</span></div>`)
    focusNode(node)
    assert.strictEqual(active(), "trap")
  })

  it.live("Tab and Shift+Tab wrap inside the trap", () =>
    Effect.gen(function*() {
      const node = fixture(
        `<button id="before">b</button><div id="trap"><button id="a">a</button><button id="b" disabled>x</button><a id="c" href="#">c</a></div><button id="after">a</button>`
      )
      const stop = activateFocusTrap(node)
      yield* wait()
      assert.strictEqual(active(), "a")
      assert.isTrue(tab().defaultPrevented)
      assert.strictEqual(active(), "c")
      tab()
      assert.strictEqual(active(), "a")
      tab(true)
      assert.strictEqual(active(), "c")
      stop()
      // Stopped: Tab is left to the browser.
      assert.isFalse(tab().defaultPrevented)
    }))

  it.live("positive tabindex goes first; radios of a checked group are one stop", () =>
    Effect.gen(function*() {
      const node = fixture(
        `<div id="trap"><button id="a">a</button><input type="radio" name="g" id="r1" /><input type="radio" name="g" id="r2" checked /><button id="p" tabindex="2">p</button></div>`
      )
      const stop = activateFocusTrap(node)
      yield* wait()
      // The initial focus is the first tabbable element in document order.
      assert.strictEqual(active(), "a")
      tab()
      assert.strictEqual(active(), "r2")
      tab()
      assert.strictEqual(active(), "p")
      tab()
      assert.strictEqual(active(), "a")
      stop()
    }))

  it.live("an inner active trap holding focus takes Tab over", () =>
    Effect.gen(function*() {
      const node = fixture(
        `<div id="trap"><button id="a">a</button><div id="inner"><button id="i1">1</button><button id="i2">2</button></div></div>`
      )
      const outer = activateFocusTrap(node)
      const inner = activateFocusTrap(document.getElementById("inner")!)
      yield* wait()
      document.getElementById("i2")!.focus()
      tab()
      assert.strictEqual(active(), "i1")
      inner()
      outer()
    }))

  it("scopeTab ignores focus outside the node", () => {
    const node = fixture(`<button id="out">o</button><div id="trap"><button id="a">a</button></div>`)
    document.getElementById("out")!.focus()
    const event = new KeyboardEvent("keydown", { key: "Tab", cancelable: true })
    scopeTab(node, event)
    assert.isFalse(event.defaultPrevented)
    assert.strictEqual(active(), "out")
  })
})

const Harness = Html.component({
  name: "FocusTrapHarness",
  props: Schema.Struct({ active: Schema.Boolean }),
  model: Schema.Struct({}),
  message: Schema.Never
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div.children(
      h.button.attr("id", "outside").children("outside"),
      FocusTrap(h, {
        active: h.props.active,
        children: h.div.attr("id", "trap").children(
          FocusTrapInitialFocus(h).attr("id", "initial"),
          h.button.attr("id", "first").children("first"),
          h.button.attr("id", "second").children("second")
        )
      })
    )
})

describe("FocusTrap component", () => {
  it.effect("the view issues TrapFocus with `active`", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Harness, { active: true })
      s.expectMount(TrapFocus({ active: true }))
    }))

  it.live("in the browser host, traps focus while active and follows `active`", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main>`
      const root = yield* BrowserHost.mountEffect(Harness, { active: false }, document.getElementById("app")!)
      yield* wait(20)
      document.getElementById("outside")!.focus()
      assert.strictEqual(active(), "outside")
      root.setProps({ active: true })
      yield* wait(20)
      // InitialFocus takes the initial focus.
      assert.strictEqual(active(), "initial")
      tab()
      assert.strictEqual(active(), "first")
      tab()
      assert.strictEqual(active(), "second")
      tab()
      assert.strictEqual(active(), "first")
      root.setProps({ active: false })
      yield* wait(20)
      assert.isFalse(tab().defaultPrevented)
    }).pipe(Effect.scoped))
})
