// @vitest-environment happy-dom
import { Cascader as MCascader } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Cascader, type CascaderOption, TrackCascaderSafeArea, getCascaderColumns, flattenCascaderPaths, getCascaderPathOptions } from "../src/components/Cascader.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"
import { assert } from "@effect/vitest"

const data: ReadonlyArray<CascaderOption> = [
  {
    value: "fr",
    label: "France",
    children: [
      { value: "paris", label: "Paris", children: [{ value: "louvre", label: "Louvre" }, { value: "orsay", label: "Orsay" }] },
      { value: "lyon", label: "Lyon", disabled: true }
    ]
  },
  { value: "de", label: "Germany", children: [{ value: "berlin", label: "Berlin" }] },
  { value: "it", label: "Italy" }
]
const deep: ReadonlyArray<CascaderOption> = [
  { value: "a", label: "A", children: [{ value: "b", label: "B", children: [{ value: "c", label: "C", children: [{ value: "d", label: "D", children: [{ value: "e", label: "E" }] }] }] }] }
]
const base = { comboboxProps: { withinPortal: false } }

// The kit writes `role="combobox"` on the input (Mantine's Cascader target has none).
const cascaderParity = {
  ...comboboxParity,
  ignoreWhere: (node: any, attr: string) =>
    node.tag === "button"
      ? false
      : (comboboxParity.ignoreWhere?.(node, attr) ?? false) || (attr === "role" && node.tag === "input")
}

describe("Cascader helpers", () => {
  it("columns, path options and flat paths", () => {
    assert.strictEqual(getCascaderColumns(data, ["fr", "paris"]).length, 2)
    assert.strictEqual(getCascaderColumns(data, ["fr", "paris", "louvre"]).length, 3)
    assert.deepStrictEqual(getCascaderPathOptions(data, ["fr", "paris"]).map((o) => o.value), ["fr", "paris"])
    const flat = flattenCascaderPaths(data)
    assert.deepStrictEqual(flat.filter((p) => p.leaf).map((p) => p.path.join(".")), ["fr.paris.louvre", "fr.paris.orsay", "fr.lyon", "de.berlin", "it"])
    assert.strictEqual(flat.find((p) => p.path.join(".") === "fr.lyon")?.disabled, true)
  })
})

describe("Cascader parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["closed, nothing picked", { label: "Place", value: null, placeholder: "Pick" }],
    ["closed with a value", { label: "Place", value: ["fr", "paris", "louvre"] }],
    ["opened, root column", { label: "Place", value: null, dropdownOpened: true }],
    ["opened on a value: path, checked, disabled", { label: "Place", value: ["fr", "paris"], dropdownOpened: true }],
    ["opened on a leaf three levels down", { label: "Place", value: ["fr", "paris", "orsay"], dropdownOpened: true }],
    ["check icon left", { label: "Place", value: ["it"], dropdownOpened: true, checkIconPosition: "left" }],
    ["no check icon", { label: "Place", value: ["it"], dropdownOpened: true, withCheckIcon: false }],
    ["columns past maxDisplayedLevels", { label: "Place", data: deep, value: ["a", "b", "c", "d", "e"], dropdownOpened: true, maxDisplayedLevels: 2 }],
    ["column width", { label: "Place", value: ["fr"], dropdownOpened: true, columnWidth: 180 }],
    ["empty data", { label: "Place", data: [], value: null, dropdownOpened: true, nothingFoundMessage: "Nothing" }],
    ["without columns: flat list", { label: "Place", value: ["de", "berlin"], dropdownOpened: true, withColumns: false }],
    ["flat list, changeOnSelect", { label: "Place", value: null, dropdownOpened: true, withColumns: false, changeOnSelect: true }],
    ["searchable, searching", { label: "Place", value: null, searchable: true, searchValue: "par", dropdownOpened: true }],
    ["searchable, separator, nothing found", { label: "Place", value: null, searchable: true, searchValue: "zzz", separator: ">", dropdownOpened: true, nothingFoundMessage: "None" }],
    ["searchable with a value shows the columns", { label: "Place", value: ["it"], searchable: true, searchValue: "Italy", dropdownOpened: true }],
    ["clearable with a value", { label: "Place", value: ["it"], clearable: true }],
    ["clearable, clear mode", { label: "Place", value: ["it"], clearable: true, clearSectionMode: "clear" }],
    ["size lg, error, description", { label: "Place", value: null, size: "lg", error: "Required", description: "Where" }],
    ["disabled", { label: "Place", value: ["it"], disabled: true }],
    ["read only, opened", { label: "Place", value: ["it"], readOnly: true, dropdownOpened: true }],
    ["name and form", { label: "Place", value: ["fr", "paris"], name: "place", form: "f" }],
    ["dropdown props", { label: "Place", value: null, dropdownOpened: true, comboboxProps: { withinPortal: false, shadow: "md", radius: "lg" } }],
    ["unstyled", { label: "Place", value: ["fr"], dropdownOpened: true, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Cascader(h, { data, dropdownOpened: false, ...(props as any) }),
        m(MCascader, { data, ...base, ...props, comboboxProps: { ...base.comboboxProps, ...(props.comboboxProps as object) } }),
        cascaderParity
      ))
  }
  it.effect("renderOption and formatValue", () =>
    expectOverlayParity(
      (h) =>
        Cascader(h, {
          data,
          value: ["fr", "paris"],
          dropdownOpened: true,
          formatValue: ({ options }) => options.map((o) => o.label).join(" > "),
          renderOption: (option, level) => h.b.children(`${level}:${option.label}`)
        }),
      m(MCascader, {
        data,
        value: ["fr", "paris"],
        dropdownOpened: true,
        ...base,
        formatValue: ({ options }: any) => options.map((o: any) => o.label).join(" > "),
        renderOption: (option: any, level: number) => m("b", null, `${level}:${option.label}`)
      }),
      cascaderParity
    ))
})

