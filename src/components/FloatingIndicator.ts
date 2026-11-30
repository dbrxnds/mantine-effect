/**
 * FloatingIndicator — Mantine `FloatingIndicator` (with
 * `useFloatingIndicator`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/FloatingIndicator`. Same element
 * (`root`, `position: absolute` in its parent, with `data-initialized` and
 * `data-hidden`), classes and CSS variables (`--transition-duration`), so
 * Mantine's CSS animates it unchanged.
 *
 * Mantine measures its `target` against its `parent` in effects, observes
 * both (ResizeObserver, MutationObserver, `dir` on `<html>`) and writes the
 * position on the element. Here the measured position is interaction state
 * in the headless `FloatingIndicatorState`'s Model:
 *
 * - `parent` is a part: it marks the element the indicator sits in (its
 *   parent element) and tells the indicator the page has mounted (Mantine
 *   renders nothing until it has both elements, so the server HTML has no
 *   indicator either);
 * - the `PositionFloatingIndicator` mount on the indicator measures the
 *   target, re-measures on every change Mantine watches, and reports
 *   whether the move animates (a resize or a `dir` change doesn't: the
 *   indicator jumps, as Mantine's `updatePositionWithoutAnimation`);
 * - `data-initialized` (which turns the CSS transition on) comes 20ms after
 *   mount, as Mantine's timeout.
 *
 * There are no refs: `target` is a CSS selector, matched inside the parent.
 *
 *   FloatingIndicator(h, {
 *     target: `[data-tab="${model.tab}"]`,
 *     className: "indicator",
 *     view: (indicator) =>
 *       indicator.parent(h.div.class("tabs")).children(
 *         tabs.map((tab) => h.button.attr("data-tab", tab).children(tab)),
 *         indicator.indicator
 *       )
 *   })
 *
 * The indicator must be a child of the parent element: Mantine positions it
 * from the parent's box. Two indicators under one parent need a `key`.
 *
 * Declared divergences:
 * - State ownership: `target` and `parent` are a selector and a part, not
 *   element refs (no refs); `ref` isn't ported.
 * - Composition: the parent element and the indicator come through a
 *   `view` closure (`indicator.parent`, `indicator.indicator`); Mantine's
 *   `component` is the `element` option (`div` or `span`).
 */
