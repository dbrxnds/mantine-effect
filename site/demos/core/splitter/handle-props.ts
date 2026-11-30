import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Checkbox, Splitter, Stack } from "mantine-effect"

const Size = Schema.Union([Schema.Number, Schema.String])

const Msg = UiSchema.TaggedEnum({
  ToggledLocked: { checked: Schema.Boolean },
  ResizedPanes: { sizes: Schema.Array(Size) }
})

export const Demo = Html.component({
  name: "SplitterHandlePropsDemo",
  model: Schema.Struct({ locked: Schema.Boolean, sizes: Schema.Array(Size) }),
  message: Msg
}).make({
  init: () => ({ locked: true, sizes: [30, 40, 30] }),
  update: {
    ToggledLocked: ($, { checked }) => $.evolve({ locked: checked }),
    ResizedPanes: ($, { sizes }) => $.evolve({ sizes })
  },
  view: (h, model) =>
    Stack(h).children(
      Checkbox(h, {
        label: "Lock first separator",
        checked: model.locked,
        onChange: (checked) => Msg.ToggledLocked({ checked })
      }),
      Splitter(h, {
        sizes: model.sizes,
        onSizeChange: (sizes) => Msg.ResizedPanes({ sizes }),
        h: 200,
        getHandleProps: (index) => ({
          disabled: index === 0 && model.locked,
          withHandle: index === 0 ? !model.locked : true,
          mod: { locked: index === 0 && model.locked },
          attributes: { "aria-label": index === 0 ? "Resize first pane" : "Resize second pane" }
        }),
        panes: [
          { defaultSize: 30, min: 15, bg: "blue", c: "white", p: "md", children: "First pane" },
          { defaultSize: 40, min: 15, bg: "teal", c: "white", p: "md", children: "Second pane" },
          { defaultSize: 30, min: 15, bg: "grape", c: "white", p: "md", children: "Third pane" }
        ]
      })
    )
})
