import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Skeleton, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const Demo = Html.component({
  name: "SkeletonContentDemo",
  model: Schema.Struct({ loading: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ loading: true }),
  update: ($, message) => Msg.match(message, { ClickedToggle: () => $.evolve({ loading: (loading) => !loading }) }),
  view: (h, model) =>
    h.div.children(
      Skeleton(h, { visible: model.loading }).children(
        Text(h).children(
          "Lorem ipsum dolor sit amet consectetur adipisicing elit. Modi dolor nihil amet tempore magnam optio, numquam nostrum inventore tempora assumenda saepe, aut repellat. Temporibus aspernatur aperiam magnam debitis facere odio?"
        ),
        Text(h).children(
          "Laborum fuga quam voluptas aut pariatur delectus repudiandae commodi tempora debitis dolores vero cumque magni cum, deserunt, ad tempore consectetur libero molestias similique nemo eum! Dolore maxime voluptate inventore atque."
        )
      ),
      Group(h, { justify: "center", mt: "xs" }).children(
        Button(h, { onPress: Msg.ClickedToggle() }).children("Toggle Skeleton")
      )
    )
})
