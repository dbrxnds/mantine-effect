/**
 * Card, CardSection — Mantine `Card` and `Card.Section` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Card`. Same DOM (a `Paper` root with
 * Card's classes, sections as children), classes, data attributes and CSS
 * variables. `Card` returns the root: `.children(...)` lands in it. When it is
 * built, its sections get `data-orientation`, and those that are its first or
 * last child `data-first-section` / `data-last-section`, as Mantine's
 * `cloneElement` does.
 *
 * Mantine's sections read the card's Styles API through React context. Here a
 * section takes the card's options as `card` when it needs them
 * (`classNames.section`, `styles.section`, `unstyled`):
 *
 *   Card(h, { shadow: "sm", padding: "lg", withBorder: true }).children(
 *     CardSection(h).children(Image(h, { src })),
 *     Text(h, { fw: 500 }).children("Norway Fjord Adventures")
 *   )
 *
 * Declared divergences:
 * - Composition (item 2): Mantine finds its sections by React element type;
 *   Effect UI children carry no component type, so the card recognises a
 *   section by its static `mantine-Card-section` class. The card's Styles API
 *   reaches a section through its `card` option, as React context can't.
 *
 * Not portable: Effect UI drops `""` children and merges adjacent text
 * children when they are added, before the card sees them, so `""` in front
 * of a section (which React counts) doesn't stop it being first.
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { CardClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineRadius, type MantineShadow, type MantineSpacing } from "../core/units.ts"
import { boxElement, type BoxElement, mergeStylesApi } from "./Box.ts"
import { Paper } from "./Paper.ts"

export type CardSelector = "root" | "section"

export interface CardOptions<T extends Html.ContainerTag = "div">
  extends BoxProps, StylesApiProps<CardSelector>, ThemeProps
{
  readonly component?: T | undefined
  /** `--card-padding`: the root's padding, which sections bleed through. */
  readonly padding?: MantineSpacing | undefined
  readonly shadow?: MantineShadow | undefined
  readonly radius?: MantineRadius | undefined
  readonly withBorder?: boolean | undefined
  /** `vertical` (the default) or `horizontal`: sections bleed through the matching sides. */
  readonly orientation?: "vertical" | "horizontal" | undefined
  readonly variant?: string | undefined
}

export const cardVars = (_theme: unknown, { padding }: CardOptions<Html.ContainerTag>) => ({
  root: { "--card-padding": getSpacing(padding) }
})

const SECTION_CLASS = "mantine-Card-section"

const isSection = (node: View.Node<any, any>) =>
  node._tag === "Element" && (node.attrs.class ?? "").split(" ").includes(SECTION_CLASS)

export const Card = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: CardOptions<T> = {}
): BoxElement<Msg, T> => {
  const props = useProps("Card", { orientation: "vertical" }, options)
  const {
    classNames: _classNames,
    styles: _styles,
    vars: _vars,
    attributes: _attributes,
    padding: _padding,
    orientation,
    ...others
  } = props
  const getStyles = createStyles<CardSelector, typeof props>({
    name: "Card",
    classes: CardClasses,
    props,
    varsResolver: cardVars
  })
  const root = getStyles("root")
  const paper = Paper(h, {
    ...others,
    className: root.className,
    style: root.style,
    attributes: { root: { "data-orientation": orientation, ...root.attributes } }
  }) as BoxElement<Msg, T>
  return paper.forward((node) => {
    const element = View.build(node, [])
    const last = element.children.length - 1
    return {
      ...element,
      children: element.children.map((child, index) =>
        isSection(child)
          ? {
            ...child,
            attrs: {
              ...(child as View.Element<Msg, any>).attrs,
              ...(orientation === undefined ? {} : { "data-orientation": orientation }),
              ...(index === 0 ? { "data-first-section": "true" } : {}),
              ...(index === last ? { "data-last-section": "true" } : {})
            }
          }
          : child
      )
    }
  })
}

export interface CardSectionOptions<T extends Html.ContainerTag = "div">
  extends BoxProps, StylesApiProps<CardSelector>, ThemeProps
{
  readonly component?: T | undefined
  /** A border above and below the section, unless it's first or last. */
  readonly withBorder?: boolean | undefined
  /** Horizontal padding equal to the card's. */
  readonly inheritPadding?: boolean | undefined
  /** The options of the `Card` the section is in (Mantine's card context). */
  readonly card?: CardOptions<Html.ContainerTag> | undefined
  readonly variant?: string | undefined
}

export const CardSection = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: CardSectionOptions<T> = {}
): BoxElement<Msg, T> => {
  const props = useProps("CardSection", null, options)
  const card = useProps("Card", null, { theme: props.theme, ...props.card })
  const getStyles = createStyles<CardSelector, CardOptions<Html.ContainerTag>>({
    name: "Card",
    classes: CardClasses,
    props: { ...card, ...mergeStylesApi(card, props) },
    varsResolver: cardVars
  })
  return applyBox(
    boxElement(h, props.component ?? ("div" as T)),
    getStyles("section", { className: props.className, style: props.style }),
    {
      variant: props.variant,
      mod: [{ "with-border": props.withBorder, "inherit-padding": props.inheritPadding }, props.mod],
      box: props,
      theme: props.theme
    }
  )
}
