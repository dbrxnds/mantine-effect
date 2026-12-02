// @vitest-environment happy-dom
import { OverflowList as MOverflowList } from "@mantine/core"
import { afterAll, beforeAll, describe, it } from "@effect/vitest"
import { behaviorParity, click, type Scenario, step } from "./behavior.ts"
import { installResizeObserver, resize } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

// happy-dom has no layout. This lays the root's children out as a wrapping
// row (no gap): each child is `data-w` px wide (overflow elements 40px) and
// 20px tall, in a root as wide as the side's container says (`data-root-width`,
// 200px at first: each side renders in a fresh container).
const ROOT = ".mantine-OverflowList-root"
const rootWidthOf = (element: Element) =>
  Number(element.closest("#mantine-root, #port-root")?.getAttribute("data-root-width") ?? 200)
const widthOf = (element: Element) => Number(element.getAttribute("data-w") ?? 40)
const rect = (left: number, top: number, width: number, height: number) =>
  ({ x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect

let original: typeof Element.prototype.getBoundingClientRect
beforeAll(() => {
  installResizeObserver()
  original = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function(this: Element) {
    const rootWidth = rootWidthOf(this)
    if (this.matches(ROOT)) return rect(0, 0, rootWidth, 20)
    const parent = this.parentElement
    if (parent === null || !parent.matches(ROOT)) return rect(0, 0, 0, 0)
    let row = 0
    let x = 0
    for (const child of Array.from(parent.children)) {
      const width = widthOf(child)
      if (x > 0 && x + width > rootWidth) {
        row++
        x = 0
      }
      if (child === this) return rect(x, row * 20, width, 20)
      x += width
    }
    return rect(0, 0, 0, 0)
  }
})
afterAll(() => {
  Element.prototype.getBoundingClientRect = original
})

/** The root is now `width` px wide, and its `ResizeObserver` hears it. */
const rootWidthTo = (width: number) => {
  const inner = resize({ width, height: 20 }, ROOT)
  return step(`the root becomes ${width}px wide`, (root, side) => {
    root.setAttribute("data-root-width", String(width))
    return inner.run(root, side)
  })
}

const items = (count: number, width = 50) => Array.from({ length: count }, (_, i) => ({ id: `i${i}`, w: width }))

type Item = { readonly id: string; readonly w: number }

const listScenario = (
  props: Record<string, unknown>,
  steps: Scenario["steps"],
  data: ReadonlyArray<Item> = items(10),
  next: ReadonlyArray<Item> = items(3)
): Scenario => ({
  initial: { short: false },
  mantine: (s, set) =>
    m(
      "div",
      null,
      m("button", { type: "button", "data-toggle": "", onClick: () => set("short")(!s.short) }, "Toggle"),
      m(MOverflowList<Item>, {
        ...props,
        data: s.short ? next : data,
        renderItem: (item: Item, index: number) => m("span", { key: item.id, "data-w": item.w, "data-index": index }, item.id),
        renderOverflow: (rest: ReadonlyArray<Item>) =>
          m("button", { type: "button", "data-more": "", onClick: () => set("more")(rest.map((item) => item.id).join(",")) }, `+${rest.length}`)
      })
    ),
  port: (M, h, s, set) =>
    h.div.children(
      h.button.attrs({ type: "button", "data-toggle": "" }).on("click", set("short")(!s.short)).children("Toggle"),
      M.OverflowList(h, {
        ...props,
        data: s.short ? next : data,
        renderItem: (item: Item, index: number) =>
          h.span.attrs({ "data-w": String(item.w), "data-index": String(index) }).children(item.id),
        renderOverflow: (rest: ReadonlyArray<Item>) =>
          h.button.attrs({ type: "button", "data-more": "" }).on("click", set("more")(rest.map((item) => item.id).join(","))).children(`+${rest.length}`)
      } as any)
    ),
  steps: [rootWidthTo(200), ...steps]
})

describe("behavior parity: OverflowList", () => {
  it.live("shows what fits and an overflow element for the rest", () =>
    behaviorParity(listScenario({}, [click("[data-more]")])))

  it.live("follows the root's width", () =>
    behaviorParity(listScenario({}, [rootWidthTo(500), rootWidthTo(499), rootWidthTo(90), rootWidthTo(30), rootWidthTo(200), click("[data-more]")])))

  it.live("maxRows", () => behaviorParity(listScenario({ maxRows: 2 }, [rootWidthTo(500), rootWidthTo(220), click("[data-more]")])))

  it.live("collapseFrom start", () =>
    behaviorParity(listScenario({ collapseFrom: "start" }, [click("[data-more]"), rootWidthTo(330), rootWidthTo(60)])))

  it.live("collapseFrom start, two rows", () =>
    behaviorParity(listScenario({ collapseFrom: "start", maxRows: 2 }, [rootWidthTo(170), click("[data-more]")])))

  it.live("maxVisibleItems", () =>
    behaviorParity(listScenario({ maxVisibleItems: 2 }, [rootWidthTo(600), click("[data-more]"), rootWidthTo(60)])))

  it.live("new data measures again", () =>
    behaviorParity(listScenario({}, [click("[data-toggle]"), click("[data-toggle]"), rootWidthTo(120), click("[data-toggle]")])))

  it.live("one item wider than the root", () =>
    behaviorParity(listScenario({}, [rootWidthTo(100), rootWidthTo(400), click("[data-toggle]")], items(1, 300), items(1, 50))))

  it.live("items of different widths", () =>
    behaviorParity(listScenario(
      {},
      [rootWidthTo(250), rootWidthTo(150), click("[data-more]")],
      [{ id: "a", w: 120 }, { id: "b", w: 20 }, { id: "c", w: 90 }, { id: "d", w: 30 }, { id: "e", w: 60 }]
    )))
})
