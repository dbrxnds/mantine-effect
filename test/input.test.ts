// @vitest-environment happy-dom
import {
  Input as MInput,
  InputBase as MInputBase,
  Textarea as MTextarea,
  TextInput as MTextInput
} from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { DEFAULT_THEME } from "../src/core/theme.ts"
import {
  Input,
  InputBase,
  InputClearButton,
  InputDescription,
  InputError,
  InputLabel,
  InputPlaceholder,
  InputSuccess,
  InputWrapper,
  renderInputFrame
} from "../src/components/Input.ts"
import { AutosizeTextarea, Textarea } from "../src/components/Textarea.ts"
import { TextInput } from "../src/components/TextInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}
// Mantine's Input defaults, which a bare Input's variables read.
const frameDefaults = {
  theme: DEFAULT_THEME,
  size: "sm",
  leftSectionPointerEvents: "none",
  rightSectionPointerEvents: "none"
} as const

describe("Input parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["filled lg radius", { variant: "filled", size: "lg", radius: "xl", placeholder: "Type" }],
    ["unstyled variant xs", { variant: "unstyled", size: "xs" }],
    ["error disabled required", { error: true, disabled: true, required: true }],
    ["error without styles", { error: true, withErrorStyles: false }],
    ["success", { success: true }],
    ["success without styles", { success: true, withSuccessStyles: false }],
    ["error wins over success", { error: true, success: true }],
    ["pointer multiline", { pointer: true, multiline: true }],
    ["section widths", { leftSectionWidth: 40, rightSectionWidth: "3rem", rightSectionPointerEvents: "all" }],
    ["style props", { mt: "md", w: 200, className: "extra", id: "field", style: { color: "red" } }],
    ["responsive style props", { mt: { base: "xs", sm: "md", lg: 20 }, w: { base: 100, md: 300 } }],
    ["unstyled", { unstyled: true }],
    ["no aria", { withAria: false, error: true, disabled: true }],
    ["input size and dir", { inputSize: "10", dir: "rtl" }],
    ["wrapper props", { wrapperProps: { "data-test": "w" } }],
    ["numeric size", { size: 50 }],
    ["mod", { mod: { custom: true } }],
    ["loading right", { loading: true }],
    ["loading left", { loading: true, loadingPosition: "left", leftSection: "L" }],
    ["loader props", { loading: true, loaderProps: { type: "dots", color: "red" } }],
    ["classNames styles", {
      classNames: { input: "ci", wrapper: "cw", section: "cs" },
      styles: { input: { color: "red" } },
      leftSection: "L"
    }],
    ["attributes", { attributes: { input: { "data-x": "1" }, wrapper: { "data-y": "2" } } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Input(h, props as any), m(MInput, props)))
  }
  it.effect("sections", () =>
    expectParity(
      (h) =>
        Input(h, {
          leftSection: "@",
          rightSection: h.b("R"),
          rightSectionProps: { className: "rs", style: { color: "blue" } },
          leftSectionProps: { attrs: { "data-l": "1" } }
        }),
      m(MInput, {
        leftSection: "@",
        rightSection: m("b", null, "R"),
        rightSectionProps: { className: "rs", style: { color: "blue" } },
        leftSectionProps: { "data-l": "1" }
      })
    ))
  it.effect("null right section", () =>
    expectParity((h) => Input(h, { rightSection: null }), m(MInput, { rightSection: null })))
  it.effect("value", () =>
    expectParity(
      (h) => Input(h, { value: "abc", name: "q", readOnly: true, maxLength: 5, inputMode: "numeric" }),
      m(MInput, { value: "abc", name: "q", readOnly: true, maxLength: 5, inputMode: "numeric", onChange: noop })
    ))
  it.effect("textarea", () =>
    expectParity(
      (h) => Input(h, { component: "textarea", value: "t" }),
      m(MInput, { component: "textarea", value: "t", onChange: noop })
    ))
  it.effect("select", () =>
    expectParity(
      (h) => Input(h, { component: "select", value: "b", children: [h.option.attr("value", "a").children("A"), h.option.attr("value", "b").children("B")] }),
      m(MInput, { component: "select", value: "b", onChange: noop }, m("option", { value: "a" }, "A"), m("option", { value: "b" }, "B"))
    ))
  it.effect("button", () =>
    expectParity(
      (h) => Input(h, { component: "button", type: "button", pointer: true, children: "Pick" }),
      m(MInput, { component: "button", type: "button", pointer: true }, "Pick")
    ))
  it.effect("div", () =>
    expectParity(
      (h) => Input(h, { component: "div", children: h.span("inner") }),
      m(MInput, { component: "div" }, m("span", null, "inner"))
    ))
  it.effect("clear section with a right section", () =>
    expectParity(
      (h) =>
        renderInputFrame(h, h.input, { ...frameDefaults, rightSection: "R" }, {
          box: true,
          clear: { section: InputClearButton(h, {}), clearable: true }
        }),
      m(MInput, { rightSection: "R", __clearSection: m(MInput.ClearButton), __clearable: true })
    ))
  it.effect("clear section alone, lg", () =>
    expectParity(
      (h) =>
        renderInputFrame(h, h.input, { ...frameDefaults, size: "lg" }, {
          box: true,
          clear: { section: InputClearButton(h, { size: "lg" }), clearable: true, defaultRightSection: "D" }
        }),
      m(MInput, {
        size: "lg",
        __clearSection: m(MInput.ClearButton),
        __clearable: true,
        __defaultRightSection: "D"
      })
    ))
  it.effect("clear section modes", () =>
    Effect.gen(function*() {
      for (const mode of ["rightSection", "clear"] as const) {
        yield* expectParity(
          (h) =>
            renderInputFrame(h, h.input, { ...frameDefaults, rightSection: "R" }, {
              box: true,
              clear: { section: InputClearButton(h, {}), clearable: true, mode }
            }),
          m(MInput, { rightSection: "R", __clearSection: m(MInput.ClearButton), __clearable: true, __clearSectionMode: mode })
        )
      }
    }))
  it.effect("not clearable", () =>
    expectParity(
      (h) =>
        renderInputFrame(h, h.input, frameDefaults, {
          box: true,
          clear: { section: InputClearButton(h, {}), clearable: false, defaultRightSection: "D" }
        }),
      m(MInput, { __clearSection: m(MInput.ClearButton), __clearable: false, __defaultRightSection: "D" })
    ))
})

