// @vitest-environment happy-dom
/**
 * Behavior parity of Cascader (see `test/behavior.ts`). Both sides report
 * `value` (onChange's path), `clear` (onClear), `search` (onSearchChange,
 * changes only) and `opened` (Mantine's open/close notifications; the port's
 * requests).
 */
import { Cascader as MCascader } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickOutside, clickText, focus, hover, key, type State, type Step, type, unhover } from "./behavior.ts"
import { mantineOpened, NOT_READONLY, pickOption, pressInTwo, space } from "./behaviorCombobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import type { ProjectOptions } from "./overlayParity.ts"
import { m } from "./parity.ts"

const data = [
  {
    value: "fr",
    label: "France",
    children: [
      { value: "paris", label: "Paris", children: [{ value: "louvre", label: "Louvre" }, { value: "orsay", label: "Orsay" }] },
      { value: "lyon", label: "Lyon", disabled: true },
      { value: "nice", label: "Nice" }
    ]
  },
  { value: "de", label: "Germany", children: [{ value: "berlin", label: "Berlin" }] },
  { value: "it", label: "Italy" }
]

// The kit writes `role="combobox"` on the input (Mantine's Cascader target
// has none), as `test/cascader.test.ts`, and `aria-selected` on the flat
// list's options (Mantine's bare `Combobox.Option` writes none): kit-owned ARIA.
const cascaderParity: ProjectOptions = {
  ...comboboxParity,
  ignoreWhere: (node, attr) =>
    node.tag === "button"
      ? false
      : (comboboxParity.ignoreWhere?.(node, attr) ?? false) ||
        (attr === "role" && node.tag === "input") ||
        (attr === "aria-selected" && node.attrs["data-combobox-option"] !== undefined)
}
// The kit's input always has `aria-expanded` and `aria-controls`; Mantine's
// Cascader target has none (no `withExpandedAttribute`).
const STATES = ARIA_STATES.filter((name) => name !== "aria-expanded")

const cascader = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly value?: ReadonlyArray<string> | null; readonly search?: string; readonly keep?: ReadonlyArray<string> } = {}
) => {
  const initial: State = { value: options.value ?? null, opened: false, search: options.search ?? "" }
  const opened = mantineOpened()
  const searchable = props.searchable === true
  // Changes only, against the last reported search: Escape in the search
  // reaches Mantine's `handleKeyDown` and its target's key handler in one
  // event, and each closes, so `onDropdownClose` empties the search twice.
  let lastSearch = initial.search as string
  const mantineSearch = (set: (key: string) => (v: unknown) => unknown) => (v: string) => {
    if (v === lastSearch) return undefined
    lastSearch = v
    return set("search")(v)
  }
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MCascader, {
        data,
        ...props,
        value: s.value,
        onChange: set("value"),
        onClear: () => set("clear")(true),
        ...(searchable ? { searchValue: s.search, onSearchChange: mantineSearch(set) } : {}),
        dropdownOpened: s.opened,
        onDropdownOpen: opened.open(set),
        onDropdownClose: opened.close(set),
        comboboxProps: { withinPortal: false }
      }),
    port: (M, h, s, set) =>
      M.Cascader(h, {
        data,
        ...(props as any),
        value: s.value as any,
        onChange: set("value"),
        onClear: set("clear")(true),
        ...(searchable ? { searchValue: s.search as string, onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)) } : {}),
        dropdownOpened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        comboboxProps: { withinPortal: false }
      }),
    steps,
    project: cascaderParity,
    keep: options.keep ?? STATES
  })
}

const input = ".mantine-Cascader-input"
const option = ".mantine-Cascader-columnOption"
const pick = (label: string) => clickText(label, option)
const enter = (label: string) => hover(`${option}[id$="-${label}"]`)

