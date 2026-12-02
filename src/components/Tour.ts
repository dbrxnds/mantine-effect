/**
 * Tour — Mantine `Tour` (with `Tour.Step`) and the compound `TourRoot`,
 * `TourOverlay`, `TourTooltip`, `TourTitle`, `TourBody`, `TourCloseButton`,
 * `TourNavigation` and `TourBeacon` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Tour` (`use-tour`, `use-tour-state`,
 * `use-target-rect`, `use-tooltip-auto-focus`, `get-overlay-hit-path`,
 * `is-element-in-view`). Same DOM (`root > overlay svg + beacons + tooltip >
 * [initial focus] + close + title + body + navigation`), classes, data
 * attributes (`data-centered`, `data-with-overlay-interaction`) and CSS
 * variables (`--tour-*`), so Mantine's CSS styles it unchanged.
 *
 * The caller owns `active` and `step` and hears every request: Next/Back,
 * the arrow keys and a beacon ask for a step through `onStepChange`; Skip,
 * the close button, Finish on the last step, Escape and an overlay click
 * (`closeOnOverlayClick`) ask to close through `onClose`. `onStepOpen` and
 * `onStepClose` (and each step's own) report the step whose tooltip opens
 * and closes, as Mantine's callbacks. Interaction state nobody outside
 * stores lives in the component: the beacon step open in `"beacon"` mode,
 * the measured target, the tooltip's placement, the step-move animation.
 *
 *   Tour(h, {
 *     active: model.touring,
 *     step: model.tourStep,
 *     onStepChange: (step) => Msg.RequestedTourStep({ step }),
 *     onClose: Msg.RequestedCloseTour(),
 *     steps: [
 *       TourStep({ target: "#search", title: "Search", children: "Find anything from here." }),
 *       TourStep({ target: "#new", title: "Create", children: "Start a document.", position: "right" }),
 *       TourStep({ title: "Done", children: "No target: the tooltip is centred." })
 *     ]
 *   })
 *
 * A step's `target` is a CSS selector, resolved again while nothing matches
 * it (Mantine's `MutationObserver`), as Mantine's string targets.
 *
 * The compound API hands the parts out through a closure, with the tour's
 * context (Mantine's `TourContext`):
 *
 *   TourRoot(h, {
 *     active: model.touring, step: model.tourStep, stepsCount: 2,
 *     onStepChange: (step) => Msg.RequestedTourStep({ step }), onClose: Msg.RequestedCloseTour(),
 *     children: (tour) => [
 *       TourOverlay(tour, { targetRect: model.rect }),
 *       TourTooltip(tour, { target: "#search", mounted: true, children: [
 *         TourCloseButton(tour), TourTitle(tour).children("Search"), TourBody(tour).children("…"), TourNavigation(tour)
 *       ] })
 *     ]
 *   })
 *
 * Mounts do what Mantine's effects do: `TrackTourTarget` on the root finds
 * and measures the target, scrolls it into view, hears Escape and the
 * arrows (with Mantine's checks on the event's target) and gives focus
 * back when the tour ends; `PlaceTourTooltip` places the tooltip with the
 * kit's `Positioning` (offset 12, flip, shift and size padding 8) and runs
 * Mantine's `FocusTrap` or the tooltip's auto-focus; `PlaceTourBeacon`
 * places a beacon. The overlay and the tooltip animate with `Transition`.
 * Mantine adds `aria-labelledby`/`aria-describedby` after an effect (its
 * server HTML has `aria-label`); the port writes the settled attributes from
 * the first render.
 *
 * Declared divergences:
 * - Top layer instead of a portal (PORTING "Popups use the top layer"):
 *   with `withinPortal` (the default) the root is a `popover="manual"`
 *   element shown while the tour is active or animating out, with the
 *   browser's popover box reset inline; `withinPortal: false` renders it in
 *   place, as Mantine's. `portalProps` doesn't exist. Floating UI's inline
 *   `left`/`top` come from the kit's `Positioning`, which also writes its
 *   variables (`--available-width`…) on the tooltip and the beacons; the
 *   tooltip's width reads `--available-width` (Mantine's `size()` result).
 * - State ownership: `step` is controlled (no `defaultStep`), and the
 *   targets are CSS selectors, `TourTooltip`'s `target` too (Mantine's
 *   `targetElement`/refs; Effect UI has no element handles).
 * - Composition: `Tour.Step` children become the `steps` list (`TourStep`
 *   builds one); the compound parts take the closure's `tour` context
 *   instead of React context, and `TourTooltip` takes `children` (its
 *   element is drawn inside a `Transition`).
 *
 * Mantine calls a step's `onStepOpen` and the tour's from one effect; an
 * Effect UI event maps to one message, so `TourState` emits `OpenedStep`
 * (the tour's) and `ActivatedStep` (the step's), and `ClosedStep` and
 * `DeactivatedStep`: the caller gets both messages, as Mantine calls both.
 */
