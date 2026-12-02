// @vitest-environment happy-dom
/**
 * Behavior parity of TreeSelect (see `test/behavior.ts`). Both sides report
 * `value` (onChange), `expanded` (onExpandedChange), `remove` (onRemove),
 * `clear` (onClear), `search` (onSearchChange, changes only) and `opened`
 * (Mantine's open/close notifications; the port's requests).
 */
import { TreeSelect as MTreeSelect } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickOutside, focus, hover, key, type State, type Step, type } from "./behavior.ts"
import { mantineOpened, MULTIPLE_STATES, NOT_READONLY, pickOption, pillsParity, pressInTwo, space } from "./behaviorCombobox.ts"
import type { ProjectOptions } from "./overlayParity.ts"
import { m } from "./parity.ts"

const data = [
  {
    value: "fruits",
    label: "Fruits",
    children: [
      { value: "apple", label: "Apple" },
      { value: "citrus", label: "Citrus", children: [{ value: "lemon", label: "Lemon" }, { value: "orange", label: "Orange" }] }
    ]
  },
  { value: "veg", label: "Vegetables", children: [{ value: "carrot", label: "Carrot" }] },
  { value: "bread", label: "Bread", nodeProps: { disabled: true } }
]
const allExpanded = ["fruits", "citrus", "veg"]

// Mantine's TreeSelect target has no `role="combobox"` (no
// `withExpandedAttribute`); the kit's input does, with `aria-expanded`.
const treeParity: ProjectOptions = { ...pillsParity, ignoreRoles: ["status", "combobox"] }
const STATES = ARIA_STATES.filter((name) => name !== "aria-expanded")

const tree = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: {
    readonly value?: string | ReadonlyArray<string> | null
    readonly expanded?: ReadonlyArray<string>
    readonly search?: string
    readonly keep?: ReadonlyArray<string>
  } = {}
) => {
  const multi = props.mode === "multiple" || props.mode === "checkbox"
  const initial: State = { value: options.value ?? (multi ? [] : null), expanded: options.expanded ?? [], opened: false, search: options.search ?? "" }
  const opened = mantineOpened()
  const searchable = props.searchable === true
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MTreeSelect, {
        data,
        ...props,
        value: s.value,
        onChange: set("value"),
        expandedValues: s.expanded,
        onExpandedChange: set("expanded"),
        onRemove: set("remove"),
        onClear: () => set("clear")(true),
        ...(searchable ? { searchValue: s.search, onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)) } : {}),
        dropdownOpened: s.opened,
        onDropdownOpen: opened.open(set),
        onDropdownClose: opened.close(set),
        comboboxProps: { withinPortal: false }
      }),
    port: (M, h, s, set) =>
      M.TreeSelect(h, {
        data,
        ...(props as any),
        value: s.value as any,
        onChange: set("value"),
        expandedValues: s.expanded as ReadonlyArray<string>,
        onExpandedChange: set("expanded"),
        onRemove: set("remove"),
        onClear: set("clear")(true),
        ...(searchable ? { searchValue: s.search as string, onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)) } : {}),
        dropdownOpened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        comboboxProps: { withinPortal: false }
      }),
    steps,
    project: treeParity,
    keep: options.keep ?? (multi ? STATES.filter((name) => MULTIPLE_STATES.includes(name)) : STATES)
  })
}

const input = ".mantine-TreeSelect-input"
const field = ".mantine-TreeSelect-inputField"

