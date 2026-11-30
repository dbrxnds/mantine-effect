import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl, VisuallyHidden } from "mantine-effect"
import { ArrowSquareOutIcon, CodeIcon, EyeIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ PickedSegment: { value: Schema.String } })

export const Demo = Html.component({
  name: "SegmentedControlIconsOnlyDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "preview" }),
  update: { PickedSegment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => {
    const iconProps = { style: "display: block", size: 20 }
    const label = (icon: typeof EyeIcon, text: string) => [icon(h, iconProps), VisuallyHidden(h).children(text)]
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
