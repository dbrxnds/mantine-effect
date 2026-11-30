import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete, type ComboboxItem, type OptionsFilter } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  const splittedSearch = search.toLowerCase().trim().split(" ")
  return (options as Array<ComboboxItem>).filter((option) => {
    const words = option.label.toLowerCase().trim().split(" ")
    return splittedSearch.every((searchWord) => words.some((word) => word.includes(searchWord)))
  })
}

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "AutocompleteSearchDemo",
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
      label: "Your country",
      placeholder: "Pick value or enter anything",
      data: ["Great Britain", "Russian Federation", "United States"],
      filter: optionsFilter,
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
