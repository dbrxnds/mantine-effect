// @vitest-environment happy-dom
import { TreeSelect as MTreeSelect } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { ComboboxStore, ComboboxStoreEvents } from "../src/components/Combobox.ts"
import type { TreeNodeData } from "../src/components/Tree.ts"
import {
  checkedToValue,
  expandedForValue,
  expandToLeafChecked,
  flattenTreeSelectData,
  TreeSelect
} from "../src/components/TreeSelect.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

// Mantine's TreeSelect target has no `role="combobox"` (no
// `withExpandedAttribute`); the kit's input does. The pills box is the
// kit's input group (`role="group"`, `data-placeholder`).
const treeParity = {
  ...comboboxParity,
  ignoreRoles: ["status", "combobox"],
  ignoreWhere: (node: any, attr: string) =>
    comboboxParity.ignoreWhere?.(node, attr) === true ||
    ((attr === "role" || attr === "data-placeholder") && node.attrs["data-combobox-group"] !== undefined),
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-group"]
}

const data: ReadonlyArray<TreeNodeData<never>> = [
  {
    value: "fruits",
    label: "Fruits",
    children: [
      { value: "apple", label: "Apple" },
      { value: "citrus", label: "Citrus", children: [{ value: "lemon", label: "Lemon" }, { value: "orange", label: "Orange" }] }
    ]
  },
  { value: "veg", label: "Vegetables", children: [{ value: "carrot", label: "Carrot" }] },
  { value: "bread", label: "Bread", nodeProps: { disabled: true } }
]

const base = { comboboxProps: { withinPortal: false } }
const allExpanded = ["fruits", "citrus", "veg"]

describe("TreeSelect parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>, Record<string, unknown>?]> = [
    ["closed, placeholder", { label: "Food", placeholder: "Pick" }],
    ["single, opened, collapsed", { label: "Food", dropdownOpened: true }],
    ["single, opened, expanded with a value", { label: "Food", value: "lemon", dropdownOpened: true }, { expandedValues: allExpanded }],
    ["single, no lines", { label: "Food", value: "apple", dropdownOpened: true, withLines: false }, { expandedValues: allExpanded }],
    ["single, searchable, filtered", { label: "Food", searchable: true, searchValue: "lem", dropdownOpened: true }],
    ["single, searchable, nothing found", { label: "Food", searchable: true, searchValue: "zzz", dropdownOpened: true, nothingFoundMessage: "Nothing" }],
    ["single, clearable with a value", { label: "Food", value: "apple", clearable: true }],
    ["single, disabled", { label: "Food", value: "apple", disabled: true }],
    ["single, size lg, chevron color, error", { label: "Food", size: "lg", chevronColor: "red", error: "Err" }],
    ["multiple, pills", { label: "Food", mode: "multiple", value: ["apple", "carrot"] }],
    ["multiple, opened", { label: "Food", mode: "multiple", value: ["apple"], dropdownOpened: true }, { expandedValues: allExpanded }],
    ["multiple, maxDisplayedValues", { label: "Food", mode: "multiple", value: ["apple", "carrot", "lemon"], maxDisplayedValues: 1 }],
    ["multiple, clearable, placeholder", { label: "Food", mode: "multiple", value: ["apple"], clearable: true, placeholder: "More" }],
    ["checkbox, child strategy", { label: "Food", mode: "checkbox", value: ["lemon"], dropdownOpened: true }, { expandedValues: allExpanded }],
    ["checkbox, all checked", { label: "Food", mode: "checkbox", value: ["lemon", "orange"], dropdownOpened: true }, { expandedValues: allExpanded }],
    ["checkbox, parent strategy", { label: "Food", mode: "checkbox", checkedStrategy: "parent", value: ["citrus"], dropdownOpened: true }, { expandedValues: allExpanded }],
    ["checkbox, check strictly", { label: "Food", mode: "checkbox", checkStrictly: true, value: ["citrus"], dropdownOpened: true }, { expandedValues: allExpanded }],
    ["maxDropdownHeight, chevron labels", { label: "Food", dropdownOpened: true, maxDropdownHeight: 100, chevronAriaLabels: { expand: "Open", collapse: "Close" } }]
  ]
  for (const [name, props, extra = {}] of cases) {
    const isMulti = props.mode === "multiple" || props.mode === "checkbox"
    it.effect(name, () =>
      expectOverlayParity(
        (h) =>
          TreeSelect(h, {
            data,
            value: isMulti ? [] : null,
            dropdownOpened: false,
            ...(props as any),
            ...(extra as any)
          }),
        m(MTreeSelect, {
          data,
          value: isMulti ? [] : null,
          ...base,
          ...props,
          ...(extra.expandedValues ? { defaultExpandedValues: extra.expandedValues } : {})
        }),
        treeParity
      ))
  }

  it.effect("renderNode", () =>
    expectOverlayParity(
      (h) =>
        TreeSelect(h, {
          data,
          value: "apple",
          dropdownOpened: true,
          expandedValues: ["fruits"],
          renderNode: ({ node, level, selected }) => h.b.children(`${node.label as string} ${level} ${selected}`)
        }),
      m(MTreeSelect, {
        data,
        value: "apple",
        dropdownOpened: true,
        defaultExpandedValues: ["fruits"],
        ...base,
        renderNode: ({ node, level, selected }: any) => m("b", null, `${node.label} ${level} ${selected}`)
      }),
      treeParity
    ))
})

