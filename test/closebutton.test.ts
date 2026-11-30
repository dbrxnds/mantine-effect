// @vitest-environment happy-dom
import { CloseButton as MCloseButton, UnstyledButton as MUnstyledButton } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement } from "react"
import { CloseButton } from "../src/components/CloseButton.ts"
import { UnstyledButton } from "../src/components/UnstyledButton.ts"
import { expectParity, m } from "./parity.ts"

describe("UnstyledButton parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["disabled", { disabled: true }],
    ["style props", { mt: "md", p: 4, className: "extra", mod: { active: true } }],
    ["unstyled", { unstyled: true }],
    ["submit", { type: "submit" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => UnstyledButton(h, props as any).children("x"), m(MUnstyledButton, props, "x")))
  }
  it.effect("as a link", () =>
    expectParity(
      (h) => UnstyledButton(h, { href: "/a" }).children("x"),
      m(MUnstyledButton, { component: "a", href: "/a" }, "x")
    ))
})

describe("CloseButton parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["size radius iconSize", { size: "lg", radius: "xl", iconSize: 20 }],
    ["numeric size", { size: 24 }],
    ["transparent", { variant: "transparent" }],
    ["disabled", { disabled: true }],
    ["style props", { mt: "md", className: "extra", style: { color: "red" } }],
    ["aria-label", { "aria-label": "Close modal" }],
    ["unstyled", { unstyled: true }],
    ["data-disabled", { "data-disabled": true }],
    ["css size and icon size", { size: "2rem", iconSize: "1rem" }],
    ["responsive style props", { m: { base: 1, lg: 8 } }],
    [
      "Styles API",
      { classNames: { root: "r" }, styles: { root: { color: "red" } }, attributes: { root: { "data-x": "1" } }, mod: "m" }
    ]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => CloseButton(h, props as any), m(MCloseButton, props)))
  }
  it.effect("staticSelector", () =>
    expectParity((h) => CloseButton(h, { staticSelector: "Pill" }), m(MCloseButton, { __staticSelector: "Pill" })))
  it.effect("component builder", () =>
    expectParity((h) => CloseButton(h, { component: h.a.attr("href", "/") }), m(MCloseButton, { component: "a", href: "/" })))
  it.effect("renderRoot", () =>
    expectParity(
      (h) => CloseButton(h, { renderRoot: (root) => root.attr("data-wrapped", "true") }),
      m(MCloseButton, { renderRoot: (props: object) => createElement("button", { ...props, "data-wrapped": "true" }) })
    ))
  it.effect("custom icon and children", () =>
    expectParity(
      (h) => CloseButton(h, { icon: h.b("X") }).children("label"),
      m(MCloseButton, { icon: m("b", null, "X") }, "label")
    ))
})

const Message = UiSchema.TaggedEnum({ ClickedClose: {} })

const Closable = Html.component({
  name: "Closable",
  model: Schema.Struct({ closed: Schema.Number }),
  message: Message
}).make({
  init: () => ({ closed: 0 }),
  update: ($) => ({ closed: $.model.closed + 1 }),
  view: (h, model) =>
    h.div(
      CloseButton(h, { "aria-label": "Close", onPress: Message.ClickedClose() }),
      CloseButton(h, { "aria-label": "Disabled", disabled: true, onPress: Message.ClickedClose() }),
      CloseButton(h, { "aria-label": "Looks off", "data-disabled": true, onPress: Message.ClickedClose() }),
      h.p.attr("role", "status").children(String(model.closed))
    )
})

describe("CloseButton behaviour", () => {
  it.effect("a press sends onPress", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Closable, {})
      s.click(HtmlLocator.role("button", { name: "Close" }))
        .expect(HtmlLocator.role("status")).toHaveText("1")
        .click(HtmlLocator.role("button", { name: "Close" }))
        .expect(HtmlLocator.role("status")).toHaveText("2")
        .expect(HtmlLocator.role("button", { name: "Disabled" })).toBeDisabled()
        .expect(HtmlLocator.role("button", { name: "Looks off" })).toBeDisabled(false)
    }))
})
