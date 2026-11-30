import { Rating as MRating } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Rating } from "../src/components/Rating.ts"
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
    ["style props", { mt: "md", className: "extra", classNames: { label: "lbl" }, size: 30 }]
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

describe("Rating behaviour", () => {
  const RatingMessage = UiSchema.TaggedEnum({ RatedRecipe: { stars: Schema.Number } })
  const Recipe = Html.component({
    name: "Recipe",
    model: Schema.Struct({ stars: Schema.Number }),
    message: RatingMessage
  }).make({
    init: () => ({ stars: 1 }),
    update: (_, { stars }) => ({ stars }),
    view: (h, model) =>
      h.div.children(
        Rating(h, { value: model.stars, onChange: (stars) => RatingMessage.RatedRecipe({ stars }) }),
        h.output.children(String(model.stars))
      )
  })

  it.effect("clicking a star sends its value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Recipe, {})
      // The star's <label for=…> is the visible symbol.
      const radioId = s.get(HtmlLocator.role("radio", { name: "4" })).attrs?.id ?? ""
      s.click(Locator.attr("for", radioId))
        .expect(Locator.tag("output")).toHaveText("4")
        .expect(HtmlLocator.role("radio", { name: "4" })).toBeChecked()
    }))

  it.effect("Space on a radio sends its value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Recipe, {})
      s.keydown(HtmlLocator.role("radio", { name: "2" }), " ")
        .expect(Locator.tag("output")).toHaveText("2")
    }))
})
