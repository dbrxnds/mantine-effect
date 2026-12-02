// @vitest-environment happy-dom
/**
 * Behavior parity of Select: the same presses and keys on Mantine's Select
 * and the port's, compared after every step (see `test/behavior.ts`).
 *
 * Both sides report through the same log: `value` (onChange), `submit`
 * (onOptionSubmit), `clear` (onClear) and `opened` (Mantine's
 * onDropdownOpen/onDropdownClose notifications; the port's open/close
 * requests, which the harness grants). The search text of a searchable
 * Select is Mantine's own state; the port's is put without logging, and the
 * input's live value is compared.
 */
import { Select as MSelect } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import {
  ARIA_STATES,
  behaviorParity,
  blur,
  click,
  clickOutside,
  clickText,
  fill,
  focus,
  hover,
  key,
  type State,
  type Step,
  type
} from "./behavior.ts"
import { mantineOpened, NOT_READONLY, space } from "./behaviorCombobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }, "Vue"]

const labelOf = (props: Record<string, unknown>, value: unknown): string => {
  const items = ((props.data ?? data) as ReadonlyArray<any>).flatMap((item) => typeof item === "object" && "group" in item ? item.items : [item])
  const found = items.find((item) => (typeof item === "string" ? item : item.value) === value)
  return found === undefined ? "" : typeof found === "string" ? found : found.label ?? found.value
}

const select = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly value?: string | null; readonly logSearch?: boolean; readonly keep?: ReadonlyArray<string> } = {}
) => {
  const value = options.value ?? null
  const initial: State = { value, opened: false, search: labelOf(props, value) }
  const opened = mantineOpened()
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MSelect, {
        data,
        ...props,
        value: s.value,
        onChange: set("value"),
        onOptionSubmit: set("submit"),
        onClear: () => set("clear")(true),
        onDropdownOpen: opened.open(set),
        onDropdownClose: opened.close(set),
        ...(options.logSearch ? { onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)) } : {})
      }),
    port: (M, h, s, set, put) =>
      M.Select(h, {
        data,
        ...(props as any),
        value: s.value as string | null,
        onChange: set("value"),
        onOptionSubmit: set("submit"),
        onClear: set("clear")(true),
        dropdownOpened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        searchValue: s.search as string,
        // Mantine's effects re-report an unchanged search; both sides log changes only.
        onSearchChange: (v: string) => options.logSearch ? (v === s.search ? undefined : set("search")(v)) : put("search", v),
        comboboxProps: { withinPortal: false, ...(props.comboboxProps as object) }
      }),
    steps,
    project: comboboxParity,
    keep: options.keep ?? ARIA_STATES
  })
}

const input = ".mantine-Select-input"
const option = (label: string) => clickText(label, "[data-combobox-option] span")

