// @vitest-environment happy-dom
import { DirectionProvider as MDirectionProvider, RangeSlider as MRangeSlider, Slider as MSlider } from "@mantine/core"
import { DirectionProvider } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, focus, hover, key, type Scenario, type Step, step, unhover, wait } from "./behavior.ts"
import { m } from "./parity.ts"

const KEEP = [...ARIA_STATES, "aria-label", "aria-valuetext", "name"]

// ---------------------------------------------------------------------------
// Pointer helpers. happy-dom has no layout: the track container (what
// `useMove` and the port's `TrackSliderPointer` measure) gets the same box on
// both sides, 200px wide (or 200px tall when vertical) at the origin.

const TRACK = "[class*='-trackContainer']"
const THUMB = "[role=slider]"

const box = (element: Element, width: number, height: number) => {
  ;(element as any).getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    x: 0,
    y: 0,
    toJSON: () => ({})
  })
}

// happy-dom also focuses a `div` without `tabindex` (RangeSlider's
// `containerRef.current.focus()`), where a browser does nothing.
const stubTrack = (vertical = false): Step =>
  step("stub the track's box", (root) => {
    for (const element of Array.from(root.querySelectorAll(TRACK)) as Array<HTMLElement>) {
      box(element, vertical ? 8 : 200, vertical ? 200 : 8)
      element.focus = () => {}
    }
  })

const mouseAt = (type: string, target: EventTarget, clientX: number, clientY: number) =>
  target.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX,
      clientY,
      button: 0,
      buttons: type === "mouseup" ? 0 : 1
    })
  )

/** A press at (x, y) on `selector` (the track by default), held: mousedown only, focus as a browser moves it. */
const pressAt = (x: number, y = 4, selector = "[class*='-track']:not([class*='-trackContainer'])", index = 0): Step =>
  step(`press ${selector} at ${x},${y}`, (root) => {
    const target = root.querySelectorAll(selector)[index] as HTMLElement
    target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1 }))
    const allowed = mouseAt("mousedown", target, x, y)
    // A browser focuses the nearest focusable element unless mousedown is cancelled.
    if (allowed) {
      const focusable = target.closest("[tabindex]") as HTMLElement | null
      if (focusable) focusable.focus()
      else (document.activeElement as HTMLElement | null)?.blur()
    }
  })

const moveTo = (x: number, y = 4): Step => step(`move to ${x},${y}`, () => void mouseAt("mousemove", document, x, y))

/** The release, outside the slider (on the body) or on `selector` in it. */
const release = (x: number, y = 4, selector?: string): Step =>
  step(`release at ${x},${y}${selector ? ` on ${selector}` : ""}`, (root) =>
    void mouseAt("mouseup", selector ? root.querySelector(selector)! : document.body, x, y))

const touchAt = (type: string, target: EventTarget, clientX: number, clientY: number) => {
  const touch = new Touch({ identifier: 1, target, clientX, clientY })
  const ended = type === "touchend" || type === "touchcancel"
  return target.dispatchEvent(
    new TouchEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      touches: ended ? [] : [touch],
      targetTouches: ended ? [] : [touch],
      changedTouches: [touch]
    })
  )
}

/** A touch drag: start on `selector`, move on it, end. */
const touchDrag = (selector: string, from: number, to: number, index = 0): ReadonlyArray<Step> => {
  let target: HTMLElement
  return [
    step(`touchstart ${selector} at ${from}`, (root) => {
      target = root.querySelectorAll(selector)[index] as HTMLElement
      touchAt("touchstart", target, from, 4)
    }),
    step(`touchmove to ${to}`, () => void touchAt("touchmove", target, to, 4)),
    step("touchend", () => void touchAt("touchend", target, to, 4))
  ]
}

// ---------------------------------------------------------------------------
// Scenarios

type Props = Record<string, unknown>

const sliderScenario = (props: Props, steps: ReadonlyArray<Step>, o: { value?: unknown; rtl?: boolean } = {}): Scenario => ({
  initial: { value: o.value ?? 40 },
  mantine: (s, set) => {
    const slider = m(MSlider, { ...props, value: s.value, onChange: set("value"), onChangeEnd: set("end") })
    return o.rtl ? m(MDirectionProvider, { initialDirection: "rtl", detectDirection: false }, slider) : slider
  },
  port: (M, h, s, set) => {
    const slider = () => M.Slider(h, { ...props, value: s.value as number, onChange: set("value"), onChangeEnd: set("end") } as any)
    return o.rtl ? DirectionProvider(h, { props: { direction: "rtl" }, view: slider }) : slider()
  },
  steps,
  keep: KEEP
})

