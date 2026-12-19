# -*- coding: utf-8 -*-
"""最小示例：写一条事实 → 语义检索。

演示最核心的 add / search 两个方法。写侧会触发抽取 + 关系裁决（有 LLM/Jev 成本），
读侧 search 只走向量 + BM25，无 LLM，可每轮安全调用。

用法：
    python 01_quickstart.py
"""
import asyncio

import _common


async def main() -> None:
    client = _common.make_client(mode="system1", storage_dir="./data/quickstart")

    # 1) 写入一条事实。user_id 是必填的租户隔离维度，读写要一致。
    wr = await client.add(
        content="我喜欢用 Python 写后端，常用 FastAPI 和 PostgreSQL。",
        user_id="alice",
    )
    _common.dump_write_result(wr, title="add")

    # 2) 语义检索：问一个没有命中关键词、但语义相关的问题。
    res = await client.search(query="ta 用什么技术栈做服务端？", user_id="alice", limit=5)
    print(f"\n[search] 命中 {len(res.memories.normal)} 条，耗时 {res.processing_time_ms}ms")
    _common.dump_search_result(res)

    await client.aclose()


if __name__ == "__main__":
    asyncio.run(main())
