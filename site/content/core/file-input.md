---
title: FileInput
description: Capture files from user
group: Inputs
props: FileInput
styles: FileInput
upstream: core/file-input
source: components/FileInput.ts
---

## Usage

::InputFeatures{component="FileInput" element="input"}

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The field shows the `value` it's given, so every demo keeps the chosen files in its Model.
`onChange` gets the chosen `File` (or `null`), or a `File[]` with `multiple`; `value` takes
anything with a `name`, so the demos keep `{ name }` and the Model stays plain data. Keep the
`File` itself somewhere else, or read it in a Command, when you need its contents.
`FileInput` returns Mantine's fragment, the hidden file input and the field, as a pair: spread
it into a parent.
:::

## Loading state

Set the `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

When `multiple` is `false`:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput } from "mantine-effect"

const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({ ChoseFile: { file: Schema.NullOr(ChosenFile) } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ file: Schema.NullOr(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ file: null }),
  update: ($, message) => Msg.match(message, { ChoseFile: ({ file }) => $.evolve({ file }) }),
  view: (h, model) =>
    h.div.children(
      ...FileInput(h, {
        value: model.file,
        onChange: (file) => Msg.ChoseFile({ file: file === null ? null : { name: file.name } })
      })
    )
})
```

When `multiple` is `true`:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { FileInput } from "mantine-effect"

const ChosenFile = Schema.Struct({ name: Schema.String })

const Msg = UiSchema.TaggedEnum({ ChoseFiles: { files: Schema.Array(ChosenFile) } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ files: Schema.Array(ChosenFile) }),
  message: Msg
}).make({
  init: () => ({ files: [] }),
  update: ($, message) => Msg.match(message, { ChoseFiles: ({ files }) => $.evolve({ files }) }),
  view: (h, model) =>
    h.div.children(
      ...FileInput(h, {
        multiple: true,
        value: model.files,
        onChange: (files) => Msg.ChoseFiles({ files: files.map((file) => ({ name: file.name })) })
      })
    )
})
```

## Uncontrolled

`FileInput` can be used in forms the same way as a native `input[type="file"]`.
Set the `name` attribute to put the hidden file input in the form.

:::Note{tone="port" title="Effect UI"}
There is no `defaultValue`, and the field only shows the `value` it's given, so keep the chosen
files in your Model even in a form. A form's `submit` handler gets its named fields as strings
(`fields`), so it can't hand over the files: read them from `onChange` instead, as the
Controlled examples do, and send them from `update`.
:::

## Multiple

Set `multiple` to allow the user to pick more than one file:

::Demo{id="multiple"}

## Accept

Set the `accept` option to restrict file selection to specific mime types:

::Demo{id="accept"}

## Clearable

Set the `clearable` option to display a clear button in the right section of the input
when a file is selected. Note that if you define a custom right section, the clear button
will not be rendered.

::Demo{id="clearable"}

::ClearSectionMode{component="FileInput"}

::Demo{id="clear-section-mode"}

## Custom value component

::Demo{id="value-component"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Disabled state

::Demo{id="disabled"}

::InputSections{component="FileInput"}

::Demo{id="sections"}

::StylesApiSelectors{component="FileInput"}

::Demo{id="styles-api"}

::GetElementRef{component="FileInput" refType="button"}

::InputAccessibility{component="FileInput"}

## FileInputOptions type

`FileInputOptions` type is a generic interface which accepts two type arguments:
the message type and the `multiple` value.

```ts
import type { FileInputOptions } from "mantine-effect"

type SingleInputOptions<Msg> = FileInputOptions<Msg, false>
type MultipleInputOptions<Msg> = FileInputOptions<Msg, true>
```
