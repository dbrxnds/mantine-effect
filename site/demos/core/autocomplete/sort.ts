import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete, type ComboboxItem, type OptionsFilter } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  const filtered = (options as Array<ComboboxItem>).filter((option) =>
    option.label.toLowerCase().trim().includes(search.toLowerCase().trim())
  )

  filtered.sort((a, b) => a.label.localeCompare(b.label))
  return filtered
}

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { value: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "AutocompleteSortDemo",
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
      label: "Your favorite library",
      placeholder: "Pick value or enter anything",
      data: ["4 – React", "1 – Angular", "3 – Vue", "2 – Svelte"],
      filter: optionsFilter,
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
