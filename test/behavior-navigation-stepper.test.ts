// @vitest-environment happy-dom
import { Stepper as MStepper } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, clickText, key, type Scenario } from "./behavior.ts"
import { styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

interface StepCase {
  readonly label: string
  readonly allowStepSelect?: boolean
  readonly loading?: boolean
  readonly description?: string
}

interface StepperCase {
  readonly steps?: ReadonlyArray<StepCase>
  readonly root?: Record<string, unknown>
  readonly clickable?: boolean
  readonly completed?: boolean
  readonly active?: number
  readonly actions: Scenario["steps"]
}

const STEPS: ReadonlyArray<StepCase> = [
  { label: "First", description: "Create an account" },
  { label: "Second", description: "Verify email" },
  { label: "Third" }
]

// Next and Back buttons around the Stepper change `active` from outside, as
// Mantine's demos do.
const stepperScenario = ({ steps = STEPS, root = {}, clickable = true, completed = true, active = 0, actions }: StepperCase): Scenario => ({
  initial: { active },
  mantine: (s, set) => [
    m(
      MStepper,
      { key: "s", ...root, active: s.active, onStepClick: clickable ? set("active") : undefined },
      ...steps.map((step, i) =>
        m(MStepper.Step, { key: i, label: step.label, description: step.description, allowStepSelect: step.allowStepSelect, loading: step.loading }, `Content ${i}`)
      ),
      ...(completed ? [m(MStepper.Completed, { key: "done" }, "All done")] : [])
    ),
    m("button", { key: "back", "data-back": "", onClick: () => set("active")(Math.max(0, (s.active as number) - 1)) }, "Back"),
    m("button", { key: "next", "data-next": "", onClick: () => set("active")(Math.min(steps.length, (s.active as number) + 1)) }, "Next")
  ] as any,
  port: (M, h, s, set) => [
    M.Stepper(h, {
      ...root,
      active: s.active as number,
      onStepClick: clickable ? set("active") : undefined,
      steps: steps.map((step, i) => ({
        label: step.label,
        description: step.description,
        allowStepSelect: step.allowStepSelect,
        loading: step.loading,
        children: `Content ${i}`
      })),
      completed: completed ? "All done" : undefined
    }),
    h.button.attr("data-back", "").on("click", set("active")(Math.max(0, (s.active as number) - 1))).children("Back"),
    h.button.attr("data-next", "").on("click", set("active")(Math.min(steps.length, (s.active as number) + 1))).children("Next")
  ],
  steps: styled(["display"], actions),
  keep: ARIA_STATES
})

const step = (i: number) => click(".mantine-Stepper-step", i)
const next = click("[data-next]")
const back = click("[data-back]")

describe("behavior parity: Stepper", () => {
  it.live("clicking steps selects them (next steps allowed by default)", () =>
    behaviorParity(stepperScenario({ actions: [step(2), step(1), step(0), clickText("Third", "span"), step(2)] })))

  it.live("Next and Back move through the steps to the completed content", () =>
    behaviorParity(stepperScenario({ actions: [next, next, next, next, back, step(0)] })))

  it.live("allowNextStepsSelect: false only lets completed steps be selected", () =>
    behaviorParity(stepperScenario({
      root: { allowNextStepsSelect: false },
      actions: [step(1), step(2), next, next, step(2), step(0), step(1)]
    })))

  it.live("a step's allowStepSelect overrides", () =>
    behaviorParity(stepperScenario({
      steps: [{ label: "First", allowStepSelect: false }, { label: "Second" }, { label: "Third", allowStepSelect: true }],
      root: { allowNextStepsSelect: false },
      active: 1,
      actions: [step(0), step(2), step(1), step(0)]
    })))

  it.live("without onStepClick no step is selectable", () =>
    behaviorParity(stepperScenario({ clickable: false, actions: [step(1), next, step(0)] })))

  it.live("keyboard: Tab to a step, Enter and Space select it", () =>
    behaviorParity(stepperScenario({
      actions: [key("Tab", { focus: ".mantine-Stepper-step" }), key("Enter"), key("Tab"), key(" "), key("Tab", { shiftKey: true })]
    })))

  it.live("no Completed: past the last step there's no content", () =>
    behaviorParity(stepperScenario({ completed: false, actions: [next, next, next, back] })))

  it.live("keepMounted keeps every step's content, the inactive ones hidden", () =>
    behaviorParity(stepperScenario({ root: { keepMounted: true }, actions: [step(1), next, next, back] })))

  it.live("vertical orientation, icons on the right", () =>
    behaviorParity(stepperScenario({ root: { orientation: "vertical", iconPosition: "right" }, actions: [step(2), next, step(0)] })))

  it.live("label below the icon, no wrap", () =>
    behaviorParity(stepperScenario({ root: { labelPosition: "bottom", wrap: false }, actions: [step(1), next] })))

  it.live("a loading step", () =>
    behaviorParity(stepperScenario({
      steps: [{ label: "First" }, { label: "Second", loading: true }, { label: "Third" }],
      actions: [step(1), step(2), back]
    })))
})