describe("Input parts parity", () => {
  it.effect("label", () =>
    expectParity(
      (h) => InputLabel(h, { required: true, htmlFor: "x", size: "lg" }).children("Label"),
      m(MInput.Label, { required: true, htmlFor: "x", size: "lg" }, "Label")
    ))
  it.effect("label div", () =>
    expectParity(
      (h) => InputLabel(h, { labelElement: "div", htmlFor: "x" }).children("Label"),
      m(MInput.Label, { labelElement: "div", htmlFor: "x" }, "Label")
    ))
  it.effect("label style props", () =>
    expectParity(
      (h) => InputLabel(h, { mt: "xs", className: "l", id: "lab" }).children("Label"),
      m(MInput.Label, { mt: "xs", className: "l", id: "lab" }, "Label")
    ))
  it.effect("description", () =>
    expectParity(
      (h) => InputDescription(h, { size: "xs" }).children("Desc"),
      m(MInput.Description, { size: "xs" }, "Desc")
    ))
  it.effect("error", () => expectParity((h) => InputError(h).children("Err"), m(MInput.Error, null, "Err")))
  it.effect("success", () =>
    expectParity((h) => InputSuccess(h, { size: "md" }).children("Ok"), m(MInput.Success, { size: "md" }, "Ok")))
  it.effect("placeholder", () =>
    expectParity(
      (h) => InputPlaceholder(h, { error: true }).children("Pick"),
      m(MInput.Placeholder, { error: true }, "Pick")
    ))
  it.effect("clear button", () => expectParity((h) => InputClearButton(h), m(MInput.ClearButton)))
  it.effect("clear button size and label", () =>
    expectParity(
      (h) => InputClearButton(h, { size: "lg", "aria-label": "Clear", style: { color: "red" } }),
      m(MInput.ClearButton, { size: "lg", "aria-label": "Clear", style: { color: "red" } })
    ))
  it.effect("wrapper", () =>
    expectParity(
      (h) =>
        InputWrapper(h, {
          id: "w",
          label: "Label",
          description: "Desc",
          error: "Err",
          required: true,
          size: "md",
          children: h.span("control")
        }),
      m(MInput.Wrapper, { id: "w", label: "Label", description: "Desc", error: "Err", required: true, size: "md" }, m("span", null, "control"))
    ))
  it.effect("wrapper success", () =>
    expectParity(
      (h) => InputWrapper(h, { id: "w", label: "Label", success: "Looks good", children: h.span("c") }),
      m(MInput.Wrapper, { id: "w", label: "Label", success: "Looks good" }, m("span", null, "c"))
    ))
  it.effect("wrapper order and asterisk", () =>
    expectParity(
      (h) =>
        InputWrapper(h, {
          id: "w",
          label: "Label",
          description: "Desc",
          withAsterisk: true,
          inputWrapperOrder: ["label", "input", "description", "error"],
          children: h.span("control")
        }),
      m(MInput.Wrapper, {
        id: "w",
        label: "Label",
        description: "Desc",
        withAsterisk: true,
        inputWrapperOrder: ["label", "input", "description", "error"]
      }, m("span", null, "control"))
    ))
  it.effect("wrapper with a div label keeps its id on the root", () =>
    expectParity(
      (h) => InputWrapper(h, { id: "w", label: "Label", labelElement: "div", children: h.span("c") }),
      m(MInput.Wrapper, { id: "w", label: "Label", labelElement: "div" }, m("span", null, "c"))
    ))
})

