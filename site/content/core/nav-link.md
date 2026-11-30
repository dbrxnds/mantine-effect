---
title: NavLink
description: Navigation link
group: Navigation
props: NavLink
styles: NavLink
upstream: core/nav-link
source: components/NavLink.ts
---

## Usage

::Demo{id="usage"}

## Active

Set the `active` option to add active styles to `NavLink`.

Note that if you're using a router link inside `renderRoot`, the active styles will be based on the
`aria-current` attribute, if your router sets it,
so you won't need to explicitly set the `active` option.

You can customize active styles with the `color` and `variant` options:

::Demo{id="active"}

::AutoContrast{component="NavLink"}

::Demo{id="auto-contrast"}

## Nested NavLinks

To create nested links, pass `NavLink`s as the `children` option of another `NavLink`:

::Demo{id="nested"}

:::Note{tone="port" title="Effect UI"}
A parent `NavLink` is controlled: set `opened` from your Model and map `onChange` to a message. Mantine's uncontrolled `defaultOpened` isn't ported; start the Model with `true` instead, as the second parent above does. Two parents under one component need distinct keys: a string `label` is the default, or set `key`.
:::

::Polymorphic{component="NavLink" defaultElement="a" changeToElement="button" withNext="true"}

::GetElementRef{component="NavLink" refType="a"}
