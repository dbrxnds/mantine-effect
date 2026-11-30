/**
 * Collapse — Mantine `Collapse` (with `useCollapse` and
 * `useHorizontalCollapse` from `@mantine/hooks`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Collapse`. Same element, inline styles
 * and attributes in every state, so the port animates exactly as Mantine
 * does: at rest an open Collapse has no height of its own (its content is
 * never clipped), a closed one is `height: 0; overflow: hidden; display:
 * none`, and in between the height goes from and to the content's measured
 * `scrollHeight`, then settles back to `auto`.
 *
 * `useCollapse` keeps its styles and state in React state and drives them
 * with `requestAnimationFrame`, `scrollHeight` and `transitionend`. Here that
 * is `CollapseTransition`, a headless component:
 *
 * - the Model holds the state (`entered`, `exiting`, …), the inline styles
 *   `useCollapse` would hold and a run number, so results of a superseded run
 *   are ignored (Mantine's `transitionRef`);
 * - a Subscription keyed on `expanded` reports each change (Mantine's
 *   `useDidUpdate`);
 * - the `AnimateCollapse` mount on the element waits the animation frames,
 *   measures the content and listens for the size's `transitionend`, as the
 *   hook's `rAF` callbacks and `onTransitionEnd` do;
 * - `transitionDuration: null` derives the duration from the measured size
 *   (Mantine's `getAutoHeightDuration`);
 * - with `theme.respectReducedMotion`, a `prefers-reduced-motion` media query
 *   Subscription turns the duration to 0, as `useReducedMotion`;
 * - events `StartedTransition` and `EndedTransition` are Mantine's
 *   `onTransitionStart` and `onTransitionEnd`, sent as the caller's messages.
 *
 * The caller owns `expanded`:
 *
 *   Collapse(h, { expanded: model.open, children: h.p("Hidden text") })
 *
 * The children are an option: the transition is a child component, so there
 * is no builder to return. Two Collapses under one parent need a `key`.
 *
 * Declared divergences:
 * - `keepMountedMode: "activity"` (the default, React's `<Activity>`) keeps
 *   the closed content in the element, hidden by its `display: none`, as
 *   `"display-none"` does: Effect UI has no `<Activity>`, and dropping the
 *   content would lose its state. React leaves hidden `<Activity>` content out
 *   of server HTML; the port's server HTML has it. (Same as `Transition`.)
 * - `ref` isn't ported (rule 1).
 */
import { Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { applyBox, type BoxProps, createStyles, type ThemeProps, useProps } from "../core/styles.ts"

export type CollapseOrientation = "vertical" | "horizontal"

export interface CollapseOptions<Msg> extends BoxProps, ThemeProps {
  /** Whether the content shows. The caller owns it. */
  readonly expanded: boolean
  readonly children?: View.Input<Msg> | undefined
  /** In ms. Default 200. `null` derives it from the content's size; 0 renders without a transition. */
  readonly transitionDuration?: number | null | undefined
  /** Default `ease`. */
  readonly transitionTimingFunction?: string | undefined
  /** Fades the content as it opens and closes. Default `true`. */
  readonly animateOpacity?: boolean | undefined
  /** Animates the height (`vertical`, default) or the width. */
  readonly orientation?: CollapseOrientation | undefined
  /** Keeps the content in the page while closed. Default `true`. */
  readonly keepMounted?: boolean | undefined
  /** How kept content is hidden. Default `activity`; see the declared divergences. */
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  /** Sent when a transition starts (Mantine's `onTransitionStart`). */
  readonly onTransitionStart?: Msg | undefined
  /** Sent when a transition ends (Mantine's `onTransitionEnd`). */
  readonly onTransitionEnd?: Msg | undefined
  /** Extra attributes on the element (`role`, `aria-labelledby`, …), as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** Names this child among its parent's `Collapse`s. */
  readonly key?: string | undefined
  readonly id?: string | undefined
}

/** Mantine's `getAutoHeightDuration` (and `getAutoWidthDuration`). */
export const getAutoHeightDuration = (size: number | string | undefined): number => {
  if (!size || typeof size === "string") return 0
  const constant = size / 36
  return Math.round((4 + 15 * constant ** 0.25 + constant / 5) * 10)
}

const CssValues = Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Number]))
type CssValues = typeof CssValues.Type

