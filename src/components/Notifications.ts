/**
 * Notifications — `@mantine/notifications` 9 on Effect UI: the
 * `Notifications` container, its store (`notifications.show`, `hide`,
 * `update`, `clean`, `cleanQueue`, `updateState`, `promise`) and
 * `NotificationContainer` (auto close, hover pause, progress line, drag and
 * horizontal-scroll dismissal, the `stacked` layout), each notification
 * drawn as Mantine's `Notification` card.
 *
 * Upstream: `@mantine/notifications/esm/Notifications.mjs`,
 * `NotificationContainer.mjs`, `notifications.store.mjs`,
 * `get-notification-state-styles.mjs`, `get-auto-close`,
 * `get-grouped-notifications`. Same DOM as Mantine: six roots (top-center,
 * top-left, top-right, bottom-right, bottom-left, bottom-center) with
 * `NotificationsClasses.root`, `data-position`, `data-layout`,
 * `--notifications-z-index`, `--notifications-container-width` (and
 * `width-before-scroll-bar` on the right-hand ones), each holding
 * react-transition-group's `<div>`, and in it one `Notification` per shown
 * notification with `NotificationsClasses.notification`, Mantine's state
 * styles and swipe variables inline, the progress line
 * (`NotificationsClasses.progress`) inside its description.
 *
 * `NotificationsProvider` is an `Html.component` owner (the kit's
 * `ToastProvider` can't do this: it has one viewport where Mantine has one
 * root per position with a per-notification `position`, it marks toasts past
 * its `limit` inert where Mantine queues them per position by `priority`,
 * its timers resume from where they stopped and pause on window blur where
 * Mantine's restart in full and pause on hover only, and it writes its own
 * roles, ids, keyboard and attributes). Its Model is Mantine's store
 * (`notifications` and `queue`) plus each drawn notification's transition
 * status, hover, swipe, timer and measured size; its Commands are Mantine's
 * timeouts. `Notifications` draws it around the app, and any component under
 * it posts with `$.send(NotificationsProvider, ...)`:
 *
 *   Notifications(h, {
 *     position: "top-right",
 *     types: { saved: { icon: CheckIcon(h), color: "teal" } },
 *     onClose: (notification) => AppMessage.ClosedNotification({ id: notification.id }),
 *     children: Editor(h, {})
 *   })
 *
 *   // in Editor's update
 *   ClickedSave: ($) =>
 *     $.send(NotificationsProvider, showNotification({ id: "saved", type: "saved", title: "Saved", message: "Your note was saved" }))
 *
 * `hideNotification(id)`, `updateNotification({ id, ... })`,
 * `cleanNotifications()`, `cleanNotificationsQueue()`,
 * `updateNotificationsState(list)` (the list read from the provider's shared
 * value, Mantine's `useNotifications`) and `promiseNotification.pending /
 * resolved / rejected` (Mantine's `notifications.promise` states, sent by the
 * Command that awaits the work) build the other requests; `notifications`
 * groups them as Mantine's object does.
 *
 * Declared divergences:
 * - State ownership: the store is the provider's Model, so Mantine's `store`
 *   prop and `createNotificationsStore` are the provider instance (a send
 *   reaches the nearest one), and `notifications.show` returns nothing: pass
 *   an `id` to name a notification later (without one the provider makes
 *   `mantine-n<sequence>`). Per-notification `onOpen`/`onClose` callbacks
 *   are the provider's `Opened`/`Closed` events, mapped by `Notifications`'
 *   `onOpen`/`onClose` options with the notification's data.
 * - Composition: the Model holds Schema data, so a notification's strings,
 *   colors, sizes, `style`, `mod` (its `data-*` attributes, which Mantine
 *   also takes as `data-*` keys) and flags are its data, and React content
 *   (`icon`, a node `title`/`message`, `loaderProps`, `closeButtonProps`,
 *   `classNames`, `styles`, a per-notification `renderNotification`) comes
 *   from the `types` lookup keyed by the notification's `type`. The provider
 *   holds the app in its closure, so the six roots are drawn after
 *   `children` inside a `display: contents` `div` (Mantine's `Notifications`
 *   is a sibling of the app).
 * - Top layer: with `withinPortal` (the default) each root is a manual
 *   popover in the top layer, with the popover's box reset inline and raised
 *   again above popups that open later, instead of a portal with `z-index`;
 *   `portalProps` isn't ported. `withinPortal: false` draws the roots in place.
 * - Mantine's bug: a notification's `className` replaces the
 *   `Notifications-notification` class (and its spacing) on the default card;
 *   here it's added to it, as Mantine's `renderNotification` path does.
 */
import { Command, Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html, HtmlCommand, HtmlSubscription } from "@effect/ui/html"
import { Duration, Effect, Queue, Schema, Stream } from "effect"
import { getThemeColor } from "../core/color.ts"
import { NotificationClasses, NotificationsClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, rem } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { CloseButton } from "./CloseButton.ts"
import { Loader } from "./Loader.ts"
import type { NotificationOptions, NotificationSelector } from "./Notification.ts"

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const NotificationPosition = Schema.Literals([
  "top-left",
  "top-right",
  "top-center",
  "bottom-left",
  "bottom-right",
  "bottom-center"
])
export type NotificationPosition = typeof NotificationPosition.Type
/** @deprecated The old name of `NotificationPosition`. */
export type NotificationsPosition = NotificationPosition

export const NotificationAutoCloseProgressPosition = Schema.Literals(["top", "bottom"])
export type NotificationAutoCloseProgressPosition = typeof NotificationAutoCloseProgressPosition.Type

/** Mantine's `positions`: the order `getGroupedNotifications` groups by. */
export const NOTIFICATION_POSITIONS: ReadonlyArray<NotificationPosition> = [
  "bottom-center",
  "bottom-left",
  "bottom-right",
  "top-center",
  "top-left",
  "top-right"
]

/** The order Mantine renders the roots in. */
const ROOT_ORDER: ReadonlyArray<NotificationPosition> = [
  "top-center",
  "top-left",
  "top-right",
  "bottom-right",
  "bottom-left",
  "bottom-center"
]

/** `RemoveScroll.classNames.fullWidth`, on the right-hand roots. */
const FULL_WIDTH_CLASS = "width-before-scroll-bar"

const dataFields = {
  /** Names the notification for `hideNotification` / `updateNotification`. */
  id: Schema.optional(Schema.String),
  /** The root it shows in, `Notifications`' `position` by default. */
  position: Schema.optional(NotificationPosition),
  message: Schema.optional(Schema.String),
  title: Schema.optional(Schema.String),
  /** Picks richer content (icon, node title/message…) from `Notifications`' `types`. */
  type: Schema.optional(Schema.String),
  color: Schema.optional(Schema.String),
  radius: Schema.optional(Schema.Union([Schema.String, Schema.Number])),
  withBorder: Schema.optional(Schema.Boolean),
  loading: Schema.optional(Schema.Boolean),
  /** `true` by default. */
  withCloseButton: Schema.optional(Schema.Boolean),
  /** `false` hides the close button and disables drag and scroll dismissal. */
  allowClose: Schema.optional(Schema.Boolean),
  /** Milliseconds, or `false` to stay until closed; overrides `Notifications`' `autoClose`. */
  autoClose: Schema.optional(Schema.Union([Schema.Boolean, Schema.Number])),
  /** Higher shows first when a position holds more than `limit`, `0` by default. */
  priority: Schema.optional(Schema.Number),
  withAutoCloseProgress: Schema.optional(Schema.Boolean),
  autoCloseProgressPosition: Schema.optional(NotificationAutoCloseProgressPosition),
  className: Schema.optional(Schema.String),
  /** Inline style; numbers follow React (px, unitless `opacity`…). */
  style: Schema.optional(Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number]))),
  /** `data-*` attributes of the root, as Mantine's `mod`. */
  mod: Schema.optional(Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number, Schema.Boolean]))),
  role: Schema.optional(Schema.String),
  unstyled: Schema.optional(Schema.Boolean),
  variant: Schema.optional(Schema.String)
}

/** What `showNotification` takes: Mantine's `NotificationData`, as Schema data. */
export const NotificationData = Schema.Struct(dataFields)
export type NotificationData = typeof NotificationData.Type

/** A notification in the provider's store: its data with an `id` and its insertion order. */
export const NotificationRecord = Schema.Struct({
  ...dataFields,
  id: Schema.String,
  sequence: Schema.Number
})
export type NotificationRecord = typeof NotificationRecord.Type

/** What `updateNotificationsState` takes: records, or new data (no `sequence` yet). */
const NotificationStateItem = Schema.Struct({ ...dataFields, sequence: Schema.optional(Schema.Number) })
type NotificationStateItem = typeof NotificationStateItem.Type

/** Mantine's `NotificationsState`, the provider's shared value (`useNotifications`). */
export const NotificationsState = Schema.Struct({
  notifications: Schema.Array(NotificationRecord),
  queue: Schema.Array(NotificationRecord),
  defaultPosition: NotificationPosition,
  limit: Schema.Number
})
export type NotificationsState = typeof NotificationsState.Type

// ---------------------------------------------------------------------------
// The provider's schemas
// ---------------------------------------------------------------------------

const TransitionState = Schema.Literals(["exited", "entering", "entered", "exiting"])
type TransitionState = typeof TransitionState.Type

const StackPlace = Schema.Struct({
  index: Schema.Number,
  size: Schema.Number,
  expanded: Schema.Boolean,
  offset: Schema.Number
})
type StackPlace = typeof StackPlace.Type