const rangeScenario = (props: Props, steps: ReadonlyArray<Step>, o: { value?: unknown; rtl?: boolean } = {}): Scenario => ({
  initial: { value: o.value ?? [20, 60] },
  mantine: (s, set) => {
    const slider = m(MRangeSlider, { ...props, value: s.value, onChange: set("value"), onChangeEnd: set("end") })
    return o.rtl ? m(MDirectionProvider, { initialDirection: "rtl", detectDirection: false }, slider) : slider
  },
  port: (M, h, s, set) => {
    const slider = () =>
      M.RangeSlider(h, { ...props, value: s.value as readonly [number, number], onChange: set("value"), onChangeEnd: set("end") } as any)
    return o.rtl ? DirectionProvider(h, { props: { direction: "rtl" }, view: slider }) : slider()
  },
  steps,
  keep: KEEP
})

const marks = [{ value: 0, label: "0" }, { value: 25, label: "25" }, { value: 60 }, { value: 100, label: "max" }]

describe("behavior parity: Slider keyboard", () => {
  it.live("arrows step, Home/End jump, the ends clamp; PageUp/PageDown do nothing", () =>
    behaviorParity(sliderScenario({ thumbLabel: "Volume" }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowUp"),
      key("ArrowLeft"),
      key("ArrowDown"),
      key("ArrowDown"),
      key("PageUp"),
      key("PageDown"),
      key("End"),
      key("ArrowRight"),
      key("ArrowUp"),
      key("Home"),
      key("ArrowLeft"),
      key("ArrowDown"),
      key("a"),
      key("Enter")
    ])))

  it.live("Tab leaves the thumb and hides its label", () =>
    behaviorParity(sliderScenario({}, [focus(THUMB), key("ArrowRight"), key("Tab"), focus(THUMB), key("Tab", { shiftKey: true }), blur()])))

  it.live("step, min and max", () =>
    behaviorParity(sliderScenario({ min: 10, max: 50, step: 5 }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("End"),
      key("ArrowUp"),
      key("Home"),
      key("ArrowDown")
    ], { value: 12 })))

  it.live("a value outside min/max is clamped before stepping", () =>
    behaviorParity(sliderScenario({ min: 0, max: 50 }, [focus(THUMB), key("ArrowLeft"), key("End"), key("ArrowRight")], { value: 80 })))

  it.live("fractional step keeps its precision", () =>
    behaviorParity(sliderScenario({ min: 0, max: 1, step: 0.1, labelAlwaysOn: true }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("End"),
      key("ArrowLeft")
    ], { value: 0.2 })))

  it.live("explicit precision rounds each step", () =>
    behaviorParity(sliderScenario({ min: 0, max: 10, step: 0.333, precision: 1, labelAlwaysOn: true }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowUp"),
      key("ArrowDown")
    ], { value: 1 })))

  it.live("domain: keys stay within min/max, the track shows the domain", () =>
    behaviorParity(sliderScenario({ min: 20, max: 80, domain: [0, 100], step: 10 }, [
      focus(THUMB),
      key("End"),
      key("ArrowRight"),
      key("Home"),
      key("ArrowLeft"),
      key("ArrowUp")
    ], { value: 50 })))

  it.live("restrictToMarks: arrows move between marks, Home/End to the first and last", () =>
    behaviorParity(sliderScenario({ marks, restrictToMarks: true }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowUp"),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("ArrowDown"),
      key("Home"),
      key("ArrowLeft"),
      key("End"),
      key("ArrowRight")
    ], { value: 25 })))

  it.live("restrictToMarks from a value between marks, with unsorted marks", () =>
    behaviorParity(sliderScenario({ marks: [{ value: 70 }, { value: 10 }, { value: 40 }], restrictToMarks: true }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft")
    ], { value: 33 })))

  it.live("restrictToMarks without marks: keys keep the value, Home goes to 0 and End to 100", () =>
    behaviorParity(sliderScenario({ restrictToMarks: true, min: 0, max: 200 }, [
      focus(THUMB),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("End"),
      key("Home")
    ], { value: 33 })))

  it.live("inverted: the keys move the value the same way; marks fill from the other end", () =>
    behaviorParity(sliderScenario({ inverted: true, marks }, [focus(THUMB), key("ArrowRight"), key("End"), key("ArrowDown"), key("Home")], { value: 25 })))

  it.live("startPointValue: the bar runs from the start point to the value", () =>
    behaviorParity(sliderScenario({ startPointValue: 50, marks }, [
      focus(THUMB),
      key("Home"),
      key("ArrowRight"),
      key("End"),
      key("ArrowLeft")
    ], { value: 30 })))

  it.live("disabled: keys and focus do nothing", () =>
    behaviorParity(sliderScenario({ disabled: true, marks }, [focus(THUMB), key("ArrowRight"), key("End"), key("Home")], { value: 25 })))

  it.live("vertical: arrows step the same way", () =>
    behaviorParity(sliderScenario({ orientation: "vertical" }, [focus(THUMB), key("ArrowUp"), key("ArrowRight"), key("ArrowDown"), key("ArrowLeft"), key("End")])))

  it.live("right to left: Left and Right swap, Up and Down don't", () =>
    behaviorParity(sliderScenario({}, [focus(THUMB), key("ArrowLeft"), key("ArrowLeft"), key("ArrowRight"), key("ArrowUp"), key("ArrowDown")], { rtl: true })))

  it.live("right to left with restrictToMarks", () =>
    behaviorParity(sliderScenario({ marks, restrictToMarks: true }, [focus(THUMB), key("ArrowLeft"), key("ArrowLeft"), key("ArrowRight"), key("Home")], {
      value: 25,
      rtl: true
    })))

  it.live("scale and a label function: the label, aria-valuenow and the hidden input show the scaled value", () =>
    behaviorParity(sliderScenario({
      min: 0,
      max: 10,
      scale: (v: number) => 2 ** v,
      label: (v: number) => `${v} MB`,
      thumbValueText: (v: number) => `${v} megabytes`,
      name: "size"
    }, [focus(THUMB), key("ArrowRight"), key("ArrowRight"), key("End")], { value: 3 })))

  it.live("thumbValueText as a string and thumbProps", () =>
    behaviorParity(sliderScenario({ thumbValueText: "some", thumbProps: { "data-x": "1" }, thumbLabel: "Level" }, [focus(THUMB), key("ArrowRight")])))
})