import { Command, Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { DirectionProvider, Positioning } from "@effect/ui-kit"
import { Duration, Effect, Queue, Schema, Stream } from "effect"
import { TourClasses } from "../core/classes.ts"
import { getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import type { MantineTransition } from "../core/transitionStyles.ts"
import { getShadow } from "../core/units.ts"
import { Button } from "./Button.ts"
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"
import { activateFocusTrap, FocusTrapInitialFocus } from "./FocusTrap.ts"
import { Group } from "./Group.ts"
import type { FloatingPosition } from "./Popover.ts"
import { Transition, TransitionStylesSchema } from "./Transition.ts"
import { unstyledButtonStyles } from "./UnstyledButton.ts"

// ---------------------------------------------------------------------------
// Labels, pure helpers (Tour.context, get-overlay-hit-path, is-element-in-view)
// ---------------------------------------------------------------------------

export interface TourLabels {
  /** Label for the skip button, `"Skip"` by default. */
  readonly skip: string
  /** Label for the back button, `"Back"` by default. */
  readonly back: string
  /** Label for the next button, `"Next"` by default. */
  readonly next: string
  /** Label for the close/finish button, `"Close"` by default. */
  readonly close: string
  /** Step counter text, `"1 of 3"` by default. */
  readonly stepCounter: (current: number, total: number) => string
  /** Label for the beacon button; a string step title is appended. `"Start tour"` by default. */
  readonly beacon: string
}

export const defaultLabels: TourLabels = {
  skip: "Skip",
  back: "Back",
  next: "Next",
  close: "Close",
  stepCounter: (current, total) => `${current} of ${total}`,
  beacon: "Start tour"
}

/** A rectangle in viewport coordinates, as Mantine's `targetRect`. */
export interface TourRect {
  readonly top: number
  readonly left: number
  readonly width: number
  readonly height: number
}

const OVERLAY_EXTENT = 1e5

/**
 * Mantine's `getOverlayHitPath`: the overlay's hit area, everything but the
 * padded, rounded spotlight cutout.
 */
export const getOverlayHitPath = (targetRect: TourRect | null | undefined, padding: number, radius: number): string => {
  const outer = `M-100000 -100000H${OVERLAY_EXTENT}V${OVERLAY_EXTENT}H-100000Z`
  if (!targetRect) return outer
  const x = targetRect.left - padding
  const y = targetRect.top - padding
  const w = targetRect.width + padding * 2
  const h = targetRect.height + padding * 2
  const r = Math.max(0, Math.min(radius, w / 2, h / 2))
  return `${outer}M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${
    x + w - r
  } ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
}

const isScrollable = (element: Element) => {
  const { overflow, overflowX, overflowY } = getComputedStyle(element)
  return /(auto|scroll|hidden)/.test(`${overflow} ${overflowX} ${overflowY}`)
}

/** Mantine's `isElementInView`: inside the viewport and every scrolling ancestor. */
export const isElementInView = (element: Element): boolean => {
  const view = element.ownerDocument.defaultView ?? window
  const rect = element.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return false
  const top = rect.top
  const left = rect.left
  const bottom = rect.top + rect.height
  const right = rect.left + rect.width
  if (top < 0 || left < 0 || bottom > view.innerHeight || right > view.innerWidth) return false
  let parent = element.parentElement
  while (parent && parent !== element.ownerDocument.body) {
    if (isScrollable(parent)) {
      const parentRect = parent.getBoundingClientRect()
      const clientTop = parentRect.top + parent.clientTop
      const clientLeft = parentRect.left + parent.clientLeft
      if (
        top < clientTop || left < clientLeft || bottom > clientTop + parent.clientHeight ||
        right > clientLeft + parent.clientWidth
      ) return false
    }
    parent = parent.parentElement
  }
  return true
}

/** Mantine's `getBeaconLabel`: the beacon label, with a string or number title appended. */
export const getBeaconLabel = (label: string, title: unknown): string =>
  typeof title === "string" || typeof title === "number" ? `${label}: ${title}` : label

/** The step after `step` in a tour of `stepsCount`, or `null` when `step` is the last (Next then closes). */
export const nextTourStep = (step: number, stepsCount: number): number | null =>
  step < stepsCount - 1 ? step + 1 : null

/** The step before `step`, or `null` on the first. */
export const previousTourStep = (step: number): number | null => step > 0 ? step - 1 : null

const present = (value: unknown): boolean => value !== undefined && value !== null && value !== false && value !== ""

// ---------------------------------------------------------------------------
// Mounts
// ---------------------------------------------------------------------------

const ScrollHandler = Schema.declare(
  (u: unknown): u is (element: HTMLElement) => void => typeof u === "function"
)

/** What `TrackTourTarget` reports. */
export type TourTargetReport =
  | {
    readonly _tag: "Measured"
    /** The target's rect, `null` while nothing matches the selector. */
    readonly rect: TourRect | null
    readonly viewport: { readonly width: number; readonly height: number }
    /** The target was scrolled into view (the step move doesn't animate then). */
    readonly scrolled: boolean
  }
  | { readonly _tag: "Found"; readonly targets: ReadonlyArray<string> }
  | { readonly _tag: "Pressed"; readonly action: "next" | "previous" | "escape" }

const IGNORED_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"])

const resolveTarget = (document: Document, selector: string | null): HTMLElement | null => {
  if (selector === null || selector === "") return null
  try {
    return document.querySelector<HTMLElement>(selector)
  } catch {
    return null
  }
}

const sameRect = (a: TourRect | null, b: TourRect | null) =>
  a === b || (a !== null && b !== null && a.top === b.top && a.left === b.left && a.width === b.width &&
    a.height === b.height)

/**
 * The body of `TrackTourTarget`: Mantine's `useTargetElement` and
 * `useTargetRect` for `target` (and presence for `watch`, the beacons'
 * targets), the scroll into view, `useHotkeys`' arrows, the Escape window
 * listener and `useFocusReturn`.
 */
export const trackTourTarget = (
  node: HTMLElement,
  args: TrackTourTargetArgs,
  changes: Stream.Stream<TrackTourTargetArgs>
): Stream.Stream<TourTargetReport> =>
  Stream.callback<TourTargetReport>((queue) =>
    Effect.gen(function*() {
      const document = node.ownerDocument
      const view = document.defaultView!
      let current = args
      let element: HTMLElement | null = null
      let rect: TourRect | null = null
      let reported = false
      let found: Array<string> = []
      let mutations: MutationObserver | null = null
      let sizes: ResizeObserver | null = null
      let returnTo: Element | null = null
      let returnTimer = -1
      const offer = (report: TourTargetReport) => Queue.offerUnsafe(queue, report)

      const measure = (scrolled: boolean) => {
        const r = element?.getBoundingClientRect()
        const next = element && r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null
        if (reported && !scrolled && sameRect(next, rect)) return
        reported = true
        rect = next
        offer({ _tag: "Measured", rect, viewport: { width: view.innerWidth, height: view.innerHeight }, scrolled })
      }
      const scrollIntoView = (): boolean => {
        if (!current.active || !current.scroll || element === null) return false
        if (current.scrollToHandler !== undefined) {
          current.scrollToHandler(element)
          return false
        }
        if (isElementInView(element)) return false
        element.scrollIntoView({ behavior: "smooth", block: "center" })
        return true
      }
      const observeSize = () => {
        sizes?.disconnect()
        if (element !== null) sizes?.observe(element)
      }
      const resolve = () => {
        const next = resolveTarget(document, current.target)
        const changed = next !== element
        element = next
        if (changed) observeSize()
        const nextFound = current.watch.filter((selector) =>
          found.includes(selector) || resolveTarget(document, selector) !== null
        )
        if (nextFound.length !== found.length || nextFound.some((s, i) => s !== found[i])) {
          found = nextFound
          offer({ _tag: "Found", targets: found })
        }
        const missing = (current.target !== null && element === null) ||
          current.watch.some((selector) => !found.includes(selector))
        if (missing && mutations === null) {
          mutations = new view.MutationObserver(() => resolve())
          mutations.observe(document.body, { childList: true, subtree: true })
        } else if (!missing && mutations !== null) {
          mutations.disconnect()
          mutations = null
        }
        if (changed) measure(scrollIntoView())
        return changed
      }
      const update = () => measure(false)

      const onEscape = (event: KeyboardEvent) => {
        if (
          current.escape && event.key === "Escape" && !event.isComposing &&
          (event.target as Element | null)?.getAttribute?.("data-mantine-stop-propagation") !== "true"
        ) offer({ _tag: "Pressed", action: "escape" })
      }
      const onArrow = (event: KeyboardEvent) => {
        if (!current.arrows) return
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        const target = event.target
        if (target instanceof view.HTMLElement && (target.isContentEditable || IGNORED_TAGS.has(target.tagName))) return
        const next = current.rtl ? "arrowleft" : "arrowright"
        const previous = current.rtl ? "arrowright" : "arrowleft"
        const key = event.key.toLowerCase()
        if (key !== next && key !== previous) return
        if (element !== null && target instanceof view.Node && element.contains(target)) return
        event.preventDefault()
        offer({ _tag: "Pressed", action: key === next ? "next" : "previous" })
      }
      const onTab = (event: KeyboardEvent) => {
        if (event.key === "Tab") view.clearTimeout(returnTimer)
      }
      const returnFocus = () => {
        const target = returnTo as HTMLElement | null
        if (target && typeof target.focus === "function") target.focus({ preventScroll: true })
      }

      sizes = typeof view.ResizeObserver === "function" ? new view.ResizeObserver(update) : null
      view.addEventListener("keydown", onEscape, { capture: true })
      document.addEventListener("keydown", onArrow)
      document.addEventListener("keydown", onTab)
      view.addEventListener("resize", update)
      document.addEventListener("scroll", update, { capture: true, passive: true })
      if (current.active && current.returnFocusOnEnd) returnTo = document.activeElement
      if (!resolve()) measure(false)
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          view.removeEventListener("keydown", onEscape, { capture: true })
          document.removeEventListener("keydown", onArrow)
          document.removeEventListener("keydown", onTab)
          view.removeEventListener("resize", update)
          document.removeEventListener("scroll", update, { capture: true })
          mutations?.disconnect()
          sizes?.disconnect()
          if (current.returnFocusOnEnd && returnTo !== null) view.setTimeout(returnFocus, 10)
        })
      )
      yield* Stream.runForEach(changes, (next) =>
        Effect.sync(() => {
          const previous = current
          current = next
          // `useFocusReturn` (on updates only): remember focus as the tour
          // starts, give it back 10ms after it ends unless Tab moved it.
          if (!next.returnFocusOnEnd && previous.active !== next.active) {
            view.clearTimeout(returnTimer)
            if (next.active) returnTo = document.activeElement
            else returnTimer = view.setTimeout(returnFocus, 10)
          }
          if (previous.target !== next.target || previous.watch.join("\n") !== next.watch.join("\n")) {
            resolve()
          } else if (
            (!previous.active && next.active) || (!previous.scroll && next.scroll)
          ) {
            if (scrollIntoView()) measure(true)
          }
        })).pipe(Effect.forkScoped)
    })
  )

export const TrackTourTargetArgs = Schema.Struct({
  /** The selector of the step's target, `null` without one. */
  target: Schema.NullOr(Schema.String),
  /** Selectors whose presence is reported (the beacons' targets). */
  watch: Schema.Array(Schema.String),
  active: Schema.Boolean,
  /** `withScrollIntoView`. */
  scroll: Schema.Boolean,
  scrollToHandler: Schema.optional(ScrollHandler),
  /** Arrow keys move between steps (guided, active, `withKeyboardNavigation`). */
  arrows: Schema.Boolean,
  /** Escape is reported (tooltip shown, `closeOnEscape`). */
  escape: Schema.Boolean,
  rtl: Schema.Boolean,
  /** Remember focus when the mount starts and give it back when it ends (TourRoot). */
  returnFocusOnEnd: Schema.Boolean
})
export type TrackTourTargetArgs = typeof TrackTourTargetArgs.Type

/** The root's mount: finds, measures and scrolls to the target, hears the keys, returns focus. */
export const TrackTourTarget = Mount.makeStream("TrackTourTarget", { args: TrackTourTargetArgs }, trackTourTarget)

const isFocusLost = (document: Document) => document.activeElement === null || document.activeElement === document.body

export const PlaceTourTooltipArgs = Schema.Struct({
  /** `null` for a centred tooltip, which Mantine's CSS places. */
  position: Schema.NullOr(Positioning.TrackPositionArgs),
  /** Mantine's `FocusTrap` (overlay without interaction). */
  trap: Schema.Boolean,
  /** `useTooltipAutoFocus`: focus the tooltip unless focus is already in it. */
  autoFocus: Schema.Boolean,
  opened: Schema.Boolean,
  step: Schema.Number
})
export type PlaceTourTooltipArgs = typeof PlaceTourTooltipArgs.Type

/** The tooltip's mount: the kit's placement, Mantine's focus trap or auto-focus. */
export const PlaceTourTooltip = Mount.makeStream(
  "PlaceTourTooltip",
  { args: PlaceTourTooltipArgs },
  (node: HTMLElement, args, changes) =>
    Stream.callback<Positioning.Placement>((queue) =>
      Effect.gen(function*() {
        const document = node.ownerDocument
        const view = document.defaultView!
        if (args.position !== null) {
          const positions = changes.pipe(
            Stream.map((next) => next.position),
            Stream.filter((position): position is Positioning.TrackPositionArgs => position !== null)
          )
          yield* Stream.runForEach(
            Positioning.trackPosition(node, args.position, positions),
            (placement) => Effect.sync(() => Queue.offerUnsafe(queue, placement))
          ).pipe(Effect.forkScoped)
        }
        let current = args
        let release: (() => void) | undefined
        const timeout = view.setTimeout(() => {
          if (!current.autoFocus || !node.isConnected || node.contains(document.activeElement)) return
          node.focus({ preventScroll: true })
        })
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            view.clearTimeout(timeout)
            release?.()
          })
        )
        let first = true
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const previous = current
            current = next
            if (first || previous.trap !== next.trap) {
              release?.()
              release = next.trap ? activateFocusTrap(node) : undefined
            }
            if (!first && previous.step !== next.step && next.opened && node.isConnected && isFocusLost(document)) {
              node.focus({ preventScroll: true })
            }
            first = false
          })).pipe(Effect.forkScoped)
      })
    )
)

export const PlaceTourBeaconArgs = Schema.Struct({
  position: Positioning.TrackPositionArgs,
  /** Focus the beacon once (the beacon whose step just closed). */
  focus: Schema.Boolean
})
export type PlaceTourBeaconArgs = typeof PlaceTourBeaconArgs.Type

/** A beacon's mount: the kit's placement against its target, and Mantine's initial focus. */
export const PlaceTourBeacon = Mount.makeStream(
  "PlaceTourBeacon",
  { args: PlaceTourBeaconArgs },
  (node: HTMLElement, args, changes) =>
    Stream.callback<"focused">((queue) =>
      Effect.gen(function*() {
        yield* Stream.runDrain(
          Positioning.trackPosition(node, args.position, changes.pipe(Stream.map((next) => next.position)))
        ).pipe(Effect.forkScoped)
        let focused = false
        yield* Stream.runForEach(changes, ({ focus }) =>
          Effect.sync(() => {
            if (focus && !focused) {
              focused = true
              node.focus({ preventScroll: true })
              Queue.offerUnsafe(queue, "focused")
            } else if (!focus) focused = false
          })).pipe(Effect.forkScoped)
      })
    )
)

// ---------------------------------------------------------------------------
// The state (use-tour + use-tour-state), headless
// ---------------------------------------------------------------------------

const TourRectSchema = Schema.Struct({
  top: Schema.Number,
  left: Schema.Number,
  width: Schema.Number,
  height: Schema.Number
})

const TooltipTransition = Schema.Struct({
  transition: Schema.Union([Schema.String, TransitionStylesSchema]),
  duration: Schema.Number,
  timingFunction: Schema.optional(Schema.String)
})

export const TourStateProps = Schema.Struct({
  active: Schema.Boolean,
  step: Schema.Number,
  stepsCount: Schema.Number,
  mode: Schema.Literals(["guided", "beacon"]),
  /** Each step's target selector (`Tour`); empty for `TourRoot`. */
  targets: Schema.Array(Schema.NullOr(Schema.String)),
  withKeyboardNavigation: Schema.Boolean,
  withScrollIntoView: Schema.Boolean,
  closeOnEscape: Schema.Boolean,
  closeOnOverlayClick: Schema.Boolean,
  stepTransitionDuration: Schema.Number,
  /** `Tour` animates its overlay and tooltip; `TourRoot` leaves that to `TourTooltip`. */
  withTransitions: Schema.Boolean,
  overlayDuration: Schema.Number,
  tooltipTransition: TooltipTransition,
  respectReducedMotion: Schema.Boolean
})
export type TourStateProps = typeof TourStateProps.Type

export const TourStateModel = Schema.Struct({
  /** The step opened from a beacon (`"beacon"` mode). */
  beaconOpenStep: Schema.NullOr(Schema.Number),
  /** The step last reported open (Mantine's `reportedStepRef`). */
  reportedStep: Schema.NullOr(Schema.Number),
  /** The target kept while the tooltip animates out (`lastActiveTargetRef`). */
  lastTarget: Schema.NullOr(Schema.String),
  /** The beacon to focus when it shows again (`beaconToFocusRef`). */
  focusBeacon: Schema.NullOr(Schema.Number),
  targetRect: Schema.NullOr(TourRectSchema),
  viewportWidth: Schema.NullOr(Schema.Number),
  /** Watched selectors that match an element. */
  present: Schema.Array(Schema.String),
  placement: Schema.NullOr(Positioning.Placement),
  /** A frame has passed since the tour started (`hasPositioned`). */
  positioned: Schema.Boolean,
  stepMoving: Schema.Boolean,
  moveRun: Schema.Number
})
export type TourStateModel = typeof TourStateModel.Type

export const TourStateMessage = UiSchema.TaggedEnum({
  ClickedClose: {},
  ClickedSkip: {},
  ClickedNext: {},
  ClickedBack: {},
  ClickedOverlay: {},
  ClickedBeacon: { index: Schema.Number },
  PressedKey: { action: Schema.Literals(["next", "previous", "escape"]) },
  MeasuredTarget: {
    rect: Schema.NullOr(TourRectSchema),
    viewportWidth: Schema.Number,
    scrolled: Schema.Boolean
  },
  FoundTargets: { targets: Schema.Array(Schema.String) },
  PlacedTooltip: { placement: Positioning.Placement },
  FocusedBeacon: {},
  ChangedOpenStep: { step: Schema.NullOr(Schema.Number) },
  ChangedActive: { active: Schema.Boolean },
  PaintedActive: {},
  CompletedStepMove: { run: Schema.Number },
  ExitedTooltip: {}
})
export type TourStateMessage = typeof TourStateMessage.Type

export const TourStateEvents = UiSchema.TaggedEnum({
  /** The step the user asked for: `onStepChange`. */
  RequestedStep: { step: Schema.Number },
  /** Skip, close, Finish, Escape or an overlay click: `onClose`. */
  RequestedClose: {},
  /** The tour's `onStepOpen`. */
  OpenedStep: { step: Schema.Number },
  /** The tour's `onStepClose`. */
  ClosedStep: { step: Schema.Number },
  /** The step's own `onStepOpen`. */
  ActivatedStep: { step: Schema.Number },
  /** The step's own `onStepClose`. */
  DeactivatedStep: { step: Schema.Number }
})
export type TourStateEvents = typeof TourStateEvents.Type

/** Waits `stepTransitionDuration` while the tooltip moves to the next step. */
export const WaitForStepMove = Command.make(
  "WaitForStepMove",
  { args: { run: Schema.Number, duration: Schema.Number }, mode: "switch" },
  ({ run, duration }) => Effect.as(Effect.sleep(Duration.millis(duration)), TourStateMessage.CompletedStepMove({ run }))
)

const showTooltipOf = (props: TourStateProps, model: TourStateModel) =>
  props.active && (props.mode === "guided" || model.beaconOpenStep !== null)

const displayStepOf = (props: TourStateProps, model: TourStateModel) =>
  props.mode === "beacon" && model.beaconOpenStep !== null ? model.beaconOpenStep : props.step

const openStepOf = (props: TourStateProps, model: TourStateModel) => {
  const display = displayStepOf(props, model)
  return showTooltipOf(props, model) && display >= 0 ? display : null
}

/** What the consumer gives the root part. */
export interface TourRootPartArgs {
  /** Selectors whose presence the beacons wait for. */
  readonly watch: ReadonlyArray<string>
  readonly scrollToHandler?: ((element: HTMLElement) => void) | undefined
  readonly returnFocusOnEnd: boolean
}

const Direction = { provider: { owner: DirectionProvider, optional: true } } as const

/**
 * The tour's state, headless: Mantine's `useTour`/`useTourState`. `Tour`
 * and `TourRoot` draw it; use those.
 */
export const TourState = Html.component({
  name: "Tour",
  props: TourStateProps,
  model: TourStateModel,
  message: TourStateMessage,
  events: TourStateEvents,
  reads: Direction,
  restore: false
}).make({
  init: () => ({
    beaconOpenStep: null,
    reportedStep: null,
    lastTarget: null,
    focusBeacon: null,
    targetRect: null,
    viewportWidth: null,
    present: [],
    placement: null,
    positioned: false,
    stepMoving: false,
    moveRun: 0
  }),
  update: ($, message) => {
    const props = $.props
    const display = displayStepOf(props, $.model)
    const close = () => {
      const reported = $.model.reportedStep
      const step = $.evolve({ beaconOpenStep: null, reportedStep: null })
      const closed = reported === null
        ? step
        : step.emit(TourStateEvents.ClosedStep({ step: reported }))
          .emit(TourStateEvents.DeactivatedStep({ step: reported }))
      return closed.emit(TourStateEvents.RequestedClose())
    }
    const setStep = (index: number) =>
      (props.mode === "beacon" && $.model.beaconOpenStep !== null ? $.evolve({ beaconOpenStep: index }) : $.evolve({}))
        .emit(TourStateEvents.RequestedStep({ step: index }))
    return TourStateMessage.match(message, {
      ClickedClose: close,
      ClickedSkip: close,
      ClickedNext: () => {
        const next = nextTourStep(display, props.stepsCount)
        return next === null ? close() : setStep(next)
      },
      ClickedBack: () => setStep(display - 1),
      ClickedOverlay: () => props.closeOnOverlayClick ? close() : $.model,
      ClickedBeacon: ({ index }) =>
        $.evolve({ beaconOpenStep: index, focusBeacon: index }).emit(TourStateEvents.RequestedStep({ step: index })),
      PressedKey: ({ action }) => {
        if (action === "escape") return showTooltipOf(props, $.model) && props.closeOnEscape ? close() : $.model
        if (!props.active || props.mode !== "guided" || !props.withKeyboardNavigation) return $.model
        if (action === "previous") {
          const previous = previousTourStep(props.step)
          return previous === null ? $.model : $.evolve({}).emit(TourStateEvents.RequestedStep({ step: previous }))
        }
        const next = nextTourStep(props.step, props.stepsCount)
        return next === null ? close() : $.evolve({}).emit(TourStateEvents.RequestedStep({ step: next }))
      },
      MeasuredTarget: ({ rect, viewportWidth, scrolled }) =>
        $.evolve({ targetRect: rect, viewportWidth, stepMoving: scrolled ? false : $.model.stepMoving }),
      FoundTargets: ({ targets }) => $.evolve({ present: targets }),
      PlacedTooltip: ({ placement }) => $.evolve({ placement }),
      FocusedBeacon: () => $.evolve({ focusBeacon: null }),
      ChangedOpenStep: ({ step: open }) => {
        const previous = $.model.reportedStep
        if (previous === open) return $.model
        const lastTarget = open === null ? $.model.lastTarget : props.targets[open] ?? null
        const moving = $.model.positioned && previous !== null && open !== null
        const run = $.model.moveRun + 1
        let next = moving
          ? $.evolve({ reportedStep: open, lastTarget, stepMoving: true, moveRun: run })
            .run(WaitForStepMove.make({ run, duration: props.stepTransitionDuration }))
          : $.evolve({ reportedStep: open, lastTarget, stepMoving: open === null ? false : $.model.stepMoving })
        if (previous !== null) {
          next = next.emit(TourStateEvents.ClosedStep({ step: previous }))
            .emit(TourStateEvents.DeactivatedStep({ step: previous }))
        }
        if (open !== null) {
          next = next.emit(TourStateEvents.OpenedStep({ step: open }))
            .emit(TourStateEvents.ActivatedStep({ step: open }))
        }
        return next
      },
      ChangedActive: ({ active }) =>
        active
          ? $.evolve({}).run(HtmlCommand.waitForPaint(() => TourStateMessage.PaintedActive()))
          : $.evolve({ positioned: false, focusBeacon: null, stepMoving: false }),
      PaintedActive: () => $.evolve({ positioned: props.active }),
      CompletedStepMove: ({ run }) => run === $.model.moveRun ? $.evolve({ stepMoving: false }) : $.model,
      ExitedTooltip: () => showTooltipOf(props, $.model) ? $.model : $.evolve({ lastTarget: null })
    })
  },
  subscriptions: ({ model, props }) => [
    Subscription.make(
      "openStep",
      openStepOf(props, model),
      (step: number | null) => Stream.make(TourStateMessage.ChangedOpenStep({ step }))
    ),
    Subscription.make(
      "active",
      props.active,
      (active: boolean) => Stream.make(TourStateMessage.ChangedActive({ active }))
    )
  ],
  parts: (p, model) => {
    const props = p.props
    const showTooltip = showTooltipOf(props, model)
    const displayStep = displayStepOf(props, model)
    const rtl = p.reads.provider?.direction === "rtl"
    const resolvedTarget = showTooltip ? props.targets[displayStep] ?? null : model.lastTarget
    const tooltipProps = props.tooltipTransition
    return p.child(Transition, {
      key: "overlay",
      props: {
        mounted: props.withTransitions && showTooltip,
        duration: props.overlayDuration,
        transition: "fade",
        respectReducedMotion: props.respectReducedMotion
      },
      parts: (overlayTransition) =>
        p.child(Transition, {
          key: "tooltip",
          props: {
            mounted: props.withTransitions && showTooltip && displayStep < props.stepsCount && displayStep >= 0,
            duration: tooltipProps.duration,
            transition: tooltipProps.transition,
            ...(tooltipProps.timingFunction === undefined ? {} : { timingFunction: tooltipProps.timingFunction }),
            respectReducedMotion: props.respectReducedMotion
          },
          onEmit: (event) => event._tag === "Exited" ? TourStateMessage.ExitedTooltip() : undefined,
          parts: (tooltipTransition) => ({
            active: props.active,
            showTooltip,
            displayStep,
            beaconOpenStep: model.beaconOpenStep,
            focusBeacon: model.focusBeacon,
            targetRect: resolvedTarget === null ? null : model.targetRect,
            viewportWidth: model.viewportWidth,
            present: model.present,
            placement: model.placement,
            stepMoving: model.positioned && model.stepMoving,
            rtl,
            overlayTransition,
            tooltipTransition,
            ids: { title: p.id("title"), body: p.id("body"), mask: p.id("mask") },
            root: p.part("div", (b, args: TourRootPartArgs) =>
              b.onMount(
                TrackTourTarget({
                  target: resolvedTarget,
                  watch: [...args.watch],
                  active: props.active,
                  scroll: props.withScrollIntoView,
                  ...(args.scrollToHandler === undefined ? {} : { scrollToHandler: args.scrollToHandler }),
                  arrows: props.active && props.mode === "guided" && props.withKeyboardNavigation,
                  escape: showTooltip && props.closeOnEscape,
                  rtl,
                  returnFocusOnEnd: args.returnFocusOnEnd
                }).pipe(Mount.map((report): TourStateMessage => {
                  switch (report._tag) {
                    case "Measured":
                      return TourStateMessage.MeasuredTarget({
                        rect: report.rect,
                        viewportWidth: report.viewport.width,
                        scrolled: report.scrolled
                      })
                    case "Found":
                      return TourStateMessage.FoundTargets({ targets: report.targets })
                    case "Pressed":
                      return TourStateMessage.PressedKey({ action: report.action })
                  }
                }))
              )),
            overlay: p.part("svg", (b) =>
              b.on("mousedown", () => undefined, { preventDefault: "always" })
                .on("click", TourStateMessage.ClickedOverlay())),
            close: p.part("button", (b) => b.on("click", TourStateMessage.ClickedClose())),
            skip: p.part("button", (b) => b.on("click", TourStateMessage.ClickedSkip())),
            back: p.part("button", (b) => b.on("click", TourStateMessage.ClickedBack())),
            next: p.part("button", (b) => b.on("click", TourStateMessage.ClickedNext())),
            beacon: p.part("button", (b, index: number | null, position: Positioning.TrackPositionArgs) => {
              const placed = b.onMount(
                PlaceTourBeacon({ position, focus: index !== null && model.focusBeacon === index }).pipe(
                  Mount.map(() => TourStateMessage.FocusedBeacon())
                )
              )
              return index === null ? placed : placed.on("click", TourStateMessage.ClickedBeacon({ index }))
            }),
            tooltip: p.part("div", (b, args: PlaceTourTooltipArgs) =>
              b.onMount(
                PlaceTourTooltip(args).pipe(
                  Mount.map((placement) => TourStateMessage.PlacedTooltip({ placement }))
                )
              ))
          })
        })
    })
  }
})

/** The parts `TourState` hands its consumer (typed loosely: the consumer is this file). */
interface TourStateParts<Msg> {
  readonly active: boolean
  readonly showTooltip: boolean
  readonly displayStep: number
  readonly beaconOpenStep: number | null
  readonly focusBeacon: number | null
  readonly targetRect: TourRect | null
  readonly viewportWidth: number | null
  readonly present: ReadonlyArray<string>
  readonly placement: Positioning.Placement | null
  readonly stepMoving: boolean
  readonly rtl: boolean
  readonly overlayTransition: TransitionParts
  readonly tooltipTransition: TransitionParts
  readonly ids: { readonly title: string; readonly body: string; readonly mask: string }
  readonly root: <B>(builder: B, args: TourRootPartArgs) => B
  readonly overlay: <B>(builder: B) => B
  readonly close: <B>(builder: B) => B
  readonly skip: <B>(builder: B) => B
  readonly back: <B>(builder: B) => B
  readonly next: <B>(builder: B) => B
  readonly beacon: <B>(builder: B, index: number | null, position: Positioning.TrackPositionArgs) => B
  readonly tooltip: <B>(builder: B, args: PlaceTourTooltipArgs) => B
  /** Phantom: the consumer's message type. */
  readonly msg?: Msg | undefined
}

interface TransitionParts {
  readonly status: string
  readonly shouldRender: boolean
  readonly styles: Html.Style
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

export type TourSelector =
  | "root"
  | "overlay"
  | "spotlight"
  | "tooltip"
  | "title"
  | "body"
  | "navigation"
  | "closeButton"
  | "stepCounter"
  | "beacon"
  | "beaconPulse"
  | "navigationButton"

/** Mantine's `TransitionOverride` as the Tour reads it. */
export interface TourTransitionProps {
  readonly transition?: MantineTransition | (string & {}) | undefined
  readonly duration?: number | undefined
  readonly timingFunction?: string | undefined
}

interface TourVarsProps {
  readonly zIndex?: string | number | undefined
  readonly overlayColor?: string | undefined
  readonly tooltipShadow?: string | undefined
  readonly color?: string | undefined
}

export const tourVars = (theme: MantineTheme, { zIndex, overlayColor, tooltipShadow, color }: TourVarsProps) => ({
  root: {
    "--tour-color": color ? getThemeColor(color, theme) : undefined,
    "--tour-z-index": zIndex?.toString(),
    "--tour-overlay-color": overlayColor,
    "--tour-tooltip-radius": undefined,
    "--tour-tooltip-shadow": getShadow(tooltipShadow),
    "--tour-beacon-size": undefined,
    "--tour-beacon-color": undefined
  }
})

/** The browser's `[popover]` box, reset so Mantine's root class lays it out. */
const POPOVER_RESET: Html.Style = {
  width: "auto",
  height: "auto",
  margin: "0",
  border: "0",
  padding: "0",
  background: "transparent",
  color: "inherit",
  overflow: "visible"
}

/** Mantine's `FloatingPosition`, with the reading direction (`getFloatingPosition`): left/right follow `dir`. */
const toSideAlign = (position: FloatingPosition) => {
  const [side, align] = position.split("-") as [string, "start" | "end" | undefined]
  const kitSide: Positioning.Side = side === "left" ? "inline-start" : side === "right" ? "inline-end" : side as Positioning.Side
  return { side: kitSide, align: align ?? "center" as const, isSide: side === "left" || side === "right" }
}

const tooltipTrackArgs = (target: string, position: FloatingPosition): Positioning.TrackPositionArgs => {
  const { side, align, isSide } = toSideAlign(position)
  return Positioning.trackArgs({
    side,
    align,
    sideOffset: 12,
    collisionPadding: 8,
    collisionAvoidance: { side: "flip", align: "flip", fallbackAxisSide: isSide ? "end" : "none" },
    sticky: true,
    positionMethod: "absolute",
    topLayer: false
  }, { side, anchorSelector: target })
}

/** Mantine's `position: "center"`: the tooltip's centre over the target's (offset `-(h + H) / 2`). */
const centerTrackArgs = (target: string, rect: TourRect, width: number): Positioning.TrackPositionArgs =>
  Positioning.trackArgs({
    side: "right",
    align: "center",
    sideOffset: 0,
    collisionPadding: 8,
    collisionAvoidance: { side: "shift", align: "shift", fallbackAxisSide: "none" },
    positionMethod: "absolute",
    topLayer: false,
    anchor: { x: rect.left + rect.width / 2 - width / 2, y: rect.top, width: 0, height: rect.height }
  }, { side: "right", anchorSelector: target })

const beaconTrackArgs = (target: string, placement: {
  readonly side: Positioning.Side
  readonly align: Positioning.Align
  readonly sideOffset: number
  readonly alignOffset: number
}): Positioning.TrackPositionArgs =>
  Positioning.trackArgs({
    ...placement,
    collisionPadding: 0,
    collisionAvoidance: { side: "none", align: "none", fallbackAxisSide: "none" },
    positionMethod: "absolute",
    topLayer: false
  }, { side: placement.side, anchorSelector: target })

// ---------------------------------------------------------------------------
// The context the parts read (Mantine's TourContext)
// ---------------------------------------------------------------------------

/** The `tour` a `TourRoot` closure gets, for the compound parts. */
export interface TourContext<Msg> {
  readonly h: Html.H<Msg>
  readonly theme: MantineTheme
  readonly getStyles: GetStyles<TourSelector>
  /** The current step (the beacon's step while one is open). */
  readonly step: number
  readonly stepsCount: number
  readonly withOverlay: boolean
  readonly withOverlayInteraction: boolean
  readonly withCloseButton: boolean
  readonly spotlightPadding: number
  readonly spotlightRadius: number
  readonly closeOnOverlayClick: boolean
  readonly transitionProps: TourTransitionProps | undefined
  readonly color: string | undefined
  readonly labels: TourLabels
  readonly titleId: string
  readonly bodyId: string
  readonly respectReducedMotion: boolean
  /** The engine's parts. */
  readonly state: TourStateParts<Msg>
  /** Filled while the closure runs: mounted title/body ids and the beacons' targets. */
  readonly registry: { title: string | null; body: string | null; readonly watch: Array<string> }
}

// ---------------------------------------------------------------------------
// Parts: TourOverlay, TourTitle, TourBody, TourCloseButton, TourNavigation,
// TourBeacon, TourTooltip
// ---------------------------------------------------------------------------

export interface TourOverlayOptions<Msg> {
  /** The target's rect in the viewport; the spotlight cutout. */
  readonly targetRect?: TourRect | null | undefined
  /** Overlay fill, `var(--tour-overlay-color, rgba(0, 0, 0, 0.5))` by default. */
  readonly color?: string | undefined
  /** Pointer events pass through the cutout. */
  readonly withInteraction?: boolean | undefined
  /** Sent on a click on the overlay (Mantine's `onClick`), besides `closeOnOverlayClick`. */
  readonly onPress?: NoInfer<Msg> | undefined
}

const overlaySvg = <Msg>(
  tour: TourContext<Msg>,
  options: {
    readonly maskId: string
    readonly targetRect: TourRect | null | undefined
    readonly fill: string
    readonly interactive: boolean
    readonly padding: number
    readonly radius: number
    readonly spotlightStyle?: Html.Style | undefined
    readonly style?: Html.Style | undefined
    readonly onPress?: Msg | undefined
  }
) => {
  const { h, getStyles } = tour
  const { targetRect: rect, padding, radius } = options
  const overlay = getStyles("overlay", { style: options.style as Record<string, string> | undefined })
  const svg = tour.state.overlay(
    applyBox(h.svg, overlay, { theme: tour.theme, mod: { "with-overlay-interaction": options.interactive || undefined } })
      .attrs({ role: "presentation", width: "100%", height: "100%" })
  )
  return (options.onPress === undefined ? svg : svg.on("click", options.onPress)).children(
    h.defs.children(
      h.mask.attr("id", options.maskId).children(
        h.rect.attrs({ x: "0", y: "0", width: "100%", height: "100%", fill: "white" }),
        rect
          ? applyBox(
            h.rect.attrs({
              x: String(rect.left - padding),
              y: String(rect.top - padding),
              width: String(rect.width + padding * 2),
              height: String(rect.height + padding * 2),
              rx: String(radius),
              ry: String(radius),
              fill: "black"
            }),
            getStyles("spotlight", { style: options.spotlightStyle as Record<string, string> | undefined }),
            { theme: tour.theme }
          )
          : undefined
      )
    ),
    h.rect.attrs({ x: "0", y: "0", width: "100%", height: "100%", mask: `url(#${options.maskId})` })
      .style({ fill: options.fill }),
    options.interactive
      ? h.path.attrs({ d: getOverlayHitPath(rect, padding, radius), "fill-rule": "evenodd", fill: "transparent" })
        .style({ pointerEvents: "auto" })
      : undefined
  )
}

/** Mantine's `Tour.Overlay`: the dimming svg with the spotlight cutout. Nothing without `withOverlay`. */
export const TourOverlay = <Msg>(tour: TourContext<Msg>, options: TourOverlayOptions<Msg> = {}) => {
  const props = useProps("TourOverlay", null, { ...options, theme: tour.theme })
  if (!tour.withOverlay) return tour.h.text("")
  return overlaySvg(tour, {
    maskId: tour.h.id("mantine-Tour-overlay-mask"),
    targetRect: props.targetRect,
    fill: props.color || "var(--tour-overlay-color, rgba(0, 0, 0, 0.5))",
    interactive: props.withInteraction === true || tour.withOverlayInteraction,
    padding: tour.spotlightPadding,
    radius: tour.spotlightRadius,
    onPress: props.onPress
  })
}

/** A compound part's options: Box props and its own selectors' `classNames`/`styles` (Mantine's `CompoundStylesApiProps`). */
export interface TourPartOptions<Selector extends TourSelector> extends BoxProps, StylesApiProps<Selector> {
  readonly id?: string | undefined
}

const compoundStyles = <Msg, Selector extends TourSelector>(
  tour: TourContext<Msg>,
  selector: Selector,
  options: TourPartOptions<Selector>
) =>
  tour.getStyles(selector, {
    className: [options.classNames?.[selector], options.className].filter(Boolean).join(" ") || undefined,
    style: { ...options.styles?.[selector], ...options.style } as Record<string, string>
  })

/** Mantine's `Tour.Title`: an `<h3>` that labels the tooltip. The builder takes the children. */
export const TourTitle = <Msg>(tour: TourContext<Msg>, options: TourPartOptions<"title"> = {}) => {
  const id = options.id ?? tour.titleId
  tour.registry.title = id
  return applyBox(tour.h.h3, compoundStyles(tour, "title", options), { box: options, theme: tour.theme, mod: options.mod })
    .attr("id", id)
}

/** Mantine's `Tour.Body`: the tooltip's description. The builder takes the children. */
export const TourBody = <Msg>(tour: TourContext<Msg>, options: TourPartOptions<"body"> = {}) => {
  const id = options.id ?? tour.bodyId
  tour.registry.body = id
  return applyBox(tour.h.div, compoundStyles(tour, "body", options), { box: options, theme: tour.theme, mod: options.mod })
    .attr("id", id)
}

export interface TourCloseButtonOptions<Msg> extends CloseButtonOptions<Msg> {}

/** Mantine's `Tour.CloseButton`: closes the tour (and sends `onPress`). Nothing without `withCloseButton`. */
export const TourCloseButton = <Msg>(tour: TourContext<Msg>, options: TourCloseButtonOptions<Msg> = {}) => {
  if (!tour.withCloseButton) return tour.h.text("")
  const own = tour.getStyles("closeButton")
  return tour.state.close(
    CloseButton(tour.h, {
      theme: tour.theme,
      "aria-label": tour.labels.close,
      className: own.className,
      style: own.style as Html.Style,
      // Mantine spreads the button's own props last.
      ...options
    })
  )
}

/** `h` whose `button` is the given part applied to a fresh button: Button's root takes the part. */
const withButtonPart = <Msg>(h: Html.H<Msg>, part: <B>(builder: B) => B): Html.H<Msg> =>
  Object.create(h, { button: { get: () => part(h.button) } })

export interface TourNavigationOptions<Msg> {
  /** Sent on any click in the navigation (Mantine's `onClick` on the container). */
  readonly onPress?: NoInfer<Msg> | undefined
}

/** Mantine's `Tour.Navigation`: Skip, the step counter, Back and Next/Close. */
export const TourNavigation = <Msg>(tour: TourContext<Msg>, options: TourNavigationOptions<Msg> = {}) => {
  const { h, getStyles, labels, theme } = tour
  const isFirstStep = tour.step === 0
  const isLastStep = tour.step === tour.stepsCount - 1
  const buttonStyles = getStyles("navigationButton")
  const navButton = { className: buttonStyles.className, style: buttonStyles.style as Html.Style, theme }
  const container = applyBox(h.div, getStyles("navigation"), { theme })
  return (options.onPress === undefined ? container : container.on("click", options.onPress)).children(
    Group(h, { justify: "space-between", wrap: "nowrap", theme }).children(
      Button(withButtonPart(h, tour.state.skip), { variant: "default", size: "compact-sm", ...navButton })
        .children(labels.skip),
      applyBox(h.span, getStyles("stepCounter"), { theme }).attr("aria-live", "polite")
        .children(labels.stepCounter(tour.step + 1, tour.stepsCount)),
      // Keyed: Back comes and goes before Next, and Next stays the same element (and keeps
      // focus) as React's `!isFirstStep && <Button>` slot keeps it.
      Group(h, { gap: "xs", wrap: "nowrap", theme }).children(
        isFirstStep
          ? undefined
          : Button(withButtonPart(h, tour.state.back), { variant: "default", size: "compact-sm", ...navButton })
            .key("back")
            .children(labels.back),
        Button(withButtonPart(h, tour.state.next), { size: "compact-sm", color: tour.color, ...navButton })
          .key("next")
          .children(isLastStep ? labels.close : labels.next)
      )
    )
  )
}

export interface TourBeaconOptions<Msg> extends TourPartOptions<"beacon" | "beaconPulse"> {
  /** CSS selector of the target; the beacon shows once it matches. */
  readonly target?: string | undefined
  /** Sent on a press (Mantine's `onClick`). */
  readonly onPress?: NoInfer<Msg> | undefined
  readonly "aria-label"?: string | undefined
}

const beaconButton = <Msg>(
  tour: TourContext<Msg>,
  styles: { readonly className: string; readonly style: Readonly<Record<string, string>> },
  ariaLabel: string,
  index: number | null,
  position: Positioning.TrackPositionArgs,
  key: string | undefined
) => {
  const { h, theme, getStyles } = tour
  const root = applyBox(
    h.button,
    unstyledButtonStyles({ className: styles.className, style: styles.style, attributes: {} }, { theme }),
    { theme }
  ).attrs({ type: "button", role: "button", "aria-label": ariaLabel })
  const keyed = key === undefined ? root : root.key(key)
  return tour.state.beacon(keyed, index, position).children(applyBox(h.span, getStyles("beaconPulse"), { theme }))
}

/** Mantine's `Tour.Beacon`: a pulsing button next to its target (`right-start`, offset 8). */
export const TourBeacon = <Msg>(tour: TourContext<Msg>, options: TourBeaconOptions<Msg> = {}) => {
  const target = options.target
  if (target === undefined || target === "") return tour.h.text("")
  tour.registry.watch.push(target)
  if (!tour.state.present.includes(target)) return tour.h.text("")
  const styles = compoundStyles(tour, "beacon", options)
  const button = beaconButton(
    tour,
    styles,
    options["aria-label"] || tour.labels.beacon,
    null,
    beaconTrackArgs(target, { side: "inline-end", align: "start", sideOffset: 8, alignOffset: 0 }),
    options.id
  )
  return options.onPress === undefined ? button : button.on("click", options.onPress)
}

export interface TourTooltipOptions<Msg> extends BoxProps, StylesApiProps<"tooltip"> {
  /** Distinguishes two tooltips under one root. */
  readonly key?: string | undefined
  /** CSS selector of the element to place the tooltip against; centred without one (`data-centered`). */
  readonly target?: string | undefined
  /** `bottom` by default. */
  readonly position?: FloatingPosition | undefined
  /** Whether the tooltip is visible. */
  readonly mounted?: boolean | undefined
  /** Merged over the root's `transitionProps`. */
  readonly transitionProps?: TourTransitionProps | undefined
  readonly role?: string | undefined
  readonly tabIndex?: number | undefined
  readonly "aria-label"?: string | undefined
  readonly "aria-labelledby"?: string | undefined
  readonly "aria-describedby"?: string | undefined
  readonly children?: View.Input<Msg> | undefined
}

/** Mantine's `Tour.Tooltip`: the positioned dialog, animated with `Transition`. */
export const TourTooltip = <Msg>(tour: TourContext<Msg>, options: TourTooltipOptions<Msg> = {}) => {
  const { h, theme } = tour
  const mounted = options.mounted === true
  const transition = { ...tour.transitionProps, ...options.transitionProps }
  const trapActive = mounted && tour.withOverlay && !tour.withOverlayInteraction
  const titleMounted = tour.registry.title !== null
  const bodyMounted = tour.registry.body !== null
  const styles = tour.getStyles("tooltip", {
    className: [options.classNames?.tooltip, options.className].filter(Boolean).join(" ") || undefined,
    style: { ...options.styles?.tooltip, ...options.style } as Record<string, string>
  })
  const target = options.target
  const centered = target === undefined || target === ""
  return Transition(h, {
    key: options.key ?? "mantine-Tour-tooltip",
    props: {
      mounted,
      duration: transition.duration ?? 200,
      transition: transition.transition ?? "fade",
      ...(transition.timingFunction === undefined ? {} : { timingFunction: transition.timingFunction }),
      respectReducedMotion: tour.respectReducedMotion
    },
    view: (t) => {
      if (!t.shouldRender) return h.text("")
      const element = applyBox(h.div, { ...styles, style: { ...styles.style, ...t.styles as Record<string, string> } }, {
        box: options,
        theme,
        mod: [{ centered: centered || undefined }, options.mod]
      }).attrs({
        role: (options.role ?? "dialog") as "dialog",
        tabindex: String(options.tabIndex ?? -1),
        "aria-labelledby": options["aria-labelledby"] ?? (titleMounted ? tour.registry.title! : undefined),
        "aria-label": options["aria-label"] ??
          (titleMounted ? undefined : tour.labels.stepCounter(tour.step + 1, tour.stepsCount)),
        "aria-describedby": options["aria-describedby"] ?? (bodyMounted ? tour.registry.body! : undefined)
      })
      return tour.state.tooltip(element.key(centered ? "centered" : "placed"), {
        position: centered ? null : tooltipTrackArgs(target, options.position ?? "bottom"),
        trap: trapActive,
        autoFocus: mounted && !trapActive,
        opened: mounted,
        step: tour.step
      }).children(trapActive ? FocusTrapInitialFocus(h) : undefined, options.children)
    }
  }) as unknown as View.Child<Msg, never>
}

// ---------------------------------------------------------------------------
// TourRoot and Tour
// ---------------------------------------------------------------------------

interface TourSharedOptions<Msg> extends BoxProps, StylesApiProps<TourSelector>, ThemeProps {
  /** Distinguishes two tours rendered by one parent. */
  readonly key?: string | undefined
  /** Whether the tour is active. The caller owns it. `false` by default. */
  readonly active?: boolean | undefined
  /** The current step. The caller owns it. `0` by default. */
  readonly step?: number | undefined
  /** Maps the step the user asked for to the caller's message (Mantine's `onStepChange`). */
  readonly onStepChange?: ((step: number) => NoInfer<Msg> | undefined) | undefined
  /** Sent when the tour asks to close. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** Sent when a step opens. */
  readonly onStepOpen?: ((step: number) => NoInfer<Msg> | undefined) | undefined
  /** Sent when a step closes. */
  readonly onStepClose?: ((step: number) => NoInfer<Msg> | undefined) | undefined
  /** `true` by default. */
  readonly withOverlay?: boolean | undefined
  /** Pointer events pass through the spotlight cutout. `false` by default. */
  readonly withOverlayInteraction?: boolean | undefined
  /** `true` by default. */
  readonly withCloseButton?: boolean | undefined
  /** Arrow keys move between steps. `true` by default. */
  readonly withKeyboardNavigation?: boolean | undefined
  /** Padding around the cutout in px, `8` by default. */
  readonly spotlightPadding?: number | undefined
  /** Radius of the cutout in px, `4` by default. */
  readonly spotlightRadius?: number | undefined
  /** `true` by default. */
  readonly closeOnEscape?: boolean | undefined
  /** `false` by default. */
  readonly closeOnOverlayClick?: boolean | undefined
  readonly labels?: Partial<TourLabels> | undefined
  /** In the top layer (`true`, the default) or in place. */
  readonly withinPortal?: boolean | undefined
  /** `10000` by default. */
  readonly zIndex?: string | number | undefined
  readonly transitionProps?: TourTransitionProps | undefined
  /** `rgba(0, 0, 0, 0.5)` by default. */
  readonly overlayColor?: string | undefined
  /** Beacon and Next button color. */
  readonly color?: string | undefined
  /** `md` (from the CSS) by default. */
  readonly tooltipShadow?: string | undefined
}

const tourEvents = <Msg>(
  options: TourSharedOptions<Msg>,
  step: (index: number) => { readonly onStepOpen?: Msg | undefined; readonly onStepClose?: Msg | undefined } | undefined
) => (event: TourStateEvents): Msg | undefined => {
  switch (event._tag) {
    case "RequestedStep":
      return options.onStepChange?.(event.step)
    case "RequestedClose":
      return options.onClose
    case "OpenedStep":
      return options.onStepOpen?.(event.step)
    case "ClosedStep":
      return options.onStepClose?.(event.step)
    case "ActivatedStep":
      return step(event.step)?.onStepOpen
    case "DeactivatedStep":
      return step(event.step)?.onStepClose
  }
}

const rootElement = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<TourSelector>,
  props: TourSharedOptions<Msg> & { readonly theme: MantineTheme },
  open: boolean
) => {
  const styles = getStyles("root")
  const inTopLayer = props.withinPortal !== false
  const root = applyBox(
    h.div,
    inTopLayer ? { ...styles, style: { ...styles.style, ...POPOVER_RESET as Record<string, string> } } : styles,
    { box: props, theme: props.theme, mod: props.mod }
  )
  return inTopLayer ? root.popover("manual", open) : root
}

const makeContext = <Msg>(
  h: Html.H<Msg>,
  props: TourSharedOptions<Msg> & { readonly theme: MantineTheme },
  getStyles: GetStyles<TourSelector>,
  state: TourStateParts<Msg>,
  extra: {
    readonly step: number
    readonly stepsCount: number
    readonly withOverlay: boolean
    readonly spotlightPadding: number
    readonly spotlightRadius: number
    readonly transitionProps: TourTransitionProps | undefined
  }
): TourContext<Msg> => ({
  h,
  theme: props.theme,
  getStyles,
  ...extra,
  withOverlayInteraction: props.withOverlayInteraction === true,
  withCloseButton: props.withCloseButton !== false,
  closeOnOverlayClick: props.closeOnOverlayClick === true,
  color: props.color,
  labels: { ...defaultLabels, ...props.labels },
  titleId: state.ids.title,
  bodyId: state.ids.body,
  respectReducedMotion: props.theme.respectReducedMotion === true,
  state,
  registry: { title: null, body: null, watch: [] }
})

export interface TourRootOptions<Msg> extends TourSharedOptions<Msg> {
  /** Total number of steps, for `TourNavigation` and the arrow keys. */
  readonly stepsCount: number
  /** `TourOverlay`, `TourTooltip`, `TourBeacon`…, given the tour's context. */
  readonly children: (tour: TourContext<Msg>) => View.Input<Msg>
}

const rootDefaults: Partial<TourRootOptions<unknown>> = {
  active: false,
  withOverlay: true,
  withOverlayInteraction: false,
  withCloseButton: true,
  withKeyboardNavigation: true,
  spotlightPadding: 8,
  closeOnEscape: true,
  closeOnOverlayClick: false,
  withinPortal: true,
  zIndex: 1e4,
  transitionProps: { duration: 200, transition: "fade" },
  overlayColor: "rgba(0, 0, 0, 0.5)"
}

/** Mantine's `Tour.Root`: the tour's state and root, with compound parts drawn by `children`. */
export const TourRoot = <Msg>(h: Html.H<Msg>, options: TourRootOptions<Msg>) => {
  const props = useProps("TourRoot", rootDefaults as Partial<TourRootOptions<Msg>>, options)
  const getStyles = createStyles<TourSelector, typeof props>({
    name: "Tour",
    classes: TourClasses,
    props,
    varsResolver: tourVars as any
  })
  return TourState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      active: props.active === true,
      step: props.step ?? 0,
      stepsCount: props.stepsCount,
      mode: "guided",
      targets: [],
      withKeyboardNavigation: props.withKeyboardNavigation !== false,
      withScrollIntoView: false,
      closeOnEscape: props.closeOnEscape !== false,
      closeOnOverlayClick: props.closeOnOverlayClick === true,
      stepTransitionDuration: 0,
      withTransitions: false,
      overlayDuration: 0,
      tooltipTransition: { transition: "fade", duration: 0 },
      respectReducedMotion: false
    },
    onEmit: tourEvents(props, () => undefined),
    view: (parts) => {
      const state = parts as unknown as TourStateParts<Msg>
      if (!props.active) return h.text("")
      const tour = makeContext(h, props, getStyles, state, {
        step: props.step ?? 0,
        stepsCount: props.stepsCount,
        withOverlay: props.withOverlay !== false,
        spotlightPadding: props.spotlightPadding ?? 8,
        spotlightRadius: props.spotlightRadius ?? 4,
        transitionProps: props.transitionProps
      })
      const content = props.children(tour)
      return state.root(rootElement(h, getStyles, props, true), {
        watch: tour.registry.watch,
        returnFocusOnEnd: true
      }).children(content)
    }
  }) as unknown as View.Child<Msg, never>
}

