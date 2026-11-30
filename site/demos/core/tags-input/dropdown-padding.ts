import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { TagsInput } from "mantine-effect"

const Field = Schema.Literals(["zero", "ten"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedTags: { field: Field, value: Schema.Array(Schema.String) },
  UpdatedSearch: { field: Field, search: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "TagsInputDropdownPaddingDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.Array(Schema.String)),
    searches: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { zero: [], ten: [] }, searches: { zero: "", ten: "" }, opened: null }),
  update: {
    UpdatedTags: ($, { field, value }) => $.evolve({ values: { ...$.model.values, [field]: value } }),
    UpdatedSearch: ($, { field, search }) => $.evolve({ searches: { ...$.model.searches, [field]: search } }),
    RequestedOpen: ($, { field }) => $.evolve({ opened: field }),
    RequestedClose: ($, { field }) => ($.model.opened === field ? $.evolve({ opened: null }) : $.model)
  },
  view: (h, model) => {
    // The part of the Model each TagsInput reads and writes.
    const state = (field: Field) => ({
      key: field,
      value: model.values[field],
      onChange: (value: ReadonlyArray<string>) => Msg.UpdatedTags({ field, value }),
      searchValue: model.searches[field],
      onSearchChange: (search: string) => Msg.UpdatedSearch({ field, search }),
      dropdownOpened: model.opened === field,
      onDropdownOpen: Msg.RequestedOpen({ field }),
      onDropdownClose: Msg.RequestedClose({ field })
    })
    return h.div.children(
      TagsInput(h, {
        label: "Zero padding",
        placeholder: "Pick value or enter anything",
        data: ["React", "Angular", "Vue", "Svelte"],
        comboboxProps: { dropdownPadding: 0 },
        ...state("zero")
      }),
      TagsInput(h, {
        mt: "md",
        label: "10px padding",
        placeholder: "Pick value or enter anything",
        data: ["React", "Angular", "Vue", "Svelte"],
        comboboxProps: { dropdownPadding: 10 },
        ...state("ten")
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
