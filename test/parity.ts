/**
 * Parity harness: renders a port with Effect UI's server renderer and the
 * same component with real `@mantine/core` in React, then compares the two
 * DOM trees.
 *
 * Compared: tag names, every attribute, text. Class lists compare as sets
 * and inline styles as declaration maps, since neither order is visible to
 * CSS. Generated ids are renamed in order of appearance. `data-*=""` equals
 * `data-*="true"`, as Mantine's CSS only tests presence.
 *
 * Styles compare by what applies, not by how they're delivered. Mantine
 * puts responsive values in `<style>` elements with generated classes
 * (`__m__-*`, `__mdi__-*`); the port uses the generated rules of
 * `src/core/responsive.ts` (`mantine-r-*` classes and `--mantine-r-*`
 * values) and, for container queries, `InlineStyles` inside the root. Both
 * sides' rules are applied to the elements they match: `style` holds the
 * base declarations (rules, then inline), `@media` the declarations under
 * each media or container query. The style elements, generated classes and
 * value properties themselves are then removed.
 */
import { MantineProvider } from "@mantine/core"
import { Html, HtmlServer } from "@effect/ui/html"
import { assert } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement, type ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { Window } from "happy-dom"
import { responsivePropertyCss } from "../src/core/responsive.ts"
import { DEFAULT_THEME, mergeMantineTheme } from "../src/core/theme.ts"

const window = new Window()

/** Renders one view to HTML through a throwaway component, as the server would. */
export const renderEffect = (view: (h: Html.H<never>) => unknown): Effect.Effect<string> => {
  const Probe = Html.component({
    name: "Probe",
    model: Schema.Struct({}),
    message: Schema.Never
  }).make({
    init: () => ({}),
    update: (_, message) => message,
    view: (h) => h.div.attr("data-probe", "root").children(view(h as unknown as Html.H<never>) as any)
  })
  return (HtmlServer.renderToHtml(Probe as any, {}) as Effect.Effect<{ readonly html: string }>).pipe(
    Effect.map((rendered) => rendered.html)
  )
}

export const renderMantine = (element: ReactElement, theme?: object): string =>
  renderToStaticMarkup(
    createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false, theme: theme as any }, element)
  )

export interface NormalNode {
  readonly tag: string
  readonly attrs: Record<string, unknown>
  readonly children: ReadonlyArray<NormalNode | string>
}

const ID_ATTRS = new Set(["id", "for", "aria-describedby", "aria-labelledby", "aria-controls", "aria-owns", "list"])

const parseStyle = (style: string): Record<string, string> => {
  const out: Record<string, string> = {}
  let depth = 0
  let current = ""
  const declarations: Array<string> = []
  for (const char of style) {
    if (char === "(") depth++
    if (char === ")") depth--
    if (char === ";" && depth === 0) {
      declarations.push(current)
      current = ""
    } else current += char
  }
  declarations.push(current)
  for (const declaration of declarations) {
    const index = declaration.indexOf(":")
    if (index < 0) continue
    const name = declaration.slice(0, index).trim()
    const value = declaration.slice(index + 1).trim().replace(/\s+/g, " ")
    if (name) out[name] = value
  }
  return out
}

interface Rule {
  readonly condition: string
  readonly selector: string
  readonly declarations: Record<string, string>
}

