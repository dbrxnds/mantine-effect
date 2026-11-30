import { SegmentedControl as MSegmentedControl } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  FloatingIndicator,
  FloatingIndicatorReport,
  measureFloatingTarget,
  ObserveFloatingParent,
  PositionFloatingIndicator
} from "../src/components/FloatingIndicator.ts"
import { SegmentedControl } from "../src/components/SegmentedControl.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}
const data = ["React", "Vue", { label: "Svelte", value: "svelte", disabled: true }]

describe("SegmentedControl parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value", { value: "Vue" }],
    ["color size radius", { value: "Vue", color: "grape", size: "lg", radius: "xl" }],
    ["css color autoContrast", { value: "React", color: "yellow.2", autoContrast: true }],
    ["disabled", { value: "React", disabled: true }],
    ["readOnly", { value: "Vue", readOnly: true }],
    ["fullWidth vertical", { value: "React", fullWidth: true, orientation: "vertical" }],
    ["no item borders, transition", { withItemsBorders: false, transitionDuration: 300, transitionTimingFunction: "linear" }],
    ["style props", { mt: "md", className: "extra", classNames: { label: "lbl" }, size: 20 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => SegmentedControl(h, { data, name: "fw", ...props } as any),
        m(MSegmentedControl, { data, name: "fw", onChange: noop, ...props })
      ))
  }
  it.effect("node labels", () =>
    expectParity(
      (h) => SegmentedControl(h, { name: "fw", data: [{ value: "a", label: h.b("A") }, { value: "b", label: "B" }] }),
      m(MSegmentedControl, { name: "fw", data: [{ value: "a", label: m("b", null, "A") }, { value: "b", label: "B" }] })
    ))
})

describe("SegmentedControl behaviour", () => {
  const PickerMessage = UiSchema.TaggedEnum({ PickedFramework: { framework: Schema.String } })
  const Picker = Html.component({
    name: "Picker",
    model: Schema.Struct({ framework: Schema.String }),
    message: PickerMessage
  }).make({
    init: () => ({ framework: "React" }),
    update: (_, { framework }) => ({ framework }),
    view: (h, model) =>
      h.div.children(
        SegmentedControl(h, {
          data,
          value: model.framework,
          onChange: (framework) => PickerMessage.PickedFramework({ framework })
        }),
        h.output.children(model.framework)
      )
  })

  it.effect("clicking a segment sends its value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Picker, {})
      s.expect(HtmlLocator.role("radio", { name: "React" })).toBeChecked()
        .click("Vue")
        .expect(Locator.tag("output")).toHaveText("Vue")
        .expect(HtmlLocator.role("radio", { name: "Vue" })).toBeChecked()
        .expect(HtmlLocator.role("radio", { name: "React" })).toBeChecked(false)
    }))
})

describe("SegmentedControl Mantine 9 parity", () => {
  it.effect("number data", () =>
    expectParity(
      (h) => SegmentedControl(h, { name: "n", data: [1, 2, 3], value: "2" }),
      m(MSegmentedControl, { name: "n", data: [1, 2, 3], value: 2, onChange: noop })
    ))
  it.effect("empty data renders nothing", () =>
    expectParity((h) => SegmentedControl(h, { name: "n", data: [] }), m(MSegmentedControl, { name: "n", data: [] })))
  it.effect("variant and mod", () =>
    expectParity(
      (h) => SegmentedControl(h, { name: "n", data, variant: "x", mod: { extra: true } }),
      m(MSegmentedControl, { name: "n", data, variant: "x", mod: { extra: true } })
    ))
})

describe("measureFloatingTarget", () => {
  // Mantine's updatePosition: the target's box in the parent, minus borders, unscaled.
  it("measures the target against the parent", () => {
    const style = (border: string) => ({ borderTopWidth: border, borderLeftWidth: border })
    const doc = { defaultView: { getComputedStyle: (el: any) => style(el.border) } }
    const parent = {
      border: "2px",
      offsetWidth: 200,
      offsetHeight: 50,
      ownerDocument: doc,
      getBoundingClientRect: () => ({ top: 100, left: 10, width: 400, height: 100 })
    }
    const target = {
      border: "1px",
      ownerDocument: doc,
      getBoundingClientRect: () => ({ top: 120, left: 110, width: 80, height: 40 })
    }
    assert.deepStrictEqual(measureFloatingTarget(target as any, parent as any), {
      top: 10 - 3,
      left: 50 - 3,
      width: 40,
      height: 20
    })
  })
})

