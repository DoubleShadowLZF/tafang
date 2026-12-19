# -*- coding: utf-8 -*-
"""环境自检：确认三个密钥/配置就绪，不发起任何网络请求。

先跑这个脚本，看到「环境就绪」再跑后续带真实 API 调用的示例。

用法：
    python 00_check_env.py
"""
import _common


def main() -> None:
    _common.check_env()

    from dual_mem.config import Settings

    # Settings 会自动合并：显式参数 > DUAL_MEM_* 环境变量 > ~/.dual-mem/config.yaml
    s = Settings()
    print("环境就绪。当前生效配置：")
    print(f"  mode         = {s.mode}")
    print(f"  storage_dir  = {s.storage_dir}")
    print(f"  default_app  = {s.default_app_id}")
    print(f"  llm          = {s.llm_model} @ {s.llm_base_url}")
    print(f"  embed        = {s.embed_model} (dim={s.embed_dim}) @ {s.embed_base_url}")
    print(f"  jev          = {s.jev_model} @ {s.jev_endpoint}")


if __name__ == "__main__":
    main()
