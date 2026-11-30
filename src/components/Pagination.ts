/**
 * Pagination — Mantine `Pagination` (Root, Items, Control, Dots, Label and
 * the First/Previous/Next/Last edges) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Pagination` and `usePagination` from
 * `@mantine/hooks`. Same DOM (`root > Group > [first] [previous] items
 * [next] [last]`, with `layout: "responsive"` the items in their own group
 * and a label), classes, data attributes, icons and CSS variables, so
 * Mantine's CSS styles it unchanged. `paginationRange` is `usePagination`'s
 * range algorithm, line by line.
 *
 * The caller owns the page. Every control asks for a page clamped to
 * `startValue…total`, as `usePagination`'s `setPage` does, with `onChange`;
 * the edges first send `onNextPage`, `onPreviousPage`, `onFirstPage` or
 * `onLastPage`, as Mantine's `createEventHandler`. One click sending two
 * messages goes through a small headless component, `PaginationControls`,
 * whose events map to them, so two Paginations under one parent need a `key`.
 *
 *   Pagination(h, { total: 20, value: model.page, onChange: (page) => Msg.ChangedPage({ page }) })
 *
 * Declared divergences:
 * - `getItemProps`/`getControlProps` return the Effect UI form of the props
 *   Mantine spreads on the control (rule 2): `component`, `className`,
 *   `style`, `mod`, `attrs` (DOM attributes such as `aria-label` or `href`)
 *   and, for items, `children`.
 */
import { UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { PaginationClasses, UnstyledButtonClasses } from "../core/classes.ts"
import { Group } from "./Group.ts"
import { type PolymorphicComponent, unstyledButtonRoot } from "./UnstyledButton.ts"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type Mod,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  getFontSize,
  getRadius,
  getSize,
  type MantineRadius,
  type MantineSize,
  type MantineSpacing
} from "../core/units.ts"

export const DOTS = "dots" as const

export type PaginationRangeItem = number | typeof DOTS

const range = (start: number, end: number): Array<number> => {
  const length = end - start + 1
  return Array.from({ length: Math.max(length, 0) }, (_, index) => index + start)
}

/** `usePagination`'s bounds: the first and last page, from `startValue` and `total`. */
const bounds = (total: number, startValue: number | undefined) => {
  const start = Math.max(Math.trunc(startValue ?? 1), 1)
  const end = Math.max(Math.trunc(total), start)
  return { start, end }
}

/** `usePagination`'s `range`, from `@mantine/hooks`. */
export const paginationRange = (options: {
  readonly total: number
  readonly page: number
  readonly siblings?: number | undefined
  readonly boundaries?: number | undefined
  readonly startValue?: number | undefined
}): Array<PaginationRangeItem> => {
  const siblings = options.siblings ?? 1
  const boundaries = options.boundaries ?? 1
  const { end, start } = bounds(options.total, options.startValue)
  const total = end - start + 1
  const activePage = options.page
  if (siblings * 2 + 3 + boundaries * 2 >= total) return range(start, end)
  const leftSiblingIndex = Math.max(activePage - siblings, start + boundaries - 1)
  const rightSiblingIndex = Math.min(activePage + siblings, end - boundaries)
  const shouldShowLeftDots = leftSiblingIndex > start + boundaries + 1
  const shouldShowRightDots = rightSiblingIndex < end - (boundaries + 1)
  if (!shouldShowLeftDots && shouldShowRightDots) {
    const leftItemCount = siblings * 2 + boundaries + 2
    return [...range(start, start + leftItemCount - 1), DOTS, ...range(end - (boundaries - 1), end)]
  }
  if (shouldShowLeftDots && !shouldShowRightDots) {
    const rightItemCount = boundaries + 1 + 2 * siblings
    return [...range(start, start + boundaries - 1), DOTS, ...range(end - rightItemCount, end)]
  }
  return [
    ...range(start, start + boundaries - 1),
    DOTS,
    ...range(leftSiblingIndex, rightSiblingIndex),
    DOTS,
    ...range(end - boundaries + 1, end)
  ]
}

/** `usePagination`'s `setPage`: the page a request lands on. */
export const clampPage = (page: number, total: number, startValue?: number): number => {
  const { end, start } = bounds(total, startValue)
  return page < start ? start : page > end ? end : page
}

export type PaginationSelector = "root" | "control" | "dots" | "items" | "label"

export type PaginationControlKind = "first" | "previous" | "next" | "last"

/** What `getItemProps`/`getControlProps` may set on a control. */
export interface PaginationControlProps<Msg> {
  /** The control's element: a tag name or a builder (a link with its `href`), as Mantine's `component`. */
  readonly component?: PolymorphicComponent<Msg> | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
  /** DOM attributes, such as `aria-label`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** An item's content in place of its page number (items only). */
  readonly children?: View.Input<Msg> | undefined
}

