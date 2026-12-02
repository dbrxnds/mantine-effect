---
title: Flex
description: Compose elements in a flex container
group: Layout
props: Flex
styles: Flex
upstream: core/flex
source: components/Flex.ts
---

## Usage

::Demo{id="configurator"}

## Supported props

| Prop | CSS Property | Theme key |
| --- | --- | --- |
| `gap` | `gap` | `theme.spacing` |
| `rowGap` | `rowGap` | `theme.spacing` |
| `columnGap` | `columnGap` | `theme.spacing` |
| `align` | `alignItems` | – |
| `justify` | `justifyContent` | – |
| `wrap` | `flexWrap` | – |
| `direction` | `flexDirection` | – |

## Responsive props

`Flex` component options can have responsive values the same way as other [style props](/styles/style-props/):

::Demo{id="responsive"}

## Difference from Group and Stack

The `Flex` component is an alternative to [Group](/core/group/) and [Stack](/core/stack/).
`Flex` is more flexible – it allows creating both horizontal and vertical flexbox layouts, but requires more configuration.
Unlike [Group](/core/group/) and [Stack](/core/stack/), `Flex` is [polymorphic](https://mantine.dev/guides/polymorphic/) and supports responsive options.

|  | Group | Stack | Flex |
| --- | --- | --- | --- |
| Direction | horizontal | vertical | both |
| Equal width children | ✅ | ❌ | ❌ |
| flex-wrap support | ✅ | ❌ | ✅ |
| Responsive flexbox props | ❌ | ❌ | ✅ |
| Polymorphic component | ❌ | ❌ | ✅ |

::FlexboxGapSupport{component="Flex"}
