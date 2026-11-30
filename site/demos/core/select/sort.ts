import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type ComboboxItem, type OptionsFilter, Select } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  const filtered = (options as Array<ComboboxItem>).filter((option) =>
    option.label.toLowerCase().trim().includes(search.toLowerCase().trim())
  )

  filtered.sort((a, b) => a.label.localeCompare(b.label))
  return filtered
}

const Msg = UiSchema.TaggedEnum({
  PickedValue: { value: Schema.NullOr(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "SelectSortDemo",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: null, search: "", opened: false }),
  update: {
    PickedValue: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Select(h, {
      label: "Your favorite library",
      placeholder: "Pick value",
      data: ["4 – React", "1 – Angular", "3 – Vue", "2 – Svelte"],
      filter: optionsFilter,
      nothingFoundMessage: "Nothing found...",
      searchable: true,
      value: model.value,
      onChange: (value) => Msg.PickedValue({ value }),
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
