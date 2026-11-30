/**
 * EmptyState and its parts — Mantine `EmptyState`, `EmptyState.Indicator`,
 * `EmptyState.Title`, `EmptyState.Description` and `EmptyState.Actions` on
 * Effect UI: a placeholder for empty content, with an icon, a title, a
 * description and actions.
 *
 * Upstream: `@mantine/core/components/EmptyState`. Same DOM
 * (`root > [indicator] [body > [title] [description] children]`), classes,
 * data attributes and CSS variables. `EmptyState` returns the body: its
 * `.children(...)` land after the title and description, where Mantine puts
 * `children`. When it is built, an `EmptyStateIndicator` among the children
 * moves in front of the body (the last one wins, as in Mantine, unless
 * `icon` is set), and the body is left out when it would be empty.
 *
 * Mantine's parts read the root's Styles API and indicator background through
 * React context. Here a part takes the root's options as `emptyState`:
 *
 *   const emptyState = { variant: "light", title: "No results" } as const
 *   EmptyState(h, emptyState).children(
 *     EmptyStateIndicator(h, { emptyState }).children(SearchIcon(h)),
 *     EmptyStateActions(h, { emptyState }).children(Button(h).children("Reset filters"))
 *   )
 *
 * Declared divergences: the root's settings reach a part only through its
 * `emptyState` option (PORTING.md "Composition": React context becomes a
 * parent options object passed to parts); an indicator child is recognised by
 * its static `mantine-EmptyState-indicator` class, since there is no element
 * type to compare as React's `child.type === EmptyStateIndicator`
 * (Composition again: compound children become data the parent reads).
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { EmptyStateClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSize, type MantineSize } from "../core/units.ts"
import { boxElement, type BoxElement, mergeStylesApi } from "./Box.ts"

export type EmptyStateSelector = "root" | "body" | "indicator" | "title" | "description" | "actions"

export interface EmptyStateOptions<Msg> extends BoxProps, StylesApiProps<EmptyStateSelector>, ThemeProps {
  /** Indicator size, gap and font sizes. Defaults to `md`. */
  readonly size?: MantineSize | undefined
  /** Content alignment. Defaults to `center`. */
  readonly align?: "left" | "center" | "right" | undefined
  /** `filled` or `light`: a colored circle behind the indicator. */
  readonly variant?: "filled" | "light" | (string & {}) | undefined
  /** Theme color key or any CSS color for the variants. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  /** Rendered in an `EmptyStateTitle`. */
  readonly title?: View.Input<Msg> | undefined
  /** Rendered in an `EmptyStateDescription`. */
  readonly description?: View.Input<Msg> | undefined
  /** Rendered in an `EmptyStateIndicator`, over an indicator among the children. */
  readonly icon?: View.Input<Msg> | undefined
  /** A neutral circle behind the indicator; a `variant` always shows a colored one. */
  readonly withIndicatorBackground?: boolean | undefined
}

const defaultProps: Partial<EmptyStateOptions<unknown>> = { size: "md", align: "center" }

export const emptyStateVars = (theme: MantineTheme, { size, variant, color }: EmptyStateOptions<unknown>) => {
  const colors = variant
    ? theme.variantColorResolver({ color: color || theme.primaryColor, theme, variant })
    : null
  return {
    root: {
      "--empty-state-indicator-size": getSize(size, "empty-state-indicator-size"),
      "--empty-state-gap": getSize(size, "empty-state-gap"),
      "--empty-state-title-fz": getSize(size, "empty-state-title-fz"),
      "--empty-state-description-fz": getSize(size, "empty-state-description-fz"),
      "--empty-state-indicator-bg": colors ? colors.background : undefined,
      "--empty-state-indicator-color": colors ? colors.color : undefined
    }
  }
}

const INDICATOR_CLASS = "mantine-EmptyState-indicator"

const isIndicator = (node: View.Node<any, any>) =>
  node._tag === "Element" && (node.attrs.class ?? "").split(" ").includes(INDICATOR_CLASS)

/** Mantine's `title &&`: React renders nothing for these. */
const renders = (value: unknown) => value !== undefined && value !== null && value !== false && value !== ""

