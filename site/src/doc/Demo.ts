/**
 * Demos, as mantine.dev's `MantineDemo` (`@mantinex/demo`). A demo is one file
 * under `site/demos/<page path>/<id>.ts`, placed in a page with
 * `::Demo{id="<id>"}`. The page shows what the file renders and, under it,
 * the file's own source.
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
 *
 * The frame is `@mantinex/demo`'s: `DemoRoot` (the bordered box), `DemoArea`
 * (the demo, with `withPadding`, `centered`, `maxWidth`, `minHeight`,
 * `dimmed`, `striped`), `DemoColumns` (the demo and a 250px column of
 * controls, stacked under 620px), and `DemoCode` (`CodeHighlightTabs` with a
 * `Demo.ts` tab, copy and expand/collapse).
 */
import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  CheckIcon,
  ColorPicker,
  ColorSwatch,
  Group,
  InputWrapper,
  NativeSelect,
  Popover,
  PopoverDropdown,
  PopoverTarget,
  SegmentedControl,
  SimpleGrid,
  Slider,
  Switch,
  Text,
  TextInput,
  UnstyledButton
} from "mantine-effect"
import { stylesApiData } from "../generated/stylesApi.ts"
import { type CodeHighlightFile, CodeHighlightTabs } from "./CodeHighlight.ts"
import "./demo.css"

export interface DemoMeta {
  /** Centers the demo in its frame. */
  readonly centered?: boolean | undefined
  /** Max width of the demo inside the frame. */
  readonly maxWidth?: number | string | undefined
  readonly minHeight?: number | string | undefined
  /** Padding around the demo. On by default. */
  readonly withPadding?: boolean | undefined
  /** A dimmed background behind the demo. */
  readonly dimmed?: boolean | undefined
  /** A striped background behind the demo. */
  readonly striped?: boolean | undefined
  readonly overflow?: "hidden" | "auto" | undefined
  /** Shows the code expanded. On by default; `false` collapses it to `maxCollapsedHeight`. */
  readonly defaultExpanded?: boolean | undefined
  /** Height of the collapsed code in px. 180 by default. */
  readonly maxCollapsedHeight?: number | undefined
}

type AnyProps = Record<string, any>

type SelectData = ReadonlyArray<string | { readonly value: string; readonly label: string }>

export type Control =
  | { readonly type: "boolean"; readonly prop: string; readonly initialValue: boolean; readonly libraryValue: boolean | null }
  | { readonly type: "color"; readonly prop: string; readonly initialValue: string; readonly libraryValue: string | null }
  | { readonly type: "size"; readonly prop: string; readonly initialValue: string; readonly libraryValue: string | null }
  | {
    readonly type: "select" | "segmented"
    readonly prop: string
    readonly initialValue: string
    readonly libraryValue: string | null
    readonly data: SelectData
    /** Capitalizes the options' labels. On by default, as Mantine's. */
    readonly transformLabel?: boolean | undefined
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
 * `{{props}}` and `{{, props}}` as a configurator's: they print that
 * `classNames` (`classNames: { root: classes.root }`) while a selector is
 * hovered, and nothing otherwise.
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

/** The file name the code tab shows: the demo's own TypeScript file, as mantine.dev's `Demo.tsx`. */
const DEMO_FILE = "Demo.ts"

// ---------------------------------------------------------------------------
// Printing props as code
// ---------------------------------------------------------------------------

const printValue = (value: unknown): string =>
  typeof value === "string" ? JSON.stringify(value) : String(value)

const printKey = (key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key))

const fillTemplate = (template: string, fields: ReadonlyArray<string>) =>
  template
    .replaceAll("{{props}}", fields.length === 0 ? "{}" : `{ ${fields.join(", ")} }`)
    .replaceAll("{{, props}}", fields.length === 0 ? "" : `, ${fields.join(", ")}`)

export const printProps = (
  code: string | ((props: AnyProps) => string),
  controls: ReadonlyArray<Control>,
  values: AnyProps
): string => {
  if (typeof code === "function") return code(values)
  const fields = controls
    .filter((control) => values[control.prop] !== control.libraryValue && values[control.prop] !== "")
    .map((control) => `${printKey(control.prop)}: ${printValue(values[control.prop])}`)
  return fillTemplate(code, fields)
}