const PlaceMessage = UiSchema.TaggedEnum({
  RequestedOpenPlace: {},
  RequestedClosePlace: {},
  PickedPlace: { place: Schema.NullOr(Schema.Array(Schema.String)) },
  UpdatedPlaceSearch: { search: Schema.String },
  ClearedPlace: {}
})

const Place = Html.component({
  name: "Place",
  props: Schema.Struct({
    searchable: Schema.optional(Schema.Boolean),
    hover: Schema.optional(Schema.Boolean),
    changeOnSelect: Schema.optional(Schema.Boolean),
    allowDeselect: Schema.optional(Schema.Boolean)
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    place: Schema.NullOr(Schema.Array(Schema.String)),
    search: Schema.String,
    cleared: Schema.Number
  }),
  message: PlaceMessage
}).make({
  init: () => ({ open: false, place: null, search: "", cleared: 0 }),
  update: {
    RequestedOpenPlace: ($) => $.evolve({ open: true }),
    RequestedClosePlace: ($) => $.evolve({ open: false }),
    PickedPlace: ($, { place }) => $.evolve({ place }),
    UpdatedPlaceSearch: ($, { search }) => $.evolve({ search }),
    ClearedPlace: ($) => $.evolve({ cleared: (n) => n + 1 })
  },
  view: (h, model) =>
    h.div(
      h.p(`place: ${model.place === null ? "none" : model.place.join(".")}`),
      h.p(`open: ${model.open}`),
      h.p(`search: ${model.search}`),
      h.p(`cleared: ${model.cleared}`),
      Cascader(h, {
        label: "Place",
        data,
        value: model.place,
        onChange: (place) => PlaceMessage.PickedPlace({ place }),
        dropdownOpened: model.open,
        onDropdownOpen: PlaceMessage.RequestedOpenPlace(),
        onDropdownClose: PlaceMessage.RequestedClosePlace(),
        searchable: h.props.searchable,
        searchValue: model.search,
        onSearchChange: (search) => PlaceMessage.UpdatedPlaceSearch({ search }),
        expandTrigger: h.props.hover ? "hover" : "click",
        changeOnSelect: h.props.changeOnSelect,
        allowDeselect: h.props.allowDeselect,
        clearable: true,
        onClear: PlaceMessage.ClearedPlace()
      })
    )
})

const option = (name: string) => HtmlLocator.role("option", { name })
const input = Locator.className("mantine-Cascader-input")

