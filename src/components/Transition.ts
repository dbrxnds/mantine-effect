/**
 * Transition — Mantine `Transition` (and `useTransition`) on Effect UI.
 *
 * Upstream keeps the status in React state and drives it with
 * `requestAnimationFrame` and `setTimeout`. Here it's a headless component:
 *
 * - the Model holds the status (`entered`, `pre-exiting`, `exiting`, …);
 * - a Subscription keyed on the `mounted` prop reports each change (Effect
 *   UI's way to act on a prop change);
 * - Commands do the waiting: `HtmlCommand.waitForPaint` for Mantine's two
 *   animation frames (so the "out" styles paint before the "in" ones), and a
 *   sleep for the delay and the duration. A change interrupts the previous
 *   run's waits, as Mantine clears its timeouts, and each run carries a
 *   number so a result already on its way is ignored;
 * - `events` report Mantine's callbacks: `StartedEnter` (`onEnter`),
 *   `Entered` (`onEntered`), `StartedExit` (`onExit`), `Exited` (`onExited`).
 *
 * The consumer's closure gets `shouldRender` and the inline `styles` for
 * the current status, Mantine's `children(styles)`:
 *
 *   Transition(h, {
 *     props: { mounted: model.opened, transition: "pop", duration: 200 },
 *     view: (transition) =>
 *       transition.shouldRender ? h.div.style(transition.styles).children("Dropdown") : h.text("")
 *   })
 *
 * A headless closure returns one node, so "render nothing" is `h.text("")`,
 * an empty text node (no markup).
 *
 * Server HTML and the first render show the settled state, as Mantine's.
 * `respectReducedMotion` follows `prefers-reduced-motion` with a media query
 * Subscription, as Mantine's `useReducedMotion`.
 *
 * Declared divergence: `keepMountedMode: "activity"` (React's `<Activity>`)
 * hides the kept content with `display: none`, as `"display-none"` does.
 */
import { Command, UiSchema } from "@effect/ui"
import { Html, HtmlCommand, HtmlSubscription } from "@effect/ui/html"
import { Subscription } from "@effect/ui"
import { Duration, Effect, Schema, Stream } from "effect"
import { getTransitionStyles, type TransitionStatus } from "../core/transitionStyles.ts"

const CssValues = Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number]))

export const TransitionStylesSchema = Schema.Struct({
  common: Schema.optional(CssValues),
  in: CssValues,
  out: CssValues,
  transitionProperty: Schema.String
})

export const TransitionStatusSchema = Schema.Literals([
  "entered",
  "exited",
  "entering",
  "exiting",
  "pre-entering",
  "pre-exiting"
])

export const TransitionProps = Schema.Struct({
  mounted: Schema.Boolean,
  /** A named Mantine transition (`fade`, `pop`, `slide-down`…) or custom styles. `fade` by default. */
  transition: Schema.optional(Schema.Union([Schema.String, TransitionStylesSchema])),
  /** Milliseconds, `250` by default. */
  duration: Schema.optional(Schema.Number),
  /** Milliseconds, `duration` by default. */
  exitDuration: Schema.optional(Schema.Number),
  /** `ease` by default. */
  timingFunction: Schema.optional(Schema.String),
  enterDelay: Schema.optional(Schema.Number),
  exitDelay: Schema.optional(Schema.Number),
  /** Keeps the content rendered, hidden, while exited. */
  keepMounted: Schema.optional(Schema.Boolean),
  keepMountedMode: Schema.optional(Schema.Literals(["activity", "display-none"])),
  /** `theme.respectReducedMotion`: no animation while the user prefers reduced motion. */
  respectReducedMotion: Schema.optional(Schema.Boolean)
})
export type TransitionProps = typeof TransitionProps.Type

export const TransitionModel = Schema.Struct({
  status: TransitionStatusSchema,
  duration: Schema.Number,
  run: Schema.Number,
  reducedMotion: Schema.Boolean
})
export type TransitionModel = typeof TransitionModel.Type

export const TransitionMessage = UiSchema.TaggedEnum({
  ChangedMounted: { mounted: Schema.Boolean },
  CompletedDelay: { run: Schema.Number, mounted: Schema.Boolean },
  PaintedFromState: { run: Schema.Number, mounted: Schema.Boolean },
  CompletedTransition: { run: Schema.Number, mounted: Schema.Boolean },
  ChangedReducedMotion: { reduce: Schema.Boolean }
})
export type TransitionMessage = typeof TransitionMessage.Type

export const TransitionEvents = UiSchema.TaggedEnum({
  StartedEnter: {},
  Entered: {},
  StartedExit: {},
  Exited: {}
})
export type TransitionEvents = typeof TransitionEvents.Type

/** Waits `delay` ms before a transition starts (Mantine's enter/exit delay). */
export const WaitBeforeTransition = Command.make(
  "WaitBeforeTransition",
  { args: { run: Schema.Number, mounted: Schema.Boolean, delay: Schema.Number }, mode: "switch" },
  ({ run, mounted, delay }) =>
    Effect.as(Effect.sleep(Duration.millis(delay)), TransitionMessage.CompletedDelay({ run, mounted }))
)