// ---------------------------------------------------------------------------
// The frame: DemoRoot, DemoArea, DemoColumns, DemoCode
// ---------------------------------------------------------------------------

/** Mantine's `rem`: a number of px scaled by `--mantine-scale`; any other value as is. */
const rem = (value: number | string | undefined) =>
  value === undefined ? undefined : typeof value === "number" ? `calc(${value / 16}rem * var(--mantine-scale))` : value

/** `DemoArea`: the demo, padded, centered, dimmed or striped as `meta` says. */
const demoArea = <Msg>(h: Html.H<Msg>, meta: DemoMeta, content: View.Input<Msg>) => {
  const withMaxWidth = meta.maxWidth !== undefined && meta.maxWidth !== 0 && meta.maxWidth !== ""
  const withMinHeight = meta.minHeight !== undefined && meta.minHeight !== 0 && meta.minHeight !== ""
  return h.div
    .class("docs-mx-area")
    .attrs({
      "data-with-padding": meta.withPadding === false ? undefined : "true",
      "data-centered": meta.centered === true ? "true" : undefined,
      "data-dimmed": meta.dimmed === true ? "true" : undefined,
      "data-striped": meta.striped === true ? "true" : undefined
    })
    .style({
      ...(meta.overflow === undefined ? {} : { overflow: meta.overflow }),
      ...(withMaxWidth ? { "--demo-flex": "1", "--demo-max-width": rem(meta.maxWidth)! } : {}),
      ...(withMinHeight ? { "--demo-min-height": rem(meta.minHeight)! } : {}),
      ...(withMaxWidth && meta.centered === true ? { "--demo-margin-y": "auto" } : {})
    })
    .children(h.div.class("docs-mx-area-inner").children(content))
}

/** `DemoColumns`: the demo beside a column of controls, under a title when given. */
const demoColumns = <Msg>(
  h: Html.H<Msg>,
  meta: DemoMeta,
  content: View.Input<Msg>,
  controls: ReadonlyArray<View.Input<Msg>>,
  options: { readonly title?: string; readonly description?: string; readonly withGrid?: boolean }
) =>
  h.div.class("docs-mx-columns-root").children(
    h.div.class("docs-mx-columns").children(
      demoArea(h, meta, content),
      h.div.class("docs-mx-controls").children(
        options.title === undefined ? null : h.div.class("docs-mx-controls-header").children(
          Text(h, { fw: 500, fz: "sm", mb: 5 }).children(options.title),
          options.description === undefined
            ? null
            : Text(h, { c: "dimmed", fz: 11, lh: 1.45 }).children(options.description)
        ),
        ...(options.withGrid === true
          ? [SimpleGrid(h, { type: "container", cols: { base: 1, "480px": 2, "780px": 4 }, p: 8 }).children(...controls)]
          : controls)
      )
    )
  )

/** `DemoCode`: the code under the demo, as `CodeHighlightTabs`. */
const demoCode = <Msg>(h: Html.H<Msg>, files: ReadonlyArray<CodeHighlightFile>, meta: DemoMeta) =>
  h.div.class("docs-mx-code").children(
    CodeHighlightTabs(h, {
      key: "code",
      props: {
        code: files,
        defaultExpanded: meta.defaultExpanded ?? true,
        ...(meta.maxCollapsedHeight === undefined ? {} : { maxCollapsedHeight: meta.maxCollapsedHeight })
      }
    })
  )

const demoFile = (code: string): CodeHighlightFile => ({ fileName: DEMO_FILE, language: "ts", code })

// ---------------------------------------------------------------------------
// Configurator controls (`@mantinex/demo`'s ConfiguratorDemo/controls)
// ---------------------------------------------------------------------------

const ControlValue = Schema.Union([Schema.String, Schema.Number, Schema.Boolean, Schema.Null])

const ConfiguratorMessage = UiSchema.TaggedEnum({
  ChangedControl: { prop: Schema.String, value: ControlValue },
  ChangedColorPickerOpened: { prop: Schema.String, opened: Schema.Boolean },
  PickedColor: { prop: Schema.String, color: Schema.String }
})
type ConfiguratorMessage = typeof ConfiguratorMessage.Type

