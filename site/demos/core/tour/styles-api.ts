import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Group, InlineStyles, TextInput, Tour, TourStep } from "mantine-effect"

// Demo.module.css
const css = `
.tour-tooltip {
  background-color: var(--mantine-color-blue-6);
  border-color: var(--mantine-color-blue-8);
}
.tour-title {
  color: var(--mantine-color-white);
}
.tour-body {
  color: var(--mantine-color-white);
}
.tour-step-counter {
  color: var(--mantine-color-blue-2);
}
.tour-close-button {
  color: var(--mantine-color-white);
}
.tour-navigation-button {
  color: var(--mantine-color-white);
  border-color: var(--mantine-color-blue-4);
  background-color: var(--mantine-color-blue-7);
}
@media (hover: hover) {
  .tour-navigation-button:hover {
    color: var(--mantine-color-white);
    background-color: var(--mantine-color-blue-8);
  }
}
@media (hover: none) {
  .tour-navigation-button:active {
    color: var(--mantine-color-white);
    background-color: var(--mantine-color-blue-8);
  }
}
`

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

export const Demo = Html.component({
  name: "TourStylesApiDemo",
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
    Box(h).children(
      InlineStyles(h, css),
      Group(h).children(
        Button(h, { attributes: { root: { id: "styles-target-1" } } }).children("First target"),
        TextInput(h, { id: "styles-target-2", placeholder: "Second target" }),
        Button(h, { variant: "outline", attributes: { root: { id: "styles-target-3" } } }).children("Third target")
      ),
      Button(h, { mt: "md", onPress: Msg.ClickedStartTour() }).children("Start tour"),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        classNames: {
          tooltip: "tour-tooltip",
          title: "tour-title",
          body: "tour-body",
          stepCounter: "tour-step-counter",
          closeButton: "tour-close-button",
          navigationButton: "tour-navigation-button"
        },
        steps: [
          TourStep({
            target: "#styles-target-1",
            title: "Step 1: Welcome",
            children: "This tour demonstrates how to customize Tour styles with classNames."
          }),
          TourStep({
            target: "#styles-target-2",
            title: "Step 2: Input",
            children: "You can style every part of the tooltip independently."
          }),
          TourStep({
            target: "#styles-target-3",
            title: "Step 3: Actions",
            children: "The tooltip, navigation buttons, and counters are all customized."
          })
        ]
      })
    )
})
