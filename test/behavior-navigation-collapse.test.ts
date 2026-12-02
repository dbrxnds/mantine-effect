// @vitest-environment happy-dom
import { Collapse as MCollapse } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, type Scenario, step } from "./behavior.ts"
import { styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

const STYLES = ["display", "height", "width", "overflow", "opacity", "transition", "will-change", "box-sizing"]

interface CollapseCase {
  readonly props?: Record<string, unknown>
  readonly expanded?: boolean
  readonly animate?: boolean
  readonly steps: Scenario["steps"]
}

const toggle = click("button")

// A toggle button and the Collapse; `ended`/`started` log Mantine's
// onTransitionEnd/onTransitionStart (the port's messages).
const collapseScenario = ({ props = {}, expanded = false, animate = false, steps }: CollapseCase): Scenario => ({
  theme: animate ? { respectReducedMotion: false } : undefined,
  initial: { open: expanded },
  mantine: (s, set) => [
    m("button", { key: "b", type: "button", onClick: () => set("open")(!s.open) }, "Toggle"),
    m(
      MCollapse,
      { key: "c", ...props, expanded: s.open, onTransitionEnd: () => set("ended")(true), onTransitionStart: () => set("started")(true) },
      m("p", null, "Content")
    )
  ] as any,
  port: (M, h, s, set) => [
    h.button.attr("type", "button").on("click", set("open")(!s.open)).children("Toggle"),
    M.Collapse(h, {
      ...props,
      expanded: s.open as boolean,
      onTransitionEnd: set("ended")(true),
      onTransitionStart: set("started")(true),
      children: h.p.children("Content")
    })
  ],
  steps: styled(STYLES, steps),
  keep: [...ARIA_STATES, "aria-hidden", "inert"]
})

/** Gives every element a scroll size, as a laid-out page would. */
const measured = (size: number) =>
  step(`scroll size ${size}`, () => {
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => size })
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => size })
  })

const unmeasured = step("no scroll size", () => {
  delete (HTMLElement.prototype as any).scrollHeight
  delete (HTMLElement.prototype as any).scrollWidth
})

/** The collapsing element's size transition ends. */
const transitionEnd = (property: string) =>
  step(`transitionend ${property}`, (root) => {
    const element = root.querySelector("button")!.nextElementSibling as HTMLElement
    const event = new Event("transitionend", { bubbles: true }) as any
    event.propertyName = property
    element.dispatchEvent(event)
  })

describe("behavior parity: Collapse", () => {
  it.live("reduced motion: keepMounted display-none hides the content", () =>
    behaviorParity(collapseScenario({ props: { keepMountedMode: "display-none" }, steps: [toggle, toggle, toggle] })))

  it.live("reduced motion: keepMounted false drops the content", () =>
    behaviorParity(collapseScenario({ props: { keepMounted: false }, expanded: true, steps: [toggle, toggle] })))

  it.live("reduced motion: transitionDuration 0 is instant too", () =>
    behaviorParity(collapseScenario({ props: { transitionDuration: 0, keepMountedMode: "display-none" }, steps: [toggle, toggle] })))

  it.live("animated, nothing to measure: settles at once", () =>
    behaviorParity(collapseScenario({ animate: true, props: { keepMountedMode: "display-none" }, steps: [toggle, toggle, toggle] })))

  it.live("animated, measured: height goes to the size, then back to auto", () =>
    behaviorParity(collapseScenario({
      animate: true,
      props: { keepMountedMode: "display-none" },
      steps: [measured(120), toggle, transitionEnd("opacity"), transitionEnd("height"), toggle, transitionEnd("height"), unmeasured]
    })))

  it.live("animated, measured: the size changed while opening", () =>
    behaviorParity(collapseScenario({
      animate: true,
      props: { keepMountedMode: "display-none" },
      steps: [measured(120), toggle, measured(80), transitionEnd("height"), unmeasured]
    })))

  it.live("animated: reversing mid-transition", () =>
    behaviorParity(collapseScenario({
      animate: true,
      props: { keepMountedMode: "display-none" },
      steps: [measured(50), toggle, toggle, transitionEnd("height"), toggle, unmeasured]
    })))

  it.live("animated: transitionDuration null derives the duration", () =>
    behaviorParity(collapseScenario({
      animate: true,
      props: { transitionDuration: null, keepMountedMode: "display-none" },
      steps: [measured(300), toggle, transitionEnd("height"), toggle, transitionEnd("height"), unmeasured]
    })))

  it.live("animated: keepMounted false drops the content once closed", () =>
    behaviorParity(collapseScenario({
      animate: true,
      props: { keepMounted: false },
      expanded: true,
      steps: [measured(60), toggle, transitionEnd("height"), toggle, transitionEnd("height"), unmeasured]
    })))

  it.live("animated: animateOpacity false, custom timing", () =>
    behaviorParity(collapseScenario({
      animate: true,
      props: { animateOpacity: false, transitionTimingFunction: "linear", transitionDuration: 500, keepMountedMode: "display-none" },
      steps: [measured(40), toggle, transitionEnd("height"), toggle, transitionEnd("height"), unmeasured]
    })))

  it.live("animated, horizontal: the width animates", () =>
    behaviorParity(collapseScenario({
      animate: true,
      props: { orientation: "horizontal", keepMountedMode: "display-none" },
      steps: [measured(90), toggle, transitionEnd("height"), transitionEnd("width"), toggle, transitionEnd("width"), unmeasured]
    })))
})