import { Command, Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Duration, Effect, Queue, Schema, Stream } from "effect"
import { FloatingIndicatorClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"

export type FloatingIndicatorSelector = "root"

const Position = Schema.Struct({
  top: Schema.Number,
  left: Schema.Number,
  width: Schema.Number,
  height: Schema.Number
})
export type FloatingIndicatorPosition = typeof Position.Type

/** What the indicator's mount reports. */
export const FloatingIndicatorReport = UiSchema.TaggedEnum({
  /** The target's box in the parent; `animate` is `false` for Mantine's `updatePositionWithoutAnimation`. */
  MeasuredTarget: { position: Position, animate: Schema.Boolean },
  /** A transition of an ancestor of the parent ended (shows a `displayAfterTransitionEnd` indicator). */
  EndedParentTransition: {},
  /** The indicator's own `transform` transition ended. */
  EndedIndicatorTransition: {}
})
export type FloatingIndicatorReport = typeof FloatingIndicatorReport.Type

const toInt = (value: string) => Number.parseInt(value, 10) || 0

/** Mantine's `updatePosition`: the target's box relative to the parent's padding box, unscaled. */
export const measureFloatingTarget = (target: HTMLElement, parent: HTMLElement): FloatingIndicatorPosition => {
  const targetRect = target.getBoundingClientRect()
  const parentRect = parent.getBoundingClientRect()
  const scaleX = parent.offsetWidth === 0 ? 1 : parentRect.width / parent.offsetWidth
  const scaleY = parent.offsetHeight === 0 ? 1 : parentRect.height / parent.offsetHeight
  const view = target.ownerDocument.defaultView!
  const targetStyle = view.getComputedStyle(target)
  const parentStyle = view.getComputedStyle(parent)
  const borderTop = toInt(targetStyle.borderTopWidth) + toInt(parentStyle.borderTopWidth)
  const borderLeft = toInt(targetStyle.borderLeftWidth) + toInt(parentStyle.borderLeftWidth)
  return {
    top: (targetRect.top - parentRect.top) / scaleY - borderTop,
    left: (targetRect.left - parentRect.left) / scaleX - borderLeft,
    width: targetRect.width / scaleX,
    height: targetRect.height / scaleY
  }
}

const isParent = (parentElement: EventTarget | null, child: Node | null) => {
  if (!child || !parentElement) return false
  let parent = child.parentNode
  while (parent != null) {
    if (parent === parentElement) return true
    parent = parent.parentNode
  }
  return false
}

/**
 * Mantine's `useFloatingIndicator` effects, on the indicator: measures the
 * target (a selector, inside the indicator's parent element) now and when
 * it changes, when the target or the parent resizes, when the parent's
 * subtree changes, and when `<html>`'s `dir` changes; reports the parent's
 * ancestors' transitions ending and its own `transform` transition ending.
 */
export const PositionFloatingIndicator = Mount.makeStream(
  "PositionFloatingIndicator",
  { args: { target: Schema.String } },
  (node: HTMLElement, _args, changes) =>
    Stream.callback<FloatingIndicatorReport>((queue) =>
      Effect.gen(function*() {
        const parent = node.parentElement
        const document = node.ownerDocument
        const view = document.defaultView
        let target: HTMLElement | null = null
        let observers: Array<{ disconnect(): void }> = []
        const offer = (report: FloatingIndicatorReport) => Queue.offerUnsafe(queue, report)
        let last: FloatingIndicatorPosition | undefined
        const measure = (animate: boolean) => {
          if (!target || !parent) return
          const position = measureFloatingTarget(target, parent)
          // A ResizeObserver calls back once when it starts observing, right
          // after the move to a new target was measured. In Mantine that
          // callback's 0ms comes after the transition has started, and
          // changing the duration doesn't stop a running transition. Here
          // both reports would land in one render and the move would jump,
          // so an instant measurement that doesn't move the indicator is
          // skipped.
          if (
            !animate && last !== undefined && last.top === position.top && last.left === position.left &&
            last.width === position.width && last.height === position.height
          ) return
          last = position
          offer(FloatingIndicatorReport.MeasuredTarget({ position, animate }))
        }
        const watch = (selector: string) => {
          for (const observer of observers) observer.disconnect()
          observers = []
          target = parent?.querySelector<HTMLElement>(selector) ?? null
          measure(true)
          if (!target || !parent || !view) return
          const Resize = (view as any).ResizeObserver as typeof ResizeObserver | undefined
          if (Resize) {
            const onTargetResize = new Resize(() => measure(false))
            onTargetResize.observe(target)
            const onParentResize = new Resize(() => measure(false))
            onParentResize.observe(parent)
            observers.push(onTargetResize, onParentResize)
          }
          const mutations = new view.MutationObserver(() => {
            if (target && parent.contains(target)) measure(true)
          })
          mutations.observe(parent, { childList: true, subtree: true })
          observers.push(mutations)
        }
        const onParentTransitionEnd = (event: Event) => {
          if (isParent(event.target, parent)) {
            measure(false)
            offer(FloatingIndicatorReport.EndedParentTransition())
          }
        }
        const onTransitionEnd = (event: TransitionEvent) => {
          if (event.target === node && event.propertyName === "transform") {
            offer(FloatingIndicatorReport.EndedIndicatorTransition())
          }
        }
        const dir = view ? new view.MutationObserver((records) => {
          if (records.some((record) => record.type === "attributes" && record.attributeName === "dir")) measure(false)
        }) : undefined
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            parent?.addEventListener("transitionend", onParentTransitionEnd)
            node.addEventListener("transitionend", onTransitionEnd)
            dir?.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] })
          }),
          () =>
            Effect.sync(() => {
              parent?.removeEventListener("transitionend", onParentTransitionEnd)
              node.removeEventListener("transitionend", onTransitionEnd)
              dir?.disconnect()
              for (const observer of observers) observer.disconnect()
            })
        )
        yield* Stream.runForEach(changes, ({ target: selector }) => Effect.sync(() => watch(selector))).pipe(
          Effect.forkScoped
        )
      })
    )
)