/**
 * One drawn notification: a `NotificationContainer` in react-transition-group's
 * `Transition`. `status` is the Transition's state, `run` numbers its waits;
 * the rest is the container's own state. `stack` is frozen while it exits,
 * as TransitionGroup keeps an exiting child's last props.
 */
const Drawn = Schema.Struct({
  key: Schema.String,
  position: NotificationPosition,
  notification: NotificationRecord,
  status: TransitionState,
  run: Schema.Number,
  opened: Schema.Boolean,
  hovered: Schema.Boolean,
  focused: Schema.Boolean,
  dragging: Schema.Boolean,
  scrollActive: Schema.Boolean,
  scrollRun: Schema.Number,
  offset: Schema.Number,
  dismissed: Schema.Boolean,
  dismissDirection: Schema.Number,
  armed: Schema.Boolean,
  cycle: Schema.Number,
  duration: Schema.Union([Schema.Number, Schema.Literal(false)]),
  progress: Schema.Boolean,
  width: Schema.NullOr(Schema.Number),
  height: Schema.NullOr(Schema.Number),
  stack: Schema.NullOr(StackPlace)
})
type Drawn = typeof Drawn.Type

export const NotificationsProviderModel = Schema.Struct({
  notifications: Schema.Array(NotificationRecord),
  queue: Schema.Array(NotificationRecord),
  sequence: Schema.Number,
  drawn: Schema.Array(Drawn),
  hoveredGroups: Schema.Array(NotificationPosition),
  expanded: Schema.Array(NotificationPosition),
  pinned: Schema.NullOr(NotificationPosition),
  reducedMotion: Schema.Boolean,
  mounted: Schema.Boolean
})
export type NotificationsProviderModel = typeof NotificationsProviderModel.Type

export const NotificationsProviderProps = Schema.Struct({
  /** `bottom-right` by default. */
  position: Schema.optional(NotificationPosition),
  /** Milliseconds, `4000` by default; `false` keeps notifications until closed. */
  autoClose: Schema.optional(Schema.Union([Schema.Number, Schema.Literal(false)])),
  /** `250` by default. */
  transitionDuration: Schema.optional(Schema.Number),
  allowDragDismiss: Schema.optional(Schema.Boolean),
  allowScrollDismiss: Schema.optional(Schema.Boolean),
  /** Per position, `5` by default; the rest wait in the queue. */
  limit: Schema.optional(Schema.Number),
  pauseResetOnHover: Schema.optional(Schema.Literals(["all", "notification"])),
  layout: Schema.optional(Schema.Literals(["default", "stacked"])),
  withAutoCloseProgress: Schema.optional(Schema.Boolean),
  autoCloseProgressPosition: Schema.optional(NotificationAutoCloseProgressPosition),
  /** `theme.respectReducedMotion`: transitions take 1ms while the user prefers reduced motion. */
  respectReducedMotion: Schema.optional(Schema.Boolean),
  /** Notifications shown from the first render (server rendering included), read in `init` only. */
  initialNotifications: Schema.optional(Schema.Array(NotificationData))
})
export type NotificationsProviderProps = typeof NotificationsProviderProps.Type

export const NotificationsProviderMessage = UiSchema.TaggedEnum({
  // Sent by components below the provider.
  RequestedShow: { notification: NotificationData },
  RequestedUpdate: { notification: NotificationData },
  RequestedUpsert: { notification: NotificationData },
  RequestedHide: { id: Schema.String },
  RequestedClean: {},
  RequestedCleanQueue: {},
  RequestedReplace: { notifications: Schema.Array(NotificationStateItem) },
  // Subscriptions.
  Mounted: {},
  ChangedProps: {},
  ChangedReducedMotion: { reduce: Schema.Boolean },
  // Commands.
  PaintedNotification: { key: Schema.String, run: Schema.Number },
  CompletedWaitForNotificationTransition: { key: Schema.String, run: Schema.Number },
  CompletedWaitBeforeAutoClose: { key: Schema.String, cycle: Schema.Number },
  CompletedWaitBeforeHide: { key: Schema.String },
  CompletedWaitBeforeSwipeReset: { key: Schema.String, run: Schema.Number },
  CompletedWaitBeforeCollapse: { position: NotificationPosition },
  // The view and its mounts.
  ClickedClose: { key: Schema.String },
  EnteredNotification: { key: Schema.String },
  LeftNotification: { key: Schema.String },
  FocusedNotification: { key: Schema.String },
  BlurredNotification: { key: Schema.String },
  PressedNotification: { key: Schema.String, pointerType: Schema.String },
  EnteredGroup: { position: NotificationPosition },
  LeftGroup: { position: NotificationPosition },
  PressedOutsideNotifications: {},
  MeasuredNotification: { key: Schema.String, width: Schema.Number, height: Schema.Number },
  DraggedNotification: { key: Schema.String, movement: Schema.Number },
  ReleasedNotification: {
    key: Schema.String,
    movement: Schema.Number,
    velocity: Schema.Number,
    direction: Schema.Number,
    tap: Schema.Boolean,
    canceled: Schema.Boolean
  },
  WheeledNotification: {
    key: Schema.String,
    deltaX: Schema.Number,
    deltaY: Schema.Number,
    fromDocument: Schema.Boolean
  }
})
export type NotificationsProviderMessage = typeof NotificationsProviderMessage.Type
const Msg = NotificationsProviderMessage

/** Mantine's `onOpen` and `onClose`, with the notification's data. */
export const NotificationsProviderEvents = UiSchema.TaggedEnum({
  Opened: { notification: NotificationRecord },
  Closed: { notification: NotificationRecord }
})
export type NotificationsProviderEvents = typeof NotificationsProviderEvents.Type

// ---------------------------------------------------------------------------
// Requests (Mantine's `notifications.*`)
// ---------------------------------------------------------------------------

/** Mantine's `notifications.show`: send to `NotificationsProvider`. A shown `id` is left as it is. */
export const showNotification = (notification: NotificationData) => Msg.RequestedShow({ notification })

/** Mantine's `notifications.update`: merges the data into the notification with its `id`, shown or queued. */
export const updateNotification = (notification: NotificationData & { readonly id: string }) =>
  Msg.RequestedUpdate({ notification })

/** Mantine's `notifications.hide`. */
export const hideNotification = (id: string) => Msg.RequestedHide({ id })

/** Mantine's `notifications.clean`: removes every notification, shown and queued (no `onClose`). */
export const cleanNotifications = () => Msg.RequestedClean()

/** Mantine's `notifications.cleanQueue`: drops the queued ones. */
export const cleanNotificationsQueue = () => Msg.RequestedCleanQueue()

/**
 * Mantine's `notifications.updateState`: replaces the list (shown then
 * queued) with one built from the provider's shared value.
 */
export const updateNotificationsState = (notifications: ReadonlyArray<NotificationStateItem>) =>
  Msg.RequestedReplace({ notifications })

export interface PromiseNotificationOptions {
  readonly id: string
  /** Shown while pending, with `loading: true` and `autoClose: false`. */
  readonly loading: Omit<NotificationData, "id">
  /** Shown once resolved, with `color: "teal"`. */
  readonly success?: Omit<NotificationData, "id"> | undefined
  /** Shown once rejected, with `color: "red"`. */
  readonly error?: Omit<NotificationData, "id"> | undefined
}

/**
 * Mantine's `notifications.promise`, as its three requests: send `pending`
 * when the work starts and `resolved` or `rejected` from the Command's
 * result (a `switch` Command lets the newest run win, as Mantine's owner
 * check does). Each shows the notification, or updates it when it exists.
 */
export const promiseNotification = {
  pending: (options: PromiseNotificationOptions) =>
    Msg.RequestedUpsert({ notification: { loading: true, autoClose: false, ...options.loading, id: options.id } }),
  resolved: (options: PromiseNotificationOptions) =>
    Msg.RequestedUpsert({
      notification: { ...options.loading, loading: false, autoClose: true, color: "teal", ...options.success, id: options.id }
    }),
  rejected: (options: PromiseNotificationOptions) =>
    Msg.RequestedUpsert({
      notification: { ...options.loading, loading: false, autoClose: true, color: "red", ...options.error, id: options.id }
    })
}

/** Mantine's `notifications` object, as request builders. */
export const notifications = {
  show: showNotification,
  hide: hideNotification,
  update: updateNotification,
  clean: cleanNotifications,
  cleanQueue: cleanNotificationsQueue,
  updateState: updateNotificationsState,
  promise: promiseNotification
}

// ---------------------------------------------------------------------------
// Commands and mounts
// ---------------------------------------------------------------------------

/** react-transition-group's enter/exit `timeout`. */
export const WaitForNotificationTransition = Command.make(
  "WaitForNotificationTransition",
  { args: { key: Schema.String, run: Schema.Number, duration: Schema.Number }, mode: "switch", group: ["key"] },
  ({ key, run, duration }) =>
    Effect.as(Effect.sleep(Duration.millis(duration)), Msg.CompletedWaitForNotificationTransition({ key, run }))
)

/** The container's auto close `setTimeout`; a pause interrupts it and a resume starts it in full. */
export const WaitBeforeAutoClose = Command.make(
  "WaitBeforeAutoClose",
  { args: { key: Schema.String, cycle: Schema.Number, duration: Schema.Number }, mode: "switch", group: ["key"] },
  ({ key, cycle, duration }) =>
    Effect.as(Effect.sleep(Duration.millis(duration)), Msg.CompletedWaitBeforeAutoClose({ key, cycle }))
)

