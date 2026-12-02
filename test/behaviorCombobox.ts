/**
 * Helpers for the combobox family's behavior parity scenarios
 * (`test/behavior-combobox-*.test.ts`, on `test/behavior.ts`).
 */
import { ARIA_STATES, key, pressElement as clickElement, type Setter, step } from "./behavior.ts"
import { comboboxParity } from "./comboboxParity.ts"
import type { ProjectOptions } from "./overlayParity.ts"

/**
 * Mantine's open/close notifications, reported once per change. The harness
 * plays a press's mousedown, focus move and click (or a focus and the typing
 * after it) in one task, so two of Mantine's handlers can call its store
 * before React re-renders, and the store's stale `dropdownOpened` notifies
 * twice; a browser re-renders between them.
 */
export const mantineOpened = () => {
  let opened = false
  return {
    open: (set: Setter) => () => {
      if (!opened) {
        opened = true
        set("opened")(true)
      }
    },
    close: (set: Setter) => () => {
      if (opened) {
        opened = false
        set("opened")(false)
      }
    }
  }
}

/** The kit writes `aria-readonly` on a read-only combobox (a declared kit-owned attribute). */
export const NOT_READONLY = ARIA_STATES.filter((name) => name !== "aria-readonly")

/** `test/behavior.ts`' `key(" ")` writes `code: "Key "`; a browser's Space has `code: "Space"`, which Mantine reads. */
export const space = key(" ", { code: "Space" })

/** Presses the option whose label is `label`. */
export const pickOption = (label: string) =>
  step(`pick "${label}"`, (root) => {
    const option = (Array.from(root.querySelectorAll("[data-combobox-option]")) as Array<HTMLElement>)
      .find((element) => element.textContent?.trim() === label)
    if (option === undefined) throw new Error(`no option "${label}"`)
    const span = option.querySelector("span") ?? option
    clickElement(span as HTMLElement)
  })

/** A paste of `text` into the focused field: Mantine's and the port's `paste` handlers read `clipboardData`. */
export const paste = (text: string) =>
  step(`paste ${JSON.stringify(text)}`, () => {
    const target = document.activeElement as HTMLElement
    const event = new Event("paste", { bubbles: true, cancelable: true }) as any
    event.clipboardData = { getData: (type: string) => (type === "text/plain" || type === "text" ? text : "") }
    target.dispatchEvent(event)
  })

/**
 * `comboboxParity` for a pills box (MultiSelect, TagsInput): the kit's input
 * group is the box, with `role="group"` and its own `data-placeholder`.
 */
export const pillsParity: ProjectOptions = {
  ...comboboxParity,
  ignoreWhere: (node, attr) =>
    comboboxParity.ignoreWhere?.(node, attr) === true ||
    ((attr === "role" || attr === "data-placeholder") && node.attrs["data-combobox-group"] !== undefined),
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-group"]
}

/** The kit writes `aria-multiselectable` on a `multiple` listbox; Mantine writes none (kit-owned ARIA). */
export const MULTIPLE_STATES = ARIA_STATES.filter((name) => name !== "aria-multiselectable")

const pointerEvent = (type: string) =>
  new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 })
const mouseEvent = (type: string) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, detail: 1, button: 0, buttons: type === "mouseup" || type === "click" ? 0 : 1 })

/**
 * `click(selector)` in two steps, the press (pointer and mouse down, focus)
 * then the release (up and click), as a browser runs them in separate
 * tasks. A one-task press lets the port's synchronous handlers for the
 * click run before what its mounts send for the pointerdown (the kit's
 * outside press), which a browser has delivered by then.
 */
export const pressInTwo = (selector: string, index = 0) => {
  let element: HTMLElement | undefined
  return [
    step(`press ${selector}`, (root) => {
      element = Array.from(root.querySelectorAll(selector))[index] as HTMLElement | undefined
      if (element === undefined) throw new Error(`no element ${selector} [${index}]`)
      element.dispatchEvent(pointerEvent("pointerover"))
      element.dispatchEvent(mouseEvent("mouseover"))
      const down = pointerEvent("pointerdown")
      element.dispatchEvent(down)
      if (!down.defaultPrevented && element.dispatchEvent(mouseEvent("mousedown"))) {
        const target = element.closest<HTMLElement>("button, input, textarea, select, a[href], [tabindex]")
        if (target !== null && target !== document.activeElement) target.focus()
      }
    }),
    step(`release ${selector}`, () => {
      element!.dispatchEvent(pointerEvent("pointerup"))
      element!.dispatchEvent(mouseEvent("mouseup"))
      if (element!.isConnected) element!.dispatchEvent(clickEvent())
    })
  ]
}

/**
 * A mouse's `click`: a `PointerEvent` with `detail: 1`. `test/behavior.ts`'
 * is a `MouseEvent` with `detail: 0`, which a browser sends for a click from
 * the keyboard, and Effect UI's host reports it so (`pointerType: ""`).
 */
const clickEvent = () =>
  new PointerEvent("click", { bubbles: true, cancelable: true, composed: true, detail: 1, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: 0 })

/**
 * `click(selector)` with a mouse's `click` (`detail: 1`): the kit's trigger
 * toggles on a keyboard's `click`, having toggled on the `mousedown`.
 */
export const pointerClick = (selector: string, index = 0) =>
  step(`click ${selector}${index ? ` [${index}]` : ""}`, (root) => {
    const element = Array.from(root.querySelectorAll(selector))[index] as HTMLElement | undefined
    if (element === undefined) throw new Error(`no element ${selector} [${index}]`)
    element.dispatchEvent(pointerEvent("pointerover"))
    element.dispatchEvent(mouseEvent("mouseover"))
    const down = pointerEvent("pointerdown")
    element.dispatchEvent(down)
    if (!down.defaultPrevented && element.dispatchEvent(mouseEvent("mousedown"))) {
      const target = element.closest<HTMLElement>("button, input, textarea, select, a[href], [tabindex]")
      if (target !== null && target !== document.activeElement) target.focus()
    }
    element.dispatchEvent(pointerEvent("pointerup"))
    element.dispatchEvent(mouseEvent("mouseup"))
    if (element.isConnected) element.dispatchEvent(clickEvent())
  })
