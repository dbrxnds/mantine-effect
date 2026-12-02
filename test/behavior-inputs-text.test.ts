// @vitest-environment happy-dom
/**
 * Behavior parity of the plain text inputs: Input, InputBase-based TextInput,
 * Textarea, PasswordInput, Fieldset and Input.ClearButton.
 */
import {
  Fieldset as MFieldset,
  Input as MInput,
  PasswordInput as MPasswordInput,
  Textarea as MTextarea,
  TextInput as MTextInput
} from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, fill, focus, key, pressElement, step, type } from "./behavior.ts"
import { m } from "./parity.ts"

// Attributes a text field's behavior shows besides the projection's.
const FIELD = [...ARIA_STATES, "readonly", "placeholder", "aria-label", "autocomplete", "maxlength", "inputmode"]

/** Moves the caret of the focused field (no layout in happy-dom, so set it as a click would). */
const caret = (start: number, end = start) =>
  step(`caret ${start}-${end}`, () => {
    const field = document.activeElement as HTMLInputElement
    field.setSelectionRange(start, end)
  })

// happy-dom has no `document.fonts`; Mantine's autosize listens to it.
if ((document as any).fonts === undefined) {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { addEventListener: () => {}, removeEventListener: () => {}, ready: Promise.resolve() }
  })
}

/**
 * React mirrors a controlled textarea's value into its text content (its
 * `defaultValue`), as it mirrors an input's into the `value` attribute the
 * harness already drops; the live value is compared instead.
 */
const ignoreTextareaContent = {
  unwrapMantine: (node: any) => {
    if (node.tag === "textarea") node.children = []
    return false
  }
}

/** Sets a field's value past React's value tracker, as the browser does. */
const setNative = (field: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(field, value)
}

const textValue = (set: any, k: string) => (e: any) => set(k)(e.currentTarget.value)

