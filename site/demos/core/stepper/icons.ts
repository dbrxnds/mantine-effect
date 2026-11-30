import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Stepper } from "mantine-effect"
import { CheckCircleIcon, EnvelopeOpenIcon, ShieldCheckIcon, UserCheckIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedStep: { step: Schema.Number } })

export const Demo = Html.component({
  name: "StepperIconsDemo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 1 }),
  update: ($, { step }) => $.evolve({ active: step }),
  view: (h, model) =>
    Stepper(h, {
      active: model.active,
      onStepClick: (step) => Msg.ClickedStep({ step }),
      completedIcon: CheckCircleIcon(h, { size: 18 }),
      steps: [
        { icon: UserCheckIcon(h, { size: 18 }), label: "Step 1", description: "Create an account" },
        { icon: EnvelopeOpenIcon(h, { size: 18 }), label: "Step 2", description: "Verify email" },
        { icon: ShieldCheckIcon(h, { size: 18 }), label: "Step 3", description: "Get full access" }
      ]
    })
})