/** After a drag or scroll dismissal, the swipe's exit before the notification is hidden. */
export const WaitBeforeHide = Command.make(
  "WaitBeforeHide",
  { args: { key: Schema.String, duration: Schema.Number }, mode: "switch", group: ["key"] },
  ({ key, duration }) => Effect.as(Effect.sleep(Duration.millis(duration)), Msg.CompletedWaitBeforeHide({ key }))
)

/** `SCROLL_DISMISS_RESET_TIMEOUT`: a scroll swipe that stops short goes back after 120ms. */
export const WaitBeforeSwipeReset = Command.make(
  "WaitBeforeSwipeReset",
  { args: { key: Schema.String, run: Schema.Number }, mode: "switch", group: ["key"] },
  ({ key, run }) => Effect.as(Effect.sleep(Duration.millis(120)), Msg.CompletedWaitBeforeSwipeReset({ key, run }))
)

/** The stacked layout collapses a position 200ms after the pointer, focus and pin leave it. */
export const WaitBeforeCollapse = Command.make(
  "WaitBeforeCollapse",
  { args: { position: NotificationPosition }, mode: "switch", group: ["position"] },
  ({ position }) => Effect.as(Effect.sleep(Duration.millis(200)), Msg.CompletedWaitBeforeCollapse({ position }))
)

type Tracked =
  | { readonly _tag: "Measured"; readonly width: number; readonly height: number }
  | { readonly _tag: "Dragged"; readonly movement: number }
  | {
    readonly _tag: "Released"
    readonly movement: number
    readonly velocity: number
    readonly direction: number
    readonly tap: boolean
    readonly canceled: boolean
  }
  | { readonly _tag: "Wheeled"; readonly deltaX: number; readonly deltaY: number; readonly fromDocument: boolean }

const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0)
const DRAG_THRESHOLD = 5
const TAP_THRESHOLD = 3
const VELOCITY_DECAY_MS = 100

/**
 * The container's DOM work: its size (`offsetWidth`, `offsetHeight`, on
 * resize), Mantine's `useDrag` (axis x, 5px threshold, taps filtered) and
 * its wheel handler (the element's while hovered, the document's while a
 * scroll swipe is active). `drag`/`wheel` say whether each dismissal is on.
 */
export const TrackNotification = Mount.makeStream(
  "TrackNotification",
  {
    args: {
      drag: Schema.Boolean,
      wheel: Schema.Boolean,
      hovered: Schema.Boolean,
      scrollActive: Schema.Boolean
    }
  },
  (node: HTMLElement, args, changes) =>
    Stream.callback<Tracked>((queue) =>
      Effect.gen(function*() {
        let current = args
        const report = (tracked: Tracked) => Queue.offerUnsafe(queue, tracked)
        const document = node.ownerDocument
        const view = document.defaultView
        let documentWheel = false
        const onWheel = (fromDocument: boolean) => (event: WheelEvent) => {
          if (!current.wheel) return
          if (!fromDocument && !current.hovered) return
          const { deltaX, deltaY } = event
          if (Math.abs(deltaX) <= Math.abs(deltaY) || deltaX === 0) return
          if (!fromDocument) {
            event.preventDefault()
            event.stopPropagation()
          }
          report({ _tag: "Wheeled", deltaX, deltaY, fromDocument })
        }
        const onElementWheel = onWheel(false)
        const onDocumentWheel = onWheel(true)
        const syncDocumentWheel = () => {
          if (current.scrollActive && !documentWheel) {
            document.addEventListener("wheel", onDocumentWheel, { passive: false })
            documentWheel = true
          } else if (!current.scrollActive && documentWheel) {
            document.removeEventListener("wheel", onDocumentWheel)
            documentWheel = false
          }
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            let lastWidth = -1
            let lastHeight = -1
            const measure = () => {
              const width = node.offsetWidth
              const height = node.offsetHeight
              if (width === lastWidth && height === lastHeight) return
              lastWidth = width
              lastHeight = height
              report({ _tag: "Measured", width, height })
            }
            const resize = view && typeof view.ResizeObserver === "function" ? new view.ResizeObserver(measure) : undefined
            resize?.observe(node)
            view?.addEventListener("resize", measure)
            measure()

            // Mantine's useDrag.
            let active = false
            let pointerId = -1
            let startX = 0
            let startY = 0
            let prevX = 0
            let prevTime = 0
            let thresholdMet = false
            let lastVelocity = 0
            let drag: AbortController | null = null
            const lockSelection = (lock: boolean) => {
              document.body.style.userSelect = lock ? "none" : ""
              document.body.style.setProperty("-webkit-user-select", lock ? "none" : "")
            }
            const reset = () => {
              if (thresholdMet) lockSelection(false)
              active = false
              pointerId = -1
              thresholdMet = false
              drag?.abort()
              drag = null
            }
            const onPointerMove = (event: PointerEvent) => {
              if (!active || event.pointerId !== pointerId) return
              const rawX = event.clientX - startX
              const rawY = event.clientY - startY
              if (!thresholdMet) {
                if (Math.abs(rawX) < DRAG_THRESHOLD && Math.abs(rawY) < DRAG_THRESHOLD) {
                  prevX = event.clientX
                  prevTime = event.timeStamp
                  return
                }
                thresholdMet = true
                lockSelection(true)
              }
              const delta = event.clientX - prevX
              const time = event.timeStamp - prevTime
              lastVelocity = time > 0 ? Math.abs(delta) / time : lastVelocity
              prevX = event.clientX
              prevTime = event.timeStamp
              report({ _tag: "Dragged", movement: rawX })
            }
            const onPointerUp = (event: PointerEvent) => {
              if (!active || event.pointerId !== pointerId) return
              const movement = event.clientX - startX
              if (!thresholdMet) {
                report({
                  _tag: "Released",
                  movement,
                  velocity: 0,
                  direction: sign(movement),
                  tap: Math.abs(movement) < TAP_THRESHOLD,
                  canceled: false
                })
                return reset()
              }
              const velocity = event.timeStamp - prevTime > VELOCITY_DECAY_MS ? 0 : lastVelocity
              report({
                _tag: "Released",
                movement,
                velocity,
                direction: sign(event.clientX - prevX),
                tap: Math.abs(movement) < TAP_THRESHOLD,
                canceled: false
              })
              reset()
            }
            const onPointerCancel = (event: PointerEvent) => {
              if (!active || event.pointerId !== pointerId) return
              report({
                _tag: "Released",
                movement: event.clientX - startX,
                velocity: 0,
                direction: 0,
                tap: false,
                canceled: true
              })
              reset()
            }
            const onPointerDown = (event: PointerEvent) => {
              if (!current.drag || event.button !== 0 || active) return
              active = true
              pointerId = event.pointerId
              startX = prevX = event.clientX
              startY = event.clientY
              prevTime = event.timeStamp
              thresholdMet = false
              lastVelocity = 0
              drag?.abort()
              drag = new AbortController()
              const signal = drag.signal
              document.addEventListener("pointermove", onPointerMove, { signal })
              document.addEventListener("pointerup", onPointerUp, { signal })
              document.addEventListener("pointercancel", onPointerCancel, { signal })
            }
            node.addEventListener("pointerdown", onPointerDown)
            node.addEventListener("wheel", onElementWheel, { passive: false })
            syncDocumentWheel()
            return () => {
              resize?.disconnect()
              view?.removeEventListener("resize", measure)
              node.removeEventListener("pointerdown", onPointerDown)
              node.removeEventListener("wheel", onElementWheel)
              if (documentWheel) document.removeEventListener("wheel", onDocumentWheel)
              if (active) reset()
            }
          }),
          (stop) => Effect.sync(stop)
        )
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            current = next
            syncDocumentWheel()
          })).pipe(Effect.forkScoped)
      })
    )
)

/**
 * The stacked layout's pin: while `active`, a press outside every
 * notification (any position) reports, as Mantine's document `pointerdown`.
 */
export const WatchOutsidePress = Mount.makeStream(
  "WatchOutsidePress",
  { args: { active: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<void>((queue) =>
      Effect.gen(function*() {
        let active = args.active
        const document = node.ownerDocument
        const onPointerDown = (event: PointerEvent) => {
          if (!active) return
          const target = event.target as Element | null
          const inside = target !== null && typeof target.closest === "function" &&
            target.closest(".mantine-Notifications-root > div > *") !== null
          if (!inside) Queue.offerUnsafe(queue, undefined)
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => document.addEventListener("pointerdown", onPointerDown)),
          () => Effect.sync(() => document.removeEventListener("pointerdown", onPointerDown))
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (active = next.active))).pipe(Effect.forkScoped)
      })
    )
)

const keptOnTop = new WeakSet<Element>()

/**
 * Keeps a root shown in the top layer above popups that open after it
 * (Mantine's notifications sit above modals), as the kit does for its toasts:
 * when another popover opens, the root is shown again, last in the top layer.
 */
export const KeepNotificationsOnTop = Mount.makeStream(
  "KeepNotificationsOnTop",
  {},
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          keptOnTop.add(node)
          const document = node.ownerDocument
          const onToggle = (event: Event) => {
            const target = event.target as Element | null
            const toggle = event as ToggleEvent
            // Only a popover that newly opens. Another element that keeps
            // itself on top (the Effect UI DevTools overlay, say) raises
            // itself by hiding and showing in one task, which the browser
            // reports as one `open` → `open` toggle. Answering that would
            // raise both of them forever, and the endless re-showing keeps
            // the notifications' transitions from ever starting.
            if (toggle.newState !== "open" || toggle.oldState === "open") return
            if (target === null || keptOnTop.has(target)) return
            if (node.contains(target)) return
            queueMicrotask(() => {
              try {
                if (!node.matches(":popover-open")) return
                node.hidePopover()
                node.showPopover()
              } catch {
                // A host without the popover API has no top layer to keep.
              }
            })
          }
          document.addEventListener("toggle", onToggle, true)
          return () => {
            keptOnTop.delete(node)
            document.removeEventListener("toggle", onToggle, true)
          }
        }),
        (stop) => Effect.sync(stop)
      )
    )
)

