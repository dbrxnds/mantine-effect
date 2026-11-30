import type { Html } from "@effect/ui/html"
import { Button, type ButtonOptions, Group, InlineStyles } from "mantine-effect"
import { ArrowRightIcon } from "#icons"

// Demo.module.css, with Mantine's `@mixin light`, `dark` and `rtl` written out
const css = `
.demo-send-files-root {
  border-top-left-radius: var(--mantine-radius-xl);
  border-bottom-left-radius: var(--mantine-radius-xl);
  padding-left: 4px;

  [dir="rtl"] & {
    padding-left: calc(var(--button-padding-x) / 1.5);
    padding-right: 4px;
    border-top-left-radius: var(--mantine-radius-md);
    border-top-right-radius: var(--mantine-radius-xl);
    border-bottom-left-radius: var(--mantine-radius-md);
    border-bottom-right-radius: var(--mantine-radius-xl);
  }

  /* The following styles will be applied only when button is disabled */
  &[data-disabled] {
    [data-mantine-color-scheme="light"] & {
      border: 1px solid var(--mantine-color-gray-2);
    }

    [data-mantine-color-scheme="dark"] & {
      border: 1px solid var(--mantine-color-dark-4);
    }

    /* You can target child elements that are inside .root[data-disabled] */
    & .demo-send-files-section[data-position="left"] {
      opacity: 0.6;
    }
  }
}

.demo-send-files-section {
  /* Apply styles only to left section */
  &[data-position="left"] {
    --section-size: calc(var(--button-height) - 8px);

    background-color: var(--mantine-color-body);
    color: var(--mantine-color-text);
    height: var(--section-size);
    width: var(--section-size);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--mantine-radius-xl);
  }

  &[data-position="right"] {
    [dir="rtl"] & {
      transform: rotate(180deg);
    }
  }
}
`

const classes = { root: "demo-send-files-root", section: "demo-send-files-section" }

const SendFilesButton = <Msg>(h: Html.H<Msg>, options: ButtonOptions<Msg>) =>
  Button(h, { ...options, classNames: classes })

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    Group(h).children(
      SendFilesButton(h, { leftSection: "12", rightSection: ArrowRightIcon(h, { size: 18 }) }).children("Send files"),
      SendFilesButton(h, { leftSection: "3", rightSection: ArrowRightIcon(h, { size: 18 }), disabled: true }).children(
        "Send files"
      )
    )
  )

export const meta = { centered: true }
