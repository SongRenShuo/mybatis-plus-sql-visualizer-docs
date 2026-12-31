---
title: "In-place SQL Formatting in Source (Annotation Concatenation / mapper XML Statement Body)"
description: "Format the SQL inside MyBatis annotation concatenations and mapper XML statement bodies right in the editor — context menu or the taken-over Ctrl+Alt+L, dynamic tag skeletons kept byte-for-byte, placeholders untouched, one-step Ctrl+Z."
---

# In-place SQL Formatting in Source

No preview window, no copy-paste — put the cursor inside a MyBatis annotation concatenation or a mapper XML statement, reformat that SQL into readable shape, and it stays in the file.

### Two ways to trigger it

| Entry | How | Notes |
|------|-----|-------|
| Context menu | Cursor in the SQL region → right-click → **Format SQL in Annotation/XML** | Pinned to the end of the editor context menu |
| Shortcut | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> | i.e. the platform `Reformat Code` shortcut — the plugin takes over while the cursor is in a SQL region, everything else goes to the IDE unchanged |

<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> is a **conditional takeover**, not a new key binding: at startup the plugin swaps the platform's own `Reformat Code` action for a wrapper with the same semantics — in-place formatting inside a formattable SQL region, byte-for-byte delegation to the original everywhere else. So the shortcut follows your active keymap: rebind `Reformat Code` and it moves with it, nothing is hard-coded.

## What it can format

**Annotation concatenation** — string concatenation inside `@Select` / `@Update` / `@Insert` / `@Delete`, reflowed from the annotation start to the end of the statement; single value, array (`@Select({"a", "b"})`) and `+` concatenation are all recognised.

<GifPlayer src="/demo/d1_source_format_annot.gif" alt="In-place annotation SQL formatting: the caret sits in a single-line @Select annotation; pressing Ctrl+Alt+L expands the ten column names one per line with FROM / WHERE / ORDER BY each on its own line, and Ctrl+Z takes it back to the compressed form in one step" />

**mapper XML statement body** — the SQL inside `<select>` / `<insert>` / `<update>` / `<delete>`, plus `<sql>` fragments. With `<if>` / `<where>` / `<foreach>` dynamic tags in the body, a cursor inside a child tag still works — the plugin walks up to the nearest statement tag.

<GifPlayer src="/demo/d1b_source_format_xml.gif" alt="In-place XML statement-body formatting: the caret sits in an INSERT squeezed onto one line; pressing Ctrl+Alt+L splits it into INSERT / INTO column list / VALUES lines with every #{} placeholder kept verbatim, and Ctrl+Z undoes it in one step" />

Only the statement under the cursor is touched, never the rest of the file. On the XML side only the range between the start tag's closing `>` and the end tag's `</` is replaced — the tags and their attributes stay byte-for-byte identical.

## Safety boundary

Reformatting only changes layout, never semantics — the text is parsed before and after and a four-part fingerprint is compared; any mismatch and nothing is written back:

- **Placeholder text sequence**: the content inside `#{...}` / `${...}` compared byte for byte; one character of drift and the write is refused
- **SQL token sequence after whitespace folding**: placeholders removed, whitespace runs normalised, token order compared — only "whitespace that is allowed to move" may move
- **Dynamic tag skeleton**: open/close structure and nesting of `<if test="...">` and friends preserved
- **`<trim>` / `<where>` / `<set>` override hit lengths**: prefix/suffix stitching semantics unchanged
- **One undoable command**: the whole operation is a single `WriteCommandAction` (command name `Format SQL in Annotation/XML`), so <kbd>Ctrl</kbd>+<kbd>Z</kbd> takes you back in one step

If the SQL is already in its most readable form, no file change happens — you just get "SQL is already in its most readable form", with no empty diff.

::: details Written-back form follows the original literals (When to read: JDK 8 projects, or the string form changed after formatting)
Whether the write-back uses a plain string literal or a text block (`"""`) follows the **original** first segment: plain strings (`"..."` concatenation) are written back as plain strings with **no text block produced**, so JDK 8 projects do not break compilation; an existing text block stays a text block; and redundant `+ ""` segments are dropped. Formatting never upgrades your syntax form — it only improves the layout.
:::

::: details When the `<script>` wrapper is malformed, nothing is formatted (When to read: formatting does nothing, or the wrapper is reported malformed)
Dynamic SQL wrapped in `<script>` needs a proper shell (matching `<script>…</script>`). When it is malformed the plugin refuses outright: "Not formatted: the &lt;script&gt; wrapper is malformed (…). Fix it to &lt;script&gt;...&lt;/script&gt; first, then format again". Fix the shell first — with an unclear shell there is no safe way to determine SQL boundaries, so it would rather do nothing.
:::

## Boundaries and what it does not do

| | Notes |
|---|---|
| Operates on | Source in the editor (annotation concatenation / mapper XML statement body); not selection-based — the granularity is the statement under the cursor |
| Result goes to | Written back into the source file; the preview panel's formatter only changes what is displayed, never a file |
| Undo | One-step <kbd>Ctrl</kbd>+<kbd>Z</kbd>; rearranging inside the preview involves no file |
| Settings & keys | **None added** — works out of the box; **none of its own**, no `<keyboard-shortcut>` declared — `Ctrl+Alt+L` is a takeover of an existing platform action |
| Provider annotations | Untouched — `@SelectProvider` and friends generate SQL from Java code, so there is no SQL text in the source to reformat |
| Runtime concatenation | Untouched — variables, ternaries, static references or method calls in the annotation make that SQL statically unknowable, so it is skipped (same degrade semantics as the preview chain) |
| `<script>` wrapper | No auto-repair of a malformed wrapper |

The two paths share no code and never trigger each other: in-place formatting does not touch the preview panel, and the preview panel's formatter never writes to a file.

> Suggestions or problems with in-place SQL formatting? [Go straight to the feedback pool](/en/about/feedback?category=other)