describe("TreeSelect helpers", () => {
  it("flatten, strategies, ancestors", () => {
    const flat = flattenTreeSelectData(data, { fruits: true, citrus: true })
    assert.deepStrictEqual(flat.map((f) => [f.node.value, f.level, f.isLastChild, f.lineGuides.join(",")]), [
      ["fruits", 1, false, ""],
      ["apple", 2, false, ""],
      ["citrus", 2, true, ""],
      ["lemon", 3, false, "false"],
      ["orange", 3, true, "false"],
      ["veg", 1, false, ""],
      ["bread", 1, true, ""]
    ])
    assert.deepStrictEqual(expandToLeafChecked(["citrus", "apple"], data), ["lemon", "orange", "apple"])
    assert.deepStrictEqual(checkedToValue(["lemon", "orange"], data, "all"), ["lemon", "orange", "citrus"])
    assert.deepStrictEqual(checkedToValue(["lemon", "orange", "apple"], data, "parent"), ["fruits"])
    assert.deepStrictEqual(checkedToValue(["lemon", "orange"], data, "child"), ["lemon", "orange"])
    assert.deepStrictEqual([...expandedForValue(data, "lemon")], ["fruits", "citrus"])
  })
})

const FoodMessage = UiSchema.TaggedEnum({
  RequestedOpenFood: {},
  RequestedCloseFood: {},
  PickedFood: { value: Schema.Unknown },
  ToggledFoodFolder: { expanded: Schema.Array(Schema.String) },
  UpdatedFoodSearch: { search: Schema.String },
  RemovedFood: { value: Schema.String },
  ClearedFood: {}
})

const Food = Html.component({
  name: "Food",
  props: Schema.Struct({
    mode: Schema.optional(Schema.Literals(["single", "multiple", "checkbox"])),
    searchable: Schema.optional(Schema.Boolean),
    expandOnClick: Schema.optional(Schema.Boolean)
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    value: Schema.Unknown,
    expanded: Schema.Array(Schema.String),
    search: Schema.String,
    removed: Schema.String,
    cleared: Schema.Number
  }),
  message: FoodMessage
}).make({
  init: ({ props }) => ({ open: false, value: props.mode === "multiple" || props.mode === "checkbox" ? [] : null, expanded: [], search: "", removed: "", cleared: 0 }),
  update: {
    RequestedOpenFood: ($) => $.evolve({ open: true }),
    RequestedCloseFood: ($) => $.evolve({ open: false }),
    PickedFood: ($, { value }) => $.evolve({ value }),
    ToggledFoodFolder: ($, { expanded }) => $.evolve({ expanded }),
    UpdatedFoodSearch: ($, { search }) => $.evolve({ search }),
    RemovedFood: ($, { value }) => $.evolve({ removed: value }),
    ClearedFood: ($) => $.evolve({ cleared: (n) => n + 1 })
  },
  view: (h, model) =>
    h.div(
      h.p(`value: ${JSON.stringify(model.value)}`),
      h.p(`expanded: ${model.expanded.join(",")}`),
      h.p(`removed: ${model.removed}`),
      h.p(`cleared: ${model.cleared}`),
      TreeSelect(h, {
        label: "Food",
        data,
        mode: h.props.mode,
        value: model.value as any,
        onChange: (value) => FoodMessage.PickedFood({ value }),
        expandedValues: model.expanded,
        onExpandedChange: (expanded) => FoodMessage.ToggledFoodFolder({ expanded }),
        dropdownOpened: model.open,
        onDropdownOpen: FoodMessage.RequestedOpenFood(),
        onDropdownClose: FoodMessage.RequestedCloseFood(),
        searchable: h.props.searchable,
        searchValue: h.props.searchable ? model.search : undefined,
        onSearchChange: (search) => FoodMessage.UpdatedFoodSearch({ search }),
        onRemove: (value) => FoodMessage.RemovedFood({ value }),
        expandOnClick: h.props.expandOnClick,
        clearable: true,
        onClear: FoodMessage.ClearedFood()
      })
    )
})

