/**
 * Notification — Mantine `Notification` on Effect UI (the card, not the
 * `@mantine/notifications` queue).
 *
 * Upstream: `@mantine/core/components/Notification`. Same DOM
 * (`root > [icon | loader] body > ([title] description) [closeButton]`),
 * classes, data attributes and CSS variables. The close button sends
 * `onClose`. The returned builder is the description: `.children(...)` lands
 * where Mantine puts `children`.
 *
 *   Notification(h, { title: "Saved", color: "teal", onClose: Msg.ClickedDismiss() }).children("Your note was saved.")
 *
 * Declared divergences: Mantine's bug (rule 6): Mantine passes the close
 * button's `color: "gray"` through to the DOM as a `color` attribute; not
 * copied.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { NotificationClasses } from "../core/classes.ts"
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
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"
import { Loader, type LoaderOptions } from "./Loader.ts"

export type NotificationSelector = "root" | "icon" | "loader" | "body" | "title" | "description" | "closeButton"

export interface NotificationOptions<Msg> extends BoxProps, StylesApiProps<NotificationSelector>, ThemeProps {
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color of the line, the icon and the loader. */
  readonly color?: string | undefined
  readonly title?: View.Input<Msg> | undefined
  /** Replaces the color line. */
  readonly icon?: View.Input<Msg> | undefined
  /** Shows a loader in place of the icon. */
  readonly loading?: boolean | undefined
  readonly loaderProps?: LoaderOptions | undefined
  readonly withBorder?: boolean | undefined
  /** Defaults to `true`. */
  readonly withCloseButton?: boolean | undefined
  readonly closeButtonProps?: Omit<CloseButtonOptions<Msg>, "onPress"> | undefined
  /** The message the close button sends. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** Defaults to `"alert"`. */
  readonly role?: string | undefined
}

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

export const Notification = <Msg>(h: Html.H<Msg>, options: NotificationOptions<Msg> = {}) => {
  const props = useProps("Notification", { withCloseButton: true } as Partial<NotificationOptions<Msg>>, options)
  const { theme, loading, title, icon } = props
  const getStyles = createStyles<NotificationSelector, typeof props>({
    name: "Notification",
    classes: NotificationClasses,
    props,
    varsResolver: (theme, { radius, color }) => ({
      root: {
        "--notification-radius": radius === undefined ? undefined : getRadius(radius),
        "--notification-color": color ? getThemeColor(color, theme) : undefined
      }
    })
  })
  const loaderStyles = getStyles("loader")
  const closeStyles = getStyles("closeButton")

  const description = styled(h.div, getStyles, "description", { mod: { "data-with-title": present(title) } })
  return description.forward((descriptionNode) =>
    applyBox(h.div, getStyles("root"), {
      mod: [{ "data-with-icon": present(icon) || loading, "data-with-border": props.withBorder }, props.mod],
      box: props,
      theme,
      attrs: { role: props.role || "alert" }
    }).children(
      present(icon) && !loading && styled(h.div, getStyles, "icon").children(icon),
      loading === true &&
        Loader(h, {
          size: 28,
          color: props.color,
          theme,
          className: loaderStyles.className,
          style: loaderStyles.style,
          attributes: { root: loaderStyles.attributes },
          // Mantine spreads `loaderProps` after the loader's styles: its className and style win.
          ...props.loaderProps
        }),
      styled(h.div, getStyles, "body").children(
        present(title) && styled(h.div, getStyles, "title").children(title),
        descriptionNode
      ),
      props.withCloseButton === true &&
        CloseButton(h, {
          iconSize: 16,
          theme,
          ...props.closeButtonProps,
          unstyled: props.unstyled,
          onPress: props.onClose,
          className: closeStyles.className,
          style: closeStyles.style,
          attrs: { ...props.closeButtonProps?.attrs, ...closeStyles.attributes }
        })
    )
  )
}
