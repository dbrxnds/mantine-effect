import { PasswordInput as MPasswordInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { PasswordInput } from "../src/components/PasswordInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("PasswordInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label value", { label: "Password", value: "secret", onChange: noop }],
    ["visible", { label: "Password", visible: true }],
    ["description error required", { label: "Password", description: "8+ chars", error: "Too short", required: true }],
    ["success", { label: "Password", success: "Strong" }],
    ["boolean error", { error: true }],
    ["disabled lg radius", { disabled: true, size: "lg", radius: "xl", error: "E" }],
    ["xs filled", { size: "xs", variant: "filled" }],
    ["left section", { leftSection: "@", leftSectionWidth: 30 }],
    ["right section replaces toggle", { rightSection: "R" }],
    ["null right section keeps the toggle", { rightSection: null }],
    ["right section props", { rightSectionWidth: 50, rightSectionPointerEvents: "none", rightSectionProps: { className: "rs" } }],
    ["loading", { loading: true }],
    ["style props and classNames", {
      mt: "md",
      className: "outer",
      classNames: { innerInput: "ii", input: "in", visibilityToggle: "vt", label: "lb", root: "rt", wrapper: "wr" },
      label: "Password"
    }],
    ["responsive style props", { mt: { base: 4, md: "lg" }, w: { base: 100, sm: 300 } }],
    ["styles", { styles: { innerInput: { color: "red" }, visibilityToggle: { opacity: "0.5" } } }],
    ["filled placeholder autocomplete", { variant: "filled", placeholder: "Password", autoComplete: "new-password", name: "pw" }],
    ["toggle props", { visibilityToggleButtonProps: { "aria-label": "Show password", variant: "light" } }],
    ["focusable toggle", { visibilityToggleFocusable: true }],
    ["order", { label: "Password", description: "D", inputWrapperOrder: ["label", "input", "description"] }],
    ["unstyled", { unstyled: true, label: "Password" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => PasswordInput(h, { id: "p", ...props } as any), m(MPasswordInput, { id: "p", ...props })))
  }
  it.effect("custom toggle icon", () =>
    expectParity(
      (h) => PasswordInput(h, { id: "p", visible: true, visibilityToggleIcon: (reveal) => h.span(reveal ? "hide" : "show") }),
      m(MPasswordInput, {
        id: "p",
        visible: true,
        visibilityToggleIcon: ({ reveal }: { reveal: boolean }) => m("span", null, reveal ? "hide" : "show")
      })
    ))
})

describe("PasswordInput behaviour", () => {
  const LoginMessage = UiSchema.TaggedEnum({
    UpdatedPassword: { value: Schema.String },
    ToggledPasswordVisibility: { visible: Schema.Boolean }
  })
  const Login = Html.component({
    name: "Login",
    model: Schema.Struct({ password: Schema.String, visible: Schema.Boolean }),
    message: LoginMessage
  }).make({
    init: () => ({ password: "", visible: false }),
    update: ($, message) =>
      LoginMessage.match(message, {
        UpdatedPassword: ({ value }) => ({ ...$.model, password: value }),
        ToggledPasswordVisibility: ({ visible }) => ({ ...$.model, visible })
      }),
    view: (h, model) =>
      h.div.children(
        PasswordInput(h, {
          label: "Password",
          value: model.password,
          onChange: (value) => LoginMessage.UpdatedPassword({ value }),
          visible: model.visible,
          onVisibilityChange: (visible) => LoginMessage.ToggledPasswordVisibility({ visible })
        }),
        h.output.children(model.visible ? "shown" : "hidden")
      )
  })
  const toggle = HtmlLocator.role("button", { name: "Toggle password visibility" })
  const field = HtmlLocator.label("Password")

  it.effect("the toggle sends the visibility it asks for, and the field follows", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Login, {})
      s.type(field, "hunter2")
        .expect(field).toHaveValue("hunter2")
        .expect(field).toHaveAttribute("type", "password")
        .expect(toggle).toHaveAttribute("tabindex", "-1")
        .click(toggle)
        .expect(Locator.tag("output")).toHaveText("shown")
        .expect(field).toHaveAttribute("type", "text")
        .expect(toggle).toHaveAttribute("aria-pressed", "true")
        .click(toggle)
        .expect(Locator.tag("output")).toHaveText("hidden")
        .expect(field).toHaveAttribute("type", "password")
    }))

  it.effect("the toggle keeps the field focused: mousedown is cancelled", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Login, {})
      s.fire(toggle, "mousedown", { button: 0 })
      assert.isTrue(s.defaultPrevented)
      s.expect(Locator.tag("output")).toHaveText("shown")
    }))

  it.effect("Space and Enter toggle; other keys don't", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Login, {})
      s.keydown(toggle, " ")
        .expect(Locator.tag("output")).toHaveText("shown")
        .keydown(toggle, "Enter")
        .expect(Locator.tag("output")).toHaveText("hidden")
        .keydown(toggle, "a")
        .expectIgnored()
        .expect(Locator.tag("output")).toHaveText("hidden")
    }))
})
