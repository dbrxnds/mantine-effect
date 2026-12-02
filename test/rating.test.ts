import { DirectionProvider as MDirectionProvider, Rating as MRating } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { DirectionProvider } from "@effect/ui-kit"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Rating, ratingFromCoordinates, RatingStateMessage, TrackRatingPointer } from "../src/components/Rating.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("Rating parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value", { value: 3 }],
    ["fractions", { value: 2.5, fractions: 2 }],
    ["fractions rounded", { value: 1.3, fractions: 3, count: 3 }],
    ["readOnly", { value: 1.5, fractions: 2, readOnly: true }],
    ["count size color", { value: 2, count: 8, size: "xl", color: "red" }],
    ["highlightSelectedOnly", { value: 3, highlightSelectedOnly: true }],
    ["symbol label", { value: 1, count: 2, getSymbolLabel: (v: number) => `${v} stars` }],
    ["style props", { mt: "md", className: "extra", classNames: { label: "lbl" }, size: 30 }],
    ["fractions 4 highlight", { value: 2.75, fractions: 4, count: 3, highlightSelectedOnly: true }],
    ["variant theme color", { value: 2, color: "blue.3", variant: "x" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => Rating(h, { id: "r", name: "stars", ...props } as any),
        m(MRating, { id: "r", name: "stars", onChange: noop, ...props })
      ))
  }
  it.effect("custom symbols", () =>
    expectParity(
      (h) =>
        Rating(h, {
          id: "r",
          name: "stars",
          value: 2,
          count: 3,
          emptySymbol: (v) => h.span(`e${v}`),
          fullSymbol: h.b("F")
        }),
      m(MRating, {
        id: "r",
        name: "stars",
        value: 2,
        count: 3,
        onChange: noop,
        emptySymbol: (v: number) => m("span", null, `e${v}`),
        fullSymbol: m("b", null, "F")
      })
    ))
})

describe("Rating hover preview parity", () => {
  // The preview is Model state; a given Model renders as Mantine renders that state.
  it("ratingFromCoordinates is Mantine's getRatingFromCoordinates", () => {
    const box = { left: 100, right: 200, width: 100 }
    assert.strictEqual(ratingFromCoordinates(141, box, { count: 5, fractions: 1, rtl: false }), 3)
    assert.strictEqual(ratingFromCoordinates(141, box, { count: 5, fractions: 2, rtl: false }), 2.5)
    assert.strictEqual(ratingFromCoordinates(141, box, { count: 5, fractions: 1, rtl: true }), 3)
    assert.strictEqual(ratingFromCoordinates(105, box, { count: 5, fractions: 1, rtl: true }), 5)
    assert.strictEqual(ratingFromCoordinates(90, box, { count: 5, fractions: 4, rtl: false }), 0.25)
  })
})

describe("Rating right-to-left parity", () => {
  it.effect("clip paths follow DirectionProvider", () =>
    expectParity(
      (h) =>
        DirectionProvider(h, {
          props: { direction: "rtl" },
          view: () => Rating(h, { id: "r", name: "stars", value: 1.5, fractions: 2, count: 2 })
        }),
      m(MDirectionProvider, { initialDirection: "rtl" }, m(MRating, { id: "r", name: "stars", value: 1.5, fractions: 2, count: 2, onChange: noop }))
    ))
})

const RecipeMessage = UiSchema.TaggedEnum({
  RatedRecipe: { stars: Schema.Number },
  PreviewedRecipe: { stars: Schema.Number }
})
const Recipe = Html.component({
  name: "Recipe",
  props: Schema.Struct({ allowClear: Schema.Boolean, readOnly: Schema.Boolean }),
  model: Schema.Struct({ stars: Schema.Number, preview: Schema.Number, picks: Schema.Number }),
  message: RecipeMessage
}).make({
  init: () => ({ stars: 1, preview: -1, picks: 0 }),
  update: ($, message) =>
    RecipeMessage.match(message, {
      RatedRecipe: ({ stars }) => $.evolve({ stars, picks: (n) => n + 1 }),
      PreviewedRecipe: ({ stars }) => $.evolve({ preview: stars })
    }),
  view: (h, model) =>
    h.div.children(
      Rating(h, {
        value: model.stars,
        allowClear: h.props.allowClear,
        readOnly: h.props.readOnly,
        onChange: (stars) => RecipeMessage.RatedRecipe({ stars }),
        onHover: (stars) => RecipeMessage.PreviewedRecipe({ stars })
      }),
      h.output.children(`${model.stars}/${model.preview}/${model.picks}`)
    )
})
const output = Locator.tag("output")
const radio = (name: string) => HtmlLocator.role("radio", { name })
const root = Locator.attr("data-size", "sm")

it.layer(TestHost.layer(), { buildPerTest: true })("Rating behaviour", (it) => {
  it.effect("clicking a star sends its value, even the current one", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Recipe, { allowClear: false, readOnly: false })
      // The root's `TrackRatingPointer` reports a press on a label and Space or Enter on a radio.
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.ClickedSymbol({ value: 4 }))
      yield* play.expect(output).toHaveText("4/-1/1")
      yield* play.expect(radio("4")).toBeChecked()
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.PressedSymbolKey({ value: 4 }))
      yield* play.expect(output).toHaveText("4/-1/2")
    }))

  it.effect("Space or Enter on a radio picks it; moving between radios previews", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Recipe, { allowClear: false, readOnly: false })
      yield* play.change(radio("3"), { checked: true })
      yield* play.expect(radio("3")).toHaveAttribute("data-active", "true")
      yield* play.expect(output).toHaveText("1/-1/0")
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.PressedSymbolKey({ value: 2 }))
      yield* play.expect(output).toHaveText("2/-1/1")
    }))

  it.effect("the pointer previews the value under it, and leaving ends the preview", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Recipe, { allowClear: false, readOnly: false })
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.EnteredPointer())
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.MovedPointer({ value: 3 }))
      yield* play.expect(output).toHaveText("1/3/0")
      // The symbols show the preview: three full stars, the third group active.
      yield* play.expect(radio("3")).toHaveAttribute("data-active", "true")
      yield* play.expect(Locator.and(Locator.className("mantine-Rating-symbolGroup"), Locator.attr("data-active"))).toHaveText("")
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.MovedPointer({ value: 3 }))
      yield* play.expect(output).toHaveText("1/3/0")
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.LeftPointer())
      yield* play.expect(output).toHaveText("1/-1/0")
      yield* play.expect(radio("1")).toHaveAttribute("data-active", "true")
    }))

  it.effect("a tap picks the value under it", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Recipe, { allowClear: false, readOnly: false })
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.TappedSymbol({ value: 5 }))
      yield* play.expect(output).toHaveText("5/-1/1")
    }))

  it.effect("allowClear: picking the current value sends 0", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Recipe, { allowClear: true, readOnly: false })
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.PressedSymbolKey({ value: 1 }))
      yield* play.expect(output).toHaveText("0/-1/1")
    }))

  it.effect("readOnly draws no radios and ignores the pointer", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Recipe, { allowClear: false, readOnly: true })
      yield* play.expect(radio("1")).toBeAbsent()
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.MovedPointer({ value: 4 }))
      yield* play.mounted(root, TrackRatingPointer, RatingStateMessage.TappedSymbol({ value: 4 }))
      yield* play.expect(output).toHaveText("1/-1/0")
    }))
})
