import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type ComboboxItem, type OptionsFilter, TagsInput } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  const splittedSearch = search.toLowerCase().trim().split(" ")
  return (options as Array<ComboboxItem>).filter((option) => {
    const words = option.label.toLowerCase().trim().split(" ")
    return splittedSearch.every((searchWord) => words.some((word) => word.includes(searchWord)))
  })
}

const Msg = UiSchema.TaggedEnum({
  UpdatedTags: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "TagsInputSearchDemo",
  model: Schema.Struct({
    value: Schema.Array(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: [], search: "", opened: false }),
  update: {
    UpdatedTags: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    TagsInput(h, {
      label: "What countries have you visited?",
      placeholder: "Pick value or enter anything",
      data: ["Great Britain", "Russian Federation", "United States"],
      filter: optionsFilter,
      value: model.value,
      onChange: (value) => Msg.UpdatedTags({ value }),
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})

export const meta = { maxWidth: 340, centered: true }
