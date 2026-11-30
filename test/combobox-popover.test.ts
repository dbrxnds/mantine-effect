// @vitest-environment happy-dom
import { ComboboxPopover as MComboboxPopover } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { ComboboxPopover, ComboboxPopoverTarget } from "../src/components/ComboboxPopover.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

const data = ["React", "Svelte", { value: "effect", label: "Effect UI" }, { value: "old", label: "Backbone", disabled: true }]
const base = { comboboxProps: { withinPortal: false } }
const target = m(MComboboxPopover.Target, null, m("button", { type: "button" }, "Open"))

// The target is the kit's trigger (its `data-combobox-trigger`), and the
// kit's popup for a trigger is a dialog.
const popoverParity = {
  ...comboboxParity,
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-trigger", "data-placeholder"],
  ignoreWhere: (node: any, attr: string) =>
    (comboboxParity.ignoreWhere?.(node, attr) ?? false) ||
    (attr === "role" && (node.attrs.role === "dialog" || node.tag === "input"))
}

describe("ComboboxPopover parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["closed", { value: null }],
    ["opened with a value", { value: "effect", dropdownOpened: true }],
    ["check icon right, aligned labels", { value: "React", dropdownOpened: true, checkIconPosition: "right", withAlignedLabels: true }],
    ["no check icon", { value: "React", dropdownOpened: true, withCheckIcon: false }],
    ["multiple", { multiple: true, value: ["React", "effect"], dropdownOpened: true }],
    ["groups", { value: "a", dropdownOpened: true, data: [{ group: "One", items: ["a", "b"] }, { group: "Two", items: ["c"] }] }],
    ["empty with a message", { value: null, dropdownOpened: true, data: [], nothingFoundMessage: "Nothing" }],
    ["empty without a message: hidden", { value: null, dropdownOpened: true, data: [] }],
    ["searchable", { value: "React", dropdownOpened: true, searchable: true, searchValue: "" }],
    ["searchable, filtered", { value: null, dropdownOpened: true, searchable: true, searchValue: "sv" }],
    ["searchable, nothing found", { value: null, dropdownOpened: true, searchable: true, searchValue: "zz", nothingFoundMessage: "None" }],
    ["searchable, limit", { value: null, dropdownOpened: true, searchable: true, searchValue: "", limit: 2 }],
    ["maxDropdownHeight, no scroll area", { value: null, dropdownOpened: true, withScrollArea: false }],
    ["name, form, divider", { multiple: true, value: ["a", "b"], data: ["a", "b"], name: "f", form: "x", hiddenInputValuesDivider: ";" }],
    ["dropdown props", { value: null, dropdownOpened: true, comboboxProps: { withinPortal: false, radius: "md", shadow: "lg", dropdownPadding: 6, position: "top" } }],
    ["unstyled", { value: "React", dropdownOpened: true, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) =>
          ComboboxPopover(h, {
            data,
            dropdownOpened: false,
            ...(props as any),
            children: (combobox) => ComboboxPopoverTarget(combobox, h.button.attr("type", "button").children("Open"))
          }),
        m(MComboboxPopover, { data, ...base, ...props, comboboxProps: { ...base.comboboxProps, ...(props.comboboxProps as object) } }, target),
        popoverParity
      ))
  }
  it.effect("renderOption", () =>
    expectOverlayParity(
      (h) =>
        ComboboxPopover(h, {
          data,
          value: "React",
          dropdownOpened: true,
          renderOption: ({ option, checked }) => h.b.children(`${option.label}${checked ? "!" : ""}`),
          children: (combobox) => ComboboxPopoverTarget(combobox, h.button.attr("type", "button").children("Open"))
        }),
      m(MComboboxPopover, { data, value: "React", dropdownOpened: true, ...base, renderOption: ({ option, checked }: any) => m("b", null, `${option.label}${checked ? "!" : ""}`) }, target),
      popoverParity
    ))
})

