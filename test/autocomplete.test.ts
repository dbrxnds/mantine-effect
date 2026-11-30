// @vitest-environment happy-dom
import { Autocomplete as MAutocomplete } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Autocomplete } from "../src/components/Autocomplete.ts"
import { ComboboxStore, ComboboxStoreEvents } from "../src/components/Combobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

const data = ["Paris", "Lyon", "Nantes", { value: "mrs", label: "Marseille" }]
const base = { comboboxProps: { withinPortal: false } }

describe("Autocomplete parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["closed", { label: "City", value: "", placeholder: "Type" }],
    ["opened, all suggestions", { label: "City", value: "", dropdownOpened: true }],
    ["opened, filtered", { label: "City", value: "an", dropdownOpened: true, size: "md" }],
    ["nothing matches: hidden", { label: "City", value: "zzz", dropdownOpened: true }],
    ["groups and limit", { label: "City", value: "", dropdownOpened: true, limit: 2, data: [{ group: "FR", items: ["Paris", "Lyon"] }, { group: "DE", items: ["Berlin"] }] }],
    ["maxDropdownHeight", { label: "City", value: "", dropdownOpened: true, maxDropdownHeight: 100 }],
    ["withScrollArea false", { label: "City", value: "", dropdownOpened: true, withScrollArea: false }],
    ["clearable with text", { label: "City", value: "Pa", clearable: true }],
    ["clearable with a right section", { label: "City", value: "Pa", clearable: true, rightSection: "R" }],
    ["clearable, empty", { label: "City", value: "", clearable: true }],
    ["disabled", { label: "City", value: "Pa", disabled: true }],
    ["read only", { label: "City", value: "Pa", readOnly: true, dropdownOpened: true }],
    ["aria-label, no label", { "aria-label": "City", value: "", dropdownOpened: true }],
    ["description, error, name", { label: "City", description: "d", error: "e", name: "city", value: "" }],
    ["dropdown position and offset", { label: "City", value: "", dropdownOpened: true, comboboxProps: { withinPortal: false, position: "top", offset: 2, shadow: "md" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Autocomplete(h, { data, dropdownOpened: false, ...(props as any) }),
        m(MAutocomplete, { data, ...base, ...props, comboboxProps: { ...base.comboboxProps, ...(props.comboboxProps as object) } }),
        comboboxParity
      ))
  }
  it.effect("renderOption and custom filter", () => {
    const filter = ({ options, search }: any) => options.filter((o: any) => o.label.toLowerCase().endsWith(search.toLowerCase()))
    return expectOverlayParity(
      (h) =>
        Autocomplete(h, {
          data,
          value: "s",
          dropdownOpened: true,
          filter,
          renderOption: ({ option }) => h.i.children(option.label)
        }),
      m(MAutocomplete, { data, value: "s", dropdownOpened: true, filter, renderOption: ({ option }: any) => m("i", null, option.label), ...base }),
      comboboxParity
    )
  })
})

const CityMessage = UiSchema.TaggedEnum({
  RequestedOpenCity: {},
  RequestedCloseCity: {},
  UpdatedCity: { city: Schema.String },
  SubmittedCity: { value: Schema.String },
  ClearedCity: {}
})

const City = Html.component({
  name: "City",
  props: Schema.Struct({ selectFirst: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ open: Schema.Boolean, city: Schema.String, submitted: Schema.String, cleared: Schema.Number }),
  message: CityMessage
}).make({
  init: () => ({ open: false, city: "", submitted: "", cleared: 0 }),
  update: {
    RequestedOpenCity: ($) => $.evolve({ open: true }),
    RequestedCloseCity: ($) => $.evolve({ open: false }),
    UpdatedCity: ($, { city }) => $.evolve({ city }),
    SubmittedCity: ($, { value }) => $.evolve({ submitted: value }),
    ClearedCity: ($) => $.evolve({ cleared: (n) => n + 1 })
  },
  view: (h, model) =>
    h.div(
      h.p(`city: ${model.city}`),
      h.p(`submitted: ${model.submitted}`),
      h.p(`cleared: ${model.cleared}`),
      Autocomplete(h, {
        label: "City",
        data,
        value: model.city,
        onChange: (city) => CityMessage.UpdatedCity({ city }),
        onOptionSubmit: (value) => CityMessage.SubmittedCity({ value }),
        dropdownOpened: model.open,
        onDropdownOpen: CityMessage.RequestedOpenCity(),
        onDropdownClose: CityMessage.RequestedCloseCity(),
        clearable: true,
        onClear: CityMessage.ClearedCity(),
        selectFirstOptionOnChange: h.props.selectFirst
      })
    )
})

describe("Autocomplete behaviour", () => {
  it.effect("typing and picking reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(City, {})
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedSearch({ search: "Ma", reason: "input-change" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedOpen({ reason: "input-change" }))
        .expect(Locator.text("Marseille")).toExist()
        .expect(Locator.text("Paris")).toBeAbsent()
        .childEmit(ComboboxStore, ComboboxStoreEvents.Picked({ value: "mrs" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: "mrs", reason: "item-press" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedClose({ reason: "item-press" }))
        .expect(Locator.text("city: Marseille")).toExist()
        .expect(Locator.text("submitted: mrs")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("typing filters, pressing a suggestion fills the input", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(City, {})
        yield* play.type(Locator.className("mantine-Autocomplete-input"), "ly")
        yield* play.expect(Locator.text("city: ly")).toExist()
        yield* play.click(Locator.text("Lyon"))
        yield* play.expect(Locator.text("city: Lyon")).toExist()
        yield* play.expect(Locator.text("submitted: Lyon")).toExist()
      }))

    it.effect("selectFirstOptionOnChange: Enter picks the first match", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(City, { selectFirst: true })
        const input = Locator.className("mantine-Autocomplete-input")
        yield* play.type(input, "na")
        yield* play.expect(Locator.attr("data-combobox-selected", "true")).toExist()
        yield* play.keydown(input, "Enter")
        yield* play.expect(Locator.text("city: Nantes")).toExist()
      }))

    it.effect("the clear button empties the text", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(City, {})
        yield* play.type(Locator.className("mantine-Autocomplete-input"), "Pa")
        yield* play.click(Locator.className("mantine-InputClearButton-root"))
        yield* play.expect(Locator.text("city: ")).toExist()
        yield* play.expect(Locator.text("cleared: 1")).toExist()
      }))
  })
})
