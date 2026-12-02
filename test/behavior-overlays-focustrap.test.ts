// @vitest-environment happy-dom
import { FocusTrap as MFocusTrap } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { FocusTrap, FocusTrapInitialFocus } from "../src/components/FocusTrap.ts"
import { ARIA_STATES, behaviorParity, click, focus, key, type Scenario, wait } from "./behavior.ts"
import { m } from "./parity.ts"

type Content = "buttons" | "autofocus" | "initial" | "radios" | "none" | "focusable-root"

/** A toggle outside, and the trap around a box of controls. */
const trap = (content: Content, steps: Scenario["steps"], initial = { active: false }): Scenario => {
  const mantineContent = () =>
    content === "buttons"
      ? [m("button", { key: 1, className: "one" }, "One"), m("input", { key: 2, "aria-label": "Two" }), m("button", { key: 3, className: "three" }, "Three")]
      : content === "autofocus"
      ? [m("button", { key: 1, className: "one" }, "One"), m("button", { key: 2, className: "two", "data-autofocus": true }, "Two")]
      : content === "initial"
      ? [m(MFocusTrap.InitialFocus, { key: 0 }), m("button", { key: 1, className: "one" }, "One")]
      : content === "radios"
      ? [
        m("input", { key: 1, type: "radio", name: "g", "aria-label": "A", value: "a" }),
        m("input", { key: 2, type: "radio", name: "g", "aria-label": "B", value: "b", defaultChecked: true }),
        m("button", { key: 3, className: "after" }, "After")
      ]
      : content === "none"
      ? ["Text"]
      : ["Text"]
  const portContent = (h: any) =>
    content === "buttons"
      ? [h.button.class("one").children("One"), h.input.attr("aria-label", "Two"), h.button.class("three").children("Three")]
      : content === "autofocus"
      ? [h.button.class("one").children("One"), h.button.class("two").attr("data-autofocus", "true").children("Two")]
      : content === "initial"
      ? [FocusTrapInitialFocus(h), h.button.class("one").children("One")]
      : content === "radios"
      ? [
        h.input.attrs({ type: "radio", name: "g", "aria-label": "A", value: "a" }),
        h.input.attrs({ type: "radio", name: "g", "aria-label": "B", value: "b", checked: "" }),
        h.button.class("after").children("After")
      ]
      : ["Text"]
  const boxProps = content === "focusable-root" ? { tabIndex: -1 } : {}
  return {
    initial,
    mantine: (s, set) =>
      m(
        "div",
        { className: "page" },
        m("button", { className: "toggle", onClick: () => set("active")(!s.active) }, "Toggle"),
        m(MFocusTrap, { active: s.active }, m("div", { className: "box", ...boxProps }, ...mantineContent()))
      ),
    port: (_M, h, s, set) =>
      h.div.class("page").children(
        h.button.class("toggle").on("click", set("active")(!s.active)).children("Toggle"),
        FocusTrap(h, {
          active: s.active as boolean,
          children: (content === "focusable-root" ? h.div.attr("tabindex", "-1") : h.div).class("box").children(...portContent(h))
        })
      ),
    steps,
    keep: ARIA_STATES
  }
}

describe("FocusTrap behavior", () => {
  it.live("activating focuses the first tabbable, Tab and Shift+Tab stay inside", () =>
    behaviorParity(trap("buttons", [click(".toggle"), wait(30), key("Tab"), key("Tab"), key("Tab"), key("Tab", { shiftKey: true }), key("Tab", { shiftKey: true })])))

  it.live("data-autofocus takes the initial focus", () => behaviorParity(trap("autofocus", [click(".toggle"), wait(30)])))

  it.live("FocusTrap.InitialFocus takes the initial focus", () =>
    behaviorParity(trap("initial", [click(".toggle"), wait(30), key("Tab"), key("Tab")])))

  it.live("inactive: Tab leaves", () =>
    behaviorParity(trap("buttons", [focus(".one"), key("Tab"), key("Tab"), key("Tab")])))

  it.live("deactivating releases Tab", () =>
    behaviorParity(trap("buttons", [click(".toggle"), wait(30), click(".toggle"), wait(30), focus(".three"), key("Tab")])))

  it.live("radios: one stop for the group", () =>
    behaviorParity(trap("radios", [click(".toggle"), wait(30), key("Tab"), key("Tab"), key("Tab", { shiftKey: true })])))

  it.live("nothing focusable: focus stays", () => behaviorParity(trap("none", [click(".toggle"), wait(30), key("Tab")])))

  it.live("nothing focusable inside a focusable box: the box takes focus", () =>
    behaviorParity(trap("focusable-root", [click(".toggle"), wait(30), key("Tab")])))

  it.live("active from the first render", () =>
    behaviorParity({ ...trap("buttons", [wait(30), key("Tab")], { active: true }) }))
})
