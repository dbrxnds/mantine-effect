// @vitest-environment happy-dom
import { DirectionProvider, Splitter as MSplitter } from "@mantine/core"
import { afterAll, beforeAll, describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, focus, key, type Scenario, step, wait } from "./behavior.ts"
import { installResizeObserver, resize, styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

// happy-dom has no layout: every element measures 1000×400 on both sides.
const RECT = { x: 0, y: 0, left: 0, top: 0, right: 1000, bottom: 400, width: 1000, height: 400, toJSON: () => ({}) }
const original = HTMLElement.prototype.getBoundingClientRect
beforeAll(() => {
  installResizeObserver()
  HTMLElement.prototype.getBoundingClientRect = () => RECT as DOMRect
})
afterAll(() => {
  HTMLElement.prototype.getBoundingClientRect = original
})

interface Pane {
  readonly defaultSize: number | string
  readonly min?: number | string
  readonly max?: number | string
  readonly collapsible?: boolean
  readonly collapseThreshold?: number | string
}

interface SplitterCase {
  readonly panes?: ReadonlyArray<Pane>
  readonly props?: Record<string, unknown>
  readonly handles?: Record<number, Record<string, unknown>>
  readonly dir?: "ltr" | "rtl"
  readonly steps: Scenario["steps"]
}

const TWO: ReadonlyArray<Pane> = [{ defaultSize: 30 }, { defaultSize: 70 }]

const splitterScenario = ({ panes = TWO, props = {}, handles = {}, dir = "ltr", steps }: SplitterCase): Scenario => ({
  initial: { sizes: panes.map((pane) => pane.defaultSize) },
  mantine: (s, set) => {
    const element = m(
      MSplitter,
      {
        ...props,
        sizes: s.sizes,
        onSizeChange: set("sizes"),
        onCollapseChange: (index: number, collapsed: boolean) => set("collapse")([index, collapsed]),
        onResizeStart: set("start"),
        onResizeEnd: (index: number, sizes: unknown) => set("end")([index, sizes]),
        getHandleProps: (index: number) => handles[index] ?? {}
      },
      ...panes.map((pane, i) => m(MSplitter.Pane, { key: i, ...pane }, `Pane ${i}`))
    )
    return dir === "rtl" ? m(DirectionProvider, { initialDirection: "rtl", detectDirection: false }, element) : element
  },
  port: (M, h, s, set) =>
    M.Splitter(h, {
      ...props,
      dir,
      sizes: s.sizes as any,
      onSizeChange: set("sizes"),
      onCollapseChange: (index: number, collapsed: boolean) => set("collapse")([index, collapsed]),
      onResizeStart: set("start"),
      onResizeEnd: (index: number, sizes: unknown) => set("end")([index, sizes]),
      getHandleProps: (index: number) => handles[index] ?? {},
      panes: panes.map((pane, i) => ({ ...pane, children: `Pane ${i}` }))
    } as any),
  steps: styled(["flex-basis", "flex-grow", "flex-shrink"], steps),
  keep: [...ARIA_STATES, "aria-disabled"]
})

const handle = (index = 0) => focus(`[role=separator][data-index="${index}"]`)

const pointer = (type: string, x: number, y: number) =>
  new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, clientX: x, clientY: y })

/** A press on the handle at `from`, moves through `path`, and a release at the last point. */
const drag = (index: number, from: readonly [number, number], path: ReadonlyArray<readonly [number, number]>) =>
  step(`drag handle ${index} from ${from} through ${path.join(" ")}`, async (root) => {
    const element = root.querySelector<HTMLElement>(`[role=separator][data-index="${index}"]`)!
    element.dispatchEvent(pointer("pointerdown", ...from))
    for (const point of path) {
      element.dispatchEvent(pointer("pointermove", ...point))
      await new Promise((resolve) => setTimeout(resolve, 40))
    }
    const last = path[path.length - 1] ?? from
    element.dispatchEvent(pointer("pointerup", ...last))
  })

const dblclick = (index = 0) =>
  step(`double-click handle ${index}`, (root) => {
    root.querySelector(`[role=separator][data-index="${index}"]`)!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }))
  })

