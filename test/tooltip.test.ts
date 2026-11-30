// @vitest-environment happy-dom
import { Tooltip as MTooltip } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { Tooltip as KitTooltip, TooltipEvents } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Tooltip } from "../src/components/Tooltip.ts"
import type { NormalNode } from "./parity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

// The port wraps tooltip and target in a `display: contents` div, and the tooltip in the kit's positioner.
const kitWrapper = (node: NormalNode) =>
  node.tag === "div" && node.attrs.class === undefined &&
  (node.attrs.popover !== undefined || node.attrs.style !== undefined)

const base = { opened: true, withinPortal: false, transitionProps: { duration: 0 } }

describe("Tooltip parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["color, radius, multiline", { color: "red", radius: "xl", multiline: true }],
    ["light variant, fixed", { color: "grape", variant: "light", floatingStrategy: "fixed" }],
    ["with arrow, bottom-end", { withArrow: true, position: "bottom-end" }],
    ["style props", { className: "mine", mt: 4 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Tooltip(h, { ...(props as any), label: "Tip", opened: true, children: h.button.children("Target") }),
        m(MTooltip, { ...base, ...props, label: "Tip" }, m("button", null, "Target")),
        { unwrap: kitWrapper, ignore: ["tabindex", "type", "data-floating-ui-focusable", "data-tooltip-trigger"] }
      ))
  }
})

const ToolbarMessage = UiSchema.TaggedEnum({ RequestedOpenBoldTip: {}, RequestedCloseBoldTip: {} })

const Toolbar = Html.component({
  name: "Toolbar",
  model: Schema.Struct({ boldTip: Schema.Boolean }),
  message: ToolbarMessage
}).make({
  init: () => ({ boldTip: false }),
  update: {
    RequestedOpenBoldTip: ($) => $.evolve({ boldTip: true }),
    RequestedCloseBoldTip: ($) => $.evolve({ boldTip: false })
  },
  view: (h, model) =>
    Tooltip(h, {
      label: "Bold",
      opened: model.boldTip,
      onOpen: ToolbarMessage.RequestedOpenBoldTip(),
      onClose: ToolbarMessage.RequestedCloseBoldTip(),
      children: h.button.attr("aria-label", "Bold").children("B")
    })
})

describe("Tooltip behaviour", () => {
  it.effect("open and close requests reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Toolbar, {})
      s.childEmit(KitTooltip, TooltipEvents.RequestedOpen())
        .expect(Locator.className("mantine-Tooltip-tooltip")).toHaveAttributes({ role: "tooltip", "data-open": "" })
        .childEmit(KitTooltip, TooltipEvents.RequestedClose())
        .expect(Locator.className("mantine-Tooltip-tooltip")).toHaveAttributes({ "data-closed": "" })
    }))
})
