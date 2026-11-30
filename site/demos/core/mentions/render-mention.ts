import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Avatar,
  Group,
  HoverCard,
  HoverCardDropdown,
  HoverCardTarget,
  Mention,
  Mentions,
  Stack,
  Text
} from "mantine-effect"

const usersData: Record<string, { display: string; role: string; email: string }> = {
  walter: { display: "Walter White", role: "Chemistry teacher", email: "walter@example.com" },
  jesse: { display: "Jesse Pinkman", role: "Associate", email: "jesse@example.com" },
  saul: { display: "Saul Goodman", role: "Attorney", email: "saul@example.com" }
}

const users = Object.entries(usersData).map(([id, user]) => ({ id, display: user.display }))

const Msg = UiSchema.TaggedEnum({ UpdatedComment: { value: Schema.String } })

export const Demo = Html.component({
  name: "MentionsRenderMentionDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "Ping @[Walter White](walter) and @[Jesse Pinkman](jesse)" }),
  update: { UpdatedComment: ($, { value }) => $.evolve({ value }) },
  view: (h, model) => {
    // Each HoverCard keeps its hover state, so each takes a key: the id, and
    // how many mentions of that id came before it.
    const seen = new Map<string, number>()
    return Mentions(h, {
      label: "Hover a mention to see user details",
      minRows: 3,
      value: model.value,
      onChange: (payload) => Msg.UpdatedComment({ value: payload.value }),
      renderMention: ({ id, display }) => {
        const user = usersData[id]
        const index = seen.get(id) ?? 0
        seen.set(id, index + 1)
        return HoverCard(h, {
          key: `${id}-${index}`,
          withArrow: true,
          shadow: "md",
          openDelay: 200,
          position: "top",
          width: 220,
          children: (hoverCard) => [
            HoverCardTarget(hoverCard, h.span.children(display)),
            HoverCardDropdown(hoverCard).children(
              Group(h, { gap: "sm", wrap: "nowrap" }).children(
                Avatar(h, { radius: "xl", name: user?.display, color: "initials" }),
                Stack(h, { gap: 0 }).children(
                  Text(h, { fw: 500 }).children(user?.display),
                  Text(h, { size: "xs", c: "dimmed" }).children(user?.role),
                  Text(h, { size: "xs" }).children(user?.email)
                )
              )
            )
          ]
        })
      },
      sources: [Mention({ trigger: "@", data: users })]
    })
  }
})

export const meta = { centered: true, maxWidth: 420 }
