---
title: Notifications system
description: Mantine notifications system
group: Extensions
package: @mantine/notifications
props: Notifications
styles: Notifications
upstream: x/notifications
source: components/Notifications.ts
---

## Installation

:::Note{tone="port" title="Effect UI"}
There is no separate package to install: `mantine-effect` includes the notifications system, and
`Notifications`, `NotificationsProvider` and the `notifications` request builders are exported from it.
:::

After installation import package styles at the root of your application:

```ts
// Mantine's core styles, then the notifications styles
import "mantine-effect/styles.css"
```

:::Note{tone="port" title="Effect UI"}
`mantine-effect/styles.css` imports `@mantine/core/styles.css` and then
`@mantine/notifications/styles.css`, in that order, so one import covers both.
:::

Add the `Notifications` component anywhere in your application. Note that:

- It is required to render the `Notifications` component inside [MantineProvider](/theming/mantine-provider/)
- `Notifications` is drawn around your app: it takes the app as its `children`, so that the components in it can send requests to it, and draws the notifications after them
- You should not render multiple `Notifications` components – if you do that, a request reaches only the nearest one above the component that sends it

```ts
import { MantineProvider, Notifications } from "mantine-effect"

const view = (h) =>
  MantineProvider(h, {
    view: () =>
      Notifications(h, {
        children: App(h, {}) // Your app here
      })
  })
```

All set! You can now use all notification system features.

::Demo{id="base"}

## Do not forget to import styles

Have you followed the installation instructions above but something is not working
(`position` option not working, notifications are stuck at the bottom)?
You've fallen into the trap of not importing notification styles!
To fix the issue, import notification styles at the root of your application:

```ts
import "mantine-effect/styles.css"
```

## Functions

The package exports a `notifications` object with the following functions:

- `notifications.show` – adds a given notification to the notifications list or queue, depending on the current state and `limit`
- `notifications.hide` – removes a notification with the given `id` from the notifications state and queue
- `notifications.update` – updates a notification that was previously added to the state or queue
- `notifications.promise` – shows a loading notification and updates it with success or error state when the given work settles
- `notifications.updateState` – replaces the notifications state and queue with a list built from the current state
- `notifications.clean` – removes all notifications from the notifications state and queue
- `notifications.cleanQueue` – removes all notifications from the queue

:::Note{tone="port" title="Effect UI"}
The notifications state is the Model of `NotificationsProvider`, the component `Notifications`
draws. These functions don't change it: each builds a request message, and a component under
`Notifications` sends it from its `update` with `$.send(NotificationsProvider, request)`. The request
reaches the nearest `Notifications` above the component.
:::

All functions can be imported from `mantine-effect` and can be used in the `update` of any component under `Notifications`:

```ts
import { NotificationsProvider, notifications } from "mantine-effect"

// in a component's update
ClickedSave: ($) => $.send(NotificationsProvider, notifications.show({ message: "Saved" }))
```

You can also import these functions separately:

```ts
// alias functions
import {
  cleanNotifications, // notifications.clean
  cleanNotificationsQueue, // notifications.cleanQueue
  hideNotification, // notifications.hide
  promiseNotification, // notifications.promise
  showNotification, // notifications.show
  updateNotification, // notifications.update
  updateNotificationsState // notifications.updateState
} from "mantine-effect"
```

## Notification props

`notifications.show` and `notifications.update` functions can be called with an object that has the following properties:

- `id` – notification id, it is used to update and remove notifications; by default, an id is generated
- `position` – notification position; by default, the value from the `position` option of the `Notifications` component is used
- `withBorder` – determines whether the notification should have a border
- `withCloseButton` – determines whether the close button should be visible
- `allowClose` – determines whether notification can be closed with close button, drag or horizontal scroll swipe, `true` by default
- `autoClose` – defines timeout in ms after which the notification will be automatically closed; use `false` to disable auto close
- `withAutoCloseProgress` – determines whether a progress line that fills up until the notification auto closes is displayed at the bottom of the notification; overrides `withAutoCloseProgress` option of the `Notifications` component
- `autoCloseProgressPosition` – position of the auto close progress line, `top` or `bottom`; overrides `autoCloseProgressPosition` option of the `Notifications` component
- `priority` – display priority used when the number of active notifications exceeds `limit`; higher numbers are shown first, defaults to `0`
- `message` – the notification body
- `type` – the key of the notification's rich content in the `types` option of `Notifications`
- `color, title, radius, className, style, loading` – passed down to the [Notification](/core/notification/) component

