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
  name: "StepperAllowStepSelectDemo",
  model: Schema.Struct({ active: Schema.Number, highestStepVisited: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 1, highestStepVisited: 1 }),
  update: ($, message) => {
    const handleStepChange = (nextStep: number) => {
      const isOutOfBounds = nextStep > 3 || nextStep < 0

      if (isOutOfBounds) {
        return $.model
      }

      return $.evolve({ active: nextStep, highestStepVisited: (hSC) => Math.max(hSC, nextStep) })
    }
    return Msg.match(message, {
      ClickedStep: ({ step }) => $.evolve({ active: step }),
      ClickedNextStep: () => handleStepChange($.model.active + 1),
      ClickedPreviousStep: () => handleStepChange($.model.active - 1)
    })
  },
  view: (h, model) => {
    // Allow the user to freely go back and forth between visited steps.
    const shouldAllowSelectStep = (step: number) => model.highestStepVisited >= step && model.active !== step

    return h.div.children(
      Stepper(h, {
        active: model.active,
        onStepClick: (step) => Msg.ClickedStep({ step }),
        steps: [
          {
            label: "First step",
            description: "Create an account",
            allowStepSelect: shouldAllowSelectStep(0),
            children: Content(h).children("Step 1 content: Create an account")
          },
          {
            label: "Second step",
            description: "Verify email",
            allowStepSelect: shouldAllowSelectStep(1),
            children: Content(h).children("Step 2 content: Verify email")
          },
          {
            label: "Final step",
            description: "Get full access",
            allowStepSelect: shouldAllowSelectStep(2),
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
  }
})
