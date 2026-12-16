---
layout: home
title: ZeroDeNet

hero:
  name: ZeroDeNet
  text: 开源网络代理与节点管理套件
  tagline: ZNet Sink 桌面客户端 · Zero Core 代理内核 · ZBoard 管理面板 · plugins.zerodenet.org 插件市场。组件解耦，按需独立或组合部署。
  actions:
    - theme: brand
      text: 项目选型
      link: /projects/
    - theme: alt
      text: 下载客户端
      link: /download
---

<section class="home-product" aria-labelledby="home-product-title">
  <div class="home-product__copy">
    <p class="home-section-kicker">DESKTOP CLIENT</p>
    <h2 id="home-product-title">ZNet Sink 桌面客户端</h2>
    <p>提供<strong>简约</strong>与<strong>专业</strong>双模式：统一管理本地配置、URL 订阅、插件托管与 WireGuard / Tailscale 端点，支持三层规则编辑、系统代理与 TUN 接管。</p>
    <nav aria-label="ZNet Sink 快捷入口">
      <a class="home-product__primary" href="/download">下载安装包 <span aria-hidden="true">↓</span></a>
      <a href="/projects/znet-sink/guides/first-connection">快速上手 <span aria-hidden="true">→</span></a>
    </nav>
  </div>
  <figure class="home-product__visual">
    <img src="/screenshots/znet-sink-rules.png" alt="ZNet Sink 专业模式的规则管理界面" loading="eager">
    <figcaption>ZNet Sink 专业模式示意</figcaption>
  </figure>
</section>

<section class="home-section home-projects" aria-labelledby="home-products-title">
  <p class="home-section-kicker">PROJECTS</p>
  <h2 id="home-products-title">核心项目</h2>
  <p class="home-section-description">按职责拆分，可单独使用或组合部署。详见<a href="/solutions/">架构与典型组合</a>。</p>

  <ProjectCatalog compact />
</section>

<section class="home-section home-work" aria-labelledby="home-marketplace-title">
  <p class="home-section-kicker">ECOSYSTEM</p>
  <h2 id="home-marketplace-title">插件市场与故障排查</h2>

  <div class="home-work-list" aria-label="生态与排障入口">
    <div>
      <span>
        <strong><a href="/marketplace/">插件市场（plugins.zerodenet.org）</a></strong>
        <small>集中登记与发现 ZBoard / ZNet Sink 签名插件（Connect、OAuth、支付通道等），宿主独立验签与授权。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="/projects/znet-sink/guides/diagnostics-and-troubleshooting">ZNet Sink 诊断与排障</a></strong>
        <small>内核预检与中断恢复、连接/MAC 观测、开发者控制台路由评估与 DNS 排查。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="/projects/core/guides/troubleshooting">Zero Core 校验与排障</a></strong>
        <small><code>zero validate</code> 常见错误、端口监听、<code>diagnostics.trace_route</code> 与 <code>dns_lookup</code>。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="/projects/zboard/guides/troubleshooting">ZBoard 故障排查</a></strong>
        <small>容器启动、反向控制链路、免 SSH 内核升级、协议确认、计量对账与插件日志。</small>
      </span>
    </div>
  </div>
</section>

<section class="home-section home-work" aria-labelledby="home-community-title">
  <p class="home-section-kicker">LINKS</p>
  <h2 id="home-community-title">版本与社区</h2>

  <div class="home-work-list" aria-label="ZeroDeNet 社区入口">
    <div>
      <span>
        <strong><a href="/progress">版本与兼容</a></strong>
        <small>v0.0.3 变更汇总、发布渠道与跨组件兼容矩阵。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="/community/">社区与反馈</a></strong>
        <small>GitHub Discussions、各仓库 Issue 入口与 <a href="https://t.me/zerodenet" target="_blank" rel="noreferrer">Telegram</a>。</small>
      </span>
    </div>
    <div>
      <span>
        <strong><a href="https://plugins.zerodenet.org" target="_blank" rel="noreferrer">plugins.zerodenet.org</a></strong>
        <small>在线浏览插件目录、发布动态与静态发现 API。</small>
      </span>
    </div>
  </div>
</section>
