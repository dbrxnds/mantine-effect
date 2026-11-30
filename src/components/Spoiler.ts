/**
 * Spoiler — Mantine `Spoiler` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Spoiler`. Same DOM
 * (`root > [control] content > div`), classes, data attributes and CSS
 * variables; the control is Mantine's `Anchor` rendered as a `<button>`.
 *
 * Mantine measures the content with `useElementSize` to decide whether the
 * control shows and to animate `max-height` to the content's height. That
 * measurement is DOM state the caller would never store, so it lives in a
 * small component, `SpoilerFrame`, whose Model holds the measured height
 * (a `ResizeObserver` mount, `MeasureSpoilerContent`). The caller owns
 * `expanded` and gets `onExpandedChange(expanded)` when the control is
 * clicked. The labels and the content go into the frame's slots, so their
 * handlers still send the caller's messages.
 *
 *   Spoiler(h, {
 *     expanded: model.more,
 *     onExpandedChange: (expanded) => Msg.ToggledMore({ expanded }),
 *     showLabel: "Show more",
 *     hideLabel: "Hide",
 *     children: h.p(longText)
 *   })
 *
 * The children are an option: the frame is a child component, so there's no
 * builder to return. Two Spoilers under one parent need a `key`.
 *
 * Declared divergences:
 * - `initialState`/`defaultExpanded` (uncontrolled) isn't ported: the caller
 *   owns `expanded` (default `false`).
 * - `controlRef` isn't ported (no refs).
 * - `showLabel`/`hideLabel` count as absent only when `null`/`undefined`
 *   (Mantine hides the control for a `null` label).
 * - The Styles API (`classNames`, `styles`, `attributes`, `vars`, theme
 *   overrides) is resolved by the view function and handed to the frame as
 *   data; the frame re-renders with each new set.
 */
import { Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Queue, Schema, Stream } from "effect"
import { AnchorClasses, SpoilerClasses, TextClasses } from "../core/classes.ts"
import {
  type BoxProps,
  createStyles,
  cx,
  getBoxMod,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { parseStyleProps } from "../core/styleProps.ts"
import { rem } from "../core/units.ts"

export type SpoilerSelector = "root" | "content" | "control"

export interface SpoilerOptions<Msg> extends BoxProps, StylesApiProps<SpoilerSelector>, ThemeProps {
  /** Whether the content shows in full. The caller owns it. Default `false`. */
  readonly expanded?: boolean | undefined
  /** Maps the state the control asks for to the caller's message. */
  readonly onExpandedChange?: ((expanded: boolean) => Msg | undefined) | undefined
  /** Height in px above which the content is cut and the control shows. Default 100. */
  readonly maxHeight?: number | undefined
  /** The control's label while collapsed. */
  readonly showLabel?: View.Input<Msg> | undefined
  /** The control's label while expanded. */
  readonly hideLabel?: View.Input<Msg> | undefined
  /** `max-height` transition, in ms. */
  readonly transitionDuration?: number | undefined
  readonly children?: View.Input<Msg> | undefined
  readonly id?: string | undefined
  /** Names this child among its parent's `Spoiler`s. */
  readonly key?: string | undefined
}

const defaultProps: Partial<SpoilerOptions<unknown>> = { maxHeight: 100 }

/** Reports the content's height, as Mantine's `useElementSize`, for as long as it's in the page. */
export const MeasureSpoilerContent = Mount.makeStream(
  "MeasureSpoilerContent",
  {},
  (node: HTMLElement) =>
    Stream.callback<number>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const observer = new ResizeObserver((entries) => {
            const entry = entries[0]
            if (entry !== undefined) Queue.offerUnsafe(queue, entry.contentRect.height)
          })
          observer.observe(node)
          return observer
        }),
        (observer) => Effect.sync(() => observer.disconnect())
      )
    )
)

const Element = Schema.Struct({
  className: Schema.String,
  style: Schema.Record(Schema.String, Schema.String),
  attributes: Schema.Record(Schema.String, Schema.String)
})

export const SpoilerFrameProps = Schema.Struct({
  expanded: Schema.Boolean,
  maxHeight: Schema.Number,
  id: Schema.String,
  withShowLabel: Schema.Boolean,
  withHideLabel: Schema.Boolean,
  root: Element,
  control: Element,
  content: Element
})

export const SpoilerFrameModel = Schema.Struct({ height: Schema.Number })

export const SpoilerFrameMessage = UiSchema.TaggedEnum({
  MeasuredContent: { height: Schema.Number },
  ClickedControl: {}
})

export const SpoilerFrameEvents = UiSchema.TaggedEnum({
  Toggled: { expanded: Schema.Boolean }
})

