// @vitest-environment happy-dom
/**
 * Behavior parity of Mentions (see `test/behavior.ts`). Both sides report
 * `value` (onChange's markup value) and `add` (a source's onAdd id).
 */
import { Mentions as MMentions } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, focus, hover, key, type State, step, type Step, type } from "./behavior.ts"
import { NOT_READONLY, pickOption } from "./behaviorCombobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import type { ProjectOptions } from "./overlayParity.ts"
import { m } from "./parity.ts"
import { Mention } from "../src/components/Mentions.ts"

const users = [{ id: "ann", display: "Ann" }, { id: "bob", display: "Bob" }, { id: "carl" }, { id: "anna", display: "Anna" }]
const tags = [{ id: "ui", display: "ui" }, { id: "effect", display: "effect" }]

// The dropdown target (the caret anchor) is the kit's input group: `role="group"`
// and the kit's state attributes, as `test/mentions.test.ts`.
const KIT_GROUP = new Set(["role", "data-combobox-group", "data-popup-open", "data-pressed", "data-popup-side", "data-list-empty", "data-disabled", "data-readonly", "data-placeholder"])
// React mirrors a controlled textarea's value into its text content (its
// `defaultValue`), as it does an input's `value` attribute, which the harness
// drops; the live value is compared instead (as `test/behavior-inputs-text.test.ts`).
const mentionsParity: ProjectOptions = {
  ...comboboxParity,
  unwrapMantine: (node) => {
    if (node.tag === "textarea") (node as { children: unknown }).children = []
    return false
  },
  ignoreWhere: (node, attr) =>
    comboboxParity.ignoreWhere?.(node, attr) === true ||
    (node.attrs["data-combobox-group"] !== undefined && KIT_GROUP.has(attr)) ||
    // The kit's `aria-selected` on the options: Mantine's bare `Combobox.Option` writes none.
    (attr === "aria-selected" && node.attrs["data-combobox-option"] !== undefined)
}
// The kit owns the list's ids, so the field has no `aria-controls` or
// `aria-activedescendant` into it (a declared divergence of Mentions.ts).
const STATES = ARIA_STATES.filter((name) => name !== "aria-controls" && name !== "aria-activedescendant")

type Source = { readonly trigger?: string; readonly data: ReadonlyArray<{ id: string; display?: string }>; readonly appendSpaceOnAdd?: boolean }

const mentions = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: {
    readonly value?: string
    readonly sources?: ReadonlyArray<Source>
    readonly keep?: ReadonlyArray<string>
    /** `renderMention` on both sides: a `<b>` with the display. */
    readonly renderMention?: boolean
  } = {}
) => {
  const initial: State = { value: options.value ?? "" }
  const sources = options.sources ?? [{ data: users }]
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(
        MMentions,
        {
          ...props,
          value: s.value,
          onChange: (change: { value: string }) => set("value")(change.value),
          ...(options.renderMention ? { renderMention: ({ display }: { display: string }) => m("b", null, display) } : {}),
          comboboxProps: { withinPortal: false }
        },
        sources.map((source, i) => m(MMentions.Mention, { key: i, ...source, onAdd: (item: { id: string }) => set("add")(item.id) }))
      ),
    port: (M, h, s, set) =>
      M.Mentions(h, {
        ...(props as any),
        value: s.value as string,
        onChange: (change: { value: string }) => set("value")(change.value),
        sources: sources.map((source) => Mention({ ...source, onAdd: (item: { id: string }) => set("add")(item.id) } as any)),
        ...(options.renderMention ? { renderMention: ({ display }: { display: string }) => h.b.children(display) } : {}),
        comboboxProps: { withinPortal: false }
      }),
    steps,
    project: mentionsParity,
    keep: options.keep ?? STATES
  })
}

const field = ".mantine-Mentions-field"
// happy-dom has no default action for Enter in a textarea: a line break is
// inserted as the browser does when the key isn't cancelled.
const enter = step("Enter", () => {
  const target = document.activeElement as HTMLTextAreaElement
  const down = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })
  if (target.dispatchEvent(down) && target.tagName === "TEXTAREA" && !target.readOnly) {
    const at = target.selectionStart ?? target.value.length
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!
    setter.call(target, target.value.slice(0, at) + "\n" + target.value.slice(target.selectionEnd ?? at))
    target.setSelectionRange(at + 1, at + 1)
    target.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }))
  }
  target.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }))
})