export const CollapseState = Schema.Literals(["entered", "exited", "entering", "exiting"])
export type CollapseState = typeof CollapseState.Type

export const CollapseTransitionProps = Schema.Struct({
  expanded: Schema.Boolean,
  /** `null` derives the duration from the measured size. */
  transitionDuration: Schema.NullOr(Schema.Number),
  transitionTimingFunction: Schema.String,
  orientation: Schema.Literals(["vertical", "horizontal"]),
  respectReducedMotion: Schema.Boolean
})
export type CollapseTransitionProps = typeof CollapseTransitionProps.Type

export const CollapseTransitionModel = Schema.Struct({
  /** The `expanded` the Model last followed (useDidUpdate's previous value). */
  expanded: Schema.Boolean,
  state: CollapseState,
  /** `useCollapse`'s own styles, over the caller's. */
  styles: CssValues,
  run: Schema.Number,
  reducedMotion: Schema.Boolean
})
export type CollapseTransitionModel = typeof CollapseTransitionModel.Type

export const CollapseTransitionMessage = UiSchema.TaggedEnum({
  ChangedExpanded: { expanded: Schema.Boolean },
  /** An animation frame of `run` passed; `size` is the content's scroll size then. */
  PaintedFrame: { run: Schema.Number, frame: Schema.Literals([1, 2]), size: Schema.Number },
  /** The element's size transition ended; `size` is the content's scroll size then. */
  EndedSizeTransition: { size: Schema.Number },
  ChangedReducedMotion: { reduce: Schema.Boolean }
})
export type CollapseTransitionMessage = typeof CollapseTransitionMessage.Type

export const CollapseTransitionEvents = UiSchema.TaggedEnum({
  StartedTransition: {},
  EndedTransition: {}
})
export type CollapseTransitionEvents = typeof CollapseTransitionEvents.Type

const sizeProperty = (orientation: CollapseOrientation) => orientation === "horizontal" ? "width" : "height"

const collapsedStyles = (orientation: CollapseOrientation): CssValues => ({
  [sizeProperty(orientation)]: 0,
  overflow: "hidden",
  display: "none"
})

const isMeasured = (size: number): boolean => size > 0

const isElement = (node: unknown): node is HTMLElement =>
  typeof node === "object" && node !== null && (node as { nodeType?: unknown }).nodeType === 1

/**
 * The element's side of `useCollapse`: after each change of `run`, the two
 * animation frames (with the content's scroll size in each), and every
 * `transitionend` of the size on the element itself.
 */
export const AnimateCollapse = Mount.makeStream(
  "AnimateCollapse",
  { args: { run: Schema.Number, orientation: Schema.Literals(["vertical", "horizontal"]) } },
  (target: unknown, initial, changes) =>
    Stream.callback<CollapseTransitionMessage>((queue) =>
      Effect.gen(function*() {
        if (!isElement(target)) return
        const node = target
        const view = node.ownerDocument.defaultView
        let args = initial
        const measure = () => args.orientation === "horizontal" ? node.scrollWidth : node.scrollHeight
        const frames = new Set<number>()
        const frame = (f: () => void) => {
          if (view === null) return
          const id = view.requestAnimationFrame(() => {
            frames.delete(id)
            f()
          })
          frames.add(id)
        }
        const onTransitionEnd = (event: TransitionEvent) => {
          if (event.target !== node || event.propertyName !== sizeProperty(args.orientation)) return
          Queue.offerUnsafe(queue, CollapseTransitionMessage.EndedSizeTransition({ size: measure() }))
        }
        yield* Effect.acquireRelease(
          Effect.sync(() => node.addEventListener("transitionend", onTransitionEnd)),
          () =>
            Effect.sync(() => {
              node.removeEventListener("transitionend", onTransitionEnd)
              for (const id of frames) view?.cancelAnimationFrame(id)
            })
        )
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            const started = next.run !== args.run
            args = next
            if (!started) return
            const run = next.run
            frame(() => {
              Queue.offerUnsafe(queue, CollapseTransitionMessage.PaintedFrame({ run, frame: 1, size: measure() }))
              frame(() => {
                Queue.offerUnsafe(queue, CollapseTransitionMessage.PaintedFrame({ run, frame: 2, size: measure() }))
              })
            })
          })).pipe(Effect.forkScoped)
      })
    )
)

