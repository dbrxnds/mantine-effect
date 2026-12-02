/**
 * Behavior parity: the same user actions on real `@mantine/core` (React) and
 * on the port, both mounted in happy-dom, compared after every step.
 *
 * A scenario renders one component on each side from a shared `state`
 * record. `set(key)` is the callback (Mantine) or message (port) that writes a
 * value into the state and logs it, so both sides report what the user asked
 * for through the same channel; `put(key, value)` writes without logging, for
 * the state only the port holds (an opened dropdown Mantine keeps
 * internally). After each step the harness waits for both sides to settle,
 * then compares:
 *
 * - the DOM, through `test/overlayParity.ts`' projection (tags, text,
 *   classes, CSS variables, `data-*`, `role`, `type`, `disabled`, `value`,
 *   `tabindex`, plus the scenario's `keep` attributes such as `aria-*`);
 * - each field's live state, written onto the snapshot as `data-live-value`,
 *   `data-live-checked` and `data-live-indeterminate`;
 * - which element has focus (`data-live-focus`);
 * - the log of values each side reported so far.
 *
 * The sides run one after the other in the same document, so focus and the
 * kit's page hiding can't leak between them. Mantine's provider runs with
 * `env="test"` (no transitions, no portals); the port with the theme's
 * `respectReducedMotion` and a reduced-motion media query, so its transitions
 * take no time either.
 *
 * happy-dom has no layout and no default actions, so the actions here play
 * what a browser does: a press focuses the nearest focusable element before
 * `click`, Enter and Space on a button click it, typing inserts at the
 * selection and fires `input`. Positions (sliders, drags) need a scenario's
 * own `getBoundingClientRect` stubs.
 */
import { MantineProvider } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { assert } from "@effect/vitest"
import { Effect, Schema, Scope } from "effect"
import { createElement, type ReactElement, useState } from "react"
import { createRoot } from "react-dom/client"
import { createMantine, type Mantine } from "../src/index.ts"
import { firstDifference, project, type ProjectOptions } from "./overlayParity.ts"
import { normalizeEffect, normalizeMantine } from "./parity.ts"

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = false

// Reduced motion on both sides: no transition waits.
const matchMedia = (query: string) => ({
  matches: query.includes("prefers-reduced-motion: reduce"),
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false
})
Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: matchMedia })

export type State = Record<string, unknown>
/** A value callback on Mantine's side, a message constructor on the port's. */
export type Setter = (key: string) => (...args: ReadonlyArray<unknown>) => any
export type Putter = (key: string, value: unknown) => any

export type Side = "mantine" | "port"

/** One user action, played on a side's container. */
export type Step = {
  readonly label: string
  readonly run: (root: HTMLElement, side: Side) => void | Promise<void>
}

export interface Scenario {
  /** The theme both sides use, besides `respectReducedMotion`. */
  readonly theme?: object | undefined
  readonly initial: State
  readonly mantine: (state: State, set: Setter) => ReactElement
  readonly port: (M: Mantine, h: Html.H<any>, state: State, set: Setter, put: Putter) => unknown
  readonly steps: ReadonlyArray<Step>
  /** Projection options, `comboboxParity` for the combobox family. */
  readonly project?: ProjectOptions | undefined
  /** Attributes to compare besides the projection's (`aria-expanded`…). */
  readonly keep?: ReadonlyArray<string> | undefined
  /** Compare the snapshot after the initial render too. True by default. */
  readonly compareInitial?: boolean | undefined
}

export const ARIA_STATES = [
  "aria-expanded",
  "aria-selected",
  "aria-checked",
  "aria-pressed",
  "aria-disabled",
  "aria-invalid",
  "aria-current",
  "aria-valuenow",
  "aria-valuemin",
  "aria-valuemax",
  "aria-orientation",
  "aria-haspopup",
  "aria-multiselectable",
  "aria-readonly",
  "aria-required"
]

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const FIELDS = "input, textarea, select"