// ---------------------------------------------------------------------------
// The store and the container's logic (pure)
// ---------------------------------------------------------------------------

interface Settings {
  readonly position: NotificationPosition
  readonly autoClose: number | false
  readonly transitionDuration: number
  readonly allowDragDismiss: boolean
  readonly allowScrollDismiss: boolean
  readonly limit: number
  readonly pauseResetOnHover: "all" | "notification"
  readonly layout: "default" | "stacked"
  readonly withAutoCloseProgress: boolean
  readonly autoCloseProgressPosition: NotificationAutoCloseProgressPosition
}

const settings = (props: NotificationsProviderProps): Settings => ({
  position: props.position ?? "bottom-right",
  autoClose: props.autoClose ?? 4000,
  transitionDuration: props.transitionDuration ?? 250,
  allowDragDismiss: props.allowDragDismiss ?? true,
  allowScrollDismiss: props.allowScrollDismiss ?? true,
  limit: props.limit || 5,
  pauseResetOnHover: props.pauseResetOnHover ?? "all",
  layout: props.layout ?? "default",
  withAutoCloseProgress: props.withAutoCloseProgress ?? false,
  autoCloseProgressPosition: props.autoCloseProgressPosition ?? "bottom"
})

/** Mantine's `getAutoClose`. */
export const getAutoClose = (
  autoClose: number | false | undefined,
  notificationAutoClose: boolean | number | undefined
): number | false | undefined => {
  if (typeof notificationAutoClose === "number") return notificationAutoClose
  if (notificationAutoClose === false || autoClose === false) return false
  return autoClose
}

/** The transition's duration: 1ms under reduced motion when the theme respects it. */
const transitionMs = (model: NotificationsProviderModel, props: NotificationsProviderProps) =>
  props.respectReducedMotion === true && model.reducedMotion ? 1 : (props.transitionDuration ?? 250)

/** Mantine's `getDistributedNotifications`. */
const distribute = (
  data: ReadonlyArray<NotificationRecord>,
  defaultPosition: NotificationPosition,
  limit: number
) => {
  const queue: Array<NotificationRecord> = []
  const shown: Array<NotificationRecord> = []
  const groups = new Map<string, Array<NotificationRecord>>()
  for (const item of data) {
    const position = item.position || defaultPosition
    const group = groups.get(position)
    if (group) group.push(item)
    else groups.set(position, [item])
  }
  for (const group of groups.values()) {
    group.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.sequence - b.sequence)
    group.forEach((item, index) => (index < limit ? shown.push(item) : queue.push(item)))
  }
  return { notifications: shown, queue }
}

/** Mantine's `getGroupedNotifications`. */
const groupByPosition = (data: ReadonlyArray<NotificationRecord>, defaultPosition: NotificationPosition) => {
  const groups = {} as Record<NotificationPosition, Array<NotificationRecord>>
  for (const position of NOTIFICATION_POSITIONS) groups[position] = []
  for (const item of data) groups[item.position || defaultPosition].push(item)
  return groups
}

const stackOrder = (items: ReadonlyArray<NotificationRecord>) =>
  [...items].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || b.sequence - a.sequence)

/** The order a position's TransitionGroup draws its shown notifications in. */
const drawOrder = (items: ReadonlyArray<NotificationRecord>, layout: Settings["layout"]) =>
  layout === "stacked" ? stackOrder(items) : items

const keyOf = (position: NotificationPosition, id: string) => `${position}:${id}`

/** react-transition-group's `mergeChildMappings`: leaving children keep their place. */
const mergeKeys = (prev: ReadonlyArray<string>, next: ReadonlyArray<string>): Array<string> => {
  const nextSet = new Set(next)
  const pendingBefore = new Map<string, Array<string>>()
  let pending: Array<string> = []
  for (const key of prev) {
    if (nextSet.has(key)) {
      if (pending.length > 0) {
        pendingBefore.set(key, pending)
        pending = []
      }
    } else pending.push(key)
  }
  const out: Array<string> = []
  for (const key of next) {
    for (const before of pendingBefore.get(key) ?? []) out.push(before)
    out.push(key)
  }
  out.push(...pending)
  return out
}

const STACK_EXPANDED_GAP = 16
const FALLBACK_NOTIFICATION_HEIGHT = 80

/** Each shown notification's place in its stack, as `Notifications` computes it per render. */
const stackPlaces = (model: NotificationsProviderModel, props: NotificationsProviderProps) => {
  const config = settings(props)
  const grouped = groupByPosition(model.notifications, config.position)
  const heights = new Map(model.drawn.map((entry) => [entry.key, entry.height]))
  const places = new Map<string, StackPlace>()
  for (const position of NOTIFICATION_POSITIONS) {
    const items = drawOrder(grouped[position], config.layout)
    const expanded = config.layout === "stacked" && model.expanded.includes(position)
    const direction = position.startsWith("top") ? 1 : -1
    let cumulative = 0
    items.forEach((item, index) => {
      const key = keyOf(position, item.id)
      places.set(key, { index, size: items.length, expanded, offset: expanded ? cumulative * direction : 0 })
      if (expanded) cumulative += (heights.get(key) || FALLBACK_NOTIFICATION_HEIGHT) + STACK_EXPANDED_GAP
    })
  }
  return places
}

const placeOf = (entry: Drawn, places: Map<string, StackPlace>): StackPlace =>
  entry.stack ?? places.get(entry.key) ?? { index: 0, size: 0, expanded: false, offset: 0 }

interface Draft {
  readonly start: NotificationsProviderModel
  model: NotificationsProviderModel
  readonly commands: Array<unknown>
  readonly events: Array<NotificationsProviderEvents>
}

const draftOf = (model: NotificationsProviderModel): Draft => ({ start: model, model, commands: [], events: [] })

const setDrawn = (d: Draft, key: string, f: (entry: Drawn) => Drawn) => {
  d.model = { ...d.model, drawn: d.model.drawn.map((entry) => (entry.key === key ? f(entry) : entry)) }
}

/** Mantine's `updateNotificationsState`. */
const updateState = (
  d: Draft,
  props: NotificationsProviderProps,
  update: (items: Array<NotificationRecord>) => ReadonlyArray<NotificationStateItem>
) => {
  const config = settings(props)
  let sequence = d.model.sequence
  const items = update([...d.model.notifications, ...d.model.queue]).map((item): NotificationRecord =>
    item.sequence === undefined
      ? { ...item, id: item.id as string, sequence: sequence++ }
      : (item as NotificationRecord)
  )
  const { notifications, queue } = distribute(items, config.position, config.limit)
  d.model = { ...d.model, notifications, queue, sequence }
}

const show = (d: Draft, props: NotificationsProviderProps, notification: NotificationData) => {
  const id = notification.id || `mantine-n${d.model.sequence}`
  updateState(d, props, (items) =>
    notification.id && items.some((item) => item.id === notification.id)
      ? items
      : [...items, { ...notification, id }])
}

const hide = (d: Draft, props: NotificationsProviderProps, id: string) =>
  updateState(d, props, (items) =>
    items.filter((item) => {
      if (item.id !== id) return true
      d.events.push(NotificationsProviderEvents.Closed({ notification: item }))
      return false
    }))

const update = (d: Draft, props: NotificationsProviderProps, notification: NotificationData) =>
  updateState(d, props, (items) => items.map((item) => (item.id === notification.id ? { ...item, ...notification } : item)))

const newDrawn = (position: NotificationPosition, notification: NotificationRecord, status: TransitionState): Drawn => ({
  key: keyOf(position, notification.id),
  position,
  notification,
  status,
  run: 1,
  opened: status !== "entered",
  hovered: false,
  focused: false,
  dragging: false,
  scrollActive: false,
  scrollRun: 0,
  offset: 0,
  dismissed: false,
  dismissDirection: 1,
  armed: false,
  cycle: 0,
  duration: false,
  progress: false,
  width: null,
  height: null,
  stack: null
})

