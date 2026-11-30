---
title: SemiCircleProgress
description: Represent progress with semi circle diagram
group: Feedback
props: SemiCircleProgress
styles: SemiCircleProgress
upstream: core/semi-circle-progress
source: components/SemiCircleProgress.ts
---

## Usage

::Demo{id="usage"}

## Change empty segment color

Use `emptySegmentColor` option to change color of empty segment,
it accepts key of `theme.colors` or any valid CSS color value:

::Demo{id="empty-segment-color"}

## Change label position

By default, the label is displayed at the bottom of the component,
you can change its position to `center` by using `labelPosition` option:

::Demo{id="label-position"}

## Filled segment transition

By default, transitions are disabled, to enable them, set `transitionDuration` option
to a number of milliseconds:

::Demo{id="transitions"}
