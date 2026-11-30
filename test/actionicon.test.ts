// @vitest-environment happy-dom
import {
  ActionIcon as MActionIcon,
  ActionIconGroup as MActionIconGroup,
  ActionIconGroupSection as MActionIconGroupSection,
  Button as MButton,
  ButtonGroup as MButtonGroup,
  ButtonGroupSection as MButtonGroupSection
} from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, HtmlScene, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { createElement } from "react"
import { ActionIcon, ActionIconGroup, ActionIconGroupSection } from "../src/components/ActionIcon.ts"
import { Button } from "../src/components/Button.ts"
import { ButtonGroup, ButtonGroupSection } from "../src/components/ButtonGroup.ts"
import { expectParity, m } from "./parity.ts"

describe("ActionIcon parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["light red lg xl", { variant: "light", color: "red", size: "lg", radius: "xl" }],
    ["input size", { size: "input-sm", variant: "default" }],
    ["numeric size", { size: 42 }],
    ["subtle shade", { variant: "subtle", color: "grape.3" }],
    ["css color", { color: "#ff00aa" }],
    ["gradient", { variant: "gradient", gradient: { from: "pink", to: "yellow", deg: 90 } }],
    ["autoContrast", { color: "yellow.2", autoContrast: true }],
    ["disabled", { disabled: true }],
    ["loading", { loading: true }],
    ["loading false", { loading: false }],
    ["data-disabled", { "data-disabled": true }],
    ["filled, outline, transparent, white, default", { variant: "outline", color: "cyan.7" }],
    ["transparent", { variant: "transparent" }],
    ["white", { variant: "white", color: "red" }],
    ["default", { variant: "default", size: "xl" }],
    ["css size", { size: "3rem", radius: 0 }],
    ["input size xl", { size: "input-xl" }],
    ["type submit", { type: "submit" }],
    ["responsive style props", { m: { base: 2, md: "lg" }, w: { sm: 40 } }],
    [
      "Styles API",
      {
        classNames: { root: "r", icon: "i", loader: "l" },
        styles: { icon: { color: "red" } },
        attributes: { root: { "data-x": "1" }, icon: { "data-i": "2" } },
        loading: true
      }
    ],
    ["loading with loaderProps", { loading: true, loaderProps: { type: "dots" } }],
    ["aria-label", { "aria-label": "Settings" }],
    ["style props", { mt: "md", className: "extra", style: { opacity: 0.5 } }],
    ["unstyled", { unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => ActionIcon(h, props as any).children("i"), m(MActionIcon, props, "i")))
  }
  it.effect("component builder", () =>
    expectParity(
      (h) => ActionIcon(h, { component: h.a.attr("href", "/y") }).children("i"),
      m(MActionIcon, { component: "a", href: "/y" }, "i")
    ))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => ActionIcon(h, { renderRoot: (root) => root.attr("data-wrapped", "true") }).children("i"),
      m(MActionIcon, { renderRoot: (props: object) => createElement("button", { ...props, "data-wrapped": "true" }) }, "i")
    ))
  it.effect("loading with a key", () =>
    expectParity((h) => ActionIcon(h, { key: "k", loading: true }).children("i"), m(MActionIcon, { loading: true }, "i")))
  it.effect("as a link", () =>
    expectParity(
      (h) => ActionIcon(h, { href: "/x" }).children("i"),
      m(MActionIcon, { component: "a", href: "/x" }, "i")
    ))
})

describe("ActionIconGroup parity", () => {
  it.effect("default", () =>
    expectParity(
      (h) => ActionIconGroup(h).children(ActionIcon(h).children("a"), ActionIcon(h).children("b")),
      m(MActionIconGroup, null, m(MActionIcon, null, "a"), m(MActionIcon, null, "b"))
    ))
  it.effect("vertical border width", () =>
    expectParity(
      (h) => ActionIconGroup(h, { orientation: "vertical", borderWidth: 2, mt: 4 }),
      m(MActionIconGroup, { orientation: "vertical", borderWidth: 2, mt: 4 })
    ))
  const sections: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["section default", {}],
    ["section light lg", { variant: "light", color: "red", size: "lg", radius: "md" }],
    ["section gradient", { variant: "gradient" }]
  ]
  for (const [name, props] of sections) {
    it.effect(name, () =>
      expectParity(
        (h) => ActionIconGroupSection(h, props as any).children("12"),
        m(MActionIconGroupSection, props, "12"), { mantineQuirks: ["color"] }))
  }
})

