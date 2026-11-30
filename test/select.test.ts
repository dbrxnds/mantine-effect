// @vitest-environment happy-dom
import { Select as MSelect } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Combobox as KitCombobox, ComboboxEvents } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Select } from "../src/components/Select.ts"
import { m } from "./parity.ts"
import { comboboxParityOptions, expectOverlayParity } from "./overlayParity.ts"

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }]
const base = { comboboxProps: { withinPortal: false, transitionProps: { duration: 0 } } }

describe("Select parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["closed, nothing selected", { label: "Framework", placeholder: "Pick one" }],
    ["opened with a value", { label: "Framework", value: "effect", dropdownOpened: true }],
    ["check icon on the right, size lg", { label: "F", value: "React", dropdownOpened: true, checkIconPosition: "right", size: "lg" }],
    ["no check icon, description and error", { label: "F", description: "Pick", error: "Required", value: "React", dropdownOpened: true, withCheckIcon: false }],
    ["searchable, filtered", { label: "F", searchable: true, searchValue: "sv", dropdownOpened: true }],
    ["nothing found", { label: "F", searchable: true, searchValue: "zzz", dropdownOpened: true, nothingFoundMessage: "Nothing found" }],
    ["groups", { label: "F", value: "a", dropdownOpened: true, data: [{ group: "One", items: ["a", "b"] }, { group: "Two", items: ["c"] }] }],
    ["disabled", { label: "F", disabled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Select(h, { data, value: null, dropdownOpened: false, ...(props as any) }),
        m(MSelect, { data, value: null, ...base, ...props }),
        comboboxParityOptions
      ))
  }
})

const FormMessage = UiSchema.TaggedEnum({
  RequestedOpenFramework: {},
  RequestedCloseFramework: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) }
})

const Form = Html.component({
  name: "Form",
  model: Schema.Struct({ open: Schema.Boolean, framework: Schema.NullOr(Schema.String) }),
  message: FormMessage
}).make({
  init: () => ({ open: false, framework: null }),
  update: {
    RequestedOpenFramework: ($) => $.evolve({ open: true }),
    RequestedCloseFramework: ($) => $.evolve({ open: false }),
    PickedFramework: ($, { value }) => $.evolve({ framework: value })
  },
  view: (h, model) =>
    h.div(
      h.p(`framework: ${model.framework ?? "none"}`),
      Select(h, {
        label: "Framework",
        data,
        value: model.framework,
        onChange: (value) => FormMessage.PickedFramework({ value }),
        dropdownOpened: model.open,
        onDropdownOpen: FormMessage.RequestedOpenFramework(),
        onDropdownClose: FormMessage.RequestedCloseFramework()
      })
    )
})

describe("Select behaviour", () => {
  it.effect("open, pick and close reach the caller; picking again deselects", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Form, {})
      s.childEmit(KitCombobox, ComboboxEvents.RequestedOpen({ reason: "input-press" as any }))
        .expect(Locator.className("mantine-Select-input")).toHaveAttributes({ "data-expanded": "true" })
        .childEmit(KitCombobox, ComboboxEvents.Picked({ value: "effect", reason: "item-press" as any }))
        .childEmit(KitCombobox, ComboboxEvents.RequestedClose({ reason: "item-press" as any }))
        .expect(Locator.text("framework: effect")).toExist()
        .expect(Locator.className("mantine-Select-input")).toHaveValue("Effect UI")
        .childEmit(KitCombobox, ComboboxEvents.Picked({ value: "effect", reason: "item-press" as any }))
        .expect(Locator.text("framework: none")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("pressing an option picks it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        yield* play.keydown(Locator.className("mantine-Select-input"), "ArrowDown")
        yield* play.expect(Locator.className("mantine-Select-input")).toHaveAttributes({ "data-expanded": "true" })
        yield* play.click(Locator.text("Svelte"))
        yield* play.expect(Locator.text("framework: Svelte")).toExist()
        yield* play.expect(Locator.className("mantine-Select-input")).toHaveAttributes({ "data-expanded": false })
      }))
  })
})
