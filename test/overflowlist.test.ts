import { OverflowList as MOverflowList } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { getDataSignature, MeasureOverflowList, OverflowList } from "../src/components/OverflowList.ts"
import { expectParity, m } from "./parity.ts"

const data = ["a", "b", "c", "d", "e"]

describe("OverflowList parity", () => {
  // Mantine's server render has measured nothing: every item shows and the
  // overflow element doesn't. The port's state starts there too.
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["maxRows", { maxRows: 2 }],
    ["maxVisibleItems", { maxVisibleItems: 3 }],
    ["maxVisibleItems 0 renders all (Mantine skips the slice)", { maxVisibleItems: 0 }],
    ["collapseFrom start with maxVisibleItems", { collapseFrom: "start", maxVisibleItems: 2 }],
    ["styles api and style props", {
      className: "c",
      classNames: { root: "r" },
      styles: { root: { color: "red" } },
      style: { margin: "1px" },
      mt: "md",
      mod: { tone: "x" },
      variant: "v"
    }],
    ["unstyled", { unstyled: true }],
    ["vars", { vars: () => ({ root: { "--ol-gap": "3px" } }) }]
  ]
  // Mantine leaks `gap` onto the root as a DOM attribute; the port only writes `--ol-gap`.
  const quirks = { mantineQuirks: ["gap"] }
  const gapCases: ReadonlyArray<[string, Record<string, unknown>]> = [["gap key", { gap: "xs" }], ["gap number", { gap: 6 }]]
  for (const [name, props] of [...cases, ...gapCases]) {
    it.effect(name, () =>
      expectParity(
        (h) =>
          OverflowList(h, {
            ...(props as any),
            data,
            renderItem: (item: string, index) => h.span.attr("data-index", String(index)).children(item),
            renderOverflow: (rest: ReadonlyArray<string>) => h.b(`+${rest.length}`)
          }),
        m(MOverflowList, {
          ...props,
          data,
          renderItem: (item: string, index: number) => m("span", { "data-index": String(index) }, item),
          renderOverflow: (rest: ReadonlyArray<string>) => m("b", null, `+${rest.length}`)
        }),
        quirks
      ))
  }
})

describe("OverflowList signature", () => {
  it("keys primitives by value, objects by index, or by getItemKey", () => {
    assert.strictEqual(getDataSignature(["a", 1], undefined), "a\u00001")
    assert.strictEqual(getDataSignature([{}, {}], undefined), "0\u00001")
    assert.strictEqual(getDataSignature([{ id: "x" }], (item) => item.id), "x")
  })
})

// ---------------------------------------------------------------------------
// Behaviour
// ---------------------------------------------------------------------------

const HarnessProps = Schema.Struct({
  items: Schema.Array(Schema.String),
  collapseFrom: Schema.optional(Schema.Literals(["start", "end"])),
  maxRows: Schema.optional(Schema.Number)
})

const Harness = Html.component({
  name: "OverflowListHarness",
  props: HarnessProps,
  model: Schema.Struct({ clicked: Schema.String }),
  message: UiSchema.TaggedEnum({ ClickedMore: { count: Schema.Number } })
}).make({
  init: () => ({ clicked: "" }),
  update: { ClickedMore: ($, { count }) => $.evolve({ clicked: `${count}` }) },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.clicked),
      OverflowList(h, {
        data: h.props.items,
        collapseFrom: h.props.collapseFrom,
        maxRows: h.props.maxRows,
        renderItem: (item) => h.span.attr("data-item", item).children(item),
        renderOverflow: (rest) =>
          h.button.attr("type", "button").on("click", { _tag: "ClickedMore", count: rest.length } as any).children(
            `+${rest.length}`
          )
      })
    )
})

const item = (name: string) => Locator.attr("data-item", name)
const more = Locator.tag("button")
const counted = (visibleCount: number | null) => ({ _tag: "Counted", visibleCount } as const)
const overflowed = (overflows: boolean) => ({ _tag: "MeasuredOverflow", overflows } as const)
const resized = { _tag: "Resized" } as const

const args = (fields: Partial<Record<string, unknown>>) =>
  MeasureOverflowList({
    run: 1,
    phase: "measuring",
    subtractCount: 0,
    overflow: "none",
    collapseStart: false,
    maxRows: 1,
    maxVisibleItems: null,
    count: 5,
    ...fields
  } as any)

it.layer(TestHost.layer(), { buildPerTest: true })("OverflowList behaviour", (it) => {
  it.effect("measures every item, then shows the overflow element and takes items away until it fits", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { items: data })
      // Mounted: the measuring phase renders every item, without the overflow element.
      yield* play.expectMount(args({}))
      yield* play.expect(item("e")).toHaveText("e")
      yield* play.expect(more).toBeAbsent()
      // Three fit in the first row.
      yield* play.mounted(MeasureOverflowList, counted(3))
      yield* play.expectMount(args({ phase: "measuring-overflow-indicator", overflow: "last" }))
      yield* play.expect(item("c")).toHaveText("c")
      yield* play.expect(item("d")).toBeAbsent()
      yield* play.expect(more).toHaveText("+2")
      // The overflow element wrapped: one item goes.
      yield* play.mounted(MeasureOverflowList, overflowed(true))
      yield* play.expectMount(args({ phase: "measuring-overflow-indicator", overflow: "last", subtractCount: 1 }))
      yield* play.expect(item("c")).toBeAbsent()
      yield* play.expect(more).toHaveText("+3")
      // Now it fits.
      yield* play.mounted(MeasureOverflowList, overflowed(false))
      yield* play.expectMount(args({ phase: "normal", overflow: "last", subtractCount: 1 }))
      yield* play.click(more)
      yield* play.expect(Locator.tag("output")).toHaveText("3")
    }))

  it.effect("a resize while settled measures again from every item", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { items: data })
      yield* play.mounted(MeasureOverflowList, counted(2))
      yield* play.mounted(MeasureOverflowList, overflowed(false))
      yield* play.expect(item("c")).toBeAbsent()
      yield* play.mounted(MeasureOverflowList, resized)
      yield* play.expectMount(args({ run: 2 }))
      yield* play.expect(item("e")).toHaveText("e")
      yield* play.expect(more).toBeAbsent()
    }))

  it.effect("a resize while measuring is ignored", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { items: data })
      yield* play.mounted(MeasureOverflowList, resized)
      yield* play.expectMount(args({}))
    }))

  it.effect("new data starts over", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { items: data })
      yield* play.mounted(MeasureOverflowList, counted(2))
      yield* play.mounted(MeasureOverflowList, overflowed(false))
      play.root.setProps({ items: ["x", "y", "z"] })
      yield* TestHost.settle
      yield* play.expectMount(args({ run: 2, count: 3 }))
      yield* play.expect(item("z")).toHaveText("z")
    }))

  it.effect("nothing measured keeps the count", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { items: data })
      yield* play.mounted(MeasureOverflowList, counted(null))
      yield* play.expectMount(args({ phase: "measuring-overflow-indicator" }))
      yield* play.expect(more).toBeAbsent()
    }))

  it.effect("collapseFrom start: the overflow element comes first and the last items stay", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { items: data, collapseFrom: "start" })
      yield* play.mounted(MeasureOverflowList, counted(2))
      yield* play.expectMount(args({ phase: "measuring-overflow-indicator", overflow: "first", collapseStart: true }))
      yield* play.expect(item("c")).toBeAbsent()
      yield* play.expect(item("d")).toHaveText("d")
      yield* play.expect(more).toHaveText("+3")
    }))
})
