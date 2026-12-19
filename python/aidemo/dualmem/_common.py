# -*- coding: utf-8 -*-
"""dual-mem 示例共用工具：密钥检查、客户端构造、结果美化打印。

被同目录下 0x_*.py 示例 import。也可直接 `python _common.py` 单独做一次环境检查。
"""
from __future__ import annotations

import os

def check_env() -> None:
    """检查三把钥匙是否就位（环境变量或 ~/.dual-mem/config.yaml 任一来源均可）。"""
    from dual_mem.config import Settings

    s = Settings()  # 读取 DUAL_MEM_* 环境变量 + ~/.dual-mem/config.yaml
    missing = []
    if not s.jev_api_key:
        missing.append("jev_api_key")
    if not s.llm_api_key:
        missing.append("llm_api_key")
    if not s.embed_api_key:
        missing.append("embed_api_key")
    if missing:
        lines = [
            "缺少密钥：" + "、".join(missing)
            + "（对应环境变量 DUAL_MEM_JEV_API_KEY / DUAL_MEM_LLM_API_KEY / DUAL_MEM_EMBED_API_KEY）",
            "请设置环境变量，或写入 ~/.dual-mem/config.yaml（可参考本目录 config.yaml）。",
        ]
        raise SystemExit("\n".join(lines))


def make_client(mode: str = "system1", storage_dir: str = "./data/demo"):
    """检查密钥后构造 MemoryClient。

    Settings 会自动读取 DUAL_MEM_* 环境变量与 ~/.dual-mem/config.yaml，
    优先级：显式参数 > 环境变量 > YAML > preset > 默认值。
    """
    from dual_mem import MemoryClient

    check_env()
    return MemoryClient(storage_dir=storage_dir, mode=mode)


def make_sync_client(mode: str = "system1", storage_dir: str = "./data/demo"):
    """检查密钥后构造同步版 SyncMemoryClient（阻塞 API，支持 with 语句）。"""
    from dual_mem import SyncMemoryClient

    check_env()
    return SyncMemoryClient(storage_dir=storage_dir, mode=mode)


def dump_write_result(r, title: str = "写入结果") -> None:
    """打印 WriteResult 的关键字段。"""
    print(f"[{title}] success={r.success} status={r.status} scene={r.scene} "
          f"extracted={r.extracted_count} memory_id={r.memory_id}")
    for d in r.decisions:
        print(f"    decision: action={d.action} update_type={d.update_type} "
              f"reason={d.reason[:70]}")


def dump_item(item, indent: str = "  ") -> None:
    """打印一条 MemoryItem 的关键字段。"""
    print(f"{indent}- [{item.category}/{item.layer or '-'}] "
          f"score={round(item.score, 4)} id={item.memory_id}")
    print(f"{indent}  {item.content}")


def dump_search_result(result) -> None:
    """打印 SearchResult 的各条路由（只显示非空分组）。"""
    groups = result.memories
    named = [
        ("profile", groups.profile),
        ("proactive(意图)", groups.proactive),
        ("normal(事实)", groups.normal),
        ("raw(原文)", groups.raw),
        ("schema(L3)", groups.schema),
        ("catalog(画像目录)", groups.catalog),
        ("procedures(工程经验)", groups.procedures),
    ]
    for name, items in named:
        if not items:
            continue
        print(f"  == {name} ({len(items)}) ==")
        for item in items:
            dump_item(item, indent="    ")


if __name__ == "__main__":
    print("检查双环境密钥配置…")
    check_env()
    from dual_mem.config import Settings

    s = Settings()
    print("密钥就绪。当前 Settings：")
    print(f"  mode={s.mode} storage_dir={s.storage_dir}")
    print(f"  llm={s.llm_model} @ {s.llm_base_url}")
    print(f"  embed={s.embed_model} (dim={s.embed_dim}) @ {s.embed_base_url}")
    print(f"  jev={s.jev_model} @ {s.jev_endpoint}")
