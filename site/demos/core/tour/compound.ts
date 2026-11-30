import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import {
  Button,
  Group,
  TourBody,
  TourCloseButton,
  TourNavigation,
  TourOverlay,
  TourRoot,
  TourTitle,
  TourTooltip
} from "mantine-effect"

const steps = [
  {
    target: "#compound-1",
    title: "Welcome",
    body: "Click here to get started with the app.",
    position: "bottom" as const
  },
  {
    target: "#compound-2",
    title: "Settings",
    body: "Configure your preferences here.",
    position: "bottom" as const
  }
]

const Rect = Schema.Struct({ top: Schema.Number, left: Schema.Number, width: Schema.Number, height: Schema.Number })

const Msg = UiSchema.TaggedEnum({
  ClickedStartTour: {},
  RequestedStep: { step: Schema.Number },
  RequestedCloseTour: {},
  MeasuredTarget: { rect: Schema.NullOr(Rect) }
})

// Finds the step's target and reports its rect on every scroll and resize,
// as Mantine's demo does in an effect.
const trackTarget = (selector: string) =>
  Stream.callback<typeof Msg.Type>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const element = document.querySelector<HTMLElement>(selector)
        const update = () => {
          const rect = element?.getBoundingClientRect()
          Queue.offerUnsafe(
            queue,
            Msg.MeasuredTarget({
              rect: rect ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : null
            })
          )
        }
        update()
        window.addEventListener("scroll", update, true)
        window.addEventListener("resize", update)
        return update
      }),
      (update) =>
        Effect.sync(() => {
          window.removeEventListener("scroll", update, true)
          window.removeEventListener("resize", update)
        })
    )
  )

export const Demo = Html.component({
  name: "TourCompoundDemo",
  model: Schema.Struct({ active: Schema.Boolean, step: Schema.Number, targetRect: Schema.NullOr(Rect) }),
  message: Msg
}).make({
  init: () => ({ active: false, step: 0, targetRect: null }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedStartTour: () => $.evolve({ active: true, step: 0 }),
      RequestedStep: ({ step }) => $.evolve({ step }),
      RequestedCloseTour: () => $.evolve({ active: false, targetRect: null }),
      MeasuredTarget: ({ rect }) => $.evolve({ targetRect: rect })
    }),
  subscriptions: ({ model }) => [
    model.active && Subscription.make("target", [steps[model.step]!.target], ([target]) => trackTarget(target))
  ],
  view: (h, model) => {
    const currentStep = steps[model.step]
    return h.div.children(
      Group(h).children(
        Button(h, { onPress: Msg.ClickedStartTour(), attributes: { root: { id: "compound-1" } } }).children(
          "Start tour"
        ),
        Button(h, { variant: "light", attributes: { root: { id: "compound-2" } } }).children("Settings")
      ),
      TourRoot(h, {
        active: model.active,
        step: model.step,
        stepsCount: steps.length,
        onStepChange: (step) => Msg.RequestedStep({ step }),
        onClose: Msg.RequestedCloseTour(),
        children: (tour) => [
          TourOverlay(tour, { targetRect: model.targetRect }),
          TourTooltip(tour, {
            target: currentStep?.target,
            position: currentStep?.position,
            mounted: model.active,
            children: [
              TourCloseButton(tour),
              TourTitle(tour).children(currentStep?.title),
              TourBody(tour).children(currentStep?.body),
              TourNavigation(tour)
            ]
          })
        ]
      })
    )
  }
})
