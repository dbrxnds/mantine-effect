// @vitest-environment happy-dom
import { TagsInput as MTagsInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { ComboboxStore, ComboboxStoreEvents } from "../src/components/Combobox.ts"
import { PillsInputRequests, PillsInputRequestsEvents } from "../src/components/PillsInput.ts"
import { filterPickedTags, getSplittedTags, TagsInput } from "../src/components/TagsInput.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

// The kit's input group (the pills box) has `role="group"` and its own
// `data-placeholder` (nothing selected).
const pillsParity = {
  ...comboboxParity,
  ignoreWhere: (node: any, attr: string) =>
    comboboxParity.ignoreWhere?.(node, attr) === true ||
    ((attr === "role" || attr === "data-placeholder") && node.attrs["data-combobox-group"] !== undefined),
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-group"]
}

const data = ["urgent", "later", "maybe"]
const base = { comboboxProps: { withinPortal: false } }

describe("TagsInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["empty", { label: "Tags", placeholder: "Add" }],
    ["tags", { label: "Tags", value: ["a", "b"] }],
    ["opened suggestions, picked ones hidden", { label: "Tags", value: ["urgent"], dropdownOpened: true }],
    ["filtered by the text", { label: "Tags", searchValue: "la", dropdownOpened: true }],
    ["nothing matches: hidden", { label: "Tags", searchValue: "zzz", dropdownOpened: true }],
    ["groups, limit", { label: "Tags", dropdownOpened: true, limit: 2, data: [{ group: "A", items: ["x", "y"] }, { group: "B", items: ["z"] }] }],
    ["clearable", { label: "Tags", value: ["a"], clearable: true }],
    ["clearable with a right section", { label: "Tags", value: ["a"], clearable: true, rightSection: "R" }],
    ["disabled", { label: "Tags", value: ["a"], disabled: true }],
    ["read only", { label: "Tags", value: ["a"], readOnly: true }],
    ["required: on the field while empty", { label: "Tags", required: true }],
    ["required with tags", { label: "Tags", required: true, value: ["a"] }],
    ["size xs, filled, error", { label: "Tags", size: "xs", variant: "filled", error: "Bad", value: ["a"] }],
    ["name, form, divider", { label: "Tags", value: ["a", "b"], name: "tags", form: "f", hiddenInputValuesDivider: ";" }],
    ["no data", { label: "Tags", data: undefined, dropdownOpened: true }],
    ["unstyled, classNames", { label: "Tags", value: ["a"], unstyled: true, classNames: { pill: "p" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => TagsInput(h, { data, value: [], dropdownOpened: false, ...(props as any) }),
        m(MTagsInput, { data, value: [], ...base, ...props }),
        pillsParity
      ))
  }
})

describe("TagsInput helpers", () => {
  it("getSplittedTags splits, trims, skips duplicates and caps", () => {
    assert.deepStrictEqual(
      getSplittedTags({ splitChars: [",", " "], allowDuplicates: false, maxTags: 4, value: "a, B c,,d e", currentTags: ["b"] }),
      { tags: ["b", "a", "c", "d"], duplicates: ["B"] }
    )
    assert.deepStrictEqual(
      getSplittedTags({ splitChars: [","], allowDuplicates: true, maxTags: Infinity, value: "a,a", currentTags: ["a"] }),
      { tags: ["a", "a", "a"], duplicates: [] }
    )
  })
  it("filterPickedTags drops suggestions whose label is a tag", () => {
    assert.deepStrictEqual(filterPickedTags([{ value: "x", label: "X" }, { value: "y", label: "Y" }], [" x "]), [{ value: "y", label: "Y" }])
  })
})

const TagsMessage = UiSchema.TaggedEnum({
  RequestedOpenTags: {},
  RequestedCloseTags: {},
  UpdatedTags: { tags: Schema.Array(Schema.String) },
  UpdatedDraft: { draft: Schema.String },
  DuplicatedTag: { tag: Schema.String },
  ReachedMaxTags: { tag: Schema.String },
  RemovedTag: { tag: Schema.String },
  ClearedTags: {}
})

