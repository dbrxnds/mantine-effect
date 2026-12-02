// @vitest-environment happy-dom
import { Select as MSelect } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { ComboboxStore, ComboboxStoreEvents } from "../src/components/Combobox.ts"
import { Select } from "../src/components/Select.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"
import { comboboxParity } from "./comboboxParity.ts"

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }]
const base = { comboboxProps: { withinPortal: false } }

describe("Select parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["closed, nothing selected", { label: "Framework", placeholder: "Pick one" }],
    ["opened with a value", { label: "Framework", value: "effect", dropdownOpened: true }],
    ["check icon on the right, size lg", { label: "F", value: "React", dropdownOpened: true, checkIconPosition: "right", size: "lg" }],
    ["no check icon, description and error", { label: "F", description: "Pick", error: "Required", value: "React", dropdownOpened: true, withCheckIcon: false }],
    ["aligned labels", { label: "F", value: "React", dropdownOpened: true, withAlignedLabels: true }],
    ["searchable, filtered", { label: "F", searchable: true, searchValue: "sv", dropdownOpened: true }],
    ["searchable, selected label shows every option", { label: "F", searchable: true, value: "React", searchValue: "React", dropdownOpened: true }],
    ["nothing found", { label: "F", searchable: true, searchValue: "zzz", dropdownOpened: true, nothingFoundMessage: "Nothing found" }],
    ["nothing found without a message: hidden", { label: "F", searchable: true, searchValue: "zzz", dropdownOpened: true }],
    ["groups", { label: "F", value: "a", dropdownOpened: true, data: [{ group: "One", items: ["a", "b"] }, { group: "Two", items: ["c"] }] }],
    ["limit", { label: "F", dropdownOpened: true, limit: 2 }],
    ["maxDropdownHeight", { label: "F", dropdownOpened: true, maxDropdownHeight: 120 }],
    ["withScrollArea false", { label: "F", dropdownOpened: true, withScrollArea: false }],
    ["clearable with a value", { label: "F", value: "React", clearable: true }],
    ["clearable, clear section mode clear", { label: "F", value: "React", clearable: true, clearSectionMode: "clear" }],
    ["clearable, clear section mode rightSection", { label: "F", value: "React", clearable: true, clearSectionMode: "rightSection" }],
    ["clearable without a value: chevron", { label: "F", clearable: true }],
    ["right section null", { label: "F", rightSection: null }],
    ["chevron color, size xl", { label: "F", chevronColor: "red", size: "xl" }],
    ["aria-label without a label", { "aria-label": "Framework", dropdownOpened: true }],
    ["disabled", { label: "F", disabled: true }],
    ["read only", { label: "F", readOnly: true, value: "React" }],
    ["dropdown props: radius, shadow, padding, arrow", { label: "F", dropdownOpened: true, comboboxProps: { withinPortal: false, radius: "md", shadow: "xl", dropdownPadding: 10, withArrow: true } }],
    ["floating height viewport", { label: "F", dropdownOpened: true, floatingHeight: "viewport" }],
    ["name and form", { label: "F", value: "React", name: "framework", form: "f1" }],
    ["unstyled", { label: "F", value: "React", dropdownOpened: true, unstyled: true }],
    ["classNames and styles", { label: "F", dropdownOpened: true, classNames: { option: "my-option", dropdown: "my-dropdown" }, styles: { options: { color: "red" } } }],
    ["filled variant, radius", { label: "F", variant: "filled", radius: "xl" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Select(h, { data, value: null, dropdownOpened: false, ...(props as any) }),
        m(MSelect, { data, value: null, ...base, ...props, comboboxProps: { ...base.comboboxProps, ...(props.comboboxProps as object) } }),
        comboboxParity
      ))
  }
  it.effect("renderOption", () =>
    expectOverlayParity(
      (h) =>
        Select(h, {
          data,
          value: "React",
          dropdownOpened: true,
          renderOption: ({ option, checked }) => h.b.children(`${option.label}${checked ? " ✓" : ""}`)
        }),
      m(MSelect, {
        data,
        value: "React",
        dropdownOpened: true,
        ...base,
        renderOption: ({ option, checked }: any) => m("b", null, `${option.label}${checked ? " ✓" : ""}`)
      }),
      comboboxParity
    ))
  it.effect("custom filter", () => {
    const filter = ({ options, search }: any) => options.filter((o: any) => o.label.toLowerCase().startsWith(search.toLowerCase()))
    return expectOverlayParity(
      (h) => Select(h, { data, value: null, dropdownOpened: true, searchable: true, searchValue: "e", filter }),
      m(MSelect, { data, value: null, dropdownOpened: true, searchable: true, searchValue: "e", filter, ...base }),
      comboboxParity
    )
  })
})