const upperFirst = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

/** Mantine's `getControlLabel`: `leftSection` → "Left section". */
const getControlLabel = (prop: string) => upperFirst(prop.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase())

/** Mantine's `transformSelectData`: string items become `{ value, label }` with the label capitalized. */
const transformSelectData = (data: SelectData, transformLabel = true) =>
  data.map((item) => {
    const { value, label } = typeof item === "string" ? { value: item, label: item } : item
    return { value, label: transformLabel ? upperFirst(label) : label }
  })

/** `ConfiguratorSize.control`'s marks: the slider runs 0–100 in steps of 25. */
const SIZE_MARKS = [
  { value: 0, label: "xs" },
  { value: 25, label: "sm" },
  { value: 50, label: "md" },
  { value: 75, label: "lg" },
  { value: 100, label: "xl" }
] as const

/** `DEFAULT_THEME.colors` without `dark`, in theme order. */
const SWATCH_COLORS = ["gray", "red", "pink", "grape", "violet", "indigo", "blue", "cyan", "teal", "green", "lime", "yellow", "orange"]

/** `ConfiguratorColor.control`'s `ColorWheelIcon`. */
const ColorWheelIcon = <Msg>(h: Html.H<Msg>) =>
  h.svg
    .attrs({ xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 200 200" })
    .style({ width: "calc(1.125rem * var(--mantine-scale))", height: "calc(1.125rem * var(--mantine-scale))" })
    .children(
      ...[
        ["#FF5178", "M100 0a100 100 0 00-50 13.398l30 51.961A40 40 0 01100 60V0z"],
        ["#FF9259", "M49.982 13.408a99.999 99.999 0 00-36.595 36.61l51.968 29.99a40 40 0 0114.638-14.645l-30.01-51.955z"],
        ["#FFD23B", "M13.386 50.02A100 100 0 000 100.025l60-.014a40 40 0 015.354-20.002L13.386 50.021z"],
        ["#89C247", "M0 100a99.999 99.999 0 0013.398 50l51.961-30A40.001 40.001 0 0160 100H0z"],
        ["#49B296", "M13.39 149.989a100.001 100.001 0 0036.599 36.607l30.006-51.958a39.99 39.99 0 01-14.639-14.643l-51.965 29.994z"],
        ["#2897B1", "M49.989 186.596A99.995 99.995 0 0099.987 200l.008-60a39.996 39.996 0 01-20-5.362l-30.007 51.958z"],
        ["#3EC3FF", "M100 200c17.554 0 34.798-4.621 50-13.397l-30-51.962A40 40 0 01100 140v60z"],
        ["#09A1E5", "M150.003 186.601a100.001 100.001 0 0036.601-36.604l-51.962-29.998a40 40 0 01-14.641 14.641l30.002 51.961z"],
        ["#077CCC", "M186.607 149.992A99.993 99.993 0 00200 99.99l-60 .006a39.998 39.998 0 01-5.357 20.001l51.964 29.995z"],
        ["#622876", "M200 100c0-17.554-4.621-34.798-13.397-50l-51.962 30A39.997 39.997 0 01140 100h60z"],
        ["#962B7C", "M186.597 49.99a99.994 99.994 0 00-36.606-36.598l-29.995 51.965a40 40 0 0114.643 14.64l51.958-30.006z"],
        ["#CB2E81", "M149.976 13.384A99.999 99.999 0 0099.973 0l.016 60a40.001 40.001 0 0120.002 5.353l29.985-51.97z"]
      ].map(([fill, d]) => h.path.attrs({ fill: fill!, d: d! }))
    )

interface ColorState {
  /** The color picker's color, `#fff` at first as Mantine's. */
  readonly picked: string
  readonly opened: boolean
}

const controlView = (
  h: Html.H<ConfiguratorMessage>,
  control: Control,
  value: unknown,
  color: ColorState
): View.Input<ConfiguratorMessage> => {
  const changed = (next: string | number | boolean | null) =>
    ConfiguratorMessage.ChangedControl({ prop: control.prop, value: next })
  const label = getControlLabel(control.prop)
  switch (control.type) {
    case "boolean":
      return Switch(h, { label, checked: value === true, onChange: (checked) => changed(checked) })
    case "string":
      return TextInput(h, {
        label,
        placeholder: "Enter prop value",
        value: String(value ?? ""),
        onChange: (next) => changed(next)
      })
    case "select":
      return NativeSelect(h, {
        label,
        data: transformSelectData(control.data, control.transformLabel),
        value: String(value),
        onChange: (next) => changed(next)
      })
    case "segmented":
      return InputWrapper(h, {
        labelElement: "div",
        label,
        children: SegmentedControl(h, {
          key: `segmented-${control.prop}`,
          data: transformSelectData(control.data, control.transformLabel),
          value: String(value),
          fullWidth: true,
          transitionDuration: 150,
          onChange: (next) => changed(next)
        })
      })
    case "size": {
      const mark = SIZE_MARKS.find((item) => item.label === value) ?? SIZE_MARKS[2]
      return InputWrapper(h, {
        labelElement: "div",
        label,
        children: Slider(h, {
          key: `size-${control.prop}`,
          value: mark.value,
          label: (step: number) => SIZE_MARKS.find((item) => item.value === step)?.label ?? "",
          step: 25,
          marks: SIZE_MARKS,
          styles: { markLabel: { display: "none" } },
          thumbLabel: "Size",
          onChange: (step) => changed(SIZE_MARKS.find((item) => item.value === step)?.label ?? "md")
        })
      })
    }
    case "number":
      return InputWrapper(h, {
        labelElement: "div",
        label,
        children: Slider(h, {
          key: `number-${control.prop}`,
          value: typeof value === "number" ? value : 0,
          ...(control.min === undefined ? {} : { min: control.min }),
          ...(control.max === undefined ? {} : { max: control.max }),
          ...(control.step === undefined ? {} : { step: control.step }),
          thumbLabel: "Size",
          onChange: (next) => changed(next)
        })
      })
    case "color": {
      const pick = (next: string) => ConfiguratorMessage.PickedColor({ prop: control.prop, color: next })
      return InputWrapper(h, {
        labelElement: "div",
        label,
        children: Group(h, { gap: 2, mt: 2, wrap: "wrap" }).children(
          ...SWATCH_COLORS.map((swatch) =>
            ColorSwatch(h, {
              color: `var(--mantine-color-${swatch}-filled)`,
              radius: "sm",
              className: "docs-mx-configurator-swatch",
              "aria-label": swatch,
              onPress: changed(swatch)
            }).children(value === swatch ? CheckIcon(h, { className: "docs-mx-configurator-check" }) : null)
          ),
          Popover(h, {
            key: `color-${control.prop}`,
            opened: color.opened,
            onChange: (opened) => ConfiguratorMessage.ChangedColorPickerOpened({ prop: control.prop, opened }),
            radius: "md",
            position: "bottom-end",
            shadow: "md",
            children: (popover) => [
              PopoverTarget(
                popover,
                UnstyledButton(h, { className: "docs-mx-configurator-color-control" })
                  .attr("aria-label", "Pick color")
                  .children(ColorWheelIcon(h))
              ),
              PopoverDropdown(popover, { p: 8 }).children(
                ColorPicker(h, { key: `picker-${control.prop}`, value: color.picked, format: "rgba", onChange: pick }),
                TextInput(h, {
                  value: color.picked,
                  placeholder: "Enter color",
                  radius: "md",
                  size: "xs",
                  mt: "xs",
                  onChange: pick
                })
              )
            ]
          })
        )
      })
    }
  }
}

// ---------------------------------------------------------------------------
// Configurator
// ---------------------------------------------------------------------------

const makeConfigurator = (name: string, definition: ConfiguratorDemo, meta: DemoMeta) =>
  Html.component({
    name,
    model: Schema.Struct({
      values: Schema.Record(Schema.String, ControlValue),
      picked: Schema.Record(Schema.String, Schema.String),
      colorPickerOpened: Schema.NullOr(Schema.String)
    }),
    message: ConfiguratorMessage
  }).make({
    init: () => ({
      values: Object.fromEntries(definition.controls.map((control) => [control.prop, control.initialValue])),
      picked: {},
      colorPickerOpened: null
    }),
    update: ($, message) =>
      ConfiguratorMessage.match(message, {
        ChangedControl: ({ prop, value }) => $.evolve({ values: (values) => ({ ...values, [prop]: value }) }),
        ChangedColorPickerOpened: ({ prop, opened }) =>
          $.evolve({ colorPickerOpened: (current) => (opened ? prop : current === prop ? null : current) }),
        PickedColor: ({ prop, color }) =>
          $.evolve({
            picked: (picked) => ({ ...picked, [prop]: color }),
            values: (values) => ({ ...values, [prop]: color })
          })
      }),
    view: (h, { values, picked, colorPickerOpened }) => {
      const props = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null))
      return h.div.class("docs-mx-root").children(
        demoColumns(
          h,
          meta,
          definition.render(h as never, props) as View.Input<never>,
          definition.controls.map((control) =>
            controlView(h, control, values[control.prop], {
              picked: picked[control.prop] ?? "#fff",
              opened: colorPickerOpened === control.prop
            })
          ),
          { withGrid: true }
        ),
        demoCode(h, [demoFile(printProps(definition.code, definition.controls, values))], meta)
      )
    }
  })