/** What Mantine passes an icon component: its class and size. */
export interface PaginationIconProps {
  readonly className?: string | undefined
  readonly style: Html.Style
}

/** An icon: Mantine's icon component, a function of the class and size it's given. */
export type PaginationIconComponent<Msg> = (props: PaginationIconProps) => View.Input<Msg>

export interface PaginationOptions<Msg> extends BoxProps, StylesApiProps<PaginationSelector>, ThemeProps {
  /** Number of pages. Nothing renders when it's 0 or less. */
  readonly total: number
  /** The active page. The caller owns it. Default `startValue`. */
  readonly value?: number | undefined
  /** The first page's number. Default 1. */
  readonly startValue?: number | undefined
  /** Maps the page a control asks for to the caller's message. */
  readonly onChange?: ((page: number) => NoInfer<Msg> | undefined) | undefined
  /** Sent by the next control, before `onChange`. */
  readonly onNextPage?: Msg | undefined
  /** Sent by the previous control, before `onChange`. */
  readonly onPreviousPage?: Msg | undefined
  /** Sent by the first control, before `onChange`. */
  readonly onFirstPage?: Msg | undefined
  /** Sent by the last control, before `onChange`. */
  readonly onLastPage?: Msg | undefined
  readonly disabled?: boolean | undefined
  /** Pages on each side of the active one. Default 1. */
  readonly siblings?: number | undefined
  /** Pages at each end. Default 1. */
  readonly boundaries?: number | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Active item color: theme color key or any CSS color. */
  readonly color?: string | undefined
  readonly autoContrast?: boolean | undefined
  /** Gap between controls. Default 8. */
  readonly gap?: MantineSpacing | undefined
  /** First and last page controls. */
  readonly withEdges?: boolean | undefined
  /** Previous and next controls. Default `true`. */
  readonly withControls?: boolean | undefined
  /** Page items. Default `true`. */
  readonly withPages?: boolean | undefined
  /** Renders nothing when `total` is 1. */
  readonly hideWithOnePage?: boolean | undefined
  /** `responsive` wraps the items in their own group and adds a label. */
  readonly layout?: "default" | "responsive" | undefined
  /** The label's text with `layout: "responsive"`. Default `Page {page} of {totalPages}`. */
  readonly formatLabel?: ((info: { readonly page: number; readonly totalPages: number }) => View.Input<Msg>) | undefined
  readonly getItemProps?: ((page: number) => PaginationControlProps<Msg>) | undefined
  readonly getControlProps?: ((control: PaginationControlKind) => PaginationControlProps<Msg>) | undefined
  readonly nextIcon?: PaginationIconComponent<Msg> | undefined
  readonly previousIcon?: PaginationIconComponent<Msg> | undefined
  readonly firstIcon?: PaginationIconComponent<Msg> | undefined
  readonly lastIcon?: PaginationIconComponent<Msg> | undefined
  readonly dotsIcon?: PaginationIconComponent<Msg> | undefined
  /** Names this child among its parent's `Pagination`s. */
  readonly key?: string | undefined
}

const defaultProps: Partial<PaginationOptions<unknown>> = {
  withControls: true,
  withPages: true,
  siblings: 1,
  boundaries: 1,
  gap: 8
}

export const paginationVars = (
  theme: MantineTheme,
  props: Pick<PaginationOptions<unknown>, "size" | "radius" | "color" | "autoContrast">
) => ({
  root: {
    "--pagination-control-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--pagination-control-size": getSize(props.size, "pagination-control-size"),
    "--pagination-control-fz": getFontSize(props.size),
    "--pagination-active-bg": props.color ? getThemeColor(props.color, theme) : undefined,
    "--pagination-active-color": getAutoContrastValue(props.autoContrast, theme)
      ? getContrastColor({ color: props.color, theme, autoContrast: props.autoContrast })
      : undefined
  }
})

