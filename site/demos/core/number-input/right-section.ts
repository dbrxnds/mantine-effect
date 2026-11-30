import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"
import { ChartScatterIcon } from "#icons"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({
  UpdatedFirst: { value: NumberValue },
  UpdatedSecond: { value: NumberValue }
})

export const Demo = Html.component({
  name: "NumberInputRightSectionDemo",
  model: Schema.Struct({ first: NumberValue, second: NumberValue }),
  message: Msg
}).make({
  init: () => ({ first: "", second: "" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedFirst: ({ value }) => $.evolve({ first: value }),
      UpdatedSecond: ({ value }) => $.evolve({ second: value })
    }),
  view: (h, model) =>
    h.div.children(
      NumberInput(h, {
        label: "Hide controls",
        placeholder: "Hide controls",
        hideControls: true,
        value: model.first,
        onChange: (value) => Msg.UpdatedFirst({ value })
      }),
      NumberInput(h, {
        label: "Custom right section",
        placeholder: "Custom right section",
        mt: "md",
        rightSection: ChartScatterIcon(h),
        rightSectionPointerEvents: "none",
        value: model.second,
        onChange: (value) => Msg.UpdatedSecond({ value })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
