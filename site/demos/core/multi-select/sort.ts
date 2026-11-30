import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type ComboboxItem, MultiSelect, type OptionsFilter } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  const filtered = (options as Array<ComboboxItem>).filter((option) =>
    option.label.toLowerCase().trim().includes(search.toLowerCase().trim())
  )

  filtered.sort((a, b) => a.label.localeCompare(b.label))
  return filtered
}

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "MultiSelectSortDemo",
  model: Schema.Struct({
    value: Schema.Array(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: [], search: "", opened: false }),
  update: {
    PickedValues: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    MultiSelect(h, {
      label: "Your favorite libraries",
      placeholder: "Pick values",
      data: ["4 – React", "1 – Angular", "3 – Vue", "2 – Svelte"],
      filter: optionsFilter,
      searchable: true,
      value: model.value,
      onChange: (value) => Msg.PickedValues({ value }),
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
