import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ RequestedOpenPopover: {}, RequestedClosePopover: {} })

export const Demo = Html.component({
  name: "PopoverSameWidthDemo",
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
      width: "target",
      position: "bottom",
      withArrow: true,
      shadow: "md",
      children: (popover) => [
        Button(h, { w: 280, renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
        PopoverDropdown(popover).children(
          Text(h, { size: "sm" }).children(
            "This popover has same width as target, it is useful when you are building input dropdowns"
          )
        )
      ]
    })
})

export const meta = { centered: true }
