// @vitest-environment happy-dom
import { Tour as MTour } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { TourStep } from "../src/components/Tour.ts"
import { ARIA_STATES, behaviorParity, click, clickText, key, type Scenario, wait } from "./behavior.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

const STEPS = [
  { target: "#first", title: "First", body: "Body one" },
  { target: "#second", title: "Second", body: "Body two" },
  { title: "Done", body: "No target" }
]

/**
 * Both sides own `active` and `step` (the port's are controlled, Tour.ts'
 * header); Mantine's in place (`withinPortal: false`), as the port's.
 */
const tour = (props: Props, steps: Scenario["steps"], initial: Record<string, unknown> = { active: true, step: 0 }): Scenario => ({
  initial,
  mantine: (s, set) =>
    m(
      "div",
      { className: "page" },
      m("button", { id: "first", className: "start", onClick: () => set("active")(true) }, "Start"),
      m("button", { id: "second" }, "Second"),
      m(
        MTour,
        {
          withinPortal: false,
          ...props,
          active: s.active,
          step: s.step,
          onStepChange: set("step"),
          onClose: () => set("active")(false),
          onStepOpen: (index: number) => set("opened")(index),
          onStepClose: (index: number) => set("closed")(index)
        },
        ...STEPS.map((step, index) => m(MTour.Step, { key: index, target: step.target, title: step.title }, step.body))
      )
    ),
  port: (M, h, s, set) =>
    h.div.class("page").children(
      h.button.attrs({ id: "first" }).class("start").on("click", set("active")(true)).children("Start"),
      h.button.attr("id", "second").children("Second"),
      M.Tour(h, {
        withinPortal: false,
        ...(props as any),
        active: s.active as boolean,
        step: s.step as number,
        onStepChange: set("step"),
        onClose: set("active")(false),
        onStepOpen: set("opened"),
        onStepClose: set("closed"),
        steps: STEPS.map((step) => TourStep({ ...(step.target ? { target: step.target } : {}), title: step.title, children: step.body }))
      })
    ),
  steps: [wait(60), ...steps],
  compareInitial: false,
  keep: ARIA_STATES
})

const tooltip = ".mantine-Tour-tooltip"

describe("Tour behavior", () => {
  it.live("Next moves on, Back moves back", () =>
    behaviorParity(tour({}, [clickText("Next", "button"), wait(60), clickText("Back", "button"), wait(60)])))

  it.live("Close on the last step closes it", () =>
    behaviorParity(tour({}, [clickText("Close", "button"), wait(60)], { active: true, step: 2 })))

  it.live("Skip closes it", () => behaviorParity(tour({}, [clickText("Skip", "button"), wait(60)])))

  it.live("the close button closes it", () => behaviorParity(tour({}, [click(`${tooltip} .mantine-Tour-closeButton`), wait(60)])))

  it.live("Escape closes it", () => behaviorParity(tour({}, [key("Escape"), wait(60)])))

  it.live("closeOnEscape: false", () => behaviorParity(tour({ closeOnEscape: false }, [key("Escape"), wait(60)])))

  it.live("arrows move between steps", () =>
    behaviorParity(tour({}, [key("ArrowRight"), wait(60), key("ArrowRight"), wait(60), key("ArrowRight"), wait(60), key("ArrowLeft"), wait(60)])))

  it.live("withKeyboardNavigation: false ignores the arrows", () =>
    behaviorParity(tour({ withKeyboardNavigation: false }, [key("ArrowRight"), wait(60)])))

  it.live("closeOnOverlayClick: a press on the overlay closes it", () =>
    behaviorParity(tour({ closeOnOverlayClick: true }, [click(".mantine-Tour-overlay"), wait(60)])))

  it.live("an overlay press does nothing by default", () => behaviorParity(tour({}, [click(".mantine-Tour-overlay"), wait(60)])))

  it.live("starting it from the page", () =>
    behaviorParity(tour({}, [click(".start"), wait(60), clickText("Next", "button"), wait(60)], { active: false, step: 0 })))

  it.live("withCloseButton: false", () => behaviorParity(tour({ withCloseButton: false }, [wait(10)])))

  it.live("beacon mode: a beacon opens its step, the close button closes it", () =>
    behaviorParity(tour({ mode: "beacon" }, [click(".mantine-Tour-beacon", 1), wait(60), click(`${tooltip} .mantine-Tour-closeButton`), wait(60)])))

  it.live("beacon mode: Escape closes the open step", () =>
    behaviorParity(tour({ mode: "beacon" }, [click(".mantine-Tour-beacon", 0), wait(60), key("Escape"), wait(60)])))
})