const FormMessage = UiSchema.TaggedEnum({
  RequestedOpenFramework: {},
  RequestedCloseFramework: {},
  PickedFramework: { value: Schema.NullOr(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  ClearedFramework: {}
})

const Form = Html.component({
  name: "Form",
  props: Schema.Struct({ searchable: Schema.optional(Schema.Boolean), clearable: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ open: Schema.Boolean, framework: Schema.NullOr(Schema.String), search: Schema.String, cleared: Schema.Number }),
  message: FormMessage
}).make({
  init: () => ({ open: false, framework: null, search: "", cleared: 0 }),
  update: {
    RequestedOpenFramework: ($) => $.evolve({ open: true }),
    RequestedCloseFramework: ($) => $.evolve({ open: false }),
    PickedFramework: ($, { value }) => $.evolve({ framework: value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    ClearedFramework: ($) => $.evolve({ cleared: (n) => n + 1 })
  },
  view: (h, model) =>
    h.div(
      h.p(`framework: ${model.framework ?? "none"}`),
      h.p(`search: ${model.search}`),
      h.p(`cleared: ${model.cleared}`),
      Select(h, {
        label: "Framework",
        data,
        value: model.framework,
        onChange: (value) => FormMessage.PickedFramework({ value }),
        dropdownOpened: model.open,
        onDropdownOpen: FormMessage.RequestedOpenFramework(),
        onDropdownClose: FormMessage.RequestedCloseFramework(),
        searchable: h.props.searchable,
        searchValue: h.props.searchable ? model.search : undefined,
        onSearchChange: (search) => FormMessage.UpdatedSearch({ search }),
        clearable: h.props.clearable,
        onClear: FormMessage.ClearedFramework()
      })
    )
})

describe("Select behaviour", () => {
  it.effect("open, pick and close reach the caller; picking again deselects", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Form, {})
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedOpen({ reason: "input-press" }))
        .expect(Locator.className("mantine-Select-input")).toHaveAttributes({ "data-expanded": "true" })
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: "effect", reason: "item-press" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedClose({ reason: "item-press" }))
        .expect(Locator.text("framework: effect")).toExist()
        .expect(Locator.className("mantine-Select-input")).toHaveValue("Effect UI")
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: "effect", reason: "item-press" }))
        .expect(Locator.text("framework: none")).toExist()
    }))

  it.effect("Escape doesn't clear the value; the clear button does", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Form, { clearable: true })
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: "React", reason: "item-press" }))
        .expect(Locator.text("framework: React")).toExist()
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: null, reason: "escape-key" }))
        .expect(Locator.text("framework: React")).toExist()
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: null, reason: "clear-press" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.Cleared())
        .expect(Locator.text("framework: none")).toExist()
        .expect(Locator.text("cleared: 1")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("pressing an option picks it and closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        yield* play.keydown(Locator.className("mantine-Select-input"), "ArrowDown")
        yield* play.expect(Locator.className("mantine-Select-input")).toHaveAttributes({ "data-expanded": "true" })
        yield* play.click(Locator.text("Svelte"))
        yield* play.expect(Locator.text("framework: Svelte")).toExist()
        yield* play.expect(Locator.className("mantine-Select-input")).toHaveAttributes({ "data-expanded": false })
      }))

    it.effect("keyboard: ArrowDown highlights, Enter picks", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        const input = Locator.className("mantine-Select-input")
        yield* play.keydown(input, "ArrowDown")
        yield* play.expect(Locator.attr("data-combobox-selected", "true")).toExist()
        yield* play.keydown(input, "ArrowDown")
        yield* play.keydown(input, "Enter")
        yield* play.expect(Locator.text("framework: Svelte")).toExist()
      }))

    it.effect("Escape closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        const input = Locator.className("mantine-Select-input")
        yield* play.keydown(input, "ArrowDown")
        yield* play.expect(input).toHaveAttributes({ "data-expanded": "true" })
        yield* play.keydown(input, "Escape")
        yield* play.expect(input).toHaveAttributes({ "data-expanded": false })
      }))

    it.effect("a press on the input of an open select closes it (Mantine's toggle)", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, {})
        const input = Locator.className("mantine-Select-input")
        yield* play.click(input)
        yield* play.expect(input).toHaveAttributes({ "data-expanded": "true" })
        yield* play.click(input)
        yield* play.expect(input).toHaveAttributes({ "data-expanded": false })
      }))

    it.effect("searchable: typing filters and asks for the search", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, { searchable: true })
        const input = Locator.className("mantine-Select-input")
        yield* play.type(input, "sv")
        yield* play.expect(Locator.text("search: sv")).toExist()
        yield* play.expect(Locator.text("Svelte")).toExist()
        yield* play.expect(Locator.text("React")).toBeAbsent()
        yield* play.click(Locator.text("Svelte"))
        yield* play.expect(Locator.text("framework: Svelte")).toExist()
        yield* play.expect(Locator.text("search: Svelte")).toExist()
      }))

    it.effect("clearable: the clear button clears", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Form, { clearable: true })
        yield* play.keydown(Locator.className("mantine-Select-input"), "ArrowDown")
        yield* play.click(Locator.text("React"))
        yield* play.expect(Locator.text("framework: React")).toExist()
        yield* play.click(Locator.className("mantine-InputClearButton-root"))
        yield* play.expect(Locator.text("framework: none")).toExist()
        yield* play.expect(Locator.text("cleared: 1")).toExist()
      }))
  })
})

