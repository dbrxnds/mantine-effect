import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Center, SegmentedControl } from "mantine-effect"
import { ArrowSquareOutIcon, CodeIcon, EyeIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ PickedSegment: { value: Schema.String } })

export const Demo = Html.component({
  name: "SegmentedControlLabelsDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "preview" }),
  update: { PickedSegment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => {
    const label = (icon: typeof EyeIcon, text: string) =>
      Center(h, { style: { gap: "10px" } }).children(icon(h, { size: 16 }), h.span.children(text))
    return SegmentedControl(h, {
      data: [
        { value: "preview", label: label(EyeIcon, "Preview") },
        { value: "code", label: label(CodeIcon, "Code") },
        { value: "export", label: label(ArrowSquareOutIcon, "Export") }
      ],
      value: model.value,
      onChange: (value) => Msg.PickedSegment({ value })
    })
  }
})

export const meta = { centered: true }
