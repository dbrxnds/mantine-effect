import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl, Stack, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedSegment: { value: Schema.String } })

export const Demo = Html.component({
  name: "SegmentedControlDisabledDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "code" }),
  update: { PickedSegment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Stack(h, { align: "center" }).children(
      h.div.children(
        Text(h, { size: "sm", fw: 500, mb: 3 }).children("Disabled control"),
        SegmentedControl(h, {
          key: "control",
          disabled: true,
          data: [
            { value: "preview", label: "Preview" },
            { value: "code", label: "Code" },
            { value: "export", label: "Export" }
          ]
        })
      ),
      h.div.children(
        Text(h, { size: "sm", fw: 500, mb: 3 }).children("Disabled option"),
        SegmentedControl(h, {
          key: "option",
          value: model.value,
          onChange: (value) => Msg.PickedSegment({ value }),
          data: [
            { value: "preview", label: "Preview", disabled: true },
            { value: "code", label: "Code" },
            { value: "export", label: "Export" }
          ]
        })
      )
    )
})

export const meta = { defaultExpanded: false }
