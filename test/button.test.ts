// @vitest-environment happy-dom
import { Button as MButton, Loader as MLoader, UnstyledButton as MUnstyledButton } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { createElement } from "react"
import { Button } from "../src/components/Button.ts"
import { Loader } from "../src/components/Loader.ts"
import { UnstyledButton } from "../src/components/UnstyledButton.ts"
import { expectParity, m } from "./parity.ts"

describe("Loader parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["oval", { type: "oval", size: "sm", color: "red" }],
    ["bars", { type: "bars", size: "xl", color: "blue.3" }],
    ["dots", { type: "dots", size: 30 }],
    ["default", {}],
    ["css size and color", { size: "2rem", color: "#f0f" }],
    ["variant", { variant: "x", size: "md" }],
    ["style props and Styles API", { mt: { base: 2, md: 10 }, className: "c", classNames: { root: "r" }, styles: { root: { opacity: 0.5 } }, attributes: { root: { "data-x": "1" } } }],
    ["unstyled", { unstyled: true, type: "bars" }],
    ["unknown type", { type: "nope" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Loader(h, props as any), m(MLoader, props)))
  }
  it.effect("custom children", () =>
    expectParity(
      (h) => Loader(h, { size: "lg", mod: { x: true }, children: h.b("…") }),
      m(MLoader, { size: "lg", mod: { x: true } }, m("b", null, "…"))
    ))
  it.effect("custom loaders by type", () =>
    expectParity(
      (h) =>
        Loader(h, {
          type: "ring",
          size: "sm",
          loaders: { ring: (h) => h.span.attr("data-ring", "true").children(h.i("o")) }
        }),
      m(MLoader, {
        type: "ring",
        size: "sm",
        loaders: {
          ring: (props: object) => createElement("span", { ...props, "data-ring": "true" }, createElement("i", null, "o"))
        }
      })
    ))
})

describe("UnstyledButton parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["disabled", { disabled: true }],
    ["submit", { type: "submit" }],
    ["style props", { mt: "md", className: "x", style: { color: "red" }, mod: { a: 1 } }],
    ["unstyled", { unstyled: true }],
    ["Styles API", { classNames: { root: "r" }, styles: { root: { margin: "1px" } }, attributes: { root: { "data-y": "2" } } }],
    ["variant and size", { variant: "v", size: "lg" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => UnstyledButton(h, props as any).children("x"), m(MUnstyledButton, props, "x")))
  }
  it.effect("component tag", () =>
    expectParity(
      (h) => UnstyledButton(h, { component: "div" }).children("x"),
      m(MUnstyledButton, { component: "div" }, "x")
    ))
  it.effect("component builder", () =>
    expectParity(
      (h) => UnstyledButton(h, { component: h.a.attr("href", "/x") }).children("x"),
      m(MUnstyledButton, { component: "a", href: "/x" }, "x")
    ))
  it.effect("href shorthand", () =>
    expectParity((h) => UnstyledButton(h, { href: "/x" }).children("x"), m(MUnstyledButton, { component: "a", href: "/x" }, "x")))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => UnstyledButton(h, { renderRoot: (root) => root.attr("data-wrapped", "true") }).children("x"),
      m(MUnstyledButton, { renderRoot: (props: object) => createElement("button", { ...props, "data-wrapped": "true" }) }, "x")
    ))
})

