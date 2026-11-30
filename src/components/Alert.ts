/**
 * Alert — Mantine `Alert` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Alert`. Same DOM
 * (`root > wrapper > [icon] body > (title > label, message) [closeButton]`),
 * classes, data attributes, ids, ARIA and CSS variables. The close button
 * sends `onClose`. The returned builder is the message: `.children(...)`
 * lands where Mantine puts `children`; with none, the message element and
 * the root's `aria-describedby` are left out, as in Mantine.
 *
 *   Alert(h, { title: "Saved", color: "teal", withCloseButton: true, onClose: Msg.ClickedDismiss() })
 *     .children("Your note was saved.")
 *
 * Ids come from `id`, else `h.id("mantine-Alert", title)` (a string
 * `title`), as React's `useId`.
 *
 * Declared divergences: none.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { AlertClasses } from "../core/classes.ts"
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
import { getRadius, type MantineRadius } from "../core/units.ts"
import { CloseButton } from "./CloseButton.ts"

export type AlertVariant =
  | "filled"
  | "light"
  | "outline"
  | "transparent"
  | "white"
  | "default"
  | (string & {})

export type AlertSelector = "root" | "wrapper" | "body" | "title" | "label" | "icon" | "message" | "closeButton"

export interface AlertOptions<Msg> extends BoxProps, StylesApiProps<AlertSelector>, ThemeProps {
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly variant?: AlertVariant | undefined
  readonly autoContrast?: boolean | undefined
  readonly title?: View.Input<Msg> | undefined
  readonly icon?: View.Input<Msg> | undefined
  readonly withCloseButton?: boolean | undefined
  /** The message the close button sends. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** The close button's `aria-label`. */
  readonly closeButtonLabel?: string | undefined
  /** Root id; `-title` and `-body` are derived from it. */
  readonly id?: string | undefined
  /** Defaults to `"alert"`. */
  readonly role?: string | undefined
}

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

export const alertVars = (theme: MantineTheme, props: AlertOptions<unknown>) => {
  const { radius, color, variant, autoContrast } = props
  const colors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    variant: variant || "light",
    autoContrast
  })
  return {
    root: {
      "--alert-radius": radius === undefined ? undefined : getRadius(radius),
      "--alert-bg": color || variant ? colors.background : undefined,
      "--alert-color": colors.color,
      "--alert-bd": color || variant ? colors.border : undefined
    }
  }
}

export const Alert = <Msg>(h: Html.H<Msg>, options: AlertOptions<Msg> = {}) => {
  const props = useProps("Alert", null, options)
  const { theme, variant, title, withCloseButton } = props
  const getStyles = createStyles<AlertSelector, typeof props>({
    name: "Alert",
    classes: AlertClasses,
    props,
    varsResolver: alertVars
  })
  const rootId = props.id ?? h.id("mantine-Alert", typeof title === "string" ? title : undefined)
  const titleId = present(title) ? `${rootId}-title` : undefined
  const bodyId = `${rootId}-body`
  const closeStyles = getStyles("closeButton")

  const message = styled(h.div, getStyles, "message", { attrs: { "data-variant": variant } }).attr("id", bodyId)
  return message.forward((messageNode) => {
    const hasChildren = messageNode.content !== undefined && messageNode.content.length > 0
    return applyBox(h.div, getStyles("root", { variant }), {
      variant,
      mod: props.mod,
      box: props,
      theme,
      attrs: {
        id: rootId,
        role: props.role || "alert",
        "aria-describedby": hasChildren ? bodyId : undefined,
        "aria-labelledby": titleId
      }
    }).children(
      styled(h.div, getStyles, "wrapper").children(
        present(props.icon) && styled(h.div, getStyles, "icon").children(props.icon),
        styled(h.div, getStyles, "body").children(
          present(title) &&
            styled(h.div, getStyles, "title", { attrs: { "data-with-close-button": withCloseButton ? "true" : undefined } })
              .children(styled(h.span, getStyles, "label").attr("id", titleId!).children(title)),
          hasChildren && messageNode
        ),
        withCloseButton === true &&
          CloseButton(h, {
            className: closeStyles.className,
            style: closeStyles.style,
            attrs: closeStyles.attributes,
            onPress: props.onClose,
            variant: "transparent",
            size: 16,
            iconSize: 16,
            "aria-label": props.closeButtonLabel,
            unstyled: props.unstyled,
            theme
          })
      )
    )
  })
}
