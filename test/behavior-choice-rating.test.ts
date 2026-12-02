// @vitest-environment happy-dom
import { DirectionProvider as MDirectionProvider, Rating as MRating } from "@mantine/core"
import { DirectionProvider } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, focus, key, type Scenario, type Step, step, unhover, wait } from "./behavior.ts"
import { m } from "./parity.ts"

const KEEP = [...ARIA_STATES, "aria-label", "for", "name"]
const ROOT = "[class*='Rating-root']"
const LABEL = "label"
const INPUT = "input[type=radio]"

// happy-dom has no layout: the root (what `getRatingFromCoordinates`
// measures) is 100px wide on both sides.
const stubRoot = (width = 100): Step =>
  step("stub the root's box", (root) => {
    const element = root.querySelector(ROOT) as HTMLElement
    ;(element as any).getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      right: width,
      bottom: 20,
      width,
      height: 20,
      x: 0,
      y: 0,
      toJSON: () => ({})
    })
  })

const mouse = (type: string, target: EventTarget, clientX: number, init: MouseEventInit = {}) =>
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, clientX, clientY: 10, buttons: 0, ...init }))

/** The pointer enters the root (over its first label) and moves to `x`. */
const pointTo = (x: number): Step =>
  step(`point at ${x}`, (root) => {
    const target = root.querySelector(LABEL) ?? root.querySelector(ROOT)!
    mouse("mouseover", target, x)
    mouse("mouseenter", root.querySelector(ROOT)!, x, { bubbles: false })
    mouse("mousemove", target, x)
  })

/** The pointer leaves the root. */
const leave: Step = step("pointer leaves", (root) => {
  const element = root.querySelector(ROOT)!
  mouse("mouseout", element, 200, { relatedTarget: document.body })
  mouse("mouseleave", element, 200, { bubbles: false, relatedTarget: document.body })
})

const touch = (type: string, target: EventTarget, clientX: number) => {
  const point = new Touch({ identifier: 1, target, clientX, clientY: 10 })
  const ended = type === "touchend" || type === "touchcancel"
  return target.dispatchEvent(
    new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches: ended ? [] : [point], changedTouches: [point] })
  )
}

/** A tap at `x`, then the click the browser emulates on the label under it. */
const tap = (x: number, moveBy = 0, labelIndex = 0, selector = LABEL): Step =>
  step(`tap at ${x}${moveBy ? `, moved ${moveBy}px` : ""}`, (root) => {
    const target = root.querySelectorAll(selector)[labelIndex] as HTMLElement
    touch("touchstart", target, x)
    if (moveBy) touch("touchmove", target, x + moveBy)
    touch("touchend", target, x + moveBy)
    mouse("click", target, x + moveBy, { detail: 1 })
  })

const scenario = (props: Record<string, unknown>, steps: ReadonlyArray<Step>, o: { value?: number; rtl?: boolean } = {}): Scenario => ({
  initial: { value: o.value ?? 2 },
  mantine: (s, set) => {
    const rating = m(MRating, { name: "stars", id: "r", ...props, value: s.value, onChange: set("value"), onHover: set("hover") })
    return o.rtl ? m(MDirectionProvider, { initialDirection: "rtl", detectDirection: false }, rating) : rating
  },
  port: (M, h, s, set) => {
    const rating = () => M.Rating(h, { name: "stars", id: "r", ...props, value: s.value as number, onChange: set("value"), onHover: set("hover") } as any)
    return o.rtl ? DirectionProvider(h, { props: { direction: "rtl" }, view: rating }) : rating()
  },
  steps,
  keep: KEEP
})

describe("behavior parity: Rating pointer", () => {
  it.live("moving over the symbols previews the value, leaving ends it", () =>
    behaviorParity(scenario({}, [stubRoot(), pointTo(5), pointTo(30), pointTo(35), pointTo(99), pointTo(-20), leave, leave])))

  it.live("a press on a symbol picks it", () =>
    behaviorParity(scenario({}, [stubRoot(), pointTo(70), click(LABEL, 3), click(LABEL, 4), leave])))

  it.live("pressing the current value keeps it, or clears it with allowClear", () =>
    behaviorParity(scenario({ allowClear: true }, [click(LABEL, 1), click(LABEL, 1), click(LABEL, 4), click(LABEL, 4), blur()])))

  it.live("pressing the current value without allowClear sends it again", () =>
    behaviorParity(scenario({}, [click(LABEL, 1), click(LABEL, 1)])))

  it.live("fractions: the preview and the pick go by fractions", () =>
    behaviorParity(scenario({ fractions: 4 }, [stubRoot(), pointTo(3), pointTo(27), pointTo(51), click(LABEL, 9), leave], { value: 1.25 })))

  it.live("fractions round the value given", () =>
    behaviorParity(scenario({ fractions: 2 }, [stubRoot(), pointTo(46), leave], { value: 2.3 })))

  it.live("count", () =>
    behaviorParity(scenario({ count: 10 }, [stubRoot(), pointTo(55), click(LABEL, 7), leave], { value: 3 })))

  it.live("highlightSelectedOnly fills only the selected or previewed symbol", () =>
    behaviorParity(scenario({ highlightSelectedOnly: true }, [stubRoot(), pointTo(70), leave, click(LABEL, 0)])))

  it.live("readOnly: no preview, no pick", () =>
    behaviorParity(scenario({ readOnly: true }, [stubRoot(), pointTo(70), click("[data-read-only]", 4), leave])))

  it.live("right to left: the preview reads from the right", () =>
    behaviorParity(scenario({ fractions: 2 }, [stubRoot(), pointTo(10), pointTo(75), leave], { rtl: true })))

  it.live("symbols as functions of the value", () =>
    behaviorParity({
      initial: { value: 2 },
      mantine: (s, set) =>
        m(MRating, {
          name: "stars",
          id: "r",
          value: s.value,
          onChange: set("value"),
          onHover: set("hover"),
          emptySymbol: (v: number) => m("span", null, `e${v}`),
          fullSymbol: (v: number) => m("span", null, `f${v}`)
        }),
      port: (M, h, s, set) =>
        M.Rating(h, {
          name: "stars",
          id: "r",
          value: s.value as number,
          onChange: set("value"),
          onHover: set("hover"),
          emptySymbol: (v: number) => h.span.children(`e${v}`),
          fullSymbol: (v: number) => h.span.children(`f${v}`)
        }),
      steps: [stubRoot(), pointTo(50), click(LABEL, 4), leave],
      keep: KEEP
    }))
})

