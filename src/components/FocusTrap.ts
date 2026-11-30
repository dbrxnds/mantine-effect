/**
 * FocusTrap, FocusTrapInitialFocus — Mantine `FocusTrap` and
 * `FocusTrap.InitialFocus` on Effect UI.
 *
 * Upstream: `@mantine/core/components/FocusTrap` with `@mantine/hooks`'
 * `useFocusTrap` (`tabbable`, `scope-tab`). Mantine clones its single child
 * with a ref; the trap adds no element. Here `FocusTrap` puts a mount,
 * `TrapFocus`, on the element the caller passes and returns that element's
 * builder. While `active` (the default), the mount does what the hook does:
 *
 * - on activation (and whenever `active` turns on), after a task, it focuses
 *   the first `[data-autofocus]` element inside, else the first tabbable
 *   element, else the first focusable one, else the element itself if it's
 *   focusable;
 * - it listens for Tab on the document and keeps focus inside the element
 *   (Shift+Tab backwards), skipping unchecked radios of a checked group,
 *   honouring positive `tabindex` order, letting native multi-stop inputs
 *   (`date`, `time`, media…) move focus inside themselves, and yielding to a
 *   nested active trap that holds focus.
 *
 * Mantine doesn't return focus when the trap ends, and neither does this.
 *
 *   FocusTrap(h, { active: model.open, children: h.div.children(TextInput(h, { label: "Name" }), Button(h).children("Save")) })
 *
 * `FocusTrapInitialFocus` is Mantine's visually hidden `span` with
 * `tabindex="-1"` and `data-autofocus`, which takes the initial focus so no
 * control looks focused when the trap opens.
 *
 * An element takes one mount, so the child must not have one of its own.
 * Mounts don't run on the server or in `TestHost`; the trap starts when the
 * browser host mounts the element.
 *
 * Declared divergences: none. (`refProp` and `innerRef` are React's ref
 * plumbing, which PORTING.md's "State ownership" leaves out; the mount takes
 * the element directly.)
 */
