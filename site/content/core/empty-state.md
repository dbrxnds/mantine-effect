---
title: EmptyState
description: Display a placeholder for no data, empty results and first-run states
group: Feedback
props: EmptyState, EmptyStatePart, EmptyStateTitle
styles: EmptyState
upstream: core/empty-state
source: components/EmptyState.ts
---

## Usage

`EmptyState` displays a placeholder for "no data" situations: empty search results, empty
tables and lists, first-run states or error illustrations with an optional call to action.
The simplest way to use it is with `icon`, `title` and `description` options:

::Demo{id="usage"}

## Compound components

For full control over the content, use compound components instead of or together with
the shorthand options:

:::Note{tone="port" title="Effect UI"}
Mantine's `EmptyState.Indicator`, `EmptyState.Title`, `EmptyState.Description` and `EmptyState.Actions`
are the view functions `EmptyStateIndicator`, `EmptyStateTitle`, `EmptyStateDescription` and
`EmptyStateActions`. Mantine's parts read the root's settings (`classNames`, `styles`, `variant`,
`withIndicatorBackground`…) through React context; here a part takes the root's options as its
`emptyState` option. Pass the same object to the root and to its parts, as the demos do.
:::

::Demo{id="compound"}

When both are used, the content from `icon`, `title` and `description` options
is rendered first, followed by `children`:

```ts
import { Button, EmptyState, EmptyStateActions } from "mantine-effect"

const view = (h) => {
  const emptyState = { icon: Icon(h), title: "No results found" }
  return EmptyState(h, emptyState).children(
    // Rendered after the title
    EmptyStateActions(h, { emptyState }).children(Button(h, { variant: "default" }).children("Reset filters"))
  )
}
```

## Variant

Set the `variant` option to `filled` or `light` to display the icon inside a colored circular
indicator. Use the `color` option to change the indicator color. If `variant` is not set, the icon
is displayed with a dimmed color:

::Demo{id="variant"}

## Indicator background

Set `withIndicatorBackground` option to display a neutral circular background behind the indicator
without setting a `variant`:

::Demo{id="indicator-background"}

## Title heading level

By default, `EmptyStateTitle` renders a `div` element. Set the `order` option to render
it as an `h1`–`h6` heading:

```ts
import { EmptyState, EmptyStateTitle } from "mantine-effect"

const view = (h) =>
  EmptyState(h).children(EmptyStateTitle(h, { order: 2 }).children("No results found"))
```

::StylesApiSelectors{component="EmptyState"}

::Demo{id="styles-api"}

## Accessibility

- The root element does not have a landmark role
- `EmptyStateTitle` is not a heading by default, set the `order` option to change that
- Make sure that action buttons have accessible labels
