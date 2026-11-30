import { PinInput as MPinInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { ManagePinFocus, PinInput } from "../src/components/PinInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("PinInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value length name", { value: "12", length: 6, name: "code" }],
    ["number", { type: "number", value: "4" }],
    ["mask", { mask: true, value: "ab" }],
    ["regexp type, inputType, inputMode", { type: /^[a-f]+$/, inputType: "text", inputMode: "numeric" }],
    ["placeholder aria-label", { placeholder: "-", ariaLabel: "Code" }],
    ["error", { error: true }],
    ["disabled", { disabled: true, value: "1" }],
    ["readOnly", { readOnly: true, value: "1" }],
    ["sizes radius gap", { size: "xl", radius: "md", gap: "lg" }],
    ["filled variant", { variant: "filled" }],
    ["no one-time-code", { oneTimeCode: false }],
    ["style props classNames", { mt: "md", className: "extra", classNames: { pinInput: "cell", input: "field", root: "grp" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => PinInput(h, { id: "pin", manageFocus: false, ...props } as any),
        m(MPinInput, { id: "pin", onChange: noop, ...props })
      ))
  }
})

describe("PinInput behaviour", () => {
  const PinMessage = UiSchema.TaggedEnum({ UpdatedCode: { code: Schema.String } })
  const Verify = Html.component({
    name: "Verify",
    model: Schema.Struct({ code: Schema.String }),
    message: PinMessage
  }).make({
    init: () => ({ code: "" }),
    update: (_, { code }) => ({ code }),
    view: (h, model) =>
      h.div.children(
        PinInput(h, {
          id: "pin",
          type: "number",
          length: 4,
          value: model.code,
          onChange: (code) => PinMessage.UpdatedCode({ code })
        }),
        h.output.children(model.code)
      )
  })
  const cell = (n: number) => Locator.attr("id", `pin-${n}`)
  const mount = ManagePinFocus({ pattern: "^[0-9]+$", flags: "", numeric: false })

  it.effect("typing fills cells and sends the code", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Verify, {})
      s.expectMount(mount)
        .type(cell(1), "4")
        .type(cell(2), "2")
        .expect(Locator.tag("output")).toHaveText("42")
        .expect(cell(2)).toHaveValue("2")
        // A letter doesn't match `type: "number"`: the cell clears.
        .type(cell(3), "x")
        .expect(cell(3)).toHaveValue("")
        .expect(Locator.tag("output")).toHaveText("42")
        // Typing into a filled cell replaces its character.
        .type(cell(1), "47")
        .expect(Locator.tag("output")).toHaveText("72")
        .keydown(cell(2), "Delete")
        .expect(Locator.tag("output")).toHaveText("7")
        .expect(HtmlLocator.role("group")).toHaveAttribute("id", "pin")
    }))

  it.effect("a pasted code fills every cell", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Verify, {})
      s.expectMount(mount)
        .fire(cell(1), "paste", { text: "1234", files: [] })
        .expect(Locator.tag("output")).toHaveText("1234")
        .expect(cell(4)).toHaveValue("4")
    }))
})
