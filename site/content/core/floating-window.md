---
title: FloatingWindow
description: Draggable floating area
group: Overlays
props: FloatingWindow
styles: FloatingWindow
upstream: core/floating-window
source: components/FloatingWindow.ts
---

## Usage

`FloatingWindow` creates a draggable element with a fixed position:

:::Note{tone="port" title="Effect UI"}
Mantine renders `FloatingWindow` in a portal. Here it renders where it is written, as Mantine's
`withinPortal={false}`: `position: fixed` places it against the viewport either way. The position,
the drag and the size are state the window keeps itself; `onPositionChange`, `onDragStart`,
`onDragEnd`, `onSizeChange`, `onResizeStart` and `onResizeEnd` report them as messages.
:::

::Demo{id="usage"}

## Constrain to viewport

Use the `constrainToViewport` option to restrict element movement to the viewport boundaries.
Without it, the element can be dragged outside the viewport:

::Demo{id="constrain-to-viewport"}

## Constrain offset

Use the `constrainOffset` option to set the offset from the viewport edges when constraining the element:

::Demo{id="constrain-offset"}

## Drag handle selector

The `dragHandleSelector` option allows specifying a selector of an element (or a group of elements) that should be used to drag the floating window.
If not specified, the entire root element is used as a drag target.

The `excludeDragHandleSelector` option excludes elements within `dragHandleSelector` from the drag event.
In the following example, the close button is excluded from the drag event:

::Demo{id="drag-handle-selector"}

## Enabled prop

Use the `enabled` option to enable or disable dragging:

::Demo{id="enabled"}

## Set position

Set the `moveTo` option to set the position of the element programmatically.
It accepts an object with `top`, `left`, `right` and `bottom` properties,
from which you should only specify two (for example, `top` and `left`, `bottom` and `right`).

:::Note{tone="port" title="Effect UI"}
Mantine's `setPositionRef` hands out an imperative `setPosition` function. Effect UI has no refs, so
the target is the `moveTo` option, a value in your Model: the window moves when `moveTo` changes
and reports where it landed through `onPositionChange`. The same target again does nothing, so to
send the window back to a place it was moved to before, clear `moveTo` (the demo does it on
`onDragStart`) and set it again.
:::

::Demo{id="set-position"}

## Resize handle

Use `FloatingWindow.ResizeHandle` compound component to add a resize handle to the floating window.
The `dimensions` option on `FloatingWindow` controls the resize behavior:

- `initialWidth` / `initialHeight` – initial size of the window in px
- `minWidth` / `minHeight` – minimum size the window can be resized to
- `maxWidth` / `maxHeight` – maximum size the window can be resized to

The resize handle respects `constrainToViewport` and `constrainOffset` options.
It can be used with keyboard: arrow keys resize the window in 10px steps,
`Home` and `End` keys set the minimum and maximum size.

:::Note{tone="port" title="Effect UI"}
`FloatingWindow.ResizeHandle` is a part: pass a `view` closure instead of `children`, and call
`floatingWindow.resizeHandle(options)` in it. It returns the handle's element for `.children(…)`.
The closure's argument also has `isDragging`, `size` and `position`.
:::

::Demo{id="resize-handle"}

## Resize callbacks

Resize callbacks require the `dimensions` option and the resize handle:

- `onSizeChange` – maps the `{ width, height }` of the window to a message every time it is resized
- `onResizeStart` – sent when the resize starts, pointer resize only
- `onResizeEnd` – sent when the resize stops, pointer resize only

::Demo{id="resize-callbacks"}

## Lock axis

Use the `axis` option to restrict movement to the specified axis:

::Demo{id="axis"}

## use-floating-window hook

If you prefer the hook API, you can use the [useFloatingWindow](https://mantine.dev/hooks/use-floating-window/) hook.
It supports most of the `FloatingWindow` features.

:::Note{tone="port" title="Effect UI"}
There are no hooks in Effect UI, and the port has no `useFloatingWindow`. `FloatingWindow` is the
way to make an element draggable: style it as you need with `unstyled`, `classNames` and style
options. Its engine is the headless `FloatingWindowState` component, which hands the root and the
resize handle out as parts.
:::
