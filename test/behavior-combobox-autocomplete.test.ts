// @vitest-environment happy-dom
/**
 * Behavior parity of Autocomplete (see `test/behavior.ts`). Both sides report
 * `value` (onChange: the typed text or a picked option's label), `submit`
 * (onOptionSubmit), `clear` (onClear) and `opened` (Mantine's open/close
 * notifications; the port's requests).
 */
import { Autocomplete as MAutocomplete } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickOutside, fill, focus, hover, key, type State, type Step, type } from "./behavior.ts"
import { mantineOpened, NOT_READONLY, pickOption, pressInTwo } from "./behaviorCombobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }, "Vue"]

const autocomplete = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly value?: string; readonly keep?: ReadonlyArray<string> } = {}
) => {
  const initial: State = { value: options.value ?? "", opened: false }
  const opened = mantineOpened()
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MAutocomplete, {
        data,
        ...props,
        value: s.value,
        onChange: set("value"),
        onOptionSubmit: set("submit"),
        onClear: () => set("clear")(true),
        onDropdownOpen: opened.open(set),
        onDropdownClose: opened.close(set)
      }),
    port: (M, h, s, set) =>
      M.Autocomplete(h, {
        data,
        ...(props as any),
        value: s.value as string,
        onChange: set("value"),
        onOptionSubmit: set("submit"),
        onClear: set("clear")(true),
        dropdownOpened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        comboboxProps: { withinPortal: false, ...(props.comboboxProps as object) }
      }),
    steps,
    project: comboboxParity,
    keep: options.keep ?? ARIA_STATES
  })
}

const input = ".mantine-Autocomplete-input"
const clearButton = ".mantine-InputClearButton-root"

describe("Autocomplete behavior", () => {
  describe("mouse", () => {
    it.live("focus opens", () => autocomplete({ label: "F" }, [focus(input)]))
    it.live("a press opens and doesn't close", () => autocomplete({ label: "F", openOnFocus: false }, [click(input), click(input)]))
    it.live("picking asks for the label and closes", () => autocomplete({ label: "F" }, [click(input), pickOption("Effect UI")]))
    it.live("a disabled option can't be picked", () => autocomplete({ label: "F" }, [click(input), pickOption("Backbone")]))
    it.live("a press outside closes", () => autocomplete({ label: "F" }, [click(input), clickOutside()]))
    it.live("hovering an option doesn't move the highlight", () =>
      autocomplete({ label: "F" }, [click(input), key("ArrowDown"), hover("[data-combobox-option]", 2), key("Enter")]))
    it.live("resetSelectionOnOptionHover", () =>
      autocomplete({ label: "F", comboboxProps: { resetSelectionOnOptionHover: true } }, [
        click(input),
        key("ArrowDown"),
        hover("[data-combobox-option]", 2),
        key("Enter")
      ]))
    it.live("disabled", () => autocomplete({ label: "F", disabled: true }, [click(input), key("ArrowDown")]))
    it.live("readOnly", () =>
      autocomplete({ label: "F", readOnly: true }, [click(input), key("ArrowDown"), key("Enter")], { value: "Re", keep: NOT_READONLY }))
  })

  describe("keyboard", () => {
    it.live("arrows walk, skip disabled and loop; Enter picks", () =>
      autocomplete({ label: "F" }, [
        focus(input),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowUp"),
        key("Enter")
      ]))
    it.live("ArrowUp from nothing goes to the last option", () => autocomplete({ label: "F" }, [focus(input), key("ArrowUp"), key("Enter")]))
    it.live("Enter without a highlight does nothing", () => autocomplete({ label: "F" }, [focus(input), key("Enter")]))
    it.live("Escape closes, the text stays", () => autocomplete({ label: "F" }, [focus(input), type("re"), key("Escape")]))
    it.live("ArrowDown on a closed Autocomplete opens it", () =>
      autocomplete({ label: "F" }, [focus(input), key("Escape"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("Tab closes", () => autocomplete({ label: "F" }, [focus(input), key("ArrowDown"), key("Tab")]))
    // `loop` is a `useCombobox` option, which Autocomplete doesn't take from
    // `comboboxProps`; see the raw Combobox scenarios.
  })

  describe("typing", () => {
    it.live("typing filters and asks for the text", () => autocomplete({ label: "F", openOnFocus: false }, [focus(input), type("v")]))
    it.live("typing resets the highlight", () =>
      autocomplete({ label: "F" }, [focus(input), key("ArrowDown"), type("e"), key("Enter")]))
    it.live("typing, arrow and Enter picks", () =>
      autocomplete({ label: "F" }, [focus(input), type("e"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("selectFirstOptionOnChange", () =>
      autocomplete({ label: "F", selectFirstOptionOnChange: true }, [focus(input), type("e"), key("Enter")]))
    it.live("selectFirstOptionOnDropdownOpen", () =>
      autocomplete({ label: "F", selectFirstOptionOnDropdownOpen: true, openOnFocus: false }, [focus(input), click(input), key("Enter")]))
    it.live("no match hides the dropdown", () => autocomplete({ label: "F" }, [focus(input), type("zz"), key("ArrowDown"), key("Enter")]))
    it.live("Backspace edits and reopens", () =>
      autocomplete({ label: "F" }, [focus(input), key("Escape"), key("Backspace")], { value: "Vuex" }))
    it.live("blur closes and keeps the text", () => autocomplete({ label: "F" }, [focus(input), type("sv"), blur()]))
    it.live("autoSelectOnBlur picks the highlighted option", () =>
      autocomplete({ label: "F", autoSelectOnBlur: true }, [focus(input), type("sv"), key("ArrowDown"), blur()]))
    it.live("autoSelectOnBlur without a highlight keeps the text", () =>
      autocomplete({ label: "F", autoSelectOnBlur: true }, [focus(input), type("sv"), blur()]))
    it.live("limit", () => autocomplete({ label: "F", limit: 2 }, [focus(input), type("e"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("autofill", () => autocomplete({ label: "F" }, [fill(input, "Svelte")]))
    it.live("groups", () =>
      autocomplete({ label: "F", data: [{ group: "One", items: ["a1", "b1"] }, { group: "Two", items: ["c1"] }] }, [
        focus(input),
        type("1"),
        key("ArrowUp"),
        key("Enter")
      ]))
  })

  describe("clearable", () => {
    it.live("the clear button asks for \"\", then sends onClear", () =>
      autocomplete({ label: "F", clearable: true }, [click(clearButton)], { value: "Re" }))
    it.live("open: the press closes, the click clears", () =>
      autocomplete({ label: "F", clearable: true }, [focus(input), type("e"), ...pressInTwo(clearButton)]))
  })
})