export const EmptyState = <Msg>(h: Html.H<Msg>, options: EmptyStateOptions<Msg> = {}) => {
  const props = useProps("EmptyState", defaultProps as Partial<EmptyStateOptions<Msg>>, options)
  const getStyles = createStyles<EmptyStateSelector, typeof props>({
    name: "EmptyState",
    classes: EmptyStateClasses,
    props,
    varsResolver: emptyStateVars
  })
  const part = { emptyState: props, theme: props.theme }
  return styled(h.div, getStyles, "body").forward((body) => {
    const element = View.build(body, [])
    let childIndicator: View.Node<Msg, any> | undefined
    const bodyChildren = element.children.filter((child) => {
      if (!isIndicator(child)) return true
      childIndicator = child
      return false
    })
    const indicator = renders(props.icon)
      ? EmptyStateIndicator(h, part).children(props.icon)
      : childIndicator
    const hasBody = (props.title !== undefined && props.title !== null) ||
      (props.description !== undefined && props.description !== null) || bodyChildren.length > 0
    return applyBox(h.div, getStyles("root", { variant: props.variant }), {
      variant: props.variant,
      size: props.size,
      mod: [{ align: props.align }, props.mod],
      box: props,
      theme: props.theme
    }).children(
      indicator,
      hasBody && {
        ...element,
        children: View.children([
          renders(props.title) && EmptyStateTitle(h, part).children(props.title),
          renders(props.description) && EmptyStateDescription(h, part).children(props.description),
          bodyChildren
        ]) as typeof element.children
      }
    )
  })
}

export interface EmptyStatePartOptions<Msg> extends BoxProps, StylesApiProps<EmptyStateSelector>, ThemeProps {
  /** The options of the `EmptyState` the part is in (Mantine's context). */
  readonly emptyState?: EmptyStateOptions<Msg> | undefined
  readonly variant?: string | undefined
}

const partStyles = <Msg>(options: EmptyStatePartOptions<Msg>, name: string, selector: EmptyStateSelector) => {
  const props = useProps(name, null, options)
  const root = useProps("EmptyState", defaultProps as Partial<EmptyStateOptions<Msg>>, {
    theme: props.theme,
    ...props.emptyState
  })
  const getStyles = createStyles<EmptyStateSelector, EmptyStateOptions<Msg>>({
    name: "EmptyState",
    classes: EmptyStateClasses,
    props: { ...root, ...mergeStylesApi(root, props) },
    varsResolver: emptyStateVars
  })
  return { props, root, styles: getStyles(selector, { className: props.className, style: props.style }) }
}

export const EmptyStateIndicator = <Msg>(h: Html.H<Msg>, options: EmptyStatePartOptions<Msg> = {}) => {
  const { props, root, styles } = partStyles(options, "EmptyStateIndicator", "indicator")
  return applyBox(h.div, styles, {
    variant: props.variant,
    mod: [{ "with-background": root.withIndicatorBackground || !!root.variant }, props.mod],
    box: props,
    theme: props.theme
  })
}

export interface EmptyStateTitleOptions<Msg> extends EmptyStatePartOptions<Msg> {
  /** Renders an `h1`…`h6` instead of a `div`. */
  readonly order?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
}

export const EmptyStateTitle = <Msg>(h: Html.H<Msg>, options: EmptyStateTitleOptions<Msg> = {}): BoxElement<Msg, "div"> => {
  const { props, styles } = partStyles(options, "EmptyStateTitle", "title")
  const order = (props as EmptyStateTitleOptions<Msg>).order
  return applyBox(boxElement(h, (order ? `h${order}` : "div") as "div"), styles, {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}

export const EmptyStateDescription = <Msg>(h: Html.H<Msg>, options: EmptyStatePartOptions<Msg> = {}) => {
  const { props, styles } = partStyles(options, "EmptyStateDescription", "description")
  return applyBox(h.p, styles, { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}

export const EmptyStateActions = <Msg>(h: Html.H<Msg>, options: EmptyStatePartOptions<Msg> = {}) => {
  const { props, styles } = partStyles(options, "EmptyStateActions", "actions")
  return applyBox(h.div, styles, { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}
