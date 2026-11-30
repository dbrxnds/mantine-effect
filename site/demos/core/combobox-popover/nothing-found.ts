import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenOption: {},
  RequestedCloseOption: {},
  PickedOption: { value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverNothingFoundDemo",
  model: Schema.Struct({ opened: Schema.Boolean, value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ opened: false, value: null }),
  update: {
    RequestedOpenOption: ($) => $.evolve({ opened: true }),
    RequestedCloseOption: ($) => $.evolve({ opened: false }),
    PickedOption: ($, { value }) => $.evolve({ value })
  },
  view: (h, model) =>
    ComboboxPopover(h, {
      data: [],
      value: model.value,
      onChange: (value) => Msg.PickedOption({ value: typeof value === "string" ? value : null }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenOption(),
      onDropdownClose: Msg.RequestedCloseOption(),
      nothingFoundMessage: "No options available",
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children("Open dropdown")
    })
})

export const meta = { centered: true }