describe("behavior parity: TextInput", () => {
  it.live("typing, deleting, pasting", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) => m(MTextInput, { label: "Name", placeholder: "Your name", value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) => M.TextInput(h, { label: "Name", placeholder: "Your name", value: s.v as string, onChange: set("v") }),
      steps: [
        type("hello", "input"),
        key("Backspace"),
        key("Backspace"),
        caret(1),
        type("X"),
        caret(0, 3),
        key("Backspace"),
        fill("input", "pasted text"),
        fill("input", "")
      ],
      keep: FIELD
    }))

  it.live("focus and blur report through onFocus/onBlur", () =>
    behaviorParity({
      initial: { v: "a", focused: false },
      mantine: (s, set) =>
        m(MTextInput, {
          label: "Name",
          value: s.v,
          onChange: textValue(set, "v"),
          onFocus: () => set("focused")(true),
          onBlur: () => set("focused")(false)
        }),
      port: (M, h, s, set) =>
        M.TextInput(h, {
          label: "Name",
          value: s.v as string,
          onChange: set("v"),
          onFocus: set("focused")(true),
          onBlur: set("focused")(false)
        }),
      steps: [click("input"), type("b"), blur(), focus("input"), blur()],
      keep: FIELD
    }))

  it.live("a refused change keeps the value (controlled)", () =>
    behaviorParity({
      initial: { v: "fixed" },
      mantine: (s, set) => m(MTextInput, { value: s.v, onChange: (e: any) => set("attempt")(e.currentTarget.value) }),
      port: (M, h, s, set) => M.TextInput(h, { value: s.v as string, onChange: set("attempt") }),
      steps: [type("x", "input"), key("Backspace")],
      keep: FIELD
    }))

  it.live("an upper-casing onChange rewrites the field", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) => m(MTextInput, { value: s.v, onChange: (e: any) => set("v")(e.currentTarget.value.toUpperCase()) }),
      port: (M, h, s, set) => M.TextInput(h, { value: s.v as string, onChange: (v) => set("v")(v.toUpperCase()) }),
      steps: [type("abc", "input"), fill("input", "pasted")],
      keep: FIELD
    }))

  it.live("readOnly: keys and focus, no edits", () =>
    behaviorParity({
      initial: { v: "locked" },
      mantine: (s, set) => m(MTextInput, { label: "Name", readOnly: true, value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) => M.TextInput(h, { label: "Name", readOnly: true, value: s.v as string, onChange: set("v") }),
      steps: [click("input"), type("abc"), key("Backspace"), blur()],
      keep: FIELD
    }))

  it.live("disabled: no focus, no edits", () =>
    behaviorParity({
      initial: { v: "off" },
      mantine: (s, set) => m(MTextInput, { label: "Name", disabled: true, value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) => M.TextInput(h, { label: "Name", disabled: true, value: s.v as string, onChange: set("v") }),
      steps: [click("input"), type("abc")],
      keep: FIELD
    }))

  it.live("error toggles with the value (validation in the caller)", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) =>
        m(MTextInput, {
          label: "Email",
          description: "Work email",
          required: true,
          error: (s.v as string).length > 0 && !(s.v as string).includes("@") ? "Invalid email" : undefined,
          value: s.v,
          onChange: textValue(set, "v")
        }),
      port: (M, h, s, set) =>
        M.TextInput(h, {
          label: "Email",
          description: "Work email",
          required: true,
          error: (s.v as string).length > 0 && !(s.v as string).includes("@") ? "Invalid email" : undefined,
          value: s.v as string,
          onChange: set("v")
        }),
      steps: [type("ab", "input"), type("@c"), key("Backspace"), key("Backspace")],
      keep: [...FIELD, "aria-describedby"]
    }))

  it.live("success and boolean error states while typing", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) =>
        m(MTextInput, {
          label: "Code",
          success: s.v === "ok" ? "Looks good" : undefined,
          error: s.v === "no" ? true : undefined,
          value: s.v,
          onChange: textValue(set, "v")
        }),
      port: (M, h, s, set) =>
        M.TextInput(h, {
          label: "Code",
          success: s.v === "ok" ? "Looks good" : undefined,
          error: s.v === "no" ? true : undefined,
          value: s.v as string,
          onChange: set("v")
        }),
      steps: [type("ok", "input"), key("Backspace"), key("Backspace"), type("no")],
      keep: FIELD
    }))

  it.live("maxLength, inputMode and autoComplete pass through", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) =>
        m(MTextInput, { maxLength: 3, inputMode: "numeric", autoComplete: "off", value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) =>
        M.TextInput(h, { maxLength: 3, inputMode: "numeric", autoComplete: "off", value: s.v as string, onChange: set("v") }),
      // happy-dom doesn't enforce maxlength on typing; both sides get the same.
      steps: [type("12", "input")],
      keep: FIELD
    }))

  it.live("sections and loading follow the state", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) =>
        m(MTextInput, {
          leftSection: "@",
          rightSection: s.v === "" ? undefined : "✓",
          loading: s.v === "load",
          value: s.v,
          onChange: textValue(set, "v")
        }),
      port: (M, h, s, set) =>
        M.TextInput(h, {
          leftSection: "@",
          rightSection: s.v === "" ? undefined : "✓",
          loading: s.v === "load",
          value: s.v as string,
          onChange: set("v")
        }),
      steps: [type("a", "input"), fill("input", "load"), fill("input", "")],
      keep: FIELD
    }))

  it.live("Input.ClearButton in the right section clears", () =>
    behaviorParity({
      initial: { v: "abc" },
      mantine: (s, set) =>
        m(MTextInput, {
          label: "Search",
          value: s.v,
          onChange: textValue(set, "v"),
          rightSectionPointerEvents: "all",
          rightSection: s.v !== "" ? m(MInput.ClearButton, { onClick: () => set("v")("") }) : undefined
        }),
      port: (M, h, s, set) =>
        M.TextInput(h, {
          label: "Search",
          value: s.v as string,
          onChange: set("v"),
          rightSectionPointerEvents: "all",
          rightSection: s.v !== "" ? M.InputClearButton(h, { onPress: set("v")("") }) : undefined
        }),
      steps: [click("input"), click("button"), type("x", "input"), focus("button"), key("Enter")],
      keep: FIELD
    }))

  it.live("Tab moves between two inputs", () =>
    behaviorParity({
      initial: { a: "", b: "" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MTextInput, { label: "First", value: s.a, onChange: textValue(set, "a") }),
          m(MTextInput, { label: "Second", value: s.b, onChange: textValue(set, "b") })
        ),
      port: (M, h, s, set) => [
        M.TextInput(h, { label: "First", value: s.a as string, onChange: set("a") }),
        M.TextInput(h, { label: "Second", value: s.b as string, onChange: set("b") })
      ],
      // The port's host renders the inputs directly in its root div.
      project: { unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 2 },
      steps: [type("1", "input"), key("Tab"), type("2"), key("Tab", { shiftKey: true }), type("3")],
      keep: FIELD
    }))
})

