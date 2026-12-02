// @vitest-environment happy-dom
/**
 * Behavior parity of MultiSelect (see `test/behavior.ts`). Both sides report
 * `value` (onChange), `submit` (onOptionSubmit), `remove` (onRemove),
 * `clear` (onClear), `max` (onMaxValues), `search` (onSearchChange, changes
 * only: Mantine's handlers re-report an unchanged search) and `opened`
 * (Mantine's open/close notifications; the port's requests).
 */
import { MultiSelect as MMultiSelect } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { behaviorParity, blur, click, clickOutside, fill, focus, hover, key, type State, type Step, type } from "./behavior.ts"
import { mantineOpened, MULTIPLE_STATES, pressInTwo, NOT_READONLY, pickOption, pillsParity, space } from "./behaviorCombobox.ts"
import { m } from "./parity.ts"

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }, "Vue"]

const multi = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly value?: ReadonlyArray<string>; readonly keep?: ReadonlyArray<string> } = {}
) => {
  const initial: State = { value: options.value ?? [], opened: false, search: "" }
  const opened = mantineOpened()
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MMultiSelect, {
        data,
        ...props,
        value: s.value,
        onChange: set("value"),
        onOptionSubmit: set("submit"),
        onRemove: set("remove"),
        onClear: () => set("clear")(true),
        onMaxValues: () => set("max")(true),
        searchValue: s.search,
        onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)),
        onDropdownOpen: opened.open(set),
        onDropdownClose: opened.close(set)
      }),
    port: (M, h, s, set) =>
      M.MultiSelect(h, {
        data,
        ...(props as any),
        value: s.value as ReadonlyArray<string>,
        onChange: set("value"),
        onOptionSubmit: set("submit"),
        onRemove: set("remove"),
        onClear: set("clear")(true),
        onMaxValues: set("max")(true),
        searchValue: s.search as string,
        onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)),
        dropdownOpened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        comboboxProps: { withinPortal: false, ...(props.comboboxProps as object) }
      }),
    steps,
    project: pillsParity,
    keep: options.keep ?? MULTIPLE_STATES
  })
}

const field = ".mantine-MultiSelect-inputField"
const box = ".mantine-MultiSelect-input"
const clearButton = ".mantine-InputClearButton-root"

