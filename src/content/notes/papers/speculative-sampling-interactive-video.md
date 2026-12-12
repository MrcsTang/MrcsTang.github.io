---
title: "Speculative Sampling in Interactive Video"
slug: "speculative-sampling-interactive-video"
section: "paper"
updatedAt: "2026-12-02"
tags: ["Video Generation", "Interactive Models"]
paperTitle: "Speculative Sampling in Interactive Video Generation"
paperPdf: "/assets/papers/speculative-sampling-interactive-video.pdf"
---

## Speculative Sampling

### Problem

论文要解决的是**大窗口的生成质量，与小粒度的交互响应之间的矛盾**。

交互式视频中，用户可能随时发出“停下来”“向左转”等新指令。常见方案把视频分成 chunk，每次生成一块，再播放出来：

| 生成方式    | 好处                      | 代价                    |
| ------- | ----------------------- | --------------------- |
| 小 chunk | 经常有机会加入新指令              | 联合建模范围小，并行利用可能不足      |
| 大 chunk | 更多视频内容联合建模，实验中质量和计算效率更好 | 已经排好的视频较长，新指令可能要等到块边界 |
![Speculative Sampling in Interactive Video figure 1](/assets/notes/speculative-sampling-interactive-video/fig1.png)

### Approach

![Speculative Sampling in Interactive Video figure 3](/assets/notes/speculative-sampling-interactive-video/fig3.png)

**一次生成一大段视频，但分小段交付；用户改指令时，重新生成仍允许修改的未来部分。**

这里最关键的区别是：**“已经生成”与“已经固定、不能修改”是两回事。**

先看一个具体例子。把视频拆成小段，每段对应论文里的一个 latent。用户当前指令是“向前走”，**模型一次生成了未来 6 段**：

```
一次联合生成：
[0][1][2][3][4][5]
```

系统把它们全部放进缓存，然后逐段交付。某个时刻，缓存是：

```
[0][1] | [2][3][4][5]
 已固定 | 还可以修改
```

这时用户突然说：“坐下！”

系统会做三件事：

1. **保留已固定的 0、1。**
2. **留出生成新内容所需的播放时间。** 例如，新内容来不及在第 2 段开始前生成好，就再保留第 2 段。
3. **从第 3 段开始，用“坐下”的指令重新生成未来。**

于是变成：

```
原来的预测：
[0][1][2] | [3][4][5]
 保留      | 丢弃

新的预测：
[0][1][2] | [3′][4′][5′][6′][7′][8′]
 保留      | 根据“坐下”重新联合生成的 6 段
```

播放旧内容期间，模型在计算新内容；新内容准备好后接着播放。

**这样既保留了“一次联合生成多段”的能力，又能让新指令从块的中间接管未来内容。**

### Difference from LLM Speculative Decoding
**Speculative 的本质是：先按一个尚未确定的假设，把未来的计算做了。** 本文假设“用户接下来不会改指令”，提前采样一段未来视频。假设成立，就复用缓存；用户改指令，就丢弃并重生成可替换的后缀。因此叫 **Speculative Sampling：基于对未来条件的猜测，提前采样。**

**本文不能一般性保证等价，关键在于“截断后重新续写”。** 从大窗口采样后保留前半段，再调用模型生成后半段，新的续写分布未必等于原联合分布给定前半段后的条件分布。论文没有证明两者一致，也没有机制纠正这种差异。