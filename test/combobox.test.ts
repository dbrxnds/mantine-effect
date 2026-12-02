// @vitest-environment happy-dom
import {
  Combobox as MCombobox,
  ComboboxChevron as MComboboxChevron,
  ComboboxHiddenInput as MComboboxHiddenInput,
  InputBase as MInputBase,
  useCombobox
} from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement } from "react"
import {
  Combobox,
  ComboboxChevron,
  ComboboxDropdown,
  ComboboxEmpty,
  ComboboxFooter,
  ComboboxGroup,
  ComboboxHeader,
  ComboboxHiddenInput,
  ComboboxOption,
  ComboboxOptions,
  ComboboxSearch,
  ComboboxStore,
  ComboboxStoreEvents,
  ComboboxStoreMessage,
  ComboboxTarget,
  defaultOptionsFilter,
  getOptionsLockup,
  getParsedComboboxData,
  inputClearSection,
  isEmptyComboboxData,
  validateOptions
} from "../src/components/Combobox.ts"
import { renderInputBase } from "../src/components/Input.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { expectParity, m, renderEffect } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

const ce = createElement as (type: unknown, props?: object | null, ...children: ReadonlyArray<unknown>) => any

const fruits = [{ value: "apple", label: "Apple" }, { value: "pear", label: "Pear" }, { value: "plum", label: "Plum", disabled: true }]

/** Mantine's compound Combobox with a controlled store, as a test fixture. */
const MantineCompound = (props: {
  readonly opened: boolean
  readonly comboboxProps?: object
  readonly target?: "input" | "button"
  readonly header?: boolean
  readonly footer?: boolean
  readonly group?: boolean
  readonly empty?: boolean
  readonly search?: boolean
  readonly active?: string
}) => {
  const store = useCombobox({ opened: props.opened })
  const options = props.empty
    ? [ce(MCombobox.Empty, { key: "e" }, "Nothing")]
    : fruits.map((f) => ce(MCombobox.Option, { key: f.value, value: f.value, disabled: f.disabled, active: props.active === f.value }, f.label))
  return ce(
    MCombobox,
    { store, withinPortal: false, ...props.comboboxProps },
    ce(
      MCombobox.Target,
      props.target === "button" ? { targetType: "button" } : {},
      props.target === "button"
        ? ce("button", { type: "button" }, "Pick")
        : ce(MInputBase, { label: "Fruit", value: "", onChange: () => {} })
    ),
    ce(
      MCombobox.Dropdown,
      null,
      props.search ? ce(MCombobox.Search, { placeholder: "Search", value: "", onChange: () => {} }) : null,
      props.header ? ce(MCombobox.Header, null, "Header") : null,
      ce(MCombobox.Options, null, props.group ? ce(MCombobox.Group, { label: "Fruits" }, options) : options),
      props.footer ? ce(MCombobox.Footer, null, "Footer") : null
    )
  )
}

const portCompound = (props: Parameters<typeof MantineCompound>[0]) => (h: Html.H<never>) =>
  Combobox(h, {
    opened: props.opened,
    items: props.empty ? [] : fruits,
    targetType: props.target,
    ...(props.comboboxProps as object),
    view: (combobox) => {
      const options = props.empty
        ? [ComboboxEmpty(combobox).children("Nothing")]
        : fruits.map((f) => ComboboxOption(combobox, { value: f.value, disabled: f.disabled, active: props.active === f.value }).children(f.label))
      return [
        props.target === "button"
          ? ComboboxTarget(combobox, h.button.attr("type", "button")).children("Pick")
          : renderInputBase(h, ComboboxTarget(combobox, h.input).attr("value", ""), { label: "Fruit", size: "sm", theme: combobox.theme } as any, { staticSelector: "InputBase" }).root,
        ComboboxDropdown(combobox).children(
          props.search && ComboboxSearch(combobox, { placeholder: "Search" }),
          props.header && ComboboxHeader(combobox).children("Header"),
          ComboboxOptions(combobox).children(
            props.group ? ComboboxGroup(combobox, { label: "Fruits" }).children(options) : options
          ),
          props.footer && ComboboxFooter(combobox).children("Footer")
        )
      ]
    }
  })

