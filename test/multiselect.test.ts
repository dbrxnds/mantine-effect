// @vitest-environment happy-dom
import { MultiSelect as MMultiSelect } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { ComboboxStore, ComboboxStoreEvents } from "../src/components/Combobox.ts"
import { filterPickedValues, MultiSelect } from "../src/components/MultiSelect.ts"
import { PillsInputRequests, PillsInputRequestsEvents } from "../src/components/PillsInput.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"
import { assert } from "@effect/vitest"

// The kit's input group (the pills box) has `role="group"` and its own
// `data-placeholder` (nothing selected).
const pillsParity = {
  ...comboboxParity,
  ignoreWhere: (node: any, attr: string) =>
    comboboxParity.ignoreWhere?.(node, attr) === true ||
    ((attr === "role" || attr === "data-placeholder") && node.attrs["data-combobox-group"] !== undefined),
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-group"]
}

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }]
const base = { comboboxProps: { withinPortal: false } }

describe("MultiSelect parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["empty, placeholder", { label: "F", placeholder: "Pick" }],
    ["empty, no placeholder: hidden field", { label: "F" }],
    ["values as pills", { label: "F", value: ["React", "effect"] }],
    ["a disabled option's pill has no remove button", { label: "F", value: ["old"] }],
    ["opened, check icons", { label: "F", value: ["React"], dropdownOpened: true }],
    ["check icon right, aligned labels, size lg", { label: "F", value: ["React"], dropdownOpened: true, checkIconPosition: "right", withAlignedLabels: true, size: "lg" }],
    ["no check icon", { label: "F", value: ["React"], dropdownOpened: true, withCheckIcon: false }],
    ["hidePickedOptions", { label: "F", value: ["React"], dropdownOpened: true, hidePickedOptions: true }],
    ["searchable, filtered", { label: "F", searchable: true, searchValue: "sv", dropdownOpened: true }],
    ["nothing found", { label: "F", searchable: true, searchValue: "zzz", dropdownOpened: true, nothingFoundMessage: "Nothing" }],
    ["nothing found without message: hidden", { label: "F", searchable: true, searchValue: "zzz", dropdownOpened: true }],
    ["groups", { label: "F", value: ["a"], dropdownOpened: true, data: [{ group: "One", items: ["a", "b"] }, { group: "Two", items: ["c"] }] }],
    ["limit, maxDropdownHeight", { label: "F", dropdownOpened: true, limit: 2, maxDropdownHeight: 100 }],
    ["clearable with values", { label: "F", value: ["React"], clearable: true }],
    ["clearable, size xl", { label: "F", value: ["React"], clearable: true, size: "xl" }],
    ["clearable, clear mode", { label: "F", value: ["React"], clearable: true, clearSectionMode: "clear" }],
    ["disabled", { label: "F", value: ["React"], disabled: true }],
    ["read only", { label: "F", value: ["React"], readOnly: true }],
    ["error and description", { label: "F", error: "Required", description: "Pick some", value: ["React"] }],
    ["filled variant: contrast pills", { label: "F", value: ["React"], variant: "filled" }],
    ["required, name, divider", { label: "F", value: ["React", "Svelte"], required: true, name: "fw", hiddenInputValuesDivider: "|" }],
    ["unstyled", { label: "F", value: ["React"], dropdownOpened: true, unstyled: true }],
    ["classNames", { label: "F", value: ["React"], classNames: { pill: "p", pillsList: "pl", inputField: "if" } }],
    ["aria-label, no label", { "aria-label": "F", dropdownOpened: true }],
    ["radius, left section", { label: "F", radius: "xl", leftSection: "L", value: ["React"] }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => MultiSelect(h, { data, value: [], dropdownOpened: false, ...(props as any) }),
        m(MMultiSelect, { data, value: [], ...base, ...props }),
        pillsParity
      ))
  }
  it.effect("renderOption", () =>
    expectOverlayParity(
      (h) => MultiSelect(h, { data, value: ["React"], dropdownOpened: true, renderOption: ({ option, checked }) => h.b.children(`${option.label}${checked ? "!" : ""}`) }),
      m(MMultiSelect, { data, value: ["React"], dropdownOpened: true, ...base, renderOption: ({ option, checked }: any) => m("b", null, `${option.label}${checked ? "!" : ""}`) }),
      pillsParity
    ))
})

describe("filterPickedValues", () => {
  it("drops picked values, case-insensitively, in groups too", () => {
    assert.deepStrictEqual(
      filterPickedValues([{ value: "A", label: "A" }, { group: "g", items: [{ value: "b", label: "B" }, { value: "c", label: "C" }] }], ["a", "B "]),
      [{ group: "g", items: [{ value: "c", label: "C" }] }]
    )
  })
})

const FormMessage = UiSchema.TaggedEnum({
  RequestedOpenFrameworks: {},
  RequestedCloseFrameworks: {},
  PickedFrameworks: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RemovedFramework: { value: Schema.String },
  ReachedMaxFrameworks: {},
  ClearedFrameworks: {}
})