export interface TourStepOptions<Msg> {
  /** CSS selector of the target element; without one (or until it matches) the tooltip is centred. */
  readonly target?: string | undefined
  readonly title?: View.Input<Msg> | undefined
  /** The step's body. */
  readonly children?: View.Input<Msg> | undefined
  /** Sent when this step becomes active. */
  readonly onStepOpen?: NoInfer<Msg> | undefined
  /** Sent when this step is deactivated. */
  readonly onStepClose?: NoInfer<Msg> | undefined
  /** `bottom` by default; `center` places the tooltip over the target's centre. */
  readonly position?: FloatingPosition | "center" | undefined
  readonly withOverlay?: boolean | undefined
  readonly spotlightPadding?: number | undefined
  readonly spotlightRadius?: number | undefined
  /** Whether this step shows a beacon (`"beacon"` mode). */
  readonly withBeacon?: boolean | undefined
}

/** Mantine's `Tour.Step`, as data for `steps`. */
export const TourStep = <Msg>(step: TourStepOptions<Msg>): TourStepOptions<Msg> => step

export interface TourOptions<Msg> extends TourSharedOptions<Msg> {
  /** `guided` (one step after another) or `beacon` (a beacon per step). `guided` by default. */
  readonly mode?: "guided" | "beacon" | undefined
  /** Scroll targets into view. `true` by default. */
  readonly withScrollIntoView?: boolean | undefined
  /** Replaces the default `scrollIntoView({ behavior: "smooth", block: "center" })`. */
  readonly scrollToHandler?: ((element: HTMLElement) => void) | undefined
  /** Duration of the tooltip's move between steps in ms, `300` by default. */
  readonly stepTransitionDuration?: number | undefined
  /** The tooltip's width when the viewport allows, `360` by default. */
  readonly maxWidth?: number | undefined
  readonly steps: ReadonlyArray<TourStepOptions<Msg>>
}

