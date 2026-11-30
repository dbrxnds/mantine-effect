/**
 * Parity harness: renders a port with Effect UI's server renderer and the
 * same component with real `@mantine/core` in React, then compares the two
 * DOM trees.
 *
 * Compared: tag names, every attribute, text. Class lists compare as sets
 * and inline styles as declaration maps, since neither order is visible to
 * CSS. Generated ids are renamed in order of appearance. `data-*=""` equals
 * `data-*="true"`, as Mantine's CSS only tests presence.
 */
import { MantineProvider } from "@mantine/core"
import type { View } from "@effect/ui"
import { Html, HtmlServer } from "@effect/ui/html"
import { assert } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement, type ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { Window } from "happy-dom"

const window = new Window()

/** Renders one view to HTML through a throwaway component, as the server would. */
export const renderEffect = (view: (h: Html.H<never>) => View.Input<never, never>): Effect.Effect<string> => {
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

const normalize = (html: string): ReadonlyArray<NormalNode | string> => {
  const document = new window.DOMParser().parseFromString(`<body>${html}</body>`, "text/html")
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
    for (const attr of Array.from(node.attributes as ArrayLike<{ name: string; value: string }>)) {
      if (attr.name === "class") attrs.class = attr.value.split(/\s+/).filter(Boolean).sort()
      else if (attr.name === "style") attrs.style = parseStyle(attr.value)
      else if (ID_ATTRS.has(attr.name)) attrs[attr.name] = idFor(attr.value)
      else if (attr.name.startsWith("data-") && (attr.value === "" || attr.value === "true")) attrs[attr.name] = true
      else attrs[attr.name] = attr.value
    }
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
export const normalizeEffect = (html: string): ReadonlyArray<NormalNode | string> => {
  const [root] = normalize(html)
  if (root === undefined || typeof root === "string" || root.attrs["data-probe"] !== "root") {
    throw new Error(`unexpected probe output: ${html}`)
  }
  return root.children
}

export const normalizeMantine = (html: string): ReadonlyArray<NormalNode | string> => normalize(html)

/**
 * Renders both sides and fails with both HTML strings when the normalized
 * trees differ.
 */
export const expectParity = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  options: {
    /** A theme override for Mantine's provider; bind the same one on the port's side with `createMantine`. */
    readonly theme?: object | undefined
  } = {}
): Effect.Effect<void> =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = renderMantine(mantine, options.theme)
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml), normalizeMantine(mantineHtml))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

/** `createElement` typed loosely: tests pass Mantine props straight through. */
export const m = (component: unknown, props?: object | null, ...children: ReadonlyArray<unknown>): ReactElement =>
  createElement(component as any, props as any, ...(children as Array<any>))
