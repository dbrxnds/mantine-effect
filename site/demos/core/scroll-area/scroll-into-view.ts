import { Command, UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { Schema } from "effect"
import { ScrollArea, TextInput, UnstyledButton } from "mantine-effect"

const groceries: Array<string> = [
  "🍎 Apples",
  "🍌 Bananas",
  "🍊 Oranges",
  "🥛 Milk",
  "🍞 Bread",
  "🥚 Eggs",
  "🍗 Chicken",
  "🥩 Beef",
  "🍝 Pasta",
  "🍚 Rice",
  "🥔 Potatoes",
  "🧅 Onions",
  "🍅 Tomatoes",
  "🥒 Cucumbers",
  "🥕 Carrots",
  "🥬 Lettuce",
  "🍃 Spinach",
  "🥦 Broccoli",
  "🧀 Cheese",
  "🍦 Yogurt",
  "🧈 Butter",
  "🍚 Sugar",
  "🧂 Salt",
  "🌶️ Pepper",
  "☕ Coffee",
  "🍵 Tea",
  "🥤 Juice",
  "💧 Water",
  "🍪 Cookies",
  "🍫 Chocolate"
]

const filter = (query: string) => groceries.filter((item) => item.toLowerCase().includes(query.toLowerCase()))

// Each item's element, so a Command can scroll it into view
const ListItem = Html.ref("ScrollIntoViewItem", "button")

const Msg = UiSchema.TaggedEnum({
  UpdatedQuery: { query: Schema.String },
  PressedArrowDown: {},
  PressedArrowUp: {}
})

const scrollTo = (index: number) =>
  HtmlCommand.ScrollIntoView.make({ ref: ListItem.at(index), options: { block: "nearest" } }).pipe(Command.asNoop)

export const Demo = Html.component({
  name: "ScrollAreaScrollIntoViewDemo",
  model: Schema.Struct({ query: Schema.String, hovered: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ query: "", hovered: -1 }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedQuery: ({ query }) => $.evolve({ query, hovered: -1 }),
      PressedArrowDown: () => {
        const current = $.model.hovered
        const nextIndex = current + 1 >= filter($.model.query).length ? current : current + 1
        return $.evolve({ hovered: nextIndex }).run(scrollTo(nextIndex))
      },
      PressedArrowUp: () => {
        const current = $.model.hovered
        const nextIndex = current - 1 < 0 ? current : current - 1
        return $.evolve({ hovered: nextIndex }).run(scrollTo(nextIndex))
      }
    }),
  view: (h, model) => {
    const items = filter(model.query).map((item, index) =>
      UnstyledButton(h, {
        display: "block",
        bg: index === model.hovered ? "var(--mantine-color-blue-light)" : undefined,
        w: "100%",
        p: 5
      })
        .ref(ListItem.at(index))
        .children(item)
    )

    return h.div.children(
      h.div
        .on(
          "keydown",
          ({ key }) =>
            key === "ArrowDown" ? Msg.PressedArrowDown() : key === "ArrowUp" ? Msg.PressedArrowUp() : undefined,
          { preventDefault: true }
        )
        .children(
          TextInput(h, {
            value: model.query,
            onChange: (query) => Msg.UpdatedQuery({ query }),
            placeholder: "Search groceries"
          })
        ),
      ScrollArea(h, { h: 150, type: "always", mt: "md", children: items })
    )
  }
})

export const meta = { centered: true, maxWidth: 340 }
