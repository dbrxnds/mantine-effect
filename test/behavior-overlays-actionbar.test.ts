// @vitest-environment happy-dom
import { ActionBar as MActionBar } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ActionBarCloseButton, ActionBarDivider } from "../src/components/ActionBar.ts"
import { ARIA_STATES, behaviorParity, click, key, type Scenario, wait } from "./behavior.ts"
import { press } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

// Mantine renders the bar's Affix through `OptionalPortal`, which `env="test"` leaves in place, as
// the port's always is (ActionBar.ts' header).
const actionBar = (props: Props, steps: Scenario["steps"]): Scenario => ({
  initial: { opened: false, deleted: 0 },
  mantine: (s, set) =>
    m(
      "div",
      null,
      m("button", { className: "toggle", onClick: () => set("opened")(!s.opened) }, "Select"),
      m(
        MActionBar,
        { ...props, opened: s.opened, onClose: () => set("opened")(false) },
        "2 selected",
        m(MActionBar.Divider),
        m("button", { className: "delete", onClick: () => set("deleted")((s.deleted as number) + 1) }, "Delete"),
        m(MActionBar.CloseButton, { "aria-label": "Clear" })
      )
    ),
  port: (M, h, s, set) =>
    h.div.children(
      h.button.class("toggle").on("click", set("opened")(!s.opened)).children("Select"),
      M.ActionBar(h, {
        ...(props as any),
        opened: s.opened as boolean,
        onClose: set("opened")(false),
        children: (bar) => [
          "2 selected",
          ActionBarDivider(h, { actionBar: bar }),
          h.button.class("delete").on("click", set("deleted")((s.deleted as number) + 1)).children("Delete"),
          ActionBarCloseButton(h, { actionBar: bar, "aria-label": "Clear" })
        ]
      })
    ),
  steps,
  keep: ARIA_STATES
})

describe("ActionBar behavior", () => {
  it.live("the caller opens it, its actions work, the close button asks to close", () =>
    behaviorParity(actionBar({}, [click(".toggle"), wait(30), press(".delete"), press(".mantine-ActionBar-closeButton"), wait(30)])))

  it.live("Escape does nothing by default", () =>
    behaviorParity(actionBar({}, [click(".toggle"), wait(30), key("Escape", { focus: ".delete" }), wait(30)])))

  it.live("closeOnEscape: Escape asks to close", () =>
    behaviorParity(actionBar({ closeOnEscape: true }, [click(".toggle"), wait(30), key("Escape", { focus: ".delete" }), wait(30)])))

  it.live("closeOnEscape: Escape while closed does nothing", () =>
    behaviorParity(actionBar({ closeOnEscape: true }, [key("Escape", { focus: ".toggle" }), wait(30)])))

  it.live("keepMounted: hidden once closed", () =>
    behaviorParity(actionBar({ keepMounted: true }, [click(".toggle"), wait(30), click(".toggle"), wait(30)])))
})