/** TransitionGroup: new notifications enter, removed ones exit and stay until their transition ends. */
const syncDrawn = (d: Draft, props: NotificationsProviderProps) => {
  const config = settings(props)
  const duration = transitionMs(d.model, props)
  const grouped = groupByPosition(d.model.notifications, config.position)
  const before = stackPlaces(d.start, props)
  const drawn: Array<Drawn> = []
  for (const position of ROOT_ORDER) {
    const previous = d.model.drawn.filter((entry) => entry.position === position)
    const previousById = new Map(previous.map((entry) => [entry.notification.id, entry]))
    const next = drawOrder(grouped[position], config.layout)
    const nextById = new Map(next.map((item) => [item.id, item]))
    for (const id of mergeKeys(previous.map((entry) => entry.notification.id), next.map((item) => item.id))) {
      const item = nextById.get(id)
      const old = previousById.get(id)
      if (item !== undefined && old === undefined) {
        const entry = newDrawn(position, item, "exited")
        drawn.push(entry)
        d.commands.push(HtmlCommand.waitForPaint(() => Msg.PaintedNotification({ key: entry.key, run: entry.run })))
        d.events.push(NotificationsProviderEvents.Opened({ notification: item }))
      } else if (item !== undefined && old !== undefined) {
        if (old.status === "exiting") {
          // Shown again while exiting: it enters from where it is.
          const run = old.run + 1
          drawn.push({
            ...old,
            notification: item,
            status: "entering",
            run,
            opened: true,
            stack: null,
            ...(old.dismissed ? { dismissed: false, scrollActive: false, offset: 0 } : {})
          })
          d.commands.push(
            Command.interrupt(WaitBeforeHide, { key: old.key }),
            WaitForNotificationTransition.make({ key: old.key, run, duration })
          )
          d.events.push(NotificationsProviderEvents.Opened({ notification: item }))
        } else drawn.push({ ...old, notification: item })
      } else if (old !== undefined) {
        if (old.status === "exiting") drawn.push(old)
        else {
          const run = old.run + 1
          drawn.push({ ...old, status: "exiting", run, armed: false, stack: placeOf(old, before) })
          if (old.armed) d.commands.push(Command.interrupt(WaitBeforeAutoClose, { key: old.key }))
          d.commands.push(WaitForNotificationTransition.make({ key: old.key, run, duration }))
        }
      }
    }
  }
  d.model = { ...d.model, drawn }
}

const activity = (model: NotificationsProviderModel, layout: Settings["layout"]) =>
  JSON.stringify([
    layout,
    model.pinned,
    model.hoveredGroups,
    model.drawn.filter((entry) => entry.hovered || entry.focused).map((entry) => entry.position)
  ])

/** The stacked layout's expanded positions, and the pin's end. */
const syncStack = (d: Draft, props: NotificationsProviderProps) => {
  const config = settings(props)
  if (config.layout !== "stacked") {
    if (d.model.pinned !== null || d.model.hoveredGroups.length > 0) {
      d.model = { ...d.model, pinned: null, hoveredGroups: [] }
    }
    return
  }
  if (d.model.pinned !== null) {
    const pinned = d.model.pinned
    const count = d.model.notifications.filter((item) => (item.position || config.position) === pinned).length
    if (count === 0) d.model = { ...d.model, pinned: null }
  }
  if (activity(d.start, config.layout) === activity(d.model, config.layout)) return
  for (const position of NOTIFICATION_POSITIONS) {
    const active = d.model.drawn.some((entry) => entry.position === position && (entry.hovered || entry.focused)) ||
      d.model.hoveredGroups.includes(position) || d.model.pinned === position
    if (active) {
      if (!d.model.expanded.includes(position)) d.model = { ...d.model, expanded: [...d.model.expanded, position] }
      d.commands.push(Command.interrupt(WaitBeforeCollapse, { position }))
    } else if (d.model.expanded.includes(position)) d.commands.push(WaitBeforeCollapse.make({ position }))
  }
}

/** The container's auto close: armed exactly while it can run, restarted when its duration changes. */
const syncTimers = (d: Draft, props: NotificationsProviderProps) => {
  const config = settings(props)
  const places = stackPlaces(d.model, props)
  const hoveredCount = d.model.drawn.filter((entry) => entry.hovered || entry.focused).length +
    d.model.hoveredGroups.length
  const drawn = d.model.drawn.map((entry): Drawn => {
    if (entry.status === "exiting") return entry
    const duration = getAutoClose(config.autoClose, entry.notification.autoClose) ?? false
    const progress = (entry.notification.withAutoCloseProgress ?? config.withAutoCloseProgress) &&
      typeof duration === "number"
    const place = placeOf(entry, places)
    const paused = (config.pauseResetOnHover === "all" && hoveredCount > 0) ||
      (config.layout === "stacked" && !place.expanded && place.index > 0)
    const runnable = d.model.mounted && !entry.dismissed && !entry.dragging && !entry.scrollActive &&
      !entry.hovered && !entry.focused && !paused && typeof duration === "number"
    const restart = entry.armed && (duration !== entry.duration || (progress && !entry.progress))
    if (runnable && (!entry.armed || restart)) {
      const cycle = entry.cycle + 1
      d.commands.push(WaitBeforeAutoClose.make({ key: entry.key, cycle, duration: duration as number }))
      return { ...entry, armed: true, cycle, duration, progress }
    }
    if (!runnable && entry.armed) {
      d.commands.push(Command.interrupt(WaitBeforeAutoClose, { key: entry.key }))
      return { ...entry, armed: false, duration, progress }
    }
    return entry.duration === duration && entry.progress === progress ? entry : { ...entry, duration, progress }
  })
  d.model = { ...d.model, drawn }
}

const exitOffset = (entry: Drawn, direction: number) => direction * ((entry.width ?? 440) + 40)

const shouldDismiss = (entry: Drawn, movement: number, velocity: number) =>
  Math.abs(movement) > (entry.width ?? 440) * 0.35 || velocity > 0.5

/** `handleHide`: hides the notification and stops the container's timers. */
const handleHide = (d: Draft, props: NotificationsProviderProps, entry: Drawn) => {
  hide(d, props, entry.notification.id)
  setDrawn(d, entry.key, (current) => ({ ...current, armed: false }))
  d.commands.push(
    Command.interrupt(WaitBeforeAutoClose, { key: entry.key }),
    Command.interrupt(WaitBeforeHide, { key: entry.key }),
    Command.interrupt(WaitBeforeSwipeReset, { key: entry.key })
  )
}

/** `dismissNotification`: the swipe leaves the screen, then the notification hides. */
const dismiss = (d: Draft, entry: Drawn, direction: number, duration: number) => {
  setDrawn(d, entry.key, (current) => ({
    ...current,
    dismissed: true,
    dismissDirection: direction,
    scrollActive: false,
    offset: exitOffset(current, direction)
  }))
  d.commands.push(
    Command.interrupt(WaitBeforeSwipeReset, { key: entry.key }),
    WaitBeforeHide.make({ key: entry.key, duration })
  )
}

const finish = (d: Draft, props: NotificationsProviderProps) => {
  syncDrawn(d, props)
  syncStack(d, props)
  syncTimers(d, props)
  return d
}

