// @vitest-environment happy-dom
import { Mentions as MMentions } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  applyChangeToValue,
  buildHighlightSegments,
  createMarkupSerializer,
  detectQuery,
  getIdText,
  getMentions,
  getSelectionStates,
  insertMention,
  isQueryInText,
  makeTriggerRegex,
  mapMarkupIndex,
  mapPlainTextIndex,
  Mention,
  Mentions,
  type MentionsChangePayload,
  normalizeNewlines,
  resolveSources,
  toMentionConfig,
  walkMentions
} from "../src/components/Mentions.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity, type ProjectOptions } from "./overlayParity.ts"

// The dropdown target (the caret anchor, or the root with `anchorMode: "left"`)
// is the kit's input group: `role="group"` and the kit's state attributes.
const KIT_GROUP = new Set(["role", "data-combobox-group", "data-popup-open", "data-pressed", "data-popup-side", "data-list-empty", "data-disabled", "data-readonly", "data-placeholder"])
const mentionsParity: ProjectOptions = {
  ...comboboxParity,
  ignoreWhere: (node, attr) =>
    comboboxParity.ignoreWhere?.(node, attr) === true ||
    (node.attrs["data-combobox-group"] !== undefined && KIT_GROUP.has(attr))
}

const users = [{ id: "ann", display: "Ann" }, { id: "bob", display: "Bob" }, { id: "carl" }]
const tags = [{ id: "ui", display: "ui" }, { id: "effect", display: "effect" }]
const base = { comboboxProps: { withinPortal: false } }

describe("Mentions parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>, ReadonlyArray<Record<string, unknown>>?]> = [
    ["label and a mention", { label: "Comment", value: "Hi @[Ann](ann) there\n" }],
    ["empty, placeholder, description", { label: "Comment", description: "Mention people", placeholder: "Write…", value: "" }],
    ["single line, name, error, size lg", { singleLine: true, value: "x @[Bob](bob)", name: "n", error: "bad", size: "lg" }],
    ["min and max rows", { value: "a", minRows: 3, maxRows: 6 }],
    ["disabled", { label: "C", value: "@[Ann](ann)", disabled: true }],
    ["read only", { label: "C", value: "@[Ann](ann)", readOnly: true }],
    ["static mode", { label: "C", value: "@[Ann](ann)", mode: "static" }],
    ["required, withAsterisk", { label: "C", value: "", required: true }],
    ["filled variant, radius, size xs", { value: "a", variant: "filled", radius: "xl", size: "xs" }],
    ["anchor left, above, max height", { value: "a", anchorMode: "left", suggestionsPlacement: "above", maxDropdownHeight: 100 }],
    ["inline display", { value: "a", suggestionsDisplay: "inline" }],
    ["aria label of the list", { value: "a", a11ySuggestionsListLabel: "People" }],
    ["two sources", { value: "@[Ann](ann) #[ui](ui)" }, [{ trigger: "@", data: users }, { trigger: "#", data: tags }]],
    ["withTrigger and custom markup", { value: "{{ann|Ann}} x" }, [{ trigger: "@", data: users, withTrigger: true, markup: "{{__id__|__display__}}" }]],
    ["source className and style", { value: "@[Ann](ann)" }, [{ data: users, className: "my-mention", style: { color: "red" } }]],
    ["classNames and styles", { value: "@[Ann](ann)", classNames: { highlighter: "hl", field: "f", highlight: "h", dropdown: "dd" }, styles: { field: { color: "red" } } }],
    ["trailing newline", { value: "line\n" }],
    ["dropdown props", { value: "a", comboboxProps: { withinPortal: false, shadow: "md", radius: "lg", dropdownPadding: 6 } }]
  ]
  for (const [name, props, sources = [{ data: users }]] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => Mentions(h, { ...(props as any), sources: sources.map((source) => Mention(source as any)) }),
        m(
          MMentions,
          { ...base, ...props, comboboxProps: { ...base.comboboxProps, ...(props.comboboxProps as object) } },
          ...sources.map((source, index) => m(MMentions.Mention, { key: index, ...source }))
        ),
        mentionsParity
      ))
  }
  it.effect("renderMention", () =>
    expectOverlayParity(
      (h) =>
        Mentions(h, {
          value: "Hi @[Ann](ann)",
          sources: [Mention({ data: users })],
          renderMention: ({ display, trigger }) => h.b.children(`${trigger}${display}`)
        }),
      m(
        MMentions,
        { value: "Hi @[Ann](ann)", ...base, renderMention: ({ display, trigger }: any) => m("b", null, `${trigger}${display}`) },
        m(MMentions.Mention, { data: users })
      ),
      mentionsParity
    ))
})

