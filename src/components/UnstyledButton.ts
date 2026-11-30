/**
 * UnstyledButton — Mantine `UnstyledButton` on Effect UI.
 *
 * Upstream: `@mantine/core/components/UnstyledButton`. A native `<button
 * type="button">` with the focus class, Mantine's reset class and the static
 * `mantine-UnstyledButton-root` class. With `href` the root is an `<a>`, as
 * Mantine's `component="a"`. The returned builder is the root:
 * `.children(...)` lands in it.
 *
 *   UnstyledButton(h, { onPress: Msg.ClickedRow() }).children("Row")
 *
 * Also exports `unstyledButtonStyles`, which merges a component's root
 * styles with UnstyledButton's, as Mantine's components that render
 * `<UnstyledButton {...getStyles("root")}>` (CloseButton, ActionIcon, Burger…).
 *
 * Declared divergences: `component` only takes `"a"` (through `href`), not a
 * React component.
 */
import type { Html } from "@effect/ui/html"
import { UnstyledButtonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"

export type UnstyledButtonSelector = "root"

export interface UnstyledButtonOptions<Msg> extends BoxProps, StylesApiProps<UnstyledButtonSelector>, ThemeProps {
  readonly disabled?: boolean | undefined
  readonly type?: "button" | "submit" | "reset" | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
  /** Renders the root as a link, as Mantine's `component="a" href=…`. */
  readonly href?: string | undefined
  readonly variant?: string | undefined
  readonly size?: string | number | undefined
}

/**
 * The root styles of a component that renders Mantine's UnstyledButton with
 * `getStyles("root")`: UnstyledButton prepends the focus class and appends
 * its own reset class and static class to the component's.
 */
export const unstyledButtonStyles = (
  styles: ResolvedStyles,
  options: { readonly theme: MantineTheme; readonly unstyled?: boolean | undefined }
): ResolvedStyles => {
  const outer = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme: options.theme, unstyled: options.unstyled, className: styles.className }
  })("root", { focusable: true })
  return { ...styles, className: outer.className }
}

export const UnstyledButton = <Msg>(h: Html.H<Msg>, options: UnstyledButtonOptions<Msg> = {}) => {
  const props = useProps("UnstyledButton", null, options)
  const getStyles = createStyles<UnstyledButtonSelector, typeof props>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props
  })
  const styles = getStyles("root", { focusable: true })
  const boxOptions = { variant: props.variant, size: props.size, mod: props.mod, box: props, theme: props.theme }
  if (props.href !== undefined) {
    const link = applyBox(h.a, styles, boxOptions).attr("href", props.href)
    return props.onPress !== undefined ? link.on("click", props.onPress) : link
  }
  const root = applyBox(h.button, styles, boxOptions)
    .attr("type", props.type ?? "button")
    .disabled(props.disabled === true)
  return props.disabled !== true && props.onPress !== undefined ? root.on("click", props.onPress) : root
}
