// @vitest-environment happy-dom
import { Dialog as MDialog } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { Dialog, type DialogOptions, dialogVars } from "../src/components/Dialog.ts"
import { DEFAULT_THEME } from "../src/core/theme.ts"
import { expectParity, m } from "./parity.ts"

// Mantine renders through a Portal, which renders nothing on the server;
// `withinPortal: false` renders in place, as the port always does.
const parity = (props: Record<string, unknown>) =>
  expectParity(
    (h) => Dialog(h, { ...(props as unknown as DialogOptions<never>), children: "Content" }),
    m(MDialog, { ...props, withinPortal: false }, "Content")
  )

describe("Dialog parity (server render)", () => {
  const cases: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
    ["opened, defaults", { opened: true }],
    ["closed renders an empty Affix", { opened: false }],
    ["size xs", { opened: true, size: "xs" }],
    ["size xl", { opened: true, size: "xl" }],
    ["size number", { opened: true, size: 420 }],
    ["size css length", { opened: true, size: "30rem" }],
    ["with close button", { opened: true, withCloseButton: true }],
    ["no border, shadow, radius", { opened: true, withBorder: false, shadow: "xl", radius: "lg" }],
    ["position keys and numbers, zIndex", { opened: true, position: { top: "md", left: 20 }, zIndex: 1000 }],
    ["zIndex string", { opened: true, zIndex: "5" }],
    ["style props, Styles API", {
      opened: true,
      withCloseButton: true,
      p: "xs",
      mt: 4,
      className: "c",
      style: { color: "red" },
      classNames: { root: "r", closeButton: "cb" },
      styles: { root: { margin: "1px" }, closeButton: { padding: "2px" } },
      attributes: { root: { "data-x": "1" }, closeButton: { "data-y": "2" } },
      vars: () => ({ root: { "--dialog-size": "11px" } }),
      mod: "m",
      variant: "v"
    }],
    ["unstyled", { opened: true, withCloseButton: true, unstyled: true }],
    ["keepMounted closed (display-none)", {
      opened: false,
      keepMounted: true,
      transitionProps: { keepMountedMode: "display-none" }
    }],
    ["keepMounted opened", { opened: true, keepMounted: true }],
    ["transitionProps replaces the default whole (fade)", { opened: true, transitionProps: { duration: 120 } }],
    ["transitionProps slide-up, timing", {
      opened: true,
      transitionProps: { transition: "slide-up", duration: 300, timingFunction: "linear" }
    }],
    ["transitionProps duration 0", { opened: true, transitionProps: { duration: 0 } }],
    ["duration 0 keepMounted closed", { opened: false, keepMounted: true, transitionProps: { duration: 0, keepMountedMode: "display-none" } }],
    ["hiddenFrom", { opened: true, hiddenFrom: "sm" }]
  ]
  for (const [name, props] of cases) it.effect(name, () => parity(props))

  it.effect("element children", () =>
    expectParity(
      (h) => Dialog(h, { opened: true, withCloseButton: true, children: [h.p("Text"), "tail"] }),
      m(MDialog, { opened: true, withCloseButton: true, withinPortal: false }, m("p", null, "Text"), "tail")
    ))
})

describe("dialogVars", () => {
  it("resolves sizes as Mantine's getSize", () => {
    assert.deepStrictEqual(dialogVars(DEFAULT_THEME, { opened: true }), { root: { "--dialog-size": undefined } })
    assert.deepStrictEqual(dialogVars(DEFAULT_THEME, { opened: true, size: "sm" }), {
      root: { "--dialog-size": "var(--dialog-size-sm)" }
    })
    assert.deepStrictEqual(dialogVars(DEFAULT_THEME, { opened: true, size: 100 }), {
      root: { "--dialog-size": "calc(6.25rem * var(--mantine-scale))" }
    })
  })
})

// ---------------------------------------------------------------------------
// Behaviour
// ---------------------------------------------------------------------------

const HarnessMessage = UiSchema.TaggedEnum({
  ClickedOpen: {},
  ClickedCloseDialog: {},
  StartedEnterDialog: {},
  EnteredDialog: {},
  StartedExitDialog: {},
  ExitedDialog: {}
})