/** Tells the indicator its parent is in the page (Mantine renders nothing before). */
export const ObserveFloatingParent = Mount.make("ObserveFloatingParent", {}, (_node: HTMLElement) => Effect.void)

// ---------------------------------------------------------------------------
// FloatingIndicatorState
// ---------------------------------------------------------------------------

export const FloatingIndicatorStateProps = Schema.Struct({
  /** A CSS selector of the target inside the parent, or `null`. */
  target: Schema.NullOr(Schema.String),
  displayAfterTransitionEnd: Schema.optional(Schema.Boolean),
  /** `theme.respectReducedMotion`. */
  respectReducedMotion: Schema.Boolean,
  /** Starts the indicator over when it changes (SegmentedControl's `key` on its data's length). */
  generation: Schema.optional(Schema.Number)
})
export type FloatingIndicatorStateProps = typeof FloatingIndicatorStateProps.Type

export const FloatingIndicatorStateModel = Schema.Struct({
  /** The parent is in the page. */
  ready: Schema.Boolean,
  initialized: Schema.Boolean,
  hidden: Schema.Boolean,
  position: Schema.NullOr(Position),
  /** A move without animation is in progress (its 30ms `transition-duration: 0ms`). */
  instant: Schema.Boolean,
  /** Counts starts of the 20ms initialize timer, so a stale one is ignored. */
  initRun: Schema.Number,
  /** Counts instant moves, so only the latest one's 30ms timer gives the transition back. */
  moveRun: Schema.Number,
  target: Schema.NullOr(Schema.String),
  generation: Schema.Number,
  reducedMotion: Schema.Boolean
})
export type FloatingIndicatorStateModel = typeof FloatingIndicatorStateModel.Type

export const FloatingIndicatorStateMessage = UiSchema.TaggedEnum({
  MountedParent: {},
  CompletedInitialize: { run: Schema.Number },
  MeasuredTarget: { position: Position, animate: Schema.Boolean },
  CompletedInstantMove: { run: Schema.Number },
  EndedParentTransition: {},
  EndedIndicatorTransition: {},
  ChangedTarget: { target: Schema.NullOr(Schema.String) },
  ChangedGeneration: { generation: Schema.Number },
  ChangedReducedMotion: { reduce: Schema.Boolean }
})
export type FloatingIndicatorStateMessage = typeof FloatingIndicatorStateMessage.Type

export const FloatingIndicatorStateEvents = UiSchema.TaggedEnum({
  /** The indicator starts moving to a new target: Mantine's `onTransitionStart`. */
  StartedTransition: {},
  /** The indicator's move ended: Mantine's `onTransitionEnd`. */
  EndedTransition: {}
})
export type FloatingIndicatorStateEvents = typeof FloatingIndicatorStateEvents.Type

/** Mantine's 20ms `useTimeout` before `initialized`. */
export const WaitBeforeInitialize = Command.make(
  "WaitBeforeInitialize",
  { args: { run: Schema.Number }, mode: "switch" },
  ({ run }) => Effect.as(Effect.sleep(Duration.millis(20)), FloatingIndicatorStateMessage.CompletedInitialize({ run }))
)

/** Mantine's 30ms before a move without animation gives the transition back. */
export const WaitAfterInstantMove = Command.make(
  "WaitAfterInstantMove",
  { args: { run: Schema.Number }, mode: "switch" },
  ({ run }) =>
    Effect.as(Effect.sleep(Duration.millis(30)), FloatingIndicatorStateMessage.CompletedInstantMove({ run }))
)

const fromReport = (report: FloatingIndicatorReport): FloatingIndicatorStateMessage =>
  FloatingIndicatorReport.match(report, {
    MeasuredTarget: ({ position, animate }) => FloatingIndicatorStateMessage.MeasuredTarget({ position, animate }),
    EndedParentTransition: () => FloatingIndicatorStateMessage.EndedParentTransition(),
    EndedIndicatorTransition: () => FloatingIndicatorStateMessage.EndedIndicatorTransition()
  })

/** The elements an indicator's parent can be. */
const PARENT_TAGS = [
  "div",
  "span",
  "section",
  "nav",
  "header",
  "footer",
  "main",
  "aside",
  "article",
  "ul",
  "ol",
  "li",
  "form",
  "fieldset",
  "label",
  "p"
] as const