describe("TextInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label description error required", { label: "Email", description: "Work email", error: "Invalid", required: true }],
    ["boolean error", { label: "Email", error: true }],
    ["success message", { label: "Email", success: "Available" }],
    ["boolean success", { success: true }],
    ["asterisk only", { label: "Email", withAsterisk: true }],
    ["required without asterisk", { label: "Email", required: true, withAsterisk: false }],
    ["disabled", { label: "Email", disabled: true, placeholder: "you@example.com" }],
    ["sizes", { label: "Email", description: "D", error: "E", size: "xl", radius: "md" }],
    ["xs", { label: "Email", size: "xs" }],
    ["filled", { variant: "filled", label: "Email" }],
    ["unstyled variant", { variant: "unstyled", label: "Email" }],
    ["sections", { leftSection: "@", rightSection: "R", leftSectionWidth: 30, rightSectionPointerEvents: "auto" }],
    ["loading", { loading: true, label: "Email" }],
    ["style props", { mt: "xl", className: "outer", style: { color: "red" }, label: "Email" }],
    ["responsive style props", { label: "Email", mt: { base: 4, sm: "md" }, maw: { base: 200, lg: 400 } }],
    ["order", { label: "Email", description: "D", error: "E", inputWrapperOrder: ["input", "label", "error", "description"] }],
    ["order without error", { label: "Email", description: "D", error: "E", inputWrapperOrder: ["label", "input"] }],
    ["part props", {
      label: "Email",
      description: "D",
      error: "E",
      labelProps: { className: "lp" },
      descriptionProps: { id: "custom-desc" },
      errorProps: { className: "ep", size: "xs" }
    }],
    ["classNames", { label: "Email", classNames: { input: "ci", label: "cl", wrapper: "cw", root: "cr", description: "cd" }, description: "D" }],
    ["styles", { label: "Email", styles: { label: { color: "red" }, input: { color: "blue" } } }],
    ["value and type", { value: "a@b.c", type: "email", name: "email", autoComplete: "email", onChange: noop }],
    ["aria-label", { "aria-label": "Search" }],
    ["unstyled", { label: "Email", unstyled: true, error: "E" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => TextInput(h, { id: "f", ...props } as any), m(MTextInput, { id: "f", ...props })))
  }
  // Mantine leaks `labelElement` onto the <input> as an attribute and keeps the <label>.
  it.effect("labelElement is the wrapper's alone", () =>
    expectParity(
      (h) => TextInput(h, { id: "f", label: "Email", labelElement: "div" }),
      m(MTextInput, { id: "f", label: "Email", labelElement: "div" }),
      { mantineQuirks: ["labelelement"] }
    ))
  it.effect("InputBase", () =>
    expectParity(
      (h) => InputBase(h, { id: "f", label: "Base", error: "E" }),
      m(MInputBase, { id: "f", label: "Base", error: "E" })
    ))
  it.effect("InputBase as a button", () =>
    expectParity(
      (h) => InputBase(h, { id: "f", label: "Base", component: "button", type: "button", pointer: true, children: "Pick" }),
      m(MInputBase, { id: "f", label: "Base", component: "button", type: "button", pointer: true }, "Pick")
    ))
  it.effect("theme default props of Input, InputWrapper and TextInput", () =>
    expectParity(
      (h) =>
        TextInput(h, {
          id: "f",
          label: "Email",
          theme: {
            ...DEFAULT_THEME,
            components: {
              Input: { defaultProps: { variant: "filled" } },
              InputWrapper: { defaultProps: { inputWrapperOrder: ["label", "input", "description"] } },
              TextInput: { defaultProps: { size: "lg" } }
            }
          }
        } as any),
      m(MTextInput, { id: "f", label: "Email" }),
      {
        theme: {
          components: {
            Input: { defaultProps: { variant: "filled" } },
            InputWrapper: { defaultProps: { inputWrapperOrder: ["label", "input", "description"] } },
            TextInput: { defaultProps: { size: "lg" } }
          }
        }
      }
    ))
})