describe("behavior parity: Input", () => {
  it.live("bare Input: typing, focus, disabled toggled by the value", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) =>
        m(MInput, { placeholder: "Bare", value: s.v, onChange: textValue(set, "v"), error: s.v === "err" }),
      port: (M, h, s, set) => M.Input(h, { placeholder: "Bare", value: s.v as string, onChange: set("v"), error: s.v === "err" }),
      steps: [type("er", "input"), type("r"), key("Backspace")],
      keep: FIELD
    }))

  it.live("Input component=select changes", () =>
    behaviorParity({
      initial: { v: "b" },
      mantine: (s, set) =>
        m(MInput, { component: "select", value: s.v, onChange: textValue(set, "v") }, m("option", { value: "a" }, "A"), m("option", { value: "b" }, "B")),
      port: (M, h, s, set) =>
        M.Input(h, {
          component: "select",
          value: s.v as string,
          onChange: set("v"),
          children: [h.option.attr("value", "a").children("A"), h.option.attr("value", "b").children("B")]
        }),
      steps: [
        step("choose A", (root) => {
          const select = root.querySelector("select")!
          select.focus()
          select.value = "a"
          select.dispatchEvent(new Event("input", { bubbles: true }))
          select.dispatchEvent(new Event("change", { bubbles: true }))
        })
      ],
      keep: FIELD
    }))
})

describe("behavior parity: Textarea", () => {
  it.live("typing with new lines, deleting, pasting", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) => m(MTextarea, { label: "Bio", placeholder: "About you", value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) => M.Textarea(h, { label: "Bio", placeholder: "About you", value: s.v as string, onChange: set("v") }),
      steps: [type("ab", "textarea"), type("\n"), type("cd"), key("Backspace"), fill("textarea", "line 1\nline 2\nline 3"), blur()],
      project: ignoreTextareaContent,
      keep: FIELD
    }))

  it.live("Enter inserts a new line", () =>
    behaviorParity({
      initial: { v: "x" },
      mantine: (s, set) => m(MTextarea, { value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) => M.Textarea(h, { value: s.v as string, onChange: set("v") }),
      steps: [
        focus("textarea"),
        // happy-dom has no default action for Enter in a textarea: insert the line break as the browser does.
        step("Enter", (root) => {
          const field = root.querySelector("textarea")!
          const down = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
          if (field.dispatchEvent(down)) {
            setNative(field, field.value + "\n")
            field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }))
          }
        })
      ],
      project: ignoreTextareaContent,
      keep: FIELD
    }))

  it.live("readOnly, disabled, error, resize", () =>
    behaviorParity({
      initial: { v: "text" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MTextarea, { label: "RO", readOnly: true, value: s.v, onChange: textValue(set, "v"), resize: "vertical" }),
          m(MTextarea, { label: "Dis", disabled: true, value: s.v, onChange: textValue(set, "v") }),
          m(MTextarea, { label: "Err", error: "Bad", rows: 4, value: s.v, onChange: textValue(set, "v") })
        ),
      port: (M, h, s, set) => [
        M.Textarea(h, { label: "RO", readOnly: true, value: s.v as string, onChange: set("v"), resize: "vertical" }),
        M.Textarea(h, { label: "Dis", disabled: true, value: s.v as string, onChange: set("v") }),
        M.Textarea(h, { label: "Err", error: "Bad", rows: 4, value: s.v as string, onChange: set("v") })
      ],
      project: {
        unwrapMantine: (node) =>
          ignoreTextareaContent.unwrapMantine(node) ||
          node.tag === "div" && node.attrs.class === undefined && node.children.length === 3
      },
      steps: [type("a", "textarea"), click("textarea", 1), type("b"), click("textarea", 2), type("c")],
      keep: [...FIELD, "rows"]
    }))

  it.live("autosize: typing grows nothing visible to the DOM projection, values match", () =>
    behaviorParity({
      initial: { v: "" },
      // Mantine's env="test" turns autosize off; the port measures with a hidden copy (no layout here).
      // Projection compares classes, data-* and CSS variables, so the measured height isn't compared.
      mantine: (s, set) => m(MTextarea, { autosize: true, minRows: 2, maxRows: 4, value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) => M.Textarea(h, { autosize: true, minRows: 2, maxRows: 4, value: s.v as string, onChange: set("v") }),
      steps: [type("a\nb\nc\nd\ne", "textarea"), fill("textarea", "")],
      project: ignoreTextareaContent,
      keep: FIELD
    }))

  it.live("autosize without maxRows marks data-no-overflow", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) => m(MTextarea, { autosize: true, value: s.v, onChange: textValue(set, "v") }),
      port: (M, h, s, set) => M.Textarea(h, { autosize: true, value: s.v as string, onChange: set("v") }),
      steps: [type("hello", "textarea")],
      project: ignoreTextareaContent,
      keep: FIELD
    }))
})

