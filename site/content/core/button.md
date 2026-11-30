---
title: Button
description: Button component to render button or link
group: Buttons
props: Button, ButtonGroup, ButtonGroupSection
styles: Button, ButtonGroup, ButtonGroupSection
upstream: core/button
source: components/Button.ts
---

## Usage

::Demo{id="configurator"}

:::Note{tone="port" title="Effect UI"}
Mantine's `onClick` is `onPress`, the message a press sends. `Button` returns the builder of its label, so `.children(...)` lands where Mantine puts `children`; root classes, styles and attributes go through the options (`className`, `style`, `attributes.root`, style props).
:::

## Full width

If the `fullWidth` option is set, the `Button` will take 100% of the parent width:

::Demo{id="full-width"}

## Left and right sections

`leftSection` and `rightSection` allow adding icons or any other element to the left and right sides of the button.
When a section is added, padding on the corresponding side is reduced.

Note that `leftSection` and `rightSection` are flipped in [RTL](/styles/rtl) mode
(`leftSection` is displayed on the right and `rightSection` is displayed on the left).

::Demo{id="sections"}

## Sections position

The `justify` option sets the `justify-content` of the `inner` element. You can use it to change the alignment of
left and right sections. For example, to spread them across the button, set `justify: "space-between"`.

If you need to align just one section to the side of the button, set `justify` to `space-between`
and add an empty `h.span` to the opposite section.

::Demo{id="sections-justify"}

## Compact size

`Button` supports `xs` – `xl` and `compact-xs` – `compact-xl` sizes. `compact` sizes have
the same font size as `xs` – `xl` but with reduced padding and height.

::Demo{id="compact"}

::Gradient{component="Button"}

::Demo{id="gradient"}

## Disabled state

To make a `Button` disabled, set the `disabled` option. This will prevent any interactions with the button
and add disabled styles. If you want the button to just look disabled but still be interactive,
set the `data-disabled` option instead. Note that disabled styles are the same for all variants.

::Demo{id="disabled"}

## Disabled state when Button is link

The `<a />` element does not support the `disabled` attribute. To make a `Button` disabled when it is
rendered as a link, set the `data-disabled` option instead.

::Demo{id="disabled-link"}

:::Note{tone="port" title="Effect UI"}
Mantine's demo also prevents the default behavior in `onClick`. The port's `data-disabled` does that itself: the button's clicks are cancelled and send nothing.
:::

## Customize disabled styles

To customize disabled styles, it is recommended to use both `&:disabled` and `&[data-disabled]`
selectors:

- `&:disabled` is used to style the button when the `disabled` option is set and
  also when the button is disabled by the parent component (for example, when the `disabled` attribute is set on a
  `<fieldset />` element which contains the `Button`).
- `&[data-disabled]` is used to style the button when it is not actually disabled but should look like
  it is (for example, `data-disabled` should be used if you need to use [Tooltip](/core/tooltip) with a disabled `Button`
  or when the `Button` is used as a link)

::Demo{id="disabled-styles"}

## Disabled button with Tooltip

Browsers don't send pointer events to a disabled `button`, so a [Tooltip](/core/tooltip) on a
disabled `Button` would never close. Set the `data-disabled` option on the `Button`
instead of `disabled`. The button is not actually disabled, but the port cancels its clicks, so it
sends no `onPress`.

::Demo{id="disabled-tooltip"}

## Loading state

When the `loading` option is set, the `Button` will be disabled and a [Loader](/core/loader) with overlay will be rendered
in the center of the button. [Loader](/core/loader) color depends on the `Button` variant.

::Demo{id="loading"}

:::Note{tone="port" title="Effect UI"}
The loader's enter and exit transition is a child component, which Effect UI identifies by key: give the `Button` a `key` to animate it. Without one, the loader shows in its settled state, so any number of keyless buttons can share a parent.
:::

## Loader props

You can customize the [Loader](/core/loader) with the `loaderProps` option, which accepts all options that the
[Loader](/core/loader) component has:

::Demo{id="loader-props"}

::StylesApiSelectors{component="Button"}

::Demo{id="styles-api"}

Example of customizing `Button` with [Styles API](/styles/styles-api) and [data-\* attributes](/styles/data-attributes):

::Demo{id="data-attributes"}

## Custom variants

To add new `Button` variants, use the [data-variant](/styles/variants-sizes) attribute.
Usually new variants are added to the [theme](/theming/theme-object), this way they are
available in all `Button` components in your application.

::Demo{id="custom-variant"}

## Customize variant colors

You can customize colors for `Button` and other component variants by adding
[variantColorResolver](/theming/colors#colors-variant-resolver) to the theme you pass to `createMantine`.

::Demo{id="variant-colors-resolver"}

::AutoContrast{component="Button"}

::Demo{id="auto-contrast"}

## Button.Group

`Button.Group` is `ButtonGroup`:

::Demo{id="group"}

Note that you must not wrap child `Button` components with any additional elements:

```ts
import { Button, ButtonGroup } from "mantine-effect"

const view = (h) =>
  ButtonGroup(h).children(
    h.div.children(Button(h).children("This will not work")),
    Button(h).children("Buttons will have incorrect borders")
  )
```

## Button.GroupSection

Use the `ButtonGroupSection` component to render sections that are not buttons inside `ButtonGroup`:

::Demo{id="group-section"}

::Polymorphic{component="Button" defaultElement="button" changeToElement="a" withNext="true"}

::GetElementRef{component="Button" refType="button"}
