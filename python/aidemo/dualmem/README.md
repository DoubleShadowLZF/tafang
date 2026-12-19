# dual-mem 功能案例

`dual_mem`（版本 0.2.1）是一个「双系统分层记忆」SDK：把对话/事实沉淀成多层记忆，
写侧用 **System 1（Jev 关系裁决）+ System 2（跨证据归纳）**，读侧用 **向量 + BM25 混合检索**。

本目录是一组可直接运行的示例脚本，覆盖 SDK 的主要能力。

## 记忆分层

| 层 | 含义 | 谁写入 |
|----|------|--------|
| `L0_RAW` | 原始对话/原文（证据层，可被归档，不直接进问答） | 每次 `add` |
| `L1_FACT` | 抽取的事实/摘要/意图/偏好 | System 1 抽取 + Jev 裁决 |
| `L2_PROFILE` | 用户画像/身份 | System 1 |
| `L3_DERIVED` | 跨证据归纳出的行为模式/schema（`dual` 模式 `digest()` 显式产出） | System 2 |

读写都有租户隔离：`app_id`（应用）→ `user_id`（用户）→ `agent_id` / `session_id`（更细粒度）。

## 环境准备（三把钥匙，缺一不可）

`MemoryClient` 构造时要求三个密钥，任一缺失会抛 `MissingCredentialsError`：

| 环境变量 | 作用 | 服务商 / 端点（已改） |
|----------|------|------------------|
| `DUAL_MEM_JEV_API_KEY` | System One 决策服务（关系裁决：新增/重复/更新） | 阿里云百炼 `decision-model`（`https://{WorkspaceId}.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/systemone`） |
| `DUAL_MEM_LLM_API_KEY` | 生成模型（抽取候选、System 2 归纳） | DeepSeek `https://api.deepseek.com`，模型 `deepseek-chat` |
| `DUAL_MEM_EMBED_API_KEY` | 向量（索引 + 检索） | 阿里云百炼 `https://dashscope.aliyuncs.com/compatible-mode/v1`，模型 `text-embedding-v3`（1024 维） |

PowerShell 设置（会话内）：

```powershell
$env:DUAL_MEM_JEV_API_KEY  = "sk-dashscope..."   # 阿里云百炼决策模型 decision-model（与向量同一个 DashScope Key）
$env:DUAL_MEM_LLM_API_KEY  = "sk-deepseek..."    # DeepSeek
$env:DUAL_MEM_EMBED_API_KEY = "sk-dashscope..."  # 阿里云百炼 DashScope
```

也可以用 YAML 配置文件 `~/.dual-mem/config.yaml`（**这是 dual-mem 真正读取的文件**；本目录的
`config.yaml` 是可复制的模板，但 dual-mem 默认不读它）。优先级：**显式参数 > 环境变量 > YAML > preset > 默认值**。

> 决策服务（JEV）已换成**阿里云百炼决策模型**（`decision-model`，走 TypeSafe System One 协议，
> 与 dual-mem 的 JevClient 兼容）。端点主机名里要填你的**业务空间 WorkspaceId**（见下）。
> 注意 `decision-model-preview` 已于 2026-12-14 下线，用稳定版 `decision-model`。
> 生成模型（DeepSeek）与向量（阿里云百炼）已切换完成。

> 本机使用 base conda 的 Python 3.13.5 运行（`D:/ProgramData/anaconda3/python.exe`），
> 不是默认的 `python314`。直接跑请 `conda activate base` 或写全路径。

## 示例文件

| 文件 | 内容 |
|------|------|
| `00_check_env.py` | 只做密钥/配置检查，**不联网**，先跑它确认环境就绪 |
| `01_quickstart.py` | 最小示例：写一条事实 → 语义检索 |
| `02_crud.py` | 增删改查：`add` / `get` / `list` / `update` / `delete` / `list_scopes` / `delete_bulk` |
| `03_messages_and_routes.py` | 多轮对话写入 + 检索的 7 条路由（profile/proactive/normal/raw/schema/catalog/procedures） |
| `04_dual_digest.py` | `dual` 模式 + `digest()` 产出 L3 schema |
| `05_sync_client.py` | 同步封装 `SyncMemoryClient`（阻塞脚本 / REPL 用） |

运行（先 `conda activate base` 并设置好三个密钥）：

```bash
python 00_check_env.py
python 01_quickstart.py
```

## API 速查（异步 `MemoryClient`）

```python
from dual_mem import MemoryClient

client = MemoryClient(storage_dir="./data/demo", mode="system1")  # 或 "dual"

await client.add(content="...", user_id="u1")                 # 或 messages=[{role, content}]
await client.search(query="...", user_id="u1")                # 语义检索（无 LLM）
await client.get(memory_id)                                   # 单条
await client.list(user_id="u1")                               # 当前记忆列表
await client.update(memory_id, content="新内容")               # 追加一版更正
await client.delete(memory_id)                                # 归档（软删）
await client.list_scopes()                                    # 列出所有 (app,user,agent) 作用域
await client.digest()                                         # dual 模式：跑 System 2 归纳 L3
await client.aclose()                                         # 进程退出前释放资源
```

同步版 `SyncMemoryClient` 方法名一致，去掉 `await` 即可。

## 注意

- **`from_config` / `Settings.from_dict` 用扁平 key**（`llm_api_key`、`embed_api_key`、
  `jev_api_key`、`llm_model`、`embed_model`…）。源码 docstring 里出现的嵌套 `{"llm": {...}}`
  写法是过时示例，会抛 `ValidationError`。
- 密钥不要写进代码或提交到 git；用环境变量。
- 本机 `dual_mem` 已针对 Windows 打过两处补丁（`fcntl` 垫片 + typer 升级），详见记忆
  `dual-mem-windows-install`；换机器/重装后需重做。