describe("Mentions helpers", () => {
  const configs = resolveSources([{ trigger: "@" }, { trigger: "#", withTrigger: true }]).map((s) => s.config)

  it("serializes and parses markup", () => {
    const serializer = createMarkupSerializer("@[__display__](__id__)")
    assert.strictEqual(serializer.insert({ id: "ann", display: "Ann" }), "@[Ann](ann)")
    assert.deepStrictEqual(serializer.findAll("x @[Ann](ann) y"), [{ markup: "@[Ann](ann)", index: 2, id: "ann", display: "Ann" }])
    const idOnly = createMarkupSerializer("<__id__>")
    assert.deepStrictEqual(idOnly.findAll("<a>"), [{ markup: "<a>", index: 0, id: "a", display: "a" }])
    const reversed = createMarkupSerializer("(__id__)[__display__]")
    assert.deepStrictEqual(reversed.findAll("(b)[Bob]")[0]!.display, "Bob")
  })

  it("walks mentions into plain text and spans", () => {
    const walk = walkMentions("Hi @[Ann](ann) and #[ui](ui)", configs)
    assert.strictEqual(walk.plainText, "Hi Ann and #ui")
    assert.deepStrictEqual(walk.spans.map((s) => [s.plainStart, s.plainEnd, s.markupStart, s.markupEnd, s.trigger]), [
      [3, 6, 3, 14, "@"],
      [11, 14, 19, 28, "#"]
    ])
    assert.strictEqual(getIdText(walk, configs), "Hi ann and #ui")
    assert.deepStrictEqual(getMentions("Hi @[Ann](ann)").map((o) => [o.id, o.display, o.index, o.plainTextIndex]), [["ann", "Ann", 3, 3]])
  })

  it("maps indices between plain text and markup", () => {
    const walk = walkMentions("Hi @[Ann](ann)!", configs)
    assert.strictEqual(mapPlainTextIndex(walk, 2), 2)
    assert.strictEqual(mapPlainTextIndex(walk, 4, "START"), 3)
    assert.strictEqual(mapPlainTextIndex(walk, 4, "END"), 14)
    assert.strictEqual(mapPlainTextIndex(walk, 7), 15)
    assert.strictEqual(mapMarkupIndex(walk, 15), 7)
    assert.strictEqual(mapMarkupIndex(walk, 8), 3)
  })

  it("applies an edit: typing, and deleting into a mention removes it", () => {
    const walk = walkMentions("Hi @[Ann](ann)", configs)
    const typed = applyChangeToValue(walk, "Hi Ann!", { selectionStartBefore: 6, selectionEndBefore: 6, selectionEndAfter: 7 }, configs)
    assert.deepStrictEqual(typed, { value: "Hi @[Ann](ann)!", removedMention: false, caretPlainTextIndex: 7 })
    const deleted = applyChangeToValue(walk, "Hi An", { selectionStartBefore: 6, selectionEndBefore: 6, selectionEndAfter: 5 }, configs)
    assert.deepStrictEqual(deleted, { value: "Hi ", removedMention: true, caretPlainTextIndex: 3 })
  })

  it("detects the query before the caret", () => {
    const sources = resolveSources([{ trigger: "@" }, { trigger: "#" }])
    assert.deepStrictEqual(detectQuery("Hi @an", 6, sources), { sourceIndex: 0, query: "an", queryStart: 3, queryEnd: 6 })
    assert.strictEqual(detectQuery("Hi @an x", 8, sources), null)
    assert.strictEqual(detectQuery("mail@an", 7, sources), null)
    assert.deepStrictEqual(detectQuery("#ui", 3, sources)?.sourceIndex, 1)
    const spaced = resolveSources([{ trigger: "@", allowSpaceInQuery: true }])
    assert.strictEqual(detectQuery("@ann b", 6, spaced)?.query, "ann b")
    assert.strictEqual(isQueryInText({ sourceIndex: 0, query: "an", queryStart: 3, queryEnd: 6 }, "Hi @an", sources), true)
    assert.strictEqual(isQueryInText({ sourceIndex: 0, query: "an", queryStart: 3, queryEnd: 6 }, "Hi @", sources), false)
  })

  it("builds trigger regexes", () => {
    assert.match("x @bo", makeTriggerRegex("@"))
    assert.notMatch("x @bo b", makeTriggerRegex("@"))
    const regex = makeTriggerRegex(/[@#]/)
    assert.strictEqual("x #ab".match(regex)?.groups?.mentionsQuery, "ab")
    const custom = /(:([a-z]*))$/
    assert.strictEqual(makeTriggerRegex(custom), custom)
  })

  it("inserts a mention and moves the caret after it", () => {
    const walk = walkMentions("Hi @an", configs)
    const inserted = insertMention({ walk, config: configs[0]!, queryStart: 3, queryEnd: 6, id: "ann", display: "Ann", appendSpace: true })
    assert.deepStrictEqual(inserted, { value: "Hi @[Ann](ann) ", caret: 7 })
    const withTrigger = insertMention({ walk: walkMentions("#u", configs), config: configs[1]!, queryStart: 0, queryEnd: 2, id: "ui", display: "ui", appendSpace: false })
    assert.deepStrictEqual(withTrigger, { value: "#[ui](ui)", caret: 3 })
  })

  it("selection states and highlight segments", () => {
    const walk = walkMentions("Hi @[Ann](ann)", configs)
    assert.deepStrictEqual([...getSelectionStates(walk.spans, 4, 4)], [[3, "inside"]])
    assert.deepStrictEqual([...getSelectionStates(walk.spans, 3, 3)], [[3, "boundary"]])
    assert.deepStrictEqual([...getSelectionStates(walk.spans, 0, 6)], [[3, "full"]])
    assert.deepStrictEqual([...getSelectionStates(walk.spans, 4, 6)], [[3, "partial"]])
    const segments = buildHighlightSegments(walk.plainText, walk.spans, [{ props: { className: "c" } }], getSelectionStates(walk.spans, 4, 4))
    assert.deepStrictEqual(segments.map((s) => s.type === "text" ? s.text : [s.text, s.selectionState, s.className]), ["Hi ", ["Ann", "inside", "c"]])
  })

  it("normalizes newlines and configs", () => {
    assert.strictEqual(normalizeNewlines("a\r\nb\rc"), "a\nb\nc")
    assert.strictEqual(normalizeNewlines("a\nb", true), "a b")
    assert.strictEqual(toMentionConfig({ trigger: /[:]/ }).serializer.id, "@[__display__](__id__)")
    assert.strictEqual(toMentionConfig({ trigger: "#" }).serializer.id, "#[__display__](__id__)")
  })
})

const NoteMessage = UiSchema.TaggedEnum({
  UpdatedNote: { value: Schema.String, reason: Schema.String },
  AddedUser: { id: Schema.String }
})

const Note = Html.component({
  name: "Note",
  props: Schema.Struct({ inline: Schema.optional(Schema.Boolean), value: Schema.optional(Schema.String) }),
  model: Schema.Struct({ value: Schema.String, reason: Schema.String, added: Schema.String }),
  message: NoteMessage
}).make({
  init: ({ props }) => ({ value: props.value ?? "", reason: "", added: "" }),
  update: {
    UpdatedNote: ($, { value, reason }) => $.evolve({ value, reason }),
    AddedUser: ($, { id }) => $.evolve({ added: id })
  },
  view: (h, model) =>
    h.div(
      h.p(`value: ${model.value}`),
      h.p(`reason: ${model.reason}`),
      h.p(`added: ${model.added}`),
      Mentions(h, {
        label: "Note",
        value: model.value,
        onChange: (change: MentionsChangePayload) => NoteMessage.UpdatedNote({ value: change.value, reason: change.reason.type }),
        suggestionsDisplay: h.props.inline ? "inline" : "overlay",
        nothingFoundMessage: "Nobody",
        sources: [Mention({ data: users, onAdd: ({ id }) => NoteMessage.AddedUser({ id }) })]
      })
    )
})

const field = Locator.className("mantine-Mentions-field")
const option = (text: string) => Locator.text(text)

describe("Mentions behaviour", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("typing a trigger opens filtered suggestions, the first highlighted", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, {})
        yield* play.type(field, "Hi @b")
        yield* play.expect(Locator.text("value: Hi @b")).toExist()
        yield* play.expect(Locator.text("reason: input")).toExist()
        yield* play.expect(option("Bob")).toExist()
        yield* play.expect(Locator.attr("data-combobox-selected", "true")).toExist()
        yield* play.expect(Locator.className("mantine-Mentions-highlighter")).toExist()
      }))

    it.effect("arrows move the highlight, Enter inserts the mention", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, {})
        yield* play.type(field, "@")
        yield* play.expect(option("Ann")).toExist()
        yield* play.keydown(field, "ArrowDown", { selectionStart: 1, selectionEnd: 1 })
        yield* play.keydown(field, "Enter", { selectionStart: 1, selectionEnd: 1 })
        yield* play.expect(Locator.text("value: @[Bob](bob)")).toExist()
        yield* play.expect(Locator.text("reason: mention-add")).toExist()
        yield* play.expect(option("Ann")).toBeAbsent()
      }))

    it.effect("ArrowUp wraps to the last suggestion", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, {})
        yield* play.type(field, "@")
        yield* play.keydown(field, "ArrowUp", { selectionStart: 1, selectionEnd: 1 })
        yield* play.keydown(field, "Tab", { selectionStart: 1, selectionEnd: 1 })
        yield* play.expect(Locator.text("value: @[carl](carl)")).toExist()
      }))

    it.effect("pressing a suggestion inserts it and tells its source", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, {})
        yield* play.type(field, "Hi @a")
        yield* play.click(option("Ann"))
        yield* play.expect(Locator.text("value: Hi @[Ann](ann)")).toExist()
        yield* play.expect(Locator.text("added: ann")).toExist()
      }))

    it.effect("nothing found, then Escape closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, {})
        yield* play.type(field, "@zz")
        yield* play.expect(Locator.text("Nobody")).toExist()
        yield* play.expect(Locator.className("mantine-Mentions-nothingFound")).toExist()
        yield* play.keydown(field, "Escape", { selectionStart: 3, selectionEnd: 3 })
        yield* play.expect(Locator.text("Nobody")).toBeAbsent()
      }))

    it.effect("deleting into a mention removes it whole", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, { value: "Hi @[Ann](ann)" })
        yield* play.fire(field, "selectionchange", { selectionStart: 6, selectionEnd: 6 })
        yield* play.type(field, "Hi An")
        yield* play.expect(Locator.text("value: Hi ")).toExist()
        yield* play.expect(Locator.text("reason: mention-remove")).toExist()
      }))

    it.effect("undo puts the previous value back", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, {})
        yield* play.type(field, "a")
        yield* play.type(field, "a @")
        yield* play.click(option("Bob"))
        yield* play.expect(Locator.text("value: a @[Bob](bob)")).toExist()
        yield* play.keydown(field, "z", { ctrl: true, selectionStart: 6, selectionEnd: 6 })
        yield* play.expect(Locator.text("reason: undo")).toExist()
        yield* play.expect(Locator.text("value: a @")).toExist()
      }))

    it.effect("inline display: the completion shows, Tab accepts it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, { inline: true })
        yield* play.type(field, "@b")
        yield* play.expect(Locator.className("mantine-Mentions-inlineSuggestionText")).toExist()
        yield* play.expect(Locator.text("ob")).toExist()
        yield* play.keydown(field, "Tab", { selectionStart: 2, selectionEnd: 2 })
        yield* play.expect(Locator.text("value: @[Bob](bob)")).toExist()
      }))

    it.effect("inline display: Escape dismisses the completion", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Note, { inline: true })
        yield* play.type(field, "@b")
        yield* play.keydown(field, "Escape", { selectionStart: 2, selectionEnd: 2 })
        yield* play.expect(Locator.className("mantine-Mentions-inlineSuggestionText")).toBeAbsent()
      }))
  })
})