/** The duration `useCollapse` gets: 0 under reduced motion when the theme respects it. */
const durationOf = (props: CollapseTransitionProps, model: CollapseTransitionModel): number | null =>
  props.respectReducedMotion && model.reducedMotion ? 0 : props.transitionDuration

const transitionFor = (props: CollapseTransitionProps, model: CollapseTransitionModel, size: number): CssValues => {
  const duration = durationOf(props, model) ?? getAutoHeightDuration(size)
  const timing = props.transitionTimingFunction
  return { transition: `${sizeProperty(props.orientation)} ${duration}ms ${timing}, opacity ${duration}ms ${timing}` }
}

/**
 * `useCollapse`'s state machine. `Collapse` draws it; Accordion and NavLink
 * use it through `Collapse`.
 */
export const CollapseTransition = Html.component({
  name: "CollapseTransition",
  props: CollapseTransitionProps,
  model: CollapseTransitionModel,
  message: CollapseTransitionMessage,
  events: CollapseTransitionEvents,
  restore: false
}).make({
  init: ({ props }) => ({
    expanded: props.expanded,
    state: props.expanded ? "entered" : "exited",
    styles: props.expanded ? {} : collapsedStyles(props.orientation),
    run: 0,
    reducedMotion: false
  }),
  update: ($, message) => {
    const size = sizeProperty($.props.orientation)
    const collapsed = collapsedStyles($.props.orientation)
    return CollapseTransitionMessage.match(message, {
      ChangedExpanded: ({ expanded }) => {
        // useDidUpdate: only a change starts a transition.
        if (expanded === $.model.expanded) return $.model
        const step = $.evolve({ expanded, run: $.model.run + 1 })
        return durationOf($.props, $.model) !== 0 ? step.emit(CollapseTransitionEvents.StartedTransition()) : step
      },
      PaintedFrame: ({ frame, run, size: measured }) => {
        if (run !== $.model.run) return $.model
        if ($.model.expanded) {
          if (frame === 1) {
            return $.evolve({
              state: "entering",
              styles: (styles) => ({ ...styles, willChange: size, display: "block", overflow: "hidden" })
            })
          }
          if (!isMeasured(measured)) {
            return $.evolve({ styles: {}, state: "entered" }).emit(CollapseTransitionEvents.EndedTransition())
          }
          return $.evolve({
            styles: (styles) => ({ ...styles, ...transitionFor($.props, $.model, measured), [size]: measured })
          })
        }
        if (frame === 1) {
          if (!isMeasured(measured)) {
            return $.evolve({ styles: collapsed, state: "exited" }).emit(CollapseTransitionEvents.EndedTransition())
          }
          return $.evolve({
            state: "exiting",
            styles: (styles) => ({
              ...styles,
              ...transitionFor($.props, $.model, measured),
              willChange: size,
              [size]: measured
            })
          })
        }
        // The first frame found nothing to animate and already settled.
        if ($.model.state !== "exiting") return $.model
        return $.evolve({ styles: (styles) => ({ ...styles, [size]: 0, overflow: "hidden" }) })
      },
      EndedSizeTransition: ({ size: measured }) => {
        if ($.props.expanded) {
          return $.evolve({
            styles: (styles) => measured === styles[size] ? {} : { ...styles, [size]: measured },
            state: "entered"
          }).emit(CollapseTransitionEvents.EndedTransition())
        }
        return $.model.styles[size] === 0
          ? $.evolve({ styles: collapsed, state: "exited" }).emit(CollapseTransitionEvents.EndedTransition())
          : $.model
      },
      ChangedReducedMotion: ({ reduce }) => $.evolve({ reducedMotion: reduce })
    })
  },
  subscriptions: ({ props }) => [
    Subscription.make(
      "expanded",
      props.expanded,
      (expanded: boolean) => Stream.make(CollapseTransitionMessage.ChangedExpanded({ expanded }))
    ),
    props.respectReducedMotion &&
    HtmlSubscription.onMediaQuery(
      "(prefers-reduced-motion: reduce)",
      (reduce) => CollapseTransitionMessage.ChangedReducedMotion({ reduce })
    )
  ],
  parts: (p, model) => ({
    state: model.state,
    /** The duration in effect: 0 renders without the collapse's styles. */
    duration: durationOf(p.props, model),
    /**
     * `useCollapse`'s styles, as inline CSS. A function: a record value among
     * the parts would type the component's requirements as `unknown`.
     */
    styles: () => toStyle(model.styles),
    /** The collapsing element: measures it and hears its `transitionend`. */
    element: p.part("div", (b) =>
      b.onMount(AnimateCollapse({ run: model.run, orientation: p.props.orientation }))
    )
  })
})

