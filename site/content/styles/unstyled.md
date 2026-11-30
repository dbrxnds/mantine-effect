---
title: Unstyled / headless
description: Use the components without Mantine's styles
group: Styles
upstream: styles/unstyled
source: core/styles.ts
---

## Using Mantine as a headless UI library

You can use the components as a headless UI library. To do that, don't import `mantine-effect/styles.css`
in your application. Then apply styles to the components with the [Styles API](/styles/styles-api)
and a styling solution of your choice.

## HeadlessMantineProvider

Mantine's `HeadlessMantineProvider` is an alternative to [MantineProvider](/theming/mantine-provider)
for using Mantine as a headless UI library. It removes all features related to Mantine styles:

- Mantine classes aren't applied to components
- Inline CSS variables aren't added with the `style` attribute
- All color scheme related features are removed
- Global styles aren't generated

:::Note{tone="port" title="Effect UI"}
There is no `HeadlessMantineProvider`. To get most of the way there, leave out `mantine-effect/styles.css`
and `MantineStyles`, and set `unstyled: true` in a component's `defaultProps` in `theme.components`, which
removes Mantine's classes from it. Components still write their CSS variables inline, which have no
effect without Mantine's CSS.

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  components: {
    Tabs: { defaultProps: { unstyled: true } },
    Button: { defaultProps: { unstyled: true } }
  }
})
```
:::

Limitations of headless use:

- [Color scheme switching](/theming/color-schemes) has no visual effect: if your application has a dark mode, implement it on your side.
- Options related to styles in all components (`color`, `radius`, `size`, etc.) have no effect.
- Some components that rely on styles become unusable ([Grid](/core/grid), [SimpleGrid](/core/simple-grid), [Container](/core/container), etc.).
- `lightHidden`/`darkHidden`, `visibleFrom`/`hiddenFrom` options don't work.
- [Style props](/styles/style-props) work only with explicit values: for example `mt: "xs"` doesn't work, but `mt: 5` does.

## unstyled prop

Most components support the `unstyled` option, which removes library styles from the component so you can style it
from scratch. Static classes (`mantine-Tabs-tab`), `classNames` and `styles` stay. Set it on the root
component (`Tabs`, `Menu`, `Accordion`, etc.): its parts follow it.

Unstyled [Tabs](/core/tabs) component:

::Demo{id="unstyled"}

> **Choosing between the unstyled option and headless components**
>
> The `unstyled` option is useful when you want to remove library styles from a single component
> but keep the styles of other components. For example, if the [Tabs](/core/tabs) component doesn't
> meet your design system requirements, but all other components do, use `unstyled`
> to remove styles from Tabs and style it from scratch, while keeping all other components
> styled with Mantine styles.
>
> Note that `unstyled` doesn't remove Mantine library styles from your `.css` bundle:
> it only doesn't apply them to the component with `unstyled`.
