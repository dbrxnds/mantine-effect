/**
 * Notifications — Mantine's notifications system (`@mantine/notifications`:
 * the `Notifications` container and `notifications.show/update/hide`) on
 * Effect UI, built on the `@effect/ui-kit` headless `ToastProvider`, each
 * toast drawn as Mantine's `Notification` card.
 *
 * Upstream: `@mantine/notifications` (container and store) and
 * `@mantine/core/components/Notification` (the card). The card has the
 * same DOM (`root > [icon | loader] body(title, description)
 * [closeButton]`), classes, data attributes and CSS variables as Mantine's
 * `Notification` (`--notification-radius`, `--notification-color`).
 *
 * The kit's provider owns the list, the timers (paused on hover/focus), the
 * ARIA and the keyboard (F6 into the stack, Escape closes the focused one).
 * `Notifications` draws the provider around the app, so any component under
 * it posts with `$.send(NotificationsProvider, showNotification({...}))`:
 *
 *   Notifications(h, {
 *     position: "top-right",
 *     types: { success: { color: "teal" }, error: { color: "red" } },
 *     children: App(h, {})
 *   })
 *
 *   // in a component below it
 *   ClickedSave: ($) => $.send(NotificationsProvider, showNotification({ id: "saved", title: "Saved", message: "Your note was saved", type: "success" }))
 *
 * `updateNotification(id, changes)` and `hideNotification(id)` build the
 * other two requests. `loading: true` is the kit's `type: "loading"` (no
 * timeout, Mantine's loader in place of the icon).
 *
 * Declared divergences:
 * - A notification's content is strings (`title`, `message`) and a `type`:
 *   the kit keeps the list in its Model, which holds Schema data, not view
 *   nodes or colors. Mantine's per-notification `color`, `icon`, `radius`,
 *   `withBorder`, `withCloseButton` and `loading` come from the `types` map
 *   keyed by `type` (the `loading` type shows the loader).
 * - `@mantine/notifications` (and its CSS) isn't a dependency, so the
 *   container has its static class `mantine-Notifications-root` and
 *   `data-position`, and its layout inline (fixed to `position`,
 *   `containerWidth` wide, `--mantine-spacing-md` from the edges, a column
 *   with `--mantine-spacing-md` gaps). It's the kit's viewport, a
 *   `popover="manual"` landmark region in the top layer (stays above modals).
 *   No enter/exit transitions; `transitionDuration` isn't ported.
 * - Each card is the kit's toast root (`role="dialog"`, `alertdialog` for
 *   `priority: "high"`) where Mantine's is `role="alert"`; the kit adds
 *   `data-type`, `data-expanded`, `--toast-*` and ids.
 * - `notifications.clean()`/`cleanQueue()` aren't ported; `limit` is the
 *   kit's (the extra ones are kept, inert, until others close).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { type ToastData, ToastProvider, type ToastRequest } from "@effect/ui-kit"
import { getThemeColor } from "../core/color.ts"
import { NotificationClasses } from "../core/classes.ts"
import { applyBox, createStyles, styled, type StylesApiProps, type ThemeProps } from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, type MantineRadius, rem } from "../core/units.ts"
import { CloseButton } from "./CloseButton.ts"
import { Loader } from "./Loader.ts"

/** The kit owner components send notification requests to. */
export const NotificationsProvider = ToastProvider

export type NotificationsPosition = "top-left" | "top-right" | "top-center" | "bottom-left" | "bottom-right" | "bottom-center"

export type NotificationsSelector = "root" | "icon" | "loader" | "body" | "title" | "description" | "closeButton"

/** How a notification of one `type` looks: Mantine's per-notification props. */
export interface NotificationStyle<Msg> {
  readonly color?: string | undefined
  readonly icon?: View.Input<Msg> | undefined
  readonly radius?: MantineRadius | undefined
  readonly withBorder?: boolean | undefined
  /** `true` by default. */
  readonly withCloseButton?: boolean | undefined
  readonly className?: string | undefined
}