const input = Locator.className("mantine-TreeSelect-input")
const optionOf = (value: string) => Locator.and(Locator.attr("data-combobox-option"), Locator.attr("value", value))
const expandIcon = (value: string) => Locator.inside(optionOf(value), Locator.attr("role", "button"))

describe("TreeSelect behaviour", () => {
  it.effect("single: a pick asks for the value and closes; picking it again deselects", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Food, {})
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedOpen({ reason: "input-press" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: "fruits", reason: "item-press" }))
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedClose({ reason: "item-press" }))
        .expect(Locator.text('value: "fruits"')).toExist()
        .expect(input).toHaveValue("Fruits")
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: "fruits", reason: "item-press" }))
        .expect(Locator.text("value: null")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the chevron expands a parent; picking a leaf picks it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Food, {})
        yield* play.keydown(input, "ArrowDown")
        yield* play.expect(Locator.text("Apple")).toBeAbsent()
        yield* play.click(expandIcon("fruits"))
        yield* play.expect(Locator.text("expanded: fruits")).toExist()
        yield* play.click(Locator.text("Apple"))
        yield* play.expect(Locator.text('value: "apple"')).toExist()
      }))

    it.effect("keyboard: ArrowRight expands the highlighted parent, ArrowLeft collapses it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Food, {})
        yield* play.keydown(input, "ArrowDown")
        yield* play.expect(Locator.and(optionOf("fruits"), Locator.attr("data-combobox-selected", "true"))).toExist()
        yield* play.keydown(input, "ArrowRight")
        yield* play.expect(Locator.text("expanded: fruits")).toExist()
        yield* play.keydown(input, "ArrowLeft")
        yield* play.expect(Locator.text("expanded: ")).toExist()
      }))

    it.effect("expandOnClick: a press on a parent expands it instead of picking", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Food, { expandOnClick: true })
        yield* play.keydown(input, "ArrowDown")
        yield* play.click(Locator.text("Vegetables"))
        yield* play.expect(Locator.text("expanded: veg")).toExist()
        yield* play.expect(Locator.text("value: null")).toExist()
      }))

    it.effect("multiple: picks toggle values, Backspace removes the last", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Food, { mode: "multiple" })
        const field = Locator.className("mantine-TreeSelect-inputField")
        yield* play.keydown(field, "ArrowDown")
        yield* play.click(Locator.text("Fruits"))
        yield* play.click(Locator.text("Vegetables"))
        yield* play.expect(Locator.text('value: ["fruits","veg"]')).toExist()
        yield* play.click(Locator.inside(optionOf("fruits"), Locator.text("Fruits")))
        yield* play.expect(Locator.text('value: ["veg"]')).toExist()
        yield* play.expect(Locator.text("removed: fruits")).toExist()
        yield* play.keydown(field, "Backspace")
        yield* play.expect(Locator.text("value: []")).toExist()
        yield* play.expect(Locator.text("removed: veg")).toExist()
      }))

    it.effect("checkbox: checking a parent checks its leaves", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Food, { mode: "checkbox" })
        yield* play.keydown(Locator.className("mantine-TreeSelect-inputField"), "ArrowDown")
        yield* play.click(Locator.text("Vegetables"))
        yield* play.expect(Locator.text('value: ["carrot"]')).toExist()
        yield* play.click(Locator.text("Fruits"))
        yield* play.expect(Locator.text('value: ["carrot","apple","lemon","orange"]')).toExist()
      }))

    it.effect("searchable: typing filters and keeps matching parents open", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Food, { searchable: true })
        yield* play.type(input, "lem")
        yield* play.expect(Locator.text("Lemon")).toExist()
        yield* play.expect(Locator.text("Carrot")).toBeAbsent()
        yield* play.click(Locator.text("Lemon"))
        yield* play.expect(Locator.text('value: "lemon"')).toExist()
      }))

    it.effect("the clear button clears", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Food, {})
        yield* play.keydown(input, "ArrowDown")
        yield* play.click(Locator.text("Fruits"))
        yield* play.click(Locator.className("mantine-InputClearButton-root"))
        yield* play.expect(Locator.text("value: null")).toExist()
        yield* play.expect(Locator.text("cleared: 1")).toExist()
      }))
  })
})
