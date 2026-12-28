# 评估用例编写指南

## 目的

Evals 用于验证 AI agent 是否正确理解和执行 skill。每个 eval 模拟一次真实用户交互。

## 文件格式

```json
{
  "skill_name": "your-skill-name",
  "evals": [
    {
      "id": 1,
      "prompt": "用户提示文本",
      "expected_output": "预期行为或输出描述",
      "files": []
    }
  ]
}
```

## 编写原则

### prompt 字段

- 写成真实用户会说的话
- 包含足够的上下文让 agent 知道要做什么
- 可以使用中文或英文（匹配目标用户群）
- 覆盖不同复杂度：简单查询、标准操作、边界情况

### expected_output 字段

- 描述 agent 应该返回的关键信息
- 包含具体数值时写明精确值
- 包含结构描述（返回了哪些字段）
- 不需要是完整的 JSON 输出，描述关键点即可

### files 字段

- 列出 eval 执行时需要的额外上下文文件
- 路径相对于 skill 根目录
- 空数组表示 skill 自身的 references 已足够

## 覆盖范围建议

一个 skill 的 evals 应该覆盖：

1. **Happy path** — 标准输入 → 标准输出
2. **边界值** — 最大/最小/零值输入
3. **错误处理** — 无效输入时的拒绝行为
4. **多步骤** — 需要 skill 内部多步编排的场景
5. **领域特定** — 体现该 skill 独特能力的场景

## 数量要求

- 最少: 1 个 eval（通过 CI 校验）
- 推荐: 3-5 个 eval（覆盖核心路径）
- 理想: 5-10 个 eval（包含边界和错误场景）

## 示例

### 好的 eval

```json
{
  "id": 1,
  "prompt": "使用示例 Facility DEMO_F1 创建 3ft 网格，报告 manifest 和总单元数",
  "expected_output": "返回 manifest 行列、121806 cells、coverageValid、gridVersion",
  "files": []
}
```

### 差的 eval

```json
{
  "id": 1,
  "prompt": "测试一下",
  "expected_output": "应该工作",
  "files": []
}
```

后者缺乏具体性，无法判断 agent 是否真正正确执行。
