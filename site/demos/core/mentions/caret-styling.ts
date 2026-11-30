import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InlineStyles, Mention, Mentions } from "mantine-effect"

// Demo.module.css: a stylesheet the demo renders with `InlineStyles`,
// with a class name of its own in place of the module's generated one.
const classes = { highlight: "demo-mentions-highlight" }

const css = `
.demo-mentions-highlight {
  background-color: var(--mantine-color-blue-light);
  color: var(--mantine-color-blue-light-color);
}

.demo-mentions-highlight[data-mention-selection="inside"],
.demo-mentions-highlight[data-mention-selection="full"] {
  background-color: var(--mantine-color-blue-filled);
  color: var(--mantine-color-white);
}
`

const users = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" }
]

const Msg = UiSchema.TaggedEnum({ UpdatedComment: { value: Schema.String } })

export const Demo = Html.component({
  name: "MentionsCaretStylingDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "Ping @[Walter White](walter) and @[Jesse Pinkman](jesse)" }),
  update: { UpdatedComment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Mentions(h, {
        label: "Move the caret over a mention to highlight it",
        classNames: { highlight: classes.highlight },
        minRows: 3,
        value: model.value,
        onChange: (payload) => Msg.UpdatedComment({ value: payload.value }),
        sources: [Mention({ trigger: "@", data: users })]
      })
    )
})

export const meta = { centered: true, maxWidth: 400 }
