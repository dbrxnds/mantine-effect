/**
 * Scroller — Mantine `Scroller` on Effect UI: a horizontal strip that
 * scrolls with start/end controls and by dragging.
 *
 * Upstream: `@mantine/core/components/Scroller` with `@mantine/hooks`'
 * `useScroller`. Same DOM (`root > control[data-position=start] +
 * container[role=presentation] > content + control[data-position=end]`, the
 * controls being Mantine's `UnstyledButton` with an `AccordionChevron`),
 * classes, data attributes and CSS variables (`--scroller-control-size`,
 * `--scroller-background-color`).
 *
 * `useScroller` keeps whether the strip can scroll toward either end in React
 * state, measured on every scroll and resize. Here it's the Model of a small
 * component, `ScrollerFrame`, fed by `TrackScroller`, a stream mount on the
 * container that reports `{ canScrollStart, canScrollEnd }` (reading the
 * container's CSS `direction`, as Mantine) and runs Mantine's mouse drag
 * (grab cursor, `user-select: none`, and the click a drag ends with is
 * swallowed). A control's click scrolls the container by `scrollAmount`,
 * smoothly, with the `ScrollScrollerContainer` Command.
 *
 *   Scroller(h, { scrollAmount: 150, children: Group(h, { wrap: "nowrap" }).children(badges) })
 *
 * The content is the `children` option, in the frame's slot (as are the
 * control icons), so its handlers still send the caller's messages. Two
 * Scrollers under one parent need a `key`. `startControlProps` and
 * `endControlProps` take `className`, `style` and `attributes` (they replace
 * the control's own, as Mantine's spread does) and `onPress`, a message that
 * replaces the control's scrolling, as an `onClick` there does in Mantine.
 *
 * Declared divergences:
 * - `ref` isn't ported (no refs; State ownership).
 */
