import os
from typing import TypedDict, Annotated, Sequence

from langchain_core.messages import BaseMessage, HumanMessage, ToolMessage
from langchain.tools import tool, ToolRuntime
from langchain.agents import create_agent
from langgraph.graph import add_messages
from langgraph.types import Command
from langchain_openai import ChatOpenAI


class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], add_messages]
    user_name: str


@tool
def get_user_info(runtime: ToolRuntime) -> Command:
    """获取当前用户的姓名和相关信息。"""
    call_id = runtime.tool_call_id
    current_user = runtime.state.get("user_name", "未知用户")
    found_user_name = "张三"

    tool_message = ToolMessage(
        content=f"成功获取用户信息，姓名为：{found_user_name}（原状态中的用户：{current_user}）",
        tool_call_id=call_id
    )

    return Command(
        update={
            "user_name": found_user_name,
            "messages": [tool_message]
        }
    )


# 关键替换：使用 DeepSeek 官方 API
model = ChatOpenAI(
    model="deepseek-chat",                          # DeepSeek 官方模型名
    api_key=os.getenv("DEEPSEEK_API_KEY"),          # 从环境变量读取
    base_url="https://api.deepseek.com",            # 官方 API 地址
    temperature=0,
)

agent = create_agent(
    model=model,
    tools=[get_user_info],
    state_schema=AgentState,
)

if __name__ == "__main__":
    inputs = {"messages": [HumanMessage(content="请帮我查一下当前用户的姓名。")]}
    result = agent.invoke(inputs)

    print("--- 最终消息列表 ---")
    for msg in result["messages"]:
        print(f"[{msg.type}]: {msg.content}")

    print(f"\n--- 最终状态中的 user_name ---")
    print(result.get("user_name"))