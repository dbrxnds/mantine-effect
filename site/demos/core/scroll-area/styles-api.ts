import type { Html } from "@effect/ui/html"
import { Box, InlineStyles, ScrollArea, Text } from "mantine-effect"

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

// Demo.module.css, as a stylesheet on the page
const css = `
.demo-scrollbar,
.demo-scrollbar:hover {
  background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));
}

.demo-scrollbar[data-orientation='vertical'] .demo-thumb {
  background-color: var(--mantine-color-red-6);
}

.demo-scrollbar[data-orientation='horizontal'] .demo-thumb {
  background-color: var(--mantine-color-blue-6);
}

.demo-corner {
  background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6));
  opacity: 1;
}
`

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  ScrollArea(h, {
    w: 300,
    h: 200,
    type: "always",
    offsetScrollbars: true,
    classNames: { scrollbar: "demo-scrollbar", thumb: "demo-thumb", corner: "demo-corner" },
    children: Box(h, { w: 600 }).children(Content(h))
  })
]

export const meta = { centered: true }
