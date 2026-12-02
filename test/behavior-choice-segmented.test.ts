// @vitest-environment happy-dom
import { FloatingIndicator as MFloatingIndicator, SegmentedControl as MSegmentedControl } from "@mantine/core"
import { afterAll, beforeAll, describe, it } from "@effect/vitest"
import { createElement, useState } from "react"
import { behaviorParity, click, clickText, focus, moveFocus, type Step, step } from "./behavior.ts"
import { m } from "./parity.ts"

// ---------------------------------------------------------------------------
// Layout: happy-dom has none, so segments get boxes from their index, the
// same on both sides (100px wide in a row, or 32px tall in a column).

const original = Element.prototype.getBoundingClientRect
const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function(this: Element) {
    const box = this.closest("[data-box-root]")
    const isRoot = this.matches(".mantine-SegmentedControl-root, [data-box-root]")
    if (isRoot) return rect(10, 20, 400, 200)
    const segment = this.closest(".mantine-SegmentedControl-label, [data-box]")
    if (segment === this) {
      const root = this.closest(".mantine-SegmentedControl-root") ?? box
      const all = Array.from(root?.querySelectorAll(".mantine-SegmentedControl-label, [data-box]") ?? [])
      const index = all.indexOf(this)
      const vertical = root?.getAttribute("data-orientation") === "vertical"
      return vertical ? rect(14, 24 + index * 32, 96, 30) : rect(14 + index * 100, 24, 96, 30)
    }
    return original.call(this)
  }
})
afterAll(() => {
  Element.prototype.getBoundingClientRect = original
})

/** Writes the indicators' placement on them, so the snapshot compares it. */
const measure = (selector = ".mantine-SegmentedControl-indicator, .mantine-FloatingIndicator-root"): Step =>
  step("measure the indicator", async (root) => {
    await new Promise((resolve) => setTimeout(resolve, 60))
    for (const indicator of Array.from(root.querySelectorAll<HTMLElement>(selector))) {
      indicator.setAttribute(
        "data-probe-place",
        `${indicator.style.transform} ${indicator.style.width} ${indicator.style.height}`
      )
    }
  })

/** Clears the placement `measure` wrote, so an action's snapshot doesn't carry a stale one. */
const unprobe = (root: HTMLElement) => {
  for (const element of Array.from(root.querySelectorAll("[data-probe-place]"))) element.removeAttribute("data-probe-place")
}

/** The steps, each but `measure` first clearing the last measurement. */
const probed = (steps: ReadonlyArray<Step>): ReadonlyArray<Step> =>
  steps.map((s) =>
    s.label.startsWith("measure") ? s : step(s.label, async (root, side) => {
      unprobe(root)
      await s.run(root, side)
    })
  )

/**
 * The browser's arrow keys on a native radio: focus and check the next (or
 * previous) enabled radio of the same name, wrapping, with `click`'s events.
 * happy-dom doesn't do this, so it's played here.
 */
