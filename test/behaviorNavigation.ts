/**
 * Helpers for the navigation group's behavior scenarios
 * (`test/behavior-navigation-*.test.ts`).
 */
import type { Step } from "./behavior.ts"

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const MARK = "data-inline-"

/**
 * The projection compares only the CSS variables of inline styles. This
 * writes the given inline properties (`display`, `height`…) of every element
 * as `data-inline-<property>` attributes, so they're compared too: `step`
 * runs, the sides settle, then the marks are written (previous marks are
 * cleared first, so none goes stale).
 */
export const withStyles = (properties: ReadonlyArray<string>, inner: Step): Step => ({
  label: `${inner.label} (inline ${properties.join(", ")})`,
  run: async (root, side) => {
    for (const element of Array.from(root.querySelectorAll("*"))) {
      for (const name of element.getAttributeNames()) if (name.startsWith(MARK)) element.removeAttribute(name)
    }
    await inner.run(root, side)
    await sleep(120)
    for (const element of Array.from(root.querySelectorAll<HTMLElement>("[style]"))) {
      for (const property of properties) {
        const value = element.style.getPropertyValue(property)
        if (value !== "") element.setAttribute(`${MARK}${property}`, value)
      }
    }
  }
})

/** `withStyles` on each step. */
export const styled = (properties: ReadonlyArray<string>, steps: ReadonlyArray<Step>): ReadonlyArray<Step> =>
  steps.map((step) => withStyles(properties, step))

/** A step that does nothing: with `withStyles`, marks the current state. */
export const noop: Step = { label: "nothing", run: () => {} }

interface Observed {
  readonly observer: FakeResizeObserver
  readonly target: Element
}

const observed = new Set<Observed>()

const entryOf = (target: Element, width: number, height: number): ResizeObserverEntry => {
  const rect = { x: 0, y: 0, top: 0, left: 0, bottom: height, right: width, width, height }
  return {
    target,
    contentRect: rect,
    borderBoxSize: [{ blockSize: height, inlineSize: width }],
    contentBoxSize: [{ blockSize: height, inlineSize: width }],
    devicePixelContentBoxSize: []
  } as unknown as ResizeObserverEntry
}

/**
 * A `ResizeObserver` for happy-dom, which has no layout: it reports each
 * element once when observed, at its `offsetWidth`/`offsetHeight` (see
 * `setLayout`), as a browser does, then only when `resize` says so.
 */
class FakeResizeObserver {
  readonly callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }
  observe(target: Element) {
    const entry = { observer: this, target }
    observed.add(entry)
    // A browser reports every observed element once, at its current size.
    setTimeout(() => {
      if (!observed.has(entry)) return
      const element = target as HTMLElement
      this.callback([entryOf(target, element.offsetWidth ?? 0, element.offsetHeight ?? 0)], this as unknown as ResizeObserver)
    }, 0)
  }
  unobserve(target: Element) {
    for (const entry of observed) if (entry.observer === this && entry.target === target) observed.delete(entry)
  }
  disconnect() {
    for (const entry of observed) if (entry.observer === this) observed.delete(entry)
  }
}

/** Installs the fake `ResizeObserver` on the window. */
export const installResizeObserver = () => {
  Object.defineProperty(window, "ResizeObserver", { configurable: true, writable: true, value: FakeResizeObserver })
  Object.defineProperty(globalThis, "ResizeObserver", { configurable: true, writable: true, value: FakeResizeObserver })
}

/**
 * Every observed element inside the container matching `selector` (all of
 * them without one) gets the size: its observers hear one entry each.
 */
export const resize = (size: { readonly width?: number; readonly height: number }, selector?: string): Step => ({
  label: `resize to ${size.width ?? 0}×${size.height}`,
  run: (root) => {
    for (const { observer, target } of [...observed]) {
      if (!root.contains(target)) continue
      if (selector !== undefined && !target.matches(selector)) continue
      observer.callback([entryOf(target, size.width ?? 0, size.height)], observer as unknown as ResizeObserver)
    }
  }
})

export type Box = Partial<Record<
  | "scrollHeight"
  | "scrollWidth"
  | "clientHeight"
  | "clientWidth"
  | "offsetHeight"
  | "offsetWidth",
  number
>>