/** The container's HTML with live field state and focus written on it. */
const snapshot = (root: HTMLElement): string => {
  const marked: Array<[Element, Array<string>]> = []
  const mark = (element: Element, name: string, value: string) => {
    element.setAttribute(name, value)
    const entry = marked.find(([el]) => el === element)
    if (entry) entry[1].push(name)
    else marked.push([element, [name]])
  }
  for (const field of Array.from(root.querySelectorAll(FIELDS)) as Array<HTMLInputElement>) {
    if (field.type === "hidden") continue
    if (field.type === "checkbox" || field.type === "radio") {
      mark(field, "data-live-checked", String(field.checked))
      if (field.indeterminate) mark(field, "data-live-indeterminate", "true")
    } else {
      mark(field, "data-live-value", field.value)
    }
  }
  const active = document.activeElement
  if (active && active !== document.body && root.contains(active)) mark(active, "data-live-focus", "true")
  const html = root.innerHTML
  for (const [element, names] of marked) for (const name of names) element.removeAttribute(name)
  return html
}

// Inputs: React syncs the `value` attribute, the port sets the property; the
// live value is compared instead.
const dropFieldValue = (nodes: ReadonlyArray<any>): ReadonlyArray<any> =>
  nodes.map((node) =>
    typeof node === "string" ? node : {
      ...node,
      attrs: ["input", "textarea", "select"].includes(node.tag) && node.attrs["data-live-value"] !== undefined
        ? Object.fromEntries(Object.entries(node.attrs).filter(([name]) => name !== "value"))
        : node.attrs,
      children: dropFieldValue(node.children)
    }
  )

const tree = (html: string, side: Side, options: ProjectOptions) =>
  project(dropFieldValue(side === "port" ? normalizeEffect(html) : normalizeMantine(html)), options, side)

// Settled: the snapshot stays the same for three checks 20ms apart, so a
// render and its follow-up effect on a loaded machine both land first.
const settle = async (root: HTMLElement, minimum: number) => {
  await sleep(minimum)
  let last = snapshot(root)
  let quiet = 0
  for (let i = 0; i < 150 && quiet < 2; i++) {
    await sleep(20)
    const next = snapshot(root)
    quiet = next === last ? quiet + 1 : 0
    last = next
  }
}

interface Run {
  readonly snapshots: ReadonlyArray<string>
  readonly logs: ReadonlyArray<ReadonlyArray<unknown>>
}

const runMantine = async (scenario: Scenario): Promise<Run> => {
  const log: Array<unknown> = []
  const Host = () => {
    const [state, setState] = useState<State>(scenario.initial)
    const set: Setter = (key) => (...args) => {
      log.push([key, args[0]])
      setState((current) => ({ ...current, [key]: args[0] }))
    }
    return scenario.mantine(state, set)
  }
  document.body.innerHTML = `<div id="mantine-root"></div>`
  const container = document.getElementById("mantine-root")!
  const root = createRoot(container)
  root.render(
    createElement(
      MantineProvider,
      { env: "test", withCssVariables: false, withGlobalClasses: false, theme: { respectReducedMotion: true, ...scenario.theme } as any },
      createElement(Host)
    )
  )
  const snapshots: Array<string> = []
  const logs: Array<ReadonlyArray<unknown>> = []
  await settle(container, 30)
  snapshots.push(snapshot(container))
  logs.push([...log])
  for (const step of scenario.steps) {
    await step.run(container, "mantine")
    await settle(container, 30)
    snapshots.push(snapshot(container))
    logs.push([...log])
  }
  root.unmount()
  document.body.innerHTML = ""
  return { snapshots, logs }
}

const HarnessMsg = UiSchema.TaggedEnum({
  Set: { key: Schema.String, value: Schema.Unknown, logged: Schema.Boolean }
})