const tourDefaults: Partial<TourOptions<unknown>> = {
  active: false,
  mode: "guided",
  withOverlay: true,
  withOverlayInteraction: false,
  withCloseButton: true,
  withKeyboardNavigation: true,
  withScrollIntoView: true,
  spotlightPadding: 8,
  closeOnEscape: true,
  closeOnOverlayClick: false,
  withinPortal: true,
  zIndex: 1e4,
  transitionProps: { duration: 200, transition: "pop" },
  maxWidth: 360,
  stepTransitionDuration: 300,
  overlayColor: "rgba(0, 0, 0, 0.5)"
}

const transitionLine = (styles: Html.Style, stepMoving: boolean, stepTransitionDuration: number) => {
  const { transitionProperty, transitionDuration, transitionTimingFunction, ...rest } = styles as Record<string, string>
  const transition = [
    ...(transitionProperty
      ? transitionProperty.split(",").map((prop) =>
        `${prop.trim()} ${transitionDuration} ${transitionTimingFunction || "ease"}`
      )
      : []),
    ...(stepMoving
      ? ["top", "left", "translate"].map((prop) => `${prop} ${stepTransitionDuration}ms cubic-bezier(0.16, 1, 0.3, 1)`)
      : [])
  ].join(", ")
  return { rest, transition }
}

