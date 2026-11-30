import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenFrameworks: {},
  RequestedCloseFrameworks: {},
  PickedFrameworks: { value: Schema.Array(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverMultipleDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: [] }),
  update: {
    RequestedOpenFrameworks: ($) => $.evolve({ opened: true }),
    RequestedCloseFrameworks: ($) => $.evolve({ opened: false }),
    PickedFrameworks: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    ComboboxPopover(h, {
      data: ["React", "Angular", "Vue", "Svelte"],
      value: model.value,
      onChange: (value) => Msg.PickedFrameworks({ value: Array.isArray(value) ? value : [] }),
      multiple: true,
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenFrameworks(),
      onDropdownClose: Msg.RequestedCloseFrameworks(),
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children(model.value.length > 0 ? model.value.join(", ") : "Select frameworks")
    })
})

export const meta = { centered: true }
