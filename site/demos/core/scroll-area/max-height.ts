import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, ScrollAreaAutosize } from "mantine-effect"

const lorem =
  "Lorem ipsum, dolor sit amet consectetur adipisicing elit. Dicta perspiciatis reiciendis voluptate eaque itaque quos. Natus iure tenetur libero, reprehenderit ad, sequi, in aliquam eos necessitatibus expedita delectus veniam culpa!"

const Msg = UiSchema.TaggedEnum({ ClickedRemoveParagraph: {}, ClickedAddParagraph: {} })

export const Demo = Html.component({
  name: "ScrollAreaMaxHeightDemo",
  model: Schema.Struct({ count: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ count: 3 }),
  update: {
    ClickedRemoveParagraph: ($) => $.evolve({ count: (count) => Math.max(0, count - 1) }),
    ClickedAddParagraph: ($) => $.evolve({ count: (count) => Math.min(10, count + 1) })
  },
  view: (h, model) =>
    h.div.children(
      ScrollAreaAutosize(h, {
        mah: 300,
        maw: 400,
        mx: "auto",
        children: Array.from({ length: model.count }, () => h.p.children(lorem))
      }),
      Group(h, { justify: "center", mt: "md" }).children(
        Button(h, { color: "red", onPress: Msg.ClickedRemoveParagraph() }).children("Remove paragraph"),
        Button(h, { onPress: Msg.ClickedAddParagraph() }).children("Add paragraph")
      )
    )
})