/** What `showNotification` takes: Mantine's `NotificationData`, as Schema data. */
export interface NotificationData {
  readonly id: string
  readonly title?: string | undefined
  readonly message?: string | undefined
  /** Picks a style from `types`; `loading` shows the loader and never times out. */
  readonly type?: string | undefined
  /** Shows the loader and never times out (the kit's `type: "loading"`). */
  readonly loading?: boolean | undefined
  /** Milliseconds, or `false` to stay until closed. */
  readonly autoClose?: number | false | undefined
  readonly priority?: "low" | "high" | undefined
}

const toToast = (data: NotificationData): ToastData => ({
  id: data.id,
  ...(data.title === undefined ? {} : { title: data.title }),
  ...(data.message === undefined ? {} : { description: data.message }),
  ...(data.loading ? { type: "loading" } : data.type === undefined ? {} : { type: data.type }),
  ...(data.autoClose === undefined ? {} : { timeout: data.autoClose === false ? 0 : data.autoClose }),
  ...(data.priority === undefined ? {} : { priority: data.priority })
})

/** Mantine's `notifications.show`: the request to send to `NotificationsProvider`. */
export const showNotification = (data: NotificationData): ToastRequest => ({ _tag: "RequestedAdd", toast: toToast(data) })

/** Mantine's `notifications.update`: changes the fields it names. */
export const updateNotification = (id: string, changes: Omit<NotificationData, "id">): ToastRequest => {
  const { id: _, ...toast } = toToast({ ...changes, id })
  return { _tag: "RequestedUpdate", id, ...toast }
}

/** Mantine's `notifications.hide`. */
export const hideNotification = (id: string): ToastRequest => ({ _tag: "RequestedClose", id })

export interface NotificationsOptions<Msg, R = never> extends ThemeProps, StylesApiProps<NotificationsSelector> {
  /** `bottom-right` by default. */
  readonly position?: NotificationsPosition | undefined
  /** Milliseconds, `4000` by default; `false` keeps notifications until closed. */
  readonly autoClose?: number | false | undefined
  /** How many show at once, `5` by default. */
  readonly limit?: number | undefined
  /** `440` by default. */
  readonly containerWidth?: number | string | undefined
  /** Styles by notification `type`. */
  readonly types?: Readonly<Record<string, NotificationStyle<Msg>>> | undefined
  /** Sent when the user (or the timeout) closes a notification. */
  readonly onClose?: ((id: string) => Msg | undefined) | undefined
  /** The app: components under it can send to `NotificationsProvider`. */
  readonly children?: View.Input<Msg, R> | undefined
}

/** Applies the kit's toast parts to a card; identity when drawn outside a provider. */
export interface NotificationParts {
  readonly root: <B>(element: B) => B
  readonly title: <B>(element: B) => B
  readonly description: <B>(element: B) => B
  readonly close: <B>(element: B) => B
}

const identity: NotificationParts = { root: (b) => b, title: (b) => b, description: (b) => b, close: (b) => b }

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

/**
 * Mantine's `Notification` card for one notification, with the kit's
 * parts applied (`parts`), as `Notifications` draws it.
 */
