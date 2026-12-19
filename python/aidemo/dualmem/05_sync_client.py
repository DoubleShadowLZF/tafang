# -*- coding: utf-8 -*-
"""同步封装 SyncMemoryClient：阻塞脚本 / REPL 使用。

SyncMemoryClient 在后台事件循环线程上跑所有异步 I/O，方法名与 MemoryClient 一致，
只是不需要 await。适合普通脚本、交互式 REPL、同步 Web 框架。FastAPI / asyncio 下
请直接用 MemoryClient 并 await。

用法：
    python 05_sync_client.py
"""
import _common


def main() -> None:
    # with 语句：退出时自动 close；也可显式调用 close()
    with _common.make_sync_client(mode="system1", storage_dir="./data/sync") as client:
        wr = client.add(content="我的生日是 3 月 15 日。", user_id="erin")
        _common.dump_write_result(wr, title="add(sync)")

        res = client.search(query="erin 生日是什么时候？", user_id="erin", limit=3)
        print(f"\n[search(sync)] 命中 {len(res.memories.normal)} 条")
        _common.dump_search_result(res)


if __name__ == "__main__":
    main()
