import { Command, UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Box,
  Popover,
  PopoverDropdown,
  PopoverTarget,
  ScrollAreaAutosize,
  Text,
  TextInput,
  UnstyledButton
} from "mantine-effect"

const groceries = [
  "Apples",
  "Bananas",
  "Oranges",
  "Milk",
  "Bread",
  "Eggs",
  "Chicken",
  "Beef",
  "Pasta",
  "Rice",
  "Potatoes",
  "Onions",
  "Tomatoes",
  "Cucumbers",
  "Carrots",
  "Lettuce",
  "Spinach",
  "Broccoli",
  "Cheese",
  "Yogurt",
  "Butter",
  "Sugar",
  "Salt",
  "Pepper",
  "Coffee",
  "Tea",
  "Juice",
  "Water",
  "Cookies",
  "Chocolate"
]

const filter = (query: string) => groceries.filter((item) => item.toLowerCase().includes(query.toLowerCase()))

// Each item's element, so a Command can scroll it into view
const ListItem = Html.ref("AutosizePopoverItem", "button")

const Msg = UiSchema.TaggedEnum({
  UpdatedQuery: { query: Schema.String },
  FocusedSearch: {},
  BlurredSearch: {},
  PressedArrowDown: {},
  PressedArrowUp: {}
})

const scrollTo = (index: number) =>
  HtmlCommand.ScrollIntoView.make({ ref: ListItem.at(index), options: { block: "nearest" } }).pipe(Command.asNoop)

export const Demo = Html.component({
  name: "ScrollAreaAutosizePopoverDemo",
  model: Schema.Struct({ query: Schema.String, opened: Schema.Boolean, hovered: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ query: "", opened: false, hovered: -1 }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedQuery: ({ query }) => $.evolve({ query, hovered: -1 }),
      FocusedSearch: () => $.evolve({ opened: true }),
      BlurredSearch: () => $.evolve({ opened: false }),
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

    return Popover(h, {
      width: "target",
      opened: model.opened,
      children: (popover) => [
        PopoverTarget(
          popover,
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
                onFocus: Msg.FocusedSearch(),
                onBlur: Msg.BlurredSearch(),
                onChange: (query) => Msg.UpdatedQuery({ query }),
                placeholder: "Search groceries"
              })
            )
        ),
        PopoverDropdown(popover, { p: 0 }).children(
          ScrollAreaAutosize(h, {
            mah: 200,
            type: "always",
            scrollbars: "y",
            children: Box(h, { px: "xs", py: 5 }).children(
              items.length > 0 ? items : Text(h, { c: "dimmed" }).children("Nothing found")
            )
          })
        )
      ]
    })
  }
})

export const meta = { centered: true, maxWidth: 340 }