describe("Select behavior", () => {
  describe("mouse", () => {
    it.live("a press opens, a second press closes", () => select({ label: "F" }, [click(input), click(input)]))
    it.live("picking an option asks for it and closes", () => select({ label: "F" }, [click(input), option("Svelte")]))
    it.live("picking the selected option deselects it (allowDeselect)", () =>
      select({ label: "F" }, [click(input), option("Svelte")], { value: "Svelte" }))
    it.live("allowDeselect false keeps the value", () =>
      select({ label: "F", allowDeselect: false }, [click(input), option("Svelte")], { value: "Svelte" }))
    it.live("a disabled option can't be picked", () => select({ label: "F" }, [click(input), option("Backbone")]))
    it.live("a press outside closes", () => select({ label: "F" }, [click(input), clickOutside()]))
    it.live("an option label maps to its value", () => select({ label: "F" }, [click(input), option("Effect UI")]))
    it.live("disabled: a press does nothing", () => select({ label: "F", disabled: true }, [click(input), key("ArrowDown")]))
    it.live("readOnly: a press and the keys do nothing", () =>
      select({ label: "F", readOnly: true }, [click(input), key("ArrowDown"), key("Enter"), space], { value: "React", keep: NOT_READONLY }))
    it.live("hovering an option doesn't move the highlight", () =>
      select({ label: "F" }, [click(input), key("ArrowDown"), hover("[data-combobox-option]", 2)]))
    it.live("resetSelectionOnOptionHover clears the highlight on hover", () =>
      select({ label: "F", comboboxProps: { resetSelectionOnOptionHover: true } }, [
        click(input),
        key("ArrowDown"),
        hover("[data-combobox-option]", 2),
        key("ArrowDown")
      ]))
  })

  describe("keyboard", () => {
    it.live("ArrowDown opens on the first option, then walks", () =>
      select({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")]))
    it.live("ArrowUp opens, then walks back", () =>
      select({ label: "F" }, [focus(input), key("ArrowUp"), key("ArrowUp"), key("ArrowUp")]))
    it.live("ArrowDown opens on the checked option", () =>
      select({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowDown")], { value: "effect" }))
    it.live("arrows skip disabled options and loop", () =>
      select({ label: "F" }, [
        focus(input),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowUp"),
        key("ArrowUp")
      ]))
    it.live("Enter picks the highlighted option", () =>
      select({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("Enter on a closed select opens it", () => select({ label: "F" }, [focus(input), key("Enter"), key("Enter")]))
    it.live("Space toggles the dropdown", () => select({ label: "F" }, [focus(input), space, space]))
    it.live("Escape closes and keeps the value", () =>
      select({ label: "F" }, [focus(input), key("ArrowDown"), key("ArrowDown"), key("Escape")], { value: "React" }))
    it.live("Tab closes the dropdown", () => select({ label: "F" }, [focus(input), key("ArrowDown"), key("Tab")]))
    it.live("Enter on the checked option deselects it", () =>
      select({ label: "F" }, [focus(input), key("ArrowDown"), key("Enter")], { value: "Svelte" }))
    it.live("selectFirstOptionOnDropdownOpen highlights the first option on a press", () =>
      select({ label: "F", selectFirstOptionOnDropdownOpen: true }, [click(input), key("Enter")], { value: "Svelte" }))
    it.live("groups: arrows walk across groups", () =>
      select({ label: "F", data: [{ group: "One", items: ["a", "b"] }, { group: "Two", items: ["c"] }] }, [
        focus(input),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("Enter")
      ]))
  })

  describe("searchable", () => {
    const s = { label: "F", searchable: true }
    it.live("focus opens", () => select(s, [focus(input)]))
    it.live("openOnFocus false: focus doesn't open, a press does", () =>
      select({ ...s, openOnFocus: false }, [focus(input), click(input)]))
    it.live("typing filters and opens", () => select({ ...s, openOnFocus: false }, [focus(input), type("sv")]))
    it.live("typing then Enter without a highlight does nothing", () => select(s, [focus(input), type("e"), key("Enter")]))
    it.live("typing, arrow and Enter picks", () => select(s, [focus(input), type("e"), key("ArrowDown"), key("Enter")]))
    it.live("selectFirstOptionOnChange highlights the first match", () =>
      select({ ...s, selectFirstOptionOnChange: true }, [focus(input), type("e"), key("Enter")]))
    it.live("a press on the input doesn't close it", () => select(s, [click(input), click(input)]))
    it.live("blur puts the selected label back", () =>
      select(s, [focus(input), type("x"), blur()], { value: "React" }))
    it.live("blur with nothing selected empties the search", () => select(s, [focus(input), type("sv"), blur()]))
    it.live("the selected label shows every option", () =>
      select(s, [focus(input), key("ArrowDown"), key("ArrowDown")], { value: "React" }))
    it.live("Backspace on the selected label filters", () =>
      select(s, [focus(input), key("Backspace"), key("ArrowDown"), key("Enter")], { value: "Vue" }))
    it.live("nothing found message", () => select({ ...s, nothingFoundMessage: "Nothing" }, [focus(input), type("zz"), key("ArrowDown")]))
    it.live("no match without a message hides the dropdown", () => select(s, [focus(input), type("zz"), key("ArrowDown"), key("Enter")]))
    it.live("Escape closes, the search stays", () => select(s, [focus(input), type("re"), key("Escape")]))
    it.live("autofill with an option's label picks it", () => select(s, [fill(input, "Svelte")]))
    it.live("autoSelectOnBlur picks the highlighted option", () =>
      select({ ...s, autoSelectOnBlur: true }, [focus(input), type("sv"), key("ArrowDown"), blur()]))
    it.live("limit", () => select({ ...s, limit: 2 }, [focus(input), type("e"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")]))
    it.live("onSearchChange reports the typed text and the picked label", () =>
      select(s, [focus(input), type("sv"), key("ArrowDown"), key("Enter"), blur()], { logSearch: true }))
    it.live("onSearchChange reports the label put back on blur", () =>
      select(s, [focus(input), type("x"), blur()], { value: "React", logSearch: true }))
  })

  describe("clearable", () => {
    const c = { label: "F", clearable: true }
    it.live("the clear button asks for null and sends onClear", () =>
      select(c, [click(".mantine-InputClearButton-root")], { value: "React" }))
    it.live("searchable: the clear button empties the search", () =>
      select({ ...c, searchable: true }, [click(".mantine-InputClearButton-root")], { value: "React", logSearch: true }))
    it.live("clear then reopen", () =>
      select(c, [click(".mantine-InputClearButton-root"), click(input), key("ArrowDown"), key("Enter")], { value: "React" }))
  })
})