/**
 * The state of a floating indicator, headless: whether it shows, where, and
 * whether it animates. Use `FloatingIndicator`, or `SegmentedControl`.
 */
export const FloatingIndicatorState = Html.component({
  name: "FloatingIndicator",
  props: FloatingIndicatorStateProps,
  model: FloatingIndicatorStateModel,
  message: FloatingIndicatorStateMessage,
  events: FloatingIndicatorStateEvents,
  restore: false
}).make({
  init: ({ props }) => ({
    ready: false,
    initialized: false,
    hidden: props.displayAfterTransitionEnd ?? false,
    position: null,
    instant: false,
    initRun: 0,
    moveRun: 0,
    target: props.target,
    generation: props.generation ?? 0,
    reducedMotion: false
  }),
  update: ($, message) =>
    FloatingIndicatorStateMessage.match(message, {
      MountedParent: () =>
        $.model.ready
          ? $.model
          : $.evolve({ ready: true }).run(WaitBeforeInitialize.make({ run: $.model.initRun })),
      CompletedInitialize: ({ run }) => run === $.model.initRun ? $.evolve({ initialized: true }) : $.model,
      MeasuredTarget: ({ position, animate }) => {
        if (animate) return $.evolve({ position })
        const moveRun = $.model.moveRun + 1
        return $.evolve({ position, instant: true, moveRun }).run(WaitAfterInstantMove.make({ run: moveRun }))
      },
      CompletedInstantMove: ({ run }) => run === $.model.moveRun ? $.evolve({ instant: false }) : $.model,
      EndedParentTransition: () => $.evolve({ hidden: false }),
      EndedIndicatorTransition: () => $.emit(FloatingIndicatorStateEvents.EndedTransition()),
      ChangedTarget: ({ target }) =>
        target === $.model.target
          ? $.model
          : $.model.initialized
          ? $.evolve({ target }).emit(FloatingIndicatorStateEvents.StartedTransition())
          : $.evolve({ target }),
      // Mantine remounts the indicator (a new `key`): it starts over.
      ChangedGeneration: ({ generation }) => {
        if (generation === $.model.generation) return $.model
        const initRun = $.model.initRun + 1
        const moveRun = $.model.moveRun + 1
        if (!$.model.ready) return $.evolve({ generation, initRun, moveRun })
        return $.evolve({
          generation,
          initialized: false,
          hidden: $.props.displayAfterTransitionEnd ?? false,
          position: null,
          instant: false,
          initRun,
          moveRun
        }).run(Command.interrupt(WaitAfterInstantMove)).run(WaitBeforeInitialize.make({ run: initRun }))
      },
      ChangedReducedMotion: ({ reduce }) => $.evolve({ reducedMotion: reduce })
    }),
  subscriptions: ({ props }) => [
    Subscription.make(
      "target",
      props.target,
      (target: string | null) => Stream.make(FloatingIndicatorStateMessage.ChangedTarget({ target }))
    ),
    props.generation !== undefined &&
    Subscription.make(
      "generation",
      props.generation,
      (generation: number) => Stream.make(FloatingIndicatorStateMessage.ChangedGeneration({ generation }))
    ),
    props.respectReducedMotion &&
    HtmlSubscription.onMediaQuery(
      "(prefers-reduced-motion: reduce)",
      (reduce) => FloatingIndicatorStateMessage.ChangedReducedMotion({ reduce })
    )
  ],
  parts: (p, model) => ({
    /** The indicator renders: the parent is in the page and there's a target. */
    shown: model.ready && p.props.target !== null,
    ready: model.ready,
    initialized: model.initialized,
    hidden: model.hidden,
    reducedMotion: model.reducedMotion,
    position: model.position,
    /** A move without animation is in progress. */
    instant: model.instant,
    parent: p.part(PARENT_TAGS, (b) =>
      b.onMount(ObserveFloatingParent().pipe(Mount.map(() => FloatingIndicatorStateMessage.MountedParent())))),
    indicator: p.part(["div", "span"], (b) =>
      b.onMount(PositionFloatingIndicator({ target: p.props.target ?? "" }).pipe(Mount.map(fromReport))))
  })
})