const radioArrow = (keyName: "ArrowRight" | "ArrowLeft" | "ArrowDown" | "ArrowUp"): Step =>
  step(`radio key ${keyName}`, () => {
    const target = document.activeElement as HTMLInputElement
    const down = new KeyboardEvent("keydown", { key: keyName, code: keyName, bubbles: true, cancelable: true })
    if (target.dispatchEvent(down) && target.type === "radio" && target.name) {
      const group = Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=radio][name="${target.name}"]`))
        .filter((radio) => !radio.disabled || radio === target)
      const at = group.indexOf(target)
      const forward = keyName === "ArrowRight" || keyName === "ArrowDown"
      const next = group[(at + (forward ? 1 : -1) + group.length) % group.length]!
      if (next !== target) {
        moveFocus(next)
        next.click()
      }
    }
    ;(document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent("keyup", { key: keyName, code: keyName, bubbles: true, cancelable: true })
    )
  })

const DATA = ["React", "Angular", "Vue", "Svelte"]

describe("behavior parity: SegmentedControl", () => {
  it.live("press picks a segment, the indicator follows", () =>
    behaviorParity({
      initial: { value: "React" },
      mantine: (s, set) => m(MSegmentedControl, { data: DATA, value: s.value, onChange: set("value") }),
      port: (M, h, s, set) => M.SegmentedControl(h, { data: DATA, value: s.value as string, onChange: set("value") }),
      // The file's first mount is cold: under a loaded run React's passive effect (`useMounted`, so
      // `data-initialized`) can land after the harness settles. The first `measure` compares the same
      // initial state 60ms later.
      compareInitial: false,
      steps: probed([
        measure(),
        clickText("Vue", "span"),
        measure(),
        click("label", 3),
        measure(),
        clickText("Svelte", "span"),
        clickText("React", "label span"),
        measure()
      ]),
    }))

  it.live("arrow keys move and pick, skipping disabled segments", () =>
    behaviorParity({
      initial: { value: "b" },
      mantine: (s, set) =>
        m(MSegmentedControl, {
          data: [{ value: "a", label: "A" }, { value: "b", label: "B" }, { value: "c", label: "C", disabled: true }, { value: "d", label: "D" }],
          value: s.value,
          onChange: set("value")
        }),
      port: (M, h, s, set) =>
        M.SegmentedControl(h, {
          data: [{ value: "a", label: "A" }, { value: "b", label: "B" }, { value: "c", label: "C", disabled: true }, { value: "d", label: "D" }],
          value: s.value as string,
          onChange: set("value")
        }),
      steps: probed([
        focus("input", 1),
        radioArrow("ArrowRight"),
        measure(),
        radioArrow("ArrowRight"),
        radioArrow("ArrowLeft"),
        radioArrow("ArrowUp"),
        radioArrow("ArrowDown"),
        clickText("C", "span"),
        measure()
      ]),
    }))

  it.live("disabled: nothing picks", () =>
    behaviorParity({
      initial: { value: "Vue" },
      mantine: (s, set) => m(MSegmentedControl, { data: DATA, value: s.value, onChange: set("value"), disabled: true }),
      port: (M, h, s, set) => M.SegmentedControl(h, { data: DATA, value: s.value as string, onChange: set("value"), disabled: true }),
      steps: probed([clickText("React", "span"), click("label", 3), focus("input", 2), radioArrow("ArrowRight"), measure()]),
    }))

  it.live("readOnly: presses and keys don't change it", () =>
    behaviorParity({
      initial: { value: "Angular" },
      mantine: (s, set) => m(MSegmentedControl, { data: DATA, value: s.value, onChange: set("value"), readOnly: true }),
      port: (M, h, s, set) => M.SegmentedControl(h, { data: DATA, value: s.value as string, onChange: set("value"), readOnly: true }),
      steps: probed([clickText("React", "span"), measure(), focus("input", 1), radioArrow("ArrowRight"), clickText("Angular", "span"), measure()]),
    }))

  it.live("a refused change keeps the checked segment", () =>
    behaviorParity({
      initial: { value: "React", asked: null },
      mantine: (s, set) => m(MSegmentedControl, { data: DATA, value: s.value, onChange: set("asked") }),
      port: (M, h, s, set) => M.SegmentedControl(h, { data: DATA, value: s.value as string, onChange: set("asked") }),
      steps: probed([clickText("Vue", "span"), measure(), focus("input", 0), radioArrow("ArrowLeft")]),
    }))

  it.live("vertical, fullWidth, colored: arrows and indicator", () =>
    behaviorParity({
      initial: { value: "Vue" },
      mantine: (s, set) =>
        m(MSegmentedControl, {
          data: DATA,
          value: s.value,
          onChange: set("value"),
          orientation: "vertical",
          fullWidth: true,
          color: "blue",
          size: "lg",
          radius: "xl",
          transitionDuration: 400,
          transitionTimingFunction: "linear",
          withItemsBorders: false
        }),
      port: (M, h, s, set) =>
        M.SegmentedControl(h, {
          data: DATA,
          value: s.value as string,
          onChange: set("value"),
          orientation: "vertical",
          fullWidth: true,
          color: "blue",
          size: "lg",
          radius: "xl",
          transitionDuration: 400,
          transitionTimingFunction: "linear",
          withItemsBorders: false
        }),
      steps: probed([measure(), focus("input", 2), radioArrow("ArrowDown"), measure(), radioArrow("ArrowDown"), measure(), clickText("Angular", "span"), measure()]),
    }))

  it.live("value set from outside moves the indicator; new data restarts it", () =>
    behaviorParity({
      initial: { value: "React", more: false },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MSegmentedControl, { data: s.more ? [...DATA, "Solid"] : DATA, value: s.value, onChange: set("value") }),
          createElement("button", { type: "button", onClick: () => set("value")("Svelte") }, "to Svelte"),
          createElement("button", { type: "button", onClick: () => set("more")(true) }, "more")
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.SegmentedControl(h, { data: s.more ? [...DATA, "Solid"] : DATA, value: s.value as string, onChange: set("value") }),
          h.button.attr("type", "button").on("click", set("value")("Svelte")).children("to Svelte"),
          h.button.attr("type", "button").on("click", set("more")(true)).children("more")
        ),
      steps: probed([
        measure(),
        clickText("to Svelte", "button"),
        measure(),
        clickText("more", "button"),
        measure(),
        clickText("Solid", "span"),
        measure()
      ]),
    }))

  it.live("a value that isn't in data: no active segment, no indicator placement", () =>
    behaviorParity({
      initial: { value: "Ember" },
      mantine: (s, set) => m(MSegmentedControl, { data: DATA, value: s.value, onChange: set("value") }),
      port: (M, h, s, set) => M.SegmentedControl(h, { data: DATA, value: s.value as string, onChange: set("value") }),
      steps: probed([measure(), clickText("Vue", "span"), measure()]),
    }))

  // Without `value` Mantine is uncontrolled; the port is always controlled
  // (effect-ui-way: "Your Model owns values"), so only the first render,
  // with Mantine's first-enabled fallback, is compared.
  it.live("without value: the first enabled segment shows as active", () =>
    behaviorParity({
      initial: {},
      mantine: () => m(MSegmentedControl, { data: [{ value: "a", label: "A", disabled: true }, { value: "b", label: "B" }] }),
      port: (M, h) => M.SegmentedControl(h, { data: [{ value: "a", label: "A", disabled: true }, { value: "b", label: "B" }] }),
      steps: probed([measure()]),
    }))
})

// ---------------------------------------------------------------------------
// FloatingIndicator on its own: a row of boxes, the indicator over the
// active one.

const BOXES = ["one", "two", "three"]

const Row = ({ active, pick }: { active: number; pick: (index: number) => void }) => {
  const [parent, setParent] = useState<HTMLElement | null>(null)
  const [refs, setRefs] = useState<Record<number, HTMLElement | null>>({})
  return createElement(
    "div",
    { ref: setParent, "data-box-root": "" },
    BOXES.map((label, index) =>
      createElement(
        "button",
        {
          key: label,
          type: "button",
          "data-box": "",
          "data-active": active === index || undefined,
          ref: (node: HTMLElement | null) => {
            if (node && refs[index] !== node) setRefs((current) => ({ ...current, [index]: node }))
          },
          onClick: () => pick(index)
        },
        label
      )
    ),
    m(MFloatingIndicator, { target: refs[active], parent, transitionDuration: 300 })
  )
}

const Events = (props: { active: number; pick: (index: number) => void; started: () => void; ended: () => void; hidden: boolean }) => {
  const [parent, setParent] = useState<HTMLElement | null>(null)
  const [refs, setRefs] = useState<Record<number, HTMLElement | null>>({})
  return createElement(
    "div",
    { ref: setParent, "data-box-root": "" },
    BOXES.map((label, index) =>
      createElement(
        "button",
        {
          key: label,
          type: "button",
          "data-box": "",
          ref: (node: HTMLElement | null) => {
            if (node && refs[index] !== node) setRefs((current) => ({ ...current, [index]: node }))
          },
          onClick: () => props.pick(index)
        },
        label
      )
    ),
    m(MFloatingIndicator, {
      target: refs[props.active],
      parent,
      displayAfterTransitionEnd: props.hidden,
      onTransitionStart: props.started,
      onTransitionEnd: props.ended
    })
  )
}

/** A `transitionend` of `propertyName` on the elements matching `selector`. */
const transitionEnd = (selector: string, propertyName: string): Step =>
  step(`transitionend ${propertyName} on ${selector}`, (root) => {
    const event = new Event("transitionend", { bubbles: true })
    Object.defineProperty(event, "propertyName", { value: propertyName })
    root.querySelector(selector)!.dispatchEvent(event)
  })

const Single = ({ on, flip }: { on: boolean; flip: () => void }) => {
  const [parent, setParent] = useState<HTMLElement | null>(null)
  const [target, setTarget] = useState<HTMLElement | null>(null)
  return createElement(
    "div",
    { ref: setParent, "data-box-root": "" },
    createElement("button", { type: "button", "data-box": "", ref: setTarget, onClick: flip }, "box"),
    m(MFloatingIndicator, { target: on ? target : null, parent })
  )
}

describe("behavior parity: FloatingIndicator", () => {
  it.live("follows the target it's given", () =>
    behaviorParity({
      initial: { active: 0 },
      mantine: (s, set) => createElement(Row, { active: s.active as number, pick: set("active") }),
      port: (M, h, s, set) =>
        M.FloatingIndicator(h, {
          target: `[data-box]:nth-of-type(${(s.active as number) + 1})`,
          transitionDuration: 300,
          view: (indicator) =>
            indicator.parent(h.div.attr("data-box-root", "")).children(
              ...BOXES.map((label, index) =>
                h.button.attrs({ type: "button", "data-box": "", "data-active": s.active === index ? "true" : undefined })
                  .on("click", set("active")(index)).children(label)
              ),
              indicator.indicator
            )
        }),
      steps: probed([measure(), clickText("three", "button"), measure(), clickText("two", "button"), measure()]),
    }))

  it.live("no target: no indicator", () =>
    behaviorParity({
      initial: { on: false },
      mantine: (s, set) => createElement(Single, { on: s.on as boolean, flip: () => set("on")(!s.on) }),
      port: (M, h, s, set) =>
        M.FloatingIndicator(h, {
          target: s.on ? "[data-box]" : null,
          view: (indicator) =>
            indicator.parent(h.div.attr("data-box-root", "")).children(
              h.button.attrs({ type: "button", "data-box": "" }).on("click", set("on")(!s.on)).children("box"),
              indicator.indicator
            )
        }),
      steps: probed([measure(), clickText("box", "button"), measure(), clickText("box", "button"), measure()]),
    }))
  it.live("onTransitionStart on a move once initialized, onTransitionEnd on its transform", () =>
    behaviorParity({
      initial: { active: 0, start: 0, end: 0 },
      mantine: (s, set) =>
        createElement(Events, {
          active: s.active as number,
          pick: set("active"),
          started: () => set("start")((s.start as number) + 1),
          ended: () => set("end")((s.end as number) + 1),
          hidden: false
        }),
      port: (M, h, s, set) =>
        M.FloatingIndicator(h, {
          target: `[data-box]:nth-of-type(${(s.active as number) + 1})`,
          onTransitionStart: set("start")((s.start as number) + 1),
          onTransitionEnd: set("end")((s.end as number) + 1),
          view: (indicator) =>
            indicator.parent(h.div.attr("data-box-root", "")).children(
              ...BOXES.map((label, index) =>
                h.button.attrs({ type: "button", "data-box": "" }).on("click", set("active")(index)).children(label)
              ),
              indicator.indicator
            )
        }),
      steps: probed([
        measure(),
        clickText("two", "button"),
        measure(),
        transitionEnd(".mantine-FloatingIndicator-root", "transform"),
        transitionEnd(".mantine-FloatingIndicator-root", "width"),
        clickText("three", "button"),
        transitionEnd(".mantine-FloatingIndicator-root", "transform")
      ])
    }))

  // Mantine listens on the parent for a transition of the parent's ancestor,
  // which never reaches it: the indicator stays hidden. The port does the same.
  it.live("displayAfterTransitionEnd: hidden", () =>
    behaviorParity({
      initial: { active: 0 },
      mantine: (s, set) =>
        createElement(Events, { active: s.active as number, pick: set("active"), started: () => {}, ended: () => {}, hidden: true }),
      port: (M, h, s, set) =>
        M.FloatingIndicator(h, {
          target: `[data-box]:nth-of-type(${(s.active as number) + 1})`,
          displayAfterTransitionEnd: true,
          view: (indicator) =>
            indicator.parent(h.div.attr("data-box-root", "")).children(
              ...BOXES.map((label, index) =>
                h.button.attrs({ type: "button", "data-box": "" }).on("click", set("active")(index)).children(label)
              ),
              indicator.indicator
            )
        }),
      steps: probed([measure(), transitionEnd("[data-box-root]", "opacity"), clickText("two", "button"), measure()])
    }))
})
