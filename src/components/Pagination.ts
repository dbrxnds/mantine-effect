/**
 * Pagination — Mantine `Pagination` (Root, Items, Control, Dots and the
 * First/Previous/Next/Last edges) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Pagination` and `usePagination` from
 * `@mantine/hooks`. Same DOM (`root > group > [first] [previous] items
 * [next] [last]`), classes, data attributes, icons and CSS variables, so
 * Mantine's CSS styles it unchanged. `paginationRange` is `usePagination`'s
 * range algorithm, line by line.
 *
 * A view function: the caller owns the page. Every control sends
 * `onChange(page)` with the page it asks for, clamped to `1…total` as
 * `usePagination`'s `setPage` does:
 *
 *   Pagination(h, { total: 20, value: model.page, onChange: (page) => Msg.ChangedPage({ page }) })
 *
 * Components without children: the returned builder is the root.
 *
 * Declared divergences:
 * - `onNextPage`, `onPreviousPage`, `onFirstPage`, `onLastPage` aren't
 *   ported: a click sends one message, `onChange` with the new page.
 * - `nextIcon`, `previousIcon`, `firstIcon`, `lastIcon`, `dotsIcon` replace
 *   the whole `<svg>` (Mantine passes its icon component a `className` and the
 *   size `style`; give your node those yourself).
 * - `getItemProps`/`getControlProps` return `className`, `style`, `mod`,
 *   `attrs` (DOM attributes such as `aria-label`) and, for items, `children`,
 *   instead of arbitrary React props (no `component`, no handlers).
 * - The inner `Group` is drawn here with Mantine's default Group props and
 *   `gap`; `theme.components.Group` isn't applied to it.
 * - `defaultValue` isn't ported: `value` defaults to 1, the caller owns it.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { GroupClasses, PaginationClasses, UnstyledButtonClasses } from "../core/classes.ts"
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
  getSpacing,
  type MantineRadius,
  type MantineSize,
  type MantineSpacing
} from "../core/units.ts"

export const DOTS = "dots" as const

export type PaginationRangeItem = number | typeof DOTS

const range = (start: number, end: number): Array<number> => {
  const length = end - start + 1
  return Array.from({ length }, (_, index) => index + start)
}

/** `usePagination`'s `range`, from `@mantine/hooks`. */
export const paginationRange = (options: {
  readonly total: number
  readonly page: number
  readonly siblings?: number | undefined
  readonly boundaries?: number | undefined
}): Array<PaginationRangeItem> => {
  const siblings = options.siblings ?? 1
  const boundaries = options.boundaries ?? 1
  const total = Math.max(Math.trunc(options.total), 0)
  const activePage = options.page
  const totalPageNumbers = siblings * 2 + 3 + boundaries * 2
  if (totalPageNumbers >= total) {
    return range(1, total)
  }
  const leftSiblingIndex = Math.max(activePage - siblings, boundaries)
  const rightSiblingIndex = Math.min(activePage + siblings, total - boundaries)
  const shouldShowLeftDots = leftSiblingIndex > boundaries + 2
  const shouldShowRightDots = rightSiblingIndex < total - (boundaries + 1)
  if (!shouldShowLeftDots && shouldShowRightDots) {
    const leftItemCount = siblings * 2 + boundaries + 2
    return [...range(1, leftItemCount), DOTS, ...range(total - (boundaries - 1), total)]
  }
  if (shouldShowLeftDots && !shouldShowRightDots) {
    const rightItemCount = boundaries + 1 + 2 * siblings
    return [...range(1, boundaries), DOTS, ...range(total - rightItemCount, total)]
  }
  return [
    ...range(1, boundaries),
    DOTS,
    ...range(leftSiblingIndex, rightSiblingIndex),
    DOTS,
    ...range(total - boundaries + 1, total)
  ]
}

/** `usePagination`'s `setPage`: the page a request lands on. */
export const clampPage = (page: number, total: number): number => {
  const max = Math.max(Math.trunc(total), 0)
  return page <= 0 ? 1 : page > max ? max : page
}

export type PaginationSelector = "root" | "control" | "dots"

export type PaginationControlKind = "first" | "previous" | "next" | "last"

/** What `getItemProps`/`getControlProps` may set on a control. */
export interface PaginationControlProps<Msg> {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
  /** DOM attributes, such as `aria-label`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** An item's content in place of its page number (items only). */
  readonly children?: View.Input<Msg> | undefined
}

