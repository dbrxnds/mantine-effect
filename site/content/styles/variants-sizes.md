---
title: Variants and sizes
description: Add custom variants and sizes to any component
group: Styles
upstream: styles/variants-sizes
source: core/styles.ts
---

## Adding custom variants

Most components support the `variant` option. It can be used in the CSS variables resolver,
and it is also exposed as a `data-variant="{value}"` attribute on the root element of the component.
The easiest way to add custom variants is to add styles that use `[data-variant="{value}"]`.

Example of adding a new variant to the [Input](/core/input) component:

- `underline` variant styles are added
- `filled` variant is the default variant: you don't need to define any additional styles for it

::Demo{id="custom-variant"}

Note that you can add custom variants to every component that supports the [Styles API](/styles/styles-api),
even if there are no variants defined on the library side.

> **Overriding existing variants styles**
>
> Apart from adding new variants, you can also override existing ones. For example, you can change the
> `filled` variant of the [Input](/core/input) component with the `.input[data-variant="filled"]` selector.

## Custom variants types

In Mantine, you define types for custom variants by extending the `{x}Props` interface in a `mantine.d.ts` file.

:::Note{tone="port" title="Effect UI"}
Not needed: the `variant` option of the port's components is typed as Mantine's variants or any string
(`ButtonVariant` is `"filled" | "light" | … | (string & {})`), so a custom variant type-checks as it is.
:::

## variantColorResolver

[Button](/core/button), [Badge](/core/badge), [ActionIcon](/core/action-icon) and other
components support custom variants with [variantColorResolver](/theming/colors#colors-variant-resolver):
it supports both changing colors and adding new variants. Note that `theme.variantColorResolver` is
responsible only for colors. If you need to change other properties, use the `data-variant` attribute.

::Demo{id="variant-colors-resolver"}

## Sizes with components CSS variables

You can add custom sizes to any component that supports the `size` option by providing a custom
CSS variables resolver, with the `vars` option or in `theme.components`:

::Demo{id="vars"}

## Sizes with data-size attribute

Every component that supports the `size` option exposes it as a `data-size="{value}"` attribute on the root element.
You can use it to add custom sizes:

::Demo{id="data-size"}

## Sizes with static CSS variables

Mantine component sizes are defined with CSS variables (usually on the root element). For example,
the [ActionIcon](/core/action-icon) component has the following CSS variables:

```css
.root {
  --ai-size-xs: 18px;
  --ai-size-sm: 22px;
  --ai-size-md: 28px;
  --ai-size-lg: 34px;
  --ai-size-xl: 44px;
}
```

You can override these values with the [Styles API](/styles/styles-api) or add new size values:

::Demo{id="custom-size"}

Note that some components have more than one CSS variable for size. For example,
the [Button](/core/button) component has the following CSS variables:

```css
.root {
  --button-height-xs: 30px;
  --button-height-sm: 36px;
  --button-height-md: 42px;
  --button-height-lg: 50px;
  --button-height-xl: 60px;

  --button-height-compact-xs: 22px;
  --button-height-compact-sm: 26px;
  --button-height-compact-md: 30px;
  --button-height-compact-lg: 34px;
  --button-height-compact-xl: 40px;

  --button-padding-x-xs: 14px;
  --button-padding-x-sm: 18px;
  --button-padding-x-md: 22px;
  --button-padding-x-lg: 26px;
  --button-padding-x-xl: 32px;

  --button-padding-x-compact-xs: 7px;
  --button-padding-x-compact-sm: 8px;
  --button-padding-x-compact-md: 10px;
  --button-padding-x-compact-lg: 12px;
  --button-padding-x-compact-xl: 14px;
}
```

Usually, it is more convenient to use the `data-size` attribute or `vars` in the [theme](/theming/theme-object)
to customize sizes in this case.
