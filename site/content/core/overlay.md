---
title: Overlay
description: Overlays parent element with div element with any color and opacity
group: Overlays
props: Overlay
styles: Overlay
upstream: core/overlay
source: components/Overlay.ts
---

## Usage

`Overlay` takes 100% of the width and height of the parent container or viewport if the `fixed` option is set.
Set the `color` and `backgroundOpacity` options to change the `Overlay` background-color. Note that the `backgroundOpacity` option
does not change the CSS opacity property; it changes the background-color. For example, if you set
`color: "#000"` and `backgroundOpacity: 0.85`, the background-color will be `rgba(0, 0, 0, 0.85)`:

::Demo{id="usage"}

## Gradient

Set the `gradient` option to use background-image instead of background-color. When the `gradient` option is set,
the `color` and `backgroundOpacity` options are ignored.

::Demo{id="gradient"}

## Blur

Set the `blur` option to add `backdrop-filter: blur({value})` styles.
Note that `backdrop-filter` [is not supported in all browsers](https://caniuse.com/css-backdrop-filter).

::Demo{id="blur"}

::Polymorphic{component="Overlay" defaultElement="div" changeToElement="a" withNext="true"}