const runPort = (scenario: Scenario): Effect.Effect<Run> =>
  Effect.gen(function*() {
    const M = createMantine({ respectReducedMotion: true, ...scenario.theme } as any)
    const log: Array<unknown> = []
    const set: Setter = (key) => (...args) => HarnessMsg.Set({ key, value: args[0], logged: true })
    const put: Putter = (key, value) => HarnessMsg.Set({ key, value, logged: false })
    const Host = Html.component({
      name: "BehaviorHost",
      model: Schema.Struct({ state: Schema.Unknown }),
      message: HarnessMsg
    }).make({
      init: () => ({ state: scenario.initial }),
      update: {
        Set: ($, { key, value, logged }) => {
          if (logged) log.push([key, value])
          return $.evolve({ state: (state: unknown) => ({ ...(state as State), [key]: value }) })
        }
      },
      view: (h, model) =>
        h.div.attr("data-probe", "root").children(
          scenario.port(M, h as any, model.state as State, set, put) as any
        )
    })
    document.body.innerHTML = `<div id="port-root"></div>`
    const container = document.getElementById("port-root")! as HTMLElement
    const snapshots: Array<string> = []
    const logs: Array<ReadonlyArray<unknown>> = []
    yield* Effect.scoped(Effect.gen(function*() {
      yield* (BrowserHost.mountEffect(Host as any, {}, container) as Effect.Effect<unknown, never, Scope.Scope>)
      yield* Effect.promise(async () => {
        await settle(container, 30)
        snapshots.push(snapshot(container))
        logs.push([...log])
        for (const step of scenario.steps) {
          await step.run(container, "port")
          await settle(container, 30)
          snapshots.push(snapshot(container))
          logs.push([...log])
        }
      })
    }))
    document.body.innerHTML = ""
    return { snapshots, logs }
  })

/**
 * Plays the scenario on both sides and fails at the first step where the
 * DOM, the focus or the reported values differ, with both trees' HTML.
 */
export const behaviorParity = (scenario: Scenario): Effect.Effect<void> =>
  Effect.gen(function*() {
    const mantine = yield* Effect.promise(() => runMantine(scenario))
    const port = yield* runPort(scenario)
    const options: ProjectOptions = {
      ...scenario.project,
      keep: [...(scenario.project?.keep ?? []), ...(scenario.keep ?? [])]
    }
    const labels = ["initial render", ...scenario.steps.map((step) => step.label)]
    for (let i = 0; i < labels.length; i++) {
      if (i === 0 && scenario.compareInitial === false) continue
      const where = `after step ${i}: ${labels[i]}`
      const portTree = tree(port.snapshots[i]!, "port", options)
      const mantineTree = tree(mantine.snapshots[i]!, "mantine", options)
      try {
        assert.deepStrictEqual(portTree, mantineTree, `DOM ${where}`)
      } catch (error) {
        ;(error as Error).message += `\n\nfirst difference: ${firstDifference(portTree, mantineTree, "$")}` +
          `\n\nport:    ${port.snapshots[i]}\nmantine: ${mantine.snapshots[i]}`
        throw error
      }
      assert.deepStrictEqual(port.logs[i], mantine.logs[i], `reported values ${where}`)
    }
  })

// ---------------------------------------------------------------------------
// Actions

const find = (root: HTMLElement, selector: string, index = 0): HTMLElement => {
  const all = Array.from(root.querySelectorAll(selector)) as Array<HTMLElement>
  const element = all[index]
  if (element === undefined) throw new Error(`no element ${selector} [${index}] (${all.length} found)`)
  return element
}

const FOCUSABLE =
  "button:not([disabled]), input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex='-1']), [contenteditable=true]"
const focusTarget = (element: HTMLElement): HTMLElement | null => {
  let node: HTMLElement | null = element
  while (node) {
    if (node.matches(FOCUSABLE) || node.getAttribute("tabindex") === "-1") return node
    node = node.parentElement
  }
  return null
}

const pointer = (type: string, init: PointerEventInit = {}) =>
  new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, ...init })
// A pointer press's mouse events carry `detail: 1`; a click from the keyboard passes `detail: 0`.
const mouse = (type: string, init: MouseEventInit = {}) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mouseup" || type === "click" ? 0 : 1, detail: 1, ...init })

/** Moves focus as a browser does, with blur/focusout and focus/focusin. */
export const moveFocus = (element: HTMLElement | null) => {
  if (element === null) (document.activeElement as HTMLElement | null)?.blur()
  else element.focus()
}

