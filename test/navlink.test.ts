import { NavLink as MNavLink } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { NavLink, type NavLinkOptions } from "../src/components/NavLink.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/**
 * Parity with what only one side writes removed:
 * - Mantine leaks `color` onto the root `<a>` as an attribute.
 * - On the nested links' Collapse (the kit Collapsible's panel): `id`,
 *   `data-open`, `data-closed`, `hidden`, and the inline `--collapsible-panel-*`
 *   custom properties and `animation-name`. An open Collapse also keeps
 *   `height: var(--collapsible-panel-height)`, `overflow: hidden` and a
 *   `height, opacity` transition (see Collapse.ts); those are compared after
 *   being reset to Mantine's resting values.
 */
const isCollapse = (node: NormalNode) =>
  Array.isArray(node.attrs.class) && (node.attrs.class as Array<string>).includes("mantine-NavLink-collapse")

const normalizeStyle = (style: Record<string, string>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(style)) {
    if (name.startsWith("--collapsible-panel-") || name === "animation-name") continue
    if (name === "height" && value === "var(--collapsible-panel-height)") continue
    if (name === "overflow" && style.height === "var(--collapsible-panel-height)") continue
    if (name === "transition" && value.startsWith("height ")) out[name] = value.replace(/^height [^,]*, /, "")
    else out[name] = value
  }
  return out
}

const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
  nodes.map((node) => {
    if (typeof node === "string") return node
    const collapse = isCollapse(node)
    const attrs: Record<string, unknown> = {}
    for (const [attr, value] of Object.entries(node.attrs)) {
      if (node.tag === "a" && attr === "color") continue
      if (collapse && ["id", "data-open", "data-closed", "hidden"].includes(attr)) continue
      attrs[attr] = collapse && attr === "style" ? normalizeStyle(value as Record<string, string>) : value
    }
    return { tag: node.tag, attrs, children: strip(node.children) }
  })

const expectNavLinkParity = (port: (h: Html.H<never>) => unknown, mantine: ReactElement) =>
  Effect.map(renderEffect(port as any), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(strip(normalizeEffect(portHtml)), strip(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

const parity = (props: Record<string, unknown>) =>
  expectNavLinkParity((h) => NavLink(h, props as NavLinkOptions<never>), m(MNavLink, props))

describe("NavLink parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["leaf", { label: "Home" }],
    ["leaf link", { label: "Home", href: "/home" }],
    ["active default (light)", { label: "Home", active: true }],
    ["active filled", { label: "Home", active: true, variant: "filled" }],
    ["active subtle red", { label: "Home", active: true, variant: "subtle", color: "red" }],
    ["autoContrast", { label: "Home", active: true, variant: "filled", color: "yellow.2", autoContrast: true }],
    ["description and sections", { label: "Home", description: "Start here", leftSection: "L", rightSection: "R" }],
    ["noWrap, disabled", { label: "Home", noWrap: true, disabled: true }],
    ["style props", { label: "Home", mt: "md", className: "extra", style: { color: "red" } }]
  ]
  for (const [name, props] of cases) it.effect(name, () => parity(props))

  const nested = (props: Record<string, unknown>) =>
    expectNavLinkParity(
      (h) =>
        NavLink(h, {
          label: "Parent",
          ...props,
          children: [NavLink(h, { label: "Child one" }), NavLink(h, { label: "Child two", href: "/two" })]
        } as NavLinkOptions<never>),
      m(
        MNavLink,
        { label: "Parent", ...props },
        m(MNavLink, { key: 1, label: "Child one" }),
        m(MNavLink, { key: 2, label: "Child two", href: "/two" })
      )
    )

  it.effect("nested closed", () => nested({ opened: false }))
  it.effect("nested open", () => nested({ opened: true }))
  it.effect("nested open, offset, no rotation, own right section", () =>
    nested({ opened: true, childrenOffset: "xl", disableRightSectionRotation: true, rightSection: "›" }))
  it.effect("a parent nested in an open parent", () =>
    expectNavLinkParity(
      (h) =>
        NavLink(h, {
          label: "Outer",
          opened: true,
          children: [NavLink(h, { label: "Leaf" }), NavLink(h, { label: "Inner", children: [NavLink(h, { label: "Deep" })] })]
        }),
      m(
        MNavLink,
        { label: "Outer", opened: true },
        m(MNavLink, { key: 1, label: "Leaf" }),
        m(MNavLink, { key: 2, label: "Inner" }, m(MNavLink, { label: "Deep" }))
      )
    ))
  it.effect("nested closed with leftSection", () => nested({ opened: false, leftSection: "L", childrenOffset: 30 }))
})

const HarnessMessage = UiSchema.TaggedEnum({
  ToggledSettings: { opened: Schema.Boolean },
  ClickedBilling: {}
})

const Harness = Html.component({
  name: "NavLinkHarness",
  model: Schema.Struct({ opened: Schema.Boolean, log: Schema.Array(Schema.String) }),
  message: HarnessMessage
}).make({
  init: () => ({ opened: false, log: [] }),
  update: {
    ToggledSettings: ($, { opened }) => $.evolve({ opened, log: (log) => [...log, `opened:${opened}`] }),
    ClickedBilling: ($) => $.evolve({ log: (log) => [...log, "billing"] })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log.join(",")),
      NavLink(h, {
        label: "Settings",
        opened: model.opened,
        onChange: (opened) => HarnessMessage.ToggledSettings({ opened }),
        children: [
          NavLink(h, { label: "Billing", onClick: HarnessMessage.ClickedBilling() }),
          NavLink(h, { label: "Nested", opened: false, children: [NavLink(h, { label: "Deep" })] })
        ]
      })
    )
})

const link = (name: string) => name
const log = HtmlLocator.role("status")

it.layer(TestHost.layer(), { buildPerTest: true })("NavLink behaviour", (it) => {
  it.effect("a parent's click sends onChange with the toggled opened", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.click(link("Settings"))
      yield* play.expect(log).toHaveText("opened:true")
      yield* play.click(link("Settings"))
      yield* play.expect(log).toHaveText("opened:true,opened:false")
    }))

  it.effect("a leaf's click sends onClick", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.click(link("Settings"))
      yield* play.click(link("Billing"))
      yield* play.expect(log).toHaveText("opened:true,billing")
    }))
})
