import { Scroller as MScroller } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  getScrollState,
  Scroller,
  ScrollerFrame,
  ScrollerFrameEvents,
  ScrollerFrameMessage,
  type ScrollerFrameProps,
  ScrollScrollerContainer,
  TrackScroller
} from "../src/components/Scroller.ts"
import { expectParity, m } from "./parity.ts"

describe("Scroller parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["controlSize, edgeGradientColor", { controlSize: 20, edgeGradientColor: "red" }],
    ["css color, string size", { controlSize: "3rem", edgeGradientColor: "#123" }],
    ["not draggable, both controls shown", { draggable: false, showStartControl: true, showEndControl: true }],
    ["style props, className, style, mod, variant", {
      mt: "md",
      className: "c",
      style: { color: "red" },
      mod: { tone: "x" },
      variant: "v"
    }],
    ["styles api", {
      classNames: { root: "r", control: "ctl", chevron: "ch", container: "co", content: "cn" },
      styles: { control: { color: "red" }, chevron: { color: "blue" } },
      attributes: { container: { "data-test": "c" } }
    }],
    ["unstyled", { unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => Scroller(h, { ...props, children: h.span("Content") } as any),
        m(MScroller, props, m("span", null, "Content"))
      ))
  }

  it.effect("control icons and control props", () =>
    expectParity(
      (h) =>
        Scroller(h, {
          startControlIcon: h.b("<"),
          endControlIcon: "→",
          startControlProps: { className: "own", attributes: { "aria-label": "Back" } },
          endControlProps: { style: { color: "red" }, attributes: { tabindex: "3" } },
          children: "x"
        }),
      m(MScroller, {
        startControlIcon: m("b", null, "<"),
        endControlIcon: "→",
        startControlProps: { className: "own", "aria-label": "Back" },
        endControlProps: { style: { color: "red" }, tabIndex: 3 }
      }, "x")
    ))
})

describe("Scroller scroll state", () => {
  it("left to right", () => {
    assert.deepStrictEqual(getScrollState({ scrollLeft: 0, scrollWidth: 500, clientWidth: 200 }, false), {
      canScrollStart: false,
      canScrollEnd: true
    })
    assert.deepStrictEqual(getScrollState({ scrollLeft: 300, scrollWidth: 500, clientWidth: 200 }, false), {
      canScrollStart: true,
      canScrollEnd: false
    })
  })
  it("right to left", () => {
    assert.deepStrictEqual(getScrollState({ scrollLeft: -150, scrollWidth: 500, clientWidth: 200 }, true), {
      canScrollStart: true,
      canScrollEnd: true
    })
    assert.deepStrictEqual(getScrollState({ scrollLeft: 0, scrollWidth: 500, clientWidth: 200 }, true), {
      canScrollStart: false,
      canScrollEnd: true
    })
  })
})

const element = { className: "", style: {}, attributes: {} }
const control = { element, pressed: false, icon: false, show: false }
const frameProps = (overrides: Partial<ScrollerFrameProps> = {}): ScrollerFrameProps => ({
  scrollAmount: 120,
  draggable: true,
  root: element,
  container: element,
  content: element,
  chevron: element,
  start: control,
  end: control,
  ...overrides
})

describe("Scroller frame story", () => {
  it.effect("a control scrolls the container by scrollAmount toward its end", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollerFrame, frameProps())
      s.send(ScrollerFrameMessage.ClickedControl({ position: "end" })).expectExact(ScrollScrollerContainer)
      const args = s.pending[0]!.command.args as { position: string; amount: number }
      assert.deepStrictEqual([args.position, args.amount], ["end", 120])
      s.resolve(ScrollScrollerContainer, undefined as never)
      s.send(ScrollerFrameMessage.ClickedControl({ position: "start" })).expectExact(ScrollScrollerContainer)
      s.resolve(ScrollScrollerContainer, undefined as never)
    }))

  it.effect("a control with onPress reports the press instead of scrolling", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollerFrame, frameProps({ start: { ...control, pressed: true } }))
      s.send(ScrollerFrameMessage.ClickedControl({ position: "start" }))
      s.emitted(ScrollerFrameEvents.PressedControl({ position: "start" }))
    }))
})

const HarnessMessage = UiSchema.TaggedEnum({ PressedBack: {} })

const Harness = Html.component({
  name: "ScrollerHarness",
  model: Schema.Struct({ presses: Schema.Number }),
  message: HarnessMessage
}).make({
  init: () => ({ presses: 0 }),
  update: ($) => $.evolve({ presses: (n) => n + 1 }),
  view: (h, model) =>
    h.div.children(
      h.output.children(String(model.presses)),
      Scroller(h, {
        startControlProps: { onPress: HarnessMessage.PressedBack() },
        children: h.span("Long strip")
      })
    )
})

const start = HtmlLocator.role("button", { name: "Scroll left" })
const end = HtmlLocator.role("button", { name: "Scroll right" })

describe("Scroller scene", () => {
  it.effect("controls show and become focusable as the strip can scroll toward their end", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(ScrollerFrame, frameProps())
      s.expectMount(TrackScroller({ draggable: true }))
        .expect(start).toHaveAttribute("data-hidden", "true")
        .expect(end).toHaveAttribute("tabindex", "-1")
        .mounted(TrackScroller, { canScrollStart: false, canScrollEnd: true })
        .expect(end).toHaveAttribute("data-hidden", false)
        .expect(end).toHaveAttribute("tabindex", "0")
        .expect(start).toHaveAttribute("data-hidden", "true")
        .mounted(TrackScroller, { canScrollStart: true, canScrollEnd: false })
        .expect(start).toHaveAttribute("data-hidden", false)
        .expect(end).toHaveAttribute("data-hidden", "true")
        .click(end)
        .expectExact(ScrollScrollerContainer)
        .resolve(ScrollScrollerContainer, undefined as never)
    }))
})

it.layer(TestHost.layer(), { buildPerTest: true })("Scroller behaviour", (it) => {
  it.effect("a control's onPress sends the caller's message", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.mounted(TrackScroller, { canScrollStart: true, canScrollEnd: true })
      yield* play.click(start)
      yield* play.expect(Locator.tag("output")).toHaveText("1")
    }))

  it.effect("the container mount follows draggable", () =>
    Effect.gen(function*() {
      const Fixed = Html.component({ name: "Fixed", model: Schema.Struct({}), message: Schema.Never }).make({
        init: () => ({}),
        update: ($) => $.model,
        view: (h) => Scroller(h, { draggable: false, children: "x" })
      })
      const play = yield* HtmlPlay.make(Fixed, {})
      yield* play.expectMount(TrackScroller({ draggable: false }))
      yield* play.expect(Locator.attr("role", "presentation")).toHaveAttribute("data-draggable", false)
    }))
})
