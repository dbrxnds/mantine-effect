/**
 * Demos, as mantine.dev's `MantineDemo`. A demo is one file under
 * `site/demos/<page path>/<id>.ts`, placed in a page with `::Demo{id="<id>"}`.
 * The page shows what the file renders and, under it, the file's own source.
 *
 * A demo file exports one of:
 *
 * - `view`: a stateless demo, `(h) => …`. Mantine's `type: 'code'` with no state.
 * - `Demo`: an `Html.component` with no props, for a demo with state. Its Model
 *   owns every value, as in any Effect UI app.
 * - `configurator`: Mantine's `type: 'configurator'`, controls that set props,
 *   with the code printed from the template in `code`.
 * - `stylesApi`: Mantine's `type: 'styles-api'`, which outlines the element of
 *   the selector under the pointer.
 *
 * and optionally `meta`, the frame options of `MantineDemo`.
 */
import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Box,
  ColorSwatch,
  Group,
  NumberInput,
  NativeSelect,
  SegmentedControl,
  Slider,
  Stack,
  Switch,
  Text,
  TextInput,
  UnstyledButton
} from "mantine-effect"
import { CheckIcon } from "#icons"
import { stylesApiData } from "../generated/stylesApi.ts"
import { CodeHighlight } from "./CodeHighlight.ts"

export interface DemoMeta {
  /** Centers the demo in its frame. */
  readonly centered?: boolean | undefined
  /** Max width of the demo inside the frame, centered. */
  readonly maxWidth?: number | string | undefined
  readonly minHeight?: number | string | undefined
  /** Padding around the demo. On by default. */
  readonly withPadding?: boolean | undefined
  /** A dimmed background behind the demo. */
  readonly dimmed?: boolean | undefined
  /** Shows the code open. Code of 25 lines or fewer is always open. */
  readonly defaultExpanded?: boolean | undefined
}

type AnyProps = Record<string, any>

export type Control =
  | { readonly type: "boolean"; readonly prop: string; readonly initialValue: boolean; readonly libraryValue: boolean | null }
  | { readonly type: "color"; readonly prop: string; readonly initialValue: string; readonly libraryValue: string | null }
  | { readonly type: "size"; readonly prop: string; readonly initialValue: string; readonly libraryValue: string | null }
  | {
    readonly type: "select" | "segmented"
    readonly prop: string
    readonly initialValue: string
    readonly libraryValue: string | null
    readonly data: ReadonlyArray<string | { readonly value: string; readonly label: string }>
  }
  | { readonly type: "string"; readonly prop: string; readonly initialValue: string; readonly libraryValue: string | null }
  | {
    readonly type: "number"
    readonly prop: string
    readonly initialValue: number
    readonly libraryValue: number | null
    readonly min?: number | undefined
    readonly max?: number | undefined
    readonly step?: number | undefined
  }

/**
 * Mantine's configurator. `render` draws the component with the controls'
 * props. `code` is the source to show: `{{props}}` becomes the props that
 * differ from the library's defaults as an object literal (`{ variant: "light" }`,
 * or `{}`), and `{{, props}}` becomes them as more fields of an object you
 * already write (`, variant: "light"`, or nothing).
 */
export interface ConfiguratorDemo {
  readonly controls: ReadonlyArray<Control>
  readonly render: (h: Html.H<never>, props: AnyProps) => View.Input<never>
  /** The template, or a function of the controls' values for code the placeholders can't print. */
  readonly code: string | ((props: AnyProps) => string)
}

/**
 * Mantine's Styles API demo. `component` names the Styles API data
 * (`Badge`); `render` must pass `props` on to the component, which carry a
 * `classNames` that outlines the hovered selector's element. `code` takes
 * `{{props}}` and `{{, props}}` as a configurator's, which print nothing here.
 */
export interface StylesApiDemo {
  readonly component: string
  readonly render: (h: Html.H<never>, props: AnyProps) => View.Input<never>
  readonly code: string
}

