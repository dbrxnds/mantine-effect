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
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { ActionIcon, ActionIconGroup, ActionIconGroupSection } from "../src/components/ActionIcon.ts"
import { Button } from "../src/components/Button.ts"
import { ButtonGroup, ButtonGroupSection } from "../src/components/ButtonGroup.ts"
import { expectParity, m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/** Parity, minus attributes Mantine leaks onto the DOM through `...others` (the group sections' `color`). */
const expectParityDropping = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  leaked: ReadonlyArray<string>
) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
      nodes.map((node) =>
        typeof node === "string" ? node : {
          ...node,
          attrs: Object.fromEntries(Object.entries(node.attrs).filter(([key]) => !leaked.includes(key))),
          children: strip(node.children)
        }
      )
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml), strip(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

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
    ["loading with loaderProps", { loading: true, loaderProps: { type: "dots" } }],
    ["aria-label", { "aria-label": "Settings" }],
    ["style props", { mt: "md", className: "extra", style: { opacity: 0.5 } }],
    ["unstyled", { unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => ActionIcon(h, props as any).children("i"), m(MActionIcon, props, "i")))
  }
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
      expectParityDropping(
        (h) => ActionIconGroupSection(h, props as any).children("12"),
        m(MActionIconGroupSection, props, "12"),
        ["color"]
      ))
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
      expectParityDropping(
        (h) => ButtonGroupSection(h, props as any).children("12"),
        m(MButtonGroupSection, props, "12"),
        ["color"]
      ))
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