export interface PaginationOptions<Msg> extends BoxProps, StylesApiProps<PaginationSelector>, ThemeProps {
  /** Number of pages. Nothing renders when it's 0 or less. */
  readonly total: number
  /** The active page, from 1. The caller owns it. Default 1. */
  readonly value?: number | undefined
  /** Maps the page a control asks for to the caller's message. */
  readonly onChange?: ((page: number) => Msg | undefined) | undefined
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
  readonly getItemProps?: ((page: number) => PaginationControlProps<Msg>) | undefined
  readonly getControlProps?: ((control: PaginationControlKind) => PaginationControlProps<Msg>) | undefined
  readonly nextIcon?: View.Input<Msg> | undefined
  readonly previousIcon?: View.Input<Msg> | undefined
  readonly firstIcon?: View.Input<Msg> | undefined
  readonly lastIcon?: View.Input<Msg> | undefined
  readonly dotsIcon?: View.Input<Msg> | undefined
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

/** Mantine's `PaginationIcon`: a 16×16 `<svg>` sized from `--pagination-control-size`. */
export const PaginationIcon = <Msg>(h: Html.H<Msg>, kind: keyof typeof ICON_PATHS, className?: string) => {
  const svg = h.svg
    .attrs({ viewBox: "0 0 16 16", xmlns: "http://www.w3.org/2000/svg" })
    .style({
      width: "calc(var(--pagination-control-size) / 1.8)",
      height: "calc(var(--pagination-control-size) / 1.8)"
    })
  return (className === undefined ? svg : svg.class(className)).children(
    h.path.attrs({ d: ICON_PATHS[kind], fill: "currentColor" })
  )
}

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
  const active = props.value ?? 1
  const disabled = props.disabled === true
  const send = (page: number) => props.onChange?.(clampPage(page, total))

  // PaginationControl: an UnstyledButton with the control's classes.
  const control = (config: {
    readonly active?: boolean
    readonly disabled: boolean
    readonly withPadding: boolean
    readonly page: number
    readonly extra: PaginationControlProps<Msg> | undefined
    readonly attrs?: Readonly<Record<string, string | undefined>>
  }) => {
    const styles = getStyles("control", {
      className: config.extra?.className,
      style: config.extra?.style,
      active: !config.disabled
    })
    const outer = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
      name: "UnstyledButton",
      classes: UnstyledButtonClasses,
      props: { theme, unstyled: props.unstyled, className: styles.className }
    })("root", { focusable: true })
    const button = applyBox(h.button, { ...styles, className: outer.className }, {
      mod: [{ active: config.active, disabled: config.disabled, "with-padding": config.withPadding }, config.extra?.mod],
      theme,
      attrs: { type: "button", ...config.attrs, ...config.extra?.attrs }
    }).disabled(config.disabled)
    const message = config.disabled ? undefined : send(config.page)
    return message === undefined ? button : button.on("click", message)
  }

  const edge = (kind: PaginationControlKind, icon: View.Input<Msg> | undefined) => {
    const atEnd = kind === "next" || kind === "last" ? active === total : active === 1
    const page = kind === "first" ? 1 : kind === "last" ? total : kind === "next" ? active + 1 : active - 1
    return control({
      disabled: disabled || atEnd,
      withPadding: false,
      page,
      extra: props.getControlProps?.(kind)
    }).children(icon !== undefined ? icon : PaginationIcon(h, kind, "mantine-rotate-rtl"))
  }

  const items = paginationRange({ total, page: active, siblings: props.siblings, boundaries: props.boundaries }).map(
    (page) => {
      if (page === DOTS) {
        return styled(h.div, getStyles, "dots").children(
          props.dotsIcon !== undefined ? props.dotsIcon : PaginationIcon(h, "dots")
        )
      }
      const extra = props.getItemProps?.(page)
      return control({
        active: page === active,
        disabled,
        withPadding: true,
        page,
        extra,
        attrs: { "aria-current": page === active ? "page" : undefined }
      }).children(extra?.children !== undefined ? extra.children : String(page))
    }
  )

  const group = applyBox(
    h.div,
    createStyles<"root", ThemeProps>({
      name: "Group",
      classes: GroupClasses,
      props: { theme },
      varsResolver: () => ({
        root: {
          "--group-gap": getSpacing(props.gap),
          "--group-align": "center",
          "--group-justify": "flex-start",
          "--group-wrap": "wrap"
        }
      })
    })("root")
  ).children(
    props.withEdges === true && edge("first", props.firstIcon),
    props.withControls === true && edge("previous", props.previousIcon),
    props.withPages === true && items,
    props.withControls === true && edge("next", props.nextIcon),
    props.withEdges === true && edge("last", props.lastIcon)
  )

  return applyBox(h.div, getStyles("root"), { size: props.size, mod: props.mod, box: props, theme }).children(group)
}
