---
title: Toolbar
description: Accessible toolbar with toggle groups and roving tabindex keyboard navigation
group: Miscellaneous
props: Toolbar, ToolbarToggle, ToolbarToggleGroup, ToolbarToggleItem
styles: Toolbar
upstream: core/toolbar
source: components/Toolbar.ts
---

## Usage

`Toolbar` is a group of toggle buttons with `role="toolbar"` and arrow keys navigation.
`ToolbarToggle` (`Toolbar.Toggle`) is a polymorphic component, it can be rendered as a button or
as a link.

`ToolbarToggle` is stateless: pass `active` and update it when `onPress`'s message arrives, or use `ToolbarToggleGroup`
to manage state of a set of toggles. For a standalone toggle, use the
[Toggle](/core/toggle/) component.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `Toolbar.Toggle`, `Toolbar.ToggleGroup`, `Toolbar.ToggleItem` and `Toolbar.Divider` are `ToolbarToggle`, `ToolbarToggleGroup`, `ToolbarToggleItem` and `ToolbarDivider`. Mantine passes the toolbar and the toggle group through React context; here each part takes the `toolbar` the `children` closure hands out, and a `ToolbarToggleItem` the `group` options its `ToolbarToggleGroup` took. The roving tab stop is `@effect/ui-kit`'s Toolbar, which needs the toggles up front: `items` lists every toggle's `value` in order. A `ToolbarToggle`'s `component` is a `<button>` or an `<a>`.
:::

## Toggle groups

Use `ToolbarToggleGroup` with `ToolbarToggleItem` to create groups of toggle buttons.
Set `type: "single"` to allow one active item at a time or `type: "multiple"` to allow several.
With `type: "single"`, clicking the active item deselects it and the value becomes `null`.

::Demo{id="toggle-group"}

:::Note{tone="port" title="Effect UI"}
A toggle group is controlled: its `group` options hold `value`, from your Model, and `onChange`, a function from the new value to a message. Mantine's uncontrolled `defaultValue` isn't ported.
:::

## Size, orientation, variant and color

The `size` option controls the size of all toggles, padding and gap.
Set `orientation: "vertical"` to render a vertical toolbar. `variant` and `color`
options control the appearance of active toggles.

::Demo{id="configurator"}

## Auto contrast

Set the `autoContrast` option to automatically adjust icon color based on the active toggle
background color, for example with `variant: "filled"` and light colors.

::Demo{id="auto-contrast"}

## Auto width

By default, `ToolbarToggle` and `ToolbarToggleItem` render as square buttons. Set the `autoWidth`
option on either of them to allow the toggle width to adjust to its content, for example a text label.

::Demo{id="auto-width"}

## Disabled state

Disable individual toggles, or every toggle of a group, as Mantine's `disabled` on `Toolbar.ToggleItem` and on `Toolbar.ToggleGroup`.

When `ToolbarToggle` is rendered as a link (`component: h.a`), being disabled
sets `aria-disabled`, removes the element from the tab order and prevents clicks.

::Demo{id="disabled"}

:::Note{tone="port" title="Effect UI"}
The kit takes the disabled state up front, so it is set in `items` rather than on the parts: `disabled: true` on a toggle's entry, or `group: "<name>"` on the entries of a group and `{ value: "<name>", disabled: true }` in `groups`.
:::

## Accessibility

- `Toolbar` has `role="toolbar"` and `aria-orientation` that matches the `orientation` option
- `ToolbarToggleItem` always has `aria-pressed` attribute. `ToolbarToggle` has it only when the `active` option is passed, without it `ToolbarToggle` is a regular button
- Set `aria-label` on icon-only toggles

## Keyboard interactions

`ToolbarToggle` and `ToolbarToggleItem` components share a single tab stop, arrow keys move focus
between them. Other interactive children (`ActionIcon`, `Button`, standalone `Toggle`) are not part
of the arrow key navigation and remain separate tab stops.

| Key | Description | Condition |
| --- | --- | --- |
| Tab | Moves focus into and out of the toolbar | |
| ArrowRight | Moves focus to the next item (previous item when `dir="rtl"`) | `orientation: "horizontal"` |
| ArrowLeft | Moves focus to the previous item (next item when `dir="rtl"`) | `orientation: "horizontal"` |
| ArrowDown | Moves focus to the next item | `orientation: "vertical"` |
| ArrowUp | Moves focus to the previous item | `orientation: "vertical"` |
| Home | Moves focus to the first item | |
| End | Moves focus to the last item | |
| Space/Enter | Activates the focused toggle item | |