describe("behavior parity: Splitter", () => {
  it.live("arrows step, Shift steps more, Home and End jump to min and max", () =>
    behaviorParity(splitterScenario({
      steps: [handle(), key("ArrowRight"), key("ArrowRight"), key("ArrowLeft"), key("ArrowRight", { shiftKey: true }), key("ArrowUp"), key("Home"), key("End")]
    })))

  it.live("min and max hold", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 30, min: 20, max: 40 }, { defaultSize: 70, min: 65 }],
      steps: [handle(), key("ArrowRight", { shiftKey: true }), key("ArrowRight", { shiftKey: true }), key("Home"), key("ArrowLeft"), key("End")]
    })))

  it.live("vertical: Up and Down", () =>
    behaviorParity(splitterScenario({ props: { orientation: "vertical" }, steps: [handle(), key("ArrowDown"), key("ArrowUp", { shiftKey: true }), key("ArrowRight")] })))

  it.live("custom step and shiftStep", () =>
    behaviorParity(splitterScenario({ props: { step: 5, shiftStep: 25 }, steps: [handle(), key("ArrowRight"), key("ArrowRight", { shiftKey: true }), key("ArrowLeft", { shiftKey: true })] })))

  it.live("collapsible: Enter collapses and expands; a step below the threshold collapses", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 30, min: 15, collapsible: true }, { defaultSize: 70 }],
      steps: [handle(), key("Enter"), key("Enter"), key("ArrowLeft", { shiftKey: true }), key("ArrowLeft", { shiftKey: true }), key("ArrowRight", { shiftKey: true }), key("Enter")]
    })))

  it.live("collapsible second pane, collapseThreshold", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 60 }, { defaultSize: 40, min: 20, collapsible: true, collapseThreshold: 10 }],
      steps: [handle(), key("Enter"), key("Enter"), key("End"), key("ArrowRight", { shiftKey: true }), key("ArrowRight", { shiftKey: true }), key("ArrowRight", { shiftKey: true }), key("Home")]
    })))

  it.live("three panes: nearest redistribution", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 20 }, { defaultSize: 30, min: 10 }, { defaultSize: 50 }],
      steps: [handle(0), key("End"), key("Home"), handle(1), key("ArrowLeft", { shiftKey: true }), key("ArrowLeft", { shiftKey: true }), key("ArrowLeft", { shiftKey: true })]
    })))

  it.live("three panes: equal redistribution", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 20 }, { defaultSize: 30, min: 10 }, { defaultSize: 50 }],
      props: { redistribute: "equal" },
      steps: [handle(0), key("End"), handle(1), key("Home")]
    })))

  it.live("pixel sizes", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: "200px", min: "100px", max: "600px" }, { defaultSize: 100 }],
      steps: [resize({ width: 1000, height: 400 }), handle(), key("ArrowRight", { shiftKey: true }), key("End"), key("Home"), dblclick()]
    })))

  it.live("rem sizes", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: "10rem", min: "5rem" }, { defaultSize: 100 }],
      props: { step: "1rem" },
      steps: [resize({ width: 1000, height: 400 }), handle(), key("ArrowRight"), key("Home")]
    })))

  it.live("a double-click resets to the default ratio; resetOnDoubleClick: false doesn't", () =>
    behaviorParity(splitterScenario({ steps: [handle(), key("End"), dblclick(), key("Home"), dblclick()] })))

  it.live("resetOnDoubleClick: false", () =>
    behaviorParity(splitterScenario({ props: { resetOnDoubleClick: false }, steps: [handle(), key("End"), dblclick()] })))

  it.live("a disabled handle ignores keys, presses and double-clicks", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 30 }, { defaultSize: 30 }, { defaultSize: 40 }],
      handles: { 0: { disabled: true } },
      steps: [handle(0), key("ArrowRight"), dblclick(0), drag(0, [300, 10], [[400, 10]]), handle(1), key("ArrowRight")]
    })))

  it.live("right-to-left: arrows swap", () =>
    behaviorParity(splitterScenario({ dir: "rtl", steps: [handle(), key("ArrowRight"), key("ArrowLeft", { shiftKey: true })] })))

  it.live("drag: the handle follows the pointer, start and end reported", () =>
    behaviorParity(splitterScenario({ steps: [resize({ width: 1000, height: 400 }), drag(0, [300, 10], [[350, 10], [420, 12]]), wait(20)] })))

  it.live("drag past min and max", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 30, min: 20, max: 50 }, { defaultSize: 70 }],
      steps: [resize({ width: 1000, height: 400 }), drag(0, [300, 0], [[50, 0]]), drag(0, [200, 0], [[900, 0]])]
    })))

  it.live("drag a collapsible pane closed and open again", () =>
    behaviorParity(splitterScenario({
      panes: [{ defaultSize: 30, min: 20, collapsible: true }, { defaultSize: 70 }],
      steps: [resize({ width: 1000, height: 400 }), drag(0, [300, 0], [[150, 0], [50, 0]]), drag(0, [0, 0], [[250, 0]])]
    })))

  it.live("vertical drag", () =>
    behaviorParity(splitterScenario({ props: { orientation: "vertical" }, steps: [resize({ width: 1000, height: 400 }), drag(0, [0, 120], [[0, 200]])] })))

  it.live("right-to-left drag", () =>
    behaviorParity(splitterScenario({ dir: "rtl", steps: [resize({ width: 1000, height: 400 }), drag(0, [700, 0], [[600, 0]])] })))
})