describe("behavior parity: Slider label", () => {
  it.live("the label shows while the track is hovered or the thumb has focus", () =>
    behaviorParity(sliderScenario({}, [hover(TRACK), unhover(TRACK), focus(THUMB), hover(TRACK), unhover(TRACK), blur()])))

  it.live("showLabelOnHover: false keeps it hidden on hover", () =>
    behaviorParity(sliderScenario({ showLabelOnHover: false }, [hover(TRACK), unhover(TRACK), focus(THUMB), blur()])))

  it.live("label: null never shows", () =>
    behaviorParity(sliderScenario({ label: null }, [hover(TRACK), focus(THUMB), key("ArrowRight"), blur()])))

  it.live("labelAlwaysOn shows it throughout", () =>
    behaviorParity(sliderScenario({ labelAlwaysOn: true, label: (v: number) => `${v}%` }, [focus(THUMB), key("End"), blur(), hover(TRACK), unhover(TRACK)])))

  it.live("labelTransitionProps keepMounted keeps the hidden label in the DOM", () =>
    behaviorParity(sliderScenario({ labelTransitionProps: { keepMounted: true } }, [hover(TRACK), unhover(TRACK), focus(THUMB), blur()])))
})

describe("behavior parity: Slider pointer", () => {
  it.live("a press on the track jumps there, a drag follows, the release ends the change", () =>
    behaviorParity(sliderScenario({}, [stubTrack(), pressAt(50), moveTo(120), moveTo(400), moveTo(-30), moveTo(101), release(101)])))

  it.live("a press on the thumb drags it", () =>
    behaviorParity(sliderScenario({}, [stubTrack(), pressAt(80, 4, THUMB), moveTo(90), release(90), key("ArrowRight")])))

  it.live("step rounds the pointer's value", () =>
    behaviorParity(sliderScenario({ min: 0, max: 50, step: 5 }, [stubTrack(), pressAt(33), moveTo(47), release(47)])))

  it.live("precision on fractional steps", () =>
    behaviorParity(sliderScenario({ min: 0, max: 1, step: 0.05, labelAlwaysOn: true }, [stubTrack(), pressAt(33), moveTo(77), release(77)], { value: 0.5 })))

  it.live("domain: the pointer maps onto the domain, then clamps to min/max", () =>
    behaviorParity(sliderScenario({ min: 20, max: 80, domain: [0, 100] }, [stubTrack(), pressAt(10), moveTo(190), moveTo(100), release(100)])))

  it.live("restrictToMarks snaps the pointer to the closest mark; onChangeEnd too", () =>
    behaviorParity(sliderScenario({ marks, restrictToMarks: true }, [stubTrack(), pressAt(70), moveTo(150), release(150)], { value: 25 })))

  it.live("vertical: the value grows upward", () =>
    behaviorParity(sliderScenario({ orientation: "vertical" }, [stubTrack(true), pressAt(4, 150), moveTo(4, 30), release(4, 30)])))

  it.live("right to left: the value grows leftward", () =>
    behaviorParity(sliderScenario({}, [stubTrack(), pressAt(150), moveTo(20), release(20)], { rtl: true })))

  it.live("disabled: a press neither moves nor ends", () =>
    behaviorParity(sliderScenario({ disabled: true }, [stubTrack(), pressAt(150), moveTo(20), release(20)])))

  it.live("a press then keys: the keys move the thumb from the pressed value", () =>
    behaviorParity(sliderScenario({}, [stubTrack(), pressAt(50), release(50), key("ArrowRight"), key("ArrowRight")])))

  it.live("a touch drag", () =>
    behaviorParity(sliderScenario({}, [stubTrack(), ...touchDrag(TRACK, 30, 170)])))

  it.live("a drag released on the track", () =>
    behaviorParity(sliderScenario({}, [stubTrack(), pressAt(50), moveTo(70), release(70, 4, TRACK)])))

  it.live("a whole click on the track: the frame's move lands after the release", () =>
    behaviorParity(sliderScenario({}, [stubTrack(), click(TRACK, 0, { clientX: 150, clientY: 4 }), wait(50), key("ArrowLeft")])))
})

