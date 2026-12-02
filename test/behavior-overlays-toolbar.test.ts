// @vitest-environment happy-dom
import { Toolbar as MToolbar } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Toolbar, ToolbarDivider, ToolbarToggle, ToolbarToggleGroup, ToolbarToggleItem } from "../src/components/Toolbar.ts"
import { ARIA_STATES, behaviorParity, click, focus, key, type Scenario } from "./behavior.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

/**
 * Bold and italic toggles, a divider, and an alignment group (`single`) or
 * a marks group (`multiple`), with `disabled` per toggle.
 */
const toolbar = (
  props: Props,
  steps: Scenario["steps"],
  options: { readonly type?: "single" | "multiple"; readonly disabledItalic?: boolean; readonly disabledGroup?: boolean } = {}
): Scenario => {
  const type = options.type ?? "single"
  return {
    initial: { bold: false, italic: false, group: type === "single" ? null : [] },
    mantine: (s, set) =>
      m(
        MToolbar,
        { "aria-label": "Formatting", ...props },
        m(MToolbar.Toggle, { className: "bold", active: s.bold, onClick: () => set("bold")(!s.bold) }, "B"),
        m(MToolbar.Toggle, { className: "italic", active: s.italic, disabled: options.disabledItalic, onClick: () => set("italic")(!s.italic) }, "I"),
        m(MToolbar.Divider),
        m(
          MToolbar.ToggleGroup,
          { type, value: s.group, onChange: set("group"), disabled: options.disabledGroup },
          m(MToolbar.ToggleItem, { value: "left", className: "left" }, "Left"),
          m(MToolbar.ToggleItem, { value: "right", className: "right" }, "Right")
        )
      ),
    port: (M, h, s, set) => {
      const group = type === "single"
        ? { type: "single" as const, value: s.group as string | null, onChange: set("group") }
        : { type: "multiple" as const, value: s.group as ReadonlyArray<string>, onChange: set("group") }
      return Toolbar(h, {
        theme: (M as any).theme,
        "aria-label": "Formatting",
        ...(props as any),
        items: [
          { value: "bold" },
          { value: "italic", disabled: options.disabledItalic === true },
          { value: "left", group: "align" },
          { value: "right", group: "align" }
        ],
        groups: [{ value: "align", disabled: options.disabledGroup === true }],
        children: (toolbar) => [
          ToolbarToggle(h, { toolbar, value: "bold", className: "bold", active: s.bold as boolean, onPress: set("bold")(!s.bold) }).children("B"),
          ToolbarToggle(h, { toolbar, value: "italic", className: "italic", active: s.italic as boolean, onPress: set("italic")(!s.italic) })
            .children("I"),
          ToolbarDivider(h, { toolbar }),
          ToolbarToggleGroup(h, { toolbar, group }).children(
            ToolbarToggleItem(h, { toolbar, group, value: "left", className: "left" }).children("Left"),
            ToolbarToggleItem(h, { toolbar, group, value: "right", className: "right" }).children("Right")
          )
        ]
      })
    },
    steps,
    keep: ARIA_STATES
  }
}

describe("Toolbar behavior", () => {
  it.live("presses toggle, the single group picks and unpicks", () =>
    behaviorParity(toolbar({}, [click(".bold"), click(".italic"), click(".left"), click(".right"), click(".right"), click(".bold")])))

  it.live("a multiple group adds and removes", () =>
    behaviorParity(toolbar({}, [click(".left"), click(".right"), click(".left")], { type: "multiple" })))

  it.live("arrows move the tab stop, wrapping by default; Home and End", () =>
    behaviorParity(toolbar({}, [
      focus(".bold"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("Home"),
      key("End")
    ])))

  it.live("loop: false stops at the ends", () =>
    behaviorParity(toolbar({ loop: false }, [focus(".bold"), key("ArrowLeft"), key("End"), key("ArrowRight")])))

  it.live("vertical: Up and Down", () =>
    behaviorParity(toolbar({ orientation: "vertical" }, [focus(".bold"), key("ArrowDown"), key("ArrowRight"), key("ArrowUp"), key("ArrowUp")])))

  it.live("Space and Enter press the focused toggle", () =>
    behaviorParity(toolbar({}, [focus(".bold"), key(" "), key("ArrowRight"), key("Enter")])))

  it.live("a disabled toggle is skipped and ignores presses", () =>
    behaviorParity(toolbar({}, [click(".italic"), focus(".bold"), key("ArrowRight"), key("ArrowLeft")], { disabledItalic: true })))

  it.live("a disabled group is skipped", () =>
    behaviorParity(toolbar({}, [click(".left"), focus(".italic"), key("ArrowRight"), key("End")], { disabledGroup: true })))

  it.live("the last focused toggle keeps the tab stop", () =>
    behaviorParity(toolbar({}, [click(".right"), focus(".right"), key("ArrowLeft")])))
})