const ICON_PATHS = {
  next: "M8.781 8l-3.3-3.3.943-.943L10.667 8l-4.243 4.243-.943-.943 3.3-3.3z",
  previous: "M7.219 8l3.3 3.3-.943.943L5.333 8l4.243-4.243.943.943-3.3 3.3z",
  first:
    "M6.85355 3.85355C7.04882 3.65829 7.04882 3.34171 6.85355 3.14645C6.65829 2.95118 6.34171 2.95118 6.14645 3.14645L2.14645 7.14645C1.95118 7.34171 1.95118 7.65829 2.14645 7.85355L6.14645 11.8536C6.34171 12.0488 6.65829 12.0488 6.85355 11.8536C7.04882 11.6583 7.04882 11.3417 6.85355 11.1464L3.20711 7.5L6.85355 3.85355ZM12.8536 3.85355C13.0488 3.65829 13.0488 3.34171 12.8536 3.14645C12.6583 2.95118 12.3417 2.95118 12.1464 3.14645L8.14645 7.14645C7.95118 7.34171 7.95118 7.65829 8.14645 7.85355L12.1464 11.8536C12.3417 12.0488 12.6583 12.0488 12.8536 11.8536C13.0488 11.6583 13.0488 11.3417 12.8536 11.1464L9.20711 7.5L12.8536 3.85355Z",
  last:
    "M2.14645 11.1464C1.95118 11.3417 1.95118 11.6583 2.14645 11.8536C2.34171 12.0488 2.65829 12.0488 2.85355 11.8536L6.85355 7.85355C7.04882 7.65829 7.04882 7.34171 6.85355 7.14645L2.85355 3.14645C2.65829 2.95118 2.34171 2.95118 2.14645 3.14645C1.95118 3.34171 1.95118 3.65829 2.14645 3.85355L5.79289 7.5L2.14645 11.1464ZM8.14645 11.1464C7.95118 11.3417 7.95118 11.6583 8.14645 11.8536C8.34171 12.0488 8.65829 12.0488 8.85355 11.8536L12.8536 7.85355C13.0488 7.65829 13.0488 7.34171 12.8536 7.14645L8.85355 3.14645C8.65829 2.95118 8.34171 2.95118 8.14645 3.14645C7.95118 3.34171 7.95118 3.65829 8.14645 3.85355L11.7929 7.5L8.14645 11.1464Z",
  dots:
    "M2 8c0-.733.6-1.333 1.333-1.333.734 0 1.334.6 1.334 1.333s-.6 1.333-1.334 1.333C2.6 9.333 2 8.733 2 8zm9.333 0c0-.733.6-1.333 1.334-1.333C13.4 6.667 14 7.267 14 8s-.6 1.333-1.333 1.333c-.734 0-1.334-.6-1.334-1.333zM6.667 8c0-.733.6-1.333 1.333-1.333s1.333.6 1.333 1.333S8.733 9.333 8 9.333 6.667 8.733 6.667 8z"
} as const

const ICON_SIZE = {
  width: "calc(var(--pagination-control-size) / 1.8)",
  height: "calc(var(--pagination-control-size) / 1.8)"
} as Html.Style

/** Mantine's `PaginationIcon`s: a 16×16 `<svg>`, sized by its `style`. */
export const PaginationIcon = <Msg>(h: Html.H<Msg>, kind: keyof typeof ICON_PATHS, props: PaginationIconProps) => {
  const svg = h.svg
    .attrs({ viewBox: "0 0 16 16", xmlns: "http://www.w3.org/2000/svg" })
    .style({ ...ICON_SIZE, ...props.style })
  return (props.className === undefined ? svg : svg.class(props.className)).children(
    h.path.attrs({ d: ICON_PATHS[kind], fill: "currentColor" })
  )
}

export const PaginationControlsMessage = UiSchema.TaggedEnum({
  ClickedPage: { page: Schema.Number },
  ClickedEdge: { kind: Schema.Literals(["first", "previous", "next", "last"]) }
})

export const PaginationControlsEvents = UiSchema.TaggedEnum({
  RequestedPage: { page: Schema.Number },
  PressedFirst: {},
  PressedPrevious: {},
  PressedNext: {},
  PressedLast: {}
})

/**
 * Pagination's controls: an item asks for its page, an edge reports itself
 * and then asks for its page (`createEventHandler(onNextPage, next)`).
 */
export const PaginationControls = Html.component({
  name: "Pagination",
  props: Schema.Struct({ total: Schema.Number, active: Schema.Number, startValue: Schema.Number }),
  model: Schema.Struct({}),
  message: PaginationControlsMessage,
  events: PaginationControlsEvents,
  restore: false
}).make({
  init: () => ({}),
  update: ($, message) => {
    const { active, startValue, total } = $.props
    const request = (page: number) => PaginationControlsEvents.RequestedPage({ page: clampPage(page, total, startValue) })
    return PaginationControlsMessage.match(message, {
      ClickedPage: ({ page }) => $.emit(request(page)),
      ClickedEdge: ({ kind }) => {
        const { end, start } = bounds(total, startValue)
        switch (kind) {
          case "first":
            return $.emit(PaginationControlsEvents.PressedFirst()).emit(request(start))
          case "previous":
            return $.emit(PaginationControlsEvents.PressedPrevious()).emit(request(active - 1))
          case "next":
            return $.emit(PaginationControlsEvents.PressedNext()).emit(request(active + 1))
          case "last":
            return $.emit(PaginationControlsEvents.PressedLast()).emit(request(end))
        }
      }
    })
  },
  parts: (p) => ({
    item: p.part((b, page: number) => b.on("click", PaginationControlsMessage.ClickedPage({ page }))),
    edge: p.part(
      (b, kind: PaginationControlKind) => b.on("click", PaginationControlsMessage.ClickedEdge({ kind }))
    )
  })
})

