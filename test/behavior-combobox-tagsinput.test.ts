// @vitest-environment happy-dom
/**
 * Behavior parity of TagsInput (see `test/behavior.ts`). Both sides report
 * `value` (onChange), `search` (onSearchChange, changes only: Mantine's
 * handlers re-report an unchanged search), `submit` (onOptionSubmit),
 * `remove` (onRemove), `duplicate` (onDuplicate), `max` (onMaxTags), `clear`
 * (onClear) and `opened` (Mantine's open/close notifications; the port's
 * requests).
 */
import { TagsInput as MTagsInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { behaviorParity, blur, click, clickOutside, fill, focus, hover, key, type State, type Step, type } from "./behavior.ts"
import { mantineOpened, MULTIPLE_STATES, NOT_READONLY, paste, pickOption, pillsParity, pressInTwo } from "./behaviorCombobox.ts"
import { m } from "./parity.ts"

const data = ["React", "Svelte", "Vue", { value: "old", label: "Backbone", disabled: true }]

const tags = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly value?: ReadonlyArray<string>; readonly search?: string; readonly keep?: ReadonlyArray<string> } = {}
) => {
  const initial: State = { value: options.value ?? [], opened: false, search: options.search ?? "" }
  const opened = mantineOpened()
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MTagsInput, {
        data,
        ...props,
        value: s.value,
        onChange: set("value"),
        searchValue: s.search,
        onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)),
        onOptionSubmit: set("submit"),
        onRemove: set("remove"),
        onDuplicate: set("duplicate"),
        onMaxTags: set("max"),
        onClear: () => set("clear")(true),
        onDropdownOpen: opened.open(set),
        onDropdownClose: opened.close(set)
      }),
    port: (M, h, s, set) =>
      M.TagsInput(h, {
        data,
        ...(props as any),
        value: s.value as ReadonlyArray<string>,
        onChange: set("value"),
        searchValue: s.search as string,
        onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)),
        onOptionSubmit: set("submit"),
        onRemove: set("remove"),
        onDuplicate: set("duplicate"),
        onMaxTags: set("max"),
        onClear: set("clear")(true),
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

const field = ".mantine-TagsInput-inputField"
const box = ".mantine-TagsInput-input"
const clearButton = ".mantine-InputClearButton-root"

