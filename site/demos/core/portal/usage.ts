import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ RequestedOpenPopover: {}, RequestedClosePopover: {} })

// The popover is written inside a clipped box with a low z-index, and still shows
// above everything: its dropdown is in the browser's top layer.
export const Demo = Html.component({
  name: "PortalUsageDemo",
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
    Box(h, { pos: "relative", style: { zIndex: "1", overflow: "hidden" }, p: "md", bd: "1px dashed var(--mantine-color-gray-5)" })
      .children(
        Text(h, { size: "sm", mb: "sm" }).children("position: relative; z-index: 1; overflow: hidden"),
        Popover(h, {
          opened: model.opened,
          onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
          position: "bottom",
          withArrow: true,
          children: (popover) => [
            PopoverTarget(popover, Button(h, { variant: "default" }).children("Open popover")),
            PopoverDropdown(popover).children(Text(h, { size: "sm" }).children("Not clipped by the box"))
          ]
        })
      )
})

export const meta = { centered: true }
