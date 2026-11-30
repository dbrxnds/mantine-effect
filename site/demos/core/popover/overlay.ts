import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Anchor,
  Avatar,
  Group,
  Popover,
  PopoverDropdown,
  PopoverTarget,
  Stack,
  Text,
  UnstyledButton
} from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ RequestedOpenPopover: {}, RequestedClosePopover: {} })

const avatar = "https://avatars.githubusercontent.com/u/79146003?s=200&v=4"

export const Demo = Html.component({
  name: "PopoverOverlayDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      RequestedOpenPopover: () => $.evolve({ opened: true }),
      RequestedClosePopover: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    Popover(h, {
      opened: model.opened,
      onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
      width: 320,
      shadow: "md",
      withArrow: true,
      withOverlay: true,
      overlayProps: { zIndex: 10000, blur: "8px" },
      zIndex: 10001,
      children: (popover) => [
        UnstyledButton(h, {
          style: { zIndex: "10001", position: "relative" },
          renderRoot: (root) => PopoverTarget(popover, root)
        }).children(Avatar(h, { src: avatar, radius: "xl" })),
        PopoverDropdown(popover).children(
          Group(h).children(
            Avatar(h, { src: avatar, radius: "xl" }),
            Stack(h, { gap: 5 }).children(
              Text(h, { size: "sm", fw: 700, style: { lineHeight: "1" } }).children("Mantine"),
              Anchor(h, { href: "https://x.com/mantinedev", c: "dimmed", size: "xs", style: { lineHeight: "1" } })
                .children("@mantinedev")
            )
          ),
          Text(h, { size: "sm", mt: "md" }).children(
            "Customizable React components and hooks library with focus on usability, accessibility and developer experience"
          ),
          Group(h, { mt: "md", gap: "xl" }).children(
            Text(h, { size: "sm" }).children(h.b.children("0"), " Following"),
            Text(h, { size: "sm" }).children(h.b.children("1,174"), " Followers")
          )
        )
      ]
    })
})

export const meta = { centered: true }
