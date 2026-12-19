from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import MemorySaver
from langgraph.types import interrupt, Command
from typing import TypedDict


# 1. 定义状态
class State(TypedDict):
    input_data: str
    decision: str
    final_result: str


# 2. 定义需要人工审批的节点
def approval_node(state: State):
    # ⚠️ interrupt 之前的代码必须是幂等的，恢复时会重新执行
    print(f"准备处理数据: {state['input_data']}")

    # 触发 interrupt，等待人工输入
    user_decision = interrupt({
        "question": "是否批准该操作？",
        "data": state["input_data"]
    })

    # 用户输入后，从这里继续（注意：节点是从头重放，不是从这里开始）
    return {"decision": user_decision}


# 3. 定义后续处理节点
def process_node(state: State):
    if state["decision"] == "approve":
        return {"final_result": f"已批准并处理: {state['input_data']}"}
    else:
        return {"final_result": f"已拒绝: {state['input_data']}"}


# 4. 构建图
builder = StateGraph(State)
builder.add_node("approval", approval_node)
builder.add_node("process", process_node)

builder.add_edge(START, "approval")
builder.add_edge("approval", "process")
builder.add_edge("process", END)

# 5. 编译时挂载 checkpointer（持久化状态的关键）
checkpointer = MemorySaver()
graph = builder.compile(checkpointer=checkpointer)

# ============ 使用示例 ============

# 6. 首次调用：触发 interrupt 并暂停
config = {"configurable": {"thread_id": "thread-001"}}

print("=== 第一次调用 ===")
result = graph.invoke(
    {"input_data": "重要的业务数据"},
    config=config
)

# interrupt 的内容会在返回结果的 __interrupt__ 字段中
print(f"图已暂停，等待输入: {result['__interrupt__']}")
# 输出示例: (Interrupt(value={'question': '是否批准该操作？', ...}),)


# 7. 查看当前状态（可选）
print("\n=== 当前状态快照 ===")
state_snapshot = graph.get_state(config)
print(f"下一个节点: {state_snapshot.next}")
print(f"当前状态值: {state_snapshot.values}")

# 8. 恢复执行：传入相同的 thread_id + Command(resume=...)
print("\n=== 恢复执行 ===")
final_result = graph.invoke(
    Command(resume="approve"),  # 用户提供的输入
    config=config  # 关键：相同的 thread_id
)

print(f"最终结果: {final_result['final_result']}")
# 输出: 已批准并处理: 重要的业务数据