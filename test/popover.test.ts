// @vitest-environment happy-dom
import { Popover as MPopover } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Popover as KitPopover, PopoverEvents } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Popover, PopoverDropdown, PopoverTarget } from "../src/components/Popover.ts"
import type { NormalNode } from "./parity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

// The port wraps target and dropdown in a `display: contents` div, and the
// dropdown in the kit's portal and positioner.
const kitWrapper = (node: NormalNode) =>
  node.attrs.class === undefined && node.tag === "div" &&
  (node.attrs.popover !== undefined || node.attrs.role === "presentation" || node.attrs.style !== undefined)

const base = { opened: true, withinPortal: false, transitionProps: { duration: 0 } }

const port = (props: Record<string, unknown>) => (h: Html.H<never>) =>
  Popover(h, {
    ...(props as any),
    opened: true,
    children: (popover) => [
      PopoverTarget(popover, h.button.children("Toggle")),
      PopoverDropdown(popover).children("Dropdown")
    ]
  })

const mantine = (props: Record<string, unknown>) =>
  m(MPopover, { ...base, ...props }, m(MPopover.Target, null, m("button", null, "Toggle")), m(MPopover.Dropdown, null, "Dropdown"))

describe("Popover parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["radius and shadow", { radius: "md", shadow: "xl" }],
    ["position top-start, fixed", { position: "top-start", floatingStrategy: "fixed" }],
    ["arrow on the side", { withArrow: true, position: "bottom-start" }],
    ["arrow centred", { withArrow: true, arrowPosition: "center", position: "right" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(port(props), mantine(props), {
        unwrap: kitWrapper,
        // The kit owns the trigger (`type="button"`, ids, ARIA) and the dropdown's tabindex.
        ignore: ["tabindex", "type"]
      }))
  }
})

const FiltersMessage = UiSchema.TaggedEnum({ RequestedOpenFilters: {}, RequestedCloseFilters: {} })

const Filters = Html.component({
  name: "Filters",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: FiltersMessage
}).make({
  init: () => ({ opened: false }),
  update: {
    RequestedOpenFilters: ($) => $.evolve({ opened: true }),
    RequestedCloseFilters: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Popover(h, {
      opened: model.opened,
      onChange: (opened) => opened ? FiltersMessage.RequestedOpenFilters() : FiltersMessage.RequestedCloseFilters(),
      children: (popover) => [
        PopoverTarget(popover, h.button.children("Filters")),
        PopoverDropdown(popover).children(h.p("Filter form"))
      ]
    })
})

describe("Popover behaviour", () => {
  it.effect("open and close requests reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Filters, {})
      s.expect(Locator.className("mantine-Popover-dropdown")).toHaveAttributes({ "data-position": "bottom" })
        .childEmit(KitPopover, PopoverEvents.RequestedOpen({ triggerId: null, reason: "trigger-press" }))
        .expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "true" })
        .childEmit(KitPopover, PopoverEvents.RequestedClose({ reason: "escape-key" }))
        .expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "false" })
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("pressing the target toggles the dropdown", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Filters, {})
        yield* play.click(Locator.text("Filters"))
        yield* play.expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "true" })
        yield* play.click(Locator.text("Filters"))
        yield* play.expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "false" })
      }))
  })
})