describe("behavior parity: PasswordInput", () => {
  const visibility = {
    mantine: (s: any, set: any) =>
      m(MPasswordInput, {
        label: "Password",
        value: s.v,
        onChange: textValue(set, "v"),
        visible: s.visible,
        onVisibilityChange: set("visible")
      }),
    port: (M: any, h: any, s: any, set: any) =>
      M.PasswordInput(h, {
        label: "Password",
        value: s.v as string,
        onChange: set("v"),
        visible: s.visible as boolean,
        onVisibilityChange: set("visible")
      })
  }

  it.live("typing, then the toggle's press keeps focus in the field", () =>
    behaviorParity({
      initial: { v: "", visible: false },
      ...visibility,
      steps: [type("secret", "input"), click("button"), type("!"), click("button"), key("Backspace")],
      keep: [...FIELD, "aria-pressed"]
    }))

  it.live("the toggle out of the tab order", () =>
    behaviorParity({
      initial: { v: "", visible: false },
      ...visibility,
      steps: [focus("input"), key("Tab"), click("button")],
      keep: [...FIELD, "aria-pressed"]
    }))

  it.live("a focusable toggle: Tab to it, Enter, Space, other keys", () =>
    behaviorParity({
      initial: { v: "pw", visible: false },
      mantine: (s, set) =>
        m(MPasswordInput, {
          value: s.v,
          onChange: textValue(set, "v"),
          visible: s.visible,
          onVisibilityChange: set("visible"),
          visibilityToggleFocusable: true
        }),
      port: (M, h, s, set) =>
        M.PasswordInput(h, {
          value: s.v as string,
          onChange: set("v"),
          visible: s.visible as boolean,
          onVisibilityChange: set("visible"),
          visibilityToggleFocusable: true
        }),
      steps: [focus("input"), key("Tab"), key("Enter"), key(" "), key("a"), key("Tab", { shiftKey: true }), key("Tab"), key("Tab")],
      keep: [...FIELD, "aria-pressed"]
    }))

  it.live("disabled: the toggle does nothing", () =>
    behaviorParity({
      initial: { v: "pw", visible: false },
      mantine: (s, set) =>
        m(MPasswordInput, { disabled: true, value: s.v, onChange: textValue(set, "v"), visible: s.visible, onVisibilityChange: set("visible") }),
      port: (M, h, s, set) =>
        M.PasswordInput(h, {
          disabled: true,
          value: s.v as string,
          onChange: set("v"),
          visible: s.visible as boolean,
          onVisibilityChange: set("visible")
        }),
      steps: [click("button"), click("input"), type("x")],
      keep: [...FIELD, "aria-pressed"]
    }))

  it.live("readOnly: the toggle still reveals", () =>
    behaviorParity({
      initial: { v: "pw", visible: false },
      mantine: (s, set) =>
        m(MPasswordInput, { readOnly: true, value: s.v, onChange: textValue(set, "v"), visible: s.visible, onVisibilityChange: set("visible") }),
      port: (M, h, s, set) =>
        M.PasswordInput(h, {
          readOnly: true,
          value: s.v as string,
          onChange: set("v"),
          visible: s.visible as boolean,
          onVisibilityChange: set("visible")
        }),
      steps: [click("input"), type("x"), click("button")],
      keep: [...FIELD, "aria-pressed"]
    }))

  it.live("a touch on the toggle reveals", () =>
    behaviorParity({
      initial: { v: "pw", visible: false },
      ...visibility,
      steps: [
        focus("input"),
        // A tap: the browser fires touchend, then the compatibility mouse
        // events unless touchend was cancelled (Mantine cancels it and toggles
        // there; the port toggles on the compatibility mousedown).
        step("tap the toggle", (root) => {
          const button = root.querySelector("button")!
          const end = new TouchEvent("touchend", { bubbles: true, cancelable: true })
          button.dispatchEvent(end)
          if (!end.defaultPrevented) pressElement(button)
        })
      ],
      keep: [...FIELD, "aria-pressed"]
    }))

  it.live("error, focus and blur", () =>
    behaviorParity({
      initial: { v: "", focused: false },
      mantine: (s, set) =>
        m(MPasswordInput, {
          label: "Password",
          description: "8+ characters",
          error: (s.v as string).length > 0 && (s.v as string).length < 3 ? "Too short" : undefined,
          value: s.v,
          onChange: textValue(set, "v"),
          onFocus: () => set("focused")(true),
          onBlur: () => set("focused")(false)
        }),
      port: (M, h, s, set) =>
        M.PasswordInput(h, {
          label: "Password",
          description: "8+ characters",
          error: (s.v as string).length > 0 && (s.v as string).length < 3 ? "Too short" : undefined,
          value: s.v as string,
          onChange: set("v"),
          onFocus: set("focused")(true),
          onBlur: set("focused")(false)
        }),
      steps: [type("ab", "input"), type("c"), blur()],
      keep: [...FIELD, "aria-pressed", "aria-describedby"]
    }))
})

