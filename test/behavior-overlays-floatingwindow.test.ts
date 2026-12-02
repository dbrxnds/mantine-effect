// @vitest-environment happy-dom
import { FloatingWindow as MFloatingWindow } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, focus, key, type Scenario, step, wait } from "./behavior.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

/**
 * A drag with Mantine's mouse listeners: a press on `selector`, moves on the
 * document, a release. happy-dom has no layout, so every box is at 0,0 and
 * 0×0 on both sides; the viewport is happy-dom's 1024×768.
 */
const drag = (selector: string, moves: ReadonlyArray<readonly [number, number]>, from: readonly [number, number] = [5, 5]) =>
  step(`drag ${selector}`, (root) => {
    const element = root.querySelector(selector)!
    element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, clientX: from[0], clientY: from[1] }))
    for (const [x, y] of moves) {
      document.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, cancelable: true, clientX: x, clientY: y }))
    }
    document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, clientX: moves.at(-1)?.[0] ?? from[0], clientY: moves.at(-1)?.[1] ?? from[1] }))
  })

const floatingWindow = (props: Props, steps: Scenario["steps"], handle = false): Scenario => ({
  initial: {},
  mantine: (_s, set) =>
    m(
      MFloatingWindow,
      {
        withinPortal: false,
        ...props,
        onPositionChange: (position: { x: number; y: number }) => set("position")(position),
        onDragStart: () => set("drag")("start"),
        onDragEnd: () => set("drag")("end"),
        onSizeChange: (size: { width: number; height: number }) => set("size")(size),
        onResizeStart: () => set("resize")("start"),
        onResizeEnd: () => set("resize")("end")
      },
      m("div", { className: "title" }, "Title", m("button", { className: "close" }, "x")),
      m("div", { className: "body" }, "Body"),
      handle ? m(MFloatingWindow.ResizeHandle) : null
    ),
  port: (M, h, _s, set) =>
    M.FloatingWindow(h, {
      ...(props as any),
      onPositionChange: (position: { x: number; y: number }) => set("position")(position),
      onDragStart: set("drag")("start"),
      onDragEnd: set("drag")("end"),
      onSizeChange: (size: { width: number; height: number }) => set("size")(size),
      onResizeStart: set("resize")("start"),
      onResizeEnd: set("resize")("end"),
      view: (win: any) => [
        h.div.class("title").children("Title", h.button.class("close").children("x")),
        h.div.class("body").children("Body"),
        handle ? win.resizeHandle() : null
      ]
    }),
  steps: [wait(30), ...steps],
  keep: [...ARIA_STATES, "aria-valuenow", "aria-valuemin", "aria-valuemax", "style"],
  compareInitial: false
})

describe("FloatingWindow behavior", () => {
  it.live("dragging moves it and reports the drag", () =>
    behaviorParity(floatingWindow({}, [drag(".mantine-FloatingWindow-root", [[50, 40], [120, 90]]), wait(30)])))

  it.live("constrainToViewport keeps it inside", () =>
    behaviorParity(floatingWindow({}, [drag(".mantine-FloatingWindow-root", [[-200, -300], [5000, 5000]]), wait(30)])))

  it.live("constrainToViewport: false lets it go", () =>
    behaviorParity(floatingWindow({ constrainToViewport: false }, [drag(".mantine-FloatingWindow-root", [[-200, -300]]), wait(30)])))

  it.live("constrainOffset", () =>
    behaviorParity(floatingWindow({ constrainOffset: 20 }, [drag(".mantine-FloatingWindow-root", [[-200, -300]]), wait(30)])))

  it.live("axis: x", () => behaviorParity(floatingWindow({ axis: "x" }, [drag(".body", [[80, 90]]), wait(30)])))

  it.live("axis: y", () => behaviorParity(floatingWindow({ axis: "y" }, [drag(".body", [[80, 90]]), wait(30)])))

  it.live("dragHandleSelector: only the handle drags", () =>
    behaviorParity(floatingWindow({ dragHandleSelector: ".title" }, [drag(".body", [[80, 90]]), wait(30), drag(".title", [[60, 70]]), wait(30)])))

  it.live("excludeDragHandleSelector: the button doesn't drag", () =>
    behaviorParity(floatingWindow({ dragHandleSelector: ".title", excludeDragHandleSelector: "button" }, [drag(".close", [[80, 90]]), wait(30)])))

  it.live("enabled: false doesn't drag", () =>
    behaviorParity(floatingWindow({ enabled: false }, [drag(".body", [[80, 90]]), wait(30)])))

  it.live("initialPosition", () =>
    behaviorParity(floatingWindow({ initialPosition: { top: 40, left: 60 } }, [drag(".body", [[100, 100]]), wait(30)])))

  it.live("the resize handle: keyboard resizing within dimensions", () =>
    behaviorParity(floatingWindow(
      { dimensions: { initialWidth: 300, minWidth: 200, maxWidth: 400, initialHeight: 200, minHeight: 100, maxHeight: 300 } },
      [focus("[role=separator]"), key("ArrowRight"), key("ArrowDown"), key("ArrowLeft"), key("Home"), key("End"), wait(30)],
      true
    )))

  it.live("the resize handle: a pointer drag", () =>
    behaviorParity(floatingWindow(
      { dimensions: { initialWidth: 300, minWidth: 200, maxWidth: 400 } },
      [drag("[role=separator]", [[40, 30], [500, 300]]), wait(30)],
      true
    )))
})
