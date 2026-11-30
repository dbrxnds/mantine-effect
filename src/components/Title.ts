/**
 * Title — Mantine `Title` on Effect UI: an `h1`…`h6` heading with the theme's
 * heading sizes.
 *
 * Upstream: `@mantine/core/components/Title`. Same DOM, classes, data
 * attributes and CSS variables. The returned builder is the heading:
 * `.children(...)` lands in it.
 *
 *   Title(h, { order: 3, size: "h1" }).children("Settings")
 *
 * The builder's static type is the `<h1>` one for every order.
 *
 * Declared divergences: none.
 *
 * Not portable: `order` is typed `1`…`6`, as Mantine's. For an untyped other
 * order Mantine renders nothing; a view function that returns a builder
 * can't (`forward` must return an element), so the port renders an `h1`.
 */
import type { Html } from "@effect/ui/html"
import { TitleClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"
import { boxElement, type BoxElement } from "./Box.ts"

export type TitleOrder = 1 | 2 | 3 | 4 | 5 | 6
export type TitleSize = `h${TitleOrder}` | "xs" | "sm" | "md" | "lg" | "xl" | (string & {}) | number
export type TitleSelector = "root"

export interface TitleOptions extends BoxProps, StylesApiProps<TitleSelector>, ThemeProps {
  /** Heading level. Defaults to `1`. */
  readonly order?: TitleOrder | undefined
  /** `h1`…`h6`, a theme font size key, a number of px or any CSS length. Defaults to the order's. */
  readonly size?: TitleSize | undefined
  readonly lineClamp?: number | undefined
  /** `text-wrap`. */
  readonly textWrap?: "wrap" | "nowrap" | "balance" | "pretty" | "stable" | (string & {}) | undefined
  readonly variant?: string | undefined
}

const headings = ["h1", "h2", "h3", "h4", "h5", "h6"]
const sizes = ["xs", "sm", "md", "lg", "xl"]

export const getTitleSize = (order: number, size: TitleSize | undefined) => {
  const titleSize = size !== undefined ? size : `h${order}`
  if (typeof titleSize === "string" && headings.includes(titleSize)) {
    return {
      fontSize: `var(--mantine-${titleSize}-font-size)`,
      fontWeight: `var(--mantine-${titleSize}-font-weight)`,
      lineHeight: `var(--mantine-${titleSize}-line-height)`
    }
  }
  if (typeof titleSize === "string" && sizes.includes(titleSize)) {
    return {
      fontSize: `var(--mantine-font-size-${titleSize})`,
      fontWeight: `var(--mantine-h${order}-font-weight)`,
      lineHeight: `var(--mantine-h${order}-line-height)`
    }
  }
  return {
    fontSize: rem(titleSize),
    fontWeight: `var(--mantine-h${order}-font-weight)`,
    lineHeight: `var(--mantine-h${order}-line-height)`
  }
}

export const titleVars = (_theme: unknown, { order, size, lineClamp, textWrap }: TitleOptions) => {
  const sizeVariables = getTitleSize(order || 1, size)
  return {
    root: {
      "--title-fw": sizeVariables.fontWeight,
      "--title-lh": sizeVariables.lineHeight,
      "--title-fz": sizeVariables.fontSize,
      "--title-line-clamp": typeof lineClamp === "number" ? lineClamp.toString() : undefined,
      "--title-text-wrap": textWrap
    }
  }
}

export const Title = <Msg>(h: Html.H<Msg>, options: TitleOptions = {}): BoxElement<Msg, "h1"> => {
  const props = useProps("Title", { order: 1 }, options)
  const order = [1, 2, 3, 4, 5, 6].includes(props.order ?? 1) ? props.order ?? 1 : 1
  const getStyles = createStyles<TitleSelector, typeof props>({
    name: "Title",
    classes: TitleClasses,
    props,
    varsResolver: titleVars
  })
  return applyBox(boxElement(h, `h${order}` as "h1"), getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: [{ order: props.order, "data-line-clamp": typeof props.lineClamp === "number" }, props.mod],
    box: props,
    theme: props.theme
  })
}
