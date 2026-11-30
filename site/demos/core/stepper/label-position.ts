import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Stepper } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedStep: { step: Schema.Number } })

export const Demo = Html.component({
  name: "StepperLabelPositionDemo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 1 }),
  update: ($, { step }) => $.evolve({ active: step }),
  view: (h, model) =>
    Stepper(h, {
      active: model.active,
      onStepClick: (step) => Msg.ClickedStep({ step }),
      labelPosition: "bottom",
      steps: [
        { label: "Account" },
        { label: "Verification" },
        { label: "Access" }
      ]
    })
})

export const meta = { maxWidth: 500, centered: true }
