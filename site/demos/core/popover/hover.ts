import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ EnteredButton: {}, LeftButton: {} })

export const Demo = Html.component({
  name: "PopoverHoverDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      EnteredButton: () => $.evolve({ opened: true }),
      LeftButton: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    Popover(h, {
      opened: model.opened,
      width: 200,
      position: "bottom",
      withArrow: true,
      shadow: "md",
      children: (popover) => [
        Button(h, {
          renderRoot: (root) =>
            PopoverTarget(popover, root).on("mouseenter", Msg.EnteredButton()).on("mouseleave", Msg.LeftButton())
        }).children("Hover to see popover"),
        PopoverDropdown(popover, { style: { pointerEvents: "none" } }).children(
          Text(h, { size: "sm" }).children("This popover is shown when user hovers the target element")
        )
      ]
    })
})

export const meta = { centered: true }
