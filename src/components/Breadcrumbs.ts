/**
 * Breadcrumbs — Mantine `Breadcrumbs` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Breadcrumbs`. Same DOM
 * (`root > breadcrumb separator breadcrumb …`), classes and CSS variables.
 * An item that is a builder (`h.a…`) gets the breadcrumb class, as Mantine
 * clones an element child; anything else (text) is wrapped in a
 * `div.breadcrumb`. Returns the root builder.
 *
 *   Breadcrumbs(h, { items: [h.a.attr("href", "/").children("Home"), h.a.attr("href", "/docs").children("Docs"), "Page"] })
 *
 * As Mantine's clone, a builder crumb keeps its classes and gets the
 * breadcrumb's, and its own `style` is replaced by the breadcrumb styles.
 *
 * Declared divergences: the crumbs are an `items` option rather than
 * children (composition, rule 2: no React `Children`/`cloneElement`).
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { BreadcrumbsClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"

export type BreadcrumbsSelector = "root" | "breadcrumb" | "separator"

export interface BreadcrumbsOptions<Msg> extends BoxProps, StylesApiProps<BreadcrumbsSelector>, ThemeProps {
  /** The crumbs, in order. */
  readonly items?: ReadonlyArray<View.Input<Msg>> | undefined
  /** Between crumbs. Defaults to `"/"`. */
  readonly separator?: View.Input<Msg> | undefined
  /** Margin around the separator: a theme spacing key, px or any CSS length. */
  readonly separatorMargin?: MantineSpacing | undefined
}

const flatten = <Msg>(items: ReadonlyArray<View.Input<Msg>>): Array<View.Input<Msg>> =>
  items.flatMap((item) =>
    Array.isArray(item)
      ? flatten(item as ReadonlyArray<View.Input<Msg>>)
      : item === undefined || item === null || typeof item === "boolean"
      ? []
      : [item]
  )

export const Breadcrumbs = <Msg>(h: Html.H<Msg>, options: BreadcrumbsOptions<Msg> = {}) => {
  const props = useProps("Breadcrumbs", { separator: "/" } as Partial<BreadcrumbsOptions<Msg>>, options)
  const getStyles = createStyles<BreadcrumbsSelector, typeof props>({
    name: "Breadcrumbs",
    classes: BreadcrumbsClasses,
    props,
    varsResolver: (_, { separatorMargin }) => ({ root: { "--bc-separator-margin": getSpacing(separatorMargin) } })
  })
  const items = flatten(props.items ?? [])
  const children: Array<View.Input<Msg>> = []
  items.forEach((item, index) => {
    children.push(
      item instanceof View.ElementBuilder
        ? applyBox((item as any).attr("style", undefined), getStyles("breadcrumb"))
        : styled(h.div, getStyles, "breadcrumb").children(item)
    )
    if (index !== items.length - 1) children.push(styled(h.div, getStyles, "separator").children(props.separator))
  })
  return applyBox(h.div, getStyles("root"), { mod: props.mod, box: props, theme: props.theme }).children(
    children as unknown as View.Children<Msg, never>
  )
}
