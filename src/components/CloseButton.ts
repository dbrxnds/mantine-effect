/**
 * CloseButton — Mantine `CloseButton` (and `CloseIcon`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/CloseButton`. Same DOM
 * (`button > svg [children]`), classes, data attributes and CSS variables.
 * A press sends `onPress` (Mantine's `onClick`). The returned builder is the
 * root button: `.children(...)` lands after the icon, as Mantine's `children`.
 *
 *   CloseButton(h, { "aria-label": "Close", onPress: Msg.ClickedClose() })
 *
 * Polymorphic as Button: `component` (tag or builder) and `renderRoot`.
 *
 * Declared divergences:
 * - Mantine's bug (rule 6): Mantine passes unknown props through to the
 *   DOM, so a `color` given to CloseButton (Notification does) leaks as a
 *   `color` attribute; not copied.
 * - `data-disabled`: Mantine only styles the button and still calls
 *   `onClick` (its docs pair it with `event.preventDefault()`); the port
 *   bakes that pattern in: the click is cancelled and `onPress` isn't sent.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { CloseButtonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import {
  type AnyElement,
  type PolymorphicProps,
  renderRootWith,
  unstyledButtonRoot,
  unstyledButtonStyles
} from "./UnstyledButton.ts"

export type CloseButtonSelector = "root"
export type CloseButtonVariant = "subtle" | "transparent" | (string & {})

export interface CloseButtonOptions<Msg>
  extends BoxProps, StylesApiProps<CloseButtonSelector>, ThemeProps, PolymorphicProps<Msg>
{
  /** `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Width and height of the X icon, in px or any CSS length. */
  readonly iconSize?: number | string | undefined
  readonly variant?: CloseButtonVariant | undefined
  readonly disabled?: boolean | undefined
  /** Mantine's `data-disabled`: looks disabled, stays focusable; clicks are cancelled and send nothing. */
  readonly "data-disabled"?: boolean | undefined
  /** Replaces the default X icon. */
  readonly icon?: View.Input<Msg> | undefined
  readonly "aria-label"?: string | undefined
  /** Mantine's `__staticSelector`: the component whose static classes the root gets. */
  readonly staticSelector?: string | undefined
  /** Extra attributes on the button, as Mantine's `...others` (`tabIndex`, `aria-hidden`…). */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
}

const defaultProps: Partial<CloseButtonOptions<unknown>> = { variant: "subtle" }

/** Mantine's `CloseIcon`: the 15×15 X, sized by `--cb-icon-size`. */
export const CloseIcon = <Msg>(h: Html.H<Msg>, options: { readonly size?: string | undefined } = {}) => {
  const size = options.size ?? "var(--cb-icon-size, 70%)"
  return h.svg
    .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
    .style({ width: size, height: size })
    .children(
      h.path.attrs({
        d:
          "M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )
}

export const closeButtonVars = (_: unknown, { size, radius, iconSize }: CloseButtonOptions<any>) => ({
  root: {
    "--cb-size": getSize(size, "cb-size"),
    "--cb-radius": radius === undefined ? undefined : getRadius(radius),
    "--cb-icon-size": rem(iconSize)
  }
})

export const CloseButton = <Msg>(h: Html.H<Msg>, options: CloseButtonOptions<Msg> = {}) => {
  const props = useProps("CloseButton", defaultProps as Partial<CloseButtonOptions<Msg>>, options)
  const { theme, disabled, variant } = props
  const getStyles = createStyles<CloseButtonSelector, typeof props>({
    name: props.staticSelector || "CloseButton",
    classes: CloseButtonClasses,
    props,
    varsResolver: closeButtonVars
  })
  const dataDisabled = props["data-disabled"] === true
  const styles = unstyledButtonStyles(getStyles("root", { variant, active: !disabled && !dataDisabled }), {
    theme,
    unstyled: props.unstyled
  })
  const root = applyBox(unstyledButtonRoot(h, { component: props.component, disabled }), styles, {
    variant,
    size: props.size,
    mod: [{ disabled: disabled || dataDisabled }, props.mod],
    box: props,
    theme,
    attrs: { "aria-label": props["aria-label"], ...props.attrs }
  }).children(props.icon !== undefined && props.icon !== null && props.icon !== false ? props.icon : CloseIcon(h))
  const pressable: AnyElement<Msg> = dataDisabled
    ? root.on("click", () => undefined, { preventDefault: "always" })
    : !disabled && props.onPress !== undefined
    ? root.on("click", props.onPress)
    : root
  return renderRootWith(pressable, props.renderRoot)
}
