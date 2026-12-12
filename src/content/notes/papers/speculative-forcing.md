---
title: "Speculative Forcing"
slug: "speculative-forcing"
section: "paper"
updatedAt: "2026-12-02"
tags: ["Video Generation", "Efficient Inference"]
paperTitle: "Speculative Forcing for Efficient Autoregressive Video Generation"
paperPdf: "/assets/papers/speculative-forcing.pdf"
---

## Speculative Forcing

>让已经收敛的视频 token 提前停止去噪，把计算留给仍需细化的区域。它借鉴了 SD 的“草稿—验证”思路，但**不具备经典 LLM SD 的严格分布等价保证**。

### Problem

**同一个视频块里的不同区域，需要的去噪步数不同。**

模型按视频块 chunk 自回归生成；每个 chunk 内包含许多时空 latent token，**每个 token 是局部视频内容的向量表示**。现有少步模型通常让所有 token 都跑完四步：

- 与历史相似的背景、物体区域，可能第一步就已经接近最终结果。
- 新出现的区域、复杂结构，仍需继续细化。
- 统一四步会浪费计算，统一少步又容易损害困难区域。

![Speculative Forcing figure 2](/assets/notes/speculative-forcing/fig2.png)

**各行热图都在比较“当前第 \(k\) 步预测”和“最终四步输出”的差异**，并非比较相邻两步。越亮，说明剩余变化越大。熟悉区域往往较早变暗；相机移动后新显露的区域通常需要更多步。

论文由此提出：**每一步的干净 latent 估计都可以作为草稿；预测它是否足够接近最终结果，足够接近就立即固定。**

### Derivation of LLM Speculative Decoding

参考 [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192) ：

| 下一个 token | 目标模型 \(p\) | 草稿模型 \(q\) |
| --------- | ---------: | ---------: |
| A         |        0.6 |        0.8 |
| B         |        0.4 |        0.2 |
草稿模型会**多生成 A、少生成 B**，SD 要修正这个偏差。

目标模型给出条件分布 $p_\theta$，草稿模型给出 $q$。目标是保持：
$$
P_\theta(x_{1:T})=\prod_{t=1}^{T}p_\theta(x_t\mid x_{<t})
$$
整段文本的概率，等于逐步生成概率的乘积。


**草稿模型根据前文，采样下一个候选：**
$$
y_i\sim q_i(\cdot)=q(\cdot\mid h,y_{<i})
$$
重复这个过程，提出 $\gamma$ 个候选。这里是**随机采样**，不一定选择概率最大的 token。

**目标模型通过一次并行前向，计算这些前缀对应的真实条件分布：**
$$
p_i(\cdot)=p_\theta(\cdot\mid h,y_{<i})
$$

**用概率比决定是否接受候选。**
$$
a_i(y_i)=\min\!\left(1,\frac{p_i(y_i)}{q_i(y_i)}\right)
$$

如果草稿模型把某个 token 的概率估得过高，就只接受其中一部分；如果没有估高，就全部接受。

**拒绝后，优先补回草稿模型少生成的 token。**
$$
r_i(v)= \frac{[p_i(v)-q_i(v)]_+} {\sum_u[p_i(u)-q_i(u)]_+}
$$

这里 $[z]_+=\max(z,0)$，即负数变成零。$v$ 是某个可能的 token，分母对词表中所有 token 求和，使概率加起来等于 1。
在例子中：
- A 的缺口：$[0.6-0.8]_+=0$
- B 的缺口：$[0.4-0.2]_+=0.2$
归一化后，$r(A)=0,\ r(B)=1$。所以一旦拒绝，就补一个 B。

**分布等价的关键，是“接受概率＋拒绝后的校正采样”。**

固定某个前缀，简写 $p=p_i,q=q_i$，令拒绝概率为 $\rho=\sum_v[p(v)-q(v)]_+$。等于上式的“总缺口”：因为两张概率表都加起来等于 1，**多分配的概率总量，恰好等于少分配的概率总量**。

那么最终输出 $v$ 的概率是：
$$
\underbrace{q(v)a(v)}_{\text{接受草稿}} + \underbrace{\rho r(v)}_{\text{拒绝后校正}} = \min\{p(v),q(v)\}+[p(v)-q(v)]_+ =p(v)
$$

| 最终 token |             接受草稿的贡献 |          校正采样的贡献 |    最终概率 |
| -------- | ------------------: | ---------------: | ------: |
| A        | $0.8\times0.75=0.6$ |   $0.2\times0=0$ | **0.6** |
| B        |    $0.2\times1=0.2$ | $0.2\times1=0.2$ | **0.4** |

### Difference from LLM Speculative Decoding

![Speculative Forcing figure 3](/assets/notes/speculative-forcing/fig3.png)

图上方的 Baseline 很直接：12 个 token 全部计算四次，最后一起输出。**图下方的 SF：边去噪，边让部分 token 提前结束。**

第一步具体发生的事情是：

1. 输入带噪 latent，模型给所有位置预测一个**干净视频的估计**。
2. 验证器逐个位置判断：“这个估计是否已经足够接近四步跑完后的结果？”
3. 假设有 6 个位置通过验证，就把它们**当前预测的干净 latent 固定为最终输出**。
4. 剩下 6 个位置按原采样流程重新加噪，进入第二步细化。

注意：**固定的是预测出来的干净结果，不是把尚未去干净的噪声直接当输出。**

最后得到的视频块，实际上由不同去噪深度的结果拼成：

> 6 个位置用第一步结果，3 个位置用第二步结果，2 个位置用第三步结果，1 个位置用第四步结果。

**Verifier 有两种预测方式：**

| 方式     | 实际怎么判断                               |
| ------ | ------------------------------------ |
| 无需训练   | 第一步看是否与历史干净内容相似；后续看同一位置连续两步的预测变化是否很小 |
| 学习型验证器 | 用一个小网络读取生成器的内部特征，预测“继续跑完还会变化多少”      |

**它没有另一个小模型负责生成草稿；草稿就是原生成模型自己每一步的中间预测。**

### Why Does Speculative Forcing Not Preserve the Target Distribution?

具体有三层原因：

- **距离接近不等于分布相同。** 即使验证器完美，允许非零误差的提前接受也不保证等分布。
- **实际验证器只是预测。** 与历史相似、相邻两步变化小，都可能误判；学习头也有预测误差。
- **提前固定还改变后续计算。** 已接受 token 的 KV 停留在接受时刻，其他 token 随后的去噪条件也随之改变。**即使某些 token 仍然跑满四步，它的结果也与原始完整四步流程不同。**

Self Forcing 对中间输出进行 distribution matching 训练，解释了中间草稿为什么已有较好质量；它并不提供这种按样本、按区域混合早退后的精确分布保证。连续 latent 本身不是障碍，关键是这里没有保持目标分布的采样校正机制。