export interface DemoModule {
  readonly meta?: DemoMeta
  readonly view?: (h: Html.H<never>) => View.Input<never>
  readonly Demo?: (h: Html.H<never>, options: { readonly key: string }) => View.Input<never>
  readonly configurator?: ConfiguratorDemo
  readonly stylesApi?: StylesApiDemo
}

// ---------------------------------------------------------------------------
// Printing props as code
// ---------------------------------------------------------------------------

const printValue = (value: unknown): string =>
  typeof value === "string" ? JSON.stringify(value) : String(value)

const printKey = (key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key))

export const printProps = (
  code: string | ((props: AnyProps) => string),
  controls: ReadonlyArray<Control>,
  values: AnyProps
): string => {
  if (typeof code === "function") return code(values)
  const template = code
  const fields = controls
    .filter((control) => values[control.prop] !== control.libraryValue && values[control.prop] !== "")
    .map((control) => `${printKey(control.prop)}: ${printValue(values[control.prop])}`)
  return template
    .replaceAll("{{props}}", fields.length === 0 ? "{}" : `{ ${fields.join(", ")} }`)
    .replaceAll("{{, props}}", fields.length === 0 ? "" : `, ${fields.join(", ")}`)
}

// ---------------------------------------------------------------------------
// Configurator
// ---------------------------------------------------------------------------

const ControlValue = Schema.Union([Schema.String, Schema.Number, Schema.Boolean, Schema.Null])

const ConfiguratorMessage = UiSchema.TaggedEnum({
  ChangedControl: { prop: Schema.String, value: ControlValue }
})

const SIZES = ["xs", "sm", "md", "lg", "xl"]
const COLORS = ["dark", "gray", "red", "pink", "grape", "violet", "indigo", "blue", "cyan", "teal", "green", "lime", "yellow", "orange"]

const label = <Msg>(h: Html.H<Msg>, prop: string) => Text(h, { size: "sm", fw: 500, mb: 4 }).children(prop)

const controlView = (h: Html.H<typeof ConfiguratorMessage.Type>, control: Control, value: unknown) => {
  const changed = (next: string | number | boolean | null) =>
    ConfiguratorMessage.ChangedControl({ prop: control.prop, value: next })
  switch (control.type) {
    case "boolean":
      return Switch(h, { label: control.prop, checked: value === true, onChange: (checked) => changed(checked) })
    case "string":
      return TextInput(h, {
        label: control.prop,
        size: "xs",
        value: String(value ?? ""),
        onChange: (next) => changed(next)
      })
    case "number":
      return NumberInput(h, {
        label: control.prop,
        size: "xs",
        value: typeof value === "number" ? value : "",
        ...(control.min === undefined ? {} : { min: control.min }),
        ...(control.max === undefined ? {} : { max: control.max }),
        ...(control.step === undefined ? {} : { step: control.step }),
        onChange: (next) => changed(typeof next === "number" ? next : null)
      })
    case "select":
      return NativeSelect(h, {
        label: control.prop,
        size: "xs",
        data: control.data.map((item) => (typeof item === "string" ? { value: item, label: item } : item)),
        value: String(value),
        onChange: (next) => changed(next)
      })
    case "segmented":
      return Stack(h, { gap: 0 }).children(
        label(h, control.prop),
        SegmentedControl(h, {
          key: `segmented-${control.prop}`,
          size: "xs",
          fullWidth: true,
          data: control.data.map((item) => (typeof item === "string" ? { value: item, label: item } : item)),
          value: String(value),
          onChange: (next) => changed(next)
        })
      )
    case "size": {
      const index = Math.max(0, SIZES.indexOf(String(value)))
      return Stack(h, { gap: 0 }).children(
        label(h, control.prop),
        Slider(h, {
          key: `size-${control.prop}`,
          min: 0,
          max: SIZES.length - 1,
          step: 1,
          value: index,
          label: (step: number) => SIZES[step] ?? "",
          marks: SIZES.map((size, step) => ({ value: step, label: size })),
          mb: "lg",
          onChange: (step) => changed(SIZES[step] ?? "md")
        })
      )
    }
    case "color":
      return Stack(h, { gap: 0 }).children(
        label(h, control.prop),
        Group(h, { gap: 4 }).children(
          ...COLORS.map((color) =>
            ColorSwatch(h, {
              color: `var(--mantine-color-${color}-filled)`,
              size: 22,
              component: h.button.attr("type", "button").attr("aria-label", color).on("click", changed(color)),
              style: { cursor: "pointer", color: "var(--mantine-color-white)" }
            }).children(value === color ? CheckIcon(h, { size: 12 }) : null)
          )
        )
      )
  }
}