describe("Textarea parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label error resize", { label: "Bio", error: "Too long", resize: "vertical", value: "x", onChange: noop }],
    ["rows size", { label: "Bio", rows: 6, size: "lg", placeholder: "About you" }],
    ["autosize", { label: "Bio", autosize: true, minRows: 2, maxRows: 4 }],
    ["autosize without maxRows", { label: "Bio", autosize: true, minRows: 3 }],
    ["filled disabled", { variant: "filled", disabled: true, label: "Bio" }],
    ["style props", { mt: "md", className: "t", label: "Bio" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Textarea(h, { id: "t", ...props } as any), m(MTextarea, { id: "t", ...props })))
  }
  it.effect("bottom section", () =>
    expectParity(
      (h) => Textarea(h, { id: "t", label: "Bio", bottomSection: h.span("0/100"), bottomSectionProps: { className: "bs" } }),
      m(MTextarea, { id: "t", label: "Bio", bottomSection: m("span", null, "0/100"), bottomSectionProps: { className: "bs" } })
    ))
})

describe("TextInput behaviour", () => {
  const TextInputMessage = UiSchema.TaggedEnum({
    UpdatedEmail: { value: Schema.String },
    FocusedEmail: {},
    BlurredEmail: {}
  })
  const EmailForm = Html.component({
    name: "EmailForm",
    model: Schema.Struct({ email: Schema.String, log: Schema.String }),
    message: TextInputMessage
  }).make({
    init: () => ({ email: "", log: "" }),
    update: ($, message) =>
      TextInputMessage.match(message, {
        UpdatedEmail: ({ value }) => ({ ...$.model, email: value }),
        FocusedEmail: () => ({ ...$.model, log: $.model.log + "focus;" }),
        BlurredEmail: () => ({ ...$.model, log: $.model.log + "blur;" })
      }),
    view: (h, model) =>
      h.div.children(
        TextInput(h, {
          label: "Email",
          value: model.email,
          onChange: (value) => TextInputMessage.UpdatedEmail({ value }),
          onFocus: TextInputMessage.FocusedEmail(),
          onBlur: TextInputMessage.BlurredEmail()
        }),
        TextInput(h, { label: "Locked", value: "x", disabled: true, onChange: (value) => TextInputMessage.UpdatedEmail({ value }) }),
        h.output.children(`${model.email}|${model.log}`)
      )
  })
  const email = HtmlLocator.role("textbox", { name: "Email" })

  it.effect("typing sends the new value; focus and blur send their messages", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(EmailForm, {})
      s.focus(email)
        .type(email, "ada@example.com")
        .blur(email)
        .expect(email).toHaveValue("ada@example.com")
        .expect(Locator.tag("output")).toHaveText("ada@example.com|focus;blur;")
        .expect(HtmlLocator.label("Locked")).toBeDisabled()
    }))
})

