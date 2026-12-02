/**
 * mantine.dev's code blocks: `@mantine/code-highlight`'s `CodeHighlight` (a
 * block in the prose, as mantine.dev's `MdxPre`) and `CodeHighlightTabs` (a
 * demo's code: file tabs, expand/collapse, copy), with the same DOM shape,
 * sizes and colors, written with the port's components (`ActionIcon`,
 * `Tooltip`, `CopyButton`, `ScrollArea`, `UnstyledButton`).
 *
 * Prism tokenizes the source, and each token becomes a `<span class="token …">`
 * built with `h`: there is no `innerHTML`, so the source is never parsed as
 * markup. mantine.dev's shiki themes (GitHub light, Mantine's dark) are mapped
 * onto Prism's tokens in `code-highlight.css`.
 */
import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ActionIcon, CopyButton, ScrollArea, Tooltip, UnstyledButton } from "mantine-effect"
import Prism from "prismjs"
import "prismjs/components/prism-typescript"
import "prismjs/components/prism-bash"
import "prismjs/components/prism-json"
import "prismjs/components/prism-css"
import "prismjs/components/prism-markup"
import "prismjs/components/prism-diff"
import "./code-highlight.css"

const aliases: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "typescript",
  javascript: "typescript",
  sh: "bash",
  shell: "bash",
  html: "markup",
  scss: "css"
}

const grammarFor = (language: string): { grammar: Prism.Grammar | undefined; name: string } => {
  const name = aliases[language] ?? language
  return { grammar: Prism.languages[name], name }
}

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------

type Token = string | Prism.Token

const identifierAtEnd = /([A-Za-z_$][\w$]*)(\s*)$/
const identifierAtStart = /^(\s*)([A-Za-z_$][\w$]*)/

const contentOf = (token: Token | undefined) =>
  token === undefined ? undefined : typeof token === "string" ? token : typeof token.content === "string" ? token.content : undefined

const isToken = (token: Token | undefined, type: string, content?: string) =>
  token !== undefined && typeof token !== "string" && token.type === type &&
  (content === undefined || contentOf(token) === content)

/**
 * Prism leaves a script's names plain; shiki gives object keys, declared
 * constants and members their own colors. Splits those out of the plain
 * strings, by their neighbours: `key:`, `const name`, `.member`.
 */
const refineScript = (stream: ReadonlyArray<Token>): Array<Token> => {
  const out: Array<Token> = []
  stream.forEach((token, index) => {
    if (typeof token !== "string") {
      out.push(token)
      return
    }
    const previous = stream[index - 1]
    const next = stream[index + 1]
    let rest = token
    const before: Array<Token> = []
    const after: Array<Token> = []
    const start = identifierAtStart.exec(rest)
    if (start !== null && isToken(previous, "keyword") && ["const", "let", "var"].includes(contentOf(previous) ?? "")) {
      before.push(start[1]!, new Prism.Token("variable", start[2]!))
      rest = rest.slice(start[0].length)
    } else if (start !== null && start[1] === "" && isToken(previous, "punctuation", ".") && !isToken(next, "punctuation", "(")) {
      before.push(new Prism.Token("member", start[2]!))
      rest = rest.slice(start[0].length)
    }
    const end = identifierAtEnd.exec(rest)
    if (end !== null && isToken(next, "operator", ":") && !/[?]\s*$/.test(rest.slice(0, end.index))) {
      after.push(new Prism.Token("property-key", end[1]!), end[2]!)
      rest = rest.slice(0, end.index)
    }
    out.push(...before, ...(rest === "" ? [] : [rest]), ...after)
  })
  // A key's colon is punctuation, as shiki's `punctuation.separator.key-value`.
  return out.map((token, index) =>
    isToken(token, "operator", ":") && isToken(out[index - 1], "property-key") ? new Prism.Token("punctuation", ":") : token
  )
}

