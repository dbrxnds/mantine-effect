/**
 * Helpers shared by the overlay behavior scenarios
 * (`test/behavior-overlays-*.test.ts`).
 */
import { moveFocus, type Step, step } from "./behavior.ts"
import type { ProjectOptions } from "./overlayParity.ts"
import type { NormalNode } from "./parity.ts"

/**
 * A press outside the component, on the document's body.
 *
 * Not `behavior.ts`' `clickOutside`: that one presses a `<div>` it appends
 * right before the press, and the kit's non-modal dialogs don't count a
 * node added after they opened as outside (it may be another popup's, see
 * `addedSince` in `@effect/ui-kit`'s Dialog). The body was there before.
 */
export const pressOutside = (): Step => step("press outside (body)", () => pressMouse(document.body))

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
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    pointerType: "mouse",
    isPrimary: true,
    button: 0,
    buttons: type === "pointerup" || type === "click" ? 0 : 1,
    ...init
  })
const mouse = (type: string, init: MouseEventInit = {}) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mouseup" ? 0 : 1, ...init })

/**
 * `behavior.ts`' press, with the `click` a browser sends: a `PointerEvent`
 * with the pointer's type (Chrome, Firefox and Safari do). The harness's
 * `click` is a plain `MouseEvent`, whose missing `pointerType` the kit reads
 * as a keyboard click, and the kit's Menu, which opens on `mousedown`, then
 * toggles again.
 */
export const pressMouse = (element: HTMLElement, init: PointerEventInit = {}) => {
  element.dispatchEvent(pointer("pointerover", init))
  element.dispatchEvent(pointer("pointerenter", { ...init, bubbles: false }))
  element.dispatchEvent(mouse("mouseover", init))
  element.dispatchEvent(mouse("mouseenter", { ...init, bubbles: false }))
  const down = pointer("pointerdown", init)
  element.dispatchEvent(down)
  const allowed = down.defaultPrevented ? false : element.dispatchEvent(mouse("mousedown", init))
  if (allowed) {
    const target = focusTarget(element)
    if (target !== document.activeElement) moveFocus(target)
  }
  element.dispatchEvent(pointer("pointerup", init))
  element.dispatchEvent(mouse("mouseup", init))
  if (element.isConnected) element.dispatchEvent(pointer("click", { detail: 1, ...init } as PointerEventInit))
}

/** Presses the `index`th element matching `selector` with the mouse (`pressMouse`). */
export const press = (selector: string, index = 0): Step =>
  step(`press ${selector}${index ? ` [${index}]` : ""}`, (root) => {
    const element = root.querySelectorAll(selector)[index] as HTMLElement | undefined
    if (element === undefined) throw new Error(`no element ${selector} [${index}]`)
    pressMouse(element)
  })

/** The kit's wrappers around a popup: the `display: contents` div, the portal, the positioner. */
export const kitWrapper = (node: NormalNode) =>
  node.attrs.class === undefined && node.tag === "div" &&
  (node.attrs.popover !== undefined || node.attrs.role === "presentation" || node.attrs.style !== undefined ||
    node.attrs["data-mantine-hide-detached"] !== undefined)

/**
 * Popover-like overlays (Popover, Menu, HoverCard, Tooltip): the kit's
 * wrappers unwrapped, and the kit trigger's `type="button"` left out (the kit
 * owns the trigger, see `Popover.ts`' header).
 */
export const popoverProjection: ProjectOptions = {
  unwrap: kitWrapper,
  ignoreWhere: (node, attr) => attr === "type" && node.attrs["data-dialog-trigger"] !== undefined
}

/** Fires a DOM event on the element matching `selector`. */
export const fire = (label: string, selector: string, make: () => Event, index = 0): Step =>
  step(label, (root) => {
    const element = root.querySelectorAll(selector)[index]
    if (element === undefined) throw new Error(`no element ${selector} [${index}]`)
    element.dispatchEvent(make())
  })

/**
 * The pointer leaves the element for the page: `behavior.ts`' `unhover`,
 * then a move over the body, far from it, as a browser reports. The kit's
 * hover areas (Menu, Popover) close on that move, not on the leave alone.
 */
export const leave = (selector: string, index = 0): Step =>
  step(`leave ${selector}${index ? ` [${index}]` : ""}`, (root) => {
    const element = root.querySelectorAll(selector)[index] as HTMLElement | undefined
    if (element === undefined) throw new Error(`no element ${selector} [${index}]`)
    const away = { buttons: 0, relatedTarget: document.body, clientX: 500, clientY: 500 }
    element.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse", ...away }))
    element.dispatchEvent(new PointerEvent("pointerleave", { bubbles: false, pointerType: "mouse", ...away }))
    element.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, ...away }))
    element.dispatchEvent(new MouseEvent("mouseleave", { bubbles: false, ...away }))
    const at = { buttons: 0, clientX: 500, clientY: 500 }
    document.body.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse", ...at }))
    document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", ...at }))
    document.body.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, ...at }))
  })
