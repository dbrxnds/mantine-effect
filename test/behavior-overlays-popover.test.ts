// @vitest-environment happy-dom
import { Popover as MPopover } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { PopoverContextMenu, PopoverDropdown, PopoverTarget } from "../src/components/Popover.ts"
import { ARIA_STATES, behaviorParity, click, focus, key, type Scenario, wait } from "./behavior.ts"
import { fire, popoverProjection, pressOutside } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

/**
 * Mantine's Popover is uncontrolled here (its target toggles it, and
 * `onChange` reports each change); the port's is controlled by the state the
 * same `onChange` writes. `mantineProps`/`portProps` add per-side callbacks.
 */
const popover = (options: {
  readonly props?: Props
  readonly mantineProps?: (set: any) => Props
  readonly portProps?: (set: any, put: any) => Props
  readonly dropdown?: "buttons" | "input" | "text" | "autofocus"
  readonly target?: "button" | "span"
  readonly steps: Scenario["steps"]
  readonly keep?: ReadonlyArray<string>
  readonly project?: Scenario["project"]
}): Scenario => {
  const kind = options.dropdown ?? "buttons"
  const mantineDropdown = () =>
    kind === "buttons"
      ? [m("button", { key: 1 }, "One"), m("button", { key: 2 }, "Two")]
      : kind === "input"
      ? [m("input", { key: 1, "aria-label": "Name" })]
      : kind === "autofocus"
      ? [m("button", { key: 1 }, "One"), m("button", { key: 2, "data-autofocus": true }, "Two")]
      : ["Text only"]
  const portDropdown = (h: any) =>
    kind === "buttons"
      ? [h.button.children("One"), h.button.children("Two")]
      : kind === "input"
      ? [h.input.attr("aria-label", "Name")]
      : kind === "autofocus"
      ? [h.button.children("One"), h.button.attr("data-autofocus", "true").children("Two")]
      : ["Text only"]
  return {
    initial: { opened: false },
    mantine: (_s, set) =>
      m(
        MPopover,
        { ...options.props, ...options.mantineProps?.(set), onChange: set("opened") },
        m(MPopover.Target, null, options.target === "span" ? m("span", null, "Toggle") : m("button", null, "Toggle")),
        m(MPopover.Dropdown, null, ...mantineDropdown())
      ),
    port: (M, h, s, set, put) =>
      M.Popover(h, {
        ...(options.props as any),
        ...options.portProps?.(set, put),
        opened: s.opened as boolean,
        onChange: set("opened"),
        children: (p) => [
          PopoverTarget(p, options.target === "span" ? h.span.children("Toggle") : h.button.children("Toggle")),
          PopoverDropdown(p).children(...portDropdown(h))
        ]
      }),
    steps: options.steps,
    project: options.project ?? popoverProjection,
    keep: options.keep ?? ARIA_STATES
  }
}

const target = (index = 0) => click("[aria-haspopup]", index)