/** Mantine's `Tour`: overlay, beacons and the step tooltip, from `steps`. */
export const Tour = <Msg>(h: Html.H<Msg>, options: TourOptions<Msg>) => {
  const props = useProps("Tour", tourDefaults as Partial<TourOptions<Msg>>, options)
  const getStyles = createStyles<TourSelector, typeof props>({
    name: "Tour",
    classes: TourClasses,
    props,
    varsResolver: tourVars as any
  })
  const steps = props.steps
  const transitionProps = props.transitionProps
  const maxWidth = props.maxWidth ?? 360
  const stepTransitionDuration = props.stepTransitionDuration ?? 300
  const mode = props.mode ?? "guided"
  return TourState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      active: props.active === true,
      step: props.step ?? 0,
      stepsCount: steps.length,
      mode,
      targets: steps.map((step) => step.target ?? null),
      withKeyboardNavigation: props.withKeyboardNavigation !== false,
      withScrollIntoView: props.withScrollIntoView !== false,
      closeOnEscape: props.closeOnEscape !== false,
      closeOnOverlayClick: props.closeOnOverlayClick === true,
      stepTransitionDuration,
      withTransitions: true,
      overlayDuration: transitionProps?.duration ?? 200,
      tooltipTransition: {
        transition: (transitionProps?.transition ?? "pop") as string,
        duration: transitionProps?.duration ?? 200,
        ...(transitionProps?.timingFunction === undefined ? {} : { timingFunction: transitionProps.timingFunction })
      },
      respectReducedMotion: props.theme.respectReducedMotion === true
    },
    onEmit: tourEvents(props, (index) => steps[index]),
    view: (parts) => {
      const state = parts as unknown as TourStateParts<Msg>
      const index = state.displayStep
      const displayStep: TourStepOptions<Msg> | undefined = steps[index]
      const padding = displayStep?.spotlightPadding ?? props.spotlightPadding ?? 8
      const radius = displayStep?.spotlightRadius ?? props.spotlightRadius ?? 4
      const withOverlay = displayStep?.withOverlay ?? props.withOverlay !== false
      const interaction = props.withOverlayInteraction === true
      const tour = makeContext(h, props, getStyles, state, {
        step: index,
        stepsCount: steps.length,
        withOverlay,
        spotlightPadding: padding,
        spotlightRadius: radius,
        transitionProps
      })
      const targetRect = state.targetRect
      const centered = targetRect === null
      const focusTrapActive = state.showTooltip && mode === "guided" && withOverlay && !interaction

      const overlay = withOverlay && state.overlayTransition.shouldRender
        ? overlaySvg(tour, {
          maskId: state.ids.mask,
          targetRect,
          fill: "var(--tour-overlay-color)",
          interactive: interaction,
          padding,
          radius,
          spotlightStyle: state.stepMoving ? { transition: "all 150ms ease" } : undefined,
          style: state.overlayTransition.styles
        })
        : undefined

      const watch = props.active && mode === "beacon"
        ? steps.flatMap((step) => step.withBeacon === false || !step.target ? [] : [step.target])
        : []
      const beacons = props.active && mode === "beacon" && state.beaconOpenStep === null
        ? steps.map((step, i) => {
          if (step.withBeacon === false || !step.target || !state.present.includes(step.target)) return undefined
          return beaconButton(
            tour,
            getStyles("beacon"),
            getBeaconLabel(tour.labels.beacon, step.title),
            i,
            beaconTrackArgs(step.target, { side: "top", align: "end", sideOffset: -4, alignOffset: 4 }),
            `beacon-${i}`
          )
        })
        : []

      const tooltip = (() => {
        const t = state.tooltipTransition
        if (!t.shouldRender || displayStep === undefined) return undefined
        const position = displayStep.position ?? "bottom"
        const overTarget = position === "center"
        const sideOf = state.placement?.side ?? (overTarget ? "bottom" : toSideAlign(position).side)
        const isSide = sideOf !== "top" && sideOf !== "bottom"
        const centerWidth = Math.min(maxWidth, (state.viewportWidth ?? Infinity) - 16)
        const width = centered
          ? `${maxWidth}px`
          : overTarget
          ? `${centerWidth}px`
          : isSide
          ? `${maxWidth}px`
          : `min(${maxWidth}px, var(--available-width, ${maxWidth}px))`
        const { rest, transition } = transitionLine(t.styles, state.stepMoving, stepTransitionDuration)
        const styles = getStyles("tooltip")
        const titleMounted = present(displayStep.title)
        const bodyMounted = present(displayStep.children)
        const element = applyBox(h.div, {
          ...styles,
          style: {
            ...styles.style,
            ...rest,
            width,
            ...(transition === "" ? {} : { transition })
          }
        }, { theme: props.theme, mod: { centered: centered || undefined } }).attrs({
          role: "dialog",
          tabindex: "-1",
          "aria-labelledby": titleMounted ? tour.titleId : undefined,
          "aria-label": titleMounted ? undefined : tour.labels.stepCounter(index + 1, steps.length),
          "aria-describedby": bodyMounted ? tour.bodyId : undefined
        })
        const target = displayStep.target
        return state.tooltip(element.key(centered ? "centered" : "placed"), {
          position: centered || !target
            ? null
            : overTarget
            ? centerTrackArgs(target, targetRect!, centerWidth)
            : tooltipTrackArgs(target, position),
          trap: focusTrapActive,
          autoFocus: state.showTooltip && !focusTrapActive,
          opened: state.showTooltip,
          step: index
        }).children(
          focusTrapActive ? FocusTrapInitialFocus(h) : undefined,
          TourCloseButton(tour),
          titleMounted ? TourTitle(tour).children(displayStep.title) : undefined,
          bodyMounted ? TourBody(tour).children(displayStep.children) : undefined,
          TourNavigation(tour)
        )
      })()

      const open = props.active || state.overlayTransition.status !== "exited" ||
        state.tooltipTransition.status !== "exited"
      return state.root(rootElement(h, getStyles, props, open), {
        watch,
        ...(props.scrollToHandler === undefined ? {} : { scrollToHandler: props.scrollToHandler }),
        returnFocusOnEnd: false
      }).children(overlay, ...beacons, tooltip)
    }
  }) as unknown as View.Child<Msg, never>
}
