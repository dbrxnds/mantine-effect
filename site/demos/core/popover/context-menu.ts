import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Avatar,
  Button,
  Group,
  Paper,
  Popover,
  PopoverContextMenu,
  PopoverDropdown,
  Stack,
  Text
} from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ RequestedOpenPopover: {}, RequestedClosePopover: {} })

export const Demo = Html.component({
  name: "PopoverContextMenuDemo",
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
      width: 260,
      shadow: "md",
      position: "bottom-start",
      offset: 0,
      children: (popover) => [
        PopoverContextMenu(
          popover,
          Paper(h, { withBorder: true, p: "xl", radius: "md", style: { userSelect: "none", textAlign: "center" } })
            .children(
              Text(h, { fw: 500 }).children("Right-click anywhere inside this area"),
              Text(h, { c: "dimmed", size: "sm", mt: 4 }).children("A popover will open at the cursor position")
            )
        ),
        PopoverDropdown(popover).children(
          Stack(h, { gap: "xs" }).children(
            Group(h, { gap: "sm", wrap: "nowrap" }).children(
              Avatar(h, { radius: "xl", color: "blue" }).children("JD"),
              h.div.children(
                Text(h, { size: "sm", fw: 500 }).children("Jane Doe"),
                Text(h, { size: "xs", c: "dimmed" }).children("jane@example.com")
              )
            ),
            Group(h, { grow: true, gap: "xs" }).children(
              Button(h, { size: "xs", variant: "default" }).children("Message"),
              Button(h, { size: "xs" }).children("Follow")
            )
          )
        )
      ]
    })
})

export const meta = { centered: true }
