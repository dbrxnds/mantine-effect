import type { Html } from "@effect/ui/html"
import { Typography } from "mantine-effect"

const elements = [
  { position: 6, name: "Carbon", symbol: "C", mass: 12.011 },
  { position: 7, name: "Nitrogen", symbol: "N", mass: 14.007 },
  { position: 39, name: "Yttrium", symbol: "Y", mass: 88.906 },
  { position: 56, name: "Barium", symbol: "Ba", mass: 137.33 },
  { position: 58, name: "Cerium", symbol: "Ce", mass: 140.12 }
]

const code = `import { Avatar } from '@mantine/core';
import image from './image.png';

export function AvatarDemo() {
  return <Avatar src={image} alt="it's me" />;
}`

// The content is plain elements: Typography styles whatever is inside it.
export const view = <Msg>(h: Html.H<Msg>) =>
  Typography(h).children(
    h.h1.children("Heading 1"),
    h.h2.children("Heading 2"),
    h.h3.children("Heading 3"),
    h.h4.children("Heading 4"),
    h.h5.children("Heading 5"),
    h.h6.children("Heading 6"),
    h.hr,
    h.p.children(h.a.attr("href", "https://mantine.dev").children("Mantine link")),
    h.p.children(
      "Lorem ipsum, dolor sitamet consectetur adipisicing elit. Provident omnis laudantium itaque quisquam est, magnam harum, cum molestias necessitatibus obcaecati quod esse debitis velit nemo dolores deserunt. Quia, iure doloremque."
    ),
    h.img
      .attr("src", "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-10.png")
      .attr("alt", "Unsplash image"),
    h.ul.children(
      h.li.children("list item - 1"),
      h.li.children("list item - 2"),
      h.li.children("list item - 3"),
      h.li.children("list item - 4")
    ),
    h.ol.children(
      h.li.children("list item - 1"),
      h.li.children("list item - 2"),
      h.li.children("list item - 3"),
      h.li.children("list item - 4")
    ),
    h.blockquote.children(
      "Life is like an npm install – you never know what you are going to get. ",
      h.cite.children("– Forrest Gump")
    ),
    h.p.children(
      "This is ",
      h.code.children("code"),
      ", ",
      h.kbd.children("kbd"),
      " and ",
      h.mark.children("mark"),
      " inside paragraph"
    ),
    h.pre.children(code),
    h.table.children(
      h.thead.children(
        h.tr.children(
          h.th.children("Element position"),
          h.th.children("Element name"),
          h.th.children("Symbol"),
          h.th.children("Atomic mass")
        )
      ),
      h.tbody.children(
        ...elements.map((element) =>
          h.tr.children(
            h.td.children(String(element.position)),
            h.td.children(element.name),
            h.td.children(element.symbol),
            h.td.children(String(element.mass))
          )
        )
      )
    ),
    h.details.children(
      h.summary.children("Toggle details"),
      h.p.children(
        "Content inside a native details element. It is collapsed by default and expands when the summary is clicked."
      )
    )
  )
