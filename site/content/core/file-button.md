---
title: FileButton
description: Open file picker with a button click
group: Buttons
props: FileButton
upstream: core/file-button
source: components/FileButton.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
Mantine's `children({ onClick })` is a `children` closure that gets a `trigger` part: apply it to the element whose click opens the picker (`component: fileButton.trigger(h.button)`). `FileButton` returns the hidden input and the trigger, so spread it into its parent's children. `onChange` maps the chosen `File` (or `File[]` with `multiple`) to a message; a Model keeps what it needs of the file, such as its name.
:::

## Multiple files

Set the `multiple` option to allow picking multiple files:

::Demo{id="multiple"}

## Reset file

`resetKey` should be used to fix the issue with stale value on the hidden input element as input type file cannot be controlled.
Change `resetKey` when the user selection is cleared:

::Demo{id="reset"}

:::Note{tone="port" title="Effect UI"}
Mantine's `resetRef`, a React ref that Mantine assigns a reset function to, is `resetKey`: a new value renders a new, empty input.
:::
