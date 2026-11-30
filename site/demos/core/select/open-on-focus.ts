import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Select } from "mantine-effect"

const Field = Schema.Literals(["opensOnFocus", "staysClosed"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  PickedValue: { field: Field, value: Schema.NullOr(Schema.String) },
  UpdatedSearch: { field: Field, search: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "SelectOpenOnFocusDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.NullOr(Schema.String)),
    searches: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({
    values: { opensOnFocus: null, staysClosed: null },
    searches: { opensOnFocus: "", staysClosed: "" },
    opened: null
  }),
  update: {
    PickedValue: ($, { field, value }) => $.evolve({ values: { ...$.model.values, [field]: value } }),
    UpdatedSearch: ($, { field, search }) => $.evolve({ searches: { ...$.model.searches, [field]: search } }),
    RequestedOpen: ($, { field }) => $.evolve({ opened: field }),
    RequestedClose: ($, { field }) => ($.model.opened === field ? $.evolve({ opened: null }) : $.model)
  },
  view: (h, model) => {
    // The part of the Model each Select reads and writes.
    const state = (field: Field) => ({
      key: field,
      value: model.values[field],
      onChange: (value: string | null) => Msg.PickedValue({ field, value }),
      searchValue: model.searches[field],
      onSearchChange: (search: string) => Msg.UpdatedSearch({ field, search }),
      dropdownOpened: model.opened === field,
      onDropdownOpen: Msg.RequestedOpen({ field }),
      onDropdownClose: Msg.RequestedClose({ field })
    })
    return h.div.children(
      Select(h, {
        label: "Opens on focus",
        placeholder: "Pick value",
        searchable: true,
        openOnFocus: true,
        data: ["React", "Angular", "Vue", "Svelte"],
        ...state("opensOnFocus")
      }),
      Select(h, {
        label: "Does not open on focus",
        placeholder: "Pick value",
        searchable: true,
        openOnFocus: false,
        data: ["React", "Angular", "Vue", "Svelte"],
        ...state("staysClosed")
      })
    )
  }
})

export const meta = { maxWidth: 340 }