// ---------------------------------------------------------------------------
// FloatingIndicator
// ---------------------------------------------------------------------------

export const floatingIndicatorVars = (
  theme: MantineTheme,
  { transitionDuration }: { readonly transitionDuration?: number | string | undefined },
  reducedMotion: boolean
) => ({
  root: {
    "--transition-duration": (theme.respectReducedMotion ? reducedMotion : false)
      ? "0ms"
      : typeof transitionDuration === "number"
      ? `${transitionDuration}ms`
      : transitionDuration || "150ms"
  }
})

/** What `FloatingIndicator`'s `view` closure gets. */
export interface FloatingIndicatorParts<Msg> {
  /** Marks the element the indicator sits in (Mantine's `parent`): a `div`, `span`, `section`, `nav`, `ul`… */
  readonly parent: <B extends View.PartTarget<(typeof PARENT_TAGS)[number]>>(element: B) => B
  /** The indicator, or nothing before the page has mounted or without a target. */
  readonly indicator: View.Input<Msg>
  /** The page has mounted (Mantine's `useMounted`). */
  readonly mounted: boolean
}

export interface FloatingIndicatorOptions<Msg>
  extends BoxProps, StylesApiProps<FloatingIndicatorSelector>, ThemeProps
{
  /** Distinguishes two indicators rendered by one parent. */
  readonly key?: string | undefined
  /** A CSS selector of the target inside the parent, or `null` to hide the indicator. */
  readonly target: string | null
  /** Number in ms or any CSS time. Default `150ms`. */
  readonly transitionDuration?: number | string | undefined
  /** Hides the indicator until a transition of an ancestor of the parent ends. */
  readonly displayAfterTransitionEnd?: boolean | undefined
  readonly onTransitionStart?: NoInfer<Msg> | undefined
  readonly onTransitionEnd?: NoInfer<Msg> | undefined
  /** The element: `div` (default) or `span`. */
  readonly element?: "div" | "span" | undefined
  readonly variant?: string | undefined
  /** Starts the indicator over when it changes (Mantine's remount by `key`). */
  readonly generation?: number | undefined
  /** The parent and its content, given the indicator. */
  readonly view: (indicator: FloatingIndicatorParts<Msg>) => View.Content<Msg>
}

/** Mantine's `FloatingIndicator`, with the parent drawn by `view`. */
export const FloatingIndicator = <Msg>(h: Html.H<Msg>, options: FloatingIndicatorOptions<Msg>) => {
  const props = useProps("FloatingIndicator", null, options)
  return FloatingIndicatorState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      target: props.target,
      ...(props.displayAfterTransitionEnd === undefined
        ? {}
        : { displayAfterTransitionEnd: props.displayAfterTransitionEnd }),
      respectReducedMotion: props.theme.respectReducedMotion,
      ...(props.generation === undefined ? {} : { generation: props.generation })
    },
    onEmit: {
      StartedTransition: () => props.onTransitionStart,
      EndedTransition: () => props.onTransitionEnd
    },
    view: (state) => {
      const getStyles = createStyles<FloatingIndicatorSelector, typeof props>({
        name: "FloatingIndicator",
        classes: FloatingIndicatorClasses,
        props,
        varsResolver: (theme, p) => floatingIndicatorVars(theme, p, state.reducedMotion)
      })
      const styles = getStyles("root")
      const position = state.position
      const placed: Record<string, string> = position === null
        ? {}
        : {
          transform: `translateY(${position.top}px) translateX(${position.left}px)`,
          width: `${position.width}px`,
          height: `${position.height}px`,
          ...(state.instant ? { transitionDuration: "0ms" } : {})
        }
      const indicator = state.shown
        ? applyBox(
          state.indicator(props.element === "span" ? h.span : h.div),
          { ...styles, style: { ...styles.style, ...placed } },
          {
            variant: props.variant,
            theme: props.theme,
            box: props,
            mod: [{ initialized: state.initialized, hidden: state.hidden }, props.mod]
          }
        )
        : h.text("")
      return props.view({
        parent: (element) => state.parent(element as any) as typeof element,
        indicator,
        mounted: state.ready
      })
    }
  })
}
