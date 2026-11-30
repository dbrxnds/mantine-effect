import { Stepper as MStepper } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Exit, Schema } from "effect"
import { Stepper, type StepperOptions } from "../src/components/Stepper.ts"
import { expectParity, m } from "./parity.ts"

type Step = Record<string, unknown> & { readonly children?: string }

const defaultSteps: ReadonlyArray<Step> = [
  { label: "First", description: "Create an account", children: "Step 1" },
  { label: "Second", description: "Verify email", children: "Step 2" },
  { label: "Third", children: "Step 3" }
]

const parity = (root: Record<string, unknown>, steps: ReadonlyArray<Step> = defaultSteps, completed?: string) =>
  expectParity(
    (h) =>
      Stepper(h, {
        onStepClick: () => undefined,
        ...(root as any),
        steps,
        completed
      } as StepperOptions<never>),
    m(
      MStepper,
      { onStepClick: () => {}, ...root },
      ...steps.map(({ children, ...step }, index) => m(MStepper.Step, { key: index, ...step }, children)),
      ...(completed === undefined ? [] : [m(MStepper.Completed, { key: "completed" }, completed)])
    )
  )

describe("Stepper parity", () => {
  for (const active of [0, 1, 2]) {
    it.effect(`active ${active}`, () => parity({ active }))
  }
  it.effect("completed", () => parity({ active: 3 }, defaultSteps, "All done"))
  it.effect("past the end without Completed", () => parity({ active: 3 }))
  it.effect("vertical", () => parity({ active: 1, orientation: "vertical" }))
  it.effect("iconPosition right", () => parity({ active: 1, iconPosition: "right" }))
  it.effect("size, color, radius, iconSize, contentPadding", () =>
    parity({ active: 1, size: "xl", color: "teal", radius: "sm", iconSize: 42, contentPadding: "lg" }))
  it.effect("small, autoContrast, no wrap", () =>
    parity({ active: 1, size: "xs", color: "yellow.2", autoContrast: true, wrap: false }))
  it.effect("allowNextStepsSelect false", () => parity({ active: 1, allowNextStepsSelect: false }))
  it.effect("no onStepClick", () =>
    expectParity(
      (h) => Stepper(h, { active: 1, steps: defaultSteps as any }),
      m(MStepper, { active: 1 }, ...defaultSteps.map(({ children, ...step }, i) => m(MStepper.Step, { key: i, ...step }, children)))
    ))
  it.effect("loading steps", () =>
    parity({ active: 1 }, [
      { label: "First", loading: true, children: "Step 1" },
      { label: "Second", loading: true, color: "red", children: "Step 2" },
      { label: "Third", children: "Step 3" }
    ]))
  it.effect("per-step options and stepper icons", () =>
    parity({ active: 1, icon: "i", progressIcon: "p", completedIcon: "c" }, [
      { label: "First", children: "Step 1" },
      { label: "Second", children: "Step 2" },
      { icon: "own", allowStepSelect: false, withIcon: true, iconPosition: "right", color: "grape", children: "Step 3" },
      { label: "Fourth", withIcon: false, className: "extra", children: "Step 4" }
    ]))
  it.effect("style props", () => parity({ active: 0, mt: "md", className: "outer", style: { color: "red" } }))
})

const HarnessMessage = UiSchema.TaggedEnum({ ClickedStep: { step: Schema.Number } })

const makeHarness = (allowNextStepsSelect: boolean) =>
  Html.component({
    name: "StepperHarness",
    model: Schema.Struct({ active: Schema.Number, log: Schema.Array(Schema.Number) }),
    message: HarnessMessage
  }).make({
    init: () => ({ active: 1, log: [] }),
    update: {
      ClickedStep: ($, { step }) => $.evolve({ active: step, log: (log) => [...log, step] })
    },
    view: (h, model) =>
      h.div.children(
        h.output.children(model.log.join(",")),
        Stepper(h, {
          active: model.active,
          onStepClick: (step) => HarnessMessage.ClickedStep({ step }),
          allowNextStepsSelect,
          steps: [
            { label: "First", children: "Content 1" },
            { label: "Second", children: "Content 2" },
            { label: "Third", children: "Content 3" },
            { label: "Fourth", allowStepSelect: false, children: "Content 4" }
          ]
        })
      )
  })

const step = (name: string) => HtmlLocator.role("button", { name: new RegExp(name) })
const log = HtmlLocator.role("status")

it.layer(TestHost.layer(), { buildPerTest: true })("Stepper behaviour", (it) => {
  it.effect("clicking a step sends the caller's message with its index", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness(true), {})
      yield* play.click(step("Third"))
      yield* play.expect(log).toHaveText("2")
      yield* play.expect(step("Third")).toHaveAttribute("data-progress", "true")
      yield* play.click(step("First"))
      yield* play.expect(log).toHaveText("2,0")
    }))

  it.effect("a step that isn't selectable sends nothing", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness(false), {})
      // No handler: Play refuses a click that nothing handles.
      assert.isTrue(Exit.isFailure(yield* Effect.exit(play.click(step("Third")))))
      assert.isTrue(Exit.isFailure(yield* Effect.exit(play.click(step("Fourth")))))
      yield* play.expect(log).toHaveText("")
      yield* play.click(step("First"))
      yield* play.expect(log).toHaveText("0")
    }))
})
