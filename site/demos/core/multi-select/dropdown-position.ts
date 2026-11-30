import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MultiSelect } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "MultiSelectDropdownPositionDemo",
  model: Schema.Struct({ value: Schema.Array(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: [], opened: false }),
  update: {
    PickedValues: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    MultiSelect(h, {
      label: "Your favorite libraries",
      placeholder: "Pick values",
      data: ["React", "Angular", "Vue", "Svelte"],
      comboboxProps: { position: "top", middlewares: { flip: false, shift: false } },
      value: model.value,
      onChange: (value) => Msg.PickedValues({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
