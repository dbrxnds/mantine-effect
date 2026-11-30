// @vitest-environment happy-dom
import { ActionBar as MActionBar } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, TestAnimationFrames, TestGlobalEvents } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  ActionBar,
  ActionBarCloseButton,
  type ActionBarContext,
  ActionBarDivider,
  type ActionBarOptions
} from "../src/components/ActionBar.ts"
import { expectParity, m } from "./parity.ts"

/** The bar with a divider, a close button and text, with the same props on both sides. */
const bar = (props: Record<string, unknown>, parts: {
  readonly divider?: Record<string, unknown>
  readonly closeButton?: Record<string, unknown>
} = {}) =>
  expectParity(
    (h) =>
      ActionBar(h, {
        opened: true,
        ...(props as any),
        children: (actionBar: ActionBarContext<never>) => [
          ActionBarDivider(h, { actionBar, ...(parts.divider as any) }),
          ActionBarCloseButton(h, { actionBar, ...(parts.closeButton as any) }),
          "3 selected"
        ]
      }),
    m(
      MActionBar,
      { opened: true, withinPortal: false, ...props },
      m(MActionBar.Divider, parts.divider),
      m(MActionBar.CloseButton, parts.closeButton),
      "3 selected"
    )
  )

describe("ActionBar parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["opened", {}],
    ["closed", { opened: false }],
    // Mantine's default keepMountedMode, "activity" (React's <Activity>), renders
    // nothing on the server; Transition's port hides with display: none, as
    // "display-none" does (Transition.ts's declared divergence).
    ["closed, keepMounted", { opened: false, keepMounted: true, transitionProps: { keepMountedMode: "display-none" } }],
    [
      "closed, transitionProps keepMounted",
      { opened: false, transitionProps: { keepMounted: true, keepMountedMode: "display-none", duration: 100 } }
    ],
    ["opened, keepMounted", { keepMounted: true }],
    ["position and zIndex", { position: { top: 10, right: "md" }, zIndex: 500 }],
    ["without border", { withBorder: false }],
    ["aria-label and id", { "aria-label": "Bulk actions", id: "bar" }],
    ["fade transition", { transitionProps: { transition: "fade", duration: 120, timingFunction: "linear" } }],
    ["default transition when transitionProps is replaced", { transitionProps: { duration: 80 } }],
    ["slide-up", { transitionProps: { transition: "slide-up", duration: 200 } }],
    ["style props", { mt: "md", px: 20, className: "extra", style: { opacity: 0.5 }, mod: { kind: "x" } }],
    ["responsive style props", { p: { base: "xs", md: "xl" }, maw: { sm: 400, lg: "50rem" } }],
    ["hidden helpers", { hiddenFrom: "sm", lightHidden: true }],
    ["unstyled", { unstyled: true }],
    [
      "Styles API",
      {
        classNames: { root: "r", divider: "d", closeButton: "c" },
        styles: { root: { color: "red" }, divider: { margin: "2px" }, closeButton: { padding: "1px" } },
        attributes: { root: { "data-x": "1" }, divider: { "data-y": "2" } }
      }
    ]
  ]
  for (const [name, props] of cases) it.effect(name, () => bar(props))

  it.effect("divider options", () =>
    bar({}, {
      divider: {
        role: "presentation",
        "aria-orientation": "horizontal",
        className: "own",
        styles: { divider: { color: "red" } },
        mt: 2
      }
    }))
  it.effect("close button options", () =>
    bar({}, {
      closeButton: {
        "aria-label": "Clear",
        size: "lg",
        className: "own",
        classNames: { closeButton: "cn" },
        style: { margin: "1px" },
        unstyled: true
      }
    }))
})

const Message = UiSchema.TaggedEnum({
  ClickedToggle: {},
  RequestedCloseBar: {},
  ExitedBar: {}
})

