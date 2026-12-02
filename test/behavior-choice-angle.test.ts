// @vitest-environment happy-dom
import { AngleSlider as MAngleSlider } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, focus, key, type Scenario, type Step, step } from "./behavior.ts"
import { m } from "./parity.ts"

const KEEP = [...ARIA_STATES, "aria-label", "name"]
const THUMB = "[role=slider]"
const ROOT = "[class*='AngleSlider-root']"

// happy-dom has no layout: the root (what `useRadialMove` measures) gets the
// same 100px box on both sides, so its centre is (50, 50).
const stubRoot: Step = step("stub the root's box", (root) => {
  const element = root.querySelector(ROOT) as HTMLElement
  ;(element as any).getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    right: 100,
    bottom: 100,
    width: 100,
    height: 100,
    x: 0,
    y: 0,
    toJSON: () => ({})
  })
})

const mouseAt = (type: string, target: EventTarget, clientX: number, clientY: number) =>
  target.dispatchEvent(
    new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, clientX, clientY, button: 0, buttons: type === "mouseup" ? 0 : 1 })
  )

/** A held press at (x, y) on `selector`; focus moves as a browser's would. */
const pressAt = (x: number, y: number, selector = ROOT): Step =>
  step(`press ${selector} at ${x},${y}`, (root) => {
    const target = root.querySelector(selector) as HTMLElement
    if (mouseAt("mousedown", target, x, y)) {
      const focusable = target.closest("[tabindex]") as HTMLElement | null
      if (focusable) focusable.focus()
      else (document.activeElement as HTMLElement | null)?.blur()
    }
  })
const moveTo = (x: number, y: number): Step => step(`move to ${x},${y}`, () => void mouseAt("mousemove", document, x, y))
const release = (x: number, y: number): Step => step(`release at ${x},${y}`, () => void mouseAt("mouseup", document.body, x, y))

const touchAt = (type: string, target: EventTarget, clientX: number, clientY: number) => {
  const touch = new Touch({ identifier: 1, target, clientX, clientY })
  const ended = type === "touchend"
  return target.dispatchEvent(
    new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches: ended ? [] : [touch], changedTouches: [touch] })
  )
}

const scenario = (props: Record<string, unknown>, steps: ReadonlyArray<Step>, value = 40): Scenario => ({
  initial: { value },
  mantine: (s, set) =>
    m(MAngleSlider, {
      "aria-label": "Angle",
      ...props,
      value: s.value,
      onChange: set("value"),
      onChangeEnd: set("end"),
      onScrubStart: () => set("scrub")("start"),
      onScrubEnd: () => set("scrub")("end")
    }),
  port: (M, h, s, set) =>
    M.AngleSlider(h, {
      "aria-label": "Angle",
      ...props,
      value: s.value as number,
      onChange: set("value"),
      onChangeEnd: set("end"),
      onScrubStart: set("scrub")("start"),
      onScrubEnd: set("scrub")("end")
    } as any),
  steps,
  keep: KEEP
})

const marks = [{ value: 0, label: "N" }, { value: 90, label: "E" }, { value: 180 }, { value: 270, label: "W" }]

describe("behavior parity: AngleSlider keyboard", () => {
  it.live("arrows step and wrap at 0/359; Home and End", () =>
    behaviorParity(scenario({}, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowUp"),
      key("ArrowLeft"),
      key("ArrowDown"),
      key("Home"),
      key("ArrowLeft"),
      key("ArrowRight"),
      key("End"),
      key("ArrowRight"),
      key("End"),
      key("ArrowLeft")
    ])))

  it.live("any other key reports the value again (Mantine calls setValue and onChangeEnd for every key)", () =>
    behaviorParity(scenario({}, [focus(THUMB), key("a"), key("Enter"), key("PageUp"), key("Tab")])))

  it.live("step: arrows move by step and round to it", () =>
    behaviorParity(scenario({ step: 15 }, [focus(THUMB), key("ArrowRight"), key("ArrowRight"), key("ArrowLeft"), key("Home"), key("ArrowLeft"), key("ArrowDown"), key("End"), key("ArrowUp")], 40)))

  it.live("fractional step keeps its digits", () =>
    behaviorParity(scenario({ step: 0.5 }, [focus(THUMB), key("ArrowRight"), key("ArrowRight"), key("ArrowLeft")], 10.25)))

  it.live("restrictToMarks: arrows move between marks in their order, wrapping", () =>
    behaviorParity(scenario({ marks, restrictToMarks: true }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("ArrowDown"),
      key("Home"),
      key("End")
    ], 90)))

  it.live("restrictToMarks from a value off the marks snaps to the closest", () =>
    behaviorParity(scenario({ marks, restrictToMarks: true }, [focus(THUMB), key("ArrowRight"), key("ArrowLeft")], 130)))

  it.live("restrictToMarks without marks steps as usual", () =>
    behaviorParity(scenario({ restrictToMarks: true }, [focus(THUMB), key("ArrowRight"), key("End"), key("Home")])))

  it.live("disabled: keys do nothing", () =>
    behaviorParity(scenario({ disabled: true }, [focus(THUMB), key("ArrowRight"), key("End"), blur()])))

  it.live("formatLabel, withLabel: false, tabIndex and the hidden input", () =>
    behaviorParity(scenario({ formatLabel: (v: number) => `${v}°`, name: "angle", tabIndex: 2 }, [focus(THUMB), key("ArrowUp")])))

  it.live("withLabel: false", () =>
    behaviorParity(scenario({ withLabel: false, marks }, [focus(THUMB), key("ArrowUp")])))
})

describe("behavior parity: AngleSlider pointer", () => {
  it.live("a press turns to the pointer's angle, a drag follows, the release ends", () =>
    behaviorParity(scenario({}, [stubRoot, pressAt(100, 50), moveTo(50, 100), moveTo(0, 50), moveTo(50, 0), moveTo(90, 10), release(90, 10), key("ArrowRight")])))

  it.live("a press on the thumb focuses it", () =>
    behaviorParity(scenario({}, [stubRoot, pressAt(50, 0, THUMB), release(60, 0), key("ArrowLeft")])))

  it.live("step rounds the pointer's angle", () =>
    behaviorParity(scenario({ step: 45 }, [stubRoot, pressAt(80, 10), moveTo(10, 80), release(10, 80)])))

  it.live("restrictToMarks snaps the value; onChangeEnd gets the unsnapped angle", () =>
    behaviorParity(scenario({ marks, restrictToMarks: true }, [stubRoot, pressAt(80, 10), moveTo(10, 60), release(10, 60)])))

  it.live("disabled: no value, but the scrub callbacks and onChangeEnd still run", () =>
    behaviorParity(scenario({ disabled: true }, [stubRoot, pressAt(100, 50), moveTo(50, 100), release(50, 100)])))

  it.live("a whole click", () =>
    behaviorParity(scenario({}, [stubRoot, click(ROOT, 0, { clientX: 0, clientY: 50 })])))

  it.live("a touch drag", () => {
    let target: HTMLElement
    return behaviorParity(scenario({}, [
      stubRoot,
      step("touchstart", (root) => {
        target = root.querySelector(ROOT) as HTMLElement
        touchAt("touchstart", target, 100, 50)
      }),
      step("touchmove", () => void touchAt("touchmove", target, 50, 100)),
      step("touchend", () => void touchAt("touchend", target, 0, 50))
    ]))
  })
})
