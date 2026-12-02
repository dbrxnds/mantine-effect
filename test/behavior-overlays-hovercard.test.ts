// @vitest-environment happy-dom
import { HoverCard as MHoverCard } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { HoverCardDropdown, HoverCardGroup, HoverCardTarget } from "../src/components/HoverCard.ts"
import { ARIA_STATES, behaviorParity, blur, focus, hover, key, type Scenario, step, wait } from "./behavior.ts"
import { leave, popoverProjection, press, pressOutside } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

/**
 * Mantine's HoverCard keeps its open state itself (`initiallyOpened` seeds
 * it), as the port's engine does (HoverCard.ts' header): `onOpen`, `onClose`
 * and `onDismiss` report it on both sides.
 */
const hoverCard = (props: Props, steps: Scenario["steps"], dropdown: "text" | "button" = "text"): Scenario => ({
  initial: {},
  mantine: (_s, set) =>
    m(
      MHoverCard,
      { ...props, onOpen: () => set("event")("open"), onClose: () => set("event")("close"), onDismiss: () => set("event")("dismiss") },
      m(MHoverCard.Target, null, m("button", null, "Target")),
      m(MHoverCard.Dropdown, null, dropdown === "text" ? "Card" : m("button", { className: "inside" }, "Inside"))
    ),
  port: (M, h, _s, set) =>
    M.HoverCard(h, {
      ...(props as any),
      onOpen: set("event")("open"),
      onClose: set("event")("close"),
      onDismiss: set("event")("dismiss"),
      children: (card) => [
        HoverCardTarget(card, h.button.children("Target")),
        HoverCardDropdown(card).children(dropdown === "text" ? "Card" : h.button.class("inside").children("Inside"))
      ]
    }),
  steps,
  project: popoverProjection,
  keep: ARIA_STATES
})

const target = "button"
const dropdown = ".mantine-HoverCard-dropdown"

