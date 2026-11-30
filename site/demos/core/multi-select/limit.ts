import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { MultiSelect } from "mantine-effect"

const largeData = Array(100_000)
  .fill(0)
  .map((_, index) => `Option ${index}`)

const Msg = UiSchema.TaggedEnum({
  PickedValues: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "MultiSelectLimitDemo",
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
      label: "100 000 options autocomplete",
      placeholder: "Use limit to optimize performance",
      limit: 5,
      data: largeData,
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
