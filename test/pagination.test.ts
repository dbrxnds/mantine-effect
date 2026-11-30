import { Pagination as MPagination } from "@mantine/core"
import { usePagination } from "@mantine/hooks"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { Pagination, paginationRange } from "../src/components/Pagination.ts"
import { expectParity, m } from "./parity.ts"

/** The range the real `usePagination` computes, read out of a static render. */
const mantineRange = (
  options: { total: number; page: number; siblings: number; boundaries: number; startValue?: number }
) => {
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

  it("matches usePagination with a startValue", () => {
    for (const startValue of [1, 3, 5.5]) {
      for (let total = 0; total <= 20; total++) {
        for (let page = startValue; page <= Math.max(total, startValue); page++) {
          for (const siblings of [0, 1, 2]) {
            for (const boundaries of [0, 1, 2]) {
              const options = { total, page, siblings, boundaries, startValue }
              assert.deepStrictEqual(paginationRange(options), mantineRange(options), JSON.stringify(options))
            }
          }
        }
      }
    }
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
    ["classNames and styles", { total: 3, classNames: { control: "c", dots: "d" }, styles: { root: { padding: "1px" } } }],
    ["startValue", { total: 15, startValue: 5, value: 9 }],
    ["responsive layout", { total: 20, value: 7, layout: "responsive", withEdges: true }],
    ["responsive layout, no pages", { total: 20, layout: "responsive", withPages: false }],
    ["responsive style props, unstyled", { total: 3, m: { base: 2, sm: 4 }, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Pagination(h, props as any), m(MPagination, props)))
  }

  it.effect("hideWithOnePage", () =>
    expectParity((h) => Pagination(h, { total: 1, hideWithOnePage: true }), m(MPagination, { total: 1, hideWithOnePage: true })))

  it.effect("formatLabel", () =>
    expectParity(
      (h) => Pagination(h, { total: 4, value: 2, layout: "responsive", formatLabel: ({ page, totalPages }) => `${page}/${totalPages}` }),
      m(MPagination, { total: 4, value: 2, layout: "responsive", formatLabel: ({ page, totalPages }: any) => `${page}/${totalPages}` })
    ))

  it.effect("icon components get Mantine's class and size", () =>
    Effect.gen(function*() {
      const icon = (name: string) => (props: { className?: string | undefined; style: object }) =>
        createElement("i", { className: props.className, style: props.style }, name)
      const portIcon = (h: Html.H<never>, name: string) => (props: { className?: string | undefined; style: Html.Style }) =>
        (props.className === undefined ? h.i : h.i.class(props.className)).style(props.style).children(name)
      yield* expectParity(
        (h) =>
          Pagination(h, {
            total: 20,
            value: 10,
            withEdges: true,
            nextIcon: portIcon(h, "n"),
            previousIcon: portIcon(h, "p"),
            firstIcon: portIcon(h, "f"),
            lastIcon: portIcon(h, "l"),
            dotsIcon: portIcon(h, "d")
          }),
        m(MPagination, {
          total: 20,
          value: 10,
          withEdges: true,
          nextIcon: icon("n"),
          previousIcon: icon("p"),
          firstIcon: icon("f"),
          lastIcon: icon("l"),
          dotsIcon: icon("d")
        })
      )
    }))

  it.effect("getItemProps component: links", () =>
    expectParity(
      (h) => Pagination(h, { total: 3, value: 2, getItemProps: (page) => ({ component: "a", attrs: { href: `?page=${page}` } }) }),
      m(MPagination, { total: 3, value: 2, getItemProps: (page: number) => ({ component: "a", href: `?page=${page}` }) })
    ))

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

const HarnessMessage = UiSchema.TaggedEnum({
  ChangedPage: { page: Schema.Number },
  PressedEdge: { edge: Schema.String }
})

const Harness = Html.component({
  name: "PaginationHarness",
  model: Schema.Struct({ page: Schema.Number, log: Schema.Array(Schema.Union([Schema.Number, Schema.String])) }),
  message: HarnessMessage
}).make({
  init: () => ({ page: 5, log: [] }),
  update: {
    ChangedPage: ($, { page }) => $.evolve({ page, log: (log) => [...log, page] }),
    PressedEdge: ($, { edge }) => $.evolve({ log: (log) => [...log, edge] })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log.join(",")),
      Pagination(h, {
        total: 10,
        value: model.page,
        withEdges: true,
        onChange: (page) => HarnessMessage.ChangedPage({ page }),
        onNextPage: HarnessMessage.PressedEdge({ edge: "N" }),
        onPreviousPage: HarnessMessage.PressedEdge({ edge: "P" }),
        onFirstPage: HarnessMessage.PressedEdge({ edge: "F" }),
        onLastPage: HarnessMessage.PressedEdge({ edge: "L" }),
        getControlProps: (control) => ({ attrs: { "aria-label": control } })
      })
    )
})

const button = (name: string) => HtmlLocator.role("button", { name })
const log = HtmlLocator.role("status")

it.layer(TestHost.layer(), { buildPerTest: true })("Pagination behaviour", (it) => {
  it.effect("pages send onChange; edges send their own message, then onChange with the page", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.expect(button("5")).toHaveAttribute("aria-current", "page")
      yield* play.click(button("6"))
      yield* play.expect(log).toHaveText("6")
      yield* play.expect(button("6")).toHaveAttribute("data-active", "true")
      yield* play.click(button("next"))
      yield* play.expect(log).toHaveText("6,N,7")
      yield* play.click(button("previous"))
      yield* play.expect(log).toHaveText("6,N,7,P,6")
      yield* play.click(button("last"))
      yield* play.expect(log).toHaveText("6,N,7,P,6,L,10")
      yield* play.expect(button("next")).toBeDisabled()
      yield* play.expect(button("last")).toBeDisabled()
      yield* play.click(button("first"))
      yield* play.expect(log).toHaveText("6,N,7,P,6,L,10,F,1")
      yield* play.expect(button("previous")).toBeDisabled()
      // The active page asks for itself again, as Mantine's setPage does.
      yield* play.click(button("1"))
      yield* play.expect(log).toHaveText("6,N,7,P,6,L,10,F,1,1")
    }))
})
