---
title: Progress
description: Give user feedback for status of the task
group: Feedback
props: Progress, ProgressRoot, ProgressSection, ProgressLabel
styles: Progress
upstream: core/progress
source: components/Progress.ts
---

## Usage

::Demo{id="usage"}

## Compound components

:::Note{tone="port" title="Effect UI"}
Mantine's `Progress.Root`, `Progress.Section` and `Progress.Label` are the view functions
`ProgressRoot`, `ProgressSection` and `ProgressLabel`. Mantine's sections and labels read the root's
Styles API (`classNames`, `styles`, `unstyled`, `attributes`, `vars`) and `autoContrast` from React
context; here they take those options of the root as their `root` option, as the demos below do.
:::

::Demo{id="compound"}

## Vertical orientation

::Demo{id="vertical"}

## With tooltips

::Demo{id="tooltips"}

## Section width transition

Set `transitionDuration` to a number of milliseconds to enable width transition:

::Demo{id="transition"}

## Example: progress with segments

::Demo{id="segments"}

::StylesApiSelectors{component="Progress"}

::Demo{id="styles-api"}

## Accessibility

- Progress section has the `role="progressbar"` attribute
- Progress section has the `aria-valuenow` attribute with the current value
- `aria-valuemin` and `aria-valuemax` attributes are always set to `0` and `100` as the component does not support other values

Set the `aria-label` option to label the progress:

```ts
import { Progress, ProgressRoot, ProgressSection } from "mantine-effect"

const view = (h) => Progress(h, { "aria-label": "Uploading progress", value: 10 })

const viewCompound = (h) =>
  ProgressRoot(h).children(ProgressSection(h, { "aria-label": "Uploading progress", value: 10 }))
```
