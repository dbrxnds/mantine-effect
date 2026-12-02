// @vitest-environment happy-dom
/**
 * Behavior parity of the compound Combobox (see `test/behavior.ts`): Mantine's
 * `useCombobox` store with the handlers its docs' examples write, against the
 * port's `Combobox` with the options that stand for them. Both sides report
 * `submit` (onOptionSubmit), `search` (the typed text) and `opened` (the
 * store's open/close notifications; the port's requests).
 */
import { Combobox as MCombobox, InputBase as MInputBase, useCombobox } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickOutside, focus, hover, key, type Setter, type State, type Step, type } from "./behavior.ts"
import { mantineOpened, pickOption, pointerClick, space } from "./behaviorCombobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import type { ProjectOptions } from "./overlayParity.ts"
import { m } from "./parity.ts"
import { Combobox, ComboboxDropdown, ComboboxOption, ComboboxOptions, ComboboxTarget } from "../src/components/Combobox.ts"
import { renderInputBase } from "../src/components/Input.ts"

const data = [
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
  { value: "effect", label: "Effect UI" },
  { value: "old", label: "Backbone", disabled: true },
  { value: "vue", label: "Vue" }
]
const shown = (search: string) => data.filter((item) => item.label.toLowerCase().includes(search.toLowerCase().trim()))

// Mantine's compound target writes no `role="combobox"`; the kit's always
// has one, and its trigger's state (kit-owned).
const compoundParity: ProjectOptions = {
  ...comboboxParity,
  ignoreRoles: ["combobox", "status", "dialog"],
  ignoreWhere: (node, attr) =>
    comboboxParity.ignoreWhere?.(node, attr) === true ||
    (node.tag === "button" && (attr === "data-combobox-trigger" || attr === "data-placeholder"))
}
// Mantine's target has `aria-expanded` only with `withExpandedAttribute`, and
// `aria-controls` only while open; the kit's trigger and input always have
// theirs (kit-owned ARIA).
// Mantine's options pass `aria-selected` as its OptionsDropdown does: a bare
// `Combobox.Option` writes none, and the kit's items always have one.
const STATES = ARIA_STATES.filter((name) => !["aria-expanded", "aria-controls", "aria-haspopup"].includes(name))

interface Options {
  readonly loop?: boolean
  readonly keyboard?: boolean
  readonly resetOnHover?: boolean
  readonly firstOnOpen?: boolean
  readonly returnFocus?: boolean
}

// ---------------------------------------------------------------------------
// A button target (Mantine's docs: "Button target", `targetType="button"`)

type MantineProps = { readonly s: State; readonly set: Setter; readonly options: Options; readonly opened: ReturnType<typeof mantineOpened> }

const MButtonCombobox = (props: MantineProps) => {
  const { s, set, options, opened } = props
  const store = useCombobox({
    opened: s.opened as boolean,
    loop: options.loop ?? true,
    onDropdownOpen: () => {
      opened.open(set)()
      if (options.firstOnOpen) store.selectFirstOption()
    },
    onDropdownClose: () => {
      opened.close(set)()
      store.resetSelectedOption()
    }
  })
  return m(
    MCombobox,
    {
      store,
      withinPortal: false,
      resetSelectionOnOptionHover: options.resetOnHover,
      returnFocus: options.returnFocus,
      onOptionSubmit: (value: string) => {
        set("submit")(value)
        store.closeDropdown()
      }
    },
    m(
      MCombobox.Target,
      { targetType: "button", withKeyboardNavigation: options.keyboard ?? true },
      m("button", { type: "button", onClick: () => store.toggleDropdown() }, "Pick")
    ),
    m(
      MCombobox.Dropdown,
      null,
      m(MCombobox.Options, null, data.map((item) => m(MCombobox.Option, { key: item.value, value: item.value, disabled: item.disabled, "aria-selected": false }, item.label)))
    )
  )
}

const buttonCombobox = (options: Options, steps: ReadonlyArray<Step>) => {
  const opened = mantineOpened()
  return behaviorParity({
    initial: { opened: false },
    mantine: (s, set) => m(MButtonCombobox, { s, set, options, opened }),
    port: (_M, h, s, set) =>
      Combobox(h, {
        opened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        onOptionSubmit: set("submit"),
        items: data,
        targetType: "button",
        targetKeys: "button",
        resetOnClose: true,
        closeOnOptionSubmit: true,
        loop: options.loop,
        withKeyboardNavigation: options.keyboard,
        resetSelectionOnOptionHover: options.resetOnHover,
        selectFirstOptionOnDropdownOpen: options.firstOnOpen,
        returnFocus: options.returnFocus,
        withinPortal: false,
        view: (combobox: any) => [
          ComboboxTarget(combobox, h.button.attr("type", "button")).children("Pick"),
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              data.map((item) => ComboboxOption(combobox, { value: item.value, disabled: item.disabled }).children(item.label))
            )
          )
        ]
      } as any),
    steps,
    project: compoundParity,
    keep: STATES
  })
}

// ---------------------------------------------------------------------------
// An input target that filters (Mantine's docs: "Search", an InputBase that
// opens on press and focus, closes on blur, and resets the highlight as the
// text changes)