describe("Cascader behaviour", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("a press opens; pressing options expands columns; a leaf picks", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, {})
        yield* play.click(input)
        yield* play.expect(Locator.text("open: true")).toExist()
        yield* play.click(option("France"))
        yield* play.expect(option("Paris")).toExist()
        yield* play.click(option("Paris"))
        yield* play.expect(option("Louvre")).toExist()
        yield* play.click(option("Louvre"))
        yield* play.expect(Locator.text("place: fr.paris.louvre")).toExist()
        yield* play.expect(input).toHaveValue("France / Paris / Louvre")
        // allowDeselect (default) keeps the dropdown open.
        yield* play.expect(Locator.text("open: true")).toExist()
      }))

    it.effect("closeOnSelect follows allowDeselect: false", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, { allowDeselect: false })
        yield* play.click(input)
        yield* play.click(option("Italy"))
        yield* play.expect(Locator.text("place: it")).toExist()
        yield* play.expect(Locator.text("open: false")).toExist()
      }))

    it.effect("keyboard: open, walk down, expand, collapse, pick with Enter", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, {})
        yield* play.keydown(input, "ArrowDown")
        yield* play.expect(Locator.text("open: true")).toExist()
        yield* play.expect(option("France")).toHaveAttributes({ "data-active": "true" })
        yield* play.keydown(input, "ArrowDown")
        yield* play.expect(option("Germany")).toHaveAttributes({ "data-active": "true" })
        yield* play.keydown(input, "ArrowRight")
        yield* play.expect(option("Berlin")).toHaveAttributes({ "data-active": "true" })
        yield* play.expect(option("Germany")).toHaveAttributes({ "data-in-path": "true" })
        yield* play.keydown(input, "ArrowLeft")
        yield* play.expect(option("Germany")).toHaveAttributes({ "data-active": "true" })
        // Enter on a parent expands it, and its release leaves the dropdown open.
        yield* play.keydown(input, "Enter")
        yield* play.fire(input, "keyup", { key: "Enter" })
        yield* play.expectIgnored()
        yield* play.expect(Locator.text("open: true")).toExist()
        yield* play.expect(option("Berlin")).toHaveAttributes({ "data-active": "true" })
        yield* play.keydown(input, "Enter")
        yield* play.expect(Locator.text("place: de.berlin")).toExist()
        yield* play.keydown(input, "Escape")
        yield* play.expect(Locator.text("open: false")).toExist()
      }))

    it.effect("keyboard skips disabled options", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, {})
        yield* play.keydown(input, "ArrowDown")
        yield* play.keydown(input, "ArrowRight")
        yield* play.expect(option("Paris")).toHaveAttributes({ "data-active": "true" })
        yield* play.keydown(input, "ArrowDown")
        yield* play.expect(option("Paris")).toHaveAttributes({ "data-active": "true" })
      }))

    it.effect("changeOnSelect: a parent press picks it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, { changeOnSelect: true })
        yield* play.click(input)
        yield* play.click(option("Germany"))
        yield* play.expect(Locator.text("place: de")).toExist()
        yield* play.expect(option("Berlin")).toExist()
      }))

    it.effect("hover: entering an option expands it; the safe area holds the submenu", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, { hover: true })
        yield* play.click(input)
        yield* play.fire(option("Germany"), "pointerenter", { pointerType: "mouse" })
        yield* play.expect(option("Berlin")).toExist()
        yield* play.expect(option("Germany")).toHaveAttributes({ "data-in-path": "true" })
        // The pointer left Germany towards its submenu: France waits.
        yield* play.mounted(TrackCascaderSafeArea, { _tag: "Armed", column: 0 })
        yield* play.fire(option("France"), "pointerenter", { pointerType: "mouse" })
        yield* play.expect(option("Berlin")).toExist()
        yield* play.expect(option("Paris")).toBeAbsent()
        // It left the triangle while over France: France opens.
        yield* play.mounted(TrackCascaderSafeArea, { _tag: "Closed" })
        yield* play.expect(option("Paris")).toExist()
        // Leaving the columns goes back to the value's path (none).
        yield* play.fire(Locator.className("mantine-Cascader-columnsList"), "pointerleave", { pointerType: "mouse" })
        yield* play.expect(option("Paris")).toBeAbsent()
      }))

    it.effect("searching shows flat paths; picking one sets the value and the search", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, { searchable: true })
        yield* play.type(input, "ber")
        yield* play.expect(Locator.text("search: ber")).toExist()
        yield* play.expect(Locator.className("mantine-Cascader-flatOption")).toExist()
        yield* play.click(Locator.className("mantine-Cascader-flatOption"))
        yield* play.expect(Locator.text("place: de.berlin")).toExist()
        yield* play.expect(Locator.text("search: Germany / Berlin")).toExist()
      }))

    it.effect("the clear button clears", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Place, {})
        yield* play.click(input)
        yield* play.click(option("Italy"))
        yield* play.expect(Locator.text("place: it")).toExist()
        yield* play.click(Locator.className("mantine-InputClearButton-root"))
        yield* play.expect(Locator.text("place: none")).toExist()
        yield* play.expect(Locator.text("cleared: 1")).toExist()
      }))
  })
})