describe("Combobox compound parity", () => {
  const cases: ReadonlyArray<[string, Parameters<typeof MantineCompound>[0]]> = [
    ["closed", { opened: false }],
    ["opened, options", { opened: true, active: "pear" }],
    ["header, footer, group", { opened: true, header: true, footer: true, group: true }],
    ["empty", { opened: true, empty: true }],
    ["button target with a search in the dropdown", { opened: true, target: "button", search: true }],
    ["size and padding", { opened: true, comboboxProps: { size: "lg", dropdownPadding: 12 } }],
    ["radius, shadow, arrow", { opened: true, comboboxProps: { radius: "lg", shadow: "md", withArrow: true } }],
    ["hidden-free fixed strategy", { opened: true, comboboxProps: { floatingStrategy: "fixed" } }]
  ]
  for (const [name, props] of cases) {
    // Mantine's compound target has no `role="combobox"` (`withExpandedAttribute` is off); the kit's always has.
    it.effect(name, () =>
      expectOverlayParity(portCompound(props), ce(MantineCompound, props), {
        ...comboboxParity,
        ignoreRoles: ["combobox", "status", "dialog"],
        // The kit's trigger state on a button target.
        ignoreWhere: (node, attr) =>
          comboboxParity.ignoreWhere?.(node, attr) === true ||
          (node.tag === "button" && (attr === "data-combobox-trigger" || attr === "data-placeholder"))
      }))
  }
})

describe("Combobox stand-alone parts", () => {
  it.effect("ComboboxChevron sizes, color and error", () =>
    Effect.gen(function*() {
      for (const props of [{}, { size: "lg" }, { color: "red", error: true }, { error: "Bad" }, { size: 22 }]) {
        // Mantine leaks `color` onto the svg.
        yield* expectParity((h) => ComboboxChevron(h, props as any), m(MComboboxChevron, props), { mantineQuirks: ["color"] })
      }
    }))
  it.effect("ComboboxHiddenInput joins values", () =>
    Effect.gen(function*() {
      yield* expectParity((h) => ComboboxHiddenInput(h, { value: ["a", "b"], name: "n" }), m(MComboboxHiddenInput, { value: ["a", "b"], name: "n" }))
      yield* expectParity((h) => ComboboxHiddenInput(h, { value: ["a", "b"], valuesDivider: "|" }), m(MComboboxHiddenInput, { value: ["a", "b"], valuesDivider: "|" }))
      yield* expectParity((h) => ComboboxHiddenInput(h, { value: null }), m(MComboboxHiddenInput, { value: null }))
    }))
})

describe("Combobox data helpers", () => {
  it("parses, filters and validates as Mantine", () => {
    const parsed = getParsedComboboxData(["a", { value: "b" }, { group: "G", items: ["c", { value: "d", label: "D" }] }])
    assert.deepStrictEqual(parsed, [
      { value: "a", label: "a" },
      { value: "b", label: "b", disabled: undefined },
      { group: "G", items: [{ value: "c", label: "c" }, { value: "d", label: "D" }] }
    ] as any)
    assert.deepStrictEqual(Object.keys(getOptionsLockup(parsed)), ["a", "b", "c", "d"])
    assert.deepStrictEqual(defaultOptionsFilter({ options: parsed, search: " D ", limit: Infinity }), [{ group: "G", items: [{ value: "d", label: "D" }] }] as any)
    assert.deepStrictEqual(defaultOptionsFilter({ options: parsed, search: "", limit: 2 }).length, 2)
    assert.isTrue(isEmptyComboboxData([{ group: "x", items: [] }]))
    assert.throws(() => validateOptions(getParsedComboboxData(["a", "a"])))
  })
  it.effect("inputClearSection combines the clear button and the right section", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect((h) =>
        inputClearSection(h, { clearable: true, clearSection: h.span.children("x"), rightSection: undefined, defaultRightSection: h.i.children("v"), size: "md" }) as any
      )
      assert.include(html, "data-combined-clear-section")
      assert.include(html, "padding-inline-end:10px")
      const only = yield* renderEffect((h) =>
        h.div.children(inputClearSection(h, { clearable: true, clearSection: h.span.children("x"), rightSection: null, mode: "both" }) as any)
      )
      assert.notInclude(only, "<span>")
    }))
})

const PickerMessage = UiSchema.TaggedEnum({
  RequestedOpenFruit: {},
  RequestedCloseFruit: {},
  PickedFruit: { value: Schema.String },
  UpdatedFruitSearch: { search: Schema.String }
})

