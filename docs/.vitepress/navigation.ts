import type { DefaultTheme } from 'vitepress'

const page = (text: string, link: string): DefaultTheme.SidebarItem => ({ text, link })

const group = (
  text: string,
  items: DefaultTheme.SidebarItem[],
  collapsed = false,
): DefaultTheme.SidebarItem => ({ text, items, collapsed })

export const nav: DefaultTheme.NavItem[] = [
  { text: '快速开始', link: '/projects/' },
  {
    text: '项目文档',
    items: [
      { text: 'ZNet Sink（桌面客户端）', link: '/projects/znet-sink/', activeMatch: '^/projects/znet-sink/' },
      { text: 'Zero Core（代理内核）', link: '/projects/core/', activeMatch: '^/projects/core/' },
      { text: 'ZBoard（管理面板）', link: '/projects/zboard/', activeMatch: '^/projects/zboard/' },
    ],
  },
  { text: '插件市场', link: '/marketplace/' },
  { text: '下载客户端', link: '/download' },
  { text: '版本与兼容', link: '/progress' },
  { text: '社区', link: '/community/' },
]

const projectSidebar: DefaultTheme.SidebarItem[] = [
  page('选择项目', '/projects/'),
  page('架构与典型组合', '/solutions/'),
  group('项目文档', [
    page('ZNet Sink · 桌面客户端', '/projects/znet-sink/'),
    page('Zero Core · 代理内核', '/projects/core/'),
    page('ZBoard · 管理面板', '/projects/zboard/'),
  ]),
  page('插件市场', '/marketplace/'),
  page('下载客户端', '/download'),
  page('版本与兼容', '/progress'),
]

const communitySidebar: DefaultTheme.SidebarItem[] = [
  page('社区', '/community/'),
  page('问题反馈', '/community/#问题反馈'),
  page('赞助与合作', '/community/#赞助广告与友情链接'),
]

const sinkSidebar: DefaultTheme.SidebarItem[] = [
  page('ZNet Sink 概览', '/projects/znet-sink/'),
  group('开始使用', [
    page('快速上手', '/projects/znet-sink/guides/first-connection'),
    page('安装与内核管理', '/projects/znet-sink/guides/installation'),
    page('配置与订阅', '/projects/znet-sink/guides/profiles'),
  ]),
  group('功能指南', [
    page('节点、模式与桌面集成', '/projects/znet-sink/guides/proxy-and-nodes'),
    page('WireGuard 与 Tailscale 端点', '/projects/znet-sink/guides/endpoints'),
    page('规则集与路由规则', '/projects/znet-sink/guides/rules'),
    page('TUN、DNS 与 Hosts', '/projects/znet-sink/guides/tun-and-dns'),
    page('插件与 Connect', '/projects/znet-sink/guides/plugins'),
  ]),
  group('维护与参与', [
    page('诊断、备份与排障', '/projects/znet-sink/guides/diagnostics-and-troubleshooting'),
    page('参与贡献', '/projects/znet-sink/contributing/'),
  ]),
]

const coreSidebar: DefaultTheme.SidebarItem[] = [
  page('Zero Core 概览', '/projects/core/'),
  group('开始使用', [
    page('快速上手', '/projects/core/guides/quickstart'),
    page('安装与构建特性', '/projects/core/guides/installation'),
    page('运维与热更新', '/projects/core/guides/operations'),
    page('排障与校验错误', '/projects/core/guides/troubleshooting'),
  ]),
  group('配置与协议', [
    page('配置结构', '/projects/core/configuration/'),
    page('路由与规则集', '/projects/core/configuration/routing'),
    page('TUN、DNS 与 Hosts', '/projects/core/configuration/tun-dns-hosts'),
    page('协议与 TLS/mTLS', '/projects/core/protocols/'),
  ]),
  group('控制面与接口', [
    page('控制面与安全模型', '/projects/core/control-plane/'),
    page('API、反向链路与事件', '/projects/core/control-plane/api-and-events'),
    page('CLI 命令速查', '/projects/core/control-plane/cli'),
    page('v2 破坏性变更', '/projects/core/control-plane/breaking-changes'),
  ], true),
  group('规范与参与', [
    page('规则格式规范（IR v1 / ZRS 0.1）', '/projects/core/reference/rule-formats'),
    page('参与贡献', '/projects/core/contributing/'),
  ], true),
]

const zboardSidebar: DefaultTheme.SidebarItem[] = [
  page('ZBoard 概览', '/projects/zboard/'),
  group('部署与运维', [
    page('快速上手', '/projects/zboard/guides/quickstart'),
    page('部署选项与备份', '/projects/zboard/guides/installation'),
    page('升级、迁移与站点设置', '/projects/zboard/guides/maintenance'),
  ]),
  group('节点与线路', [
    page('节点接入与免 SSH 维护', '/projects/zboard/guides/node-management'),
    page('节点协议与证书', '/projects/zboard/guides/protocol-services'),
    page('代理池与端口转发', '/projects/zboard/guides/network-fronting'),
  ]),
  group('用户与订阅', [
    page('用户、套餐与权限组', '/projects/zboard/guides/users-and-plans'),
    page('订阅分发与流量对账', '/projects/zboard/guides/subscriptions-and-traffic'),
  ]),
  group('插件与参考', [
    page('插件安装、信任与登录', '/projects/zboard/plugins/'),
    page('插件开发与治理', '/projects/zboard/plugins/development'),
    page('模块、交付与规则兼容', '/projects/zboard/reference/'),
    page('故障排查', '/projects/zboard/guides/troubleshooting'),
    page('参与贡献', '/projects/zboard/contributing/'),
  ], true),
]

export const sidebar: DefaultTheme.Sidebar = {
  '/marketplace/': projectSidebar,
  '/progress': projectSidebar,
  '/solutions/': projectSidebar,
  '/community/': communitySidebar,
  '/projects/core/': coreSidebar,
  '/projects/znet-sink/': sinkSidebar,
  '/projects/zboard/': zboardSidebar,
  '/projects/': projectSidebar,
}