const BOX_KEYS = ["scrollHeight", "scrollWidth", "clientHeight", "clientWidth", "offsetHeight", "offsetWidth"] as const

let layoutRules: ReadonlyArray<readonly [string, Box]> = []

/** Rules a `layout` step set for one side's container (the sides run one after the other). */
const sideRules = new WeakMap<Element, ReadonlyArray<readonly [string, Box]>>()

const boxOf = (element: Element): Box | undefined => {
  const side = element.closest("#mantine-root, #port-root")
  const rules = (side === null ? undefined : sideRules.get(side)) ?? layoutRules
  for (const [selector, box] of rules) if (element.matches(selector)) return box
  return undefined
}

/**
 * The scroll offsets of an element with a layout rule stay in its scroll
 * range, as a browser keeps them (happy-dom takes any number): `0` to
 * `scrollHeight - clientHeight`, and for `scrollLeft` in RTL the negative
 * range down to `-(scrollWidth - clientWidth)`.
 */
const clampedScroll = (name: "scrollTop" | "scrollLeft") => {
  const original = Object.getOwnPropertyDescriptor(Element.prototype, name)!
  return {
    configurable: true,
    get(this: HTMLElement) {
      return original.get!.call(this)
    },
    set(this: HTMLElement, value: number) {
      const box = boxOf(this)
      if (box === undefined) return original.set!.call(this, value)
      const max = name === "scrollTop"
        ? Math.max(0, (box.scrollHeight ?? 0) - (box.clientHeight ?? 0))
        : Math.max(0, (box.scrollWidth ?? 0) - (box.clientWidth ?? 0))
      const rtl = name === "scrollLeft" && getComputedStyle(this).direction === "rtl"
      original.set!.call(this, rtl ? Math.min(0, Math.max(-max, value)) : Math.min(max, Math.max(0, value)))
    }
  }
}

/**
 * Gives elements sizes, as a laid-out page would: the first rule whose
 * selector an element matches sets its `scrollHeight`, `clientWidth`…
 * (others are 0), keeps its scroll offsets in range (`clampedScroll`), and
 * its `getBoundingClientRect` is its offset size at the origin.
 */
export const setLayout = (rules: ReadonlyArray<readonly [string, Box]>) => {
  layoutRules = rules
  if (originalRect === undefined) {
    originalRect = Element.prototype.getBoundingClientRect
    const fallback = originalRect
    Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
      configurable: true,
      writable: true,
      value(this: HTMLElement) {
        const box = boxOf(this)
        if (box === undefined) return fallback.call(this)
        const width = box.offsetWidth ?? 0
        const height = box.offsetHeight ?? 0
        return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height, toJSON: () => ({}) } as DOMRect
      }
    })
    Object.defineProperty(HTMLElement.prototype, "scrollTop", clampedScroll("scrollTop"))
    Object.defineProperty(HTMLElement.prototype, "scrollLeft", clampedScroll("scrollLeft"))
  }
  for (const name of BOX_KEYS) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        return boxOf(this)?.[name] ?? 0
      }
    })
  }
}

let originalRect: typeof Element.prototype.getBoundingClientRect | undefined

/** Removes the layout stubs. */
export const clearLayout = () => {
  layoutRules = []
  for (const name of [...BOX_KEYS, "getBoundingClientRect", "scrollTop", "scrollLeft"]) {
    delete (HTMLElement.prototype as any)[name]
  }
  originalRect = undefined
}

/**
 * A step that changes the layout rules of this side (then `resize` to tell
 * the observers). Each side starts again from `setLayout`'s rules.
 */
export const layout = (rules: ReadonlyArray<readonly [string, Box]>): Step => ({
  label: `layout ${rules.map(([selector]) => selector).join(", ")}`,
  run: (root) => {
    sideRules.set(root, rules)
  }
})

/** Scrolls the element matching `selector` and fires its `scroll` event. */
export const scrollElement = (selector: string, position: { readonly top?: number; readonly left?: number }): Step => ({
  label: `scroll ${selector} to ${JSON.stringify(position)}`,
  run: (root) => {
    const element = root.querySelector<HTMLElement>(selector)
    if (element === null) throw new Error(`no element ${selector}`)
    if (position.top !== undefined) element.scrollTop = position.top
    if (position.left !== undefined) element.scrollLeft = position.left
    element.dispatchEvent(new Event("scroll"))
  }
})
