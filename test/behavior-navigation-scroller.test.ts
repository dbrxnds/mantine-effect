// @vitest-environment happy-dom
import { Scroller as MScroller } from "@mantine/core"
import { afterAll, beforeAll, describe, it } from "@effect/vitest"
import { behaviorParity, click, key, type Scenario, step } from "./behavior.ts"
import { clearLayout, installResizeObserver, layout, resize, scrollElement, setLayout, styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

// happy-dom has no layout: the container shows 300px of a 1000px strip.
const CONTAINER = ".mantine-Scroller-container"
const STRIP = [[CONTAINER, { scrollWidth: 1000, clientWidth: 300, offsetWidth: 300 }]] as const
const FITS = [[CONTAINER, { scrollWidth: 300, clientWidth: 300, offsetWidth: 300 }]] as const

let originalScrollBy: unknown
beforeAll(() => {
  installResizeObserver()
  setLayout(STRIP)
  originalScrollBy = (Element.prototype as any).scrollBy
  // happy-dom doesn't scroll: `scrollBy` moves the strip at once (and
  // records how it was asked), then fires the `scroll` a browser would.
  ;(Element.prototype as any).scrollBy = function(this: HTMLElement, options: ScrollToOptions) {
    this.setAttribute("data-scrolled-by", `${options.left} ${options.behavior}`)
    this.scrollLeft = this.scrollLeft + (options.left ?? 0)
    this.dispatchEvent(new Event("scroll"))
  }
})
afterAll(() => {
  clearLayout()
  ;(Element.prototype as any).scrollBy = originalScrollBy
})

const scrollerScenario = (props: Record<string, unknown>, steps: Scenario["steps"]): Scenario => ({
  initial: {},
  mantine: (_s, set) =>
    m(MScroller, { ...props }, m("button", { type: "button", "data-item": "", onClick: () => set("item")("pressed") }, "Item")),
  port: (M, h, _s, set) =>
    M.Scroller(h, {
      ...props,
      children: h.button.attrs({ type: "button", "data-item": "" }).on("click", set("item")("pressed")).children("Item")
    } as any),
  steps: styled(["cursor", "user-select"], [resize({ width: 300, height: 40 }), ...steps]),
  keep: ["aria-label"]
})

const mouseAt = (type: string, x: number) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, buttons: type === "mouseup" ? 0 : 1, clientX: x, screenX: x })

/** Presses on the container at the first x, moves through the rest; `release` lifts the button. */
const drag = (xs: ReadonlyArray<number>, release = true) =>
  step(`drag the strip through ${xs.join(" ")}`, (root) => {
    const container = root.querySelector<HTMLElement>(CONTAINER)!
    const target = container.querySelector<HTMLElement>("[data-item]") ?? container
    target.dispatchEvent(mouseAt("mousedown", xs[0]!))
    for (const x of xs.slice(1)) target.dispatchEvent(mouseAt("mousemove", x))
    if (release) target.dispatchEvent(mouseAt("mouseup", xs[xs.length - 1]!))
  })

const leave = step("the pointer leaves the strip", (root) => {
  // As a browser: a `mouseout` toward the page (React derives its
  // `onMouseLeave` from it), then the native `mouseleave`.
  const container = root.querySelector(CONTAINER)!
  container.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body }))
  document.body.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: container }))
  container.dispatchEvent(new MouseEvent("mouseleave", { bubbles: false, relatedTarget: document.body }))
})

const scrollPosition = step("the strip's scroll position", (root) => {
  const container = root.querySelector<HTMLElement>(CONTAINER)!
  container.setAttribute("data-scroll-left", String(container.scrollLeft))
})

describe("behavior parity: Scroller", () => {
  it.live("the controls follow the scroll position", () =>
    behaviorParity(scrollerScenario({}, [
      scrollElement(CONTAINER, { left: 200 }),
      scrollElement(CONTAINER, { left: 699 }),
      scrollElement(CONTAINER, { left: 698 }),
      scrollElement(CONTAINER, { left: 1 }),
      scrollElement(CONTAINER, { left: 2 }),
      scrollElement(CONTAINER, { left: 0 })
    ])))

  it.live("the controls scroll by scrollAmount, smoothly", () =>
    behaviorParity(scrollerScenario({}, [
      click("[data-position=end]"),
      scrollPosition,
      click("[data-position=end]"),
      click("[data-position=start]"),
      scrollPosition,
      key("Enter", { focus: "[data-position=end]" }),
      scrollPosition
    ])))

  it.live("custom scrollAmount", () =>
    behaviorParity(scrollerScenario({ scrollAmount: 450 }, [click("[data-position=end]"), scrollPosition, click("[data-position=start]")])))

  it.live("content that fits hides both controls; it then grows", () =>
    behaviorParity(scrollerScenario({}, [layout(FITS), resize({ width: 300, height: 40 }), layout(STRIP), resize({ width: 300, height: 40 })])))

  it.live("showStartControl and showEndControl keep the controls shown", () =>
    behaviorParity(scrollerScenario({ showStartControl: true, showEndControl: true }, [
      scrollElement(CONTAINER, { left: 700 }),
      click("[data-position=start]"),
      scrollPosition
    ])))

  it.live("dragging scrolls the strip and swallows the click it ends with", () =>
    behaviorParity(scrollerScenario({}, [
      drag([500, 480, 400]),
      scrollPosition,
      click("[data-item]"),
      click("[data-item]"),
      drag([400, 403]),
      scrollPosition,
      click("[data-item]")
    ])))

  it.live("the drag ends when the pointer leaves", () =>
    behaviorParity(scrollerScenario({}, [drag([500, 300], false), leave, scrollPosition, click("[data-item]"), drag([300, 350], true), scrollPosition])))

  it.live("draggable false", () =>
    behaviorParity(scrollerScenario({ draggable: false }, [drag([500, 300]), scrollPosition, click("[data-item]")])))

  it.live("RTL: the scroll position is negative toward the end", () =>
    behaviorParity(scrollerScenario({ style: { direction: "rtl" } }, [
      scrollElement(CONTAINER, { left: -200 }),
      scrollElement(CONTAINER, { left: -699 }),
      click("[data-position=start]"),
      scrollPosition
    ])))

  it.live("controlSize, edgeGradientColor and custom icons", () =>
    behaviorParity({
      initial: {},
      mantine: () =>
        m(MScroller, { controlSize: 40, edgeGradientColor: "red", startControlIcon: m("span", null, "<"), endControlIcon: m("span", null, ">") }, m("span", null, "Item")),
      port: (M, h) =>
        M.Scroller(h, {
          controlSize: 40,
          edgeGradientColor: "red",
          startControlIcon: h.span.children("<"),
          endControlIcon: h.span.children(">"),
          children: h.span.children("Item")
        }),
      steps: [resize({ width: 300, height: 40 }), scrollElement(CONTAINER, { left: 300 })]
    }))

  it.live("a control's own press handler replaces its scrolling", () =>
    behaviorParity({
      initial: {},
      mantine: (_s, set) =>
        m(MScroller, { endControlProps: { onClick: () => set("end")("pressed"), "aria-label": "Next" } }, m("span", null, "Item")),
      port: (M, h, _s, set) =>
        M.Scroller(h, { endControlProps: { onPress: set("end")("pressed"), attributes: { "aria-label": "Next" } }, children: h.span.children("Item") }),
      steps: [resize({ width: 300, height: 40 }), click("[data-position=end]"), scrollPosition],
      keep: ["aria-label"]
    }))
})