describe("behavior parity: Fieldset", () => {
  it.live("a disabled fieldset disables its inputs", () =>
    behaviorParity({
      initial: { v: "", disabled: false },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MFieldset, { legend: "Personal", disabled: s.disabled }, m(MTextInput, { label: "Name", value: s.v, onChange: textValue(set, "v") })),
          m("button", { type: "button", onClick: () => set("disabled")(!s.disabled) }, "toggle")
        ),
      port: (M, h, s, set) => [
        M.Fieldset(h, { legend: "Personal", disabled: s.disabled as boolean }).children(
          M.TextInput(h, { label: "Name", value: s.v as string, onChange: set("v") })
        ),
        h.button.attr("type", "button").on("click", set("disabled")(!s.disabled)).children("toggle")
      ],
      project: { unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 2 },
      steps: [type("a", "input"), click("button"), click("button")],
      keep: FIELD
    }))

  it.live("variant switched by a button, typing inside keeps working", () =>
    behaviorParity({
      initial: { v: "", variant: "default" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MFieldset, { legend: "L", variant: s.variant, radius: "md" }, m(MTextInput, { value: s.v, onChange: textValue(set, "v") })),
          m("button", { type: "button", onClick: () => set("variant")(s.variant === "default" ? "filled" : "unstyled") }, "variant")
        ),
      port: (M, h, s, set) => [
        M.Fieldset(h, { legend: "L", variant: s.variant as string, radius: "md" }).children(
          M.TextInput(h, { value: s.v as string, onChange: set("v") })
        ),
        h.button.attr("type", "button").on("click", set("variant")(s.variant === "default" ? "filled" : "unstyled")).children("variant")
      ],
      project: { unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 2 },
      steps: [type("a", "input"), click("button"), type("b", "input"), click("button")],
      keep: FIELD
    }))
})
