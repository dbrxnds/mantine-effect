import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Autocomplete } from "mantine-effect"
import { SquaresFourIcon } from "#icons"

const Field = Schema.Literals(["left", "right"])
type Field = typeof Field.Type

const Msg = UiSchema.TaggedEnum({
  UpdatedValue: { field: Field, value: Schema.String },
  RequestedOpen: { field: Field },
  RequestedClose: { field: Field }
})

export const Demo = Html.component({
  name: "AutocompleteSectionsDemo",
  model: Schema.Struct({
    values: Schema.Record(Field, Schema.String),
    opened: Schema.NullOr(Field)
  }),
  message: Msg
}).make({
  init: () => ({ values: { left: "", right: "" }, opened: null }),
  update: {
    UpdatedValue: ($, { field, value }) => $.evolve({ values: { ...$.model.values, [field]: value } }),
    RequestedOpen: ($, { field }) => $.evolve({ opened: field }),
    RequestedClose: ($, { field }) => ($.model.opened === field ? $.evolve({ opened: null }) : $.model)
  },
  view: (h, model) => {
    const icon = SquaresFourIcon(h, { size: 16 })
    // The part of the Model each Autocomplete reads and writes.
    const state = (field: Field) => ({
      key: field,
      value: model.values[field],
      onChange: (value: string) => Msg.UpdatedValue({ field, value }),
      dropdownOpened: model.opened === field,
      onDropdownOpen: Msg.RequestedOpen({ field }),
      onDropdownClose: Msg.RequestedClose({ field })
    })
    return h.div.children(
      Autocomplete(h, {
        data: ["React", "Angular", "Vue"],
        leftSectionPointerEvents: "none",
        leftSection: icon,
        label: "Your favorite library",
        placeholder: "Your favorite library",
        ...state("left")
      }),
      Autocomplete(h, {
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
