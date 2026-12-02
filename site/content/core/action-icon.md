---
title: ActionIcon
description: Icon button
group: Buttons
props: ActionIcon, ActionIconGroup, ActionIconGroupSection
styles: ActionIcon, ActionIconGroup
upstream: core/action-icon
source: components/ActionIcon.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `onClick` is `onPress`, the message a press sends. `ActionIcon` returns the builder of its icon, so `.children(...)` lands where Mantine puts `children`.
:::

::Gradient{component="ActionIcon"}

::Demo{id="gradient"}

## Size

You can use any valid CSS value in the `size` option, which is used to set the `width`, `min-width`, `min-height` and `height`
properties. Note that the `size` option does not control the child [icon](https://mantine.dev/guides/icons/) size – you need to
set it manually on the icon component. When `size` is a number, the value is treated as `px` units and
converted to [rem](/styles/rem) units.

::Demo{id="size"}

If you want `ActionIcon` to have the same size as Mantine inputs, use the `size: "input-sm"` option:

::Demo{id="input-size"}

## Disabled state

To make `ActionIcon` disabled, set the `disabled` option. This will prevent any interactions with the button
and add disabled styles. If you want the button to just look disabled but still be interactive,
set the `data-disabled` option instead. Note that disabled styles are the same for all variants.

::Demo{id="disabled"}

## Disabled state when ActionIcon is link

The `<a />` element does not support the `disabled` attribute. To make `ActionIcon` disabled when it is
rendered as a link, set the `data-disabled` option instead.

::Demo{id="disabled-link"}

:::Note{tone="port" title="Effect UI"}
Mantine's demo also prevents the default behavior in `onClick`. The port's `data-disabled` does that itself: the clicks are cancelled and send nothing.
:::

## Customize disabled styles

To customize disabled styles, it is recommended to use both `&:disabled` and `&[data-disabled]`
selectors:

- `&:disabled` is used to style the button when the `disabled` option is set and
  also when the button is disabled by the parent component (for example, when the `disabled` attribute is set on a
  `<fieldset />` element which contains `ActionIcon`).
- `&[data-disabled]` is used to style the button when it is not actually disabled but should look like
  it is (for example, `data-disabled` should be used if you need to use [Tooltip](/core/tooltip) with a disabled `ActionIcon`
  or when `ActionIcon` is used as a link)

::Demo{id="disabled-styles"}

## Disabled button with Tooltip

Browsers don't send pointer events to a disabled `button`, so a [Tooltip](/core/tooltip) on a
disabled `ActionIcon` would never close. Set the `data-disabled` option on `ActionIcon`
instead of `disabled`. `ActionIcon` is not actually disabled, but the port cancels its clicks, so it
sends no `onPress`.

::Demo{id="disabled-tooltip"}

## Loading state

When the `loading` option is set, `ActionIcon` will be disabled and a [Loader](/core/loader) with overlay will be rendered
in the center of the button. The [Loader](/core/loader) color depends on the `ActionIcon` variant.

::Demo{id="loading"}

:::Note{tone="port" title="Effect UI"}
The loader's transition is a child component, which Effect UI identifies by key: give the `ActionIcon` a `key` to animate it. Without one, the loader shows in its settled state.
:::

## Loader props

You can customize the [Loader](/core/loader) with the `loaderProps` option, which accepts all options that the
[Loader](/core/loader) component has:

::Demo{id="loader-props"}

## Add custom variants

To add new `ActionIcon` variants, use the [data-variant](/styles/variants-sizes) attribute.
Usually new variants are added to the [theme](/theming/theme-object). This way they are
available in all `ActionIcon` components in your application.

::Demo{id="custom-variant"}

## Customize variants colors

You can customize colors for `ActionIcon` and other components variants by adding
[variantColorResolver](/theming/colors#colors-variant-resolver) to the theme you pass to `createMantine`.

::Demo{id="variant-colors-resolver"}

::AutoContrast{component="ActionIcon"}

::Demo{id="auto-contrast"}

## Add custom sizes

`ActionIcon` sizes are defined by `--ai-size-{x}` CSS variables. The easiest way to add new sizes is to
define additional `--ai-size-{x}` variables on the `root` element:

::Demo{id="custom-size"}

## ActionIcon.Group

`ActionIcon.Group` is `ActionIconGroup`:

::Demo{id="group"}

`ActionIconGroup` renders with `role="group"`. When the group represents a meaningful set of actions, give it an accessible name with `aria-label` (or `aria-labelledby`) so screen readers can announce its purpose:

```ts
import { ActionIconGroup } from "mantine-effect"

const view = (h) =>
  ActionIconGroup(h).attr("aria-label", "Text formatting").children(
    // ...ActionIcon components
  )
```

Note that you must not wrap child `ActionIcon` components with any additional elements:

```ts
import { ActionIcon, ActionIconGroup } from "mantine-effect"

// Will not work correctly
const view = (h) =>
  ActionIconGroup(h).children(
    h.div.children(ActionIcon(h).children("This will not work")),
    ActionIcon(h).children("ActionIcons will have incorrect borders")
  )
```

## ActionIcon.GroupSection

Use the `ActionIconGroupSection` component to render sections that are not `ActionIcon` inside `ActionIconGroup`:

::Demo{id="group-section"}

::Polymorphic{component="ActionIcon" defaultElement="button" changeToElement="a" withNext="true"}

::GetElementRef{component="ActionIcon" refType="button"}

## Accessibility

To make `ActionIcon` accessible for screen readers, you need to either set `aria-label` or
use the [VisuallyHidden](/core/visually-hidden) component:

```ts
import { ActionIcon, VisuallyHidden } from "mantine-effect"
import { HeartIcon } from "#icons"

const view = (h) => [
  ActionIcon(h, { "aria-label": "Like post" }).children(HeartIcon(h)),
  ActionIcon(h).children(VisuallyHidden(h).children("Like post"), HeartIcon(h))
]
```