import { Command, Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as Renderer from "@effect/ui/Renderer"
import { Effect, Option, Queue, Schema, Stream } from "effect"
import { getThemeColor } from "../core/color.ts"
import { ScrollerClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  type BoxProps,
  createStyles,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"
import { AccordionChevron } from "./Accordion.ts"
import { boxElementData } from "./ScrollArea.ts"
import { unstyledButtonStyles } from "./UnstyledButton.ts"

export type ScrollerSelector = "root" | "container" | "content" | "chevron" | "control"

/** What `startControlProps`/`endControlProps` set on a control. */
export interface ScrollerControlProps<Msg> {
  /** Replaces the control's class (UnstyledButton's own classes stay). */
  readonly className?: string | undefined
  /** Replaces the control's style. */
  readonly style?: Html.Style | undefined
  /** Written over the control's attributes (`aria-label`, `tabindex`…). */
  readonly attributes?: Readonly<Record<string, string | undefined>> | undefined
  /** Sent on a click instead of scrolling. */
  readonly onPress?: NoInfer<Msg> | undefined
}

export interface ScrollerOptions<Msg> extends BoxProps, StylesApiProps<ScrollerSelector>, ThemeProps {
  /** Pixels a control scrolls by. Defaults to 200. */
  readonly scrollAmount?: number | undefined
  /** Width of the controls; numbers are px. Mantine's CSS defaults to 60px. */
  readonly controlSize?: number | string | undefined
  /** Theme color or CSS color of the controls' edge fade. */
  readonly edgeGradientColor?: string | undefined
  readonly startControlProps?: ScrollerControlProps<Msg> | undefined
  readonly endControlProps?: ScrollerControlProps<Msg> | undefined
  /** Replaces the start control's chevron. */
  readonly startControlIcon?: View.Input<Msg> | undefined
  /** Replaces the end control's chevron. */
  readonly endControlIcon?: View.Input<Msg> | undefined
  /** Shows the start control even when the strip can't scroll toward the start. */
  readonly showStartControl?: boolean | undefined
  /** Shows the end control even when the strip can't scroll toward the end. */
  readonly showEndControl?: boolean | undefined
  /** Drag with the mouse to scroll. Defaults to `true`. */
  readonly draggable?: boolean | undefined
  readonly variant?: string | undefined
  readonly children?: View.Input<Msg> | undefined
  /** Names this child among its parent's Scrollers. */
  readonly key?: string | undefined
}

export const ScrollState = Schema.Struct({ canScrollStart: Schema.Boolean, canScrollEnd: Schema.Boolean })
export type ScrollState = typeof ScrollState.Type

/** `useScroller`'s scroll state, in either direction. */
export const getScrollState = (
  container: { readonly scrollLeft: number; readonly scrollWidth: number; readonly clientWidth: number },
  rtl: boolean
): ScrollState => {
  const { clientWidth, scrollLeft, scrollWidth } = container
  return rtl
    ? { canScrollStart: scrollLeft < -1, canScrollEnd: scrollLeft > -(scrollWidth - clientWidth) + 1 }
    : { canScrollStart: scrollLeft > 1, canScrollEnd: scrollLeft < scrollWidth - clientWidth - 1 }
}

/**
 * The container's DOM work: reports the scroll state on every scroll and
 * resize (of the container or its content), and runs the mouse drag while
 * `draggable`, as `useScroller`'s handlers.
 */
export const TrackScroller = Mount.makeStream(
  "TrackScroller",
  { args: { draggable: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<ScrollState>((queue) =>
      Effect.gen(function*() {
        let draggable = args.draggable
        let dragging = false
        let dragged = false
        let startX = 0
        let scrollLeftStart = 0
        let removeSuppressor: (() => void) | null = null
        const report = () => {
          Queue.offerUnsafe(queue, getScrollState(node, getComputedStyle(node).direction === "rtl"))
        }
        const onMouseDown = (event: MouseEvent) => {
          removeSuppressor?.()
          if (!draggable) return
          dragging = true
          dragged = false
          startX = event.pageX - node.offsetLeft
          scrollLeftStart = node.scrollLeft
          node.style.cursor = "grabbing"
          node.style.userSelect = "none"
        }
        const onMouseMove = (event: MouseEvent) => {
          if (!dragging) return
          event.preventDefault()
          const walk = event.pageX - node.offsetLeft - startX
          if (Math.abs(walk) > 5) dragged = true
          node.scrollLeft = scrollLeftStart - walk
        }
        const onMouseUp = () => {
          const wasDragged = dragged
          dragging = false
          dragged = false
          node.style.cursor = ""
          node.style.userSelect = ""
          if (!wasDragged) return
          removeSuppressor?.()
          const suppress = (event: MouseEvent) => {
            event.stopPropagation()
            event.preventDefault()
            remove()
          }
          const remove = () => {
            node.removeEventListener("click", suppress, true)
            removeSuppressor = null
          }
          node.addEventListener("click", suppress, true)
          removeSuppressor = remove
        }
        const onMouseLeave = () => {
          if (dragging) onMouseUp()
        }
        const observer = new ResizeObserver(report)
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("scroll", report)
            node.addEventListener("mousedown", onMouseDown)
            node.addEventListener("mousemove", onMouseMove)
            node.addEventListener("mouseup", onMouseUp)
            node.addEventListener("mouseleave", onMouseLeave)
            observer.observe(node)
            if (node.firstElementChild) observer.observe(node.firstElementChild)
            report()
          }),
          () =>
            Effect.sync(() => {
              removeSuppressor?.()
              observer.disconnect()
              node.removeEventListener("scroll", report)
              node.removeEventListener("mousedown", onMouseDown)
              node.removeEventListener("mousemove", onMouseMove)
              node.removeEventListener("mouseup", onMouseUp)
              node.removeEventListener("mouseleave", onMouseLeave)
            })
        )
        yield* Stream.runForEach(changes, (next) => Effect.sync(() => (draggable = next.draggable)))
      })
    )
)

const ContainerRef = Html.ref("Scroller.container", "div")

const Position = Schema.Literals(["start", "end"])

/** `useScroller`'s `scroll(direction)`: a smooth `scrollBy`, mirrored in RTL. */
export const ScrollScrollerContainer = Command.make(
  "ScrollScrollerContainer",
  { args: { ref: Renderer.Ref, position: Position, amount: Schema.Number } },
  ({ amount, position, ref }) =>
    Effect.map(Renderer.Refs.use((refs) => refs.lookup(ref)), (element) => {
      if (Option.isNone(element)) return
      const node = element.value as HTMLElement
      const rtl = getComputedStyle(node).direction === "rtl"
      const scrollBy = position === "end" ? amount : -amount
      node.scrollBy({ left: rtl ? -scrollBy : scrollBy, behavior: "smooth" })
    })
)

const Element = Schema.Struct({
  className: Schema.String,
  style: Schema.Record(Schema.String, Schema.String),
  attributes: Schema.Record(Schema.String, Schema.String)
})
type Element = typeof Element.Type

const Control = Schema.Struct({
  element: Element,
  /** The caller handles the press (`onPress`), so the control doesn't scroll. */
  pressed: Schema.Boolean,
  /** The caller's icon is in the slot. */
  icon: Schema.Boolean,
  /** Shown whatever the scroll state. */
  show: Schema.Boolean
})

export const ScrollerFrameProps = Schema.Struct({
  scrollAmount: Schema.Number,
  draggable: Schema.Boolean,
  root: Element,
  container: Element,
  content: Element,
  chevron: Element,
  start: Control,
  end: Control
})
export type ScrollerFrameProps = typeof ScrollerFrameProps.Type

export const ScrollerFrameMessage = UiSchema.TaggedEnum({
  MeasuredContainer: { canScrollStart: Schema.Boolean, canScrollEnd: Schema.Boolean },
  ClickedControl: { position: Position }
})

export const ScrollerFrameEvents = UiSchema.TaggedEnum({
  PressedControl: { position: Position }
})

export const ScrollerFrame = Html.component({
  name: "Scroller",
  props: ScrollerFrameProps,
  model: ScrollState,
  message: ScrollerFrameMessage,
  events: ScrollerFrameEvents,
  slots: ["content", "startIcon", "endIcon"],
  restore: false
}).make({
  init: () => ({ canScrollStart: false, canScrollEnd: false }),
  update: {
    MeasuredContainer: ($, { canScrollEnd, canScrollStart }) => $.evolve({ canScrollStart, canScrollEnd }),
    ClickedControl: ($, { position }) =>
      $.props[position].pressed
        ? $.emit(ScrollerFrameEvents.PressedControl({ position }))
        : $.run(
          ScrollScrollerContainer.make({ ref: ContainerRef, position, amount: $.props.scrollAmount }).pipe(
            Command.asNoop
          )
        )
  },
  view: (h, model) => {
    const props = h.props
    const chevron = () =>
      AccordionChevron(h).class(props.chevron.className).attrs(props.chevron.attributes).style({
        ...props.chevron.style,
        width: rem(16),
        height: rem(16),
        display: "block"
      } as Html.Style)
    const control = (position: "start" | "end") => {
      const config = props[position]
      const show = config.show || (position === "start" ? model.canScrollStart : model.canScrollEnd)
      return h.button
        .class(config.element.className)
        .style(config.element.style as Html.Style)
        .attrs({
          type: "button",
          "data-position": position,
          "data-hidden": show ? undefined : "true",
          "aria-label": position === "start" ? "Scroll left" : "Scroll right",
          tabindex: show ? "0" : "-1",
          ...config.element.attributes
        })
        .on("click", ScrollerFrameMessage.ClickedControl({ position }))
        .children(
          config.icon ? (position === "start" ? h.slots.startIcon : h.slots.endIcon) : chevron()
        )
    }
    return h.div
      .class(props.root.className)
      .style(props.root.style as Html.Style)
      .attrs(props.root.attributes)
      .children(
        control("start"),
        h.div
          .ref(ContainerRef)
          .class(props.container.className)
          .style(props.container.style as Html.Style)
          .attrs({
            ...props.container.attributes,
            role: "presentation",
            "data-draggable": props.draggable ? "true" : undefined
          })
          .onMount(
            TrackScroller({ draggable: props.draggable }).pipe(
              Mount.map((state: ScrollState) => ScrollerFrameMessage.MeasuredContainer(state))
            )
          )
          .children(
            h.div.class(props.content.className).style(props.content.style as Html.Style).attrs(
              props.content.attributes
            ).children(h.slots.content)
          ),
        control("end")
      )
  }
})

const definedRecord = (record: Readonly<Record<string, unknown>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined && value !== null && value !== false) out[key] = String(value)
  }
  return out
}

