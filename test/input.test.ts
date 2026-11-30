import {
  Input as MInput,
  InputBase as MInputBase,
  Textarea as MTextarea,
  TextInput as MTextInput
} from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  Input,
  InputBase,
  InputDescription,
  InputError,
  InputLabel,
  InputPlaceholder,
  InputWrapper
} from "../src/components/Input.ts"
import { Textarea } from "../src/components/Textarea.ts"
import { TextInput } from "../src/components/TextInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("Input parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["filled lg radius", { variant: "filled", size: "lg", radius: "xl", placeholder: "Type" }],
    ["error disabled required", { error: true, disabled: true, required: true }],
    ["error without styles", { error: true, withErrorStyles: false }],
    ["pointer multiline", { pointer: true, multiline: true }],
    ["section widths", { leftSectionWidth: 40, rightSectionWidth: "3rem", rightSectionPointerEvents: "all" }],
    ["style props", { mt: "md", w: 200, className: "extra", id: "field" }],
    ["unstyled", { variant: "unstyled" }],
    ["no aria", { withAria: false, error: true, disabled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Input(h, props as any), m(MInput, props)))
  }
  it.effect("sections", () =>
    expectParity(
      (h) => Input(h, { leftSection: "@", rightSection: h.b("R"), rightSectionProps: { className: "rs" } }),
      m(MInput, { leftSection: "@", rightSection: m("b", null, "R"), rightSectionProps: { className: "rs" } })
    ))
  it.effect("value", () =>
    expectParity(
      (h) => Input(h, { value: "abc", name: "q", readOnly: true }),
      m(MInput, { value: "abc", name: "q", readOnly: true, onChange: noop })
    ))
  it.effect("textarea", () =>
    expectParity(
      (h) => Input(h, { component: "textarea", value: "t" }),
      m(MInput, { component: "textarea", value: "t", onChange: noop })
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
  it.effect("description", () =>
    expectParity(
      (h) => InputDescription(h, { size: "xs" }).children("Desc"),
      m(MInput.Description, { size: "xs" }, "Desc")
    ))
  it.effect("error", () =>
    expectParity((h) => InputError(h).children("Err"), m(MInput.Error, null, "Err")))
  it.effect("placeholder", () =>
    expectParity(
      (h) => InputPlaceholder(h, { error: true }).children("Pick"),
      m(MInput.Placeholder, { error: true }, "Pick")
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
})

describe("TextInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label description error required", { label: "Email", description: "Work email", error: "Invalid", required: true }],
    ["boolean error", { label: "Email", error: true }],
    ["asterisk only", { label: "Email", withAsterisk: true }],
    ["required without asterisk", { label: "Email", required: true, withAsterisk: false }],
    ["disabled", { label: "Email", disabled: true, placeholder: "you@example.com" }],
    ["sizes", { label: "Email", description: "D", size: "xl", radius: "md" }],
    ["filled", { variant: "filled", label: "Email" }],
    ["sections", { leftSection: "@", rightSection: "R", leftSectionWidth: 30 }],
    ["style props", { mt: "xl", className: "outer", style: { color: "red" }, label: "Email" }],
    ["order", { label: "Email", description: "D", error: "E", inputWrapperOrder: ["input", "label", "error", "description"] }],
    ["part props", { label: "Email", description: "D", labelProps: { className: "lp" }, descriptionProps: { id: "custom-desc" } }],
    ["classNames", { label: "Email", classNames: { input: "ci", label: "cl", wrapper: "cw", root: "cr" } }],
    ["value and type", { value: "a@b.c", type: "email", name: "email", autoComplete: "email", onChange: noop }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => TextInput(h, { id: "f", ...props } as any), m(MTextInput, { id: "f", ...props })))
  }
  it.effect("InputBase", () =>
    expectParity(
      (h) => InputBase(h, { id: "f", label: "Base", error: "E" }),
      m(MInputBase, { id: "f", label: "Base", error: "E" })
    ))
})

describe("Textarea parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label error resize", { label: "Bio", error: "Too long", resize: "vertical", value: "x", onChange: noop }],
    ["rows size", { label: "Bio", rows: 6, size: "lg", placeholder: "About you" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Textarea(h, { id: "t", ...props } as any), m(MTextarea, { id: "t", ...props })))
  }
})

describe("TextInput behaviour", () => {
  const TextInputMessage = UiSchema.TaggedEnum({ UpdatedEmail: { value: Schema.String } })
  const EmailForm = Html.component({
    name: "EmailForm",
    model: Schema.Struct({ email: Schema.String }),
    message: TextInputMessage
  }).make({
    init: () => ({ email: "" }),
    update: (_, { value }) => ({ email: value }),
    view: (h, model) =>
      h.div.children(
        TextInput(h, {
          label: "Email",
          value: model.email,
          onChange: (value) => TextInputMessage.UpdatedEmail({ value })
        }),
        h.output.children(model.email)
      )
  })
  const email = HtmlLocator.role("textbox", { name: "Email" })

  it.effect("typing sends the new value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(EmailForm, {})
      s.type(email, "ada@example.com")
        .expect(email).toHaveValue("ada@example.com")
        .expect(Locator.tag("output")).toHaveText("ada@example.com")
    }))
})
