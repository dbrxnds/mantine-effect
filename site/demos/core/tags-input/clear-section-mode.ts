import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Stack, TagsInput } from "mantine-effect"
import { CaretDownIcon } from "#icons"

const Field = Schema.Literals(["both", "rightSection", "clear"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedTags: { field: Field, value: Schema.Array(Schema.String) },
  UpdatedSearch: { field: Field, search: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "TagsInputClearSectionModeDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.Array(Schema.String)),
    searches: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({
    values: { both: ["React"], rightSection: ["React"], clear: ["React"] },
    searches: { both: "", rightSection: "", clear: "" },
    opened: null
  }),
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
    return Stack(h).children(
      TagsInput(h, {
        label: "clearSectionMode='both' (default)",
        placeholder: "Enter tags",
        data: ["React", "Angular", "Vue", "Svelte"],
        clearable: true,
        rightSection: CaretDownIcon(h, { size: 16 }),
        clearSectionMode: "both",
        ...state("both")
      }),
      TagsInput(h, {
        label: "clearSectionMode='rightSection'",
        placeholder: "Enter tags",
        data: ["React", "Angular", "Vue", "Svelte"],
        clearable: true,
        rightSection: CaretDownIcon(h, { size: 16 }),
        clearSectionMode: "rightSection",
        ...state("rightSection")
      }),
      TagsInput(h, {
        label: "clearSectionMode='clear'",
        placeholder: "Enter tags",
        data: ["React", "Angular", "Vue", "Svelte"],
        clearable: true,
        rightSection: CaretDownIcon(h, { size: 16 }),
        clearSectionMode: "clear",
        ...state("clear")
      })
    )
  }
})

export const meta = { maxWidth: 340, centered: true }