const handle = (
  model: NotificationsProviderModel,
  props: NotificationsProviderProps,
  message: NotificationsProviderMessage
): Draft => {
  const d = draftOf(model)
  const config = settings(props)
  const duration = transitionMs(model, props)
  const entryOf = (key: string) => model.drawn.find((entry) => entry.key === key)
  const withEntry = (key: string, f: (entry: Drawn) => void) => {
    const entry = entryOf(key)
    if (entry !== undefined) f(entry)
    return finish(d, props)
  }
  switch (message._tag) {
    case "RequestedShow":
      show(d, props, message.notification)
      return finish(d, props)
    case "RequestedUpdate":
      update(d, props, message.notification)
      return finish(d, props)
    case "RequestedUpsert": {
      const exists = [...model.notifications, ...model.queue].some((item) => item.id === message.notification.id)
      if (exists) update(d, props, message.notification)
      else show(d, props, message.notification)
      return finish(d, props)
    }
    case "RequestedHide":
      hide(d, props, message.id)
      return finish(d, props)
    case "RequestedClean":
      updateState(d, props, () => [])
      return finish(d, props)
    case "RequestedCleanQueue":
      updateState(d, props, (items) => distribute(items, config.position, config.limit).notifications)
      return finish(d, props)
    case "RequestedReplace":
      updateState(d, props, () => message.notifications)
      return finish(d, props)
    case "Mounted": {
      d.model = {
        ...d.model,
        mounted: true,
        drawn: d.model.drawn.map((entry) => {
          if (entry.opened) return entry
          d.events.push(NotificationsProviderEvents.Opened({ notification: entry.notification }))
          return { ...entry, opened: true }
        })
      }
      return finish(d, props)
    }
    case "ChangedProps":
      return finish(d, props)
    case "ChangedReducedMotion":
      d.model = { ...d.model, reducedMotion: message.reduce }
      return finish(d, props)
    case "PaintedNotification":
      return withEntry(message.key, (entry) => {
        if (entry.run !== message.run || entry.status !== "exited") return
        setDrawn(d, entry.key, (current) => ({ ...current, status: "entering" }))
        d.commands.push(WaitForNotificationTransition.make({ key: entry.key, run: entry.run, duration }))
      })
    case "CompletedWaitForNotificationTransition":
      return withEntry(message.key, (entry) => {
        if (entry.run !== message.run) return
        if (entry.status === "entering") setDrawn(d, entry.key, (current) => ({ ...current, status: "entered" }))
        else if (entry.status === "exiting") {
          d.model = { ...d.model, drawn: d.model.drawn.filter((current) => current.key !== entry.key) }
        }
      })
    case "CompletedWaitBeforeAutoClose":
      return withEntry(message.key, (entry) => {
        if (entry.armed && entry.cycle === message.cycle && entry.status !== "exiting") handleHide(d, props, entry)
      })
    case "CompletedWaitBeforeHide":
      return withEntry(message.key, (entry) => {
        if (entry.status !== "exiting") handleHide(d, props, entry)
      })
    case "CompletedWaitBeforeSwipeReset":
      return withEntry(message.key, (entry) => {
        if (entry.scrollRun === message.run && entry.scrollActive) {
          setDrawn(d, entry.key, (current) => ({ ...current, scrollActive: false, offset: 0 }))
        }
      })
    case "CompletedWaitBeforeCollapse": {
      const position = message.position
      const active = model.drawn.some((entry) => entry.position === position && (entry.hovered || entry.focused)) ||
        model.hoveredGroups.includes(position) || model.pinned === position
      if (!active) d.model = { ...d.model, expanded: model.expanded.filter((other) => other !== position) }
      return finish(d, props)
    }
    case "ClickedClose":
      return withEntry(message.key, (entry) => {
        if (entry.status !== "exiting") handleHide(d, props, entry)
      })
    case "EnteredNotification":
      return withEntry(message.key, (entry) => setDrawn(d, entry.key, (current) => ({ ...current, hovered: true })))
    case "LeftNotification":
      return withEntry(message.key, (entry) => {
        setDrawn(d, entry.key, (current) =>
          current.scrollActive ? { ...current, hovered: false } : { ...current, hovered: false, offset: 0 })
        if (!entry.scrollActive) d.commands.push(Command.interrupt(WaitBeforeSwipeReset, { key: entry.key }))
      })
    case "FocusedNotification":
      return withEntry(message.key, (entry) => setDrawn(d, entry.key, (current) => ({ ...current, focused: true })))
    case "BlurredNotification":
      return withEntry(message.key, (entry) => setDrawn(d, entry.key, (current) => ({ ...current, focused: false })))
    case "PressedNotification":
      return withEntry(message.key, (entry) => {
        if (config.layout === "stacked" && (message.pointerType === "touch" || message.pointerType === "pen")) {
          d.model = { ...d.model, pinned: entry.position }
        }
      })
    case "EnteredGroup":
      if (config.layout === "stacked" && !model.hoveredGroups.includes(message.position)) {
        d.model = { ...d.model, hoveredGroups: [...model.hoveredGroups, message.position] }
      }
      return finish(d, props)
    case "LeftGroup":
      d.model = { ...d.model, hoveredGroups: model.hoveredGroups.filter((position) => position !== message.position) }
      return finish(d, props)
    case "PressedOutsideNotifications":
      d.model = { ...d.model, pinned: null }
      return finish(d, props)
    case "MeasuredNotification":
      return withEntry(message.key, (entry) =>
        setDrawn(d, entry.key, (current) => {
          const measured = { ...current, width: message.width, height: message.height }
          return current.dismissed ? { ...measured, offset: exitOffset(measured, current.dismissDirection) } : measured
        }))
    case "DraggedNotification":
      return withEntry(message.key, (entry) => {
        if (entry.dismissed) return
        setDrawn(d, entry.key, (current) => ({ ...current, dragging: true, offset: message.movement }))
      })
    case "ReleasedNotification":
      return withEntry(message.key, (entry) => {
        setDrawn(d, entry.key, (current) => ({ ...current, dragging: false }))
        if (entry.dismissed) return
        if (message.tap || message.canceled) {
          setDrawn(d, entry.key, (current) => ({ ...current, offset: 0 }))
          return
        }
        const movement = message.movement
        const direction = movement === 0 ? (message.direction === -1 ? -1 : 1) : movement > 0 ? 1 : -1
        if (shouldDismiss(entry, movement, message.velocity)) dismiss(d, entry, direction, duration)
        else setDrawn(d, entry.key, (current) => ({ ...current, offset: 0 }))
      })
    case "WheeledNotification":
      return withEntry(message.key, (entry) => {
        if (entry.dismissed || entry.dragging) return
        if (!message.fromDocument && !entry.hovered) return
        const { deltaX, deltaY } = message
        if (Math.abs(deltaX) <= Math.abs(deltaY) || deltaX === 0) return
        if (!config.allowScrollDismiss || entry.notification.allowClose === false) return
        const next = entry.offset - deltaX
        const direction = next > 0 ? 1 : -1
        if (shouldDismiss(entry, next, 0)) return dismiss(d, entry, direction, duration)
        const run = entry.scrollRun + 1
        setDrawn(d, entry.key, (current) => ({ ...current, scrollActive: true, offset: next, scrollRun: run }))
        d.commands.push(WaitBeforeSwipeReset.make({ key: entry.key, run }))
      })
  }
}

/** The first Model: the seeded notifications, shown and settled, as server rendering draws them. */
const initialModel = (props: NotificationsProviderProps): NotificationsProviderModel => {
  const d = draftOf({
    notifications: [],
    queue: [],
    sequence: 0,
    drawn: [],
    hoveredGroups: [],
    expanded: [],
    pinned: null,
    reducedMotion: false,
    mounted: false
  })
  for (const notification of props.initialNotifications ?? []) show(d, props, notification)
  const config = settings(props)
  const grouped = groupByPosition(d.model.notifications, config.position)
  const drawn = ROOT_ORDER.flatMap((position) =>
    drawOrder(grouped[position], config.layout).map((item) => newDrawn(position, item, "entered"))
  )
  return { ...d.model, drawn }
}

/** What the view draws for one notification. */
export interface NotificationsEntry {
  readonly key: string
  readonly position: NotificationPosition
  readonly notification: NotificationRecord
  /** react-transition-group's state. */
  readonly status: TransitionState
  /** The swipe offset, px. */
  readonly offset: number
  readonly dismissed: boolean
  /** A drag or a scroll swipe is moving it. */
  readonly dragging: boolean
  readonly stack: StackPlace
  /** The progress line, when the notification has one. */
  readonly progress:
    | {
      readonly running: boolean
      readonly cycle: number
      readonly duration: number
      readonly position: NotificationAutoCloseProgressPosition
    }
    | undefined
}

/**
 * Mantine's notifications store and `NotificationContainer` state, as an
 * owner: components below it send `showNotification(...)` and the other
 * requests, read `NotificationsState` (Mantine's `useNotifications`), and
 * `Notifications` draws its parts. Use `Notifications` rather than this.
 */
export const NotificationsProvider = Html.component({
  name: "NotificationsProvider",
  props: NotificationsProviderProps,
  model: NotificationsProviderModel,
  message: NotificationsProviderMessage,
  events: NotificationsProviderEvents,
  shares: {
    value: ({ model, props }): NotificationsState => ({
      notifications: model.notifications,
      queue: model.queue,
      defaultPosition: settings(props).position,
      limit: settings(props).limit
    }),
    schema: NotificationsState,
    receives: [
      "RequestedShow",
      "RequestedUpdate",
      "RequestedUpsert",
      "RequestedHide",
      "RequestedClean",
      "RequestedCleanQueue",
      "RequestedReplace"
    ]
  },
  restore: false
}).make({
  init: ({ props }) => initialModel(props),
  update: ($, message) => {
    const d = handle($.model, $.props, message)
    return $.set(d.model)
      .run(...(d.commands as ReadonlyArray<Command.Command<NotificationsProviderMessage>>))
      .emit(...d.events)
  },
  subscriptions: ({ props }) => [
    Subscription.make("mounted", "client", () => Stream.make(Msg.Mounted())),
    Subscription.make(
      "props",
      JSON.stringify([
        props.position,
        props.layout,
        props.autoClose,
        props.limit,
        props.pauseResetOnHover,
        props.withAutoCloseProgress,
        props.allowScrollDismiss
      ]),
      () => Stream.make(Msg.ChangedProps())
    ),
    props.respectReducedMotion === true &&
    HtmlSubscription.onMediaQuery("(prefers-reduced-motion: reduce)", (reduce) => Msg.ChangedReducedMotion({ reduce }))
  ],
  parts: (p, model) => {
    const config = settings(p.props)
    const places = stackPlaces(model, p.props)
    const stacked = config.layout === "stacked"
    const entryOf = (entry: Drawn): NotificationsEntry => {
      const duration = getAutoClose(config.autoClose, entry.notification.autoClose)
      const withProgress = (entry.notification.withAutoCloseProgress ?? config.withAutoCloseProgress) &&
        typeof duration === "number"
      return {
        key: entry.key,
        position: entry.position,
        notification: entry.notification,
        status: entry.status,
        offset: entry.offset,
        dismissed: entry.dismissed,
        dragging: entry.dragging || entry.scrollActive,
        stack: placeOf(entry, places),
        progress: withProgress
          ? {
            running: entry.armed,
            cycle: entry.cycle,
            duration: duration as number,
            position: entry.notification.autoCloseProgressPosition ?? config.autoCloseProgressPosition
          }
          : undefined
      }
    }
    const byKey = new Map(model.drawn.map((entry) => [entry.key, entry]))
    return {
      layout: config.layout,
      transitionDuration: transitionMs(model, p.props),
      /** The drawn notifications of each root, in Mantine's root order. */
      positions: ROOT_ORDER.map((position) => ({
        position,
        notifications: model.drawn.filter((entry) => entry.position === position).map(entryOf)
      })),
      /** react-transition-group's `<div>` in a root: the stacked layout's hover and pin. */
      group: p.part("div", (b, position: NotificationPosition) =>
        stacked
          ? b.on("pointerenter", Msg.EnteredGroup({ position }))
            .on("pointerleave", Msg.LeftGroup({ position }))
            .onMount(
              WatchOutsidePress({ active: model.pinned === position }).pipe(
                Mount.map(() => Msg.PressedOutsideNotifications())
              )
            )
          : b),
      /** A notification's root: hover, focus (stacked), drag and scroll dismissal, measuring. */
      notification: p.part("div", (b, view: NotificationsEntry) => {
        const entry = byKey.get(view.key)
        const key = view.key
        const closeDisabled = view.notification.allowClose === false
        const dismissed = entry?.dismissed === true
        const dragging = entry?.dragging === true
        let out = b
          .on("pointerenter", Msg.EnteredNotification({ key }))
          .on("pointerleave", Msg.LeftNotification({ key }))
        if (stacked) {
          out = out
            .on("focusin", ({ within }) => (within ? undefined : Msg.FocusedNotification({ key })))
            .on("focusout", ({ within }) => (within ? undefined : Msg.BlurredNotification({ key })))
            .on("pointerdown", ({ pointerType }) => Msg.PressedNotification({ key, pointerType }))
        }
        return out.onMount(
          TrackNotification({
            drag: config.allowDragDismiss && !closeDisabled && !dismissed,
            wheel: config.allowScrollDismiss && !closeDisabled && !dismissed && !dragging,
            hovered: entry?.hovered === true,
            scrollActive: entry?.scrollActive === true
          }).pipe(
            Mount.map((tracked): NotificationsProviderMessage => {
              switch (tracked._tag) {
                case "Measured":
                  return Msg.MeasuredNotification({ key, width: tracked.width, height: tracked.height })
                case "Dragged":
                  return Msg.DraggedNotification({ key, movement: tracked.movement })
                case "Released":
                  return Msg.ReleasedNotification({
                    key,
                    movement: tracked.movement,
                    velocity: tracked.velocity,
                    direction: tracked.direction,
                    tap: tracked.tap,
                    canceled: tracked.canceled
                  })
                case "Wheeled":
                  return Msg.WheeledNotification({
                    key,
                    deltaX: tracked.deltaX,
                    deltaY: tracked.deltaY,
                    fromDocument: tracked.fromDocument
                  })
              }
            })
          )
        )
      }),
      /** The card's close button. */
      close: p.part("button", (b, view: NotificationsEntry) => b.on("click", Msg.ClickedClose({ key: view.key })))
    }
  }
})

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const transforms: Record<string, string> = {
  left: "translateX(-100%)",
  right: "translateX(100%)",
  "top-center": "translateY(-100%)",
  "bottom-center": "translateY(100%)"
}

