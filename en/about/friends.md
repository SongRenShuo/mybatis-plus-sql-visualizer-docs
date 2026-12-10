---
title: Friend Recommendations
description: "Tools by fellow independent developers worth a look: Cool Request, an HTTP client inside IDEA, Json Assistant for JSON, DebugTools for Java debugging, 7Shell terminal, and other utilities for backend work."
---

# Friend Recommendations

A few good things built by fellow independent developers — IDEA plugins and dev tools alike. Worth checking out if you're doing backend development.

<div class="friend-card">
  <a href="https://www.coolrequest.dev" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/cool-request-icon.svg" width="40" height="40" alt="Cool Request Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">Cool Request</h3>
      <p class="friend-card__desc">An HTTP client plugin built right into IDEA — think Postman, but embedded in your IDE. Supports Spring Boot, Spring MVC, JAX-RS and more, with one-click requests, arbitrary method invocation, API timing stats, and online doc generation. Over a million downloads and counting.</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://json.memoryzy.cn/overview.html" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/json-assistant-icon.svg" width="40" height="40" alt="Json Assistant Logo" class="friend-card__icon friend-card__icon--json-assistant"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">Json Assistant</h3>
      <p class="friend-card__desc">A JSON toolkit for IntelliJ-based IDEs with full JSON5 support: JSONPath / JMESPath queries, format and minify, tree and table views, JSON ↔ JavaBean conversion, and translation between XML, YAML, TOML and more. Handy for config files and API payloads.</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://debug-tools.cc/" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/debug-tools-icon.svg" width="40" height="40" alt="DebugTools Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">DebugTools</h3>
      <p class="friend-card__desc">A Java debugging plugin for IntelliJ IDEA. Hot swap and hot deploy let code changes take effect without a rebuild or restart; invoke methods in a local or remote app directly (Spring Beans, Dubbo, MyBatis Mappers and more), print executed SQL with timings without touching application code, or run Groovy scripts against a running process. Works with JDK 8 / 11 / 17 / 21.</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://github.com/7wdn/7shell" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/7shell-icon.svg" width="40" height="40" alt="7Shell Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">7Shell</h3>
      <p class="friend-card__desc">An open-source SSH and operations client for Windows, macOS and Linux, built with Rust and Tauri. Terminals, an SFTP workbench, Docker and Kubernetes management, host monitoring and batch execution all live in one window; credentials stay in an encrypted local vault, and MCP tools are exposed for AI clients.</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://cli-manager.github.io" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/cli-manager-logo.png" width="40" height="40" alt="CLI Manager Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">CLI Manager</h3>
      <p class="friend-card__desc">A cross-platform AI CLI workbench that unifies management of various AI command-line tools. Provides a consistent command-line environment across operating systems, making it easy to use and manage AI-powered CLI utilities.</p>
    </div>
  </a>
</div>

<style>
.friend-card {
  margin-top: 1.5rem;
  padding: 1.25rem 1.5rem;
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  transition: border-color 0.2s ease;
}

.friend-card:hover {
  border-color: var(--vp-c-brand);
}

.friend-card__link {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  text-decoration: none;
  color: inherit;
}

.friend-card__icon {
  flex-shrink: 0;
  border-radius: 8px;
  margin-top: 2px;
}

/* Json Assistant's official icon is dark; turn it white in dark mode */
html.dark .friend-card__icon--json-assistant {
  filter: brightness(0) invert(1);
}

.friend-card__icon--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.friend-card__info {
  flex: 1;
}

.friend-card__title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0 0 0.375rem;
}

.friend-card__desc {
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
  line-height: 1.65;
  margin: 0;
}
</style>
