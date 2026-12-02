// @vitest-environment happy-dom
import { TableOfContents as MTableOfContents } from "@mantine/core"
import { afterAll, beforeAll, describe, it } from "@effect/vitest"
import { createElement, useEffect, useRef } from "react"
import { behaviorParity, click, type Scenario, step } from "./behavior.ts"
import { m } from "./parity.ts"

// happy-dom has no layout: a heading's top is its `data-top` minus the
// page's scroll, which `scrollTo` sets and announces with a `scroll` event.
let scrolled = 0
const original = HTMLElement.prototype.getBoundingClientRect
const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
beforeAll(() => {
  HTMLElement.prototype.getBoundingClientRect = function(this: HTMLElement) {
    const y = Number(this.dataset.top ?? 0) - scrolled
    return { x: 0, y, left: 0, top: y, right: 100, bottom: y + 20, width: 100, height: 20, toJSON: () => ({}) } as DOMRect
  }
  // Marks the heading a control scrolled to, so the snapshot shows it.
  HTMLElement.prototype.scrollIntoView = function(this: HTMLElement, options?: boolean | ScrollIntoViewOptions) {
    this.setAttribute("data-scrolled-into-view", JSON.stringify(options ?? {}))
  }
})
afterAll(() => {
  HTMLElement.prototype.getBoundingClientRect = original
  HTMLElement.prototype.scrollIntoView = originalScrollIntoView
})

const scrollTo = (y: number, host: "window" | string = "window") =>
  step(`scroll to ${y}`, (root) => {
    scrolled = y
    const target: EventTarget = host === "window" ? window : root.querySelector(host)!
    target.dispatchEvent(new Event("scroll"))
  })

const HEADINGS = [
  { tag: "h2", id: "intro", text: "Introduction", top: 0 },
  { tag: "h3", id: "install", text: "Installation", top: 300 },
  { tag: "h3", id: "usage", text: "Usage", top: 600 },
  { tag: "h2", id: "api", text: "API", top: 900 }
]

const headings = (extra: boolean) => [
  ...HEADINGS,
  ...(extra ? [{ tag: "h4", id: "more", text: "More", top: 1200 }] : [])
]

interface TocCase {
  readonly props?: Record<string, unknown>
  readonly scrollIntoView?: boolean
  readonly steps: Scenario["steps"]
}

const reset = step("scroll to the top", () => {
  scrolled = 0
})

// Mantine's reinitializeRef, called when `extra` changes (as the port's
// reinitializeKey does).
const MantineToc = ({ props, extra, set, scrollIntoView }: any) => {
  const reinitialize = useRef<() => void>(() => {})
  const first = useRef(true)
  useEffect(() => {
    if (first.current) first.current = false
    else reinitialize.current()
  }, [extra])
  return m(MTableOfContents, {
    ...props,
    reinitializeRef: reinitialize,
    getControlProps: ({ data, active }: any) => ({
      children: `${data.value}${active ? " *" : ""}`,
      onClick: () => {
        set("clicked")(data.value)
        if (scrollIntoView) data.getNode().scrollIntoView({ behavior: "smooth" })
      }
    })
  })
}

const tocScenario = ({ props = {}, scrollIntoView = false, steps }: TocCase): Scenario => ({
  initial: { extra: false },
  mantine: (s, set) =>
    m(
      "div",
      null,
      m("button", { "data-toggle": "", onClick: () => set("extra")(!s.extra) }, "Toggle"),
      createElement(MantineToc, { props, extra: s.extra, set, scrollIntoView }),
      ...headings(s.extra as boolean).map((heading) => m(heading.tag, { key: heading.id, id: heading.id, "data-top": heading.top }, heading.text))
    ),
  port: (M, h, s, set) =>
    h.div.children(
      h.button.attr("data-toggle", "").on("click", set("extra")(!s.extra)).children("Toggle"),
      M.TableOfContents(h, {
        ...props,
        reinitializeKey: String(s.extra),
        getControlProps: ({ data, active }: { data: { value: string }; active: boolean }) => ({
          children: `${data.value}${active ? " *" : ""}`,
          onClick: set("clicked")(data.value),
          scrollIntoView: scrollIntoView ? { behavior: "smooth" } : undefined
        })
      } as any),
      ...headings(s.extra as boolean).map((heading) =>
        (h as any)[heading.tag].attrs({ id: heading.id, "data-top": String(heading.top) }).children(heading.text)
      )
    ),
  steps: [reset, ...steps, reset],
  keep: ["id", "data-scrolled-into-view"]
})

const control = (i: number) => click(".mantine-TableOfContents-control", i)

describe("behavior parity: TableOfContents", () => {
  it.live("the heading nearest the top is active as the page scrolls", () =>
    behaviorParity(tocScenario({ steps: [scrollTo(280), scrollTo(500), scrollTo(1000), scrollTo(749), scrollTo(-200)] })))

  it.live("offset", () =>
    behaviorParity(tocScenario({ props: { scrollSpyOptions: { offset: 300 } }, steps: [scrollTo(0), scrollTo(320), scrollTo(700)] })))

  it.live("a click reports and scrolls its heading into view", () =>
    behaviorParity(tocScenario({ scrollIntoView: true, steps: [control(2), control(0), scrollTo(600)] })))

  it.live("selector, getDepth, getValue, minDepthToOffset, variants", () =>
    behaviorParity(tocScenario({
      props: {
        variant: "light",
        color: "red",
        minDepthToOffset: 2,
        depthOffset: 20,
        size: "lg",
        radius: "xl",
        scrollSpyOptions: {
          selector: "h2, h3",
          getDepth: (heading: any) => heading.tagName === "H2" ? 2 : 3,
          getValue: (heading: any) => `${heading.textContent}!`
        }
      },
      steps: [scrollTo(300), control(1)]
    })))

  it.live("reinitialize finds new headings", () =>
    behaviorParity(tocScenario({ steps: [click("[data-toggle]"), scrollTo(1200), click("[data-toggle]")] })))

  it.live("a scroll host other than the window", () =>
    behaviorParity({
      initial: {},
      mantine: () => createElement(ScrollHostToc),
      port: (M, h) =>
        h.div.children(
          M.TableOfContents(h, { scrollSpyOptions: { scrollHost: "#host" } }),
          h.div.attr("id", "host").children(
            ...HEADINGS.map((heading) => (h as any)[heading.tag].attrs({ id: heading.id, "data-top": String(heading.top) }).children(heading.text))
          )
        ),
      steps: [reset, scrollTo(600), scrollTo(900, "#host"), scrollTo(300, "#host"), reset],
      keep: ["id"]
    }))
})

const ScrollHostToc = () => {
  const host = useRef<HTMLDivElement>(null)
  return m(
    "div",
    null,
    m(MTableOfContents, { scrollSpyOptions: { scrollHost: host as any } }),
    m("div", { id: "host", ref: host }, ...HEADINGS.map((heading) => m(heading.tag, { key: heading.id, id: heading.id, "data-top": heading.top }, heading.text)))
  )
}