describe("TreeSelect behavior", () => {
  describe("single", () => {
    it.live("a press toggles", () => tree({ label: "F" }, [click(input), click(input)]))
    it.live("picking a leaf asks for it and closes", () => tree({ label: "F" }, [click(input), pickOption("Apple")], { expanded: allExpanded }))
    it.live("picking the selected leaf deselects it", () => tree({ label: "F" }, [click(input), pickOption("Apple")], { value: "apple", expanded: allExpanded }))
    it.live("a parent is picked too", () => tree({ label: "F" }, [click(input), pickOption("Fruits")]))
    it.live("a disabled node can't be picked", () => tree({ label: "F" }, [click(input), pickOption("Bread")]))
    it.live("the chevron of an expanded parent asks to collapse", () =>
      tree({ label: "F" }, [click(input), click("[aria-label=Collapse]", 1)], { expanded: allExpanded }))
    it.live("ArrowRight on an expanded parent and on a leaf does nothing", () =>
      tree({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowRight"), key("ArrowDown"), key("ArrowRight"), key("Enter")], { expanded: allExpanded }))
    it.live("ArrowLeft on a top-level node does nothing", () =>
      tree({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowUp"), key("ArrowLeft"), key("Enter")]))
    it.live("the expand chevron asks to expand", () => tree({ label: "F" }, [click(input), click("[aria-label=Expand]", 0)]))
    it.live("expandOnClick: a press on a parent expands it, stays open", () =>
      tree({ label: "F", expandOnClick: true }, [click(input), pickOption("Fruits"), pickOption("Vegetables")]))
    it.live("arrows walk, skip disabled; Enter picks", () =>
      tree({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("Enter")], { expanded: allExpanded }))
    it.live("ArrowDown opens on the selected node", () =>
      tree({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowDown")], { value: "lemon", expanded: allExpanded }))
    it.live("Enter and Space toggle a non-searchable one", () => tree({ label: "F" }, [focus(input), key("Enter"), key("Enter"), space, space]))
    it.live("ArrowRight expands, ArrowLeft collapses", () =>
      tree({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowRight"), key("ArrowLeft")]))
    it.live("ArrowLeft on a child goes to its parent", () =>
      tree({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowLeft"), key("Enter")], { expanded: allExpanded }))
    it.live("expandOnClick: Enter on a parent expands it", () =>
      tree({ label: "F", expandOnClick: true }, [focus(input), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("Escape closes", () => tree({ label: "F" }, [focus(input), key("ArrowDown"), key("Escape")]))
    it.live("a press outside closes", () => tree({ label: "F" }, [click(input), clickOutside()]))
    it.live("hovering an option doesn't move the highlight", () =>
      tree({ label: "F" }, [click(input), key("ArrowDown"), hover("[data-combobox-option]", 1), key("Enter")]))
    it.live("disabled", () => tree({ label: "F", disabled: true }, [click(input), key("ArrowDown")]))
    it.live("readOnly", () => tree({ label: "F", readOnly: true }, [click(input), key("ArrowDown"), key("Enter")], { value: "veg", keep: NOT_READONLY.filter((n) => STATES.includes(n)) }))
    it.live("clearable: onClear, then null", () => tree({ label: "F", clearable: true }, [click(".mantine-InputClearButton-root")], { value: "veg" }))
  })

  describe("single, searchable", () => {
    const s = { label: "F", searchable: true }
    it.live("focus opens", () => tree(s, [focus(input)]))
    it.live("typing filters and expands the matches' parents", () => tree(s, [focus(input), type("lem"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("blur closes and empties the search", () => tree(s, [focus(input), type("x"), blur()]))
    it.live("Escape keeps the search", () => tree(s, [focus(input), type("ap"), key("Escape")]))
    it.live("a press doesn't close", () => tree(s, [click(input), click(input)]))
    it.live("blur puts the label back", () => tree(s, [focus(input), type("x"), blur()], { value: "carrot", search: "Carrot", expanded: allExpanded }))
    it.live("a pick puts its label in the search", () => tree(s, [focus(input), type("car"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("nothing found", () => tree({ ...s, nothingFoundMessage: "None" }, [focus(input), type("zz"), key("ArrowDown"), key("Enter")]))
    it.live("openOnFocus false: ArrowDown opens", () => tree({ ...s, openOnFocus: false }, [focus(input), key("ArrowDown"), key("ArrowDown")]))
    it.live("clearable: onClear, null and the empty search, focus", () =>
      tree({ ...s, clearable: true }, [click(".mantine-InputClearButton-root")], { value: "veg", search: "Vegetables" }))
  })

  describe("multiple", () => {
    const mm = { label: "F", mode: "multiple" }
    it.live("a press on the box toggles", () => tree(mm, [click(".mantine-TreeSelect-input"), click(".mantine-TreeSelect-input")]))
    it.live("picks toggle and keep it open (onRemove)", () =>
      tree(mm, [click(input), pickOption("Apple"), pickOption("Carrot"), pickOption("Apple")], { value: ["lemon"], expanded: allExpanded }))
    it.live("Space toggles", () => tree(mm, [focus(field), space, space]))
    it.live("Backspace removes the last value", () => tree(mm, [focus(field), key("Backspace")], { value: ["apple", "carrot"] }))
    it.live("a pill's remove button", () => tree(mm, [click(".mantine-Pill-remove", 0)], { value: ["apple", "carrot"] }))
    it.live("Tab closes", () => tree(mm, [focus(field), key("ArrowDown"), key("Tab")]))
    it.live("expandOnClick: a parent press expands only", () => tree({ ...mm, expandOnClick: true }, [click(input), pickOption("Vegetables")]))
    it.live("a press outside closes", () => tree(mm, [click(input), clickOutside()]))
    it.live("searchable: typing filters, a pick empties the search", () =>
      tree({ ...mm, searchable: true }, [focus(field), type("ora"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("searchable, clearSearchOnChange false: a pick keeps it", () =>
      tree({ ...mm, searchable: true, clearSearchOnChange: false }, [focus(field), type("car"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("searchable: blur empties the search", () => tree({ ...mm, searchable: true }, [focus(field), type("x"), blur()]))
    it.live("maxValues", () => tree({ ...mm, maxValues: 1 }, [click(input), pickOption("Carrot")], { value: ["apple"], expanded: allExpanded }))
    it.live("clearable: the press closes, the click clears", () =>
      tree({ ...mm, clearable: true }, [click(input), ...pressInTwo(".mantine-InputClearButton-root")], { value: ["apple"] }))
  })

  describe("checkbox", () => {
    const c = { label: "F", mode: "checkbox" }
    it.live("checking a parent checks its leaves", () => tree(c, [click(input), pickOption("Citrus")], { expanded: allExpanded }))
    it.live("unchecking a leaf of a checked parent", () => tree(c, [click(input), pickOption("Lemon")], { value: ["citrus"], expanded: allExpanded }))
    it.live("expandOnClick checks and expands", () => tree({ ...c, expandOnClick: true }, [click(input), pickOption("Vegetables")]))
    it.live("checkStrictly checks only the node", () => tree({ ...c, checkStrictly: true }, [click(input), pickOption("Citrus"), pickOption("Lemon")], { expanded: allExpanded }))
    it.live("checkedStrategy parent", () => tree({ ...c, checkedStrategy: "parent" }, [click(input), pickOption("Lemon"), pickOption("Orange")], { expanded: allExpanded }))
    it.live("checkedStrategy all", () => tree({ ...c, checkedStrategy: "all" }, [click(input), pickOption("Citrus")], { expanded: allExpanded }))
    it.live("a pill's remove button unchecks its leaves", () => tree({ ...c, checkedStrategy: "parent" }, [click(".mantine-Pill-remove", 0)], { value: ["citrus", "carrot"] }))
    it.live("keyboard", () => tree(c, [focus(field), key("ArrowDown"), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter")], { expanded: allExpanded }))
  })
})