const makeConfigurator = (name: string, definition: ConfiguratorDemo, meta: DemoMeta) =>
  Html.component({
    name,
    model: Schema.Struct({ values: Schema.Record(Schema.String, ControlValue) }),
    message: ConfiguratorMessage
  }).make({
    init: () => ({
      values: Object.fromEntries(definition.controls.map((control) => [control.prop, control.initialValue]))
    }),
    update: ($, message) =>
      ConfiguratorMessage.match(message, {
        ChangedControl: ({ prop, value }) => $.evolve({ values: (values) => ({ ...values, [prop]: value }) })
      }),
    view: (h, { values }) => {
      const props = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null))
      return h.div.class("docs-demo").children(
        h.div.class("docs-demo-configurator").children(
          previewView(h, meta, definition.render(h as never, props) as View.Input<never>),
          h.div.class("docs-demo-controls").children(
            Stack(h, { gap: "md" }).children(
              ...definition.controls.map((control) => controlView(h, control, values[control.prop]))
            )
          )
        ),
        codeView(h, printProps(definition.code, definition.controls, values), { ...meta, defaultExpanded: true })
      )
    }
  })

// ---------------------------------------------------------------------------
// Styles API demo
// ---------------------------------------------------------------------------

const StylesApiMessage = UiSchema.TaggedEnum({
  HoveredSelector: { selector: Schema.NullOr(Schema.String) }
})

const makeStylesApiDemo = (name: string, definition: StylesApiDemo, meta: DemoMeta) =>
  Html.component({
    name,
    model: Schema.Struct({ hovered: Schema.NullOr(Schema.String) }),
    message: StylesApiMessage
  }).make({
    init: () => ({ hovered: null }),
    update: ($, message) =>
      StylesApiMessage.match(message, {
        HoveredSelector: ({ selector }) => $.evolve({ hovered: selector })
      }),
    view: (h, { hovered }) => {
      const selectors = Object.keys(stylesApiData[definition.component]?.selectors ?? {})
      const props = hovered === null ? {} : { classNames: { [hovered]: "docs-styles-api-highlight" } }
      return h.div.class("docs-demo").children(
        h.div.class("docs-demo-configurator").children(
          previewView(h, meta, definition.render(h as never, props) as View.Input<never>),
          h.div.class("docs-demo-controls").children(
            Text(h, { size: "sm", fw: 500, mb: "xs" }).children("Component Styles API"),
            Text(h, { size: "xs", c: "dimmed", mb: "sm" }).children("Hover over selectors to highlight corresponding elements"),
            Stack(h, { gap: 2 }).children(
              ...selectors.map((selector) =>
                UnstyledButton(h, {
                  className: "docs-styles-api-selector",
                  attributes: { root: { "data-hovered": hovered === selector ? "true" : undefined } }
                })
                  .on("mouseenter", StylesApiMessage.HoveredSelector({ selector }))
                  .on("mouseleave", StylesApiMessage.HoveredSelector({ selector: null }))
                  .on("focus", StylesApiMessage.HoveredSelector({ selector }))
                  .on("blur", StylesApiMessage.HoveredSelector({ selector: null }))
                  .children(selector)
              )
            )
          )
        ),
        codeView(h, definition.code.replaceAll("{{props}}", "{}").replaceAll("{{, props}}", ""), meta)
      )
    }
  })

