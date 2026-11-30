import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Group, Stepper } from "mantine-effect"

// Mantine's demo `Content` box
const Content = <M>(h: Html.H<M>) =>
  Box(h, {
    style: {
      height: "60px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontWeight: "500",
      fontSize: "var(--mantine-font-size-lg)"
    }
  })

const Msg = UiSchema.TaggedEnum({
  ClickedStep: { step: Schema.Number },
  ClickedNextStep: {},
  ClickedPreviousStep: {}
})

export const Demo = Html.component({
  name: "StepperAllowNextStepsSelectDemo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 1 }),
  update: {
    ClickedStep: ($, { step }) => $.evolve({ active: step }),
    ClickedNextStep: ($) => $.evolve({ active: (current) => (current < 3 ? current + 1 : current) }),
    ClickedPreviousStep: ($) => $.evolve({ active: (current) => (current > 0 ? current - 1 : current) })
  },
  view: (h, model) =>
    h.div.children(
      Stepper(h, {
        active: model.active,
        onStepClick: (step) => Msg.ClickedStep({ step }),
        allowNextStepsSelect: false,
        steps: [
          {
            label: "First step",
            description: "Create an account",
            children: Content(h).children("Step 1 content: Create an account")
          },
          {
            label: "Second step",
            description: "Verify email",
            children: Content(h).children("Step 2 content: Verify email")
          },
          {
            label: "Final step",
            description: "Get full access",
            children: Content(h).children("Step 3 content: Get full access")
          }
        ],
        completed: Content(h).children("Completed, click back button to get to previous step")
      }),
      Group(h, { justify: "center", mt: "xl" }).children(
        Button(h, { variant: "default", onPress: Msg.ClickedPreviousStep() }).children("Back"),
        Button(h, { onPress: Msg.ClickedNextStep() }).children("Next step")
      )
    )
})