const noTransform: Record<string, string> = {
  left: "translateX(0)",
  right: "translateX(0)",
  "top-center": "translateY(0)",
  "bottom-center": "translateY(0)"
}

type StyleObject = Record<string, string | number | undefined>

/** Mantine's `getNotificationStateStyles`. */
export const getNotificationStateStyles = (options: {
  readonly state: TransitionState
  readonly position: NotificationPosition
  readonly transitionDuration: number
  readonly maxHeight: number | string
}): StyleObject => {
  const [vertical, horizontal] = options.position.split("-") as [string, string]
  const property = horizontal === "center" ? `${vertical}-center` : horizontal
  const d = options.transitionDuration
  const common = {
    opacity: 0,
    maxHeight: options.maxHeight,
    transform: transforms[property],
    transitionDuration: `${d}ms, ${d}ms, ${d}ms`,
    transitionTimingFunction: "cubic-bezier(.51,.3,0,1.21), cubic-bezier(.51,.3,0,1.21), linear",
    transitionProperty: "opacity, transform, max-height"
  }
  const shown = { opacity: 1, transform: noTransform[property] }
  const hidden = { opacity: 0, maxHeight: 0, transform: transforms[property] }
  return { ...common, ...(options.state === "entering" || options.state === "entered" ? shown : hidden) }
}

const UNITLESS = new Set(["opacity", "zIndex", "flex", "flexGrow", "flexShrink", "order", "lineHeight", "fontWeight"])

/** React's inline style serialization: numbers get `px` but for unitless properties. */
const toStyle = (style: StyleObject): Html.Style => {
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(style)) {
    if (value === undefined || value === "") continue
    out[name] = typeof value === "number" && !name.startsWith("--") && !UNITLESS.has(name) && value !== 0
      ? `${value}px`
      : String(value)
  }
  return out as Html.Style
}

/** `NotificationContainer`'s inline style over the state styles (`base`). */
const containerStyle = (
  base: StyleObject,
  entry: NotificationsEntry,
  layout: "default" | "stacked",
  transitionDuration: number
): Html.Style => {
  const d = transitionDuration
  const baseOpacity = typeof base.opacity === "number" ? base.opacity : 1
  const swipeOpacity = entry.dismissed ? 0 : 1 - Math.min(Math.abs(entry.offset) / 200, 1) * 0.6
  const resolvedTransitionDuration = base.transitionDuration ?? `${d}ms, ${d}ms, ${d}ms`
  const stackedLayout = layout === "stacked"
  const { index, size, expanded, offset } = entry.stack
  const isStacked = stackedLayout && index > 0
  const collapsed = isStacked && !expanded
  const exiting = entry.status === "exiting" || entry.status === "exited"
  const direction = entry.position.startsWith("top") ? 1 : -1
  const depth = Math.min(index, 4)
  const collapsedOffset = collapsed ? depth * 10 * direction : 0
  const stagger = stackedLayout ? index * 30 : 0
  const swipe = "translate3d(var(--notifications-swipe-offset), 0, 0)"
  const transform = !stackedLayout
    ? `var(--notifications-state-transform) ${swipe}`
    : exiting
    ? `translateY(${expanded ? offset || 0 : collapsedOffset}px) var(--notifications-state-transform) ${swipe}`
    : expanded
    ? `translateY(${offset || 0}px) ${swipe}`
    : isStacked
    ? `scale(${1 - depth * 0.03}) translateY(${collapsedOffset}px)`
    : `var(--notifications-state-transform) ${swipe}`
  return toStyle({
    ...base,
    ...(stackedLayout ? { maxHeight: undefined } : {}),
    "--notifications-state-transform": typeof base.transform === "string" ? base.transform : "translateX(0)",
    "--notifications-state-opacity": String(baseOpacity),
    "--notifications-swipe-offset": `${entry.offset}px`,
    "--notifications-swipe-opacity": String(swipeOpacity),
    transform,
    opacity: "calc(var(--notifications-state-opacity) * var(--notifications-swipe-opacity))",
    transitionDuration: entry.dragging ? "0ms, 0ms, 0ms" : resolvedTransitionDuration,
    cursor: "default",
    touchAction: "pan-y",
    ...(stackedLayout
      ? {
        gridArea: "1 / 1",
        zIndex: (size || 5) - index,
        pointerEvents: collapsed ? "none" : undefined,
        alignSelf: direction === 1 ? "start" : "end",
        transitionProperty: entry.dragging ? "none" : "transform, opacity",
        transitionDuration: `${d}ms, ${d}ms`,
        transitionTimingFunction: "cubic-bezier(.51,.3,0,1.21), ease",
        transitionDelay: entry.dragging || exiting ? "0ms" : `${stagger}ms`
      }
      : {})
  })
}

/** The popover box the top layer gives a root, reset so Mantine's CSS places it. */
const topLayerBox = (position: NotificationPosition): Html.Style => {
  const [vertical, horizontal] = position.split("-")
  return {
    ...(vertical === "top" ? { bottom: "auto" } : { top: "auto" }),
    ...(horizontal === "right" ? { left: "auto" } : { right: "auto" }),
    margin: "0",
    padding: "0",
    border: "0",
    background: "transparent",
    color: "inherit",
    overflow: "visible",
    height: "auto"
  }
}

// ---------------------------------------------------------------------------
// The card
// ---------------------------------------------------------------------------

/** What a part of the provider adds to a card's root and close button. */
export interface NotificationParts {
  readonly root: <B>(element: B) => B
  readonly closeButton: <B>(element: B) => B
}

const identity: NotificationParts = { root: (b) => b, closeButton: (b) => b }

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

export interface NotificationCardOptions<Msg> extends Omit<NotificationOptions<Msg>, "onClose"> {
  readonly id?: string | undefined
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  readonly variant?: string | undefined
  /** The description's content (Mantine's `children`). */
  readonly children?: View.Input<Msg> | ReadonlyArray<View.Input<Msg>> | undefined
}

/**
 * Mantine's `Notification` card, as `Notifications` draws it: the root and
 * close button go through `parts` (the provider's handlers), the root takes
 * the notification's `id`.
 */
export const NotificationCard = <Msg>(
  h: Html.H<Msg>,
  options: NotificationCardOptions<Msg>,
  parts: NotificationParts = identity
) => {
  const props = useProps("Notification", { withCloseButton: true } as Partial<NotificationCardOptions<Msg>>, options)
  const { theme, loading, title, icon } = props
  const getStyles = createStyles<NotificationSelector, typeof props>({
    name: "Notification",
    classes: NotificationClasses,
    props,
    varsResolver: (t, { radius, color }) => ({
      root: {
        "--notification-radius": radius === undefined ? undefined : getRadius(radius),
        "--notification-color": color ? getThemeColor(color, t) : undefined
      }
    })
  })
  const loaderStyles = getStyles("loader")
  const closeStyles = getStyles("closeButton")
  const root = applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    mod: [{ "data-with-icon": present(icon) || loading, "data-with-border": props.withBorder }, props.mod],
    box: props,
    theme,
    attrs: { role: props.role || "alert", id: props.id, ...props.attrs }
  })
  return parts.root(root).children(
    present(icon) && !loading && styled(h.div, getStyles, "icon").children(icon),
    loading === true &&
      Loader(h, {
        size: 28,
        color: props.color,
        theme,
        ...props.loaderProps,
        className: loaderStyles.className,
        style: loaderStyles.style,
        attributes: { root: loaderStyles.attributes }
      }),
    styled(h.div, getStyles, "body").children(
      present(title) && styled(h.div, getStyles, "title").children(title),
      styled(h.div, getStyles, "description", { mod: { "data-with-title": present(title) } }).children(
        props.children as View.Input<Msg>
      )
    ),
    props.withCloseButton === true &&
      parts.closeButton(
        CloseButton(h, {
          iconSize: 16,
          theme,
          ...props.closeButtonProps,
          unstyled: props.unstyled,
          className: closeStyles.className,
          style: closeStyles.style,
          attrs: { ...props.closeButtonProps?.attrs, ...closeStyles.attributes }
        })
      )
  )
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export type NotificationsSelector = "root" | "notification" | "progress"