const PickerMessage = UiSchema.TaggedEnum({
  RequestedOpenPicker: {},
  RequestedClosePicker: {},
  PickedPicker: { value: Schema.NullOr(Schema.Union([Schema.String, Schema.Array(Schema.String)])) },
  UpdatedPickerSearch: { search: Schema.String }
})

const Picker = Html.component({
  name: "Picker",
  props: Schema.Struct({ multiple: Schema.optional(Schema.Boolean), searchable: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({
    open: Schema.Boolean,
    value: Schema.NullOr(Schema.Union([Schema.String, Schema.Array(Schema.String)])),
    search: Schema.String
  }),
  message: PickerMessage
}).make({
  init: () => ({ open: false, value: null, search: "" }),
  update: {
    RequestedOpenPicker: ($) => $.evolve({ open: true }),
    RequestedClosePicker: ($) => $.evolve({ open: false }),
    PickedPicker: ($, { value }) => $.evolve({ value }),
    UpdatedPickerSearch: ($, { search }) => $.evolve({ search })
  },
  view: (h, model) =>
    h.div(
      h.p(`value: ${model.value === null ? "none" : typeof model.value === "string" ? model.value : model.value.join("+")}`),
      h.p(`open: ${model.open}`),
      h.p(`search: ${model.search}`),
      ComboboxPopover(h, {
        data,
        multiple: h.props.multiple,
        searchable: h.props.searchable,
        value: model.value,
        onChange: (value: string | ReadonlyArray<string> | null) => PickerMessage.PickedPicker({ value }),
        dropdownOpened: model.open,
        onDropdownOpen: PickerMessage.RequestedOpenPicker(),
        onDropdownClose: PickerMessage.RequestedClosePicker(),
        searchValue: model.search,
        onSearchChange: (search: string) => PickerMessage.UpdatedPickerSearch({ search }),
        children: (combobox: any) => ComboboxPopoverTarget(combobox, h.button.attr("type", "button").class("target").children("Open"))
      } as any)
    )
})

const option = (name: string) => HtmlLocator.role("option", { name })

describe("ComboboxPopover behaviour", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("a press opens, picking checks and closes, picking again deselects", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, {})
        yield* play.click(Locator.className("target"))
        yield* play.expect(Locator.text("open: true")).toExist()
        yield* play.click(option("Svelte"))
        yield* play.expect(Locator.text("value: Svelte")).toExist()
        yield* play.expect(Locator.text("open: false")).toExist()
        yield* play.click(Locator.className("target"))
        yield* play.click(option("Svelte"))
        yield* play.expect(Locator.text("value: none")).toExist()
      }))

    it.effect("keyboard: ArrowDown opens; in the search, arrows move and Enter picks", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, { searchable: true })
        yield* play.keydown(Locator.className("target"), "ArrowDown")
        yield* play.expect(Locator.text("open: true")).toExist()
        // Opening with ArrowDown highlights the first option.
        const search = Locator.className("mantine-ComboboxPopover-search")
        yield* play.keydown(search, "ArrowDown")
        yield* play.keydown(search, "Enter")
        yield* play.expect(Locator.text("value: Svelte")).toExist()
        yield* play.expect(Locator.text("open: false")).toExist()
      }))

    it.effect("multiple: picking toggles and stays open", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, { multiple: true })
        yield* play.click(Locator.className("target"))
        yield* play.click(option("React"))
        yield* play.click(option("Svelte"))
        yield* play.expect(Locator.text("value: React+Svelte")).toExist()
        yield* play.expect(Locator.text("open: true")).toExist()
        yield* play.click(option("React"))
        yield* play.expect(Locator.text("value: Svelte")).toExist()
      }))

    it.effect("searchable: the search filters the options", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, { searchable: true })
        yield* play.click(Locator.className("target"))
        yield* play.type(Locator.className("mantine-ComboboxPopover-search"), "sv")
        yield* play.expect(Locator.text("search: sv")).toExist()
        yield* play.expect(option("React")).toBeAbsent()
        yield* play.click(option("Svelte"))
        yield* play.expect(Locator.text("value: Svelte")).toExist()
      }))
  })
})
