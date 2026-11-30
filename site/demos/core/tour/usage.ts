import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, TextInput, Tour, TourStep } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

export const Demo = Html.component({
  name: "TourUsageDemo",
  model: Schema.Struct({ active: Schema.Boolean, step: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: false, step: 0 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedStartTour: () => $.evolve({ step: 0, active: true }),
      RequestedStep: ({ step }) => $.evolve({ step }),
      RequestedCloseTour: () => $.evolve({ active: false })
    }),
  view: (h, model) =>
    h.div.children(
      Group(h).children(
        Button(h, { attributes: { root: { id: "tour-target-1" } } }).children("First target"),
        TextInput(h, { id: "tour-target-2", placeholder: "Second target" }),
        Button(h, { variant: "outline", attributes: { root: { id: "tour-target-3" } } }).children("Third target")
      ),
      Button(h, { mt: "md", onPress: Msg.ClickedStartTour() }).children("Start tour"),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        steps: [
          TourStep({ target: "#tour-target-1", title: "Step 1", children: "This is the first step of the tour." }),
          TourStep({ target: "#tour-target-2", title: "Step 2", children: "This is the second step of the tour." }),
          TourStep({ target: "#tour-target-3", title: "Step 3", children: "This is the third and final step." })
        ]
      })
    )
})
