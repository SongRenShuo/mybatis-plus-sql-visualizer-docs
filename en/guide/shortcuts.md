---
title: "Shortcuts & Triggers Cheat Sheet"
description: "Default key bindings for Windows / Linux and macOS plus every entry point, covering SQL preview, SQL-to-Java, popup execution and navigation."
---

# Shortcuts & Triggers

Default key bindings for Windows / Linux and macOS, plus every entry point for each feature.

## Keyboard shortcuts

| Action | Windows / Linux | macOS |
|------|-----------------|-------|
| SQL preview (Wrapper / XML / annotation / HQL·JPQL / custom DAO HQL / JdbcTemplate / `@NamedQuery` / `.hbm.xml` named queries / string SQL in method bodies) | `Alt+Shift+Q` | `Option+Shift+Q` |
| Open the SQL preview workbench | `Alt+Shift+P` | `Cmd+Shift+P` |
| SQL → Java reverse conversion | `Alt+Shift+J` | `Cmd+Shift+J` |
| Execute SQL from preview popup (Ultimate + Database plugin) | `Ctrl+Enter` | `Cmd+Enter` |
| Mapper / iBatis two-way navigation | `Ctrl+B` / `Ctrl+Click` (`Ctrl+Alt+Home` opens the related-symbols chooser) | `Cmd+B` / `Cmd+Click` (related-symbols key: see Keymap) |

Bindings can be changed in `Settings` > `Keymap` by searching for the plugin action names. The navigation shortcuts belong to platform actions (gotoDeclarationHandler / gotoRelatedProvider), so Keymap rebinding follows automatically; positions the plugin doesn't hit fall back to the native behavior.

## Other entry points

| Feature | Entry |
|------|------|
| SQL preview | Caret on a Wrapper chain / mapper statement → right-click `Convert to SQL`; or the gutter icon (left-click previews, right-click offers "Recent Executions") |
| SQL preview workbench | The "SQL Preview" tab in the side panel, or Tools → "Open SQL Preview Workbench". Paste SQL / a mapper XML fragment to parse it; the clipboard is prefilled when it looks like SQL. See [Standalone SQL Preview Workbench](../features/sql-preview-workbench.md) |
| Annotation SQL preview | Gutter icon on `@Select` / `@Update` lines |
| JPA / Hibernate preview | Gutter icon on derived methods / CRUD calls / `@Query` / `@NamedQuery` / Criteria chains / `.hbm.xml` named queries |
| Mapper two-way navigation | Navigation gutter icons on mapper XML statement lines and Mapper interface method lines — click either to jump to its counterpart (yields by default when a peer navigation plugin is present); interface declaration lines and `<mapper>` root tag lines carry a further pair of "class ↔ XML" icons; `Ctrl+B` / `Ctrl+Click` also jump both ways and `Ctrl+Alt+Home` opens related symbols |
| Call-site icons (one level up) | Two gutter icons on the left of a Service line calling a Mapper interface method: preview on the left, navigation to the XML statement on the right. Requires "Also show preview icons at call sites (one level up)" and "Also show navigation icons at call sites (one level up)" under UI and Actions; both are off by default and unaffected by the peer-plugin yield. See [Preview and navigation icons at call sites](../features/xml-preview.md#preview-and-navigation-icons-at-call-sites-one-level-up) |
| iBatis 2.x preview & navigation | Gutter icon on `<sqlMap>` statement lines; two-way arrows between statement lines and Java DAO call lines (not affected by the peer-plugin yield), see [iBatis 2.x SQL Preview & Navigation](../features/ibatis-preview.md) |
| EXPLAIN plan | "EXPLAIN" button in the preview panel button row |
| In-place SQL formatting in source | Caret inside a MyBatis annotation concatenation or a mapper XML statement body → context menu "Format SQL in Annotation/XML"; or press `Ctrl+Alt+L` (a takeover of the platform `Reformat Code`, so the key follows your active keymap). See [In-place SQL Formatting in Source](../features/source-format.md) |
| SQL quick templates (EXPLAIN / COUNT / 10-row sample) | Select a table name in a mapper XML or the preview editor → the "SQL quick templates" context menu; no default shortcut — bind your own in the plugin's "Shortcuts" settings section or in Keymap |
| SQL → Java | Select SQL text → context menu; or the sidebar tab in the tool window |
| SQL Log tool window | Bottom tool window bar; captures MyBatis console logs automatically, with an optional "auto-start listening on project launch" setting |
| Batch operation parameter panel | Parameter panel inside the preview popup |
| Copy SQL and Close | Blue primary action at the bottom of the preview panel (copies the current SQL and closes the panel) |
| Estimate affected rows | Preview panel "More" menu (UPDATE / DELETE only) |
| Export replay script / Export portable SQL | Preview panel "More" menu |
| Copy as AI Context | Preview panel "More" menu (there is also a "with identifiers" variant) |
| One-click diagnostic report | Preview panel "More" → "Share" → copy / export diagnostic report |
| History: jump to last entry | "↓≡" action in the SQL History second-level toolbar |
| Join the community | Chat-bubble icon near the right end of the SQL Log toolbar (only the help "?" sits to its right) |

## Tips

- The preview popup is non-modal — you can keep editing code while inspecting SQL
- SQL → Java supports four target forms; results can be pasted straight back into your project
- Ctrl+C means the same thing in every surface with a SQL editor: no selection copies the whole SQL, a selection copies just the fragment (Ctrl+Insert is a synonym); on a list it copies the plain SQL rather than the rendered text
- On macOS, if `Option+Shift+Q` types a special character instead, your input source is intercepting it — rebind in Keymap
