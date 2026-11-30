import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const data = Array(50)
  .fill(0)
  .map((_, index) => `Option ${index}`)

const Msg = UiSchema.TaggedEnum({
  RequestedOpenOption: {},
  RequestedCloseOption: {},
  PickedOption: { value: Schema.NullOr(Schema.String) }
})

export const Demo = Html.component({
  name: "ComboboxPopoverScrollAreaDemo",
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
      data: data,
      value: model.value,
      onChange: (value) => Msg.PickedOption({ value: typeof value === "string" ? value : null }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenOption(),
      onDropdownClose: Msg.RequestedCloseOption(),
      maxDropdownHeight: 200,
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200 })
          .children("Select option")
    })
})

export const meta = { centered: true }