import { Mount, type View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { VisuallyHidden, type VisuallyHiddenOptions } from "./VisuallyHidden.ts"

// ---------------------------------------------------------------------------
// @mantine/hooks use-focus-trap/tabbable.ts
// ---------------------------------------------------------------------------

const TABBABLE_NODES = /input|select|textarea|button|object|summary|iframe/

export const FOCUS_SELECTOR =
  "a, input, select, textarea, button, object, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]"

const isContentEditable = (element: HTMLElement) => {
  const value = element.getAttribute("contenteditable")
  return value !== null && value !== "false"
}

const hasMediaControls = (element: HTMLElement) => {
  const nodeName = element.nodeName.toLowerCase()
  return (nodeName === "audio" || nodeName === "video") && element.hasAttribute("controls")
}

const visible = (element: HTMLElement) => {
  if (element.getAttribute("aria-hidden") || element.getAttribute("hidden") || element.getAttribute("type") === "hidden") {
    return false
  }
  let parent: Node | null = element
  while (parent) {
    if (parent === element.ownerDocument.body || parent.nodeType === 11) break
    if ((parent as HTMLElement).style?.display === "none") return false
    parent = parent.parentNode
  }
  return true
}

const getElementTabIndex = (element: HTMLElement) => parseInt(element.getAttribute("tabindex") ?? "", 10)

/** Mantine's `focusable`. */
export const focusable = (element: HTMLElement): boolean => {
  const nodeName = element.nodeName.toLowerCase()
  const isTabIndexNotNaN = !Number.isNaN(getElementTabIndex(element))
  const disabled = (element as HTMLButtonElement).disabled === true
  const anchor = nodeName === "a"
  return (
    (TABBABLE_NODES.test(nodeName) && !disabled) ||
    isContentEditable(element) ||
    hasMediaControls(element) ||
    (anchor ? Boolean((element as HTMLAnchorElement).href) || isTabIndexNotNaN : isTabIndexNotNaN)
  ) && visible(element)
}

/** Mantine's `tabbable`. */
export const tabbable = (element: HTMLElement): boolean => {
  const tabIndex = getElementTabIndex(element)
  return (Number.isNaN(tabIndex) || tabIndex >= 0) && focusable(element)
}

/** Mantine's `findTabbableDescendants`: positive `tabindex` first, in order. */
export const findTabbableDescendants = (element: HTMLElement): Array<HTMLElement> => {
  const elements = Array.from(element.querySelectorAll<HTMLElement>(FOCUS_SELECTOR)).filter(tabbable)
  const positive = elements.filter((item) => getElementTabIndex(item) > 0)
    .sort((a, b) => getElementTabIndex(a) - getElementTabIndex(b))
  const regular = elements.filter((item) => !(getElementTabIndex(item) > 0))
  return [...positive, ...regular]
}

// ---------------------------------------------------------------------------
// @mantine/hooks use-focus-trap/scope-tab.ts
// ---------------------------------------------------------------------------

const NATIVE_TAB_STOPS_INPUT_TYPES = ["date", "time", "datetime-local", "month", "week"]
const NATIVE_TAB_STOPS_NODES = ["audio", "video", "iframe", "object", "embed"]

const isRadio = (element: Element | null): element is HTMLInputElement =>
  !!element && element.tagName === "INPUT" && (element as HTMLInputElement).type === "radio"

const isSameRadioGroup = (a: HTMLInputElement, b: HTMLInputElement) =>
  a.name !== "" && a.name === b.name && a.form === b.form

const hasNativeTabStops = (element: Element) => {
  const nodeName = element.nodeName.toLowerCase()
  if (nodeName === "input") return NATIVE_TAB_STOPS_INPUT_TYPES.includes((element as HTMLInputElement).type)
  return NATIVE_TAB_STOPS_NODES.includes(nodeName)
}

const getTabSequence = (node: HTMLElement, activeElement: Element) => {
  const sequence = findTabbableDescendants(node)
  return sequence.filter((element) => {
    if (element === activeElement || !isRadio(element)) return true
    if (isRadio(activeElement) && isSameRadioGroup(element, activeElement)) return false
    if (element.checked) return true
    return !sequence.some((item) => isRadio(item) && item.checked && isSameRadioGroup(item, element))
  })
}

const getStartIndex = (sequence: Array<HTMLElement>, activeElement: Element, node: HTMLElement, backwards: boolean) => {
  const activeIndex = sequence.indexOf(activeElement as HTMLElement)
  if (activeIndex !== -1) return activeIndex + 1
  if (activeElement === node) return 0
  const position = backwards ? 2 /* DOCUMENT_POSITION_PRECEDING */ : 4 /* DOCUMENT_POSITION_FOLLOWING */
  const nextIndex = sequence.findIndex((element) => (activeElement.compareDocumentPosition(element) & position) !== 0)
  return nextIndex === -1 ? 0 : nextIndex
}

const getCandidates = (node: HTMLElement, activeElement: Element, backwards: boolean) => {
  const sequence = getTabSequence(node, activeElement)
  if (backwards) sequence.reverse()
  const startIndex = getStartIndex(sequence, activeElement, node, backwards)
  return [...sequence.slice(startIndex), ...sequence.slice(0, startIndex)].filter((element) => element !== activeElement)
}

const focusFirstAvailable = (candidates: ReadonlyArray<HTMLElement>, root: Document | ShadowRoot) => {
  for (const candidate of candidates) {
    candidate.focus()
    if (root.activeElement === candidate) return
  }
}

/** Mantine's `scopeTab`: moves focus to the next (or previous) tabbable element inside `node`, wrapping. */
export const scopeTab = (node: HTMLElement, event: KeyboardEvent): void => {
  const root = node.getRootNode() as Document | ShadowRoot
  const activeElement = root.activeElement
  if (!activeElement || (activeElement !== node && !node.contains(activeElement))) return
  const candidates = getCandidates(node, activeElement, event.shiftKey)
  if (hasNativeTabStops(activeElement)) {
    setTimeout(() => {
      const current = root.activeElement
      if (node.isConnected && current !== activeElement && current !== candidates[0]) {
        focusFirstAvailable([...candidates, activeElement as HTMLElement], root)
      }
    })
    return
  }
  event.preventDefault()
  focusFirstAvailable(candidates, root)
}

// ---------------------------------------------------------------------------
// @mantine/hooks use-focus-trap/use-focus-trap.ts
// ---------------------------------------------------------------------------

const activeTraps = new Set<HTMLElement>()

const hasNestedActiveTrap = (node: HTMLElement) => {
  const activeElement = (node.getRootNode() as Document | ShadowRoot).activeElement
  if (!activeElement) return false
  for (const nested of activeTraps) {
    if (nested !== node && node.contains(nested) && nested.contains(activeElement)) return true
  }
  return false
}

/** Mantine's `focusNode`: the initial focus of a trap. */
export const focusNode = (node: HTMLElement): void => {
  let focusElement = node.querySelector<HTMLElement>("[data-autofocus]")
  if (!focusElement) {
    const children = Array.from(node.querySelectorAll<HTMLElement>(FOCUS_SELECTOR))
    focusElement = children.find(tabbable) || children.find(focusable) || null
    if (!focusElement && focusable(node)) focusElement = node
  }
  if (focusElement) focusElement.focus({ preventScroll: true })
  else console.warn("[@mantine/hooks/use-focus-trap] Failed to find focusable element within provided node", node)
}

/**
 * Starts trapping focus in `node`, as `useFocusTrap(true)` does once its ref
 * is set: schedules the initial focus and scopes Tab. Returns the cleanup.
 */
export const activateFocusTrap = (node: HTMLElement): () => void => {
  const document = node.ownerDocument
  const timeout = setTimeout(() => {
    if (node.isConnected) focusNode(node)
  })
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || event.defaultPrevented || hasNestedActiveTrap(node)) return
    scopeTab(node, event)
  }
  activeTraps.add(node)
  document.addEventListener("keydown", handleKeyDown)
  return () => {
    clearTimeout(timeout)
    activeTraps.delete(node)
    document.removeEventListener("keydown", handleKeyDown)
  }
}

