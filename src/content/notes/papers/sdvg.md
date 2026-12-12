---
title: "SDVG"
slug: "sdvg"
section: "paper"
updatedAt: "2026-12-02"
tags: ["Video Generation", "Efficient Inference"]
paperTitle: "Speculative Decoding for Autoregressive Video Generation"
paperPdf: "/assets/papers/sdvg.pdf"
---

## SDVG

>小模型先生成一小段视频，用评分模型检查；质量过关就保留，不过关再让大模型重做。

### Problem

自回归视频生成的速度与质量矛盾。视频按 block（一小段连续视频）依次生成，每个 block 内部再通过扩散去噪生成画面。大模型质量好但慢，小模型快但容易出错。作者希望把大模型的计算集中在需要它的 block 上。

### Approach

![SDVG figure 2](/assets/notes/sdvg/fig2.png)

三个关键点：
- **看最差一帧**：避免多数正常帧的高分掩盖某一帧的严重瑕疵。
- **第一块强制用大模型**：开头决定人物、构图和风格，错误容易影响后续画面。
- **用阈值调速度**：τ 越低，越容易接受草稿，通常越快，但质量风险越高。

所以，它节省的是**部分 block 的大模型去噪计算**。大小模型本身都仍然使用 4 步去噪，方法也不需要额外训练。

### Difference from LLM Speculative Decoding

**并不保证草稿模型和目标模型的采样分布等价**

| 对比点  | 经典 LLM 推测解码         | SDVG                 |
| ---- | ------------------- | -------------------- |
| 草稿单位 | 一串离散 token          | 一个连续视频 block         |
| 谁验证  | 大模型计算候选 token 的概率   | 外部 ImageReward 评分    |
| 接受依据 | 大小模型概率构成的接受规则       | 最差帧得分是否达到阈值          |
| 拒绝后  | 从修正后的概率分布采样         | 大模型重新生成整个 block      |
| 理论保证 | **保持大模型的采样分布**      | **允许分布改变，以评分衡量质量损失** |
| 加速来源 | 大模型一次前向并行验证多个 token | 部分 block 跳过大模型完整去噪   |