it.layer(TestHost.layer(), { buildPerTest: true })("SegmentedControl floating indicator", (it) => {
  const Message = UiSchema.TaggedEnum({ PickedFramework: { framework: Schema.String }, ClickedAdd: {} })
  const Picker = Html.component({
    name: "Picker",
    model: Schema.Struct({ framework: Schema.String, extra: Schema.Boolean }),
    message: Message
  }).make({
    init: () => ({ framework: "React", extra: false }),
    update: ($, message) =>
      Message.match(message, {
        PickedFramework: ({ framework }) => $.evolve({ framework }),
        ClickedAdd: () => $.evolve({ extra: true })
      }),
    view: (h, model) =>
      h.div.children(
        SegmentedControl(h, {
          name: "fw",
          data: model.extra ? [...data, "Solid"] : data,
          value: model.framework,
          transitionDuration: 300,
          onChange: (framework) => Message.PickedFramework({ framework })
        }),
        h.button.on("click", Message.ClickedAdd()).children("Add")
      )
  })
  const root = HtmlLocator.role("radiogroup")
  const indicator = Locator.className("mantine-SegmentedControl-indicator")
  const at = (top: number, left: number) => ({ top, left, width: 60, height: 30 })

  it.effect("appears once mounted, follows the active label, and animates after 20ms", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Picker, {})
      yield* play.expect(indicator).toBeAbsent()
      yield* play.expect(root).toHaveAttribute("data-initialized", false)
      yield* play.mounted(root, ObserveFloatingParent, undefined)
      yield* play.expect(root).toHaveAttribute("data-initialized", "true")
      yield* play.expect(indicator).toHaveAttributes({ "data-initialized": false, "data-hidden": false })
      yield* play.expect(indicator).toHaveAttribute("class", /mantine-FloatingIndicator-root/)
      yield* play.expectMount(PositionFloatingIndicator({ target: "label[for=\"fw-React\"]" }))
      yield* play.mounted(
        indicator,
        PositionFloatingIndicator,
        FloatingIndicatorReport.MeasuredTarget({ position: at(4, 4), animate: true })
      )
      yield* play.expect(indicator).toHaveStyle({
        transform: "translateY(4px) translateX(4px)",
        width: "60px",
        height: "30px",
        "--transition-duration": "var(--sc-transition-duration)"
      })
      yield* TestClock.adjust("20 millis")
      yield* play.expect(indicator).toHaveAttribute("data-initialized", "true")
      yield* play.click("Vue")
      yield* play.expectMount(PositionFloatingIndicator({ target: "label[for=\"fw-Vue\"]" }))
      yield* play.mounted(
        indicator,
        PositionFloatingIndicator,
        FloatingIndicatorReport.MeasuredTarget({ position: at(4, 64), animate: true })
      )
      yield* play.expect(indicator).toHaveStyle({ transform: "translateY(4px) translateX(64px)", transitionDuration: false })
    }))

  // In a browser, ResizeObserver's first callback reports an instant move
  // within the first 20ms. That must not cancel the initialize timer.
  it.effect("an instant move before the 20ms initialize still initializes", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Picker, {})
      yield* play.mounted(root, ObserveFloatingParent, undefined)
      yield* play.mounted(
        indicator,
        PositionFloatingIndicator,
        FloatingIndicatorReport.MeasuredTarget({ position: at(4, 4), animate: false })
      )
      yield* TestClock.adjust("30 millis")
      yield* play.expect(indicator).toHaveAttribute("data-initialized", "true")
      yield* play.expect(indicator).toHaveStyle({ transitionDuration: false })
    }))

  it.effect("a resize moves it without animation for 30ms; new data starts it over", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Picker, {})
      yield* play.mounted(root, ObserveFloatingParent, undefined)
      yield* TestClock.adjust("20 millis")
      yield* play.mounted(
        indicator,
        PositionFloatingIndicator,
        FloatingIndicatorReport.MeasuredTarget({ position: at(4, 10), animate: false })
      )
      yield* play.expect(indicator).toHaveStyle({ transitionDuration: "0ms" })
      yield* TestClock.adjust("30 millis")
      yield* play.expect(indicator).toHaveStyle({ transitionDuration: false })
      yield* play.click("Add")
      yield* play.expect(indicator).toHaveAttribute("data-initialized", false)
      yield* TestClock.adjust("20 millis")
      yield* play.expect(indicator).toHaveAttribute("data-initialized", "true")
    }))
})

it.layer(TestHost.layer(), { buildPerTest: true })("FloatingIndicator", (it) => {
  const Message = UiSchema.TaggedEnum({ ClickedTab: { tab: Schema.String }, StartedMove: {}, EndedMove: {} })
  const Tabs = Html.component({
    name: "Tabs",
    model: Schema.Struct({ tab: Schema.String, log: Schema.Array(Schema.String) }),
    message: Message
  }).make({
    init: () => ({ tab: "a", log: [] }),
    update: ($, message) =>
      Message.match(message, {
        ClickedTab: ({ tab }) => $.evolve({ tab }),
        StartedMove: () => $.evolve({ log: (log) => [...log, "start"] }),
        EndedMove: () => $.evolve({ log: (log) => [...log, "end"] })
      }),
    view: (h, model) =>
      FloatingIndicator(h, {
        target: `[data-tab="${model.tab}"]`,
        className: "pill",
        transitionDuration: 400,
        displayAfterTransitionEnd: true,
        onTransitionStart: Message.StartedMove(),
        onTransitionEnd: Message.EndedMove(),
        view: (floating) =>
          floating.parent(h.div.class("tabs")).children(
            ...["a", "b"].map((tab) =>
              h.button.attr("data-tab", tab).on("click", Message.ClickedTab({ tab })).children(tab.toUpperCase())
            ),
            floating.indicator,
            h.output.children(model.log.join(","))
          )
      })
  })
  const pill = Locator.className("pill")

  it.effect("reports its transitions, and shows after an ancestor's transition with displayAfterTransitionEnd", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Tabs, {})
      yield* play.mounted(Locator.className("tabs"), ObserveFloatingParent, undefined)
      yield* play.expect(pill).toHaveAttributes({ "data-hidden": "true", class: /mantine-FloatingIndicator-root/ })
      yield* play.expect(pill).toHaveStyle({ "--transition-duration": "400ms" })
      // Before `initialized`, a new target starts no transition (Mantine's check).
      yield* play.click("B")
      yield* play.expect(Locator.tag("output")).toHaveText("")
      yield* TestClock.adjust("20 millis")
      yield* play.click("A")
      yield* play.expect(Locator.tag("output")).toHaveText("start")
      yield* play.mounted(pill, PositionFloatingIndicator, FloatingIndicatorReport.EndedIndicatorTransition())
      yield* play.expect(Locator.tag("output")).toHaveText("start,end")
      yield* play.mounted(pill, PositionFloatingIndicator, FloatingIndicatorReport.EndedParentTransition())
      yield* play.expect(pill).toHaveAttribute("data-hidden", false)
    }))
})