// ---------------------------------------------------------------------------
// The frame
// ---------------------------------------------------------------------------

const previewView = <Msg>(h: Html.H<Msg>, meta: DemoMeta, content: View.Input<never>) =>
  h.div
    .class("docs-demo-preview")
    .attr("data-centered", meta.centered === true ? "true" : undefined)
    .attr("data-dimmed", meta.dimmed === true ? "true" : undefined)
    .attr("data-padding", meta.withPadding === false ? "false" : undefined)
    .attr(
      "style",
      meta.minHeight === undefined ? undefined : `min-height: ${typeof meta.minHeight === "number" ? `${meta.minHeight}px` : meta.minHeight}`
    )
    .children(
      Box(h, {
        className: "docs-demo-inner",
        ...(meta.maxWidth === undefined ? {} : { maw: meta.maxWidth, mx: "auto" }),
        w: meta.maxWidth === undefined ? undefined : "100%"
      }).children(content as View.Input<Msg>)
    )

/** The demo file as a reader would write it: the docs' own `meta` export is left out. */
export const cleanSource = (source: string) =>
  source
    .replace(/\n*export const meta(?::[^=]+)?\s*=\s*\{[^}]*\}\s*(?:satisfies [A-Za-z]+)?\n?/, "\n")
    .replace(/^import type \{ DemoMeta[^\n]*\n/m, "")
    .replace(/^import \{[^}]*\} from "[^"]*site\/src\/doc\/Demo\.ts"\n/m, "")
    .trim()

const codeView = <Msg>(h: Html.H<Msg>, code: string, meta: DemoMeta) => {
  const open = meta.defaultExpanded === true || code.split("\n").length <= 25
  return h.details
    .class("docs-demo-code")
    .attr("open", open ? "" : undefined)
    .children(
      h.summary.children(open ? "Code" : "Show code"),
      CodeHighlight(h, { code, language: "ts" })
    )
}

// Each demo is its own component, so its stateful parts (Tooltips, CopyButtons,
// Transitions…) never meet another demo's under one parent. Cached by module: two
// pages can both have a demo called `usage`.
type Frame = (h: Html.H<any>, options: { readonly key: string }) => View.Content<any>
const frames = new WeakMap<DemoModule, Frame>()

const makeFrame = (name: string, module: DemoModule, source: string | undefined) => {
  const meta = module.meta ?? {}
  if (module.configurator !== undefined) return makeConfigurator(`Configurator${name}`, module.configurator, meta)
  if (module.stylesApi !== undefined) return makeStylesApiDemo(`StylesApi${name}`, module.stylesApi, meta)
  return Html.component({ name: `Frame${name}`, model: Schema.Struct({}), message: Schema.Never }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) =>
      h.div.class("docs-demo").children(
        previewView(
          h,
          meta,
          module.Demo !== undefined
            ? module.Demo(h as never, { key: "demo" })
            : module.view !== undefined
            ? module.view(h as never)
            : null
        ),
        source === undefined ? null : codeView(h, cleanSource(source), meta)
      )
  })
}

/** One `::Demo` island: the frame, the demo and its code. */
export const DemoView = <Msg>(h: Html.H<Msg>, options: {
  readonly id: string
  readonly module: DemoModule | undefined
  readonly source: string | undefined
}) => {
  const { id, module, source } = options
  if (module === undefined) {
    return h.div.class("docs-demo-missing").children(`Missing demo: ${id}`)
  }
  let frame = frames.get(module)
  if (frame === undefined) {
    frame = makeFrame(`Demo_${id.replace(/[^A-Za-z0-9]+/g, "_")}`, module, source) as unknown as Frame
    frames.set(module, frame)
  }
  return (frame as (h: Html.H<Msg>, options: { readonly key: string }) => View.Content<Msg>)(h, { key: `demo-${id}` })
}
