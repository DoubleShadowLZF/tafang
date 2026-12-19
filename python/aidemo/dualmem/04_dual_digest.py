# -*- coding: utf-8 -*-
"""dual 模式 + digest()：显式触发 System 2 归纳出 L3 schema。

dual 模式（mode="dual"）在 System 1（L0/L1/L2）之上开启 Kuzu 图存储与显式 digest。
每次提交成功的 add 都会排队一个 System 2 任务；调用 digest() 时按 scope 逐个跑
跨证据归纳，产出 L3_DERIVED 的行为模式/schema。

用法：
    python 04_dual_digest.py
"""
import asyncio

import _common


async def main() -> None:
    client = _common.make_client(mode="dual", storage_dir="./data/dual")
    user_id = "dave"

    # 写若干条主题相关的事实（围绕同一个用户的咖啡/工作习惯）
    facts = [
        "我每天早上到公司第一件事是冲一杯黑咖啡。",
        "我习惯下午三点左右再喝一杯咖啡提神。",
        "周末我会在家手冲咖啡，用浅烘焙豆。",
        "我通常在上午开会前过一遍昨天的代码。",
    ]
    for i, fact in enumerate(facts, 1):
        wr = await client.add(content=fact, user_id=user_id)
        _common.dump_write_result(wr, title=f"add #{i}")

    # digest：跑待处理的 System 2 任务（在 system1 下 processed 恒为 0）
    dr = await client.digest()
    print(f"\n[digest] success={dr.success} processed={dr.processed} timing={dr.timing}")

    # 检索时看 L3 归纳结果：schema 路（行为模式）与 profile 路（画像）
    res = await client.search(
        query="dave 平时有哪些固定习惯？",
        user_id=user_id,
        limit=5,
        profile_limit=-1,  # -1 = 不限画像
    )
    print(f"\n[search] 耗时 {res.processing_time_ms}ms")
    _common.dump_search_result(res)

    await client.aclose()


if __name__ == "__main__":
    asyncio.run(main())