describe("ButtonGroup parity", () => {
  it.effect("default", () =>
    expectParity(
      (h) => ButtonGroup(h).children(Button(h).children("a"), Button(h).children("b")),
      m(MButtonGroup, null, m(MButton, null, "a"), m(MButton, null, "b"))
    ))
  it.effect("vertical border width", () =>
    expectParity(
      (h) => ButtonGroup(h, { orientation: "vertical", borderWidth: 0, className: "g" }),
      m(MButtonGroup, { orientation: "vertical", borderWidth: 0, className: "g" })
    ))
  const sections: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["section default", {}],
    ["section outline md", { variant: "outline", color: "teal", size: "md", radius: 0 }],
    ["section compact", { size: "compact-sm", variant: "default" }],
    ["section style props", { p: "xs", mod: { x: 1 } }]
  ]
  for (const [name, props] of sections) {
    it.effect(name, () =>
      expectParity(
        (h) => ButtonGroupSection(h, props as any).children("12"),
        m(MButtonGroupSection, props, "12"), { mantineQuirks: ["color"] }))
  }
})

const Message = UiSchema.TaggedEnum({ ClickedIcon: {} })

const Toolbar = Html.component({
  name: "Toolbar",
  model: Schema.Struct({ clicks: Schema.Number }),
  message: Message
}).make({
  init: () => ({ clicks: 0 }),
  update: ($) => ({ clicks: $.model.clicks + 1 }),
  view: (h, model) =>
    h.div(
      ActionIcon(h, { "aria-label": "Settings", onPress: Message.ClickedIcon() }).children("⚙"),
      ActionIcon(h, { "aria-label": "Busy", loading: true, onPress: Message.ClickedIcon() }).children("⚙"),
      ActionIcon(h, { "aria-label": "Also busy", loading: true }).children("⚙"),
      ActionIcon(h, { "aria-label": "Looks off", "data-disabled": true, onPress: Message.ClickedIcon() }).children("⚙"),
      h.p.attr("role", "status").children(String(model.clicks))
    )
})

describe("ActionIcon behaviour", () => {
  it.effect("a press sends onPress; loading disables it", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Toolbar, {})
      s.click(HtmlLocator.role("button", { name: "Settings" }))
        .expect(HtmlLocator.role("status")).toHaveText("1")
        .expect(HtmlLocator.role("button", { name: "Busy" })).toBeDisabled()
    }))
})

const Spinner = Html.component({
  name: "Spinner",
  model: Schema.Struct({ loading: Schema.Boolean }),
  message: Message
}).make({
  init: () => ({ loading: false }),
  update: ($) => ({ loading: !$.model.loading }),
  view: (h, model) =>
    h.div(
      ActionIcon(h, { key: "refresh", "aria-label": "Refresh", loading: model.loading }).children("⟳"),
      ActionIcon(h, { "aria-label": "Settled", loading: model.loading }).children("⟳"),
      h.button.attr("type", "button").on("click", Message.ClickedIcon()).children("Toggle")
    )
})

const paint = Effect.gen(function*() {
  yield* TestAnimationFrames.fire()
  yield* TestAnimationFrames.fire()
  yield* TestHost.settle
})
const loader = Locator.inside(HtmlLocator.role("button", { name: "Refresh" }), Locator.className("mantine-ActionIcon-loader"))
const settledLoader = Locator.inside(HtmlLocator.role("button", { name: "Settled" }), Locator.className("mantine-ActionIcon-loader"))

it.layer(Layer.mergeAll(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("ActionIcon transitions", (it) => {
  it.effect("data-disabled stays enabled and sends nothing", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Toolbar, {})
      yield* play.click(HtmlLocator.role("button", { name: "Looks off" }))
      yield* play.expectIgnored()
      yield* play.expect(HtmlLocator.role("status")).toHaveText("0")
      yield* play.expect(HtmlLocator.role("button", { name: "Looks off" })).toBeDisabled(false)
    }))

  it.effect("the loader slides down in and out over 150ms; aria-busy follows loading", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Spinner, {})
      yield* play.expect(loader).toHaveCount(0)
      yield* play.click(HtmlLocator.role("button", { name: "Toggle" }))
      yield* play.expect(HtmlLocator.role("button", { name: "Refresh" })).toHaveAttribute("aria-busy", "true")
      // Keyless: the settled "in" styles at once.
      yield* play.expect(settledLoader).toHaveStyle({ opacity: "1", transform: "translateY(0)" })
      yield* play.expect(loader).toHaveStyle({ opacity: "0", transform: "translateY(-100%)" })
      yield* paint
      yield* play.expect(loader).toHaveStyle({ opacity: "1", transform: "translateY(0)", transitionDuration: "150ms" })
      yield* TestClock.adjust("150 millis")
      yield* play.click(HtmlLocator.role("button", { name: "Toggle" }))
      yield* play.expect(HtmlLocator.role("button", { name: "Refresh" })).toHaveAttribute("aria-busy", false)
      yield* paint
      yield* TestClock.adjust("150 millis")
      yield* play.expect(loader).toHaveCount(0)
    }))
})
