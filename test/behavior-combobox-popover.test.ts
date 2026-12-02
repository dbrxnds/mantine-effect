// @vitest-environment happy-dom
/**
 * Behavior parity of ComboboxPopover (see `test/behavior.ts`), opened by a
 * button target. Both sides report `value` (onChange), `submit`
 * (onOptionSubmit), `search` (onSearchChange, changes only) and `opened`
 * (Mantine's open/close notifications; the port's requests).
 */
import { ComboboxPopover as MComboboxPopover } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, clickOutside, focus, hover, key, type State, type Step, type } from "./behavior.ts"
import { mantineOpened, MULTIPLE_STATES, pickOption, pointerClick, space } from "./behaviorCombobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import type { ProjectOptions } from "./overlayParity.ts"
import { m } from "./parity.ts"
import { ComboboxPopoverTarget } from "../src/components/ComboboxPopover.ts"

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }, "Vue"]

// The target is the kit's trigger (its `data-combobox-trigger`), the kit's
// popup for a trigger is a dialog and the search field the kit's input
// (kit-owned roles and attributes, as `test/combobox-popover.test.ts`).
const popoverParity: ProjectOptions = {
  ...comboboxParity,
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-trigger", "data-placeholder"],
  ignoreWhere: (node, attr) =>
    (comboboxParity.ignoreWhere?.(node, attr) ?? false) ||
    (attr === "role" && (node.attrs.role === "dialog" || node.tag === "input")) ||
    // The kit's input in its popup has `aria-expanded`; Mantine's `Combobox.Search` none.
    (attr === "aria-expanded" && node.tag === "input")
}
// The kit's trigger has `aria-expanded`, `aria-haspopup="dialog"` and
// `aria-controls`; Mantine's button target writes `aria-haspopup="listbox"`
// and `aria-expanded` too, but the kit's popup is a dialog (kit-owned ARIA).
const STATES = ARIA_STATES.filter((name) => name !== "aria-haspopup" && name !== "aria-controls")

const popover = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly value?: string | ReadonlyArray<string> | null; readonly keep?: ReadonlyArray<string> } = {}
) => {
  const initial: State = { value: options.value ?? (props.multiple ? [] : null), opened: false, search: "" }
  const opened = mantineOpened()
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(
        MComboboxPopover,
        {
          data,
          ...props,
          value: s.value,
          onChange: set("value"),
          onOptionSubmit: set("submit"),
          searchValue: s.search,
          onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)),
          dropdownOpened: s.opened,
          onDropdownOpen: opened.open(set),
          onDropdownClose: opened.close(set),
          comboboxProps: { withinPortal: false, ...(props.comboboxProps as object) }
        },
        m(MComboboxPopover.Target, null, m("button", { type: "button" }, "Open"))
      ),
    port: (M, h, s, set) =>
      M.ComboboxPopover(h, {
        data,
        ...(props as any),
        value: s.value as any,
        onChange: set("value"),
        onOptionSubmit: set("submit"),
        searchValue: s.search as string,
        onSearchChange: (v: string) => (v === s.search ? undefined : set("search")(v)),
        dropdownOpened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        comboboxProps: { withinPortal: false, ...(props.comboboxProps as object) },
        children: (combobox: any) => ComboboxPopoverTarget(combobox, h.button.attr("type", "button").children("Open"))
      }),
    steps,
    project: popoverParity,
    keep: options.keep ?? (props.multiple ? STATES.filter((name) => MULTIPLE_STATES.includes(name)) : STATES)
  })
}

const target = "button"
// A browser's click on the target: `pointerClick` (see `test/behaviorCombobox.ts`).
const press = pointerClick(target)
const search = ".mantine-ComboboxPopover-search"

describe("ComboboxPopover behavior", () => {
  describe("mouse", () => {
    it.live("a press opens, a second closes", () => popover({}, [press, press]))
    it.live("picking asks for the value and closes", () => popover({}, [press, pickOption("Effect UI")]))
    it.live("picking the checked option deselects it", () => popover({}, [press, pickOption("Svelte")], { value: "Svelte" }))
    it.live("allowDeselect false", () => popover({ allowDeselect: false }, [press, pickOption("Svelte")], { value: "Svelte" }))
    it.live("a disabled option can't be picked", () => popover({}, [press, pickOption("Backbone")]))
    it.live("a press outside closes", () => popover({}, [press, clickOutside()]))
    it.live("hovering an option doesn't move the highlight", () =>
      popover({}, [press, key("ArrowDown"), hover("[data-combobox-option]", 2), key("Enter")]))
    it.live("multiple: picks toggle and keep it open", () =>
      popover({ multiple: true }, [press, pickOption("Svelte"), pickOption("React"), pickOption("Svelte")], { value: ["React"] }))
  })

  describe("keyboard", () => {
    it.live("Enter opens; arrows walk, skip disabled and loop; Enter picks", () =>
      popover({}, [
        focus(target),
        key("Enter"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowUp"),
        key("Enter")
      ]))
    it.live("ArrowDown opens on the first option", () => popover({}, [focus(target), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("ArrowDown opens on the checked option", () => popover({}, [focus(target), key("ArrowDown"), key("ArrowDown")], { value: "effect" }))
    it.live("ArrowUp opens, then walks back", () => popover({}, [focus(target), key("ArrowUp"), key("ArrowUp")]))
    it.live("Space toggles", () => popover({}, [focus(target), space, space]))
    it.live("Escape closes", () => popover({}, [focus(target), key("ArrowDown"), key("Escape")]))
    it.live("selectFirstOptionOnDropdownOpen", () => popover({ selectFirstOptionOnDropdownOpen: true }, [press, key("Enter")]))
    it.live("multiple: Enter toggles and stays open", () =>
      popover({ multiple: true }, [focus(target), key("ArrowDown"), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("groups", () =>
      popover({ data: [{ group: "One", items: ["a", "b"] }, { group: "Two", items: ["c"] }] }, [
        focus(target),
        key("ArrowDown"),
        key("ArrowUp"),
        key("Enter")
      ]))
  })

  describe("searchable", () => {
    const s = { searchable: true }
    it.live("opening focuses the search", () => popover(s, [press]))
    it.live("typing filters and resets the highlight", () =>
      popover(s, [press, key("ArrowDown"), type("e"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("a pick closes and empties the search", () => popover(s, [press, type("sv"), key("ArrowDown"), key("Enter")]))
    it.live("multiple: a pick empties the search and stays open", () =>
      popover({ ...s, multiple: true }, [press, type("e"), key("ArrowDown"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("Escape in the search closes", () => popover(s, [press, type("re"), key("Escape")]))
    it.live("nothing found", () => popover({ ...s, nothingFoundMessage: "Nothing" }, [press, type("zz"), key("ArrowDown")]))
    it.live("selectFirstOptionOnDropdownOpen", () => popover({ ...s, selectFirstOptionOnDropdownOpen: true }, [press, key("Enter")]))
    it.live("blur of the search keeps it open", () => popover(s, [press, focus(search), blur()]))
  })
})
