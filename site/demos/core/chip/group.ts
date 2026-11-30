import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Chip, ChipGroup, Group } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  PickedSingle: { value: Schema.String },
  PickedMultiple: { value: Schema.Array(Schema.String) }
})

export const Demo = Html.component({
  name: "ChipGroupDemo",
  model: Schema.Struct({ single: Schema.NullOr(Schema.String), multiple: Schema.Array(Schema.String) }),
  message: Msg
}).make({
  init: () => ({ single: null, multiple: [] }),
  update: {
    PickedSingle: ($, { value }) => $.evolve({ single: value }),
    PickedMultiple: ($, { value }) => $.evolve({ multiple: value })
  },
  view: (h, model) =>
    Box(h).children(
      ChipGroup(h, {
        value: model.single,
        onChange: (value) => Msg.PickedSingle({ value }),
        children: (group) =>
          Group(h, { justify: "center" }).children(
            Chip(h, group.item("1")).children("Single chip"),
            Chip(h, group.item("2")).children("Can be selected"),
            Chip(h, group.item("3")).children("At a time")
          )
      }),
      ChipGroup(h, {
        multiple: true,
        value: model.multiple,
        onChange: (value) => Msg.PickedMultiple({ value }),
        children: (group) =>
          Group(h, { justify: "center", mt: "md" }).children(
            Chip(h, group.item("1")).children("Multiple chips"),
            Chip(h, group.item("2")).children("Can be selected"),
            Chip(h, group.item("3")).children("At a time")
          )
      })
    )
})