/** Waits the transition's duration (Mantine's `setTimeout(…, duration)`). */
export const WaitForTransition = Command.make(
  "WaitForTransition",
  { args: { run: Schema.Number, mounted: Schema.Boolean, duration: Schema.Number }, mode: "switch" },
  ({ run, mounted, duration }) =>
    Effect.as(Effect.sleep(Duration.millis(duration)), TransitionMessage.CompletedTransition({ run, mounted }))
)

const targetOf = (status: TransitionStatus): boolean =>
  status === "entered" || status === "entering" || status === "pre-entering"

const durationOf = (props: TransitionProps, model: TransitionModel, mounted: boolean): number => {
  const duration = props.duration ?? 250
  if (props.respectReducedMotion === true && model.reducedMotion) return 0
  return mounted ? duration : (props.exitDuration ?? duration)
}

export const Transition = Html.component({
  name: "Transition",
  props: TransitionProps,
  model: TransitionModel,
  message: TransitionMessage,
  events: TransitionEvents,
  restore: false
}).make({
  init: ({ props }) => ({
    status: props.mounted ? "entered" : "exited",
    duration: props.duration ?? 250,
    run: 0,
    reducedMotion: false
  }),
  update: ($, message) => {
    // Mantine's handleStateChange as a plan: the fields to set, the events
    // to report and the Command to run, applied to whichever step starts
    // it. (Typing a helper's step parameter as `ReturnType<typeof $.run>`
    // would widen the component's requirements to `unknown`.)
    const plan = (mounted: boolean, run: number) => {
      const duration = durationOf($.props, $.model, mounted)
      return duration === 0
        ? {
          status: mounted ? "entered" as const : "exited" as const,
          duration,
          run,
          events: mounted
            ? [TransitionEvents.StartedEnter(), TransitionEvents.Entered()]
            : [TransitionEvents.StartedExit(), TransitionEvents.Exited()],
          paint: false
        }
        : { status: mounted ? "pre-entering" as const : "pre-exiting" as const, duration, run, events: [], paint: true }
    }
    return TransitionMessage.match(message, {
      ChangedMounted: ({ mounted }) => {
        // The keyed Subscription reports again only when `mounted` changes;
        // its first report, already the status's target, changes nothing
        // (Mantine's useDidUpdate).
        if (targetOf($.model.status) === mounted) return $.model
        // Mantine's clearAllTimeouts: the previous run's waits stop first.
        const run = $.model.run + 1
        const delay = mounted ? $.props.enterDelay : $.props.exitDelay
        const cleared = $.run(Command.interrupt(WaitForTransition)).run(Command.interrupt(WaitBeforeTransition))
        if (typeof delay === "number") {
          return cleared.evolve({ run }).run(WaitBeforeTransition.make({ run, mounted, delay }))
        }
        const next = plan(mounted, run)
        const step = cleared.evolve({ status: next.status, duration: next.duration, run }).emit(...next.events)
        return next.paint
          ? step.run(HtmlCommand.waitForPaint(() => TransitionMessage.PaintedFromState({ run, mounted })))
          : step
      },
      CompletedDelay: ({ run, mounted }) => {
        if (run !== $.model.run) return $.model
        const next = plan(mounted, run)
        const step = $.evolve({ status: next.status, duration: next.duration, run }).emit(...next.events)
        return next.paint
          ? step.run(HtmlCommand.waitForPaint(() => TransitionMessage.PaintedFromState({ run, mounted })))
          : step
      },
      PaintedFromState: ({ run, mounted }) =>
        run !== $.model.run
          ? $.model
          : $.evolve({ status: mounted ? "entering" : "exiting" })
            .emit(mounted ? TransitionEvents.StartedEnter() : TransitionEvents.StartedExit())
            .run(WaitForTransition.make({ run, mounted, duration: $.model.duration })),
      CompletedTransition: ({ run, mounted }) =>
        run !== $.model.run
          ? $.model
          : $.evolve({ status: mounted ? "entered" : "exited" })
            .emit(mounted ? TransitionEvents.Entered() : TransitionEvents.Exited()),
      ChangedReducedMotion: ({ reduce }) => $.evolve({ reducedMotion: reduce })
    })
  },
  subscriptions: ({ props }) => [
    Subscription.make(
      "mounted",
      props.mounted,
      (mounted: boolean) => Stream.make(TransitionMessage.ChangedMounted({ mounted }))
    ),
    props.respectReducedMotion === true &&
    HtmlSubscription.onMediaQuery(
      "(prefers-reduced-motion: reduce)",
      (reduce) => TransitionMessage.ChangedReducedMotion({ reduce })
    )
  ],
  parts: (p, model) => {
    const { props } = p
    const keepMounted = props.keepMounted === true
    const exited = model.status === "exited"
    const styles: Html.Style = model.duration === 0
      ? (props.mounted || !keepMounted ? {} : { display: "none" })
      : exited
      ? (keepMounted ? { display: "none" } : {})
      : getTransitionStyles({
        transition: props.transition ?? "fade",
        state: model.status,
        duration: model.duration,
        timingFunction: props.timingFunction ?? "ease"
      })
    const shouldRender = model.duration === 0 ? props.mounted || keepMounted : !exited || keepMounted
    return { status: model.status, shouldRender, styles }
  }
})
