---
title: "Offline or Air-gapped Installation"
description: "Core features run entirely locally, so an air-gapped environment is fine; this page covers which network calls exist, offline install notes and intranet updates."
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# Offline & Intranet Environments

<GeoFacts />

Every core capability of SQL Visualizer runs locally — the plugin **works fully without internet access**. This page covers which network calls exist, what to prepare for an air-gapped deployment, and how to point the update channel at your intranet.

## Verdict: core features work fully offline

| Feature | Needs internet |
|---------|----------------|
| Wrapper / XML / annotation / JPA / HQL SQL preview | No |
| `?` placeholder substitution, dialect formatting | No |
| SQL → Java reverse conversion, CRUD SQL from entities and tables | No |
| Console SQL log capture and restore, SQL history | No |
| Enhanced capture (bytecode instrumentation) | No — capture points attach to your application's JVM on the local machine (on by default, no confirmation dialog); data stays in the local IDE, generating no network traffic |
| JOIN diagram, PNG / SVG export | No |
| Built-in help page | No (bundled local page) |
| Check for plugin updates | Yes (optional, off by default) |
| Submit feedback | Yes (optional, sent only when you click submit) |
| Execute SQL / EXPLAIN | Needs a reachable database; **IDE downloads the driver when missing**, see below |

Preview and restore run as local static analysis — no database connection involved. The one exception is the optional enhanced-capture channel: when enabled, capture points attach to your application's JVM on the local machine (on by default, no confirmation dialog — switch it off in settings), and the collected data is only displayed inside the local IDE — again with no network requests.

## Network behavior

There are exactly two network endpoints, both optional, both degrading gracefully without blocking the UI:

| Endpoint | Target | Default | On failure |
|----------|--------|---------|------------|
| Update check | Gitee repository manifest | Off. `Settings > Tools > SQL Visualizer > Update & Diagnostics > Early Access: enable Gitee update channel`, unchecked by default | Startup check is skipped silently; a manual check in settings shows "check failed: …" |
| Feedback submission | Official feedback pool | Sent only when you click submit | The dialog status line shows the reason; copyable and retryable |

Beyond that:

- **The plugin reports no usage data and has no analytics**
- **No account or license validation** — no sign-in needed on first run
- **Your code and SQL are never uploaded** — only what you review and confirm in the feedback dialog leaves your machine
- **No outward-facing network service** — with enhanced capture on, the IDE opens one temporary port on the loopback address only, to accept the callback from the collector inside the application JVM; nothing listens externally
- **No DTD fetch** when parsing mapper XML (external entity resolution is disabled), so XML parsing will not hang on an unreachable DNS

## Execute SQL and JDBC drivers

"Execute SQL" and "Explain" go through the IDE's native Database console. The plugin neither connects to databases nor downloads drivers itself — but **when a driver is not cached locally, it is the IDE platform that tries to download it**, and that step fails on an air-gapped network.

Prepare one of the following before deploying to an intranet:

1. **Point to a local driver jar**: open the Database tool window → right-click the data source → Properties → Drivers → add the jar under "Driver files"
2. **Use an internal Maven repository**: switch the driver configuration on the same page to coordinates served by your Nexus / Artifactory

Once the driver is in place, execution and EXPLAIN behave exactly as they do online.

::: tip What a missing driver looks like
Execution reports "data source initialization failed" or waits indefinitely for a connection, and the plugin guides you to the Database tool window — that is the signature of a missing driver, not a plugin defect.
:::

## Intranet update channel

To distribute plugin updates inside your network without any external traffic, override the manifest URL with a system property:

```
-Dmpvs.update.manifest.url=http://nexus.intranet.local/plugins/update.json
```

Set it in the IDE's `vmoptions` file, its launch script, or alongside `idea.properties`.

The channel switch and version info live in the three grouped cards on the settings "About" subpage (`Settings > Tools > SQL Visualizer > About`) — "Version & updates", "Local packages" and "Diagnostics & maintenance" — with "Early access: enable Gitee update channel" on the bottom row:

![SQL Visualizer settings "Update & Diagnostics" area: plugin cache size and entry count, current version with Check-Update, the "Early access: enable Gitee update channel" switch, the Report-an-issue / Feedback-board entries, the internal build number, and settings import / export](/demo/update-channel.webp)

### Manifest format

A JSON document; only `version` and `downloadUrl` are required:

```json
{
  "version": "2026.9.18",
  "downloadUrl": "http://nexus.intranet.local/plugins/mybatis-plus-sql-visualizer-2026.9.18.zip",
  "changeNotes": "What changed in this release (plain text,\n line breaks allowed)",
  "publishDate": "2026-09-15",
  "sinceBuild": "243"
}
```

