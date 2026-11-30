import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Button, Collapse, Text } from "mantine-effect"

const lorem =
  "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Ea atque in est quaerat dolore odio! Quibusdam, a nihil modi, maiores consequuntur ex quod suscipit illum ducimus doloribus odit commodi tenetur."

const Msg = UiSchema.TaggedEnum({ ClickedRootCollapse: {}, ClickedInnerCollapse: {} })

// Mantine's demo has a `CollapsedDemo` wrapper with its own state; here one
// Model owns both, and a view function draws the button and its Collapse.
const CollapsedDemo = <M>(h: Html.H<M>, options: {
  readonly key: string
  readonly opened: boolean
  readonly onPress: M
  readonly label: string
  readonly variant?: string
  readonly children: View.Input<M>
}) =>
  Box(h, { maw: 400, mx: "auto", mt: "md" }).children(
    Button(h, { onPress: options.onPress, mb: 5, variant: options.variant }).children(options.label),
    Collapse(h, { key: options.key, expanded: options.opened, children: options.children })
  )

export const Demo = Html.component({
  name: "CollapseNestedDemo",
  model: Schema.Struct({ root: Schema.Boolean, inner: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ root: false, inner: false }),
  update: {
    ClickedRootCollapse: ($) => $.evolve({ root: (opened) => !opened }),
    ClickedInnerCollapse: ($) => $.evolve({ inner: (opened) => !opened })
  },
  view: (h, model) =>
    CollapsedDemo(h, {
      key: "root",
      opened: model.root,
      onPress: Msg.ClickedRootCollapse(),
      label: "Root collapse",
      children: h.div.children(
        Text(h, { mt: "md", size: "lg", fw: 700 }).children("This collapse contains another collapse"),
        Text(h, { mt: "xs" }).children(lorem),
        CollapsedDemo(h, {
          key: "inner",
          opened: model.inner,
          onPress: Msg.ClickedInnerCollapse(),
          label: "Inner collapse",
          variant: "outline",
          children: h.div.children(
            Text(h, { mt: "md", size: "lg", fw: 700 }).children("This collapse is inside another collapse"),
            Text(h, { mt: "xs" }).children(lorem)
          )
        })
      )
    })
})
