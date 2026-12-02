// @vitest-environment happy-dom
import { Tooltip as MTooltip } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, focus, hover, key, type Scenario, step, unhover, wait } from "./behavior.ts"
import { fire, leave, popoverProjection, pressOutside } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

/**
 * Mantine's Tooltip keeps its open state itself and reports nothing, as the
 * port's (Tooltip.ts' header): only the DOM is compared.
 */
const tooltip = (props: Props, steps: Scenario["steps"], project?: Scenario["project"]): Scenario => ({
  initial: {},
  mantine: () => m(MTooltip, { label: "Tip", ...props }, m("button", null, "Target")),
  port: (M, h) => M.Tooltip(h, { label: "Tip", ...(props as any), children: h.button.children("Target") }),
  steps,
  project: project ?? popoverProjection,
  keep: ARIA_STATES
})

const target = "button"

const crossToTooltip = step("cross from the target onto the tooltip", (root) => {
  const button = root.querySelector("button")!
  const tip = root.querySelector(".mantine-Tooltip-tooltip")!
  const send = (element: Element, type: string, relatedTarget: Element) =>
    element.dispatchEvent(
      type.startsWith("pointer")
        ? new PointerEvent(type, { bubbles: !/enter|leave/.test(type), relatedTarget, pointerType: "mouse" })
        : new MouseEvent(type, { bubbles: !/enter|leave/.test(type), relatedTarget })
    )
  for (const type of ["pointerout", "pointerleave", "mouseout", "mouseleave"]) send(button, type, tip)
  for (const type of ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove", "mousemove"]) send(tip, type, button)
})

// The delays are long next to the waits that check them, as the two sides run one after the other
// on a machine that may be busy.
describe("Tooltip behavior", () => {
  it.live("hover opens it, leaving closes it", () =>
    behaviorParity(tooltip({}, [hover(target), wait(20), leave(target), wait(20), hover(target), wait(20)])))

  it.live("openDelay", () =>
    behaviorParity(tooltip({ openDelay: 400 }, [hover(target), wait(30), wait(600), leave(target), wait(20)])))

  it.live("leaving before openDelay keeps it closed", () =>
    behaviorParity(tooltip({ openDelay: 400 }, [hover(target), wait(30), leave(target), wait(600)])))

  it.live("closeDelay", () =>
    behaviorParity(tooltip({ closeDelay: 400 }, [hover(target), wait(20), leave(target), wait(30), wait(600)])))

  it.live("coming back before closeDelay keeps it open", () =>
    behaviorParity(tooltip({ closeDelay: 400 }, [hover(target), wait(20), leave(target), wait(30), hover(target), wait(600)])))

  it.live("events.hover: false ignores the pointer", () =>
    behaviorParity(tooltip({ events: { hover: false, focus: false, touch: false } }, [hover(target), wait(20)])))

  it.live("events.focus: focus opens it, blur closes it", () =>
    behaviorParity(tooltip({ events: { hover: true, focus: true, touch: false } }, [focus(target), wait(20), blur(), wait(20)])))

  it.live("focus doesn't open it by default", () => behaviorParity(tooltip({}, [focus(target), wait(20)])))

  it.live("Escape closes it", () =>
    behaviorParity(tooltip({ events: { hover: true, focus: true, touch: false } }, [focus(target), wait(20), key("Escape"), wait(20)])))

  it.live("Escape closes a hovered one", () => behaviorParity(tooltip({}, [hover(target), wait(20), key("Escape"), wait(20)])))

  it.live("a press outside closes it", () => behaviorParity(tooltip({}, [hover(target), wait(20), pressOutside(), wait(20)])))

  it.live("disabled: hover and focus do nothing", () =>
    behaviorParity(tooltip({ disabled: true, events: { hover: true, focus: true, touch: false } }, [hover(target), focus(target), wait(20)])))

  it.live("opened: true shows it whatever the user does", () =>
    behaviorParity(tooltip({ opened: true }, [hover(target), wait(20), leave(target), key("Escape"), pressOutside(), wait(20)])))

  it.live("opened: false keeps it hidden", () => behaviorParity(tooltip({ opened: false }, [hover(target), wait(20)])))

  it.live("keepMounted: hidden, not removed", () =>
    behaviorParity(tooltip({ keepMounted: true }, [hover(target), wait(20), leave(target), wait(20)])))

  // The pointer crosses from the target onto the tooltip: the leave and the enter in one step, as a
  // browser sends them together, with no move far away (Floating UI's `safePolygon` closes on a move
  // outside the path between the two).
  it.live("interactive: the pointer may move onto the tooltip", () =>
    behaviorParity(tooltip({ interactive: true }, [hover(target), wait(20), crossToTooltip, wait(50), leave(".mantine-Tooltip-tooltip"), wait(50)])))

  it.live("not interactive: leaving the target closes it", () =>
    behaviorParity(tooltip({}, [hover(target), wait(20), unhover(target), wait(50)])))

  it.live("withArrow", () => behaviorParity(tooltip({ withArrow: true }, [hover(target), wait(20)])))
})

/** A touch resting on the element: pointer events with `pointerType: "touch"`, then the compatibility mouse events. */
const touchHover = (selector: string) =>
  step(`touch ${selector}`, (root) => {
    const element = root.querySelector(selector)!
    for (const type of ["pointerover", "pointerenter"]) {
      element.dispatchEvent(new PointerEvent(type, { bubbles: type === "pointerover", pointerType: "touch", buttons: 1 }))
    }
    for (const type of ["mouseover", "mouseenter", "mousemove"]) {
      element.dispatchEvent(new MouseEvent(type, { bubbles: type !== "mouseenter" }))
    }
  })

describe("Tooltip target behavior", () => {
  // Mantine takes a selector (or an element or ref), the port the element's `id` (Tooltip.ts' header).
  const targeted = (steps: Scenario["steps"], props: Props = {}): Scenario => ({
    initial: {},
    mantine: () => m("div", null, m("button", { id: "far" }, "Far"), m(MTooltip, { label: "Tip", ...props, target: "#far" })),
    port: (M, h) =>
      h.div.children(h.button.attr("id", "far").children("Far"), M.Tooltip(h, { label: "Tip", ...(props as any), target: "far" })),
    steps,
    project: popoverProjection,
    keep: ARIA_STATES
  })

  it.live("hovering the element elsewhere opens it", () =>
    behaviorParity(targeted([wait(20), hover("#far"), wait(20), leave("#far"), wait(20)])))

  it.live("Escape closes it", () => behaviorParity(targeted([wait(20), hover("#far"), wait(20), key("Escape"), wait(20)])))

  it.live("focus on the element elsewhere doesn't open it, even with events.focus", () =>
    behaviorParity(targeted([wait(20), focus("#far"), wait(20)], { events: { hover: true, focus: true, touch: false } })))
})

describe("Tooltip touch and transitions behavior", () => {
  it.live("a touch doesn't open it by default", () => behaviorParity(tooltip({}, [touchHover(target), wait(20)])))

  it.live("events.touch: a touch opens it", () =>
    behaviorParity(tooltip({ events: { hover: true, focus: false, touch: true } }, [touchHover(target), wait(20)])))

  it.live("transition callbacks", () =>
    behaviorParity({
      initial: {},
      mantine: (_s, set) =>
        m(MTooltip, {
          label: "Tip",
          transitionProps: {
            duration: 0,
            onEnter: () => set("phase")("enter"),
            onEntered: () => set("phase")("entered"),
            onExit: () => set("phase")("exit"),
            onExited: () => set("phase")("exited")
          }
        }, m("button", null, "Target")),
      port: (M, h, _s, set) =>
        M.Tooltip(h, {
          label: "Tip",
          transitionProps: {
            duration: 0,
            onEnter: set("phase")("enter"),
            onEntered: set("phase")("entered"),
            onExit: set("phase")("exit"),
            onExited: set("phase")("exited")
          },
          children: h.button.children("Target")
        }),
      steps: [hover(target), wait(30), leave(target), wait(30)],
      project: popoverProjection,
      keep: ARIA_STATES
    }))
})

describe("Tooltip.Group behavior", () => {
  const group = (props: Props, steps: Scenario["steps"]): Scenario => ({
    initial: {},
    mantine: () =>
      m(
        MTooltip.Group,
        props,
        m(MTooltip, { label: "First tip" }, m("button", { className: "one" }, "One")),
        m(MTooltip, { label: "Second tip" }, m("button", { className: "two" }, "Two"))
      ),
    port: (M, h) =>
      M.TooltipGroup(h, {
        ...(props as any),
        children: [
          M.Tooltip(h, { key: "one", label: "First tip", children: h.button.class("one").children("One") }),
          M.Tooltip(h, { key: "two", label: "Second tip", children: h.button.class("two").children("Two") })
        ]
      }),
    steps,
    // TooltipGroup's own `display: contents` wrapper (Tooltip.ts' header).
    project: { ...popoverProjection, unwrap: (node) => popoverProjection.unwrap!(node) || node.attrs.style === "display: contents" },
    keep: ARIA_STATES
  })

  it.live("the group's openDelay, then the next one opens at once", () =>
    behaviorParity(group({ openDelay: 400 }, [
      hover(".one"),
      wait(30),
      wait(600),
      leave(".one"),
      hover(".two"),
      wait(30),
      leave(".two"),
      wait(30)
    ])))

  it.live("the group's closeDelay", () =>
    behaviorParity(group({ closeDelay: 400 }, [hover(".one"), wait(30), leave(".one"), wait(30), wait(600)])))

  it.live("moving to another within closeDelay hands over at once", () =>
    behaviorParity(group({ openDelay: 300, closeDelay: 300 }, [
      hover(".one"),
      wait(500),
      leave(".one"),
      hover(".two"),
      wait(100),
      leave(".two"),
      wait(600)
    ])))
})

describe("Tooltip.Floating behavior", () => {
  const floating = (props: Props, steps: Scenario["steps"]): Scenario => ({
    initial: {},
    mantine: () => m(MTooltip.Floating, { label: "Tip", ...props }, m("div", { className: "box" }, "Box")),
    port: (M, h) => M.TooltipFloating(h, { label: "Tip", ...(props as any), children: h.div.class("box").children("Box") }),
    steps,
    // The tooltip's `top`/`left` follow the pointer: Floating UI's and the kit's placement differ in
    // happy-dom, which has no layout (left out by the projection's styles).
    project: popoverProjection,
    keep: ARIA_STATES
  })
  const move = fire("move over the box", ".box", () => new MouseEvent("mousemove", { bubbles: true, clientX: 30, clientY: 20 }))

  it.live("hover shows it, moving keeps it, leaving hides it", () =>
    behaviorParity(floating({}, [hover(".box"), wait(20), move, wait(20), leave(".box"), wait(20)])))

  it.live("disabled: never shown", () => behaviorParity(floating({ disabled: true }, [hover(".box"), wait(20)])))
})

