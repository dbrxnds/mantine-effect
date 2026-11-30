// @vitest-environment happy-dom
import { Pill as MPill, PillsInput as MPillsInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Pill, PillGroup } from "../src/components/Pill.ts"
import { PillsInput, PillsInputField } from "../src/components/PillsInput.ts"
import { expectParity, m } from "./parity.ts"

const tags = ["one", "two"]

const mantine = (props: Record<string, unknown>, field: Record<string, unknown> = {}) =>
  m(MPillsInput, props, m(MPill.Group, null, ...tags.map((tag) => m(MPill, { key: tag, withRemoveButton: true }, tag)), m(MPillsInput.Field, { placeholder: "Add", ...field })))

const port = (props: Record<string, unknown>, field: Record<string, unknown> = {}) => (h: Html.H<never>) =>
  PillsInput(h, {
    ...(props as any),
    children: (pillsInput) =>
      PillGroup(h, { size: pillsInput.size as string }).children(
        tags.map((tag) =>
          Pill(h, {
            withRemoveButton: true,
            group: { size: pillsInput.size as string },
            variant: pillsInput.variant === "filled" ? "contrast" : undefined
          }).children(tag)
        ),
        PillsInputField(h, { pillsInput, placeholder: "Add", ...(field as any) })
      )
  })

describe("PillsInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>, Record<string, unknown>?]> = [
    ["default", {}],
    ["label, description, error", { label: "Tags", description: "Some", error: "Bad" }],
    ["size lg, filled variant", { label: "Tags", size: "lg", variant: "filled" }],
    ["disabled", { label: "Tags", disabled: true }],
    ["required, radius, sections", { label: "Tags", required: true, radius: "md", leftSection: "L", rightSection: "R" }],
    ["field: hidden type, pointer", { label: "Tags" }, { type: "hidden", pointer: true }],
    ["field: auto type, read only", { label: "Tags" }, { type: "auto", readOnly: true }],
    ["field: disabled itself", { label: "Tags" }, { disabled: true }],
    ["unstyled", { label: "Tags", unstyled: true }]
  ]
  for (const [name, props, field] of cases) {
    it.effect(name, () => expectParity(port(props, field), mantine({ id: "tags", ...props }, field)))
  }
})

const DraftMessage = UiSchema.TaggedEnum({ UpdatedDraft: { draft: Schema.String } })

const Draft = Html.component({
  name: "Draft",
  model: Schema.Struct({ draft: Schema.String }),
  message: DraftMessage
}).make({
  init: () => ({ draft: "" }),
  update: { UpdatedDraft: ($, { draft }) => $.evolve({ draft }) },
  view: (h, model) =>
    h.div(
      h.p(`draft: ${model.draft}`),
      PillsInput(h, {
        label: "Tags",
        children: (pillsInput) =>
          PillsInputField(h, { pillsInput, value: model.draft, onChange: (draft) => DraftMessage.UpdatedDraft({ draft }) })
      })
    )
})

describe("PillsInput behaviour", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("typing in the field reaches the caller", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Draft, {})
        yield* play.type(Locator.className("mantine-PillsInputField-field"), "abc")
        yield* play.expect(Locator.text("draft: abc")).toExist()
      }))
  })
})