const Tags = Html.component({
  name: "Tags",
  props: Schema.Struct({ maxTags: Schema.optional(Schema.Number) }),
  model: Schema.Struct({ open: Schema.Boolean, tags: Schema.Array(Schema.String), draft: Schema.String, log: Schema.Array(Schema.String) }),
  message: TagsMessage
}).make({
  init: () => ({ open: false, tags: [], draft: "", log: [] }),
  update: {
    RequestedOpenTags: ($) => $.evolve({ open: true }),
    RequestedCloseTags: ($) => $.evolve({ open: false }),
    UpdatedTags: ($, { tags }) => $.evolve({ tags }),
    UpdatedDraft: ($, { draft }) => $.evolve({ draft }),
    DuplicatedTag: ($, { tag }) => $.evolve({ log: (log) => [...log, `dup ${tag}`] }),
    ReachedMaxTags: ($, { tag }) => $.evolve({ log: (log) => [...log, `max ${tag}`] }),
    RemovedTag: ($, { tag }) => $.evolve({ log: (log) => [...log, `removed ${tag}`] }),
    ClearedTags: ($) => $.evolve({ log: (log) => [...log, "cleared"] })
  },
  view: (h, model) =>
    h.div(
      h.p(`tags: ${model.tags.join("|")}`),
      h.p(`draft: ${model.draft}`),
      h.p(`log: ${model.log.join(";")}`),
      TagsInput(h, {
        label: "Tags",
        data,
        value: model.tags,
        onChange: (tags) => TagsMessage.UpdatedTags({ tags }),
        searchValue: model.draft,
        onSearchChange: (draft) => TagsMessage.UpdatedDraft({ draft }),
        onDuplicate: (tag) => TagsMessage.DuplicatedTag({ tag }),
        onMaxTags: (tag) => TagsMessage.ReachedMaxTags({ tag }),
        onRemove: (tag) => TagsMessage.RemovedTag({ tag }),
        maxTags: h.props.maxTags,
        dropdownOpened: model.open,
        onDropdownOpen: TagsMessage.RequestedOpenTags(),
        onDropdownClose: TagsMessage.RequestedCloseTags(),
        clearable: true,
        onClear: TagsMessage.ClearedTags()
      })
    )
})

describe("TagsInput behaviour", () => {
  it.effect("a picked suggestion is added; maxTags stops it", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Tags, { maxTags: 1 })
      s.childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: ["later"], reason: "item-press" }))
        .expect(Locator.text("tags: later")).toExist()
        .childEmit(ComboboxStore, ComboboxStoreEvents.RequestedValue({ value: ["later", "maybe"], reason: "item-press" }))
        .expect(Locator.text("tags: later")).toExist()
        .expect(Locator.text("log: max maybe")).toExist()
    }))

  it.effect("one keystroke's requests reach the caller in order", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Tags, {})
      s.childEmit(PillsInputRequests, PillsInputRequestsEvents.RequestedValue({ value: ["x"] }))
        .childEmit(PillsInputRequests, PillsInputRequestsEvents.RequestedSearch({ search: "" }))
        .childEmit(PillsInputRequests, PillsInputRequestsEvents.Duplicated({ value: "x" }))
        .expect(Locator.text("tags: x")).toExist()
        .expect(Locator.text("log: dup x")).toExist()
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    const field = Locator.className("mantine-TagsInput-inputField")

    it.effect("Enter adds the text as a tag and empties the field", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Tags, {})
        yield* play.type(field, "hello")
        yield* play.expect(Locator.text("draft: hello")).toExist()
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("tags: hello")).toExist()
        yield* play.expect(Locator.text("draft: ")).toExist()
      }))

    it.effect("a split character splits the text into tags; duplicates are reported", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Tags, {})
        yield* play.type(field, "a,b,A")
        yield* play.keydown(field, ",")
        yield* play.expect(Locator.text("tags: a|b")).toExist()
        yield* play.expect(Locator.text("log: dup A")).toExist()
        yield* play.expect(Locator.text("draft: ")).toExist()
      }))

    it.effect("Enter on a duplicate reports it and empties the field", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Tags, {})
        yield* play.type(field, "x")
        yield* play.keydown(field, "Enter")
        yield* play.type(field, "X")
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("tags: x")).toExist()
        yield* play.expect(Locator.text("log: dup X")).toExist()
      }))

    it.effect("Backspace in the empty field removes the last tag", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Tags, {})
        yield* play.type(field, "a")
        yield* play.keydown(field, "Enter")
        yield* play.type(field, "b")
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("tags: a|b")).toExist()
        yield* play.keydown(field, "Backspace")
        yield* play.expect(Locator.text("tags: a")).toExist()
        yield* play.expect(Locator.text("log: removed b")).toExist()
      }))

    it.effect("picking a suggestion adds it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Tags, {})
        yield* play.type(field, "lat")
        yield* play.click(Locator.text("later"))
        yield* play.expect(Locator.text("tags: later")).toExist()
      }))

    it.effect("a pill's remove button and the clear button", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Tags, {})
        yield* play.type(field, "a")
        yield* play.keydown(field, "Enter")
        yield* play.click(Locator.className("mantine-Pill-remove"))
        yield* play.expect(Locator.text("tags: ")).toExist()
        yield* play.type(field, "b")
        yield* play.keydown(field, "Enter")
        yield* play.expect(Locator.text("tags: b")).toExist()
        yield* play.click(Locator.className("mantine-InputClearButton-root"))
        yield* play.expect(Locator.text("tags: ")).toExist()
        // The pill's remove button sends `onChange`, then `onRemove`, as Mantine's.
        yield* play.expect(Locator.text("log: removed a;cleared")).toExist()
      }))
  })
})
