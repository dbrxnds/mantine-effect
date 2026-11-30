import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Stepper } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedStep: { step: Schema.Number } })

export const Demo = Html.component({
  name: "StepperStylesApi2Demo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 1 }),
  update: ($, { step }) => $.evolve({ active: step }),
  view: (h, model) =>
    Stepper(h, {
      active: model.active,
      onStepClick: (step) => Msg.ClickedStep({ step }),
      styles: {
        stepBody: {
          display: "none"
        },

        step: {
          padding: "0"
        },

        stepIcon: {
          borderWidth: "3px"
        },

        separator: {
          marginLeft: "-2px",
          marginRight: "-2px",
          height: "6px"
        }
      },
      steps: [
        { label: "Step 1", description: "Create an account" },
        { label: "Step 2", description: "Verify email" },
        { label: "Step 3", description: "Get full access" }
      ]
    })
})