const makePage = (options: Partial<ActionBarOptions<typeof Message.Type>> = {}) =>
  Html.component({
    name: "Page",
    model: Schema.Struct({ opened: Schema.Boolean, closes: Schema.Number, exits: Schema.Number }),
    message: Message
  }).make({
    init: () => ({ opened: true, closes: 0, exits: 0 }),
    update: ($, message) =>
      Message.match(message, {
        ClickedToggle: () => $.evolve({ opened: (opened) => !opened }),
        RequestedCloseBar: () => $.evolve({ opened: false, closes: (n) => n + 1 }),
        ExitedBar: () => $.evolve({ exits: (n) => n + 1 })
      }),
    view: (h, model) =>
      h.div(
        h.button.attr("type", "button").on("click", Message.ClickedToggle()).children("Toggle"),
        h.output.attr("aria-label", "state").children(`${model.opened}|${model.closes}|${model.exits}`),
        ActionBar(h, {
          opened: model.opened,
          onClose: Message.RequestedCloseBar(),
          transitionProps: { transition: "pop", duration: 200, onExited: Message.ExitedBar() },
          ...options,
          children: (actionBar) => [
            "Selected",
            ActionBarCloseButton(h, { actionBar, "aria-label": "Clear selection" })
          ]
        })
      )
  })

const state = HtmlLocator.label("state")
const group = HtmlLocator.role("group", { name: "Actions" })

// Transition's two animation frames, then what they started.
const paint = Effect.gen(function*() {
  yield* TestAnimationFrames.fire()
  yield* TestAnimationFrames.fire()
  yield* TestHost.settle
})

it.layer(
  Layer.mergeAll(TestHost.layer(), TestGlobalEvents.layer, TestAnimationFrames.layer),
  { buildPerTest: true }
)("ActionBar behaviour", (it) => {
  it.effect("the close button requests a close; the bar leaves after its exit transition", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makePage(), {})
      yield* play.expect(group).toHaveCount(1)
      yield* play.click(HtmlLocator.role("button", { name: "Clear selection" }))
      yield* play.expect(state).toHaveText("false|1|0")
      // pre-exiting, then exiting: still drawn, with the pop transition's out styles.
      yield* play.expect(group).toHaveCount(1)
      yield* paint
      yield* play.expect(group).toHaveStyle({ opacity: "0", transform: "scale(.9) translateY(10px)", transitionDuration: "200ms" })
      yield* TestClock.adjust("199 millis")
      yield* play.expect(group).toHaveCount(1)
      yield* TestClock.adjust("1 millis")
      yield* play.expect(group).toHaveCount(0)
      yield* play.expect(state).toHaveText("false|1|1")
      // Opening again: drawn with the out styles, then the in ones.
      yield* play.click(HtmlLocator.role("button", { name: "Toggle" }))
      yield* play.expect(group).toHaveStyle({ opacity: "0" })
      yield* paint
      yield* play.expect(group).toHaveStyle({ opacity: "1", transform: "scale(1)" })
    }))

  it.effect("closeOnEscape: Escape on the document requests a close while open", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makePage({ closeOnEscape: true }), {})
      yield* TestGlobalEvents.fire("document", "keydown", { key: "Enter" })
      yield* play.expect(state).toHaveText("true|0|0")
      yield* TestGlobalEvents.fire("document", "keydown", { key: "Escape", composing: true })
      yield* play.expect(state).toHaveText("true|0|0")
      yield* TestGlobalEvents.fire("document", "keydown", { key: "Escape" })
      yield* play.expect(state).toHaveText("false|1|0")
      // Closed: Escape is no longer heard.
      yield* TestGlobalEvents.fire("document", "keydown", { key: "Escape" })
      yield* play.expect(state).toHaveText("false|1|0")
    }))

  it.effect("without closeOnEscape, Escape does nothing", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makePage(), {})
      const heard = yield* TestGlobalEvents.fire("document", "keydown", { key: "Escape" })
      yield* play.expect(state).toHaveText("true|0|0")
      yield* Effect.sync(() => {
        if (heard) throw new Error("a listener heard Escape")
      })
    }))
})
