# 规则格式规范（Zero Rule IR v1 与 ZRS 0.1）

Zero Core 使用两套解耦的规则表示格式：**Zero Rule IR v1**（可读 JSON 交换源格式）和 **ZRS 0.1**（面向大规模规则集的高性能二进制索引格式）。两者只描述一个独立的 `MatcherSet`（内部 OR 语义），不包含路由动作、来源 URL 或更新时间。

---

## 第一部分：Zero Rule IR v1（JSON 交换格式）

外部规则来源（Clash、sing-box、Surge 等）需先转换为本格式再交由 `zero-rule` 编译。顶层 UTF-8 JSON 严格校验字段，拒绝未知字段：

```json
{
  "version": 1,
  "name": "AI services",
  "rules": [
    { "type": "domain_exact", "value": "api.example.com" },
    { "type": "domain_suffix", "value": "example.org" },
    { "type": "domain_keyword", "value": "special" },
    { "type": "ipv4_cidr", "value": "10.0.0.0/8" },
    { "type": "ipv6_cidr", "value": "fd00::/8" }
  ]
}
```

### 字段与语义
- `version`（必填）：固定为整数 `1`。
- `name`（可选）：展示名称，UTF-8 不超过 63 字节且不含 NUL。
- `rules`（必填）：成员数组，支持 5 种类型：
  - `domain_exact`：规范化后完全一致的域名；
  - `domain_suffix`：域名自身及标签边界内的子域名；
  - `domain_keyword`：非空 ASCII 小写子串（不含 NUL）；
  - `ipv4_cidr` / `ipv6_cidr`：IPv4 / IPv6 网段。
- **规范化**：域名编译与查询均执行去首尾空白、去末尾点、IDNA 转 ASCII、ASCII 小写化，并在单集合内做确定性排序、去重、后缀覆盖消除与 CIDR 区间合并。多类同时命中时稳定返回顺序：`domain_exact` → `domain_suffix` → `domain_keyword` → `ipv4` → `ipv6`（同时携带域名与 IP 时优先报告域名命中）。
- **资源上限**：JSON 输入最大 **64 MiB**，最多 **4,000,000** 条规则，单条 `value` 最大 **4,096 字节**。

---

## 第二部分：ZRS 0.1（二进制索引格式）

所有整数均为 **little-endian**。文件结构由 **128 字节固定 Header** + **Section Directory** + **8 字节对齐的 Section 数据区**组成。

### 1. Header（128 字节）

| Offset | Size | 字段 | 0.1 约束 |
| ---: | ---: | --- | --- |
| 0 | 4 | `magic` | ASCII `ZRS!` |
| 4 | 2 | `major` | `0` |
| 6 | 2 | `minor` | `1` |
| 8 | 2 | `header_size` | `128` |
| 10 | 2 | `section_count` | 参考 writer 写 `5`，reader 上限 `64` |
| 12 | 4 | `reserved` | 全零 |
| 16 | 8 | `file_size` | 必须等于实际文件字节长度 |
| 24 | 4 | `body_checksum` | Header 之后全部字节的 IEEE CRC-32 |
| 28 | 4 | `reserved` | 全零 |
| 32 | 64 | `display_name` | UTF-8、NUL 结尾、余位填零；全零表示未设置 |
| 96 | 32 | `reserved` | 全零 |

### 2. Section Directory（每项 24 字节）

每项包含：`kind (u16)`、`encoding (u16)`、`flags (u32, bit 0 = required)`、`offset (u64, 8 字节对齐)`、`length (u64)`。未知 `required` section 必须拒绝，未知 optional section 可跳过。

| `kind` | 数值 | `encoding` | 数值 | 物理编码说明 |
| --- | ---: | --- | ---: | --- |
| `DOMAIN_EXACT` | 1 | `FST_SET_V1` | 1 | Rust `fst` 0.4 raw set（参考 writer 固定 `fst` 0.4.7），键严格递增唯一 |
| `DOMAIN_SUFFIX` | 2 | `FST_SET_V1` | 1 | 同上 |
| `DOMAIN_KEYWORD` | 3 | `STRING_TABLE_V1` | 2 | `u32 count`, `u32 reserved(0)`, `u64 offsets[count+1]`, `u8 utf8_bytes[]` |
| `IPV4_RANGE` | 4 | `IPV4_RANGE_V1` | 3 | `u32 count`, `u32 reserved(0)`, `count` 个 `{start: u32, end: u32}`（有序不重叠） |
| `IPV6_RANGE` | 5 | `IPV6_RANGE_V1` | 4 | `u32 count`, `u32 reserved(0)`, `count` 个 `{start: u128, end: u128}`（有序不重叠） |

### 3. 校验级别、限制与 mmap 生命周期
- **校验级别**：下载/安装阶段使用 `FullChecksum`（全量语义校验 + IEEE CRC-32）；受信任本地缓存启动时可用 `Structure` 保留 mmap 惰性分页优势。
- **Reader 上限**：单文件最大 **1 GiB**，单 section 最大 **512 MiB**，最多 **64** 个 section，每类条目最多 **4,000,000** 条。
- **mmap 安全**：映射期间严禁原地截断或覆盖文件；更新必须写入新文件校验通过后再原子重命名替换。

---

## 第三部分：ZRS 0.1 Golden Vector

独立实现可使用以下标准向量验证字节级兼容性（对应源码断言 `crates/rule/tests/zrs.rs`）：

```json
{
  "version": 1,
  "name": "test rules",
  "rules": [
    { "type": "domain_exact", "value": "api.example.com" },
    { "type": "domain_suffix", "value": "service.example" },
    { "type": "domain_keyword", "value": "keyword" },
    { "type": "ipv4_cidr", "value": "10.0.0.0/8" }
  ]
}
```

| 校验属性 | 预期结果 |
| --- | --- |
| 文件总长度 | `416` 字节 |
| 整文件 CRC-32 | `b61fc5a3` |
| 整文件 SHA-256 | `6c4af864f13631c75168a701897f2c91441e92128aa23d6f589dcefcb5587be6` |
| Header `body_checksum` | `b7529134` |
| 索引 section 总长度 | `161` 字节 |