describe("Cascader behavior", () => {
  describe("columns, mouse", () => {
    it.live("a press toggles", () => cascader({ label: "P" }, [click(input), click(input)]))
    it.live("a parent press opens its column on its first enabled child", () => cascader({ label: "P" }, [click(input), pick("France"), pick("Paris")]))
    it.live("a leaf press asks for the path and stays open (allowDeselect)", () =>
      cascader({ label: "P" }, [click(input), pick("France"), pick("Nice")]))
    it.live("a leaf press on the picked path deselects it", () => cascader({ label: "P" }, [click(input), pick("Italy")], { value: ["it"] }))
    it.live("allowDeselect false: a leaf press closes", () => cascader({ label: "P", allowDeselect: false }, [click(input), pick("Italy"), click(input), pick("Italy")]))
    it.live("closeOnSelect", () => cascader({ label: "P", closeOnSelect: true }, [click(input), pick("Germany"), pick("Berlin")]))
    it.live("a disabled option does nothing", () => cascader({ label: "P" }, [click(input), pick("France"), pick("Lyon")]))
    it.live("changeOnSelect: a parent press asks for it too", () =>
      cascader({ label: "P", changeOnSelect: true }, [click(input), pick("France"), pick("Paris")]))
    it.live("changeOnSelect, closeOnSelect: a parent press closes", () =>
      cascader({ label: "P", changeOnSelect: true, closeOnSelect: true }, [click(input), pick("Germany")]))
    it.live("opening shows the picked path", () => cascader({ label: "P" }, [click(input)], { value: ["fr", "paris", "orsay"] }))
    it.live("a press outside closes", () => cascader({ label: "P" }, [click(input), pick("France"), clickOutside()]))
    it.live("hovering a parent doesn't expand it (expandTrigger click)", () => cascader({ label: "P" }, [click(input), enter("de")]))
    it.live("disabled", () => cascader({ label: "P", disabled: true }, [click(input), key("ArrowDown")], { value: ["it"] }))
    it.live("readOnly", () => cascader({ label: "P", readOnly: true }, [click(input), key("ArrowDown")], { value: ["it"], keep: NOT_READONLY.filter((n) => STATES.includes(n)) }))
  })

  describe("columns, hover", () => {
    const hv = { label: "P", expandTrigger: "hover", safeAreaPolygon: false }
    it.live("hovering a parent expands it", () => cascader(hv, [click(input), enter("fr"), enter("paris")]))
    it.live("hovering a leaf makes it the active path", () => cascader(hv, [click(input), enter("fr"), enter("nice"), enter("de")]))
    it.live("leaving the columns goes back to the value", () =>
      cascader(hv, [click(input), enter("de"), unhover(".mantine-Cascader-columnsList")], { value: ["fr", "nice"] }))
    it.live("a press still picks", () => cascader(hv, [click(input), enter("de"), pick("Berlin")]))
  })

  describe("columns, keyboard", () => {
    it.live("ArrowDown opens on the first root option; arrows walk, skip disabled", () =>
      cascader({ label: "P" }, [focus(input), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowUp")]))
    it.live("ArrowUp opens on the last root option", () => cascader({ label: "P" }, [focus(input), key("ArrowUp"), key("ArrowUp")]))
    it.live("ArrowRight expands, ArrowLeft collapses", () =>
      cascader({ label: "P" }, [focus(input), key("ArrowDown"), key("ArrowRight"), key("ArrowDown"), key("ArrowLeft"), key("ArrowLeft")]))
    it.live("Enter on a parent expands it; on a leaf picks", () =>
      cascader({ label: "P" }, [focus(input), key("ArrowDown"), key("Enter"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("Enter, Space and ArrowRight open", () =>
      cascader({ label: "P" }, [focus(input), key("Enter"), key("Escape"), space, key("Escape"), key("ArrowRight")]))
    it.live("opening with a value keeps its path", () => cascader({ label: "P" }, [focus(input), key("ArrowDown"), key("ArrowDown")], { value: ["fr", "paris", "louvre"] }))
    it.live("Escape closes", () => cascader({ label: "P" }, [focus(input), key("ArrowDown"), key("Escape")]))
    it.live("Tab closes", () => cascader({ label: "P" }, [focus(input), key("ArrowDown"), key("Tab")]))
    it.live("changeOnSelect: Enter on a parent asks for it", () =>
      cascader({ label: "P", changeOnSelect: true }, [focus(input), key("ArrowDown"), key("Enter")]))
    it.live("allowDeselect false: Enter on a leaf closes", () =>
      cascader({ label: "P", allowDeselect: false }, [focus(input), key("ArrowUp"), key("Enter")]))
    it.live("a press on the input ends keyboard mode", () =>
      cascader({ label: "P" }, [focus(input), key("ArrowDown"), click(input), click(input)]))
    it.live("ArrowUp at the top and ArrowLeft at the root stay", () =>
      cascader({ label: "P" }, [focus(input), key("ArrowDown"), key("ArrowUp"), key("ArrowLeft"), key("ArrowRight"), key("ArrowRight")]))
    it.live("a mouse move ends keyboard mode", () =>
      cascader({ label: "P" }, [focus(input), key("ArrowDown"), hover(".mantine-Cascader-columnsList")]))
  })

  describe("columns past maxDisplayedLevels", () => {
    const deep = [
      { value: "a", label: "A", children: [{ value: "b", label: "B", children: [{ value: "c", label: "C", children: [{ value: "d", label: "D" }] }] }] }
    ]
    const d = { label: "P", data: deep, maxDisplayedLevels: 2 }
    it.live("the overflow controls move the window", () =>
      cascader(d, [click(input), click("[data-position=start]"), click("[data-position=start]"), click("[data-position=end]")], { value: ["a", "b", "c", "d"] }))
    it.live("the keyboard moves the window with the active path", () =>
      cascader(d, [focus(input), key("ArrowDown"), key("ArrowRight"), key("ArrowRight"), key("ArrowLeft"), key("ArrowLeft")]))
  })

  describe("flat list", () => {
    const f = { label: "P", withColumns: false }
    it.live("a press opens; picking a path asks for it", () => cascader(f, [click(input), pickOption("France / Paris / Orsay")]))
    it.live("picking the picked path deselects it", () => cascader(f, [click(input), pickOption("Italy")], { value: ["it"] }))
    it.live("arrows walk, skip disabled; Enter picks", () =>
      cascader(f, [focus(input), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("allowDeselect false closes on a pick", () => cascader({ ...f, allowDeselect: false }, [click(input), pickOption("Italy")]))
    it.live("ArrowDown opens on the picked path", () => cascader(f, [focus(input), key("ArrowDown"), key("ArrowDown"), key("Enter")], { value: ["de", "berlin"] }))
    it.live("Escape closes", () => cascader(f, [focus(input), key("ArrowDown"), key("Escape")]))
    it.live("changeOnSelect lists the parents", () => cascader({ ...f, changeOnSelect: true }, [click(input), pickOption("France")]))
  })

  describe("searchable", () => {
    const s = { label: "P", searchable: true }
    it.live("focus opens", () => cascader(s, [focus(input)]))
    it.live("typing lists the matching paths", () => cascader(s, [focus(input), type("o"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("a pick puts its labels in the search", () => cascader(s, [focus(input), type("ber"), pickOption("Germany / Berlin")]))
    it.live("blur closes and puts the value's labels back", () => cascader(s, [focus(input), type("x"), blur()], { value: ["it"], search: "Italy" }))
    it.live("nothing found", () => cascader({ ...s, nothingFoundMessage: "None" }, [focus(input), type("zz")]))
    it.live("Escape closes", () => cascader(s, [focus(input), type("par"), key("Escape")]))
    it.live("openOnFocus false: a press opens", () => cascader({ ...s, openOnFocus: false }, [focus(input), click(input)]))
  })

  describe("clearable", () => {
    it.live("onClear, null, focus", () => cascader({ label: "P", clearable: true }, [click(".mantine-InputClearButton-root")], { value: ["it"] }))
    it.live("searchable: the search empties too", () =>
      cascader({ label: "P", clearable: true, searchable: true }, [click(".mantine-InputClearButton-root")], { value: ["it"], search: "Italy" }))
    it.live("open: the press closes, the click clears", () =>
      cascader({ label: "P", clearable: true }, [click(input), ...pressInTwo(".mantine-InputClearButton-root")], { value: ["it"] }))
  })
})