| Field | Required | Notes |
|-------|----------|-------|
| `version` | Yes | Must be higher than the installed version for an update to be offered |
| `downloadUrl` | Yes | Plugin package URL; any internal file service works, there is no domain allowlist |
| `changeNotes` | No | Plain text shown in the update notification and settings page |
| `publishDate` | No | Release date |
| `sinceBuild` | No | Minimum IDE build; a higher value warns about incompatibility but does not block the download |

The manifest URL and the package URL are independent — host both internally, or override only the manifest if your network can still reach the download host.

::: warning The property is read once, at IDE startup
`mpvs.update.manifest.url` is resolved and fixed during process startup, so **changing it later has no effect until you restart the IDE**. A line `update manifest url overridden by system property: <your url>` is written to the startup log — use it to confirm the override took effect.
:::

The override only changes where the manifest and the package are fetched from; installation is still routed by source (exactly as on the internet update channel): a Gitee manifest (including an intranet override) goes through the plugin's built-in "Download & Install", hot-swapping into the running IDE (no restart) when the platform pre-check confirms it can be loaded and falling back to restart-to-apply otherwise; if "Check for Updates" is won by a Marketplace stable release, installation hands off to the IDE's built-in plugin installer just like the settings button, falling back to opening the IDE Plugins page on failure or when the platform already has a pending update. There is no "never restart" promise.

### Local install-package directory

The "Local packages" card also offers a more direct local channel: point **Local install-package directory** at a folder holding plugin zip packages (an intranet share works), and the plugin automatically detects the highest usable version in it and can install it — restart-free when the platform supports it and the pre-check passes, otherwise falling back to restart-to-apply. The install check only accepts this plugin's own packages: the plugin id inside the package must match, bundled unrelated plugins are rejected, and an IDE build-number mismatch refuses the install. When the directory doesn't exist / isn't readable / the path is invalid, the status line lists the reasons one by one. "Check local packages" scans and compares using the field's current value (no need to apply first), and "Open" opens the folder in the system file manager; leaving it empty turns the channel off. The directory is **saved immediately** once picked or typed — the pick → detect → install flow never passes through "OK", so persisting on the spot is what keeps you from re-entering it after every restart; clearing the field is remembered too (which turns the channel off), and an invalid path isn't saved while the status line explains why.

It is independent of the manifest override: the override governs "where new versions are discovered", the local directory governs "the packages are right here" — use either one or both.

## Beta channel

Besides the plugin setting "Early access: enable Gitee update channel", there is a beta channel that goes through the IDE's own Plugins page. In `Settings → Plugins → ⚙ → Manage Plugin Repositories`, add a custom repository whose address is the manifest file itself:

```text
https://gitee.com/songrenshuo/mybatis-plus-sql-visualizer/raw/master/update/plugins.xml
```

Two notes: the platform requests the registered address verbatim (it does not append `/plugins.xml` for you), so the entry must be the file URL; after adding the repository, restart the IDE for it to take effect. The channel only carries beta builds — stable releases still come from JetBrains Marketplace.

Once a beta build is installed, the "Update source" row in the settings "Version & updates" card shows the source the platform has registered for the plugin. The platform keeps one source per plugin, and the plugin writes it back to JetBrains Marketplace after its own updates so the Plugins page can deliver stable releases; beta builds keep arriving through "Check for Updates" on the settings page, which also asks Marketplace on top of the beta manifest and offers whichever is newer. With IDE auto-update on, the platform may replace a beta build with a newer stable release — to stay on the beta channel, update from "Check for Updates" on the settings page. When the source is pinned to a custom repository, this row offers "Use Marketplace updates" to hand it back to the platform in one click.

To keep the source on this beta repository in an intranet, add `-Dmpvs.update.source=custom` to the IDE's `vmoptions`: once the plugin's own update has installed, the source is written as this beta repository (falling back to JetBrains Marketplace when the repository is unreachable), and Marketplace stable updates for the plugin are excluded from then on.

## Building and releasing is a separate matter

Everything above concerns the **runtime**. If you need to *build* this plugin or publish your own release inside a fully isolated network, you additionally need Maven repositories (the project defaults to an Aliyun mirror plus Maven Central) and the JetBrains plugin portal (for Gradle plugins and target IDE distributions), which require an internal mirror and a warm offline cache.

That is independent of installing and using the plugin — running with no internet access at all is entirely viable.

## Related

- [Compatibility & Requirements](./compatibility.md) — IDE versions, installation channels
- [FAQ](./faq.md) — quick troubleshooting