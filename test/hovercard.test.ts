// @vitest-environment happy-dom
import { HoverCard as MHoverCard } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { Popover as KitPopover, PopoverEvents } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { HoverCard, HoverCardDropdown, HoverCardTarget } from "../src/components/HoverCard.ts"
import type { NormalNode } from "./parity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

const kitWrapper = (node: NormalNode) =>
  node.attrs.class === undefined && node.tag === "div" &&
  (node.attrs.popover !== undefined || node.attrs.role === "presentation" || node.attrs.style !== undefined)

describe("HoverCard parity (opened)", () => {
  for (const [name, props] of [["default", {}], ["arrow, shadow, width", { withArrow: true, shadow: "md", width: 280 }]] as const) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) =>
          HoverCard(h, {
            ...(props as any),
            opened: true,
            children: (hoverCard) => [
              HoverCardTarget(hoverCard, h.button.children("Hover")),
              HoverCardDropdown(hoverCard).children("Card")
            ]
          }),
        m(
          MHoverCard,
          { ...props, initiallyOpened: true, withinPortal: false, transitionProps: { duration: 0 } },
          m(MHoverCard.Target, null, m("button", null, "Hover")),
          m(MHoverCard.Dropdown, null, "Card")
        ),
        { unwrap: kitWrapper, ignore: ["tabindex", "type"] }
      ))
  }
})

const ProfileMessage = UiSchema.TaggedEnum({ RequestedOpenCard: {}, RequestedCloseCard: {} })

const Profile = Html.component({
  name: "Profile",
  model: Schema.Struct({ card: Schema.Boolean }),
  message: ProfileMessage
}).make({
  init: () => ({ card: false }),
  update: {
    RequestedOpenCard: ($) => $.evolve({ card: true }),
    RequestedCloseCard: ($) => $.evolve({ card: false })
  },
  view: (h, model) =>
    HoverCard(h, {
      opened: model.card,
      onOpen: ProfileMessage.RequestedOpenCard(),
      onClose: ProfileMessage.RequestedCloseCard(),
      children: (hoverCard) => [
        HoverCardTarget(hoverCard, h.button.children("@effect")),
        HoverCardDropdown(hoverCard).children("Profile card")
      ]
    })
})

describe("HoverCard behaviour", () => {
  it.effect("hover requests reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Profile, {})
      s.childEmit(KitPopover, PopoverEvents.RequestedOpen({ triggerId: null, reason: "trigger-hover" }))
        .expect(Locator.className("mantine-HoverCard-dropdown")).toHaveAttributes({ "data-open": "" })
        .childEmit(KitPopover, PopoverEvents.RequestedClose({ reason: "trigger-hover" }))
        .expect(Locator.className("mantine-HoverCard-dropdown")).toHaveAttributes({ "data-closed": "" })
    }))
})