describe("Button parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["light red lg xl", { variant: "light", color: "red", size: "lg", radius: "xl" }],
    ["outline shade", { variant: "outline", color: "grape.3" }],
    ["css color filled", { color: "#ff00aa" }],
    ["gradient", { variant: "gradient", gradient: { from: "pink", to: "yellow", deg: 90 } }],
    ["compact", { size: "compact-sm", variant: "default" }],
    ["compact xl", { size: "compact-xl" }],
    ["subtle, white, transparent", { variant: "subtle", color: "teal" }],
    ["white", { variant: "white" }],
    ["transparent", { variant: "transparent", color: "orange" }],
    ["numeric radius", { radius: 0 }],
    ["full width", { fullWidth: true }],
    ["style props", { mt: "md", px: 20, c: "dimmed", className: "extra" }],
    ["disabled", { disabled: true }],
    ["data-disabled", { "data-disabled": true }],
    ["autoContrast", { color: "yellow.2", autoContrast: true }],
    ["submit", { type: "submit" }],
    ["unstyled", { unstyled: true, leftSection: "L" }],
    [
      "Styles API",
      {
        classNames: { root: "r", inner: "i", label: "l", section: "s" },
        styles: { root: { margin: "1px" }, label: { color: "red" } },
        attributes: { root: { "data-x": "1" }, label: { "data-l": "2" } },
        leftSection: "L"
      }
    ],
    ["mod", { mod: ["a", { b: 2 }] }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Button(h, props as any).children("Label"), m(MButton, props, "Label")))
  }

  // Mantine leaks `justify` onto the <button> as an attribute (its bug).
  it.effect("justify", () =>
    expectParity((h) => Button(h, { justify: "space-between" }).children("J"), m(MButton, { justify: "space-between" }, "J"), {
      mantineQuirks: ["justify"]
    }))

  it.effect("sections", () =>
    expectParity(
      (h) => Button(h, { leftSection: "L", rightSection: h.b("R") }).children("Label"),
      m(MButton, { leftSection: "L", rightSection: m("b", null, "R") }, "Label")
    ))

  it.effect("loading: the loader in its entered transition", () =>
    expectParity((h) => Button(h, { loading: true }).children("Label"), m(MButton, { loading: true }, "Label")))
  it.effect("loading with a key: the Transition child's server render", () =>
    expectParity((h) => Button(h, { key: "b", loading: true }).children("Label"), m(MButton, { loading: true }, "Label")))
  it.effect("not loading with a key", () =>
    expectParity((h) => Button(h, { key: "b", loading: false }).children("Label"), m(MButton, { loading: false }, "Label")))
  it.effect("two keyless loading buttons in one parent", () =>
    expectParity(
      (h) => h.div(Button(h, { loading: true }).children("a"), Button(h, { loading: true }).children("b")),
      m("div", null, m(MButton, { loading: true }, "a"), m(MButton, { loading: true }, "b"))
    ))
  it.effect("loading false: no loader", () =>
    expectParity((h) => Button(h, { loading: false }).children("Label"), m(MButton, { loading: false }, "Label")))
  it.effect("loading with loaderProps", () =>
    expectParity(
      (h) => Button(h, { loading: true, loaderProps: { type: "dots", color: "red" } }).children("Label"),
      m(MButton, { loading: true, loaderProps: { type: "dots", color: "red" } }, "Label")
    ))

  it.effect("as a link (href)", () =>
    expectParity((h) => Button(h, { href: "/docs" }).children("Docs"), m(MButton, { component: "a", href: "/docs" }, "Docs")))
  it.effect("component tag", () =>
    expectParity((h) => Button(h, { component: "div" }).children("D"), m(MButton, { component: "div" }, "D")))
  it.effect("component builder", () =>
    expectParity(
      (h) => Button(h, { component: h.a.attrs({ href: "/x", target: "_blank" }) }).children("X"),
      m(MButton, { component: "a", href: "/x", target: "_blank" }, "X")
    ))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => Button(h, { renderRoot: (root) => root.attr("data-wrapped", "true") }).children("R"),
      m(MButton, { renderRoot: (props: object) => createElement("button", { ...props, "data-wrapped": "true" }) }, "R")
    ))
})

describe("Button responsive style props parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["mt and px by breakpoint", { mt: { base: "xs", md: "xl" }, px: { sm: 10, lg: "2rem" } }],
    ["base only object is inline", { w: { base: 200 } }],
    ["color and display", { c: { base: "red", sm: "blue.4" }, display: { base: "none", md: "block" } }],
    ["responsive with plain props", { m: "md", fz: { base: "sm", xl: "lg" }, fw: 700 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Button(h, props as any).children("R"), m(MButton, props, "R")))
  }
})

const Message = UiSchema.TaggedEnum({ ClickedSave: {}, ClickedTip: {}, ClickedLoading: {} })

