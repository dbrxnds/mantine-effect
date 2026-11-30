import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { Button, Group, ScrollArea, Stack, Text } from "mantine-effect"

// The scrolled content
const Content = <Msg>(h: Html.H<Msg>) => [
  Text(h, { size: "xl", fw: 700 }).children("Charizard (Pokémon)"),
  Text(h, { c: "dimmed" }).children("Charizard description from Bulbapedia"),
  Text(h, { size: "sm", mt: "md" }).children(
    "Charizard is a draconic, bipedal Pokémon. It is primarily orange with a cream underside from the chest to the tip of its tail. It has a long neck, small blue eyes, slightly raised nostrils, and two horn-like structures protruding from the back of its rectangular head. There are two fangs visible in the upper jaw when its mouth is closed. Two large wings with blue-green undersides sprout from its back, and a horn-like appendage juts out from the top of the third joint of each wing. A single wing-finger is visible through the center of each wing membrane. Charizard's arms are short and skinny compared to its robust belly, and each limb has three white claws. It has stocky legs with cream-colored soles on each of its plantigrade feet. The tip of its long, tapering tail burns with a sizable flame."
  ),
  Text(h, { size: "sm", mt: "md" }).children(
    "As Mega Charizard X, its body and legs are more physically fit, though its arms remain thin. Its skin turns black with a sky-blue underside and soles. Two spikes with blue tips curve upward from the front and back of each shoulder, while the tips of its horns sharpen, turn blue, and curve slightly upward. Its brow and claws are larger, and its eyes are now red. It has two small, fin-like spikes under each horn and two more down its lower neck. The finger disappears from the wing membrane, and the lower edges are divided into large, rounded points. The third joint of each wing-arm is adorned with a claw-like spike. Mega Charizard X breathes blue flames out the sides of its mouth, and the flame on its tail now burns blue. It is said that its new power turns it black and creates more intense flames."
  )
]

const viewportId = "scroll-area-scroll-to-viewport"

const Msg = UiSchema.TaggedEnum({ ClickedScrollToBottom: {}, ClickedScrollToCenter: {}, ClickedScrollToTop: {} })

// There is no `viewportRef`: the viewport gets an `id` through `viewportProps`,
// and a Command scrolls it
const ScrollViewport = Command.make(
  "scroll-area/ScrollViewport",
  { args: { to: Schema.Literals(["top", "center", "bottom"]) } },
  ({ to }) =>
    Effect.sync(() => {
      const viewport = document.getElementById(viewportId)
      if (viewport === null) return
      const top = to === "bottom" ? viewport.scrollHeight : to === "center" ? viewport.scrollHeight / 2 : 0
      viewport.scrollTo({ top, behavior: "smooth" })
    })
)

export const Demo = Html.component({
  name: "ScrollAreaScrollToDemo",
  model: Schema.Struct({}),
  message: Msg
}).make({
  init: () => ({}),
  update: {
    ClickedScrollToBottom: ($) => $.run(ScrollViewport.make({ to: "bottom" }).pipe(Command.asNoop)),
    ClickedScrollToCenter: ($) => $.run(ScrollViewport.make({ to: "center" }).pipe(Command.asNoop)),
    ClickedScrollToTop: ($) => $.run(ScrollViewport.make({ to: "top" }).pipe(Command.asNoop))
  },
  view: (h) =>
    Stack(h, { align: "center" }).children(
      ScrollArea(h, { w: 300, h: 200, viewportProps: { id: viewportId }, children: Content(h) }),
      Group(h, { justify: "center" }).children(
        Button(h, { onPress: Msg.ClickedScrollToBottom() }).children("Scroll to bottom"),
        Button(h, { onPress: Msg.ClickedScrollToCenter() }).children("Scroll to center"),
        Button(h, { onPress: Msg.ClickedScrollToTop() }).children("Scroll to top")
      )
    )
})
