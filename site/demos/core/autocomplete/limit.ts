import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete } from "mantine-effect"

const largeData = Array(100_000)
  .fill(0)
  .map((_, index) => `Option ${index}`)

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "AutocompleteLimitDemo",
  model: Schema.Struct({ value: Schema.String, opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "", opened: false }),
  update: {
    UpdatedValue: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Autocomplete(h, {
      label: "100 000 options autocomplete",
      placeholder: "Use limit to optimize performance",
      limit: 5,
      data: largeData,
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