/** The pointer leaves the target for the dropdown in one move, as a browser reports it. */
const crossToDropdown = step("cross from the target onto the dropdown", (root) => {
  const button = root.querySelector("button")!
  const card = root.querySelector(dropdown)!
  const send = (element: Element, type: string, relatedTarget: Element) =>
    element.dispatchEvent(
      type.startsWith("pointer")
        ? new PointerEvent(type, { bubbles: !/enter|leave/.test(type), relatedTarget, pointerType: "mouse" })
        : new MouseEvent(type, { bubbles: !/enter|leave/.test(type), relatedTarget })
    )
  for (const type of ["pointerout", "pointerleave", "mouseout", "mouseleave"]) send(button, type, card)
  for (const type of ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove", "mousemove"]) send(card, type, button)
})

// Delays are long next to the waits that check them: the two sides run one after the other on a
// machine that may be busy.
describe("HoverCard behavior", () => {
  it.live("hover opens it, leaving closes it after closeDelay", () =>
    behaviorParity(hoverCard({}, [hover(target), wait(20), leave(target), wait(600)])))

  it.live("the default closeDelay (150ms) lets the pointer come back", () =>
    behaviorParity(hoverCard({}, [hover(target), wait(20), leave(target), hover(target), wait(400)])))

  it.live("openDelay", () =>
    behaviorParity(hoverCard({ openDelay: 400 }, [hover(target), wait(30), wait(600), leave(target), wait(400)])))

  it.live("leaving before openDelay keeps it closed", () =>
    behaviorParity(hoverCard({ openDelay: 400 }, [hover(target), wait(30), leave(target), wait(600)])))

  it.live("closeDelay: 0 closes it at once", () =>
    behaviorParity(hoverCard({ closeDelay: 0 }, [hover(target), wait(20), leave(target), wait(30)])))

  it.live("coming back before closeDelay keeps it open", () =>
    behaviorParity(hoverCard({ closeDelay: 400 }, [hover(target), wait(20), leave(target), wait(30), hover(target), wait(600)])))

  it.live("the pointer on the dropdown keeps it open", () =>
    behaviorParity(hoverCard({ closeDelay: 300 }, [hover(target), wait(20), crossToDropdown, wait(500), leave(dropdown), wait(30), wait(500)])))

  it.live("focus opens it, blur closes it (events.focus is on by default)", () =>
    behaviorParity(hoverCard({}, [focus(target), wait(20), blur(), wait(300)])))

  it.live("events.focus: false", () =>
    behaviorParity(hoverCard({ events: { hover: true, focus: false, touch: false } }, [focus(target), wait(20)])))

  it.live("events.hover: false", () =>
    behaviorParity(hoverCard({ events: { hover: false, focus: true, touch: false } }, [hover(target), wait(20)])))

  it.live("Escape dismisses it", () =>
    behaviorParity(hoverCard({}, [hover(target), wait(20), key("Escape"), wait(20)])))

  it.live("closeOnEscape: false", () =>
    behaviorParity(hoverCard({ closeOnEscape: false }, [hover(target), wait(20), key("Escape"), wait(20)])))

  it.live("a press outside dismisses it", () =>
    behaviorParity(hoverCard({}, [hover(target), wait(20), pressOutside(), wait(20)])))

  it.live("closeOnClickOutside: false", () =>
    behaviorParity(hoverCard({ closeOnClickOutside: false }, [hover(target), wait(20), pressOutside(), wait(20)])))

  it.live("initiallyOpened", () =>
    behaviorParity(hoverCard({ initiallyOpened: true }, [wait(20), key("Escape"), wait(20)])))

  it.live("keepMounted", () =>
    behaviorParity(hoverCard({ keepMounted: true, closeDelay: 0 }, [hover(target), wait(20), leave(target), wait(30)])))

  it.live("role: tooltip", () =>
    behaviorParity(hoverCard({ role: "tooltip" }, [hover(target), wait(20)])))

  // Mantine's disabled HoverCard still opens its state on hover (`onOpen`, the target's
  // `aria-expanded="true"`) with no dropdown drawn: its bug, not copied (effect-ui-way.md). The
  // Mantine side is a card no event opens, what `disabled` means.
  it.live("disabled", () =>
    behaviorParity({
      ...hoverCard({ disabled: true }, [hover(target), focus(target), wait(20)]),
      mantine: (_s, set) =>
        m(
          MHoverCard,
          { disabled: true, events: { hover: false, focus: false, touch: false }, onOpen: () => set("event")("open") },
          m(MHoverCard.Target, null, m("button", null, "Target")),
          m(MHoverCard.Dropdown, null, "Card")
        )
    }))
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

describe("HoverCard touch and dropdown behavior", () => {
  it.live("a touch doesn't open it by default", () => behaviorParity(hoverCard({}, [touchHover(target), wait(20)])))

  it.live("events.touch: a touch opens it", () =>
    behaviorParity(hoverCard({ events: { hover: true, focus: true, touch: true } }, [touchHover(target), wait(20)])))

  it.live("a press inside the dropdown keeps it open", () =>
    behaviorParity(hoverCard({}, [hover(target), wait(20), crossToDropdown, press(".inside"), wait(20)], "button")))

  it.live("Escape with focus in the dropdown", () =>
    behaviorParity(hoverCard({}, [hover(target), wait(20), crossToDropdown, focus(".inside"), key("Escape"), wait(20)], "button")))
})

describe("HoverCard.Group behavior", () => {
  const group = (props: Props, steps: Scenario["steps"]): Scenario => ({
    initial: {},
    mantine: () =>
      m(
        MHoverCard.Group,
        props,
        m(MHoverCard, null, m(MHoverCard.Target, null, m("button", { className: "one" }, "One")), m(MHoverCard.Dropdown, null, "First")),
        m(MHoverCard, null, m(MHoverCard.Target, null, m("button", { className: "two" }, "Two")), m(MHoverCard.Dropdown, null, "Second"))
      ),
    port: (M, h) =>
      HoverCardGroup(h, {
        ...(props as any),
        children: [
          M.HoverCard(h, {
            key: "one",
            children: (card) => [HoverCardTarget(card, h.button.class("one").children("One")), HoverCardDropdown(card).children("First")]
          }),
          M.HoverCard(h, {
            key: "two",
            children: (card) => [HoverCardTarget(card, h.button.class("two").children("Two")), HoverCardDropdown(card).children("Second")]
          })
        ]
      }),
    steps,
    // HoverCardGroup's own `display: contents` wrapper (HoverCard.ts' header).
    project: { ...popoverProjection, unwrap: (node) => popoverProjection.unwrap!(node) || node.attrs.style === "display: contents" },
    keep: ARIA_STATES
  })

  it.live("the group's openDelay, then the next one opens at once", () =>
    behaviorParity(group({ openDelay: 400 }, [hover(".one"), wait(30), wait(600), leave(".one"), hover(".two"), wait(30), leave(".two"), wait(30)])))

  it.live("the group's closeDelay", () =>
    behaviorParity(group({ closeDelay: 400 }, [hover(".one"), wait(30), leave(".one"), wait(30), wait(600)])))
})
