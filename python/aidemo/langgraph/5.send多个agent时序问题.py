from typing import TypedDict, Annotated, Literal
from operator import add
import asyncio
from langgraph.graph import StateGraph, START, END
from langgraph.types import Send

# ========== 状态定义 ==========
class OverallState(TypedDict):
    query: str
    subtasks: list[str]           # 规划器拆解出的子任务
    results: Annotated[list, add]  # 并发结果累加器（关键！）
    final_answer: str

class AgentState(TypedDict):
    """传给每个并行 Agent 的独立状态"""
    subtask: str
    source: str

# ========== 节点实现 ==========
async def planner(state: OverallState) -> dict:
    """规划节点：将复杂查询拆解为多个子任务"""
    query = state["query"]
    # 实际场景中可调用 LLM 做任务拆解
    subtasks = [
        f"搜索 GitHub 代码和 issue 关于: {query}",
        f"搜索 Notion 文档关于: {query}",
        f"搜索 Slack 讨论关于: {query}",
    ]
    return {"subtasks": subtasks}

async def search_github(state: AgentState) -> dict:
    """GitHub 搜索 Agent"""
    await asyncio.sleep(0.5)  # 模拟网络延迟
    result = f"[GitHub] 找到 3 个相关仓库: {state['subtask'][:30]}..."
    return {"results": [result]}

async def search_notion(state: AgentState) -> dict:
    """Notion 搜索 Agent"""
    await asyncio.sleep(0.8)  # 模拟较慢的 API 调用
    result = f"[Notion] 找到 2 篇相关文档: {state['subtask'][:30]}..."
    return {"results": [result]}

async def search_slack(state: AgentState) -> dict:
    """Slack 搜索 Agent"""
    await asyncio.sleep(0.3)  # 模拟较快的 API 调用
    result = f"[Slack] 找到 5 条相关讨论: {state['subtask'][:30]}..."
    return {"results": [result]}

async def synthesizer(state: OverallState) -> dict:
    """汇总节点：合并所有并发结果"""
    all_results = state["results"]
    combined = "\n".join(all_results)
    final = f"综合回答（来自 {len(all_results)} 个来源）:\n{combined}"
    return {"final_answer": final}

# ========== 路由函数：并发分发 ==========
def route_to_agents(state: OverallState) -> list[Send]:
    """
    核心：返回 Send 列表，每个 Send 触发一个 Agent 节点实例。
    LangGraph 将这些实例调度到同一超级步中并行执行。
    """
    subtasks = state["subtasks"]
    # 将 3 个子任务分别路由到对应的 Agent
    return [
        Send("search_github", {"subtask": subtasks[0], "source": "github"}),
        Send("search_notion", {"subtask": subtasks[1], "source": "notion"}),
        Send("search_slack",  {"subtask": subtasks[2], "source": "slack"}),
    ]

# ========== 构建图 ==========
builder = StateGraph(OverallState)
builder.add_node("planner", planner)
builder.add_node("search_github", search_github)
builder.add_node("search_notion", search_notion)
builder.add_node("search_slack", search_slack)
builder.add_node("synthesizer", synthesizer)

builder.add_edge(START, "planner")
# 条件边返回 Send 列表 → 触发并行 fan-out
builder.add_conditional_edges("planner", route_to_agents)
# 三个 Agent 节点连接到同一个下游节点 → 自动形成 barrier，等待所有分支完成
builder.add_edge("search_github", "synthesizer")
builder.add_edge("search_notion", "synthesizer")
builder.add_edge("search_slack", "synthesizer")
builder.add_edge("synthesizer", END)

graph = builder.compile()

# ========== 执行 ==========
async def main():
    result = await graph.ainvoke({
        "query": "LangGraph 并发执行最佳实践",
        "results": [],  # 必须初始化累加器字段
    })
    print(result["final_answer"])
    print(f"\n各来源结果数: {len(result['results'])}")

asyncio.run(main())