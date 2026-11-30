import { NavLink as MNavLink } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { NavLink, type NavLinkOptions } from "../src/components/NavLink.ts"
import { expectParity, m, renderEffect } from "./parity.ts"

// Mantine leaks `color` onto the root `<a>` as an attribute (rule 4).
const quirks = { mantineQuirks: ["color"] }

const parity = (props: Record<string, unknown>) =>
  expectParity((h) => NavLink(h, props as NavLinkOptions<never>), m(MNavLink, props), quirks)

describe("NavLink parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["leaf", { label: "Home" }],
    ["leaf link with attributes", { label: "Home", href: "/home", id: "home" }],
    ["active default (light)", { label: "Home", active: true }],
    ["active filled", { label: "Home", active: true, variant: "filled" }],
    ["active subtle red", { label: "Home", active: true, variant: "subtle", color: "red" }],
    ["color without variant", { label: "Home", color: "grape" }],
    ["autoContrast", { label: "Home", active: true, variant: "filled", color: "yellow.2", autoContrast: true }],
    ["description and sections", { label: "Home", description: "Start here", leftSection: "L", rightSection: "R" }],
    ["noWrap, disabled", { label: "Home", noWrap: true, disabled: true }],
    ["style props, responsive", { label: "Home", mt: "md", px: { base: 2, lg: 8 }, className: "extra", style: { color: "red" } }],
    ["unstyled, classNames, styles", {
      label: "Home",
      description: "d",
      unstyled: true,
      classNames: { label: "lbl", body: "bd" },
      styles: { description: { color: "red" } }
    }]
  ]
  for (const [name, props] of cases) it.effect(name, () => parity(props))

  it.effect("component: a button, or a builder", () =>
    Effect.gen(function*() {
      yield* parity({ label: "As button", component: "button" })
      yield* expectParity(
        (h) => NavLink(h, { label: "Router link", component: h.a.attr("href", "/r").attr("data-router", "x") }),
        m(MNavLink, { label: "Router link", href: "/r", "data-router": "x" })
      )
      yield* expectParity(
        (h) => NavLink(h, { label: "Wrapped", renderRoot: (root) => root.attr("data-wrapped", "y") }),
        m(MNavLink, { label: "Wrapped", "data-wrapped": "y" })
      )
    }))

  it.effect("target and rel through attrs", () =>
    expectParity(
      (h) => NavLink(h, { label: "Docs", href: "/d", attrs: { target: "_blank", rel: "noopener" } }),
      m(MNavLink, { label: "Docs", href: "/d", target: "_blank", rel: "noopener" })
    ))

  // Closed nested links compare against Mantine's `display-none` mode (see Collapse.ts).
  const nested = (props: Record<string, unknown>, mantineProps: Record<string, unknown> = {}) =>
    expectParity(
      (h) =>
        NavLink(h, {
          label: "Parent",
          ...props,
          children: [NavLink(h, { label: "Child one" }), NavLink(h, { label: "Child two", href: "/two" })]
        } as NavLinkOptions<never>),
      m(
        MNavLink,
        { label: "Parent", ...props, ...mantineProps },
        m(MNavLink, { key: 1, label: "Child one" }),
        m(MNavLink, { key: 2, label: "Child two", href: "/two" })
      ),
      quirks
    )

  it.effect("nested open", () => nested({ opened: true }))
  it.effect("nested closed, keepMounted false", () => nested({ opened: false, keepMounted: false }))
  it.effect("nested open, offset, no rotation, own right section", () =>
    nested({ opened: true, childrenOffset: "xl", disableRightSectionRotation: true, rightSection: "›" }))
  it.effect("nested open with leftSection, numeric offset, classNames on collapse and children", () =>
    nested({
      opened: true,
      leftSection: "L",
      childrenOffset: 30,
      classNames: { collapse: "cl", children: "ch", chevron: "cv" },
      styles: { chevron: { color: "red" } }
    }))
  it.effect("a parent nested in an open parent", () =>
    expectParity(
      (h) =>
        NavLink(h, {
          label: "Outer",
          opened: true,
          children: [
            NavLink(h, { label: "Leaf" }),
            NavLink(h, { label: "Inner", opened: true, children: [NavLink(h, { label: "Deep" })] })
          ]
        }),
      m(
        MNavLink,
        { label: "Outer", opened: true },
        m(MNavLink, { key: 1, label: "Leaf" }),
        m(MNavLink, { key: 2, label: "Inner", opened: true }, m(MNavLink, { label: "Deep" }))
      )
    ))

  it.effect("closed nested links keep their content (activity mode, see Collapse.ts)", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect((h) =>
        NavLink(h, { label: "P", opened: false, children: NavLink(h, { label: "Hidden child" }) })
      )
      assert.match(html, /aria-expanded="false"/)
      assert.match(html, /Hidden child/)
    }))
})

const HarnessMessage = UiSchema.TaggedEnum({
  ToggledSettings: { opened: Schema.Boolean },
  ClickedSettings: {},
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
    ClickedSettings: ($) => $.evolve({ log: (log) => [...log, "settings"] }),
    ClickedBilling: ($) => $.evolve({ log: (log) => [...log, "billing"] })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log.join(",")),
      NavLink(h, {
        label: "Settings",
        opened: model.opened,
        onClick: HarnessMessage.ClickedSettings(),
        onChange: (opened) => HarnessMessage.ToggledSettings({ opened }),
        children: [
          NavLink(h, { label: "Billing", onClick: HarnessMessage.ClickedBilling(), disabled: true }),
          NavLink(h, { label: "Nested", opened: false, children: [NavLink(h, { label: "Deep" })] })
        ]
      })
    )
})

// The roots have no `href`, so no link role: find them by their label.
const link = (name: string) => Locator.text(name)
const log = HtmlLocator.role("status")

it.layer(TestHost.layer(), { buildPerTest: true })("NavLink behaviour", (it) => {
  it.effect("a parent's click sends onClick, then onChange with the toggled opened", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.click(link("Settings"))
      yield* play.expect(log).toHaveText("settings,opened:true")
      yield* play.click(link("Settings"))
      yield* play.expect(log).toHaveText("settings,opened:true,settings,opened:false")
    }))

  it.effect("Space on a parent toggles it; other keys don't", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.keydown(link("Settings"), " ", { code: "Space" })
      yield* play.keydown(link("Settings"), "Enter", { code: "Enter" })
      yield* play.expectIgnored()
      yield* play.expect(log).toHaveText("opened:true")
      yield* play.expect(Locator.attr("aria-expanded", "true")).toExist()
    }))

  it.effect("a leaf's click sends onClick, disabled or not (Mantine's CSS turns pointer events off)", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.click(link("Settings"))
      yield* play.click(link("Billing"))
      yield* play.expect(log).toHaveText("settings,opened:true,billing")
    }))
})