:::Note{tone="port" title="Effect UI"}
A notification is Schema data, stored in the provider's Model, so its properties are strings,
numbers and flags. Content that isn't data – an `icon`, a `title` or `message` that isn't a string,
`classNames`, `styles`, `loaderProps`, `closeButtonProps`, `renderNotification` – is set by type: give
the notification a `type`, and `Notifications` takes that content from its `types` option.

`notifications.show` returns nothing: give the notification an `id` to update or hide it later.
Mantine's per-notification `onOpen` and `onClose` callbacks are the `onOpen` and `onClose` options of
`Notifications`, which map the notification's data to your message.
:::

```ts
import { Notifications, NotificationsProvider, notifications } from "mantine-effect"
import { XIcon } from "#icons"

// Content by type, on your Notifications
Notifications(h, {
  types: { compromised: { icon: XIcon(h) } },
  onOpen: (notification) => Msg.OpenedNotification({ id: notification.id }),
  onClose: (notification) => Msg.ClosedNotification({ id: notification.id }),
  children: App(h, {})
})

// Bare minimum – message is required for all notifications
$.send(NotificationsProvider, notifications.show({ message: "Hello" }))

// Most used notification props
$.send(
  NotificationsProvider,
  notifications.show({
    id: "hello-there",
    position: "bottom-center",
    withCloseButton: true,
    allowClose: true,
    autoClose: 5000,
    withAutoCloseProgress: true,
    title: "You've been compromised",
    message: "Leave the building immediately",
    color: "red",
    type: "compromised",
    className: "my-notification-class",
    style: { backgroundColor: "red" },
    loading: false
  })
)
```