// In the top layer an open dropdown hides the rest of the page from screen
// readers, as the kit's comboboxes do. `withinPortal: false` draws it in place,
// as Mantine's does without a portal, and hides nothing: the docs' always-open
// demos rely on it.
const AlwaysOpen = Html.component({
  name: "AlwaysOpen",
  props: Schema.Struct({ withinPortal: Schema.Boolean }),
  model: Schema.Struct({}),
  message: Schema.Never
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div(
      h.p.attr("id", "outside").children("Outside"),
      Select(h, {
        label: "Framework",
        data,
        value: null,
        dropdownOpened: true,
        comboboxProps: { withinPortal: h.props.withinPortal }
      })
    )
})

const wait = (ms = 20) => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
const hidden = (element: Element | null): boolean =>
  element !== null && element !== document.body &&
  (element.getAttribute("aria-hidden") === "true" || element.hasAttribute("inert") || hidden(element.parentElement))

describe("Select dropdown and the page", () => {
  for (const withinPortal of [true, false]) {
    it.live(`withinPortal: ${withinPortal}`, () =>
      Effect.gen(function*() {
        document.body.innerHTML = `<main id="app"></main><aside id="sibling">Sibling</aside>`
        yield* BrowserHost.mountEffect(AlwaysOpen, { withinPortal }, document.getElementById("app")!)
        yield* wait()
        assert.isNotNull(document.querySelector("[role=listbox]"))
        assert.strictEqual(hidden(document.getElementById("sibling")), withinPortal)
        assert.isFalse(hidden(document.querySelector("[role=listbox]")))
      }).pipe(Effect.scoped))
  }
})