describe("Popover behavior", () => {
  it.live("target press toggles it", () => behaviorParity(popover({ steps: [target(), target(), target()] })))

  it.live("a span target toggles it too", () => behaviorParity(popover({ target: "span", steps: [target(), target()] })))

  it.live("a press outside closes it", () =>
    behaviorParity(popover({ steps: [target(), pressOutside(), target(), click("button", 1), pressOutside()] })))

  it.live("a press inside the dropdown keeps it open", () =>
    behaviorParity(popover({ steps: [target(), click("button", 1), click("button", 2)] })))

  it.live("closeOnClickOutside: false keeps it open", () =>
    behaviorParity(popover({ props: { closeOnClickOutside: false }, steps: [target(), pressOutside(), target()] })))

  it.live("Escape inside the dropdown closes it", () =>
    behaviorParity(popover({ steps: [target(), focus("button", 1), key("Escape")] })))

  // Escape with focus outside the dropdown (on the target) isn't compared: Mantine hears Escape only
  // inside the dropdown (`onKeyDownCapture`); the kit's dismissal stack hears it on the document and
  // closes the topmost layer (declared in Popover.ts' header).

  it.live("closeOnEscape: false keeps it open", () =>
    behaviorParity(popover({ props: { closeOnEscape: false }, steps: [target(), focus("button", 1), key("Escape")] })))

  it.live("onDismiss reports Escape and outside presses", () =>
    behaviorParity(popover({
      // Mantine calls onChange(false) and onDismiss for one event; the port
      // sends only onDismiss (one event, one message: Popover.ts' header).
      // The port's onDismiss is the close request here, logged as Mantine's
      // onChange(false).
      mantineProps: () => ({ onDismiss: () => {} }),
      portProps: (set) => ({ onDismiss: set("opened")(false) }),
      steps: [target(), pressOutside(), target(), focus("button", 1), key("Escape"), target(), target()]
    })))

  it.live("onOpen and onClose", () =>
    behaviorParity(popover({
      mantineProps: (set) => ({ onOpen: () => set("event")("open"), onClose: () => set("event")("close") }),
      portProps: (set) => ({ onOpen: set("event")("open"), onClose: set("event")("close") }),
      steps: [target(), target(), target(), pressOutside()]
    })))

  it.live("trapFocus: focus moves in and Tab cycles inside", () =>
    behaviorParity(popover({ props: { trapFocus: true }, steps: [target(), key("Tab"), key("Tab"), key("Tab", { shiftKey: true })] })))

  it.live("trapFocus: data-autofocus takes the initial focus", () =>
    behaviorParity(popover({ props: { trapFocus: true }, dropdown: "autofocus", steps: [target()] })))

  it.live("trapFocus with an input", () =>
    behaviorParity(popover({ props: { trapFocus: true }, dropdown: "input", steps: [target(), key("Escape")] })))

  it.live("trapFocus with nothing focusable focuses the dropdown", () =>
    behaviorParity(popover({ props: { trapFocus: true }, dropdown: "text", steps: [target(), key("Escape")] })))

  it.live("returnFocus: focus goes back to the target", () =>
    behaviorParity(popover({
      props: { trapFocus: true, returnFocus: true },
      steps: [target(), wait(20), target(), wait(20), target(), pressOutside(), wait(20)]
    })))

  it.live("returnFocus: false leaves focus where it was", () =>
    behaviorParity(popover({ props: { returnFocus: false }, steps: [target(), focus("button", 1), target(), wait(20)] })))

  it.live("disabled: the target does nothing", () =>
    behaviorParity(popover({ props: { disabled: true }, steps: [target(), key("Enter")] })))

  it.live("keepMounted: the dropdown stays, hidden", () =>
    behaviorParity(popover({ props: { keepMounted: true }, steps: [target(), target()] })))

  it.live("withOverlay: the overlay shows while open", () =>
    behaviorParity(popover({ props: { withOverlay: true }, steps: [target(), target()] })))

  it.live("Enter and Space on the target toggle it", () =>
    behaviorParity(popover({ steps: [focus("[aria-haspopup]"), key("Enter"), key(" "), key("Enter")] })))

  it.live("withRoles: false", () =>
    behaviorParity(popover({
      props: { withRoles: false },
      // The kit writes its own ARIA and role on the trigger and the dropdown, which `withRoles: false`
      // can't remove (Popover.ts' header): only the rest is compared.
      keep: [],
      project: { ...popoverProjection, ignore: ["role", "tabindex"] },
      steps: [click("button"), click("button")]
    })))

  it.live("onEnterTransitionEnd and onExitTransitionEnd", () =>
    behaviorParity(popover({
      mantineProps: (set) => ({
        onEnterTransitionEnd: () => set("transition")("entered"),
        onExitTransitionEnd: () => set("transition")("exited")
      }),
      portProps: (set) => ({
        onEnterTransitionEnd: set("transition")("entered"),
        onExitTransitionEnd: set("transition")("exited")
      }),
      steps: [target(), target()]
    })))
})

describe("Popover.ContextMenu behavior", () => {
  const contextMenu = (props: Props, steps: Scenario["steps"]): Scenario => ({
    initial: { opened: false },
    mantine: (_s, set) =>
      m(
        MPopover,
        { ...props, onChange: set("opened") },
        m(MPopover.ContextMenu, null, m("div", { className: "area", "data-area": true }, "Right click here")),
        m(MPopover.Dropdown, null, m("button", null, "Action"))
      ),
    port: (M, h, s, set) =>
      M.Popover(h, {
        ...(props as any),
        opened: s.opened as boolean,
        onChange: set("opened"),
        children: (p) => [
          PopoverContextMenu(p, h.div.class("area").attr("data-area", "true").children("Right click here")),
          PopoverDropdown(p).children(h.button.children("Action"))
        ]
      }),
    steps,
    project: popoverProjection,
    keep: ARIA_STATES
  })
  const rightClick = fire("right click", "[data-area]", () =>
    new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 40, clientY: 50 }))

  it.live("a right click opens it, a press outside closes it", () =>
    behaviorParity(contextMenu({}, [rightClick, rightClick, pressOutside(), rightClick, key("Escape", { focus: "button" })])))

  it.live("disabled: a right click does nothing", () => behaviorParity(contextMenu({ disabled: true }, [rightClick])))
})