const elementData = (styles: ResolvedStyles): Element => ({
  className: styles.className,
  style: definedRecord(styles.style),
  attributes: definedRecord(styles.attributes)
})

export const scrollerVars = (
  theme: MantineTheme,
  { controlSize, edgeGradientColor }: Pick<ScrollerOptions<unknown>, "controlSize" | "edgeGradientColor">
) => ({
  root: {
    "--scroller-control-size": rem(controlSize),
    "--scroller-background-color": edgeGradientColor ? getThemeColor(edgeGradientColor, theme) : undefined
  }
})

const defaultProps: Partial<ScrollerOptions<unknown>> = { scrollAmount: 200, draggable: true }

const present = (input: unknown) => input !== undefined && input !== null && input !== false && input !== ""

/**
 * Mantine's `Scroller`. Returns the frame: the content is the `children`
 * option. Two under one parent need a `key`.
 */
export const Scroller = <Msg>(h: Html.H<Msg>, options: ScrollerOptions<Msg> = {}) => {
  const props = useProps("Scroller", defaultProps as Partial<ScrollerOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<ScrollerSelector, typeof props>({
    name: "Scroller",
    classes: ScrollerClasses,
    props,
    varsResolver: scrollerVars
  })
  const controlStyles = getStyles("control")
  const control = (overrides: ScrollerControlProps<Msg> | undefined, icon: unknown, show: boolean | undefined) => ({
    element: elementData(unstyledButtonStyles({
      className: overrides?.className ?? controlStyles.className,
      style: overrides?.style === undefined ? controlStyles.style : definedRecord(overrides.style),
      attributes: { ...controlStyles.attributes, ...definedRecord(overrides?.attributes ?? {}) }
    }, { theme })),
    pressed: overrides?.onPress !== undefined,
    icon: present(icon),
    show: show === true
  })
  return ScrollerFrame(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      scrollAmount: props.scrollAmount ?? 200,
      draggable: props.draggable === true,
      root: boxElementData(getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme }),
      container: elementData(getStyles("container")),
      content: elementData(getStyles("content")),
      chevron: elementData(getStyles("chevron")),
      start: control(props.startControlProps, props.startControlIcon, props.showStartControl),
      end: control(props.endControlProps, props.endControlIcon, props.showEndControl)
    },
    onEmit: {
      PressedControl: ({ position }) =>
        position === "start" ? props.startControlProps?.onPress : props.endControlProps?.onPress
    },
    slots: {
      content: props.children,
      startIcon: props.startControlIcon,
      endIcon: props.endControlIcon
    }
  })
}
