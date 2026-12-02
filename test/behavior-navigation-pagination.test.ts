// @vitest-environment happy-dom
import { Pagination as MPagination } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, clickText, key, pressElement, type Scenario, step } from "./behavior.ts"
import { m } from "./parity.ts"

interface PaginationCase {
  readonly props?: Record<string, unknown>
  readonly page?: number
  readonly steps: Scenario["steps"]
}

// The edges also report `onFirstPage`… as `edge` entries, before `onChange`.
const paginationScenario = ({ props = {}, page = 1, steps }: PaginationCase): Scenario => ({
  initial: { page },
  mantine: (s, set) =>
    m(MPagination, {
      total: 10,
      ...props,
      value: s.page,
      onChange: set("page"),
      onFirstPage: () => set("edge")("first"),
      onPreviousPage: () => set("edge")("previous"),
      onNextPage: () => set("edge")("next"),
      onLastPage: () => set("edge")("last")
    }),
  port: (M, h, s, set) =>
    M.Pagination(h, {
      total: 10,
      ...props,
      value: s.page as number,
      onChange: set("page"),
      onFirstPage: set("edge")("first"),
      onPreviousPage: set("edge")("previous"),
      onNextPage: set("edge")("next"),
      onLastPage: set("edge")("last")
    } as any),
  steps,
  keep: [...ARIA_STATES, "aria-label"]
})

const control = (i: number) => click(".mantine-Pagination-control", i)
/** The `offset`th control from the end (0: next, or last with edges). */
const fromEnd = (offset: number) =>
  step(`press control ${offset} from the end`, (root) => {
    const all = Array.from(root.querySelectorAll<HTMLElement>(".mantine-Pagination-control"))
    pressElement(all[all.length - 1 - offset]!)
  })

describe("behavior parity: Pagination", () => {
  it.live("pages, dots and the previous/next controls", () =>
    behaviorParity(paginationScenario({
      steps: [clickText("5", "button"), clickText("6", "button"), control(0), control(0), clickText("10", "button"), fromEnd(0), clickText("1", "button"), control(0), fromEnd(0)]
    })))

  it.live("edges report themselves, then ask for the page", () =>
    behaviorParity(paginationScenario({
      props: { withEdges: true },
      page: 4,
      steps: [control(0), control(0), control(1), fromEnd(1), fromEnd(1), fromEnd(0), fromEnd(1), control(1)]
    })))

  it.live("clicking the active page asks for it again", () =>
    behaviorParity(paginationScenario({ page: 3, steps: [clickText("3", "button")] })))

  it.live("siblings and boundaries", () =>
    behaviorParity(paginationScenario({
      props: { total: 30, siblings: 2, boundaries: 2 },
      steps: [clickText("7", "button"), clickText("9", "button"), clickText("29", "button"), clickText("26", "button"), clickText("1", "button")]
    })))

  it.live("no siblings, no boundaries", () =>
    behaviorParity(paginationScenario({
      props: { total: 20, siblings: 0, boundaries: 0 },
      page: 10,
      steps: [control(0), control(2), control(2), clickText("11", "button")]
    })))

  it.live("startValue: pages from 5; previous isn't disabled on the first page (Mantine compares with 1)", () =>
    behaviorParity(paginationScenario({
      props: { total: 15, startValue: 5, withEdges: true },
      page: 5,
      steps: [control(1), control(0), control(3), fromEnd(0), fromEnd(1), clickText("5", "button")]
    })))

  it.live("disabled: nothing reacts", () =>
    behaviorParity(paginationScenario({ props: { disabled: true, withEdges: true }, page: 3, steps: [control(0), control(4), clickText("4", "button")] })))

  it.live("keyboard: Tab through the controls, Enter and Space press them", () =>
    behaviorParity(paginationScenario({
      props: { withEdges: true },
      page: 2,
      steps: [key("Tab", { focus: ".mantine-Pagination-control" }), key("Enter"), key("Tab"), key("Tab"), key(" "), key("Tab", { shiftKey: true }), key("Enter")]
    })))

  it.live("responsive layout with its label", () =>
    behaviorParity(paginationScenario({ props: { layout: "responsive", withEdges: true }, steps: [control(2), fromEnd(1), fromEnd(0)] })))

  it.live("responsive layout with formatLabel", () =>
    behaviorParity(paginationScenario({
      props: { layout: "responsive", formatLabel: ({ page, totalPages }: any) => `${page} / ${totalPages}` },
      steps: [control(4), control(0)]
    })))

  it.live("no controls, no pages", () =>
    behaviorParity(paginationScenario({ props: { withControls: false, withEdges: true, withPages: false }, steps: [control(1), control(0)] })))

  it.live("a page beyond total", () =>
    behaviorParity(paginationScenario({ props: { total: 5 }, page: 8, steps: [fromEnd(0), control(0)] })))

  it.live("hideWithOnePage and total 1", () =>
    behaviorParity(paginationScenario({ props: { total: 1, hideWithOnePage: true }, steps: [] })))

  it.live("total 1 without hideWithOnePage", () =>
    behaviorParity(paginationScenario({ props: { total: 1 }, steps: [control(0), control(1), control(2)] })))
})
