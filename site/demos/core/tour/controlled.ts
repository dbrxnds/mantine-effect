import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, TextInput, Tour, TourStep } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedGoToStep: { step: Schema.Number },
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

export const Demo = Html.component({
  name: "TourControlledDemo",
  model: Schema.Struct({ active: Schema.Boolean, step: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: false, step: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedGoToStep: ({ step }) => $.evolve({ step, active: true }),
      RequestedStep: ({ step }) => $.evolve({ step }),
      RequestedCloseTour: () => $.evolve({ active: false })
    }),
  view: (h, model) =>
    h.div.children(
      Group(h).children(
        Button(h, { attributes: { root: { id: "controlled-target-1" } } }).children("First target"),
        TextInput(h, { id: "controlled-target-2", placeholder: "Second target" })
      ),
      Group(h, { mt: "md" }).children(
        Button(h, { onPress: Msg.ClickedGoToStep({ step: 0 }) }).children("Go to step 1"),
        Button(h, { onPress: Msg.ClickedGoToStep({ step: 1 }) }).children("Go to step 2")
      ),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        steps: [
          TourStep({ target: "#controlled-target-1", title: "Step 1", children: "This is the first step." }),
          TourStep({ target: "#controlled-target-2", title: "Step 2", children: "This is the second step." })
        ]
      })
    )
})