/** Parses `sel{decls}`, `@media Q{sel{decls}}` and `@container Q{sel{decls}}` blocks. */
export const parseRules = (css: string): Array<Rule> => {
  const rules: Array<Rule> = []
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "")
  let i = 0
  const readBlock = (from: number): [string, number] => {
    let depth = 0
    for (let j = from; j < text.length; j++) {
      if (text[j] === "{") depth++
      else if (text[j] === "}") {
        depth--
        if (depth === 0) return [text.slice(from + 1, j), j + 1]
      }
    }
    return [text.slice(from + 1), text.length]
  }
  const parseFlat = (body: string, condition: string) => {
    let k = 0
    while (k < body.length) {
      const open = body.indexOf("{", k)
      if (open < 0) break
      const selector = body.slice(k, open).trim()
      const close = body.indexOf("}", open)
      for (const one of selector.split(",")) {
        rules.push({ condition, selector: one.trim(), declarations: parseStyle(body.slice(open + 1, close)) })
      }
      k = close + 1
    }
  }
  while (i < text.length) {
    const open = text.indexOf("{", i)
    if (open < 0) break
    const prelude = text.slice(i, open).trim()
    const [body, next] = readBlock(open)
    if (prelude.startsWith("@")) {
      const condition = prelude.replace(/^@media\s*/, "@media ").replace(/\s+/g, " ")
      parseFlat(body, condition)
    } else {
      for (const one of prelude.split(",")) {
        rules.push({ condition: "", selector: one.trim(), declarations: parseStyle(body) })
      }
    }
    i = next
  }
  return rules
}

const GENERATED_CLASS = /^(__m__-|__mdi__-|mantine-r-)/
const VALUE_PROPERTY = /^--mantine-r-/

const generatedRules = new Map<string, Array<Rule>>()
const portRules = (theme: object | undefined): Array<Rule> => {
  const merged = mergeMantineTheme(DEFAULT_THEME, theme as any)
  const key = JSON.stringify(merged.breakpoints)
  let rules = generatedRules.get(key)
  if (!rules) {
    // Mantine renders with `withGlobalClasses: false`, so the hiddenFrom/visibleFrom
    // rules stay out on both sides (test/visibility.test.ts compares those).
    rules = parseRules(responsivePropertyCss(merged))
    generatedRules.set(key, rules)
  }
  return rules
}

const resolveVars = (value: string, inline: Record<string, string>): string =>
  value.replace(/var\((--mantine-r-[a-z0-9-]+)\)/g, (match, name: string) => inline[name] ?? match)

export interface NormalizeOptions {
  /** Rules that apply besides the `<style>` elements in the HTML (the port's generated sheet). */
  readonly rules?: ReadonlyArray<Rule> | undefined
  /** Attributes to drop everywhere, such as Mantine's leaked `color`. */
  readonly dropAttributes?: ReadonlyArray<string> | undefined
}