describe("Mentions behavior", () => {
  describe("overlay suggestions", () => {
    it.live("typing text changes the value", () => mentions({ label: "C" }, [focus(field), type("hi")]))
    it.live("the trigger opens the suggestions", () => mentions({ label: "C" }, [focus(field), type("@")]))
    it.live("the query filters them", () => mentions({ label: "C" }, [focus(field), type("@an")]))
    it.live("ArrowDown highlights; Enter inserts the mention (onAdd)", () =>
      mentions({ label: "C" }, [focus(field), type("@"), key("ArrowDown"), key("ArrowDown"), enter]))
    it.live("the first suggestion is highlighted; Enter inserts it", () => mentions({ label: "C" }, [focus(field), type("@b"), enter]))
    it.live("Tab inserts the highlighted one", () => mentions({ label: "C" }, [focus(field), type("@"), key("Tab")]))
    it.live("ArrowUp wraps to the last", () => mentions({ label: "C" }, [focus(field), type("@"), key("ArrowUp"), enter]))
    it.live("a press on a suggestion inserts it", () => mentions({ label: "C" }, [focus(field), type("hey @"), pickOption("Bob")]))
    it.live("Escape closes; typing reopens", () => mentions({ label: "C" }, [focus(field), type("@a"), key("Escape"), type("n")]))
    it.live("a space after a query with no match closes", () => mentions({ label: "C" }, [focus(field), type("@zz ")]))
    it.live("nothingFoundMessage", () => mentions({ label: "C", nothingFoundMessage: "None" }, [focus(field), type("@zz")]))
    it.live("appendSpaceOnAdd", () => mentions({ label: "C" }, [focus(field), type("@b"), enter], { sources: [{ data: users, appendSpaceOnAdd: true }] }))
    it.live("two sources: each trigger its own", () =>
      mentions({ label: "C" }, [focus(field), type("#e"), enter, type(" @c"), enter], { sources: [{ data: users }, { trigger: "#", data: tags }] }))
    it.live("blur closes", () => mentions({ label: "C" }, [focus(field), type("@"), blur()]))
    it.live("hovering a suggestion doesn't move the highlight", () =>
      mentions({ label: "C" }, [focus(field), type("@"), hover("[data-combobox-option]", 2), enter]))
    it.live("Backspace into a mention removes it", () => mentions({ label: "C" }, [focus(field), key("Backspace")], { value: "Hi @[Ann](ann)" }))
    it.live("Enter without suggestions is a newline", () => mentions({ label: "C" }, [focus(field), type("a"), enter]))
    it.live("singleLine", () => mentions({ label: "C", singleLine: true }, [focus(field), type("@"), enter]))
    it.live("Ctrl+Z undoes, Ctrl+Shift+Z redoes", () =>
      mentions({ label: "C" }, [focus(field), type("a"), type(" "), type("b"), key("z", { ctrlKey: true }), key("z", { ctrlKey: true, shiftKey: true })]))
    it.live("undo of a mention insert", () => mentions({ label: "C" }, [focus(field), type("@b"), enter, key("z", { ctrlKey: true })]))
    it.live("Shift+Tab doesn't insert", () => mentions({ label: "C" }, [focus(field), type("@"), key("Tab", { shiftKey: true })]))
    it.live("ArrowDown with no query does nothing", () => mentions({ label: "C" }, [focus(field), type("a"), key("ArrowDown")]))
    it.live("a press back on a query reopens it", () => mentions({ label: "C" }, [focus(field), type("@a"), blur(), click(field)]))
    it.live("renderMention: a press on a mention puts the caret after it", () =>
      mentions({ label: "C" }, [focus(field), click(".mantine-Mentions-highlight"), type("!")], { value: "Hi @[Ann](ann) there", renderMention: true }))
    it.live("a press on the field", () => mentions({ label: "C" }, [click(field), type("@")]))
  })

  describe("states", () => {
    it.live("disabled", () => mentions({ label: "C", disabled: true }, [focus(field), type("@")]))
    it.live("readOnly", () =>
      mentions({ label: "C", readOnly: true }, [focus(field), type("@")], { value: "x", keep: STATES.filter((name) => NOT_READONLY.includes(name)) }))
    it.live("static mode", () => mentions({ label: "C", mode: "static" }, [focus(field), type("@")], { value: "x" }))
  })

  describe("inline suggestions", () => {
    const i = { label: "C", suggestionsDisplay: "inline" }
    it.live("the ghost text completes the first match", () => mentions(i, [focus(field), type("@an")]))
    it.live("Tab accepts it", () => mentions(i, [focus(field), type("@b"), key("Tab")]))
    it.live("Escape dismisses it", () => mentions(i, [focus(field), type("@b"), key("Escape"), key("Tab")]))
  })
})