const Page = Html.component({
  name: "Page",
  model: Schema.Struct({ saves: Schema.Number, loading: Schema.Boolean }),
  message: Message
}).make({
  init: () => ({ saves: 0, loading: false }),
  update: ($, message) =>
    Message.match(message, {
      ClickedSave: () => $.evolve({ saves: (n) => n + 1, loading: true }),
      ClickedTip: () => $.evolve({ saves: (n) => n + 100 }),
      ClickedLoading: () => $.evolve({ loading: (loading) => !loading })
    }),
  view: (h, model) =>
    h.div(
      Button(h, { key: "save", loading: model.loading, onPress: Message.ClickedSave() }).children("Save"),
      Button(h, { "data-disabled": true, onPress: Message.ClickedTip() }).children("Tip"),
      // Keyless: settled loaders, no Transition child, so any number share a parent.
      Button(h, { loading: true }).children("Busy one"),
      Button(h, { loading: model.loading }).children("Busy two"),
      Button(h, { disabled: true, onPress: Message.ClickedTip() }).children("Off"),
      h.button.attr("type", "button").on("click", Message.ClickedLoading()).children("Toggle"),
      h.output.attr("aria-label", "saves").children(String(model.saves))
    )
})

const saves = HtmlLocator.label("saves")
const loader = Locator.className("mantine-Button-loader")
const saveLoader = Locator.inside(HtmlLocator.role("button", { name: "Save" }), loader)
const paint = Effect.gen(function*() {
  yield* TestAnimationFrames.fire()
  yield* TestAnimationFrames.fire()
  yield* TestHost.settle
})

it.layer(Layer.mergeAll(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("Button behaviour", (it) => {
  it.effect("a press sends onPress; disabled and data-disabled send nothing; loading disables", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Page, {})
      yield* play.click(HtmlLocator.role("button", { name: "Tip" }))
      yield* play.expectIgnored()
      yield* play.expect(saves).toHaveText("0")
      yield* play.expect(HtmlLocator.role("button", { name: "Tip" })).toBeDisabled(false)
      yield* play.expect(HtmlLocator.role("button", { name: "Off" })).toBeDisabled()
      yield* play.click(HtmlLocator.role("button", { name: "Save" }))
      yield* play.expect(saves).toHaveText("1")
      yield* play.expect(HtmlLocator.role("button", { name: "Save" })).toBeDisabled()
    }))

  it.effect("keyless buttons show the settled loader with no transition", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Page, {})
      const settled = Locator.inside(HtmlLocator.role("button", { name: "Busy one" }), loader)
      yield* play.expect(settled).toHaveStyle({ opacity: "1", transitionDuration: "150ms" })
      yield* play.expect(Locator.inside(HtmlLocator.role("button", { name: "Busy two" }), loader)).toHaveCount(0)
      yield* play.click(HtmlLocator.role("button", { name: "Toggle" }))
      // No pre-entering step: the settled "in" styles at once.
      yield* play.expect(Locator.inside(HtmlLocator.role("button", { name: "Busy two" }), loader)).toHaveStyle({ opacity: "1" })
    }))

  it.effect("with a key, the loader enters and leaves with Mantine's 150ms transition", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Page, {})
      yield* play.expect(saveLoader).toHaveCount(0)
      yield* play.click(HtmlLocator.role("button", { name: "Toggle" }))
      // pre-entering: drawn with the out styles.
      yield* play.expect(saveLoader).toHaveStyle({ opacity: "0", transform: "translate(-50%, -200%)" })
      yield* paint
      yield* play.expect(saveLoader).toHaveStyle({ opacity: "1", transitionDuration: "150ms" })
      yield* TestClock.adjust("150 millis")
      yield* play.click(HtmlLocator.role("button", { name: "Toggle" }))
      yield* paint
      yield* play.expect(saveLoader).toHaveStyle({ opacity: "0" })
      yield* TestClock.adjust("149 millis")
      yield* play.expect(saveLoader).toHaveCount(1)
      yield* TestClock.adjust("1 millis")
      yield* play.expect(saveLoader).toHaveCount(0)
    }))
})

describe("Styles API numeric values", () => {
  it.effect("numbers get px unless the property is unitless, as React writes them", () =>
    expectParity(
      (h) => Button(h, { styles: { root: { padding: 2, opacity: 0.5, zIndex: 3, margin: 0 } as any } }).children("N"),
      m(MButton, { styles: { root: { padding: 2, opacity: 0.5, zIndex: 3, margin: 0 } } }, "N")
    ))
})
