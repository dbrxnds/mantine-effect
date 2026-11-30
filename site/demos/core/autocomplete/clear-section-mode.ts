import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete, Stack } from "mantine-effect"
import { CaretDownIcon } from "#icons"

const Field = Schema.Literals(["both", "rightSection", "clear"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { field: Field, value: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "AutocompleteClearSectionModeDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { both: "React", rightSection: "React", clear: "React" }, opened: null }),
  update: {
    UpdatedValue: ($, { field, value }) => $.evolve({ values: { ...$.model.values, [field]: value } }),
    RequestedOpen: ($, { field }) => $.evolve({ opened: field }),
    RequestedClose: ($, { field }) => ($.model.opened === field ? $.evolve({ opened: null }) : $.model)
  },
  view: (h, model) => {
    // The part of the Model each Autocomplete reads and writes.
    const state = (field: Field) => ({
      key: field,
      value: model.values[field],
      onChange: (value: string) => Msg.UpdatedValue({ field, value }),
      dropdownOpened: model.opened === field,
      onDropdownOpen: Msg.RequestedOpen({ field }),
      onDropdownClose: Msg.RequestedClose({ field })
    })
    return Stack(h).children(
      Autocomplete(h, {
        label: "clearSectionMode='both' (default)",
        placeholder: "Pick value",
        data: ["React", "Angular", "Vue", "Svelte"],
        clearable: true,
        rightSection: CaretDownIcon(h, { size: 16 }),
        clearSectionMode: "both",
        ...state("both")
      }),
      Autocomplete(h, {
        label: "clearSectionMode='rightSection'",
        placeholder: "Pick value",
        data: ["React", "Angular", "Vue", "Svelte"],
        clearable: true,
        rightSection: CaretDownIcon(h, { size: 16 }),
        clearSectionMode: "rightSection",
        ...state("rightSection")
      }),
      Autocomplete(h, {
        label: "clearSectionMode='clear'",
        placeholder: "Pick value",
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
