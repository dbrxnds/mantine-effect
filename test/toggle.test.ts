// @vitest-environment happy-dom
import { Toggle as MToggle } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Toggle } from "../src/components/Toggle.ts"
import { expectParity, m } from "./parity.ts"

describe("Toggle parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["active", { active: true }],
    ["inactive", { active: false }],
    ["light red lg xl", { variant: "light", color: "red", size: "lg", radius: "xl", active: true }],
    ["outline", { variant: "outline" }],
    ["subtle shade", { variant: "subtle", color: "grape.3" }],
    ["default variant", { variant: "default" }],
    ["css color", { color: "#ff00aa" }],
    ["numeric size", { size: 42 }],
    ["radius 0", { radius: 0 }],
    ["autoContrast", { color: "yellow.2", autoContrast: true, active: true }],
    ["autoWidth", { autoWidth: true }],
    ["disabled", { disabled: true, active: true }],
    ["tabIndex", { tabIndex: 3 }],
    ["disabled overrides tabIndex", { disabled: true, tabIndex: 3 }],
    ["aria-label", { "aria-label": "Bold" }],
    ["style props", { mt: "md", px: 20, className: "extra", style: { opacity: 0.5 } }],
    ["responsive style props", { mt: { base: "xs", md: "xl" }, w: { sm: 40, lg: "3rem" } }],
    ["mod", { mod: { kind: "x" } }],
    ["unstyled", { unstyled: true }],
    ["classNames and styles", { classNames: { root: "r" }, styles: { root: { color: "red" } } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Toggle(h, props as any).children("B"), m(MToggle, props, "B")))
  }
  it.effect("component a", () =>
    expectParity(
      (h) => Toggle(h, { component: "a", active: true }).attr("href", "/x").children("B"),
      m(MToggle, { component: "a", href: "/x", active: true }, "B")
    ))
  it.effect("component builder", () =>
    expectParity(
      (h) => Toggle(h, { component: h.a.attr("href", "/y") }).children("B"),
      m(MToggle, { component: "a", href: "/y" }, "B")
    ))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => Toggle(h, { renderRoot: (root) => root.attr("title", "t") }).children("B"),
      m(MToggle, { renderRoot: (props: object) => m("button", { ...props, title: "t" }) }, "B")
    ))
})

const Message = UiSchema.TaggedEnum({ ToggledBold: { bold: Schema.Boolean }, ClickedLink: {} })

const Editor = Html.component({
  name: "Editor",
  model: Schema.Struct({ bold: Schema.Boolean, links: Schema.Number }),
  message: Message
}).make({
  init: () => ({ bold: false, links: 0 }),
  update: ($, message) =>
    Message.match(message, {
      ToggledBold: ({ bold }) => ({ ...$.model, bold }),
      ClickedLink: () => ({ ...$.model, links: $.model.links + 1 })
    }),
  view: (h, model) =>
    h.div(
      Toggle(h, {
        active: model.bold,
        "aria-label": "Bold",
        onChange: (bold) => Message.ToggledBold({ bold })
      }).children("B"),
      Toggle(h, { "aria-label": "Off", disabled: true, onChange: (bold) => Message.ToggledBold({ bold }) }).children("x"),
      Toggle(h, { "aria-label": "Link", onPress: Message.ClickedLink() }).children("L"),
      h.p.attr("role", "status").children(`${model.bold} ${model.links}`)
    )
})

describe("Toggle behaviour", () => {
  it.effect("a press asks for the other state; disabled does nothing; onPress without onChange", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Editor, {})
      s.expect(HtmlLocator.role("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false")
        .click(HtmlLocator.role("button", { name: "Bold" }))
        .expect(HtmlLocator.role("status")).toHaveText("true 0")
        .expect(HtmlLocator.role("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true")
        .expect(HtmlLocator.role("button", { name: "Bold" })).toHaveAttribute("data-active", "true")
        .click(HtmlLocator.role("button", { name: "Bold" }))
        .expect(HtmlLocator.role("status")).toHaveText("false 0")
        .expect(HtmlLocator.role("button", { name: "Off" })).toBeDisabled()
        .click(HtmlLocator.role("button", { name: "Link" }))
        .expect(HtmlLocator.role("status")).toHaveText("false 1")
    }))
})