describe("behavior parity: RangeSlider keyboard", () => {
  it.live("arrows move the focused thumb; Home, End and PageUp do nothing", () =>
    behaviorParity(rangeScenario({ thumbFromLabel: "From", thumbToLabel: "To" }, [
      focus(THUMB, 0),
      key("ArrowRight"),
      key("ArrowUp"),
      key("ArrowLeft"),
      key("ArrowDown"),
      key("Home"),
      key("End"),
      key("PageUp"),
      focus(THUMB, 1),
      key("ArrowRight"),
      key("ArrowDown"),
      blur()
    ])))

  it.live("Tab moves between the thumbs", () =>
    behaviorParity(rangeScenario({}, [focus(THUMB, 0), key("Tab"), key("ArrowRight"), key("Tab", { shiftKey: true }), key("ArrowLeft"), key("Tab"), key("Tab")])))

  it.live("pushOnOverlap (default) pushes the other thumb by minRange", () =>
    behaviorParity(rangeScenario({ minRange: 10 }, [
      focus(THUMB, 0),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      focus(THUMB, 1),
      key("ArrowLeft"),
      key("ArrowLeft")
    ], { value: [40, 52] })))

  it.live("pushOnOverlap at the ends stops instead", () =>
    behaviorParity(rangeScenario({ minRange: 10 }, [
      focus(THUMB, 1),
      key("ArrowRight"),
      key("ArrowRight"),
      focus(THUMB, 0),
      key("ArrowRight"),
      key("ArrowRight"),
      focus(THUMB, 1),
      key("ArrowLeft")
    ], { value: [88, 99] })))

  it.live("pushOnOverlap: false stops at minRange", () =>
    behaviorParity(rangeScenario({ minRange: 5, pushOnOverlap: false }, [
      focus(THUMB, 0),
      key("ArrowRight"),
      key("ArrowRight"),
      focus(THUMB, 1),
      key("ArrowLeft"),
      key("ArrowRight")
    ], { value: [40, 46] })))

  it.live("maxRange pushes, or stops without pushOnOverlap", () =>
    behaviorParity(rangeScenario({ maxRange: 20, minRange: 2, step: 5 }, [
      focus(THUMB, 1),
      key("ArrowRight"),
      key("ArrowRight"),
      focus(THUMB, 0),
      key("ArrowLeft"),
      key("ArrowLeft")
    ], { value: [40, 55] })))

  it.live("maxRange without pushOnOverlap", () =>
    behaviorParity(rangeScenario({ maxRange: 20, minRange: 2, step: 5, pushOnOverlap: false }, [
      focus(THUMB, 1),
      key("ArrowRight"),
      key("ArrowRight"),
      focus(THUMB, 0),
      key("ArrowLeft"),
      key("ArrowRight")
    ], { value: [40, 55] })))

  it.live("step, min, max and precision", () =>
    behaviorParity(rangeScenario({ min: 0, max: 1, step: 0.05, minRange: 0.1, labelAlwaysOn: true }, [
      focus(THUMB, 0),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      focus(THUMB, 1),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight")
    ], { value: [0.25, 0.75] })))

  it.live("restrictToMarks moves between marks and swaps past the other thumb", () =>
    behaviorParity(rangeScenario({ marks, restrictToMarks: true }, [
      focus(THUMB, 0),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowLeft"),
      focus(THUMB, 1),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("ArrowLeft"),
      key("ArrowLeft")
    ], { value: [0, 60] })))

  it.live("domain: keys stay within min/max", () =>
    behaviorParity(rangeScenario({ min: 20, max: 80, domain: [0, 100], step: 10 }, [
      focus(THUMB, 0),
      key("ArrowLeft"),
      key("ArrowLeft"),
      focus(THUMB, 1),
      key("ArrowRight"),
      key("ArrowRight")
    ], { value: [30, 70] })))

  it.live("inverted: same key directions", () =>
    behaviorParity(rangeScenario({ inverted: true, marks }, [focus(THUMB, 0), key("ArrowRight"), focus(THUMB, 1), key("ArrowLeft")])))

  it.live("disabled: keys do nothing", () =>
    behaviorParity(rangeScenario({ disabled: true }, [focus(THUMB, 0), key("ArrowRight"), focus(THUMB, 1), key("ArrowLeft")])))

  it.live("right to left: Left and Right swap", () =>
    behaviorParity(rangeScenario({}, [focus(THUMB, 0), key("ArrowLeft"), key("ArrowRight"), key("ArrowUp"), focus(THUMB, 1), key("ArrowLeft")], { rtl: true })))

  it.live("a key while the root has focus moves focus to the first thumb only", () =>
    behaviorParity(rangeScenario({}, [focus("[class*='RangeSlider-root']"), key("ArrowRight"), key("ArrowRight")])))

  it.live("the labels follow each thumb's focus and the hover", () =>
    behaviorParity(rangeScenario({ label: (v: number) => `$${v}` }, [hover(TRACK), unhover(TRACK), focus(THUMB, 0), focus(THUMB, 1), blur()])))

  it.live("scale shows the scaled values; the keys move the raw ones", () =>
    behaviorParity(rangeScenario({ scale: (v: number) => v * 10, labelAlwaysOn: true, name: "price", thumbValueText: (v: number) => `${v} units` }, [
      focus(THUMB, 0),
      key("ArrowRight"),
      focus(THUMB, 1),
      key("ArrowLeft")
    ])))
})

