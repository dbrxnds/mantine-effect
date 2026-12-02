// @vitest-environment happy-dom
import { ScrollArea as MScrollArea, Table as MTable } from "@mantine/core"
import { afterAll, beforeAll, describe, it } from "@effect/vitest"
import { behaviorParity, hover, type Scenario, step, unhover, wait } from "./behavior.ts"
import { clearLayout, installResizeObserver, layout, resize, scrollElement, setLayout, styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

// happy-dom has no layout: the viewport shows 300×200 of 600×1000 content,
// the scrollbars are 200 (vertical) and 300 (horizontal) long.
const TALL = [
  [".mantine-ScrollArea-viewport", { scrollHeight: 1000, clientHeight: 200, offsetHeight: 200, scrollWidth: 300, clientWidth: 300, offsetWidth: 300 }],
  [".mantine-ScrollArea-scrollbar[data-orientation=vertical]", { clientHeight: 200, offsetHeight: 200, clientWidth: 12, offsetWidth: 12 }],
  [".mantine-ScrollArea-scrollbar[data-orientation=horizontal]", { clientWidth: 300, offsetWidth: 300, clientHeight: 12, offsetHeight: 12 }]
] as const

const WIDE_AND_TALL = [
  [".mantine-ScrollArea-viewport", { scrollHeight: 1000, clientHeight: 200, offsetHeight: 200, scrollWidth: 600, clientWidth: 300, offsetWidth: 300 }],
  ...TALL.slice(1)
] as const

beforeAll(() => {
  installResizeObserver()
  setLayout(TALL)
})
afterAll(clearLayout)

const VIEWPORT = ".mantine-ScrollArea-viewport"

const scrollAreaScenario = (props: Record<string, unknown>, steps: Scenario["steps"], autosize = false): Scenario => ({
  initial: {},
  mantine: (_s, set) =>
    m(
      autosize ? MScrollArea.Autosize : MScrollArea,
      {
        h: 200,
        ...props,
        onScrollPositionChange: set("position"),
        onTopReached: () => set("edge")("top"),
        onBottomReached: () => set("edge")("bottom"),
        onLeftReached: () => set("edge")("left"),
        onRightReached: () => set("edge")("right"),
        ...(autosize ? { onOverflowChange: set("overflow") } : {})
      },
      m("div", null, "Content")
    ),
  port: (M, h, _s, set) =>
    (autosize ? M.ScrollAreaAutosize : M.ScrollArea)(h, {
      h: 200,
      ...props,
      onScrollPositionChange: set("position"),
      onTopReached: set("edge")("top"),
      onBottomReached: set("edge")("bottom"),
      onLeftReached: set("edge")("left"),
      onRightReached: set("edge")("right"),
      ...(autosize ? { onOverflowChange: set("overflow") } : {}),
      children: h.div.children("Content")
    } as any),
  steps: styled(["overflow-x", "overflow-y", "transform"], [resize({ width: 300, height: 200 }), ...steps]),
  // The first measurements land a few timers after mount: on a loaded machine
  // the harness can snapshot one side before them. The first step (a resize,
  // then a settle) compares the measured state.
  compareInitial: false,
  keep: ["dir"]
})

describe("behavior parity: ScrollArea", () => {
  for (const type of ["hover", "auto"] as const) {
    it.live(`${type}: the content grows wide, then narrow again: the horizontal scrollbar comes and goes`, () =>
      behaviorParity({
        ...scrollAreaScenario({ type }, []),
        steps: styled(["overflow-x", "overflow-y", "transform"], [
          resize({ width: 300, height: 200 }),
          layout(WIDE_AND_TALL),
          resize({ width: 300, height: 200 }),
          scrollElement(VIEWPORT, { left: 120, top: 400 }),
          hover(".mantine-ScrollArea-root"),
          layout(TALL),
          resize({ width: 300, height: 200 })
        ])
      }))
  }

  it.live("always: thumbs show for the overflowing axis; scrolling reports positions and edges", () =>
    behaviorParity(scrollAreaScenario({ type: "always" }, [
      scrollElement(VIEWPORT, { top: 300 }),
      scrollElement(VIEWPORT, { top: 800 }),
      scrollElement(VIEWPORT, { top: 799.5 }),
      scrollElement(VIEWPORT, { top: 400 }),
      scrollElement(VIEWPORT, { top: 0 })
    ])))

  it.live("both axes overflow: left and right edges, the corner", () =>
    behaviorParity({
      ...scrollAreaScenario({ type: "always" }, []),
      steps: styled(["overflow-x", "overflow-y", "transform"], [
        layout(WIDE_AND_TALL),
        resize({ width: 300, height: 200 }),
        scrollElement(VIEWPORT, { left: 300 }),
        scrollElement(VIEWPORT, { left: 0, top: 800 }),
        layout(TALL)
      ])
    }))

  it.live("hover: scrollbars show while the pointer is over the root, then hide", () =>
    behaviorParity(scrollAreaScenario({ type: "hover", scrollHideDelay: 400 }, [
      hover(".mantine-ScrollArea-root"),
      unhover(".mantine-ScrollArea-root"),
      wait(800)
    ])), 20_000)

  it.live("scroll: scrollbars show while scrolling, then hide", () =>
    behaviorParity(scrollAreaScenario({ type: "scroll", scrollHideDelay: 400 }, [
      scrollElement(VIEWPORT, { top: 100 }),
      wait(1000),
      scrollElement(VIEWPORT, { top: 200 }),
      hover(".mantine-ScrollArea-scrollbar"),
      wait(1000),
      unhover(".mantine-ScrollArea-scrollbar"),
      wait(1000)
    ])), 20_000)

  it.live("auto: only the overflowing axis", () =>
    behaviorParity(scrollAreaScenario({ type: "auto" }, [scrollElement(VIEWPORT, { top: 50 })])))

  it.live("never", () => behaviorParity(scrollAreaScenario({ type: "never" }, [scrollElement(VIEWPORT, { top: 50 })])))

  it.live("one axis, offsetScrollbars present", () =>
    behaviorParity(scrollAreaScenario({ type: "always", scrollbars: "y", offsetScrollbars: "present" }, [scrollElement(VIEWPORT, { top: 800 })])))

  it.live("offsetScrollbars, scrollbarSize, overscrollBehavior, scrollbar position", () =>
    behaviorParity(scrollAreaScenario(
      { type: "always", offsetScrollbars: true, scrollbarSize: 6, overscrollBehavior: "contain", verticalScrollbarPosition: "left" },
      [scrollElement(VIEWPORT, { top: 400 })]
    )))

  it.live("Autosize reports overflow changes", () =>
    behaviorParity(scrollAreaScenario({ type: "always", h: undefined, mah: 200 }, [
      scrollElement(VIEWPORT, { top: 200 }),
      layout([[VIEWPORT, { scrollHeight: 150, clientHeight: 150, offsetHeight: 150, scrollWidth: 300, clientWidth: 300, offsetWidth: 300 }]]),
      resize({ width: 300, height: 150 }),
      layout(TALL),
      resize({ width: 300, height: 200 })
    ], true)))

  it.live("Table.ScrollContainer: a wide table scrolls sideways in a ScrollArea", () =>
    behaviorParity({
      initial: {},
      mantine: () =>
        m(MTable.ScrollContainer, { minWidth: 600, maxHeight: 200 }, m(MTable, null, m(MTable.Tbody, null, m(MTable.Tr, null, m(MTable.Td, null, "Cell"))))),
      port: (M, h) =>
        M.TableScrollContainer(h, {
          minWidth: 600,
          maxHeight: 200,
          children: M.Table(h).children(M.TableTbody(h).children(M.TableTr(h).children(M.TableTd(h).children("Cell"))))
        }),
      compareInitial: false,
      steps: styled(["overflow-x", "overflow-y", "transform"], [
        layout(WIDE_AND_TALL),
        resize({ width: 300, height: 200 }),
        wait(600),
        scrollElement(VIEWPORT, { left: 150 }),
        scrollElement(VIEWPORT, { left: 300, top: 800 }),
        layout(TALL),
        resize({ width: 300, height: 200 })
      ])
    }))

  it.live("dragging the vertical scrollbar scrolls the viewport", () =>
    behaviorParity(scrollAreaScenario({ type: "always" }, [
      scrollbarDrag("vertical", [100, 150, 400, -50, 120]),
      viewportScrolled,
      scrollbarDrag("vertical", [180]),
      viewportScrolled
    ])))

  it.live("a wheel over the scrollbar scrolls the viewport", () =>
    behaviorParity(scrollAreaScenario({ type: "always" }, [wheel(120), viewportScrolled, wheel(5000), viewportScrolled])))
})

const pointerAt = (type: string, y: number, x = 5) =>
  new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, clientX: x, clientY: y })

