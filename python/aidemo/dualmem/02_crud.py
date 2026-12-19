# -*- coding: utf-8 -*-
"""增删改查：add / get / list / update / delete / list_scopes / delete_bulk。

覆盖一条记忆从写入到归档的完整生命周期，以及作用域管理。

用法：
    python 02_crud.py
"""
import asyncio

import _common


async def main() -> None:
    client = _common.make_client(mode="system1", storage_dir="./data/crud")
    user_id = "bob"

    # 1) add：写入一条事实
    wr = await client.add(content="我的办公室在 22 楼。", user_id=user_id)
    _common.dump_write_result(wr, title="1. add")
    mid = wr.memory_id  # 这是 L0_RAW 主 id（额外抽取出的 L1 节点在 wr.extra_node_ids 里）

    # 2) get：按 id 取单条（注意：主 id 是 L0_RAW，若想取到 L1 事实可用 extra_node_ids）
    item = await client.get(mid)
    print(f"\n[2. get] memory_id={mid}")
    if item:
        _common.dump_item(item)

    # 3) list：列出当前 scope 下所有当前记忆
    items = await client.list(user_id=user_id)
    print(f"\n[3. list] {len(items)} 条当前记忆：")
    for it in items:
        _common.dump_item(it)

    # 4) update：对某条记忆追加一版更正（返回新版本 id，旧 id 仍可 get 到历史）
    target_id = wr.extra_node_ids[0] if wr.extra_node_ids else mid
    ur = await client.update(target_id, "我的办公室搬到 25 楼了。")
    print(f"\n[4. update] success={ur.success} 新版本 id={ur.memory_id}")

    # 5) delete：归档一条（软删，保留证据与历史）
    dr = await client.delete(target_id)
    print(f"[5. delete] success={dr.success}")

    # 6) list_scopes：列出存储里所有 (app, user, agent) 作用域及条数
    scopes = await client.list_scopes()
    print(f"\n[6. list_scopes] {len(scopes)} 个作用域：")
    for sc in scopes:
        print(f"    app={sc.app_id} user={sc.user_id} agent={sc.agent_id!r} "
              f"count={sc.memory_count}")

    # 7) delete_bulk：清空整个作用域（必须显式 confirm=True）
    br = await client.delete_bulk(user_id=user_id, confirm=True)
    print(f"\n[7. delete_bulk] success={br.success} deleted={br.deleted}")

    await client.aclose()


if __name__ == "__main__":
    asyncio.run(main())
