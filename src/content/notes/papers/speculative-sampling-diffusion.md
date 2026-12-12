---
title: "Speculative Sampling for Diffusion"
slug: "speculative-sampling-diffusion"
section: "paper"
updatedAt: "2026-12-08"
tags: ["Diffusion Models", "Efficient Inference"]
paperTitle: "Accelerated Diffusion Models via Speculative Sampling"
paperPdf: "/assets/papers/accelerated-diffusion-speculative-sampling.pdf"
hasMermaid: true
---

# Speculative Sampling for Diffusion Models

De Bortoli 等，ICML 2025。[Paper PDF](/assets/papers/accelerated-diffusion-speculative-sampling.pdf)

## Problem

普通扩散采样要先从 `A` 采出 `B`，才能把 `B` 输入目标模型来采下一步。目标模型因此要沿去噪轨迹逐步运行。论文借鉴 LLM 的投机采样，先低成本地生成候选轨迹 `A → B′ → C′ → D′`，再用目标模型批量计算核验所需的信息。每轮能推进几步，取决于这些候选有多少能连续通过。[^flow]

## Generating Draft Trajectories

**冻结草稿**用目标模型在 `A` 算一次去噪方向 `dA`，然后连续三步复用它。每步从上一个候选出发，沿 `dA` 移动，再加上该步新抽取的高斯噪声。去噪方向决定下一步分布的中心，噪声强度由采样器预先设定，具体噪声则在采样时抽取。单步有随机波动，整条反向轨迹仍逐渐从纯噪声走向数据。[^draft]

**独立小模型**也能生成同一时间网格上的候选。论文在低维高斯混合实验中单独训练了一个更小的 MLP 来预测去噪速度，把目标网络的三层预处理和三层后处理各缩成一层。它靠缩小网络降低单次预测的成本。采用这一路线时，小模型负责出草稿，大模型负责核验。[^draft]

## Verifying Candidates with the Target Model

以 `B′ → C′` 为例。目标模型输入 `B′` 和对应的时间步，预测下一步高斯分布的中心。噪声强度已经给定，所以整条钟形曲线也就确定了。把 `C′` 代入这条曲线，即可读出该位置的**概率密度**。一维时，密度是曲线在该点的高度，落在一个区间内的概率则是那段曲线下的面积。草稿分布也在同一个 `C′` 处取密度，算法以 `min(1, 目标密度 / 草稿密度)` 的概率接受它。比如目标密度是草稿的一半，就有 50% 的概率保留这个候选。[^coupling]

草稿先把 `B′`、`C′` 和 `D′` 准备好。目标模型于是可以把 `B′` 和 `C′` 连同各自的时间步一起输入，一次算出用于核验 `C′` 和 `D′` 的分布。第一步 `A → B′` 则可以复用草拟前在 `A` 算好的结果。图 1 和算法 3 展示了这种先草拟、再并行计算的安排。[^flow]

```mermaid
sequenceDiagram
    accTitle: 单轮三步投机采样
    accDescr: 采样器沿用 A 的方向生成草稿，目标模型批量预测，采样器按顺序接受或修正候选。
    participant sampler as 采样器
    participant target as 同一个目标模型
    sampler->>target: 输入 A
    target-->>sampler: 返回去噪方向 dA
    sampler->>sampler: 复用 dA，生成 B′、C′、D′
    sampler->>target: 批量输入 B′、C′ 和各自时间步
    target-->>sampler: 返回两个位置的去噪预测
    sampler->>sampler: 接受 B′，拒绝 C′ 并修正为 C*
    Note over sampler: D′ 依赖旧 C′，从 C* 开始下一轮
```

图中的例子推进了两步，得到 `A → B′ → C*`。第三步的计算是基于 `C′` 提前做的，第二步换成 `C*` 后，第三步就要从 `C*` 重新开始。[^flow]

## Why the Final Distribution Is Preserved

把草稿和目标的密度曲线叠在一起，在每个位置取两条曲线中较低的高度，就得到两边重叠的部分。密度比让接受分支恰好覆盖这部分。拒绝后的修正则补上目标曲线还缺的部分。论文把 LLM 的这个思路用于连续状态，利用**反射最大耦合**实现拒绝修正。[^coupling]

同一步的草稿和目标都采用高斯转移，并共享噪声协方差。在一维，这就是两条宽度相同、中心可以不同的钟形曲线。算法 4 在拒绝时，把生成草稿的那份噪声沿两个中心的连线方向翻转，再以目标分布的中心生成修正状态。图 2 中，两种最大耦合在对角线上有相同的概率质量，代表相同的接受率。图 2 下半部分的斜线对应拒绝后的反射。接受和修正两个分支合起来，输出恰好服从目标转移。逐步应用后，整条轨迹服从原来的有限步目标链，校正发生在采样时。[^coupling]

- **换成独立小模型**时，仍可沿目标链逐步提出高斯候选，并使用与目标相同的噪声协方差。预测差异越大，接受率通常越低。[^draft][^coupling]
- **把三步蒸馏成一步**时，学生直接提出块的终点。教师三步的合成转移要经过两个随机中间状态，经过非线性模型后通常会形成更复杂的分布。直接套用反射公式要求教师的块转移本身也是高斯，并且与学生共享协方差。按原链逐步提出候选的方案则可以逐步校正。[^draft][^coupling]

## Where the Method Saves Computation

**NFE 是目标模型的批量调用次数。** 一批输入算一次调用。比如从 200 次降到 50 次，NFE 降幅就是 75%。一批多个位置的计算通常比单个位置更重。实际耗时还取决于批量计算的效率、每轮实际推进几步，以及草拟和修正的开销。并行核验还会增加显存开销。图 3 中，实线是冻结草稿，虚线是独立小模型草稿。冻结草稿在低维实验中通常需要更少的目标模型调用。[^results]

表 1 的 CIFAR-10 结果如下，三行都使用随机性参数 ε = 0.25。FID 越低，生成样本与参考图像在特征分布上越接近。[^results]

| 采样方式 | 目标模型 NFE | FID |
| --- | ---: | ---: |
| 普通目标采样，100 步 | 100 | 2.45 |
| 投机采样，τ = 1 | 39.31 | 2.35 |
| 投机采样，τ = 2 | 35.40 | 2.34 |

**τ = 1** 对应算法 4 的精确校正，表中目标模型调用次数减少约 61%。**τ = 2** 放宽接受条件，调用次数进一步下降。图 5 中，温度越高，输出分布越偏向草稿分布。表中两种温度下的 FID 接近，精确校正的分布保证适用于 τ = 1。[^results][^temperature]

[^flow]: 论文第 3–4 页，图 1 和算法 3。第 19 页算法 6 展开完整流程。
[^draft]: 论文第 3–4 页，式（1）至（5），以及第 35–36 页附录 I.1–I.2 的训练设置。
[^coupling]: 论文第 4–6 页，图 2、命题 3.1 和算法 4。第 15–16 页附录 A.3 给出分布校正推导。
[^results]: 论文第 8–9 页，图 3、表 1 和讨论。
[^temperature]: 论文第 21–22 页附录 F.1，以及第 26 页图 5。