const cssValue = /(-?\d*\.?\d+)([a-z%]*)|(#[0-9a-fA-F]{3,8})\b|([a-zA-Z][\w-]*)/g

/** Prism leaves a declaration's value plain; shiki colors its numbers, units, colors and keywords. */
const refineCss = (stream: ReadonlyArray<Token>): Array<Token> => {
  const out: Array<Token> = []
  let inValue = false
  for (const token of stream) {
    if (typeof token !== "string") {
      if (isToken(token, "punctuation", ":") && isToken(out.at(-1), "property")) inValue = true
      else if (isToken(token, "punctuation", ";") || isToken(token, "punctuation", "}")) inValue = false
      out.push(token)
      continue
    }
    if (!inValue) {
      out.push(token)
      continue
    }
    let last = 0
    for (const match of token.matchAll(cssValue)) {
      if (match.index > last) out.push(token.slice(last, match.index))
      if (match[1] !== undefined) {
        out.push(new Prism.Token("css-number", match[1]))
        if (match[2] !== "") out.push(new Prism.Token("css-unit", match[2]!))
      } else if (match[3] !== undefined) {
        out.push(new Prism.Token("hexcode", match[3]))
      } else {
        out.push(new Prism.Token("css-value", match[4]!))
      }
      last = match.index + match[0].length
    }
    if (last < token.length) out.push(token.slice(last))
  }
  return out
}

const refine = (name: string, stream: ReadonlyArray<Token>) =>
  name === "typescript" ? refineScript(stream) : name === "css" ? refineCss(stream) : [...stream]

const tokens = <Msg>(h: Html.H<Msg>, name: string, stream: Prism.TokenStream): Array<View.Content<Msg> | string> =>
  refine(name, typeof stream === "string" ? [stream] : Array.isArray(stream) ? stream : [stream]).map((token) =>
    typeof token === "string"
      ? token
      : h.span
        .class("token", token.type, ...(token.alias === undefined ? [] : Array.isArray(token.alias) ? token.alias : [token.alias]))
        .children(...tokens(h, name, token.content))
  )

export const highlight = <Msg>(h: Html.H<Msg>, code: string, language: string) => {
  const { grammar, name } = grammarFor(language)
  return grammar === undefined ? [code] : tokens(h, name, Prism.tokenize(code, grammar))
}

/** Mantine's `normalizeCode`: no leading or trailing blank lines or whitespace. */
const normalizeCode = (code: string) => code.trim()

/** A short hash of the code: the default key of a block's stateful parts, so blocks under one parent differ. */
const hash = (text: string) => {
  let value = 5381
  for (let index = 0; index < text.length; index++) value = ((value << 5) + value + text.charCodeAt(index)) | 0
  return (value >>> 0).toString(36)
}

// ---------------------------------------------------------------------------
// Icons: @mantine/code-highlight's CopyIcon and ExpandIcon, @mantinex/dev-icons' file icons
// ---------------------------------------------------------------------------

const strokeIcon = <Msg>(h: Html.H<Msg>, paths: ReadonlyArray<string>) =>
  h.svg
    .attrs({
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: "0 0 24 24",
      "stroke-width": "2",
      stroke: "currentColor",
      fill: "none",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    })
    .children(
      h.path.attrs({ stroke: "none", d: "M0 0h24v24H0z", fill: "none" }),
      ...paths.map((d) => h.path.attr("d", d))
    )

const CopyIcon = <Msg>(h: Html.H<Msg>, copied: boolean) =>
  strokeIcon(
    h,
    copied
      ? ["M5 12l5 5l10 -10"]
      : [
        "M8 8m0 2a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2z",
        "M16 8v-2a2 2 0 0 0 -2 -2h-8a2 2 0 0 0 -2 2v8a2 2 0 0 0 2 2h2"
      ]
  )

const ExpandIcon = <Msg>(h: Html.H<Msg>, expanded: boolean) =>
  strokeIcon(
    h,
    expanded
      ? ["M12 13v-8l-3 3m6 0l-3 -3", "M9 17l1 0", "M14 17l1 0", "M19 17l1 0", "M4 17l1 0"]
      : ["M12 11v8l3 -3m-6 0l3 3", "M9 7l1 0", "M14 7l1 0", "M19 7l1 0", "M4 7l1 0"]
  )

const TypeScriptIcon = <Msg>(h: Html.H<Msg>) =>
  h.svg
    .attrs({ xmlns: "http://www.w3.org/2000/svg", preserveAspectRatio: "xMidYMid", viewBox: "0 0 256 256" })
    .style({ width: "calc(0.875rem * var(--mantine-scale))", height: "calc(0.875rem * var(--mantine-scale))" })
    .children(
      h.path.attrs({
        fill: "#3178C6",
        d: "M20 0h216c11.046 0 20 8.954 20 20v216c0 11.046-8.954 20-20 20H20c-11.046 0-20-8.954-20-20V20C0 8.954 8.954 0 20 0z"
      }),
      h.path.attrs({
        fill: "#FFF",
        d: "M150.518 200.475v27.62c4.492 2.302 9.805 4.028 15.938 5.179 6.133 1.151 12.597 1.726 19.393 1.726 6.622 0 12.914-.633 18.874-1.899 5.96-1.266 11.187-3.352 15.678-6.257 4.492-2.906 8.048-6.704 10.669-11.394 2.62-4.689 3.93-10.486 3.93-17.391 0-5.006-.749-9.394-2.246-13.163a30.748 30.748 0 00-6.479-10.055c-2.821-2.935-6.205-5.567-10.149-7.898-3.945-2.33-8.394-4.531-13.347-6.602-3.628-1.497-6.881-2.949-9.761-4.359-2.879-1.41-5.327-2.848-7.342-4.316-2.016-1.467-3.571-3.021-4.665-4.661-1.094-1.64-1.641-3.495-1.641-5.567 0-1.899.489-3.61 1.468-5.135s2.362-2.834 4.147-3.927c1.785-1.094 3.973-1.942 6.565-2.547 2.591-.604 5.471-.906 8.638-.906 2.304 0 4.737.173 7.299.518 2.563.345 5.14.877 7.732 1.597a53.669 53.669 0 017.558 2.719 41.7 41.7 0 016.781 3.797v-25.807c-4.204-1.611-8.797-2.805-13.778-3.582-4.981-.777-10.697-1.165-17.147-1.165-6.565 0-12.784.705-18.658 2.115-5.874 1.409-11.043 3.61-15.506 6.602-4.463 2.993-7.99 6.805-10.582 11.437-2.591 4.632-3.887 10.17-3.887 16.615 0 8.228 2.375 15.248 7.127 21.06 4.751 5.811 11.963 10.731 21.638 14.759a291.458 291.458 0 0110.625 4.575c3.283 1.496 6.119 3.049 8.509 4.66 2.39 1.611 4.276 3.366 5.658 5.265 1.382 1.899 2.073 4.057 2.073 6.474a9.901 9.901 0 01-1.296 4.963c-.863 1.524-2.174 2.848-3.93 3.97-1.756 1.122-3.945 1.999-6.565 2.632-2.62.633-5.687.95-9.2.95-5.989 0-11.92-1.05-17.794-3.151-5.875-2.1-11.317-5.25-16.327-9.451zm-46.036-68.733H140V109H41v22.742h35.345V233h28.137V131.742z"
      })
    )

const CssIcon = <Msg>(h: Html.H<Msg>) =>
  h.svg
    .attrs({ xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 1000 1000" })
    .style({ width: "calc(0.875rem * var(--mantine-scale))", height: "calc(0.875rem * var(--mantine-scale))" })
    .children(
      h.path.attrs({ fill: "#639", d: "M0 0h840a160 160 0 01160 160v680a160 160 0 01-160 160H160A160 160 0 010 840V0z" }),
      h.path.attrs({
        fill: "#fff",
        d: "M253 817V649c0-67 43-103 108-103 64-1 104 41 102 112h-74c2-27-10-47-30-46-25 0-32 17-32 49v146c0 31 10 46 32 47 23 0 32-23 30-49h74c4 73-42 116-107 115-63 0-103-35-103-103zm237-12h69c1 32 11 52 33 52s30-13 30-43c0-25-11-39-38-52l-26-12c-46-22-65-49-65-103 0-60 38-102 100-102s95 43 96 113h-67c0-29-6-49-28-49-20 0-30 10-30 35s9 35 33 45l24 11c51 24 73 55 73 113 0 69-39 107-103 107s-100-44-101-115zm226 0h70c0 32 11 52 32 52s30-13 30-43c0-25-10-39-38-52l-26-12c-46-22-64-49-64-103 0-60 37-102 100-102s94 43 96 113h-67c-1-29-7-49-29-49-20 0-29 10-29 35s8 35 32 45l25 11c50 24 72 55 72 113 0 69-39 107-103 107s-100-44-101-115z"
      })
    )

/** `@mantinex/dev-icons`' `getCodeFileIcon`. */
const fileIcon = <Msg>(h: Html.H<Msg>, fileName: string) =>
  /\.tsx?$/.test(fileName) ? TypeScriptIcon(h) : /\.s?css$/.test(fileName) ? CssIcon(h) : null

// ---------------------------------------------------------------------------
// The block
// ---------------------------------------------------------------------------

/** `CodeHighlightControl`: an `ActionIcon` with `variant="none"` and a tooltip under it. */
const control = <Msg>(
  h: Html.H<Msg>,
  options: { readonly key: string; readonly label: string; readonly icon: View.Input<Msg>; readonly target: Html.Element<Msg, never, any, any, any> }
) =>
  Tooltip(h, {
    key: options.key,
    label: options.label,
    position: "bottom",
    fz: "sm",
    transitionProps: { duration: 0 },
    children: ActionIcon(h, { variant: "none", className: "docs-ch-control", component: options.target }).children(
      options.icon
    )
  })

const copyControl = <Msg>(h: Html.H<Msg>, key: string, code: string) =>
  CopyButton(h, {
    key: `copy-${key}`,
    props: { value: code },
    view: (copyButton) =>
      control(h, {
        key: `copy-tooltip-${key}`,
        label: copyButton.copied ? "Copied" : "Copy",
        icon: CopyIcon(h, copyButton.copied),
        target: copyButton.copy(h.button.attr("aria-label", copyButton.copied ? "Copied" : "Copy code"))
      })
  })

interface BlockOptions<Msg> {
  readonly key: string
  readonly code: string
  readonly language: string
  readonly withCopyButton: boolean
  readonly expanded: boolean
  /** The expand/collapse control and "Expand code" button send this; absent, there is neither. */
  readonly onExpandedChange?: ((expanded: boolean) => Msg) | undefined
  readonly maxCollapsedHeight?: number | undefined
  /** `CodeHighlightTabs`' offset under the file tabs. */
  readonly withOffset: boolean
  readonly mdx?: boolean | undefined
}

/** Mantine's `CodeHighlight` markup: controls, the scroll area with the code, the "Expand code" button. */
const block = <Msg>(h: Html.H<Msg>, options: BlockOptions<Msg>) => {
  const code = normalizeCode(options.code)
  const onExpandedChange = options.onExpandedChange
  return h.div
    .class("docs-ch")
    .attr("dir", "ltr")
    .attr("data-mdx", options.mdx === true ? "true" : undefined)
    .style(options.maxCollapsedHeight === undefined ? {} : { "--ch-max-height": `${options.maxCollapsedHeight}px` })
    .children(
      h.div
        .class("docs-ch-controls")
        .attr("data-with-offset", options.withOffset ? "true" : undefined)
        .children(
          onExpandedChange === undefined ? null : control(h, {
            key: `expand-${options.key}`,
            label: options.expanded ? "Collapse code" : "Expand code",
            icon: ExpandIcon(h, options.expanded),
            target: h.button
              .attr("aria-label", options.expanded ? "Collapse code" : "Expand code")
              .on("click", onExpandedChange(!options.expanded))
          }),
          options.withCopyButton ? copyControl(h, options.key, code) : null
        ),
      ScrollArea(h, {
        key: `scroll-${options.key}`,
        type: "hover",
        scrollbarSize: 4,
        dir: "ltr",
        offsetScrollbars: false,
        className: "docs-ch-scrollarea",
        mod: { collapsed: !options.expanded },
        children: h.div.class("docs-ch-code-wrapper").children(
          h.pre
            .class("docs-ch-pre")
            .attr("data-with-offset", options.withOffset ? "true" : undefined)
            .children(
              h.code
                .class("docs-ch-code", `language-${options.language}`)
                .children(...highlight(h, code, options.language))
            )
        )
      }),
      onExpandedChange === undefined ? null : UnstyledButton(h, {
        className: "docs-ch-show-code",
        mod: { hidden: options.expanded },
        onPress: onExpandedChange(true)
      }).children("Expand code")
    )
}

export interface CodeHighlightOptions {
  readonly code: string
  readonly language?: string | undefined
  /** Copy button in the corner. On by default. */
  readonly withCopy?: boolean | undefined
  /** Keys the block's stateful parts apart from other blocks under the same parent. */
  readonly key?: string | undefined
}

/** A code block in the prose: mantine.dev's `MdxPre`, a `CodeHighlight` with a copy button. */
export const CodeHighlight = <Msg>(h: Html.H<Msg>, options: CodeHighlightOptions) =>
  block(h, {
    key: options.key ?? hash(options.code),
    code: options.code,
    language: options.language ?? "ts",
    withCopyButton: options.withCopy !== false,
    expanded: true,
    withOffset: false,
    mdx: true
  })

// ---------------------------------------------------------------------------
// CodeHighlightTabs
// ---------------------------------------------------------------------------

export const CodeHighlightFile = Schema.Struct({
  fileName: Schema.String,
  language: Schema.String,
  code: Schema.String
})
export type CodeHighlightFile = typeof CodeHighlightFile.Type

export const CodeHighlightTabsProps = Schema.Struct({
  code: Schema.Array(CodeHighlightFile),
  /** Shows the code expanded at first. `true` by default, as `@mantinex/demo`'s `DemoCode`. */
  defaultExpanded: Schema.optional(Schema.Boolean),
  /** Max height of the collapsed code, in px. 180 by default. */
  maxCollapsedHeight: Schema.optional(Schema.Number)
})

const CodeHighlightTabsMessage = UiSchema.TaggedEnum({
  SelectedFile: { index: Schema.Number },
  ChangedExpanded: { expanded: Schema.Boolean }
})

/**
 * Mantine's `CodeHighlightTabs` as `@mantinex/demo`'s `DemoCode` sets it up:
 * a tab per file with its icon, the expand/collapse and copy controls, and
 * the code collapsed to `maxCollapsedHeight` with an "Expand code" button.
 * The active file and the expanded state are its Model.
 */
export const CodeHighlightTabs = Html.component({
  name: "DocsCodeHighlightTabs",
  props: CodeHighlightTabsProps,
  model: Schema.Struct({ active: Schema.Number, expanded: Schema.Boolean }),
  message: CodeHighlightTabsMessage
}).make({
  init: ($) => ({ active: 0, expanded: $.props.defaultExpanded ?? true }),
  update: ($, message) =>
    CodeHighlightTabsMessage.match(message, {
      SelectedFile: ({ index }) => $.evolve({ active: index }),
      ChangedExpanded: ({ expanded }) => $.evolve({ expanded })
    }),
  view: (h, model) => {
    const files = h.props.code
    if (files.length === 0) return h.div
    const active = Math.min(model.active, files.length - 1)
    const current = files[active]!
    return h.div.class("docs-ch-tabs").children(
      ScrollArea(h, {
        key: "files",
        type: "never",
        dir: "ltr",
        offsetScrollbars: false,
        className: "docs-ch-files-scrollarea",
        children: h.div.class("docs-ch-files").children(
          ...files.map((file, index) =>
            UnstyledButton(h, {
              className: "docs-ch-file",
              mod: { active: index === active },
              onPress: CodeHighlightTabsMessage.SelectedFile({ index })
            }).children(
              h.span.class("docs-ch-file-icon").children(fileIcon(h, file.fileName)),
              h.span.children(file.fileName)
            )
          )
        )
      }),
      block(h, {
        key: "code",
        code: current.code,
        language: current.language,
        withCopyButton: true,
        expanded: model.expanded,
        onExpandedChange: (expanded) => CodeHighlightTabsMessage.ChangedExpanded({ expanded }),
        maxCollapsedHeight: h.props.maxCollapsedHeight,
        withOffset: true
      })
    )
  }
})
