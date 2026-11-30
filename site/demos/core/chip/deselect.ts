import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Chip, ChipGroup, Group } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  PickedValue: { value: Schema.String },
  ClickedChip: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ChipDeselectDemo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ value: "first" }),
  update: {
    PickedValue: ($, { value }) => $.evolve({ value }),
    // A checked radio sends no `change`: a click on the checked chip clears the value.
    ClickedChip: ($, { value }) => $.evolve({ value: (current) => (current === value ? null : current) })
  },
  view: (h, model) =>
    Group(h).children(
      ChipGroup(h, {
        value: model.value,
        onChange: (value) => Msg.PickedValue({ value }),
        children: (group) =>
          [["first", "First"], ["second", "Second"], ["third", "Third"]].map(([value, label]) =>
            h.div.on("click", () => Msg.ClickedChip({ value })).children(Chip(h, group.item(value)).children(label))
          )
      })
    )
})

export const meta = { centered: true }