/** Traps focus in the element while `active`, following each render's `active`. Reports nothing. */
export const TrapFocus = Mount.makeStream(
  "TrapFocus",
  { args: { active: Schema.Boolean } },
  (node: HTMLElement, _args, changes) =>
    Stream.callback<never>(() =>
      Effect.gen(function*() {
        let cleanup: (() => void) | undefined
        let current: boolean | undefined
        yield* Effect.addFinalizer(() => Effect.sync(() => cleanup?.()))
        yield* Stream.runForEach(changes, ({ active }) =>
          Effect.sync(() => {
            if (active === current) return
            current = active
            cleanup?.()
            cleanup = active ? activateFocusTrap(node) : undefined
          })).pipe(Effect.forkScoped)
      })
    )
)

export interface FocusTrapOptions<B> {
  /** Traps focus while `true`. Defaults to `true`. */
  readonly active?: boolean | undefined
  /** The element to trap focus in (Mantine's single child). */
  readonly children: B
}

type Mountable<Msg> = { onMount(mount: View.Mount<Msg>): unknown }

export const FocusTrap = <Msg, B extends Mountable<Msg>>(_h: Html.H<Msg>, options: FocusTrapOptions<B>): B =>
  options.children.onMount(TrapFocus({ active: options.active ?? true })) as B

export const FocusTrapInitialFocus = <Msg>(h: Html.H<Msg>, options: VisuallyHiddenOptions = {}) =>
  VisuallyHidden(h, options).attrs({ tabindex: "-1", "data-autofocus": "true" })
