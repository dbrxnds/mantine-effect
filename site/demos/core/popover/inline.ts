import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Mark, Popover, PopoverDropdown, PopoverTarget, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ RequestedOpenPopover: {}, RequestedClosePopover: {} })

export const Demo = Html.component({
  name: "PopoverInlineDemo",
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
    Text(h).children(
      "Stantler’s magnificent antlers were traded at high prices as works of art. As a result, this Pokémon was hunted close to extinction by those who were after the priceless antlers. ",
      Popover(h, {
        opened: model.opened,
        onChange: (opened) => opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover(),
        middlewares: { flip: true, shift: true, inline: true },
        position: "top",
        children: (popover) => [
          PopoverTarget(popover, Mark(h).children("When visiting a junkyard")),
          PopoverDropdown(popover).children("Inline dropdown")
        ]
      }),
      ", you may catch sight of it having an intense fight with Murkrow over shiny objects.Ho-Oh’s feathers glow in seven colors depending on the angle at which they are struck by light. These feathers are said to bring happiness to the bearers. This Pokémon is said to live at the foot of a rainbow."
    )
})
