---
title: Notification
description: Show dynamic notifications and alerts to user, part of notifications system
group: Feedback
props: Notification
styles: Notification
upstream: core/notification
source: components/Notification.ts
---

## Usage

Notification is a base component for the notification system.
Build your own or use the [@mantine/notifications](/x/notifications/) package.

:::Note{tone="port" title="Effect UI"}
The close button sends the message you give `onClose`: the Model that renders the notification
decides whether it stays.
:::

::Demo{id="configurator"}

## Notifications system features

When you use [@mantine/notifications](/x/notifications/), notifications can be dismissed by:

- dragging them left or right
- horizontal scroll swipe while hovered

You can disable these interactions on the `Notifications` component with
`allowDragDismiss: false` and `allowScrollDismiss: false`.

See the [notifications package documentation](/x/notifications/) for configuration details.

## With icon

::Demo{id="icon"}

::StylesApiSelectors{component="Notification"}

::Demo{id="styles-api"}

## Accessibility

To support screen readers, set the close button's aria-label or title with `closeButtonProps`:

```ts
import { Notification } from "mantine-effect"

const view = (h) =>
  Notification(h, {
    closeButtonProps: { "aria-label": "Hide notification" }
  })
```