/** A press with the primary button: pointer and mouse events, focus, click. */
export const pressElement = (element: HTMLElement, init: MouseEventInit = {}) => {
  element.dispatchEvent(pointer("pointerover", init))
  element.dispatchEvent(pointer("pointerenter", { ...init, bubbles: false }))
  element.dispatchEvent(mouse("mouseover", init))
  element.dispatchEvent(mouse("mouseenter", { ...init, bubbles: false }))
  const down = pointer("pointerdown", init)
  element.dispatchEvent(down)
  const mousedown = mouse("mousedown", init)
  const allowed = down.defaultPrevented ? false : element.dispatchEvent(mousedown)
  if (allowed) {
    const target = focusTarget(element)
    if (target !== document.activeElement) moveFocus(target)
  }
  element.dispatchEvent(pointer("pointerup", init))
  element.dispatchEvent(mouse("mouseup", init))
  if (element.isConnected) element.dispatchEvent(mouse("click", init))
}

const keyEvent = (type: string, key: string, init: KeyboardEventInit) =>
  new KeyboardEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    key,
    code: key === " " ? "Space" : key.length === 1 ? (/[0-9]/.test(key) ? `Digit${key}` : `Key${key.toUpperCase()}`) : key,
    ...init
  })

const isTextField = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
  element instanceof HTMLTextAreaElement ||
  (element instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "reset", "range", "file"].includes(element.type))

const setNativeValue = (field: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(field, value)
}

const TABBABLE =
  "button:not([disabled]), input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]"

const tabOrder = (): Array<HTMLElement> =>
  (Array.from(document.querySelectorAll(TABBABLE)) as Array<HTMLElement>)
    .filter((element) => element.tabIndex >= 0 && !element.closest("[inert], [hidden], [style*='display: none'], [style*='display:none']"))

/** One key press on the focused element: keydown, the default action, keyup. */
export const pressKey = (key: string, init: KeyboardEventInit = {}) => {
  const target = (document.activeElement as HTMLElement | null) ?? document.body
  const down = keyEvent("keydown", key, init)
  const allowed = target.dispatchEvent(down)
  if (allowed) {
    if (key === "Tab") {
      const order = tabOrder()
      const at = order.indexOf(target)
      const next = order[at + (init.shiftKey ? -1 : 1)] ?? null
      moveFocus(next)
    } else if (key === "Enter" && (target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement)) {
      target.dispatchEvent(mouse("click", { detail: 0 } as MouseEventInit))
    } else if (key.length === 1 && isTextField(target) && !init.ctrlKey && !init.metaKey && !target.readOnly) {
      insertText(target, key)
    } else if (key === "Backspace" && isTextField(target) && !target.readOnly) {
      const start = target.selectionStart ?? target.value.length
      const end = target.selectionEnd ?? start
      const from = start === end ? Math.max(0, start - 1) : start
      if (target.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "deleteContentBackward" }))) {
        setNativeValue(target, target.value.slice(0, from) + target.value.slice(end))
        target.setSelectionRange?.(from, from)
        target.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }))
      }
    }
  }
  const upTarget = (document.activeElement as HTMLElement | null) ?? document.body
  const up = keyEvent("keyup", key, init)
  upTarget.dispatchEvent(up)
  // Space activates a button or toggles a checkbox on keyup.
  if (allowed && key === " " && !up.defaultPrevented && upTarget === target) {
    if (target instanceof HTMLButtonElement || (target instanceof HTMLInputElement && (target.type === "checkbox" || target.type === "radio"))) {
      target.dispatchEvent(mouse("click", { detail: 0 } as MouseEventInit))
    }
  }
}

const insertText = (field: HTMLInputElement | HTMLTextAreaElement, text: string) => {
  if (!field.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertText", data: text }))) return
  const start = field.selectionStart ?? field.value.length
  const end = field.selectionEnd ?? start
  const next = field.value.slice(0, start) + text + field.value.slice(end)
  setNativeValue(field, next)
  try {
    field.setSelectionRange(start + text.length, start + text.length)
  } catch {
    // Some input types have no selection.
  }
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }))
}

/** Presses the element matching `selector` (the `index`th of them). */
export const click = (selector: string, index = 0, init: MouseEventInit = {}): Step => ({
  label: `click ${selector}${index ? ` [${index}]` : ""}`,
  run: (root) => pressElement(find(root, selector, index), init)
})

