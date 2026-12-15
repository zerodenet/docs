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
  { text: '架构与组合', link: '/solutions/' },
  { text: '下载客户端', link: '/download' },
  { text: '版本与兼容', link: '/progress' },
  { text: '社区', link: '/community/' },
]

const projectSidebar: DefaultTheme.SidebarItem[] = [
  page('选择适合你的工具', '/projects/'),
  page('架构与典型组合', '/solutions/'),
  group('进入项目文档', [
    page('ZNet Sink · 桌面客户端', '/projects/znet-sink/'),
    page('Zero Core · 代理内核', '/projects/core/'),
    page('ZBoard · 管理面板', '/projects/zboard/'),
  ]),
  page('下载 ZNet Sink', '/download'),
  page('版本、升级与兼容', '/progress'),
]

const communitySidebar: DefaultTheme.SidebarItem[] = [
  page('社区与讨论', '/community/'),
  page('问题反馈入口', '/community/#问题反馈'),
  page('赞助与合作', '/community/#赞助广告与友情链接'),
]

const sinkSidebar: DefaultTheme.SidebarItem[] = [
  page('ZNet Sink 概览', '/projects/znet-sink/'),
  group('开始使用', [
    page('快速上手：完成第一次连接', '/projects/znet-sink/guides/first-connection'),
    page('安装、平台说明与内核管理', '/projects/znet-sink/guides/installation'),
    page('配置与订阅管理', '/projects/znet-sink/guides/profiles'),
  ]),
  group('日常与进阶功能', [
    page('节点、代理模式与桌面体验', '/projects/znet-sink/guides/proxy-and-nodes'),
    page('WireGuard 与 Tailscale 端点', '/projects/znet-sink/guides/endpoints'),
    page('规则集与路由规则', '/projects/znet-sink/guides/rules'),
    page('TUN 接管、DNS 与 Hosts', '/projects/znet-sink/guides/tun-and-dns'),
    page('插件与 Connect 集成', '/projects/znet-sink/guides/plugins'),
  ]),
  group('诊断与参与', [
    page('诊断、备份迁移与故障排查', '/projects/znet-sink/guides/diagnostics-and-troubleshooting'),
    page('反馈问题与参与贡献', '/projects/znet-sink/contributing/'),
  ]),
]

const coreSidebar: DefaultTheme.SidebarItem[] = [
  page('Zero Core 概览', '/projects/core/'),
  group('开始使用', [
    page('快速上手：运行第一个代理', '/projects/core/guides/quickstart'),
    page('安装、平台与自定义构建', '/projects/core/guides/installation'),
    page('日常运维与热更新', '/projects/core/guides/operations'),
    page('故障排查与常见配置错误', '/projects/core/guides/troubleshooting'),
  ]),
  group('配置与协议', [
    page('配置结构与核心字段', '/projects/core/configuration/'),
    page('路由分流与规则集', '/projects/core/configuration/routing'),
    page('TUN、DNS、Fake-IP 与 Hosts', '/projects/core/configuration/tun-dns-hosts'),
    page('协议支持与配置示例', '/projects/core/protocols/'),
  ]),
  group('控制面与集成', [
    page('控制面总览与安全模型', '/projects/core/control-plane/'),
    page('API、反向控制链路与事件参考', '/projects/core/control-plane/api-and-events'),
    page('CLI 命令速查', '/projects/core/control-plane/cli'),
    page('v2 升级与破坏性变更', '/projects/core/control-plane/breaking-changes'),
  ], true),
  group('规范与贡献', [
    page('规则格式规范（IR v1 / ZRS 0.1）', '/projects/core/reference/rule-formats'),
    page('参与 Zero Core 开发', '/projects/core/contributing/'),
  ], true),
]

const zboardSidebar: DefaultTheme.SidebarItem[] = [
  page('ZBoard 概览', '/projects/zboard/'),
  group('部署与运维', [
    page('快速上手：搭建第一条线路', '/projects/zboard/guides/quickstart'),
    page('部署选项、初始化与存储备份', '/projects/zboard/guides/installation'),
    page('升级、数据库迁移与站点设置', '/projects/zboard/guides/maintenance'),
  ]),
  group('节点与线路管理', [
    page('节点接入、免 SSH 维护与生命周期', '/projects/zboard/guides/node-management'),
    page('节点协议服务与证书', '/projects/zboard/guides/protocol-services'),
    page('转发管理：代理池与端口转发', '/projects/zboard/guides/network-fronting'),
  ]),
  group('用户与订阅运营', [
    page('日常运营：用户、套餐与权限组', '/projects/zboard/guides/users-and-plans'),
    page('订阅分发、规则筛选与流量对账', '/projects/zboard/guides/subscriptions-and-traffic'),
  ]),
  group('插件与参考', [
    page('插件安装、信任与第三方登录', '/projects/zboard/plugins/'),
    page('插件开发、接口与治理参考', '/projects/zboard/plugins/development'),
    page('核心模块、交付与规则兼容参考', '/projects/zboard/reference/'),
    page('故障排查', '/projects/zboard/guides/troubleshooting'),
    page('参与 ZBoard 开发', '/projects/zboard/contributing/'),
  ], true),
]

export const sidebar: DefaultTheme.Sidebar = {
  '/progress': projectSidebar,
  '/solutions/': projectSidebar,
  '/community/': communitySidebar,
  '/projects/core/': coreSidebar,
  '/projects/znet-sink/': sinkSidebar,
  '/projects/zboard/': zboardSidebar,
  '/projects/': projectSidebar,
}