const Picker = Html.component({
  name: "Picker",
  props: Schema.Struct({ button: Schema.optional(Schema.Boolean), duration: Schema.optional(Schema.Number) }),
  model: Schema.Struct({ open: Schema.Boolean, fruit: Schema.String, search: Schema.String }),
  message: PickerMessage
}).make({
  init: () => ({ open: false, fruit: "", search: "" }),
  update: {
    RequestedOpenFruit: ($) => $.evolve({ open: true }),
    RequestedCloseFruit: ($) => $.evolve({ open: false }),
    // Mantine leaves closing to `onOptionSubmit`, as here.
    PickedFruit: ($, { value }) => $.evolve({ fruit: value, open: false }),
    UpdatedFruitSearch: ($, { search }) => $.evolve({ search })
  },
  view: (h, model) => {
    const shown = fruits.filter((f) => f.label.toLowerCase().includes(model.search.toLowerCase()))
    return h.div(
      h.p(`fruit: ${model.fruit || "none"}`),
      Combobox(h, {
        opened: model.open,
        onDropdownOpen: PickerMessage.RequestedOpenFruit(),
        onDropdownClose: PickerMessage.RequestedCloseFruit(),
        onOptionSubmit: (value) => PickerMessage.PickedFruit({ value }),
        items: shown,
        search: model.search,
        onSearchChange: (search) => PickerMessage.UpdatedFruitSearch({ search }),
        targetType: h.props.button ? "button" : "input",
        openOnInputClick: true,
        transitionProps: { duration: h.props.duration ?? 0 },
        view: (combobox) => [
          h.props.button
            ? ComboboxTarget(combobox, h.button.class("target")).children("Pick a fruit")
            : ComboboxTarget(combobox, h.input.class("target").attr("aria-label", "Fruit")),
          ComboboxDropdown(combobox).children(
            h.props.button && ComboboxSearch(combobox, { placeholder: "Search fruits" }),
            ComboboxOptions(combobox).children(
              shown.length === 0
                ? ComboboxEmpty(combobox).children("Nothing found")
                : shown.map((f) => ComboboxOption(combobox, { value: f.value, disabled: f.disabled }).children(f.label))
            )
          )
        ]
      })
    )
  }
})

describe("Combobox behaviour", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("an input target opens on press, filters by typing and submits an option", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, {})
        const target = Locator.className("target")
        yield* play.type(target, "pe")
        yield* play.expect(Locator.text("Pear")).toExist()
        yield* play.expect(Locator.text("Apple")).toBeAbsent()
        yield* play.click(Locator.text("Pear"))
        yield* play.expect(Locator.text("fruit: pear")).toExist()
      }))

    it.effect("keyboard: ArrowDown opens and highlights, Enter submits, Escape closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, {})
        const target = Locator.className("target")
        yield* play.keydown(target, "ArrowDown")
        yield* play.expect(target).toHaveAttributes({ "data-expanded": "true" })
        yield* play.expect(Locator.attr("data-combobox-selected", "true")).toExist()
        yield* play.keydown(target, "Enter")
        yield* play.expect(Locator.text("fruit: apple")).toExist()
        yield* play.keydown(target, "ArrowDown")
        yield* play.keydown(target, "Escape")
        yield* play.expect(target).toHaveAttributes({ "data-expanded": false })
      }))

    it.effect("empty message when nothing matches", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, {})
        yield* play.type(Locator.className("target"), "zz")
        yield* play.expect(Locator.text("Nothing found")).toExist()
      }))

    it.effect("a button target with a search inside the dropdown", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Picker, { button: true })
        yield* play.click(Locator.className("target"))
        yield* play.expect(Locator.className("mantine-Combobox-search")).toExist()
        yield* play.type(Locator.className("mantine-Combobox-search"), "app")
        yield* play.click(Locator.text("Apple"))
        yield* play.expect(Locator.text("fruit: apple")).toExist()
      }))
  })

  it.effect("the closed dropdown is kept mounted with display: none", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect((h) =>
        Combobox(h, {
          opened: false,
          items: fruits,
          view: (combobox) => ComboboxDropdown(combobox).children("x")
        })
      )
      assert.match(html, /mantine-Combobox-dropdown[^>]*style="[^"]*display:none/)
      const open = yield* renderEffect((h) =>
        Combobox(h, { opened: true, items: fruits, view: (combobox) => ComboboxDropdown(combobox).children("x") })
      )
      assert.notMatch(open, /mantine-Combobox-dropdown[^>]*style="[^"]*display:none/)
    }))

  it.effect("a transition draws the opened dropdown entered", () =>
    Effect.gen(function*() {
      const html = yield* renderEffect((h) =>
        Combobox(h, {
          opened: true,
          items: fruits,
          transitionProps: { transition: "pop", duration: 150 },
          view: (combobox) => ComboboxDropdown(combobox).children("x")
        })
      )
      assert.match(html, /mantine-Combobox-dropdown[^>]*style="[^"]*transition-duration:150ms/)
    }))
})

