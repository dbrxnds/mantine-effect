/**
 * Burger — Mantine `Burger` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Burger`. Same DOM
 * (`button > div.burger [children]`), classes, data attributes and CSS
 * variables. A press sends `onPress` (Mantine's `onClick`); `opened` is the
 * caller's. Returns the root button: `.children(...)` lands after the lines.
 *
 *   Burger(h, { opened: model.navOpen, "aria-label": "Toggle navigation", onPress: Msg.ClickedBurger() })
 *
 * The open/close morph is Mantine's CSS transition on `data-opened`, so it
 * works unchanged. Mantine renders `UnstyledButton` with the rest of its
 * props, so `component` (tag or builder) and `renderRoot` work as there.
 *
 * Declared divergences: Mantine's bug (rule 6): Mantine passes `color`
 * through to the DOM as a `color` attribute; not copied (`size` becomes
 * `data-size`, as Mantine's Box writes it).
 */
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { BurgerClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSize, type MantineSize, rem } from "../core/units.ts"
import {
  type AnyElement,
  type PolymorphicProps,
  renderRootWith,
  unstyledButtonRoot,
  unstyledButtonStyles
} from "./UnstyledButton.ts"

export type BurgerSelector = "root" | "burger"

export interface BurgerOptions<Msg>
  extends BoxProps, StylesApiProps<BurgerSelector>, ThemeProps, PolymorphicProps<Msg>
{
  readonly opened?: boolean | undefined
  /** Theme color key or any CSS color of the lines. */
  readonly color?: string | undefined
  /** `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Line height in px or any CSS length. */
  readonly lineSize?: number | string | undefined
  /** In ms. */
  readonly transitionDuration?: number | undefined
  readonly transitionTimingFunction?: string | undefined
  readonly disabled?: boolean | undefined
  readonly "aria-label"?: string | undefined
  /** Extra attributes on the button, as Mantine's `...others` (`aria-expanded`…). */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
}

export const Burger = <Msg>(h: Html.H<Msg>, options: BurgerOptions<Msg> = {}) => {
  const props = useProps("Burger", null, options)
  const { theme } = props
  const getStyles = createStyles<BurgerSelector, typeof props>({
    name: "Burger",
    classes: BurgerClasses,
    props,
    varsResolver: (theme, { color, size, lineSize, transitionDuration, transitionTimingFunction }) => ({
      root: {
        "--burger-color": color ? getThemeColor(color, theme) : undefined,
        "--burger-size": getSize(size, "burger-size"),
        "--burger-line-size": lineSize ? rem(lineSize) : undefined,
        "--burger-transition-duration": transitionDuration === undefined ? undefined : `${transitionDuration}ms`,
        "--burger-transition-timing-function": transitionTimingFunction
      }
    })
  })
  const root = applyBox(
    unstyledButtonRoot(h, { component: props.component, disabled: props.disabled }),
    // Mantine doesn't pass `unstyled` on to UnstyledButton: its classes stay.
    unstyledButtonStyles(getStyles("root"), { theme }),
    {
      size: props.size,
      mod: props.mod,
      box: props,
      theme,
      attrs: { "aria-label": props["aria-label"], ...props.attrs }
    }
  ).children(styled(h.div, getStyles, "burger", { mod: ["reduce-motion", { opened: props.opened }] }))
  const pressable: AnyElement<Msg> = !props.disabled && props.onPress !== undefined ? root.on("click", props.onPress) : root
  return renderRootWith(pressable, props.renderRoot)
}
