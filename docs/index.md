---
layout: home
title: ZeroDeNet

hero:
  name: ZeroDeNet
  text: 清晰好用的开源网络代理套件
  tagline: 用 ZNet Sink 在桌面一键连接与分流，用 Zero Core 运行多协议内核与组网，用 ZBoard 免 SSH 管理节点与订阅。按你的目标选择工具，几分钟跑通第一条连接。
  actions:
    - theme: brand
      text: 选工具 · 快速开始
      link: /projects/
    - theme: alt
      text: 下载桌面客户端
      link: /download
---

<section class="home-product" aria-labelledby="home-product-title">
  <div class="home-product__copy">
    <p class="home-section-kicker">DESKTOP CLIENT</p>
    <h2 id="home-product-title">从桌面开始，所见即所得</h2>
    <p>ZNet Sink 提供<strong>简约</strong>与<strong>专业</strong>双模式：导入订阅、本地配置、WireGuard / Tailscale 端点或通过 Connect 插件接入面板，直观完成选节点、编排规则、开启系统代理与 TUN 接管。</p>
    <nav aria-label="ZNet Sink 快捷入口">
      <a class="home-product__primary" href="/download">下载当前平台安装包 <span aria-hidden="true">↓</span></a>
      <a href="/projects/znet-sink/guides/first-connection">完成第一次连接 <span aria-hidden="true">→</span></a>
    </nav>
  </div>
  <figure class="home-product__visual">
    <img src="/screenshots/znet-sink-rules.png" alt="ZNet Sink 专业模式的规则管理界面" loading="eager">
    <figcaption>ZNet Sink 专业模式示意 · 实际界面随版本演进</figcaption>
  </figure>
</section>

<section class="home-section home-projects" aria-labelledby="home-products-title">
  <p class="home-section-kicker">PROJECTS</p>
  <h2 id="home-products-title">三个核心项目，按需独立或组合使用</h2>
  <p class="home-section-description">每个组件职责单一，不必全套部署。查看<a href="/solutions/">架构与典型组合</a>了解它们如何协作。</p>

  <ProjectCatalog compact />
</section>

<section class="home-section home-work" aria-labelledby="home-solutions-title">
  <p class="home-section-kicker">TROUBLESHOOTING</p>
  <h2 id="home-solutions-title">遇到问题？按现象快速定位</h2>

  <div class="home-work-list" aria-label="按项目排查问题">
    <div>
      <span>
        <strong><a href="/projects/znet-sink/guides/diagnostics-and-troubleshooting">客户端连不上或内核异常</a></strong>
        <small>检查内核状态、订阅同步、代理开关、TUN 权限，或用开发者控制台诊断路由与 DNS。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="/projects/core/guides/troubleshooting">Zero Core 配置报错或无流量</a></strong>
        <small>核对 schema 校验错误、端口监听、规则匹配与 <code>diagnostics.trace_route</code> 结果。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="/projects/zboard/guides/troubleshooting">ZBoard 节点离线或线路不可用</a></strong>
        <small>排查反向控制通道、一键引导令牌、节点协议确认、订阅权限与流量上报。</small>
      </span>
    </div>
  </div>
</section>

<section class="home-section home-work" aria-labelledby="home-community-title">
  <p class="home-section-kicker">COMMUNITY</p>
  <h2 id="home-community-title">社区与最新动态</h2>

  <div class="home-work-list" aria-label="ZeroDeNet 社区入口">
    <div>
      <span>
        <strong><a href="/progress">版本、升级与兼容</a></strong>
        <small>查看 v0.0.3 核心变化、各项目发布渠道与跨组件兼容边界。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="/community/">讨论区与问题反馈</a></strong>
        <small>提问交流、查阅反馈入口，或加入 <a href="https://t.me/zerodenet" target="_blank" rel="noreferrer">Telegram 群组</a>。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="https://github.com/zerodenet" target="_blank" rel="noreferrer">GitHub 组织</a></strong>
        <small>浏览源码、提交 Issue / PR 与获取各仓库官方 Release。</small>
      </span>
    </div>
  </div>
</section>
