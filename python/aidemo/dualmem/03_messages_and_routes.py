# -*- coding: utf-8 -*-
"""多轮对话写入 + 检索的各条路由。

1. add(messages=...) 直接把一段多轮对话沉淀为记忆（L0_RAW + 抽取）。
2. search() 返回分组结果：profile / proactive / normal / raw / schema / catalog / procedures。
3. search_conversation() 只检索 L0_RAW 原文。

用法：
    python 03_messages_and_routes.py
"""
import asyncio

import _common


async def main() -> None:
    client = _common.make_client(mode="system1", storage_dir="./data/routes")
    user_id = "carol"

    # 1) 多轮对话写入：system 轮会被剥离（不算记忆内容），user 轮是主信号。
    messages = [
        {"role": "system", "content": "你是助手，忽略此轮"},
        {"role": "user", "content": "我下周要去东京出差。"},
        {"role": "assistant", "content": "好的，需要帮你准备什么吗？"},
        {"role": "user", "content": "帮我订靠窗的航班，我不吃海鲜。"},
    ]
    wr = await client.add(messages=messages, user_id=user_id, session_id="sess-tokyo")
    _common.dump_write_result(wr, title="add(messages)")

    # 2) 语义检索（无 LLM），展示各条路由。
    #    - normal: L1 事实；profile: L2 画像；proactive: 意图（intention_limit 打开才返回）
    #    - raw: L0 原文兜底（raw_limit 打开才返回）
    res = await client.search(
        query="carol 的出行偏好和饮食禁忌是什么？",
        user_id=user_id,
        limit=5,
        intention_limit=3,   # 打开「意图」主动路
        raw_limit=3,          # 打开 L0 原文兜底路
    )
    print(f"\n[search] 耗时 {res.processing_time_ms}ms")
    _common.dump_search_result(res)

    # 3) search_conversation：直接搜 L0_RAW 原文（含被归档的历史原文）
    conv = await client.search_conversation(query="东京 航班 海鲜", user_id=user_id, limit=5)
    print(f"\n[search_conversation] 命中 {len(conv.memories.normal)} 条原文")
    for item in conv.memories.normal:
        _common.dump_item(item)

    await client.aclose()


if __name__ == "__main__":
    asyncio.run(main())