describe("behavior parity: RangeSlider pointer", () => {
  it.live("a press moves the nearest thumb, a drag follows, the release ends", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), pressAt(20), moveTo(60), release(60)])))

  it.live("a press near the second thumb moves it", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), pressAt(150), moveTo(190), moveTo(500), release(500), key("ArrowLeft")])))

  it.live("a press on a thumb drags that thumb, pushing the other", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), pressAt(40, 4, THUMB, 0), moveTo(130), moveTo(190), release(190)])))

  it.live("pushOnOverlap: false stops the drag at minRange", () =>
    behaviorParity(rangeScenario({ pushOnOverlap: false }, [stubTrack(), pressAt(40, 4, THUMB, 0), moveTo(130), release(130)])))

  it.live("restrictToMarks snaps the drag", () =>
    behaviorParity(rangeScenario({ marks, restrictToMarks: true }, [stubTrack(), pressAt(10), moveTo(70), moveTo(160), release(160)], { value: [0, 60] })))

  it.live("vertical", () =>
    behaviorParity(rangeScenario({ orientation: "vertical" }, [stubTrack(true), pressAt(4, 30), moveTo(4, 10), release(4, 10)])))

  it.live("right to left", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), pressAt(170), moveTo(120), release(120)], { rtl: true })))

  it.live("disabled", () =>
    behaviorParity(rangeScenario({ disabled: true }, [stubTrack(), pressAt(20), moveTo(60), release(60)])))

  it.live("a touch drag on the track moves the nearest thumb", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), ...touchDrag(TRACK, 150, 180)])))

  it.live("a touch drag on a thumb moves that thumb", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), ...touchDrag(THUMB, 40, 150, 0)])))

  it.live("a drag released on the track", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), pressAt(150), moveTo(170), release(170, 4, TRACK), key("ArrowRight")])))

  it.live("a whole click on the track: the release on the track forgets the thumb before the frame", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), click(TRACK, 0, { clientX: 150, clientY: 4 }), wait(50), key("ArrowLeft")])))

  it.live("a press then keys move the thumb nearest the press", () =>
    behaviorParity(rangeScenario({}, [stubTrack(), pressAt(150), release(150), key("ArrowRight"), key("ArrowRight")])))
})
