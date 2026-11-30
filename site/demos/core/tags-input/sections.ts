import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { TagsInput } from "mantine-effect"
import { SquaresFourIcon } from "#icons"

const Field = Schema.Literals(["left", "right"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedTags: { field: Field, value: Schema.Array(Schema.String) },
  UpdatedSearch: { field: Field, search: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "TagsInputSectionsDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.Array(Schema.String)),
    searches: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { left: [], right: [] }, searches: { left: "", right: "" }, opened: null }),
  update: {
    UpdatedTags: ($, { field, value }) => $.evolve({ values: { ...$.model.values, [field]: value } }),
    UpdatedSearch: ($, { field, search }) => $.evolve({ searches: { ...$.model.searches, [field]: search } }),
    RequestedOpen: ($, { field }) => $.evolve({ opened: field }),
    RequestedClose: ($, { field }) => ($.model.opened === field ? $.evolve({ opened: null }) : $.model)
  },
  view: (h, model) => {
    const icon = SquaresFourIcon(h, { size: 16 })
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
        data: ["React", "Angular", "Vue"],
        leftSectionPointerEvents: "none",
        leftSection: icon,
        label: "Your favorite library",
        placeholder: "Your favorite library",
        ...state("left")
      }),
      TagsInput(h, {
        mt: "md",
        data: ["React", "Angular", "Vue"],
        rightSectionPointerEvents: "none",
        rightSection: icon,
        label: "Your favorite library",
        placeholder: "Your favorite library",
        ...state("right")
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