/**
 * Richer content for notifications of one `type`: anything Mantine's
 * `Notification` takes that isn't Schema data (an icon, node title or
 * message, `loaderProps`, `closeButtonProps`, `classNames`, `styles`), and
 * defaults for the data fields. `renderNotification` replaces the card
 * (`null` keeps the card when `Notifications` has one).
 */
export interface NotificationType<Msg> extends Omit<NotificationOptions<Msg>, "onClose" | "theme"> {
  readonly message?: View.Input<Msg> | undefined
  readonly renderNotification?: ((notification: NotificationRecord) => View.Input<Msg>) | null | undefined
}

export interface NotificationsOptions<Msg, R = never>
  extends BoxProps, StylesApiProps<NotificationsSelector>, ThemeProps
{
  /** The provider's key, when a parent draws more than one. */
  readonly key?: string | undefined
  /** Default position, `bottom-right`. */
  readonly position?: NotificationPosition | undefined
  /** Milliseconds, `4000` by default; `false` keeps notifications until closed. */
  readonly autoClose?: number | false | undefined
  /** `250` by default. */
  readonly transitionDuration?: number | undefined
  /** Drag left or right to dismiss, `true` by default. */
  readonly allowDragDismiss?: boolean | undefined
  /** Horizontal scroll over a notification dismisses it, `true` by default. */
  readonly allowScrollDismiss?: boolean | undefined
  /** `440` by default; can't exceed 100%. */
  readonly containerWidth?: number | string | undefined
  /** A notification's `max-height`, used by the transitions, `200` by default. */
  readonly notificationMaxHeight?: number | string | undefined
  /** How many show at once per position, `5` by default; the rest are queued. */
  readonly limit?: number | undefined
  /** `400` by default. */
  readonly zIndex?: string | number | undefined
  /** The top layer (`true`, the default) or in place. */
  readonly withinPortal?: boolean | undefined
  /** `"all"` (default): hovering any notification pauses every auto close; `"notification"`: only its own. */
  readonly pauseResetOnHover?: "all" | "notification" | undefined
  /** `"stacked"`: only the newest shows in full, the rest stack behind it. */
  readonly layout?: "default" | "stacked" | undefined
  readonly withAutoCloseProgress?: boolean | undefined
  readonly autoCloseProgressPosition?: NotificationAutoCloseProgressPosition | undefined
  /** Replaces the card for every notification (a `type`'s own wins). */
  readonly renderNotification?: ((notification: NotificationRecord) => View.Input<Msg>) | undefined
  /** Rich content by notification `type`. */
  readonly types?: Readonly<Record<string, NotificationType<Msg>>> | undefined
  /** Shown from the first render, server rendering included. */
  readonly initialNotifications?: ReadonlyArray<NotificationData> | undefined
  /** Mantine's per-notification `onOpen`: a notification was drawn (shown, promoted from the queue, or shown again). */
  readonly onOpen?: ((notification: NotificationRecord) => NoInfer<Msg> | undefined) | undefined
  /** Mantine's per-notification `onClose`: hidden by the user, its timer or `hideNotification`. */
  readonly onClose?: ((notification: NotificationRecord) => NoInfer<Msg> | undefined) | undefined
  /** Attributes on every root, as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** The app: components under it can send to `NotificationsProvider`. */
  readonly children?: View.Input<Msg, R> | undefined
}

const defaultProps: Partial<NotificationsOptions<any, any>> = {
  position: "bottom-right",
  autoClose: 4000,
  transitionDuration: 250,
  allowDragDismiss: true,
  allowScrollDismiss: true,
  containerWidth: 440,
  notificationMaxHeight: 200,
  limit: 5,
  zIndex: getDefaultZIndex("overlay"),
  withinPortal: true,
  pauseResetOnHover: "all",
  layout: "default",
  withAutoCloseProgress: false,
  autoCloseProgressPosition: "bottom"
}

export const notificationsVars = (
  _theme: unknown,
  { zIndex, containerWidth }: NotificationsOptions<any, any>
) => ({
  root: {
    "--notifications-z-index": zIndex?.toString(),
    "--notifications-container-width": rem(containerWidth)
  }
})

const DATA_ONLY = new Set([
  "id",
  "position",
  "message",
  "type",
  "allowClose",
  "autoClose",
  "priority",
  "withAutoCloseProgress",
  "autoCloseProgressPosition",
  "style",
  "className",
  "sequence"
])

/** The card's options from the notification's data, over its `type`'s. */
const cardOptionsOf = <Msg>(notification: NotificationRecord, type: NotificationType<Msg> | undefined) => {
  const { renderNotification: _, message: __, ...fromType } = type ?? {}
  const fromData: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(notification)) {
    if (!DATA_ONLY.has(name) && value !== undefined) fromData[name] = value
  }
  return { ...fromType, ...fromData } as Omit<NotificationOptions<Msg>, "onClose" | "theme">
}

/**
 * Mantine's `Notifications`: the provider around `children`, and its six
 * roots after them.
 */
export const Notifications = <Msg, R = never>(h: Html.H<Msg>, options: NotificationsOptions<Msg, R> = {}) => {
  const props = useProps("Notifications", defaultProps as Partial<NotificationsOptions<Msg, R>>, options)
  const theme = props.theme
  const getStyles = createStyles<NotificationsSelector, typeof props>({
    name: "Notifications",
    classes: NotificationsClasses,
    props,
    varsResolver: notificationsVars
  })
  const withinPortal = props.withinPortal !== false
  return NotificationsProvider(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: {
      position: props.position,
      autoClose: props.autoClose,
      transitionDuration: props.transitionDuration,
      allowDragDismiss: props.allowDragDismiss,
      allowScrollDismiss: props.allowScrollDismiss,
      limit: props.limit,
      pauseResetOnHover: props.pauseResetOnHover,
      layout: props.layout,
      withAutoCloseProgress: props.withAutoCloseProgress,
      autoCloseProgressPosition: props.autoCloseProgressPosition,
      respectReducedMotion: theme.respectReducedMotion,
      initialNotifications: props.initialNotifications
    },
    onEmit: {
      Opened: ({ notification }) => props.onOpen?.(notification),
      Closed: ({ notification }) => props.onClose?.(notification)
    },
    view: (notificationsProvider) => {
      const layout = notificationsProvider.layout
      const duration = notificationsProvider.transitionDuration
      const notificationStyles = getStyles("notification")
      const progressStyles = getStyles("progress")
      const drawNotification = (entry: NotificationsEntry) => {
        const data = entry.notification
        const type = data.type === undefined ? undefined : props.types?.[data.type]
        const render = type !== undefined && type.renderNotification !== undefined
          ? type.renderNotification
          : props.renderNotification
        const base: StyleObject = {
          ...notificationStyles.style,
          ...getNotificationStateStyles({
            state: entry.status,
            position: entry.position,
            transitionDuration: duration,
            maxHeight: props.notificationMaxHeight ?? 200
          }),
          ...data.style
        }
        const style = containerStyle(base, entry, layout, duration)
        const className = cx(notificationStyles.className, data.className)
        const collapsed = layout === "stacked" && entry.stack.index > 0 && !entry.stack.expanded
        const root = <B>(b: B): B =>
          (notificationsProvider.notification((b as any).key(entry.key), entry) as any)
            .attr("inert", collapsed ? "" : undefined) as B
        if (render) {
          return root(
            h.div.class(className).style(style).attrs({
              ...notificationStyles.attributes,
              role: (data.role || "alert") as "alert",
              id: data.id
            })
          ).children(render(data))
        }
        const progress = entry.progress
        return NotificationCard(h, {
          ...cardOptionsOf(data, type),
          theme,
          id: data.id,
          className,
          style,
          attrs: notificationStyles.attributes,
          withCloseButton: data.allowClose === false ? false : (data.withCloseButton ?? type?.withCloseButton),
          children: [
            data.message ?? type?.message,
            progress !== undefined &&
            h.div.key(`progress-${progress.cycle}`)
              .class(progressStyles.className)
              .attrs({
                "aria-hidden": "true",
                ...progressStyles.attributes,
                "data-position": progress.position,
                "data-paused": progress.running ? undefined : "true"
              })
              .style({
                ...progressStyles.style,
                "--notifications-progress-duration": `${progress.duration}ms`
              } as Html.Style)
          ]
        }, {
          root,
          closeButton: (b) => notificationsProvider.close(b as any, entry) as any
        })
      }
      const roots = notificationsProvider.positions.map(({ position, notifications: entries }) => {
        const root = applyBox(
          h.div,
          getStyles("root", {
            className: position === "top-right" || position === "bottom-right" ? FULL_WIDTH_CLASS : undefined,
            style: withinPortal ? topLayerBox(position) : undefined
          }),
          {
            mod: props.mod,
            box: props,
            theme,
            attrs: { "data-position": position, "data-layout": layout, ...props.attrs }
          }
        )
        const placed = withinPortal
          ? root.popover("manual", true).onMount(KeepNotificationsOnTop())
          : root
        return placed.children(notificationsProvider.group(h.div, position).children(entries.map(drawNotification)))
      })
      return h.div.style({ display: "contents" }).children(options.children, roots)
    }
  })
}