// Story.make is typed for components with a view; the store is headless.
const Store = ComboboxStore as unknown as Parameters<typeof Story.make>[0]

describe("ComboboxStore", () => {
  // Mantine's `useCombobox` as the store: it walks `options` itself (the kit gets a stand-in).
  const storeProps = {
    open: true,
    inputValue: "",
    items: fruits.map(({ value, label }) => ({ value, label })),
    options: fruits.map(({ value, disabled }) => ({ value, disabled })),
    value: null
  }
  const opened = (s: any) =>
    s.send(ComboboxStoreMessage.ChangedCombobox({ seen: JSON.stringify([true, "", fruits.map((f) => f.value), []]) }))

  it.effect("the arrows skip disabled options and wrap; Enter submits and asks for the value", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Store, storeProps)
      opened(s)
      s.send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowDown" }))
      assert.deepStrictEqual([s.model.index, s.model.highlighted], [0, "apple"])
      s.send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowDown" }))
        .send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowDown" }))
      assert.deepStrictEqual([s.model.index, s.model.highlighted], [0, "apple"])
      s.send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowUp" }))
      assert.deepStrictEqual([s.model.index, s.model.highlighted], [1, "pear"])
      s.send(ComboboxStoreMessage.PressedTargetKey({ key: "Enter" }))
        .emitted(
          ComboboxStoreEvents.Picked({ value: "pear" }),
          ComboboxStoreEvents.RequestedValue({ value: "pear", reason: "item-press" })
        )
    }))

  it.effect("loop false stops at the ends", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Store, { ...storeProps, loop: false })
      opened(s)
      s.send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowDown" }))
        .send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowDown" }))
        .send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowDown" }))
      assert.deepStrictEqual([s.model.index, s.model.highlighted], [1, "pear"])
    }))

  it.effect("autoSelectOnBlur: the blur submits the highlighted option, then asks to close", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Store, { ...storeProps, autoSelectOnBlur: true, closeOnBlur: true })
      opened(s)
      s.send(ComboboxStoreMessage.PressedTargetKey({ key: "ArrowDown" }))
        .send(ComboboxStoreMessage.BlurredTarget())
        .emitted(
          ComboboxStoreEvents.Picked({ value: "apple" }),
          ComboboxStoreEvents.RequestedValue({ value: "apple", reason: "item-press" }),
          ComboboxStoreEvents.RequestedClose({ reason: "focus-out" })
        )
    }))

  it.effect("multiple: a pick toggles; unchecking sends Unpicked after the value", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Store, { ...storeProps, multiple: true, value: ["apple", "pear"] })
      opened(s)
      s.send(ComboboxStoreMessage.ClickedOption({ value: "pear" }))
        .emitted(
          ComboboxStoreEvents.Picked({ value: "pear" }),
          ComboboxStoreEvents.RequestedValue({ value: ["apple"], reason: "item-press" }),
          ComboboxStoreEvents.Unpicked({ value: "pear" })
        )
        .send(ComboboxStoreMessage.ClickedOption({ value: "plum" }))
    }))

  it.effect("the clear button asks for the value, the search, then reports Cleared", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Store, { ...storeProps, value: "apple", inputValue: "Apple" })
      s.send(ComboboxStoreMessage.ClickedClear())
        .emitted(
          ComboboxStoreEvents.RequestedValue({ value: null, reason: "clear-press" }),
          ComboboxStoreEvents.RequestedSearch({ search: "", reason: "clear-press" }),
          ComboboxStoreEvents.Cleared()
        )
    }))

  it.effect("the kit's own requests for the stand-in are dropped", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Store, storeProps)
      s.send(ComboboxStoreMessage.RequestedCloseCombobox({ reason: "item-press" }))
        .send(ComboboxStoreMessage.PickedCombobox({ value: "apple", reason: "item-press" }))
        .send(ComboboxStoreMessage.RequestedOpenCombobox({ reason: "list-navigation" }))
        .send(ComboboxStoreMessage.RequestedCloseCombobox({ reason: "escape-key" }))
        .emitted(ComboboxStoreEvents.RequestedClose({ reason: "escape-key" }))
    }))
})
