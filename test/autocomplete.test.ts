// @vitest-environment happy-dom
import { Autocomplete as MAutocomplete } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Autocomplete as KitAutocomplete, AutocompleteEvents } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Autocomplete } from "../src/components/Autocomplete.ts"
import { m } from "./parity.ts"
import { comboboxParityOptions, expectOverlayParity } from "./overlayParity.ts"

const data = ["Paris", "Lyon", "Nantes", { value: "mrs", label: "Marseille" }]
const base = { comboboxProps: { withinPortal: false, transitionProps: { duration: 0 } } }

describe("Autocomplete parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["closed", { label: "City", value: "", placeholder: "Type" }],
    ["opened, all suggestions", { label: "City", value: "", dropdownOpened: true }],
    ["opened, filtered", { label: "City", value: "an", dropdownOpened: true, size: "md" }],
    ["nothing matches: hidden", { label: "City", value: "zzz", dropdownOpened: true }],
    ["groups and limit", { label: "City", value: "", dropdownOpened: true, limit: 2, data: [{ group: "FR", items: ["Paris", "Lyon"] }, { group: "DE", items: ["Berlin"] }] }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Autocomplete(h, { data, dropdownOpened: false, ...(props as any) }),
        m(MAutocomplete, { data, ...base, ...props }),
        comboboxParityOptions
      ))
  }
})

const CityMessage = UiSchema.TaggedEnum({
  RequestedOpenCity: {},
  RequestedCloseCity: {},
  UpdatedCity: { city: Schema.String }
})

const City = Html.component({
  name: "City",
  model: Schema.Struct({ open: Schema.Boolean, city: Schema.String }),
  message: CityMessage
}).make({
  init: () => ({ open: false, city: "" }),
  update: {
    RequestedOpenCity: ($) => $.evolve({ open: true }),
    RequestedCloseCity: ($) => $.evolve({ open: false }),
    UpdatedCity: ($, { city }) => $.evolve({ city })
  },
  view: (h, model) =>
    h.div(
      h.p(`city: ${model.city}`),
      Autocomplete(h, {
        label: "City",
        data,
        value: model.city,
        onChange: (city) => CityMessage.UpdatedCity({ city }),
        dropdownOpened: model.open,
        onDropdownOpen: CityMessage.RequestedOpenCity(),
        onDropdownClose: CityMessage.RequestedCloseCity()
      })
    )
})

describe("Autocomplete behaviour", () => {
  it.effect("typing and picking reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(City, {})
      s.childEmit(KitAutocomplete, AutocompleteEvents.Updated({ value: "Ma", reason: "input-change" }))
        .childEmit(KitAutocomplete, AutocompleteEvents.RequestedOpen({ reason: "input-change" }))
        .expect(Locator.text("Marseille")).toExist()
        .expect(Locator.text("Paris")).toBeAbsent()
        .childEmit(KitAutocomplete, AutocompleteEvents.Updated({ value: "Marseille", reason: "item-press" }))
        .childEmit(KitAutocomplete, AutocompleteEvents.RequestedClose({ reason: "item-press" }))
        .expect(Locator.text("city: Marseille")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("typing filters, pressing a suggestion fills the input", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(City, {})
        yield* play.type(Locator.className("mantine-Autocomplete-input"), "ly")
        yield* play.expect(Locator.text("city: ly")).toExist()
        yield* play.click(Locator.text("Lyon"))
        yield* play.expect(Locator.text("city: Lyon")).toExist()
      }))
  })
})
