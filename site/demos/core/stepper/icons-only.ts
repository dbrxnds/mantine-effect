import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Stepper } from "mantine-effect"
import { EnvelopeOpenIcon, ShieldCheckIcon, UserCheckIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ClickedStep: { step: Schema.Number } })

export const Demo = Html.component({
  name: "StepperIconsOnlyDemo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 0 }),
  update: ($, { step }) => $.evolve({ active: step }),
  view: (h, model) =>
    Stepper(h, {
      active: model.active,
      onStepClick: (step) => Msg.ClickedStep({ step }),
      steps: [
        { icon: UserCheckIcon(h, { size: 18 }) },
        { icon: EnvelopeOpenIcon(h, { size: 18 }) },
        { icon: ShieldCheckIcon(h, { size: 18 }) }
      ]
    })
})