/** Presses the first element whose text is `text`, among `selector`. */
export const clickText = (text: string, selector = "*"): Step => ({
  label: `click "${text}"`,
  run: (root) => {
    const all = (Array.from(root.querySelectorAll(selector)) as Array<HTMLElement>).filter((element) =>
      element.textContent?.trim() === text
    )
    // The innermost element with that text.
    const element = all.find((candidate) => !all.some((other) => other !== candidate && candidate.contains(other)))
    if (element === undefined) throw new Error(`no element with text "${text}"`)
    pressElement(element)
  }
})

/** Focuses the element, as a tab or a script would. */
export const focus = (selector: string, index = 0): Step => ({
  label: `focus ${selector}`,
  run: (root) => moveFocus(find(root, selector, index))
})

/** Takes focus away from the container. */
export const blur = (): Step => ({
  label: "blur",
  run: () => moveFocus(null)
})

/** A key press on the focused element; `focus` first focuses `selector`. */
export const key = (keyName: string, init: KeyboardEventInit & { readonly focus?: string } = {}): Step => ({
  label: `key ${JSON.stringify(keyName)}${init.focus ? ` on ${init.focus}` : ""}`,
  run: (root) => {
    if (init.focus !== undefined) {
      const element = find(root, init.focus)
      if (document.activeElement !== element) moveFocus(element)
    }
    pressKey(keyName, init)
  }
})

/** Types each character as a key press, on the focused element or on `selector`. */
export const type = (text: string, selector?: string): Step => ({
  label: `type ${JSON.stringify(text)}`,
  run: (root) => {
    if (selector !== undefined) {
      const element = find(root, selector)
      if (document.activeElement !== element) moveFocus(element)
    }
    for (const char of text) pressKey(char)
  }
})

/** Replaces a field's value at once, as a paste or autofill would. */
export const fill = (selector: string, value: string): Step => ({
  label: `fill ${selector} with ${JSON.stringify(value)}`,
  run: (root) => {
    const field = find(root, selector) as HTMLInputElement
    if (document.activeElement !== field) moveFocus(field)
    setNativeValue(field, value)
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: value }))
  }
})

/** The pointer moves onto the element. */
export const hover = (selector: string, index = 0): Step => ({
  label: `hover ${selector}`,
  run: (root) => {
    const element = find(root, selector, index)
    element.dispatchEvent(pointer("pointerover", { buttons: 0 }))
    element.dispatchEvent(pointer("pointerenter", { bubbles: false, buttons: 0 }))
    element.dispatchEvent(mouse("mouseover", { buttons: 0 }))
    element.dispatchEvent(mouse("mouseenter", { bubbles: false, buttons: 0 }))
    element.dispatchEvent(pointer("pointermove", { buttons: 0 }))
    element.dispatchEvent(mouse("mousemove", { buttons: 0 }))
  }
})

/** The pointer leaves the element. */
export const unhover = (selector: string, index = 0): Step => ({
  label: `unhover ${selector}`,
  run: (root) => {
    const element = find(root, selector, index)
    element.dispatchEvent(pointer("pointerout", { buttons: 0, relatedTarget: document.body }))
    element.dispatchEvent(pointer("pointerleave", { bubbles: false, buttons: 0, relatedTarget: document.body }))
    element.dispatchEvent(mouse("mouseout", { buttons: 0, relatedTarget: document.body }))
    element.dispatchEvent(mouse("mouseleave", { bubbles: false, buttons: 0, relatedTarget: document.body }))
  }
})

/** A press outside the component, on the document's body. */
export const clickOutside = (): Step => ({
  label: "click outside",
  run: () => {
    const outside = document.createElement("div")
    document.body.appendChild(outside)
    pressElement(outside)
    outside.remove()
  }
})

/** Waits, for delays and timeouts (real timers). */
export const wait = (ms: number): Step => ({
  label: `wait ${ms}ms`,
  run: () => sleep(ms)
})

/** Any other action, on a side's container. */
export const step = (label: string, run: Step["run"]): Step => ({ label, run })