describe("MultiSelect behavior", () => {
  describe("mouse", () => {
    it.live("a press on the box opens, a second closes", () => multi({ label: "F" }, [click(box), click(box)]))
    it.live("a press on the field toggles too", () => multi({ label: "F", placeholder: "Pick" }, [click(field), click(field)]))
    it.live("picking adds and keeps it open", () => multi({ label: "F" }, [click(box), pickOption("Svelte"), pickOption("React")]))
    it.live("picking a picked option removes it (onRemove)", () =>
      multi({ label: "F" }, [click(box), pickOption("Svelte")], { value: ["React", "Svelte"] }))
    it.live("a disabled option can't be picked", () => multi({ label: "F" }, [click(box), pickOption("Backbone")]))
    it.live("a press outside closes", () => multi({ label: "F" }, [click(box), clickOutside()]))
    it.live("maxValues: a pick past the max sends onMaxValues", () =>
      multi({ label: "F", maxValues: 1 }, [click(box), pickOption("Svelte")], { value: ["React"] }))
    it.live("maxValues: unpicking still works", () =>
      multi({ label: "F", maxValues: 1 }, [click(box), pickOption("React")], { value: ["React"] }))
    it.live("hidePickedOptions", () =>
      multi({ label: "F", hidePickedOptions: true }, [click(box), pickOption("Svelte"), key("ArrowDown"), key("Enter")], { value: ["React"] }))
    it.live("a pill's remove button", () =>
      multi({ label: "F" }, [click(".mantine-Pill-remove", 1)], { value: ["React", "Svelte", "Vue"] }))
    it.live("disabled", () => multi({ label: "F", disabled: true }, [click(box), key("ArrowDown", { focus: field })], { value: ["React"] }))
    it.live("readOnly: no pill remove buttons, no opening", () =>
      multi({ label: "F", readOnly: true }, [click(box), key("ArrowDown"), key("Backspace")], { value: ["React"], keep: NOT_READONLY.filter((name) => name !== "aria-multiselectable") }))
    it.live("a press on a pill's label opens", () => multi({ label: "F" }, [click(".mantine-Pill-label")], { value: ["React"] }))
    it.live("a disabled value's pill has no remove button", () =>
      multi({ label: "F" }, [click(".mantine-Pill-remove")], { value: ["old", "Vue"] }))
    it.live("hovering an option doesn't move the highlight", () =>
      multi({ label: "F" }, [click(box), key("ArrowDown"), hover("[data-combobox-option]", 2), key("Enter")]))
    it.live("resetSelectionOnOptionHover", () =>
      multi({ label: "F", comboboxProps: { resetSelectionOnOptionHover: true } }, [click(box), key("ArrowDown"), hover("[data-combobox-option]", 2)]))
  })

  describe("keyboard", () => {
    it.live("ArrowDown opens on the first option, arrows walk, Enter toggles, stays open", () =>
      multi({ label: "F" }, [focus(field), key("ArrowDown"), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("ArrowDown opens on the first checked option", () =>
      multi({ label: "F" }, [focus(field), key("ArrowDown"), key("ArrowDown")], { value: ["effect", "Vue"] }))
    it.live("ArrowUp walks back and loops past disabled", () =>
      multi({ label: "F" }, [focus(field), key("ArrowUp"), key("ArrowUp"), key("ArrowUp"), key("ArrowUp")]))
    it.live("Enter on a closed MultiSelect does nothing", () => multi({ label: "F" }, [focus(field), key("Enter")]))
    it.live("Space toggles a non-searchable MultiSelect", () => multi({ label: "F" }, [focus(field), space, space]))
    it.live("Escape closes", () => multi({ label: "F" }, [focus(field), key("ArrowDown"), key("Escape")]))
    it.live("Backspace removes the last value (onRemove, onChange)", () =>
      multi({ label: "F" }, [focus(field), key("Backspace"), key("Backspace")], { value: ["React", "Svelte"] }))
    it.live("Backspace keeps a disabled last value", () =>
      multi({ label: "F" }, [focus(field), key("Backspace")], { value: ["React", "old"] }))
    it.live("Tab closes", () => multi({ label: "F" }, [focus(field), key("ArrowDown"), key("Tab")]))
    it.live("Enter on a picked option unpicks it (onChange, then onRemove)", () =>
      multi({ label: "F" }, [focus(field), key("ArrowDown"), key("Enter")], { value: ["React", "Vue"] }))
    it.live("maxValues by keyboard", () =>
      multi({ label: "F", maxValues: 2 }, [focus(field), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("groups", () =>
      multi({ label: "F", data: [{ group: "One", items: ["a", "b"] }, { group: "Two", items: ["c"] }] }, [
        focus(field),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("Enter"),
        key("ArrowDown"),
        key("Enter")
      ]))
    it.live("selectFirstOptionOnDropdownOpen", () =>
      multi({ label: "F", selectFirstOptionOnDropdownOpen: true }, [click(box), key("Enter")]))
  })

  describe("searchable", () => {
    const s = { label: "F", searchable: true }
    it.live("focus opens", () => multi(s, [focus(field)]))
    it.live("openOnFocus false", () => multi({ ...s, openOnFocus: false }, [focus(field), click(box)]))
    it.live("typing filters; a pick clears the search (clearSearchOnChange)", () =>
      multi(s, [focus(field), type("e"), key("ArrowDown"), key("Enter")]))
    it.live("clearSearchOnChange false keeps the search", () =>
      multi({ ...s, clearSearchOnChange: false }, [focus(field), type("e"), key("ArrowDown"), key("Enter"), key("ArrowDown")]))
    it.live("selectFirstOptionOnChange", () => multi({ ...s, selectFirstOptionOnChange: true }, [focus(field), type("sv"), key("Enter")]))
    it.live("blur empties the search and closes", () => multi(s, [focus(field), type("sv"), blur()]))
    it.live("Backspace edits the search before removing values", () =>
      multi(s, [focus(field), type("a"), key("Backspace"), key("Backspace")], { value: ["React"] }))
    // One key per step: the kit reads the search of the last render, which a
    // browser has drawn between keystrokes. (A leading space in an empty,
    // open field is the kit's: it cancels Space there.)
    it.live("Space types into a searchable field", () => multi(s, [focus(field), type("a"), type(" "), type("b")]))
    it.live("autofill with an option's label picks it", () => multi(s, [fill(field, "Svelte")], { value: ["React"] }))
    it.live("hidePickedOptions and search", () =>
      multi({ ...s, hidePickedOptions: true }, [focus(field), type("e"), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("limit", () => multi({ ...s, limit: 2 }, [focus(field), type("e"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")]))
    it.live("nothing found", () => multi({ ...s, nothingFoundMessage: "Nothing" }, [focus(field), type("zz")]))
    it.live("Escape closes and keeps the search", () => multi(s, [focus(field), type("re"), key("Escape")]))
    it.live("a press on the box opens, doesn't close", () => multi(s, [click(box), click(box)]))
  })

  describe("clearable", () => {
    it.live("the clear button: onClear, then [] and the empty search", () =>
      multi({ label: "F", clearable: true }, [click(clearButton)], { value: ["React", "Vue"] }))
    it.live("searchable: the clear button empties the search", () =>
      // In two steps: the press closes (outside the box), the click clears.
      multi({ label: "F", clearable: true, searchable: true }, [focus(field), type("v"), ...pressInTwo(clearButton)], { value: ["React"] }))
  })
})