// ---------------------------------------------------------------------------
// Styles API demo
// ---------------------------------------------------------------------------

const StylesApiMessage = UiSchema.TaggedEnum({
  HoveredSelector: { selector: Schema.NullOr(Schema.String) }
})

/** `StylesApiDemo`'s `getCss`: the `Demo.module.css` that outlines the hovered selector. */
const stylesApiCss = (hovered: string | null) =>
  hovered === null
    ? "/*\n * Hover over selectors to apply outline styles\n *\n */"
    : `.${hovered} {\n  outline: 2px solid #fe0d45;\n  outline-offset: -2px; \n}\n`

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
      const selectors = stylesApiData[definition.component]?.selectors ?? {}
      const props = hovered === null ? {} : { classNames: { [hovered]: "docs-mx-hovered-selector" } }
      const controls = Object.entries(selectors).map(([selector, description]) =>
        UnstyledButton(h, { className: "docs-mx-selector" })
          .on("mouseenter", StylesApiMessage.HoveredSelector({ selector }))
          .on("mouseleave", StylesApiMessage.HoveredSelector({ selector: null }))
          .children(Text(h, { mb: 2 }).children(selector), Text(h, { fz: 11, c: "dimmed" }).children(description))
      )
      return h.div.class("docs-mx-root").children(
        demoColumns(h, meta, definition.render(h as never, props) as View.Input<never>, controls, {
          title: "Component Styles API",
          description: "Hover over selectors to highlight corresponding elements"
        }),
        demoCode(
          h,
          [
            { fileName: "Demo.module.css", language: "css", code: stylesApiCss(hovered) },
            demoFile(fillTemplate(definition.code, hovered === null ? [] : [`classNames: { ${hovered}: classes.${hovered} }`]))
          ],
          meta
        )
      )
    }
  })

// ---------------------------------------------------------------------------
// Code demos
// ---------------------------------------------------------------------------

/** The demo file as a reader would write it: the docs' own `meta` export is left out. */
export const cleanSource = (source: string) =>
  source
    .replace(/\n*export const meta(?::[^=]+)?\s*=\s*\{[^}]*\}\s*(?:satisfies [A-Za-z]+)?\n?/, "\n")
    .replace(/^import type \{ DemoMeta[^\n]*\n/m, "")
    .replace(/^import \{[^}]*\} from "[^"]*site\/src\/doc\/Demo\.ts"\n/m, "")
    .trim()

// Each demo is its own component, so its stateful parts (Tooltips, CopyButtons,
// Transitions…) never meet another demo's under one parent. Its definition is
// made once per demo module and reused: a new definition each render would
// remount the demo. Keyed by module: two pages can both have a demo called `usage`.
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
      h.div.class("docs-mx-root").children(
        demoArea(
          h,
          meta,
          module.Demo !== undefined
            ? module.Demo(h as never, { key: "demo" })
            : module.view !== undefined
            ? module.view(h as never)
            : null
        ),
        source === undefined ? null : demoCode(h, [demoFile(cleanSource(source))], meta)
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