describe("TagsInput behavior", () => {
  describe("typing tags", () => {
    it.live("focus opens", () => tags({ label: "F" }, [focus(field)]))
    it.live("typing doesn't open", () => tags({ label: "F", openOnFocus: false }, [focus(field), type("v")]))
    it.live("Enter adds the text", () => tags({ label: "F" }, [focus(field), type("hello"), key("Enter")]))
    // Not a leading space: the kit cancels Space in an empty, open field.
    it.live("Enter trims the text", () => tags({ label: "F" }, [focus(field), type("a"), type(" "), type("b"), type(" "), key("Enter")]))
    it.live("Enter with empty text does nothing", () => tags({ label: "F" }, [focus(field), key("Enter")]))
    it.live("a duplicate is dropped (onDuplicate, empty search)", () =>
      tags({ label: "F" }, [focus(field), type("REACT"), key("Enter")], { value: ["React"] }))
    it.live("allowDuplicates adds it", () =>
      tags({ label: "F", allowDuplicates: true }, [focus(field), type("x"), key("Enter")], { value: ["x"] }))
    it.live("maxTags: onMaxTags", () => tags({ label: "F", maxTags: 1 }, [focus(field), type("b"), key("Enter")], { value: ["a"] }))
    it.live("the split character adds tags", () => tags({ label: "F" }, [focus(field), type("a"), type("b"), type(",")]))
    it.live("custom splitChars", () => tags({ label: "F", splitChars: [" ", "|"] }, [focus(field), type("x"), type("|"), type("y"), type(" ")]))
    it.live("a paste splits into tags", () => tags({ label: "F" }, [focus(field), type("a"), paste("b,c,,a")], { value: ["c"] }))
    it.live("blur adds the text (acceptValueOnBlur)", () => tags({ label: "F" }, [focus(field), type("x"), blur()]))
    it.live("acceptValueOnBlur false", () => tags({ label: "F", acceptValueOnBlur: false }, [focus(field), type("x"), blur()]))
    it.live("Backspace removes the last tag", () =>
      tags({ label: "F" }, [focus(field), key("Backspace"), key("Backspace")], { value: ["a", "b"] }))
    it.live("Backspace edits the text first", () => tags({ label: "F" }, [focus(field), type("x"), key("Backspace"), key("Backspace")], { value: ["a"] }))
    it.live("a pill's remove button", () => tags({ label: "F" }, [click(".mantine-Pill-remove", 0)], { value: ["a", "b"] }))
    it.live("autofill is ignored", () => tags({ label: "F" }, [fill(field, "Svelte")]))
  })

  describe("suggestions", () => {
    it.live("arrows walk, skip disabled and loop; Enter picks", () =>
      tags({ label: "F" }, [focus(field), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("picking a suggestion with the mouse", () => tags({ label: "F" }, [focus(field), pickOption("Svelte")]))
    it.live("picked suggestions are hidden", () => tags({ label: "F" }, [focus(field), key("ArrowDown"), key("Enter")], { value: ["React"] }))
    it.live("typing filters; Enter with a highlight picks the suggestion", () =>
      tags({ label: "F" }, [focus(field), type("v"), key("ArrowDown"), key("Enter")]))
    it.live("typing resets the highlight", () => tags({ label: "F" }, [focus(field), key("ArrowDown"), type("e"), key("Enter")]))
    it.live("maxTags: picking a suggestion sends onMaxTags", () =>
      tags({ label: "F", maxTags: 1 }, [focus(field), key("ArrowDown"), key("Enter")], { value: ["x"] }))
    it.live("selectFirstOptionOnChange", () => tags({ label: "F", selectFirstOptionOnChange: true }, [focus(field), type("e"), key("Enter")]))
    it.live("selectFirstOptionOnDropdownOpen", () =>
      tags({ label: "F", selectFirstOptionOnDropdownOpen: true }, [focus(field), key("Enter")]))
    it.live("Escape closes; typing doesn't reopen, ArrowDown does", () =>
      tags({ label: "F" }, [focus(field), key("Escape"), type("v"), key("ArrowDown")]))
    it.live("a press on the box opens", () => tags({ label: "F", openOnFocus: false }, [click(box)]))
    it.live("a press on the focused, closed field", () => tags({ label: "F" }, [focus(field), key("Escape"), click(field)]))
    // `acceptValueOnBlur: false`: the kit hears an outside press in a mount
    // listener, whose close reaches the caller after the field's blur
    // handlers of the same press (Mantine: close, then `onOptionSubmit("")`).
    it.live("a press outside closes", () => tags({ label: "F", acceptValueOnBlur: false }, [focus(field), clickOutside()]))
    it.live("hovering an option doesn't move the highlight", () =>
      tags({ label: "F" }, [focus(field), key("ArrowDown"), hover("[data-combobox-option]", 2), key("Enter")]))
    it.live("no match hides the dropdown", () => tags({ label: "F" }, [focus(field), type("zz")]))
    it.live("Tab closes and adds the text", () => tags({ label: "F" }, [focus(field), type("x"), key("Tab")]))
  })

  describe("states", () => {
    it.live("disabled", () => tags({ label: "F", disabled: true }, [click(box), key("ArrowDown", { focus: field })], { value: ["a"] }))
    it.live("readOnly", () =>
      tags({ label: "F", readOnly: true }, [focus(field), key("ArrowDown"), key("Backspace"), paste("x")], {
        value: ["a"],
        keep: NOT_READONLY.filter((name) => name !== "aria-multiselectable")
      }))
  })

  describe("clearable", () => {
    it.live("the clear button: [] and \"\", focus, open, onClear", () =>
      tags({ label: "F", clearable: true }, [click(clearButton)], { value: ["a", "b"], search: "x" }))
    it.live("open: the press closes, the click clears and reopens", () =>
      tags({ label: "F", clearable: true }, [focus(field), ...pressInTwo(clearButton)], { value: ["a"] }))
  })
})
