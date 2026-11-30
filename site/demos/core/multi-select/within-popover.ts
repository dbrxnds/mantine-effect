import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, MultiSelect, Popover, PopoverDropdown, PopoverTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenPopover: {},
  RequestedClosePopover: {},
  PickedValues: { value: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "MultiSelectWithinPopoverDemo",
  model: Schema.Struct({
    popoverOpened: Schema.Boolean,
    value: Schema.Array(Schema.String),
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ popoverOpened: false, value: [], opened: false }),
  update: {
    RequestedOpenPopover: ($) => $.evolve({ popoverOpened: true }),
    RequestedClosePopover: ($) => $.evolve({ popoverOpened: false, opened: false }),
    PickedValues: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Popover(h, {
      opened: model.popoverOpened,
      onChange: (opened) => (opened ? Msg.RequestedOpenPopover() : Msg.RequestedClosePopover()),
      width: 300,
      position: "bottom",
      withArrow: true,
      shadow: "md",
      children: (popover) => [
        Button(h, { renderRoot: (root) => PopoverTarget(popover, root) }).children("Toggle popover"),
        PopoverDropdown(popover).children(
          // The dropdown is in the top layer: it needs no `withinPortal: false`.
          MultiSelect(h, {
            label: "Your favorite libraries",
            placeholder: "Pick values",
            data: ["React", "Angular", "Vue", "Svelte"],
            value: model.value,
            onChange: (value) => Msg.PickedValues({ value }),
            dropdownOpened: model.opened,
            onDropdownOpen: Msg.RequestedOpen(),
            onDropdownClose: Msg.RequestedClose()
          })
        )
      ]
    })
})

export const meta = { centered: true }