const normalize = (html: string, options: NormalizeOptions = {}): ReadonlyArray<NormalNode | string> => {
  const document = new window.DOMParser().parseFromString(`<body>${html}</body>`, "text/html")
  // Every <style> in the output (Mantine's inline ones, the port's
  // InlineStyles) adds rules, and goes.
  const rules: Array<Rule> = [...(options.rules ?? [])]
  for (const style of Array.from(document.querySelectorAll("style")) as Array<any>) {
    rules.push(...parseRules(style.textContent as string))
    style.remove()
  }
  // React 19 adds a preload <link> per <img>.
  for (const link of Array.from(document.querySelectorAll("link[rel=preload]")) as Array<any>) link.remove()
  const drop = new Set(options.dropAttributes ?? [])
  const ids = new Map<string, string>()
  const idFor = (value: string) =>
    value.split(/\s+/).filter(Boolean).map((id) => {
      if (!ids.has(id)) ids.set(id, `#${ids.size}`)
      return ids.get(id)
    }).join(" ")
  const visit = (node: any): NormalNode | string | undefined => {
    if (node.nodeType === 3) {
      const text = node.textContent as string
      return text === "" ? undefined : text
    }
    if (node.nodeType !== 1) return undefined
    const attrs: Record<string, unknown> = {}
    const classes: Array<string> = (node.getAttribute("class") ?? "").split(/\s+/).filter(Boolean)
    const inline = parseStyle(node.getAttribute("style") ?? "")
    for (const attr of Array.from(node.attributes as ArrayLike<{ name: string; value: string }>)) {
      if (attr.name === "class" || attr.name === "style" || drop.has(attr.name)) continue
      if (ID_ATTRS.has(attr.name)) attrs[attr.name] = idFor(attr.value)
      else if (attr.name.startsWith("data-") && (attr.value === "" || attr.value === "true")) attrs[attr.name] = true
      else attrs[attr.name] = attr.value
    }
    // Styles by condition: rules on this element's classes, then inline.
    const byCondition: Record<string, Record<string, string>> = {}
    for (const rule of rules) {
      if (!rule.selector.startsWith(".") || !classes.includes(rule.selector.slice(1))) continue
      const target = (byCondition[rule.condition] ??= {})
      for (const [name, value] of Object.entries(rule.declarations)) target[name] = resolveVars(value, inline)
    }
    const base: Record<string, string> = { ...byCondition[""] }
    for (const [name, value] of Object.entries(inline)) if (!VALUE_PROPERTY.test(name)) base[name] = value
    const kept = classes.filter((name) => !GENERATED_CLASS.test(name)).sort()
    if (kept.length > 0) attrs.class = kept
    if (Object.keys(base).length > 0) attrs.style = base
    const media = Object.fromEntries(
      Object.entries(byCondition).filter(([condition]) => condition !== "").sort(([a], [b]) => a.localeCompare(b))
    )
    if (Object.keys(media).length > 0) attrs["@media"] = media
    const children: Array<NormalNode | string> = []
    for (const child of Array.from(node.childNodes as ArrayLike<unknown>)) {
      const out = visit(child)
      if (out === undefined) continue
      const last = children[children.length - 1]
      if (typeof out === "string" && typeof last === "string") children[children.length - 1] = last + out
      else children.push(out)
    }
    return { tag: (node.tagName as string).toLowerCase(), attrs, children }
  }
  const body = document.body
  const out: Array<NormalNode | string> = []
  for (const child of Array.from(body.childNodes as ArrayLike<unknown>)) {
    const node = visit(child)
    if (node !== undefined) out.push(node)
  }
  return out
}

/** The probe's content: what the port rendered inside the throwaway root. */
export const normalizeEffect = (
  html: string,
  options: NormalizeOptions & { readonly theme?: object | undefined } = {}
): ReadonlyArray<NormalNode | string> => {
  const [root] = normalize(html, { ...options, rules: [...portRules(options.theme), ...(options.rules ?? [])] })
  if (root === undefined || typeof root === "string" || root.attrs["data-probe"] !== "root") {
    throw new Error(`unexpected probe output: ${html}`)
  }
  return root.children
}

export const normalizeMantine = (html: string, options: NormalizeOptions = {}): ReadonlyArray<NormalNode | string> =>
  normalize(html, options)

/**
 * Renders both sides and fails with both HTML strings when the normalized
 * trees differ.
 */
export const expectParity = (
  port: (h: Html.H<never>) => unknown,
  mantine: ReactElement,
  options: {
    /** A theme override for Mantine's provider; bind the same one on the port's side with `createMantine`. */
    readonly theme?: object | undefined
    /**
     * Attributes Mantine writes by mistake (props leaked onto the DOM, such
     * as `color` or `radius`), dropped from Mantine's side only. Name each in
     * the test with the reason.
     */
    readonly mantineQuirks?: ReadonlyArray<string> | undefined
  } = {}
): Effect.Effect<void> =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = renderMantine(mantine, options.theme)
    try {
      assert.deepStrictEqual(
        normalizeEffect(portHtml, { theme: options.theme }),
        normalizeMantine(mantineHtml, { dropAttributes: options.mantineQuirks })
      )
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

/** `createElement` typed loosely: tests pass Mantine props straight through. */
export const m = (component: unknown, props?: object | null, ...children: ReadonlyArray<unknown>): ReactElement =>
  createElement(component as any, props as any, ...(children as Array<any>))
