---
title: 友情推荐
description: "独立开发者作品推荐：IDEA 内置 HTTP 客户端 Cool Request、Java 调试插件 DebugTools、JSON 工具插件 Json Assistant、终端工具 7Shell，以及其他后端开发日常会用到的工具。每个都写了定位与适用场景，都是本人日常在用的东西。"
---

# 友情推荐

这里推荐一些同样由独立开发者打造的好东西——IDEA 插件、开发工具都有，如果你也在做后端开发，值得一试。

<div class="friend-card">
  <a href="https://www.coolrequest.dev" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/cool-request-icon.svg" width="40" height="40" alt="Cool Request Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">Cool Request</h3>
      <p class="friend-card__desc">IDEA 内置的 HTTP 客户端插件，类似 Postman 但直接嵌在 IDE 里。支持 Spring Boot、Spring MVC、JAX-RS 等框架，一键发送请求、调用任意对象方法、统计 API 耗时、生成在线文档，总下载量已超百万次。</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://debug-tools.cc/" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/debug-tools-icon.svg" width="40" height="40" alt="DebugTools Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">DebugTools</h3>
      <p class="friend-card__desc">集成在 IntelliJ IDEA 里的 Java 调试插件。支持热部署与热重载，改完代码不用打包重启就能生效；还能直接调用本地或远程应用里的 Java 方法（Spring Bean、Dubbo、MyBatis Mapper 等），不改一行业务代码就能打印 SQL 语句与执行耗时，也能跑 Groovy 脚本附着调试，适配 JDK 8 / 11 / 17 / 21。</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://json.memoryzy.cn/overview.html" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/json-assistant-icon.svg" width="40" height="40" alt="Json Assistant Logo" class="friend-card__icon friend-card__icon--json-assistant"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">Json Assistant</h3>
      <p class="friend-card__desc">IntelliJ 系 IDE 的 JSON 工具插件，完整支持 JSON5，内置 JSONPath / JMESPath 查询、美化压缩、树视图与表格视图、JSON 与 JavaBean 互转，还能在 XML、YAML、TOML 等格式间转换，处理配置文件和接口数据很顺手。</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://github.com/7wdn/7shell" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/7shell-icon.svg" width="40" height="40" alt="7Shell Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">7Shell</h3>
      <p class="friend-card__desc">开源的 SSH 与运维客户端，Windows、macOS、Linux 都能用，Rust + Tauri 构建。终端、SFTP 文件面板、Docker 与 Kubernetes 管理、主机监控和批量执行都集中在同一个窗口，凭据保存在本地加密的 vault 里，还开放 MCP 工具供 AI 客户端调用。</p>
    </div>
  </a>
</div>

<div class="friend-card">
  <a href="https://cli-manager.github.io" target="_blank" rel="noopener noreferrer" class="friend-card__link">
    <img src="/cli-manager-logo.png" width="40" height="40" alt="CLI Manager Logo" class="friend-card__icon"/>
    <div class="friend-card__info">
      <h3 class="friend-card__title">CLI Manager</h3>
      <p class="friend-card__desc">跨平台 AI CLI 工作台，统一管理各类 AI 命令行工具。提供统一的命令行环境，让不同操作系统的用户都能便捷地使用和管理 AI 驱动的 CLI 工具。</p>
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

/* Json Assistant 官方图标是深色，暗色主题下转成白色才看得见 */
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