export const Pagination = <Msg>(h: Html.H<Msg>, options: PaginationOptions<Msg>) => {
  const props = useProps("Pagination", defaultProps as Partial<PaginationOptions<Msg>>, options)
  const { theme, total } = props
  if (total <= 0 || (props.hideWithOnePage === true && total === 1)) return null
  const getStyles = createStyles<PaginationSelector, typeof props>({
    name: "Pagination",
    classes: PaginationClasses,
    props,
    varsResolver: paginationVars
  })
  const startValue = Math.max(Math.trunc(props.startValue ?? 1), 1)
  const active = props.value ?? startValue
  const disabled = props.disabled === true

  return PaginationControls(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { total, active, startValue },
    onEmit: {
      RequestedPage: ({ page }) => props.onChange?.(page),
      PressedFirst: () => props.onFirstPage,
      PressedPrevious: () => props.onPreviousPage,
      PressedNext: () => props.onNextPage,
      PressedLast: () => props.onLastPage
    },
    view: (pagination) => {
      // PaginationControl: an UnstyledButton with the control's classes.
      const control = (config: {
        readonly active?: boolean
        readonly disabled: boolean
        readonly withPadding: boolean
        readonly extra: PaginationControlProps<Msg> | undefined
        readonly attrs?: Readonly<Record<string, string | undefined>>
      }) => {
        const styles = getStyles("control", {
          className: config.extra?.className,
          style: config.extra?.style,
          active: !config.disabled
        })
        // PaginationControl doesn't pass `unstyled` on to its UnstyledButton.
        const outer = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
          name: "UnstyledButton",
          classes: UnstyledButtonClasses,
          props: { theme, className: styles.className }
        })("root", { focusable: true })
        return applyBox(
          unstyledButtonRoot(h, { component: config.extra?.component, disabled: config.disabled }),
          { ...styles, className: outer.className },
          {
            mod: [{ active: config.active, disabled: config.disabled, "with-padding": config.withPadding }, config.extra?.mod],
            theme,
            attrs: { ...config.attrs, ...config.extra?.attrs }
          }
        )
      }

      const edge = (kind: PaginationControlKind, icon: PaginationIconComponent<Msg> | undefined) => {
        const atEnd = kind === "next" || kind === "last" ? active === total : active === 1
        const isDisabled = disabled || atEnd
        const button = control({ disabled: isDisabled, withPadding: false, extra: props.getControlProps?.(kind) })
        const iconProps = { className: "mantine-rotate-rtl", style: ICON_SIZE }
        return (isDisabled ? button : pagination.edge(button, kind)).children(
          icon !== undefined ? icon(iconProps) : PaginationIcon(h, kind, iconProps)
        )
      }

      const items = paginationRange({
        total,
        page: active,
        siblings: props.siblings,
        boundaries: props.boundaries,
        startValue
      }).map((page) => {
        if (page === DOTS) {
          return styled(h.div, getStyles, "dots").children(
            props.dotsIcon !== undefined ? props.dotsIcon({ style: ICON_SIZE }) : PaginationIcon(h, "dots", { style: ICON_SIZE })
          )
        }
        const extra = props.getItemProps?.(page)
        const button = control({
          active: page === active,
          disabled,
          withPadding: true,
          extra,
          attrs: { "aria-current": page === active ? "page" : undefined }
        })
        return (disabled ? button : pagination.item(button, page)).children(
          extra?.children !== undefined ? extra.children : String(page)
        )
      })

      const pages = props.withPages !== true
        ? null
        : props.layout === "responsive"
        ? [
          styled(h.div, getStyles, "items").children(items),
          styled(h.div, getStyles, "label").children(
            props.formatLabel !== undefined
              ? props.formatLabel({ page: active, totalPages: total })
              : `Page ${active} of ${total}`
          )
        ]
        : items

      return applyBox(h.div, getStyles("root"), {
        size: props.size,
        mod: [{ layout: props.layout }, props.mod],
        box: props,
        theme
      }).children(
        Group(h, { gap: props.gap, theme }).children(
          props.withEdges === true && edge("first", props.firstIcon),
          props.withControls === true && edge("previous", props.previousIcon),
          pages,
          props.withControls === true && edge("next", props.nextIcon),
          props.withEdges === true && edge("last", props.lastIcon)
        )
      )
    }
  })
}