/** The frame: the measured part of the Spoiler. Use `Spoiler`, which resolves its props. */
export const SpoilerFrame = Html.component({
  name: "Spoiler",
  props: SpoilerFrameProps,
  model: SpoilerFrameModel,
  message: SpoilerFrameMessage,
  events: SpoilerFrameEvents,
  slots: ["showLabel", "hideLabel", "content"],
  restore: false
}).make({
  init: () => ({ height: 0 }),
  update: {
    MeasuredContent: ($, { height }) => $.evolve({ height }),
    ClickedControl: ($) => $.emit(SpoilerFrameEvents.Toggled({ expanded: !$.props.expanded }))
  },
  view: (h, model) => {
    const props = h.props
    const show = props.expanded
    const withLabel = show ? props.withHideLabel : props.withShowLabel
    const spoiler = withLabel && props.maxHeight < model.height
    const regionId = `${props.id}-region`
    return h.div
      .class(props.root.className)
      .style(props.root.style as Html.Style)
      .attrs({ ...props.root.attributes, id: props.id, "data-has-spoiler": spoiler ? "true" : undefined })
      .children(
        spoiler &&
          h.button
            .class(props.control.className)
            .style(props.control.style as Html.Style)
            .attrs({
              ...props.control.attributes,
              type: "button",
              "aria-expanded": show ? "true" : "false",
              "aria-controls": regionId
            })
            .on("click", SpoilerFrameMessage.ClickedControl())
            .children(show ? h.slots.hideLabel : h.slots.showLabel),
        h.div
          .class(props.content.className)
          .style({
            ...props.content.style,
            maxHeight: !show ? rem(props.maxHeight) : model.height ? rem(model.height) : undefined
          } as Html.Style)
          .attrs({ ...props.content.attributes, "data-reduce-motion": "true", role: "region", id: regionId })
          .children(
            h.div
              .onMount(
                MeasureSpoilerContent().pipe(Mount.map((height) => SpoilerFrameMessage.MeasuredContent({ height })))
              )
              .children(h.slots.content)
          )
      )
  }
})

const definedAttributes = (record: Readonly<Record<string, string | undefined>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(record)) if (value !== undefined) out[key] = value
  return out
}

const element = (styles: ResolvedStyles, extra: Readonly<Record<string, string | undefined>> = {}) => ({
  className: styles.className,
  style: { ...styles.style },
  attributes: definedAttributes({ ...styles.attributes, ...extra })
})

export const spoilerVars = (_theme: unknown, props: Pick<SpoilerOptions<unknown>, "transitionDuration">) => ({
  root: {
    "--spoiler-transition-duration": props.transitionDuration !== undefined ? `${props.transitionDuration}ms` : undefined
  }
})

const present = (input: unknown): boolean => input !== undefined && input !== null

export const Spoiler = <Msg>(h: Html.H<Msg>, options: SpoilerOptions<Msg>) => {
  const props = useProps("Spoiler", defaultProps as Partial<SpoilerOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<SpoilerSelector, typeof props>({
    name: "Spoiler",
    classes: SpoilerClasses,
    props,
    varsResolver: spoilerVars
  })
  const id = props.id ?? h.id("mantine-Spoiler", props.key)
  // Box on the root: style props, visibility classes and `mod`, as `applyBox` would.
  const root = getStyles("root")
  const rootStyles: ResolvedStyles = {
    className: cx(
      root.className,
      props.lightHidden && "mantine-light-hidden",
      props.darkHidden && "mantine-dark-hidden",
      props.hiddenFrom && `mantine-hidden-from-${props.hiddenFrom}`,
      props.visibleFrom && `mantine-visible-from-${props.visibleFrom}`
    ),
    style: { ...root.style, ...(parseStyleProps(props, theme) as Record<string, string>) },
    attributes: { ...getBoxMod(props.mod), ...root.attributes }
  }
  // The control is Mantine's Anchor (component="button"): Text's root with Anchor's class.
  const control = getStyles("control")
  const anchor = createStyles<"root", ThemeProps & BoxProps>({
    name: ["Text", "Anchor"],
    classes: TextClasses,
    props: { theme, className: cx(AnchorClasses.root, control.className) }
  })("root", { focusable: true })
  return SpoilerFrame(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      expanded: props.expanded === true,
      maxHeight: props.maxHeight ?? 100,
      id,
      withShowLabel: present(props.showLabel),
      withHideLabel: present(props.hideLabel),
      root: element(rootStyles),
      control: element({ ...control, className: anchor.className }, { "data-underline": "hover" }),
      content: element(getStyles("content"))
    },
    onEmit: { Toggled: ({ expanded }) => props.onExpandedChange?.(expanded) },
    slots: {
      showLabel: props.showLabel,
      hideLabel: props.hideLabel,
      content: props.children
    }
  })
}