describe("Textarea autosize", () => {
  const BioMessage = UiSchema.TaggedEnum({ UpdatedBio: { value: Schema.String } })
  const Bio = Html.component({
    name: "Bio",
    model: Schema.Struct({ bio: Schema.String }),
    message: BioMessage
  }).make({
    init: () => ({ bio: "" }),
    update: (_, { value }) => ({ bio: value }),
    view: (h, model) =>
      Textarea(h, {
        label: "Bio",
        autosize: true,
        minRows: 2,
        maxRows: 6,
        placeholder: "About you",
        value: model.bio,
        onChange: (value) => BioMessage.UpdatedBio({ value })
      })
  })
  const bio = HtmlLocator.label("Bio")

  it.effect("the mount follows the value and the rows", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Bio, {})
      s.expectMount(AutosizeTextarea({ value: "", placeholder: "About you", minRows: 2, maxRows: 6 }))
        .expect(bio).toHaveAttribute("rows", "2")
        .type(bio, "one\ntwo\nthree")
        .expectMount(AutosizeTextarea({ value: "one\ntwo\nthree", placeholder: "About you", minRows: 2, maxRows: 6 }))
    }))

})

describe("Textarea autosize in the browser host", () => {
  const wait = (ms = 5) => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const NoteMessage = UiSchema.TaggedEnum({ UpdatedNote: { value: Schema.String } })
  const Note = Html.component({
    name: "Note",
    model: Schema.Struct({ note: Schema.String }),
    message: NoteMessage
  }).make({
    init: () => ({ note: "" }),
    update: (_, { value }) => ({ note: value }),
    view: (h, model) =>
      Textarea(h, {
        id: "note",
        autosize: true,
        minRows: 2,
        value: model.note,
        onChange: (value) => NoteMessage.UpdatedNote({ value })
      })
  })

  it.live("writes the measured height on the textarea, important, as Mantine", () =>
    Effect.gen(function*() {
      // happy-dom computes no layout: give textareas a box and a 20px line.
      Object.defineProperty(HTMLTextAreaElement.prototype, "scrollHeight", {
        configurable: true,
        get(this: HTMLTextAreaElement) {
          return this.value.split("\n").length * 20 + 10
        }
      })
      document.head.innerHTML = `<style>textarea { box-sizing: border-box; padding-top: 5px; padding-bottom: 5px; border-top-width: 1px; border-bottom-width: 1px; }</style>`
      document.body.innerHTML = `<main id="app"></main>`
      yield* BrowserHost.mountEffect(Note, {}, document.getElementById("app")!)
      yield* wait()
      const node = document.getElementById("note") as HTMLTextAreaElement
      // Two rows of 20px, 10px of padding and 2px of border.
      assert.strictEqual(node.style.getPropertyValue("height"), "52px")
      assert.strictEqual(node.style.getPropertyPriority("height"), "important")
      // The hidden measuring copy is Mantine's.
      assert.isNotNull(document.querySelector("textarea[aria-label='autosize measurement']"))
      node.value = "1\n2\n3\n4"
      node.dispatchEvent(new InputEvent("input", { bubbles: true }))
      yield* wait()
      assert.strictEqual(node.style.getPropertyValue("height"), "92px")
    }).pipe(Effect.scoped))
})