const Form = Html.component({
  name: "Form",
  props: Schema.Struct({ maxValues: Schema.optional(Schema.Number) }),
  model: Schema.Struct({
    open: Schema.Boolean,
    value: Schema.Array(Schema.String),
    search: Schema.String,
    log: Schema.Array(Schema.String)
  }),
  message: FormMessage
}).make({
  init: () => ({ open: false, value: [], search: "", log: [] }),
  update: {
    RequestedOpenFrameworks: ($) => $.evolve({ open: true }),
    RequestedCloseFrameworks: ($) => $.evolve({ open: false }),
    PickedFrameworks: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RemovedFramework: ($, { value }) => $.evolve({ log: (log) => [...log, `removed ${value}`] }),
    ReachedMaxFrameworks: ($) => $.evolve({ log: (log) => [...log, "max"] }),
    ClearedFrameworks: ($) => $.evolve({ log: (log) => [...log, "cleared"] })
  },
  view: (h, model) =>
    h.div(
      h.p(`value: ${model.value.join(",")}`),
      h.p(`search: ${model.search}`),
      h.p(`log: ${model.log.join(";")}`),
      MultiSelect(h, {
        label: "Frameworks",
        data,
        value: model.value,
        onChange: (value) => FormMessage.PickedFrameworks({ value }),
        onRemove: (value) => FormMessage.RemovedFramework({ value }),
        onMaxValues: FormMessage.ReachedMaxFrameworks(),
        maxValues: h.props.maxValues,
        dropdownOpened: model.open,
        onDropdownOpen: FormMessage.RequestedOpenFrameworks(),
        onDropdownClose: FormMessage.RequestedCloseFrameworks(),
        searchable: true,
        searchValue: model.search,
        onSearchChange: (search) => FormMessage.UpdatedSearch({ search }),
        clearable: true,
        onClear: FormMessage.ClearedFrameworks()
      })
    )
})

describe("MultiSelect behaviour", () => {
  it.effect("picks toggle values; maxValues stops adding", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Form, { maxValues: 1 })
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: ["React"], reason: "item-press" }))
        .expect(Locator.text("value: React")).toExist()
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: ["React", "Svelte"], reason: "item-press" }))
        .expect(Locator.text("value: React")).toExist()
        .expect(Locator.text("log: max")).toExist()
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: [], reason: "item-press" }))
        .expect(Locator.text("value: ")).toExist()
    }))

  it.effect("Escape and emptying the text keep the values", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Form, {})
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: ["React"], reason: "item-press" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: [], reason: "escape-key" }))
        .expect(Locator.text("value: React")).toExist()
    }))

  it.effect("Backspace requests go to onRemove then onChange", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Form, {})
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: ["React", "Svelte"], reason: "item-press" }))
        .childEmit(PillsInputRequests, PillsInputRequestsEvents.Removed({ value: "Svelte" }))
        .childEmit(PillsInputRequests, PillsInputRequestsEvents.RequestedValue({ value: ["React"] }))
        .expect(Locator.text("value: React")).toExist()
        .expect(Locator.text("log: removed Svelte")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    const field = Locator.className("mantine-MultiSelect-inputField")

    it.effect("typing filters; picking adds a pill and keeps the dropdown open", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        yield* play.type(field, "sv")
        yield* play.expect(Locator.text("search: sv")).toExist()
        yield* play.expect(Locator.text("React")).toBeAbsent()
        yield* play.click(Locator.text("Svelte"))
        yield* play.expect(Locator.text("value: Svelte")).toExist()
        yield* play.expect(Locator.className("mantine-MultiSelect-pill")).toExist()
      }))

    it.effect("keyboard: ArrowDown, Enter picks; picking again removes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        yield* play.keydown(field, "ArrowDown")
        yield* play.expect(Locator.attr("data-combobox-selected", "true")).toExist()
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("value: React")).toExist()
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("value: ")).toExist()
      }))

    it.effect("Backspace in the empty field removes the last value", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        yield* play.keydown(field, "ArrowDown")
        yield* play.keydown(field, "Enter")
        // A pick drops the highlight (Mantine's `clearSearchOnChange`): the next ArrowDown is on React again.
        yield* play.keydown(field, "ArrowDown")
        yield* play.keydown(field, "ArrowDown")
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("value: React,Svelte")).toExist()
        yield* play.keydown(field, "Backspace")
        yield* play.expect(Locator.text("value: React")).toExist()
        yield* play.expect(Locator.text("log: removed Svelte")).toExist()
      }))

    it.effect("a pill's remove button removes its value", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        yield* play.keydown(field, "ArrowDown")
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("value: React")).toExist()
        yield* play.click(Locator.className("mantine-Pill-remove"))
        yield* play.expect(Locator.text("value: ")).toExist()
      }))

    it.effect("the clear button clears the values", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        yield* play.keydown(field, "ArrowDown")
        yield* play.keydown(field, "Enter")
        yield* play.click(Locator.className("mantine-InputClearButton-root"))
        yield* play.expect(Locator.text("value: ")).toExist()
        yield* play.expect(Locator.text("log: cleared")).toExist()
      }))
  })
})
