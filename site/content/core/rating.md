---
title: Rating
description: Pick and display rating
group: Inputs
props: Rating
styles: Rating
upstream: core/rating
source: components/Rating.ts
---

## Usage

::Demo{id="configurator"}

## Controlled

The Model owns the value, and `onChange` maps the picked value to a message:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Rating } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ Rated: { value: Schema.Number } })

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0 }),
  update: { Rated: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => Rating(h, { value: model.value, onChange: (value) => Msg.Rated({ value }) })
})
```

## Uncontrolled

`Rating` can be used with forms the same way as a native input element.
Set the `name` attribute to include rating value in `FormData` object on form submission.

:::Note{tone="port" title="Effect UI"}
`defaultValue` is not ported: the Model always owns the value, so the rating still
takes `value` and `onChange`. Its radios carry the value into the form.
:::

```ts
import { Rating } from "mantine-effect"

const view = (h, model) =>
  h.form.children(
    Rating(h, { name: "rating", value: model.rating, onChange: (rating) => Msg.Rated({ rating }) }),
    h.button.attr("type", "submit").children("Submit")
  )
```

## Read only

::Demo{id="read-only"}

## Allow clear

Set `allowClear` option to allow users to reset the rating to 0 by clicking the same rating value again.
This is useful when you want to give users the ability to undo their rating selection:

::Demo{id="allow-clear"}

## Fractions

::Demo{id="fractions"}

## Custom symbol

::Demo{id="symbol"}

## Symbols for each item

::Demo{id="custom-symbol"}