const Harness = Html.component({
  name: "DialogHarness",
  props: Schema.Struct({ keepMounted: Schema.Boolean }),
  model: Schema.Struct({ opened: Schema.Boolean, log: Schema.Array(Schema.String) }),
  message: HarnessMessage
}).make({
  init: () => ({ opened: true, log: [] }),
  update: {
    ClickedOpen: ($) => $.evolve({ opened: true }),
    ClickedCloseDialog: ($) => $.evolve({ opened: false, log: (log) => [...log, "close"] }),
    StartedEnterDialog: ($) => $.evolve({ log: (log) => [...log, "enter"] }),
    EnteredDialog: ($) => $.evolve({ log: (log) => [...log, "entered"] }),
    StartedExitDialog: ($) => $.evolve({ log: (log) => [...log, "exit"] }),
    ExitedDialog: ($) => $.evolve({ log: (log) => [...log, "exited"] })
  },
  view: (h, model) =>
    h.div.children(
      h.button.on("click", HarnessMessage.ClickedOpen()).children("Open"),
      h.output.attr("aria-label", "log").children(model.log.join(",")),
      Dialog(h, {
        opened: model.opened,
        keepMounted: h.props.keepMounted,
        withCloseButton: true,
        onClose: HarnessMessage.ClickedCloseDialog(),
        transitionProps: {
          transition: "pop-top-right",
          duration: 200,
          onEnter: HarnessMessage.StartedEnterDialog(),
          onEntered: HarnessMessage.EnteredDialog(),
          onExit: HarnessMessage.StartedExitDialog(),
          onExited: HarnessMessage.ExitedDialog()
        },
        children: h.p("Subscribe")
      })
    )
})

// Transition's two animation frames, then what they started.
const paint = Effect.gen(function*() {
  yield* TestAnimationFrames.fire()
  yield* TestAnimationFrames.fire()
  yield* TestHost.settle
})

const card = Locator.text("Subscribe")
const paper = Locator.className("mantine-Dialog-root")
const log = HtmlLocator.role("status", { name: "log" })

it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("Dialog behaviour", (it) => {
  it.effect("the close button sends onClose; closing runs the exit transition, then removes the card", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { keepMounted: false })
      yield* play.expect(paper).toHaveStyle({ opacity: "1", transform: "scale(1)" })
      yield* play.click(Locator.className("mantine-Dialog-closeButton"))
      yield* play.expect(log).toHaveText("close")
      // pre-exiting: the "in" styles stay for two frames, then the "out" ones apply.
      yield* play.expect(card).toExist()
      yield* paint
      yield* play.expect(paper).toHaveStyle({ opacity: "0", transform: "scale(.9) translateY(-10px)", transitionDuration: "200ms" })
      yield* play.expect(log).toHaveText("close,exit")
      // The card stays until the exit duration has passed.
      yield* TestClock.adjust("199 millis")
      yield* play.expect(card).toExist()
      yield* TestClock.adjust("1 millis")
      yield* play.expect(card).toBeAbsent()
      yield* play.expect(log).toHaveText("close,exit,exited")
      // The Affix stays, empty, as Mantine's.
      yield* play.expect(Locator.className("mantine-Affix-root")).toExist()
    }))

  it.effect("opening runs the enter transition", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { keepMounted: false })
      yield* play.click(Locator.className("mantine-Dialog-closeButton"))
      yield* paint
      yield* TestClock.adjust("200 millis")
      yield* play.expect(card).toBeAbsent()
      yield* play.click("Open")
      // pre-entering: rendered with the "out" styles.
      yield* play.expect(paper).toHaveStyle({ opacity: "0", transform: "scale(.9) translateY(-10px)" })
      yield* paint
      yield* play.expect(paper).toHaveStyle({ opacity: "1", transform: "scale(1)" })
      yield* TestClock.adjust("200 millis")
      yield* play.expect(log).toHaveText("close,exit,exited,enter,entered")
    }))

  it.effect("keepMounted hides the card with display: none once exited", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { keepMounted: true })
      yield* play.click(Locator.className("mantine-Dialog-closeButton"))
      yield* paint
      yield* TestClock.adjust("200 millis")
      yield* play.expect(paper).toHaveStyle({ display: "none" })
      yield* play.click("Open")
      yield* play.expect(paper).toHaveStyle({ display: false })
    }))
})