export const NotificationCard = <Msg>(
  h: Html.H<Msg>,
  options: NotificationStyle<Msg> & StylesApiProps<NotificationsSelector> & ThemeProps & {
    readonly title?: string | undefined
    readonly message?: string | undefined
    readonly loading?: boolean | undefined
  },
  parts: NotificationParts = identity
) => {
  const theme: MantineTheme | undefined = options.theme
  const getStyles = createStyles<NotificationsSelector, typeof options>({
    name: "Notification",
    classes: NotificationClasses,
    props: options,
    varsResolver: (t, { radius, color }) => ({
      root: {
        "--notification-radius": radius === undefined ? undefined : getRadius(radius),
        "--notification-color": color ? getThemeColor(color, t) : undefined
      }
    })
  })
  const { icon, loading, title } = options
  const loaderStyles = getStyles("loader")
  const closeStyles = getStyles("closeButton")
  return parts.root(
    applyBox(h.div, getStyles("root"), {
      mod: { "data-with-icon": present(icon) || loading, "data-with-border": options.withBorder },
      theme,
      // Mantine's `role="alert"`; the kit's toast root writes its own role over it.
      attrs: { role: "alert" }
    })
  ).children(
    present(icon) && !loading && styled(h.div, getStyles, "icon").children(icon),
    loading === true &&
      Loader(h, {
        size: 28,
        color: options.color,
        theme,
        className: loaderStyles.className,
        style: loaderStyles.style as Html.Style
      }),
    styled(h.div, getStyles, "body").children(
      present(title) && parts.title(styled(h.div, getStyles, "title")).children(title),
      parts.description(styled(h.div, getStyles, "description", { mod: { "data-with-title": present(title) } }))
        .children(options.message)
    ),
    options.withCloseButton !== false &&
      parts.close(
        CloseButton(h, {
          iconSize: 16,
          theme,
          unstyled: options.unstyled,
          className: closeStyles.className,
          style: closeStyles.style as Html.Style
        })
      )
  )
}

const placement = (position: NotificationsPosition, width: string): string => {
  const [vertical, horizontal] = position.split("-") as ["top" | "bottom", "left" | "right" | "center"]
  const edge = "var(--mantine-spacing-md)"
  const x = horizontal === "center"
    ? "left:50%;right:auto;transform:translateX(-50%)"
    : horizontal === "left"
    ? `left:${edge};right:auto`
    : `right:${edge};left:auto`
  const y = vertical === "top" ? `top:${edge};bottom:auto` : `bottom:${edge};top:auto`
  return `position:fixed;${y};${x};margin:0;border:0;padding:0;background:transparent;color:inherit;overflow:visible;` +
    `width:${width};max-width:calc(100% - ${edge} * 2);display:flex;flex-direction:${vertical === "top" ? "column" : "column-reverse"};gap:${edge}`
}

interface KitToastParts {
  readonly toasts: ReadonlyArray<{ readonly id: string; readonly title?: string | undefined; readonly description?: string | undefined; readonly type?: string | undefined }>
  readonly viewport: <B>(element: B) => B
  readonly root: <B>(options: { readonly element: B; readonly toast: unknown }) => B
  readonly title: <B>(options: { readonly element: B; readonly toast: unknown }) => B
  readonly description: <B>(options: { readonly element: B; readonly toast: unknown }) => B
  readonly close: <B>(options: { readonly element: B; readonly toast: unknown }) => B
}

/** Mantine's `Notifications` container, as the kit's `ToastProvider` around `children`. */
export const Notifications = <Msg, R = never>(h: Html.H<Msg>, options: NotificationsOptions<Msg, R> = {}) => {
  const position = options.position ?? "bottom-right"
  const width = rem(options.containerWidth ?? 440)
  const onClose = options.onClose
  return ToastProvider(h, {
    props: {
      timeout: options.autoClose === false ? 0 : options.autoClose ?? 4000,
      limit: options.limit ?? 5
    },
    onEmit: { Dismissed: ({ id }) => onClose?.(id) },
    view: (provider) => {
      const kit = provider as unknown as KitToastParts
      return h.div.style({ display: "contents" }).children(
        options.children,
        kit.viewport(
          h.div.class("mantine-Notifications-root").attrs({ "data-position": position, style: placement(position, width) })
        ).children(
          kit.toasts.map((toast) => {
            const style = toast.type === undefined ? {} : options.types?.[toast.type] ?? {}
            return NotificationCard(h, {
              ...style,
              theme: options.theme,
              classNames: options.classNames,
              styles: options.styles,
              unstyled: options.unstyled,
              title: toast.title,
              message: toast.description,
              loading: toast.type === "loading"
            }, {
              root: (element) => kit.root({ element, toast }),
              title: (element) => kit.title({ element, toast }),
              description: (element) => kit.description({ element, toast }),
              close: (element) => kit.close({ element, toast })
            })
          })
        )
      )
    }
  })
}
