import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Tour, TourStep } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

const TourOverlayDemo = Html.component({
  name: "TourOverlayDemo",
  props: Schema.Struct({
    withOverlay: Schema.Boolean,
    withOverlayInteraction: Schema.Boolean,
    closeOnOverlayClick: Schema.Boolean,
    closeOnEscape: Schema.Boolean,
    withCloseButton: Schema.Boolean
  }),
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
        Button(h, { attributes: { root: { id: "overlay-target-1" } } }).children("First target"),
        Button(h, { variant: "light", attributes: { root: { id: "overlay-target-2" } } }).children("Second target")
      ),
      Button(h, { mt: "md", onPress: Msg.ClickedStartTour() }).children("Start tour"),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        ...h.props,
        steps: [
          TourStep({ target: "#overlay-target-1", title: "First step", children: "This is the first step of the tour." }),
          TourStep({ target: "#overlay-target-2", title: "Second step", children: "This is the second step of the tour." })
        ]
      })
    )
})

export const configurator: ConfiguratorDemo = {
  render: (_h, props) =>
    TourOverlayDemo(_h, {
      props: {
        withOverlay: props.withOverlay,
        withOverlayInteraction: props.withOverlayInteraction,
        closeOnOverlayClick: props.closeOnOverlayClick,
        closeOnEscape: props.closeOnEscape,
        withCloseButton: props.withCloseButton
      }
    }),
  code: `
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Tour, TourStep } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {}
})

const Demo = Html.component({
  name: "Demo",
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
        Button(h, { attributes: { root: { id: "overlay-target-1" } } }).children("First target"),
        Button(h, { variant: "light", attributes: { root: { id: "overlay-target-2" } } }).children("Second target")
      ),
      Button(h, { mt: "md", onPress: Msg.ClickedStartTour() }).children("Start tour"),
      Tour(h, {
        active: model.active,
        step: model.step,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(){{, props}},
        steps: [
          TourStep({ target: "#overlay-target-1", title: "First step", children: "This is the first step of the tour." }),
          TourStep({ target: "#overlay-target-2", title: "Second step", children: "This is the second step of the tour." })
        ]
      })
    )
})
`,
  controls: [
    { prop: "withOverlay", type: "boolean", initialValue: true, libraryValue: true },
    { prop: "withOverlayInteraction", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "closeOnOverlayClick", type: "boolean", initialValue: false, libraryValue: false },
    { prop: "closeOnEscape", type: "boolean", initialValue: true, libraryValue: true },
    { prop: "withCloseButton", type: "boolean", initialValue: true, libraryValue: true }
  ]
}