const UNITLESS = new Set(["opacity"])

/** React's style values: numbers get `px`, except 0 and unitless properties. */
const toStyle = (values: Readonly<Record<string, string | number>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(values)) {
    out[key] = typeof value === "number" && value !== 0 && !UNITLESS.has(key) ? `${value}px` : String(value)
  }
  return out
}

const defaultProps: Partial<CollapseOptions<unknown>> = {
  transitionDuration: 200,
  transitionTimingFunction: "ease",
  animateOpacity: true,
  orientation: "vertical",
  keepMounted: true,
  keepMountedMode: "activity"
}

const definedStyle = (style: Readonly<Record<string, string | undefined>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(style)) if (value !== undefined) out[key] = value
  return out
}

export const Collapse = <Msg>(h: Html.H<Msg>, options: CollapseOptions<Msg>) => {
  const props = useProps("Collapse", defaultProps as Partial<CollapseOptions<Msg>>, options)
  const { theme, expanded } = props
  const keepMounted = props.keepMounted === true
  // Collapse is a Box with no classes of its own: className, style and style props.
  const resolved = createStyles<"root", typeof props>({ name: "", classes: {}, props })("root", {
    withStaticClass: false
  })
  const element = (style: Readonly<Record<string, string>>, attrs: Readonly<Record<string, string | undefined>>) =>
    applyBox(h.div, { ...resolved, style: definedStyle(style) }, {
      mod: props.mod,
      box: props,
      theme,
      attrs: { ...props.attrs, id: props.id, ...attrs }
    })
  const transitionDuration = props.transitionDuration === undefined ? 200 : props.transitionDuration
  const timing = props.transitionTimingFunction ?? "ease"
  return CollapseTransition(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      expanded,
      transitionDuration,
      transitionTimingFunction: timing,
      orientation: props.orientation ?? "vertical",
      respectReducedMotion: theme.respectReducedMotion
    },
    onEmit: {
      StartedTransition: () => props.onTransitionStart,
      EndedTransition: () => props.onTransitionEnd
    },
    view: (collapse) => {
      // Without a transition Mantine renders the bare Box: hidden when kept, or nothing.
      if (collapse.duration === 0) {
        if (keepMounted) {
          return element({ ...resolved.style, ...(expanded ? {} : { display: "none" }) }, {}).children(props.children)
        }
        return expanded ? element(resolved.style, {}).children(props.children) : h.text("")
      }
      const exited = collapse.state === "exited"
      const animateOpacity = props.animateOpacity !== false
      const style = {
        boxSizing: "border-box",
        opacity: expanded || !animateOpacity ? "1" : "0",
        transition: animateOpacity ? `opacity ${collapse.duration}ms ${timing}` : "none",
        ...resolved.style,
        ...(keepMounted && exited ? { display: "none" } : {}),
        ...collapse.styles()
      }
      const el = element(style, {
        "aria-hidden": expanded ? "false" : "true",
        inert: expanded ? undefined : ""
      })
      // A part's mount types its requirements loosely: the element's are its own.
      return (collapse.element(el) as typeof el).children(!keepMounted && exited ? null : props.children)
    }
  })
}