/** A press on the scrollbar's track at the first point, moves through the rest, a release. */
const scrollbarDrag = (orientation: "vertical" | "horizontal", ys: ReadonlyArray<number>) =>
  step(`drag the ${orientation} scrollbar through ${ys.join(" ")}`, async (root) => {
    const scrollbar = root.querySelector<HTMLElement>(`.mantine-ScrollArea-scrollbar[data-orientation=${orientation}]`)!
    scrollbar.dispatchEvent(pointerAt("pointerdown", ys[0]!))
    for (const y of ys.slice(1)) {
      scrollbar.dispatchEvent(pointerAt("pointermove", y))
      await new Promise((resolve) => setTimeout(resolve, 30))
    }
    scrollbar.dispatchEvent(pointerAt("pointerup", ys[ys.length - 1]!))
  })

const wheel = (deltaY: number) =>
  step(`wheel ${deltaY} over the vertical scrollbar`, (root) => {
    const scrollbar = root.querySelector<HTMLElement>(".mantine-ScrollArea-scrollbar[data-orientation=vertical]")!
    scrollbar.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY }))
  })

/** Writes the viewport's scroll offset on it, and fires the `scroll` a browser would. */
const viewportScrolled = step("the viewport scrolled", (root) => {
  const viewport = root.querySelector<HTMLElement>(VIEWPORT)!
  viewport.setAttribute("data-scroll-top", String(viewport.scrollTop))
  viewport.dispatchEvent(new Event("scroll"))
})
