---
title: Avatar
description: Display user profile image, initials or fallback icon
group: Data display
props: Avatar, AvatarGroup
styles: Avatar
upstream: core/avatar
source: components/Avatar.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
With a `src`, Mantine keeps whether the image failed to load in React state and falls back to the placeholder.
Here that state lives in a small headless component that `Avatar` mounts when you give it a `key`. Without a
`key`, the avatar renders the image and sends `onImageError` when it fails, so you can drop `src` to show
the placeholder.
:::

## Initials

To display initials instead of the default placeholder, set the `name` option
to the name of the person, for example, `name: "John Doe"`. If the name
is set, you can use `color: "initials"` to generate a color based on the name:

::Demo{id="initials"}

## Allowed initials colors

By default, all colors from the default theme are allowed for initials. You can restrict them
by providing the `allowedInitialsColors` option with an array of colors. Note that the default colors
array does not include custom colors defined in the theme – you need to provide them manually
if needed.

::Demo{id="allowed-colors"}

## Placeholder

If the image cannot be loaded or is not provided, `Avatar` will display a placeholder instead. By default,
the placeholder is an icon, but it can be changed to any content with `.children(…)`:

::Demo{id="placeholders"}

## Variants

::Demo{id="configurator"}

## Avatar.Group

The `AvatarGroup` component combines multiple avatars into a stack:

::Demo{id="group"}

:::Note{tone="port" title="Effect UI"}
`Avatar.Group` is `AvatarGroup`. Mantine's avatars learn that they are in a group from React context;
here pass `withinGroup: true` to each `Avatar` in the group.
:::

Note that you must not wrap child `Avatar` components with any additional elements:

```ts
import { Avatar, AvatarGroup } from "mantine-effect"

// Will not work correctly
const view = (h) =>
  AvatarGroup(h, { spacing: "sm" }).children(
    h.div.children(Avatar(h, { src: "image.png", radius: "xl", withinGroup: true })),
    Avatar(h, { src: "image.png", radius: "xl", withinGroup: true }),
    Avatar(h, { src: "image.png", radius: "xl", withinGroup: true }),
    Avatar(h, { radius: "xl", withinGroup: true }).children("+5")
  )
```

Example of usage with [Tooltip](/core/tooltip/):

::Demo{id="group-tooltip"}

:::Note{tone="port" title="Effect UI"}
In Mantine, an `Avatar` can be a `Tooltip`'s child directly. Here a `Tooltip` attaches its target's handlers
to the builder it is given, and `Avatar` returns its placeholder builder (where `.children(…)` lands), so with
an image the handlers would land on an element that isn't rendered. The demo gives each tooltip a plain flex
`div` around the avatar as its target.
:::

::Polymorphic{component="Avatar" defaultElement="div" changeToElement="button" withNext="true"}

Example of using `Avatar` as a link:

::Demo{id="link"}

## Accessibility

Avatar renders an `<img />` HTML element. Set the `alt` option to describe the image –
it is also used as the `title` attribute for the avatar placeholder when the image cannot be loaded.

```ts
import { Avatar } from "mantine-effect"

// ❌ No alt for image
Avatar(h, { src: "./image.png" })

// ✅ alt is set
Avatar(h, { src: "./image.png", alt: "Rob Johnson" })

// ✅ title is not required, but still recommended
Avatar(h).children("RJ")

// ✅ title is set on placeholder
Avatar(h, { alt: "Rob Johnson" }).children("RJ")
```
