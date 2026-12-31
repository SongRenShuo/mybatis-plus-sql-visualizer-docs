---
title: "Standalone SQL Preview Workbench"
description: "Shape SQL without opening a project file: paste SQL or a mapper XML fragment into the side-panel SQL Preview tab, get parameters and dynamic conditions recognised, then format, fill values, copy runnable SQL or run it directly."
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# Standalone SQL Preview Workbench

<GeoFacts />

You copied a statement from somewhere else and want to know what it assembles into and how the parameters land in it — with no Wrapper call to click and no mapper file worth creating. Paste it in, parse it, and run it if you need to.

## Opening and recognition

| Route | Action |
|------|--------|
| Side panel | The "SQL Preview" tab inside the SQL Visualizer tool window |
| Menu | Tools → "Open SQL Preview Workbench" |
| Shortcut | `Alt+Shift+P` (macOS `Cmd+Shift+P`) |

When the clipboard already holds something that looks like SQL or a mapper XML fragment, opening through the menu or the shortcut prefills it; the tab itself never prefills. Click "Parse & Preview" and recognition weighs the evidence in the fragment:

| Form | Notes |
|------|-------|
| Plain SQL | A complete statement with `?` or `#{name}` placeholders |
| Mapper XML statement block | A fragment containing `<select>` / `<insert>` / `<update>` / `<delete>` tags — it does not have to be a full `<mapper>` file |
| iBatis 2 statement | `<dynamic>` / `<isNotNull>` condition tags, `#id#` / `$name$` placeholder syntax |
| Escaped forms | `&lt;` / `&gt;` tags copied out of a web page, fragments wrapped in a markdown code fence |

Tag names overlap heavily between mapper XML and iBatis 2, so the decision weighs proprietary tags, attributes, placeholder syntax and DTD. When the evidence is not decisive, both parsing chains are tried and the one that works wins. With several statements, the first is shown and the status line reports the total.

The input is capped at 100,000 characters, the same limit MCP uses for fragments. Anything longer is refused with an explanation rather than silently truncated and half-parsed.

## What you can do with the result

<GifPlayer src="/demo/d2_sql_preview_workbench.gif" alt="Standalone SQL preview workbench: paste a SELECT with #{keyword} / #{status} into the input box, click Parse &amp; Preview and the parameter rows plus static performance advice appear below; Clear returns it to the empty state" />

The toolbar holds the input-side actions; once parsing succeeds, two output actions appear at the bottom:

| Action | What it does |
|--------|--------------|
| Execute SQL | Runs through the same execution chain as statement preview — data source selection, write confirmation, the `${}` gate, the dialect gate, results in the embedded console. Disabled until you parse |
| Copy SQL | Copies the runnable SQL without comments, parameters rendered as the values filled in |

"Open in Dialog" hands the input to the full preview dialog for finer value filling and condition toggling.

::: details Three extra actions (When to read: you want the dialog first, a fragment is missing, or you want to load a file)

**Static checks on paste**: a successful parse immediately runs the static performance rules and the findings land in the same performance-advice line the preview panel already has — `SELECT *`, a missing WHERE clause and similar issues at a glance. The rules are shared with statement preview and never duplicated.

**Open the dialog first, paste afterwards**: with an empty input, "Open in Dialog" still gives you an empty dialog. Paste straight into that editor and roughly 0.8 seconds of silence is enough to recognise parameters and condition rows — the same result as parsing in the tab first. Once recognition succeeds it stops rewriting your input. Dialogs opened from ordinary statement preview are unaffected.

**Fill in a missing fragment on the spot**: if the preview references a `<sql>` fragment missing from the current context, the result area says "Missing fragment: X — click to fill it in"; click, paste the fragment body, and the SQL re-parses in place with the fragment expanded. "Choose from file…" pulls the matching `<sql id>` block out of a mapper XML you pick. Dialogs opened from a gutter icon, the SQL log or history do not show this entry point.

**Load from file**: "Load from file…" takes a mapper XML from the project, replaces the input with its content and parses it, with the status line reporting the loaded file name; files over 100,000 characters are not loaded and the reason is stated. The entry point exists only in the workbench — the preview dialog is a shared display layer used by more than twenty entry points, and swapping the file there would silently change where the statement came from.
:::

### The `${}` notice for plain SQL

If pasted plain SQL contains an unescaped `${...}`, an informational notice appears above the result area: the statement contains raw substitutions whose text is not escaped, which is an injection surface. Dismiss it and it stays quiet for the rest of the session. Counting matches the mapper XML side: `${}` inside string literals or comments counts as a literal and is not reported, and the `\${` escape form is not reported either. Without this notice, the only defences for pasted SQL are the confirmation prompt before execution and the comment added on copy — paste alone would not reveal the substitution surface.

## Known boundaries

- The workbench is a "pasted text" entry point with no project context: `<include>` only resolves through the fill-in box, and entity resolution and type inference work from what the fragment itself says
- The tab's presence is backed by the Registry key `sqlvis.preview.standaloneTab`; when disabled the tab is not mounted, and opening through the menu or shortcut returns a notification pointing at the key rather than failing silently
- One statement is shown at a time; with several, the status line reports the total — split the fragment to work through the rest

> Have a suggestion or hit a problem? [Open the feedback pool](/en/about/feedback?category=other)
