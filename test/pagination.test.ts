import { Pagination as MPagination } from "@mantine/core"
import { usePagination } from "@mantine/hooks"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { Pagination, paginationRange } from "../src/components/Pagination.ts"
import { expectParity, m } from "./parity.ts"

/** The range the real `usePagination` computes, read out of a static render. */
const mantineRange = (options: { total: number; page: number; siblings: number; boundaries: number }) => {
  const Probe = () => createElement("pre", null, JSON.stringify(usePagination(options).range))
  const html = renderToStaticMarkup(createElement(Probe))
  return JSON.parse(html.slice("<pre>".length, -"</pre>".length).replace(/&quot;/g, "\""))
}

describe("paginationRange", () => {
  it("matches usePagination for a sweep of totals, pages, siblings and boundaries", () => {
    let checked = 0
    for (let total = 0; total <= 25; total++) {
      for (let page = 1; page <= Math.max(total, 1); page++) {
        for (const siblings of [0, 1, 2, 3]) {
          for (const boundaries of [0, 1, 2, 3]) {
            const options = { total, page, siblings, boundaries }
            assert.deepStrictEqual(paginationRange(options), mantineRange(options), JSON.stringify(options))
            checked++
          }
        }
      }
    }
    assert.isAbove(checked, 5000)
  })

  it("truncates a fractional total", () => {
    assert.deepStrictEqual(paginationRange({ total: 3.7, page: 1 }), mantineRange({ total: 3.7, page: 1, siblings: 1, boundaries: 1 }))
  })
})

describe("Pagination parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { total: 10 }],
    ["middle page, dots on both sides", { total: 20, value: 10 }],
    ["near the end", { total: 20, value: 18 }],
    ["withEdges", { total: 10, value: 5, withEdges: true }],
    ["last page, edges disabled", { total: 10, value: 10, withEdges: true }],
    ["size, radius, color", { total: 5, value: 2, size: "lg", radius: "xl", color: "red" }],
    ["numeric size, gap", { total: 5, size: 30, gap: "xs" }],
    ["autoContrast", { total: 5, color: "yellow.2", autoContrast: true }],
    ["disabled", { total: 3, disabled: true }],
    ["siblings and boundaries", { total: 40, value: 20, siblings: 2, boundaries: 3 }],
    ["no controls", { total: 5, withControls: false }],
    ["no pages", { total: 5, withPages: false, withEdges: true }],
    ["one page", { total: 1 }],
    ["style props", { total: 3, mt: "md", className: "extra", style: { color: "red" } }],
    ["classNames and styles", { total: 3, classNames: { control: "c", dots: "d" }, styles: { root: { padding: "1px" } } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Pagination(h, props as any), m(MPagination, props)))
  }

  it.effect("hideWithOnePage", () =>
    expectParity((h) => Pagination(h, { total: 1, hideWithOnePage: true }), m(MPagination, { total: 1, hideWithOnePage: true })))

  it.effect("total 0", () => expectParity((h) => Pagination(h, { total: 0 }), m(MPagination, { total: 0 })))

  it.effect("getItemProps and getControlProps", () =>
    expectParity(
      (h) =>
        Pagination(h, {
          total: 3,
          getItemProps: (page) => ({ attrs: { "aria-label": `Page ${page}` }, children: `P${page}` }),
          getControlProps: (control) => ({ attrs: { "aria-label": control } })
        }),
      m(MPagination, {
        total: 3,
        getItemProps: (page: number) => ({ "aria-label": `Page ${page}`, children: `P${page}` }),
        getControlProps: (control: string) => ({ "aria-label": control })
      })
    ))
})

const HarnessMessage = UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } })

const Harness = Html.component({
  name: "PaginationHarness",
  model: Schema.Struct({ page: Schema.Number, log: Schema.Array(Schema.Number) }),
  message: HarnessMessage
}).make({
  init: () => ({ page: 5, log: [] }),
  update: {
    ChangedPage: ($, { page }) => $.evolve({ page, log: (log) => [...log, page] })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log.join(",")),
      Pagination(h, {
        total: 10,
        value: model.page,
        withEdges: true,
        onChange: (page) => HarnessMessage.ChangedPage({ page }),
        getControlProps: (control) => ({ attrs: { "aria-label": control } })
      })
    )
})

const button = (name: string) => HtmlLocator.role("button", { name })
const log = HtmlLocator.role("status")

describe("Pagination behaviour", () => {
  it.effect("pages, previous, next, first and last send the caller's message with the page", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Harness, {})
      s.expect(button("5")).toHaveAttribute("aria-current", "page")
        .click(button("6"))
        .expect(log).toHaveText("6")
        .expect(button("6")).toHaveAttribute("data-active", "true")
        .click(button("next"))
        .expect(log).toHaveText("6,7")
        .click(button("previous"))
        .expect(log).toHaveText("6,7,6")
        .click(button("last"))
        .expect(log).toHaveText("6,7,6,10")
        .expect(button("next")).toBeDisabled()
        .expect(button("last")).toBeDisabled()
        .click(button("first"))
        .expect(log).toHaveText("6,7,6,10,1")
        .expect(button("previous")).toBeDisabled()
    }))
})