const MInputCombobox = (props: MantineProps) => {
  const { s, set, options, opened } = props
  const store = useCombobox({
    opened: s.opened as boolean,
    loop: options.loop ?? true,
    onDropdownOpen: () => opened.open(set)(),
    onDropdownClose: () => {
      opened.close(set)()
      store.resetSelectedOption()
    }
  })
  const search = s.search as string
  return m(
    MCombobox,
    {
      store,
      withinPortal: false,
      onOptionSubmit: (value: string) => {
        set("submit")(value)
        store.closeDropdown()
      }
    },
    m(
      MCombobox.Target,
      null,
      m(MInputBase, {
        label: "Framework",
        value: search,
        onChange: (event: any) => {
          store.openDropdown()
          store.resetSelectedOption()
          set("search")(event.currentTarget.value)
        },
        onClick: () => store.openDropdown(),
        onFocus: () => store.openDropdown(),
        onBlur: () => store.closeDropdown()
      })
    ),
    m(
      MCombobox.Dropdown,
      null,
      m(MCombobox.Options, null, shown(search).map((item) => m(MCombobox.Option, { key: item.value, value: item.value, disabled: item.disabled, "aria-selected": false }, item.label)))
    )
  )
}

const inputCombobox = (options: Options, steps: ReadonlyArray<Step>) => {
  const opened = mantineOpened()
  return behaviorParity({
    initial: { opened: false, search: "" },
    mantine: (s, set) => m(MInputCombobox, { s, set, options, opened }),
    port: (_M, h, s, set) =>
      Combobox(h, {
        opened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        onOptionSubmit: set("submit"),
        items: shown(s.search as string),
        search: s.search as string,
        onSearchChange: set("search"),
        resetOnClose: true,
        resetOnSearch: true,
        openOnInputClick: true,
        openOnFocus: true,
        closeOnBlur: true,
        closeOnOptionSubmit: true,
        loop: options.loop,
        withinPortal: false,
        id: "framework",
        view: (combobox: any) => [
          renderInputBase(h, ComboboxTarget(combobox, h.input), { label: "Framework", size: "sm", theme: combobox.theme } as any, {
            staticSelector: "InputBase"
          }).root,
          ComboboxDropdown(combobox).children(
            ComboboxOptions(combobox).children(
              shown(s.search as string).map((item) => ComboboxOption(combobox, { value: item.value, disabled: item.disabled }).children(item.label))
            )
          )
        ]
      } as any),
    steps,
    project: compoundParity,
    keep: STATES
  })
}

const button = "button"
const press = pointerClick(button)
const input = ".mantine-InputBase-input"

describe("Combobox (compound) behavior", () => {
  describe("button target", () => {
    it.live("a press toggles", () => buttonCombobox({}, [press, press]))
    it.live("picking submits; onOptionSubmit closes", () => buttonCombobox({}, [press, pickOption("Svelte")]))
    it.live("a disabled option can't be picked", () => buttonCombobox({}, [press, pickOption("Backbone")]))
    it.live("a press outside closes", () => buttonCombobox({}, [press, clickOutside()]))
    it.live("returnFocus: a press outside closes and focuses the button", () => buttonCombobox({ returnFocus: true }, [press, clickOutside()]))
    it.live("Enter opens; arrows walk, skip disabled and loop; Enter submits", () =>
      buttonCombobox({}, [
        focus(button),
        key("Enter"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowDown"),
        key("Enter")
      ]))
    it.live("ArrowUp opens on the first option and walks back", () => buttonCombobox({}, [focus(button), key("ArrowUp"), key("ArrowUp"), key("Enter")]))
    it.live("Space toggles", () => buttonCombobox({}, [focus(button), space, space]))
    it.live("Escape closes", () => buttonCombobox({}, [focus(button), key("ArrowDown"), key("Escape")]))
    it.live("loop false stops at the ends", () =>
      buttonCombobox({ loop: false }, [focus(button), key("ArrowDown"), key("ArrowUp"), key("ArrowUp"), key("Enter")]))
    it.live("loop false, from the last option", () =>
      buttonCombobox({ loop: false }, [focus(button), key("Enter"), key("ArrowUp"), key("ArrowDown"), key("Enter")]))
    it.live("withKeyboardNavigation false: the keys do nothing", () =>
      buttonCombobox({ keyboard: false }, [focus(button), key("ArrowDown"), key("Enter"), space]))
    it.live("hovering an option doesn't move the highlight", () =>
      buttonCombobox({}, [press, key("ArrowDown"), hover("[data-combobox-option]", 2), key("Enter")]))
    it.live("resetSelectionOnOptionHover", () =>
      buttonCombobox({ resetOnHover: true }, [press, key("ArrowDown"), hover("[data-combobox-option]", 2), key("Enter")]))
    it.live("selectFirstOption in onDropdownOpen", () => buttonCombobox({ firstOnOpen: true }, [press, key("Enter")]))
  })

  describe("input target", () => {
    it.live("focus opens", () => inputCombobox({}, [focus(input)]))
    it.live("a press opens and doesn't close", () => inputCombobox({}, [click(input), click(input)]))
    it.live("Enter without a highlight does nothing", () => inputCombobox({}, [focus(input), key("Enter")]))
    it.live("arrows walk; Enter submits and closes", () => inputCombobox({}, [focus(input), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("typing filters and resets the highlight", () =>
      inputCombobox({}, [focus(input), key("ArrowDown"), type("e"), key("Enter"), key("ArrowDown"), key("Enter")]))
    it.live("Escape closes; ArrowDown reopens on the first option", () =>
      inputCombobox({}, [focus(input), key("Escape"), key("ArrowDown"), key("Enter")]))
    it.live("blur closes", () => inputCombobox({}, [focus(input), key("ArrowDown"), blur()]))
    it.live("loop false", () => inputCombobox({ loop: false }, [focus(input), key("ArrowUp"), key("ArrowDown"), key("Enter")]))
  })
})
