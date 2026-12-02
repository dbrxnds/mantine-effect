---
title: CopyButton
description: Copies given text to clipboard
group: Buttons
upstream: core/copy-button
source: components/CopyButton.ts
---

## Usage

`CopyButton` is based on the [use-clipboard](https://mantine.dev/hooks/use-clipboard/) hook.
Its `view` closure receives an object with the following properties:

- `copied` – boolean value that indicates that a given value was recently copied to the clipboard, it resets after a given timeout (defaults to 1000ms)
- `copy` – a part: apply it to the element whose click copies the given value to the clipboard

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`CopyButton` is a component of its own: it owns `copied` and the timer in its Model, and takes `value` and `timeout` as `props`. Mantine's children function is its `view` closure, and `copy` is a part you apply to a builder (`component: copyButton.copy(h.button)`) instead of a function you call. It emits `Copied({ value })` after each successful copy. Two CopyButtons under one parent need their own `key`.
:::

## Security

Due to security reasons, the `CopyButton` component will not work in iframes and may not work with local files opened with the `file://` protocol
(the component will work fine with local websites that are using the `http://` protocol). You can learn more about `navigator.clipboard` [here](https://web.dev/async-clipboard/).

## Timeout

You can provide a custom `copied` reset `timeout`:

::Demo{id="timeout"}