Notifications preview (`message` used as the card's children):

::Demo{id="configurator"}

## Dismiss interactions

Notifications can be dismissed by dragging them left or right, or with a horizontal scroll swipe
while hovered.

Use `allowDragDismiss` and `allowScrollDismiss` on `Notifications` to disable either interaction:

```ts
import { Notifications } from "mantine-effect"

const view = (h) => Notifications(h, { allowDragDismiss: false, allowScrollDismiss: false, children: App(h, {}) })
```

To make a specific notification non-dismissible, set `allowClose: false` in
`notifications.show` or `notifications.update`. This hides the close button and disables
drag/scroll dismissal for that notification.

## Customize notification styles

You can use `style`, `className` or [Styles API](/styles/styles-api/) `classNames`, `styles` options to customize notification styles.
Usually, it is better to override [Notification](/core/notification) styles with the `classNames` option in the [theme object](/theming/theme-object/).

:::Note{tone="port" title="Effect UI"}
`classNames` and `styles` aren't data, so they come from the notification's `type`. The demo draws its
own `Notifications` to hold its `types`; an app sets `types` on its one `Notifications`.
:::

::Demo{id="customize"}

## Notifications container position

You can define the notification position in the `notifications.show` function. Possible `position` values:

- `top-left`
- `top-right`
- `top-center`
- `bottom-left`
- `bottom-right`
- `bottom-center`

::Demo{id="position"}

The `position` can be defined on the `Notifications` component.
In the following example, notifications will be displayed in the top right corner of the screen
if `position` is not defined in the `notifications.show` function:

```ts
import { Notifications } from "mantine-effect"

const view = (h) => Notifications(h, { position: "top-right", zIndex: 1000, children: App(h, {}) })
```

## Limit and queue

You can limit the maximum number of notifications that are displayed at a time by setting
the `limit` option on `Notifications`:

```ts
import { Notifications } from "mantine-effect"

const view = (h) => Notifications(h, { limit: 5, children: App(h, {}) })
```

All notifications added after the `limit` was reached are added to the queue
and displayed when a notification from the current state is hidden.

::Demo{id="limit"}

## Priority

By default, notifications are distributed between the visible state and the queue in
insertion order (FIFO): the first `limit` notifications are visible and the rest wait
in the queue. Set the `priority` property in `notifications.show` or `notifications.update`
to control which notifications take the visible slots when there are more active
notifications than the `limit` allows.

- Notifications with a higher `priority` are shown before notifications with a lower one.
- Notifications with equal `priority` keep insertion order (FIFO).
- `priority` defaults to `0`, so notifications without it behave exactly as before.
- Within the visible set, higher priority notifications are rendered first.

When a high priority notification is added while the visible state is already at `limit`,
it takes a visible slot and the lowest priority visible notification is moved into the queue –
even if it was already displayed. Priority is applied independently for each position.

Note that a notification that is moved from the visible state back into the queue is unmounted
and mounted again when it returns to a visible slot, so `onOpen` is sent each time it
becomes visible.

In the following example the `Notifications` component uses `limit: 1`. Show a low priority
notification first, then a high priority one: the high priority notification replaces the
low priority one, which is moved to the queue and shown again once the high priority
notification is closed.

:::Note{tone="port" title="Effect UI"}
Mantine's demo uses a dedicated store (`createNotificationsStore`). Here the store is the
`Notifications` instance: the demo draws a dedicated one with `limit: 1`, and its buttons are a
component inside it, so their requests reach it.
:::

::Demo{id="priority"}

## Remove notifications from state and queue

To remove a specific notification from state or queue, use the `notifications.hide` function:

```ts
import { NotificationsProvider, notifications } from "mantine-effect"

// in a component's update
$.send(NotificationsProvider, notifications.show({ id: "hello", message: "Hello!" }))
// later
$.send(NotificationsProvider, notifications.hide("hello"))
```

Use the `notifications.cleanQueue` function to remove all notifications from the queue and
`notifications.clean` to remove all notifications both from the state and queue:

::Demo{id="clean"}

## Update notification

:::Note{tone="port" title="Effect UI"}
The icon of the updated notification comes from its `type`, so the demo draws its own `Notifications`
with that type. Mantine's `setTimeout` is a Command.
:::

::Demo{id="update"}

## Promise

Use `notifications.promise` to display a loading notification while work is pending
and update it with success or error state once it settles. It takes an object with `loading`, `success`
and `error` notifications.

State objects accept all [notification props](#notification-props) except `id`.
`notifications.promise` applies the following defaults, all of them can be overridden
in the corresponding state object:

- `loading` – `loading: true`, `autoClose: false`
- `success` – `color: 'teal'`, `loading: false`, `autoClose` is reset to the default value
- `error` – `color: 'red'`, `loading: false`, `autoClose` is reset to the default value

All three states are displayed in the same notification, props that are not set in the next state
are kept from the previous one. For example, if `title` is set only in `loading`, it is also displayed
in `success` and `error` states.

:::Note{tone="port" title="Effect UI"}
There are no promises in an `update`: the work is a Command. `notifications.promise` is its three
requests, `pending`, `resolved` and `rejected`. Send `pending` when you run the Command, and `resolved`
or `rejected` from the message its result sends, building `success` or `error` from that result. Each
takes the notification's `id`, which the three share. A `switch` Command lets the newest run win, as
Mantine ignores the result of a previous promise with the same `id`.
:::

::Demo{id="promise"}

If the loading notification was closed before the work settled, the `success` or `error` state
is shown as a new notification. Use the same `id` for consecutive runs:

```ts
import { NotificationsProvider, notifications } from "mantine-effect"

const saving = { id: "save-user", loading: { message: "Saving user" } }

// in a component's update
ClickedSave: ($) =>
  $.send(NotificationsProvider, notifications.promise.pending(saving)).run(SaveUser.make({ values: $.model.values })),
SucceededSaveUser: ($, { user }) =>
  $.send(NotificationsProvider, notifications.promise.resolved({ ...saving, success: { message: `${user.name} was saved` } })),
FailedSaveUser: ($) =>
  $.send(NotificationsProvider, notifications.promise.rejected({ ...saving, error: { message: "Failed to save user" } }))
```

## Auto close

You can configure the auto close timeout with `Notifications`:

```ts
import { Notifications } from "mantine-effect"

// All notifications will be closed automatically in 4000ms
const view = (h) => Notifications(h, { autoClose: 4000, children: App(h, {}) })
```

Or per notification in the `notifications.show`/`notifications.update` functions:

```ts
import { NotificationsProvider, notifications } from "mantine-effect"

$.send(
  NotificationsProvider,
  notifications.show({
    message: "I will close in 500ms seconds",
    autoClose: 500
  })
)

$.send(
  NotificationsProvider,
  notifications.update({
    id: "hello",
    message: "I will never close",
    autoClose: false
  })
)
```

`notifications.show` and `notifications.update` functions' `autoClose` prop has higher priority.

::Demo{id="autoclose"}

## Auto close progress

Set the `withAutoCloseProgress` option on the `Notifications` component to display a progress line
at the bottom of every notification that auto closes. The line fills up over the auto close
timeout and reaches 100% right before the notification is closed:

```ts
import { Notifications } from "mantine-effect"

const view = (h) => Notifications(h, { withAutoCloseProgress: true, children: App(h, {}) })
```

The `Notifications` option sets the default for all notifications, it can be overridden for
individual notifications with the `withAutoCloseProgress` property in `notifications.show`
and `notifications.update` functions.

Note that:

- The progress line is not displayed for notifications with `autoClose: false`
- The progress line fades out when the auto close timer is paused (for example, when the notification is hovered) and fades back in, starting over, when the timer is restarted
- The progress line uses notification `color`
- The progress line is a part of the default notification rendering, it is not displayed for notifications rendered with `renderNotification`
- Use `progress` [Styles API](/styles/styles-api/) selector of the `Notifications` component to customize the line, for example, to change its height or color

::Demo{id="auto-close-progress"}

## Auto close progress position

By default, the progress line is displayed at the bottom of the notification. Set
`autoCloseProgressPosition: "top"` on the `Notifications` component to display it at the top
of every notification. The same option in `notifications.show` and `notifications.update`
functions overrides the `Notifications` option for an individual notification:

::Demo{id="auto-close-progress-position"}

## Pause auto close on hover

By default, hovering over any notification pauses the auto close timer of all
visible notifications. You can change this behavior with the `pauseResetOnHover` option:

- `pauseResetOnHover: "all"` (default) – pauses auto close for all notifications when any notification is hovered
- `pauseResetOnHover: "notification"` – pauses auto close only for the hovered notification

```ts
import { Notifications } from "mantine-effect"

const view = (h) => Notifications(h, { pauseResetOnHover: "notification", children: App(h, {}) })
```

## Custom notification rendering

Use the `renderNotification` option on the `Notifications` component, or per notification type in its
`types`, to completely replace the default notification with custom content. All animations (enter, exit,
drag dismiss, scroll dismiss) are preserved for custom notifications:

:::Note{tone="port" title="Effect UI"}
A notification's own `renderNotification` is content, so it is set by `type`. The demo draws its own
`Notifications` with that type. The Reply and Dismiss buttons are a small component drawn in the
notification, so their `notifications.hide` request reaches that `Notifications`.
:::

::Demo{id="render-notification"}

## Stacked layout

Set `layout: "stacked"` on the `Notifications` component to display notifications in a stacked layout
where only the latest notification is fully visible, and older notifications peek out behind it.

The stack expands when it is hovered with a mouse, when keyboard focus moves into it, and when it is
tapped on a touch device – a tap outside collapses it again. While collapsed, the notifications behind
the first one are `inert`: they are not focusable and are hidden from screen readers.

Note: the stacked demo uses a separate `Notifications` to avoid affecting other notifications on the page.

::Demo{id="stacked"}

## Subscribe to notifications state

You can read the notifications state from any component under `Notifications`: list
`NotificationsProvider` in the component's `reads`, as Mantine's `useNotifications` hook does.
The value is an object with `notifications` and `queue` arrays. The `notifications`
array contains all notifications that are currently displayed; `queue` contains
notifications that are waiting to be displayed.

::Demo{id="store"}