describe("behavior parity: Rating touch", () => {
  it.live("a tap picks the value under it; the emulated click is ignored", () =>
    behaviorParity(scenario({}, [stubRoot(), tap(75, 0, 4), wait(20), tap(15, 0, 1)])))

  it.live("a touch that moves is a scroll, not a pick", () =>
    behaviorParity(scenario({}, [stubRoot(), tap(75, 30, 4)])))

  it.live("readOnly: a tap picks nothing", () =>
    behaviorParity(scenario({ readOnly: true }, [stubRoot(), tap(75, 0, 4, "[data-read-only]")])))

  it.live("a tap then Enter within 500ms: Enter is ignored too", () =>
    behaviorParity(scenario({}, [stubRoot(), tap(75, 0, 4), key("Enter", { focus: INPUT })])))

  it.live("a click long after a tap picks again", () =>
    behaviorParity(scenario({}, [stubRoot(), tap(75, 0, 4), wait(550), click(LABEL, 1)])))
})

describe("behavior parity: Rating keyboard", () => {
  it.live("Enter and Space on a radio pick its value", () =>
    behaviorParity(scenario({}, [focus(INPUT, 4), key("Enter"), focus(INPUT, 2), key(" "), blur()])))

  it.live("Space picks, and the radio's change previews until blur", () =>
    behaviorParity(scenario({}, [focus(INPUT, 3), key(" "), key("ArrowRight"), blur()])))

  it.live("Enter with allowClear on the current value clears it", () =>
    behaviorParity(scenario({ allowClear: true }, [focus(INPUT, 2), key("Enter"), key("Enter"), key("Tab"), blur()])))

  it.live("blur while the pointer is inside keeps the preview", () =>
    behaviorParity(scenario({}, [stubRoot(), focus(INPUT, 1), pointTo(70), blur(), leave])))

  it.live("Tab moves through the radios (all tabbable)", () =>
    behaviorParity(scenario({}, [focus(INPUT, 0), key("Tab"), key("Tab"), key("Tab", { shiftKey: true }), blur()])))

  it.live("fractions: keys on a fraction's radio", () =>
    behaviorParity(scenario({ fractions: 2 }, [focus(INPUT, 3), key("Enter"), focus(INPUT, 6), key(" "), blur()], { value: 0 })))
})

// What a browser does for an arrow key on a radio, which happy-dom doesn't:
// the next (or previous) radio of the name takes focus and is checked, with
// `click` and `change`.
const radioArrow = (forward: boolean): Step =>
  step(`radio arrow ${forward ? "forward" : "back"}`, (root) => {
    const current = document.activeElement as HTMLInputElement
    const radios = Array.from(root.querySelectorAll(`input[type=radio][name="${current.name}"]`)) as Array<HTMLInputElement>
    const next = radios[(radios.indexOf(current) + (forward ? 1 : radios.length - 1)) % radios.length]!
    next.focus()
    next.click()
  })

describe("behavior parity: Rating arrow keys (emulated)", () => {
  it.live("arrows between the radios preview the value; Enter picks it; blur ends the preview", () =>
    behaviorParity(scenario({}, [focus(INPUT, 2), radioArrow(true), radioArrow(true), radioArrow(false), key("Enter"), blur()])))

  it.live("with fractions", () =>
    behaviorParity(scenario({ fractions: 2 }, [focus(INPUT, 4), radioArrow(true), radioArrow(true), key(" "), blur()])))
})

describe("behavior parity: Rating unhover", () => {
  it.live("the harness' unhover on the root ends the preview", () =>
    behaviorParity(scenario({}, [stubRoot(), pointTo(50), unhover(ROOT)])))
})
