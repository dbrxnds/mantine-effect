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
    ["boolean error", { error: true }],
    ["disabled lg radius", { disabled: true, size: "lg", radius: "xl", error: "E" }],
    ["left section", { leftSection: "@", leftSectionWidth: 30 }],
    ["right section replaces toggle", { rightSection: "R" }],
    ["style props and classNames", {
      mt: "md",
      className: "outer",
      classNames: { innerInput: "ii", input: "in", visibilityToggle: "vt", label: "lb" },
      label: "Password"
    }],
    ["filled placeholder autocomplete", { variant: "filled", placeholder: "Password", autoComplete: "new-password", name: "pw" }],
    ["toggle props", { visibilityToggleButtonProps: { "aria-label": "Show password" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => PasswordInput(h, { id: "p", ...props } as any), m(MPasswordInput, { id: "p", ...props })))
  }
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
          onVisibilityChange: (visible) => LoginMessage.ToggledPasswordVisibility({ visible }),
          visibilityToggleButtonProps: { "aria-label": "Toggle password visibility" }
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
})
