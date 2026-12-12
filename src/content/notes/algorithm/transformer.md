---
title: "Transformer"
slug: "transformer"
section: "algorithm"
updatedAt: "2026-12-02"
tags: ["Transformers", "Attention"]
---

## Attention Is All You Need
### 1. A Sample Input Matrix

假设一个句子经过分词后得到 **3 个 token**。为了方便观察，先假设每个 token 用一个 **4 维向量**表示：

$$
X = \begin{bmatrix} x_{1,1} & x_{1,2} & x_{1,3} & x_{1,4}\\ x_{2,1} & x_{2,2} & x_{2,3} & x_{2,4}\\ x_{3,1} & x_{3,2} & x_{3,3} & x_{3,4} \end{bmatrix} \qquad X \in \mathbb{R}^{3 \times 4}
$$

我们约定：

- **行**对应序列中的位置，共 3 行。
- **列**对应向量的特征维度，共 4 列。
- 第 $i$ 行 $x_i$ 是位置 $i$ 的向量表示。

这里的数字 3 和 4 只是教学用的小例子。原论文的基础模型使用 $d_{\text{model}}=512$，也就是每个位置的向量有 512 个分量。输入到编码器和解码器底部时，还会将位置编码加到 token embedding 上。

### 2. How an Encoder Block Processes It

先看 **Encoder Block**：

```
输入 X              [3, 4]
  │
  ├─ 多头自注意力    [3, 4]
  ├─ 残差连接与归一化 [3, 4]
  ├─ 前馈网络        [3, 4]
  └─ 残差连接与归一化 [3, 4]
  │
输出 Y              [3, 4]
```

$Y$ 仍有 3 行、4 列，分别对应原来的 3 个位置，每一行的数值都经过了计算。

这两个主要子层承担不同的工作：

- **自注意力**：让一个位置能够聚合其他位置的信息。例如，输出的第 2 行可以利用输入的第 1、2、3 行。
- **前馈网络 FFN**：对每一行分别做相同的变换。它会变换该位置的特征，但在这个步骤中不直接混合不同行。

原论文在每个子层之后使用残差连接和层归一化，形式为：

$$
 \operatorname{LayerNorm}\bigl(X+\operatorname{Sublayer}(X)\bigr)
$$

加法要求两边形状匹配，这也是子层最终输出回到 $d_{\text{model}}$ 维的一个关键原因。注意：FFN **内部**可以先升维再降维；论文中是 $512 \rightarrow 2048 \rightarrow 512$。

### 3. Passing Information to the Next Block

上一个 Block 的输出直接作为下一个 Block 的输入：

```
X⁽⁰⁾ [3, 4]
   ↓ Block 1
X⁽¹⁾ [3, 4]
   ↓ Block 2
X⁽²⁾ [3, 4]
   ↓ ...
```

矩阵始终有三行，但第 2 层看到的第 2 行，已经是第 1 层处理后的表示。它可以再通过注意力读取其他位置的**新表示**。

原论文的 Encoder 有 6 层：它们的**结构相同，但参数各自独立**。现代许多自回归大语言模型也堆叠多个 Transformer Block，保留了“逐层更新每个位置的向量”这一思路；不过它们通常使用带因果遮罩的 Decoder-only 架构。

### 4. Scaled Dot-Product Attention
#### Deriving $Q$, $K$, and $V$ from $X$

仍然把每个 token 的向量表示放在矩阵的一行。先考虑 **两个 token、一个注意力头**：

$$
X = \begin{bmatrix} x_1\\ x_2 \end{bmatrix} \quad\text{形状为 }(2,4)
$$

通过三个不同的权重矩阵，得到三组向量：

$$
Q=XW^Q,\qquad K=XW^K,\qquad V=XW^V
$$

假设每个投影的输出维度都是 2，那么：

```
X       WQ        Q
(2, 4) × (4, 2) = (2, 2)

X       WK        K
(2, 4) × (4, 2) = (2, 2)

X       WV        V
(2, 4) × (4, 2) = (2, 2)
```

以 $Q$ 为例，它的第一行是 $q_1=x_1W^Q$，第二行是 $q_2=x_2W^Q$。每个位置都使用同一个 $W^Q$，但因为输入向量不同，得到的 $q_1$ 和 $q_2$ 通常不同。

先给 $Q$、$K$、$V$ 一个工作上的理解：

- $q_i$：位置 $i$ 用来和其他位置比较的 **查询向量**。
- $k_j$：位置 $j$ 用来接受比较的 **键向量**。
- $v_j$：位置 $j$ 提供给其他位置聚合的 **值向量**。

这只是帮助理解的角色划分；它们都是从向量通过可学习的线性变换算出来的。

#### $QK^\mathsf{T}$: Scoring Positions

论文第 3.2.1 节给出的公式是：

$$
\operatorname{Attention}(Q,K,V) = \operatorname{softmax}\left(\frac{QK^\mathsf{T}}{\sqrt{d_k}}\right)V
$$

我们先看中间的矩阵乘法：

$$
QK^\mathsf{T} = \begin{bmatrix} q_1\\ q_2 \end{bmatrix} \begin{bmatrix} k_1^\mathsf{T} & k_2^\mathsf{T} \end{bmatrix} = \begin{bmatrix} q_1\cdot k_1 & q_1\cdot k_2\\ q_2\cdot k_1 & q_2\cdot k_2 \end{bmatrix}
$$

形状变化为：

```
Q       Kᵀ        分数矩阵
(2, 2) × (2, 2) = (2, 2)
```

这个 $2\times2$ 矩阵的含义很重要：

- **第 $i$ 行**：位置 $i$ 作为查询位置。
- **第 $j$ 列**：位置 $j$ 作为被查询的位置。
- 元素 $q_i\cdot k_j$：位置 $i$ 的查询与位置 $j$ 的键之间的匹配分数。

因此，**第 1 行同时包含了位置 1 对位置 1、位置 2 的分数**。接下来，这些分数会被转成权重，用来从两个位置取信息。如果有 $n$ 个 token，那么自注意力的分数矩阵形状通常是 $(n,n)$。

#### What Does Softmax Do?

softmax 把一组实数变成一组非负、总和为 1 的权重：

$$
\operatorname{softmax}(s)_j = \frac{e^{s_j}}{\sum_k e^{s_k}}
$$

在这里，它对分数矩阵**逐行**计算。每一行得到一个分布，表示当前查询位置从各个位置分别取多少比例的信息。

举个例子。假设位置 1 的两个分数经过缩放后恰好是：

$$
[\ln 3,\ 0]
$$

因为 $e^{\ln 3}=3$，$e^0=1$，所以：

$$
\operatorname{softmax}([\ln 3,0]) = \left[\frac{3}{4},\frac{1}{4}\right] = [0.75,0.25]
$$

这表示：在这个注意力头里，位置 1 将以 0.75 和 0.25 的权重，分别聚合位置 1 和位置 2 的值向量。

**为什么除以 $\sqrt{d_k}$？** 当向量维度 $d_k$ 较大时，点积的数值可能变得较大，使 softmax 输出过于集中，训练时梯度可能很小。论文用这个缩放因子来缓解这一问题。

#### Multiplying by $V$: Bringing Other Positions into the Output

设位置 1 算出的权重是刚才的 $[0.75,0.25]$，并假设：

$$
v_1=[2,0],\qquad v_2=[0,4]
$$

那么位置 1 的注意力输出就是：

$$
\begin{aligned} z_1 &=0.75v_1+0.25v_2\\ &=0.75[2,0]+0.25[0,4]\\ &=[1.5,1] \end{aligned}
$$

看最后一维：$v_1$ 的第二维是 0，但输出 $z_1$ 的第二维是 1，因为它加入了 **位置 2 的 $v_2$**。

这就是“位置 1 看到了位置 2”的具体含义：**位置 1 的输出包含了由位置 2 的输入变换得到的信息。** 这里的“看到”不是说它读取了原始 token，而是通过加权和接收了其他位置的值向量。

对所有位置一起计算时，设 softmax 后的权重矩阵为 $A$：

$$
Z=AV
$$

```
A       V         Z
(2, 2) × (2, 2) = (2, 2)
```

其中输出矩阵 $Z$ 的第 $i$ 行为：

$$
z_i=\sum_j A_{ij}v_j
$$

这行公式就是跨位置混合的核心。注意，这里得到的是**单个注意力头的输出**。

#### Why Is It Designed This Way?

可以把整个计算看成三个连续的问题：

1. **比较**：用 $q_i\cdot k_j$ 衡量当前位置 $i$ 与候选位置 $j$ 的匹配程度。
2. **分配权重**：用 softmax 把这些分数变成一组权重。
3. **聚合信息**：用权重对各位置的 $v_j$ 求加权和。

$W^Q$、$W^K$、$W^V$ 在训练中共同学习，使模型能够形成对任务有用的比较方式和信息表示。

### 5. Combining Heads Back into the Model Dimension

原论文的基础模型有 8 个注意力头，模型维度 $d_{\text{model}}=512$。每个头的键、查询和值维度都是 64。容易误解的一点是：**多头不是把输入的 512 维切成 8 份，每个头只看其中 64 维。** 每个头都会读取完整的输入矩阵，再通过自己的投影矩阵变换到 64 维。

假设序列有 \(n=3\) 个位置：

```
输入 X                                      (3, 512)

头 1：X × W₁Q、X × W₁K、X × W₁V → 注意力输出   (3, 64)
头 2：X × W₂Q、X × W₂K、X × W₂V → 注意力输出   (3, 64)
...
头 8：X × W₈Q、X × W₈K、X × W₈V → 注意力输出   (3, 64)

拼接 8 个头的输出，沿特征维拼接               (3, 512)
乘输出投影 Wᴼ                               (512, 512)
最终输出                                    (3, 512)
```

以一个头为例，$W_1^Q$ 的形状是 $(512,64)$，所以：

$$
XW_1^Q:\quad(3,512)(512,64)=(3,64)
$$

这个头内部的分数矩阵是 $(3,3)$，输出则是 $(3,64)$。8 个头的输出在**列方向**拼接：

$$
(3,64)\oplus\cdots\oplus(3,64)=(3,512)
$$

最后再乘 $W^O$，仍得到 $(3,512)$。因此，注意力头内部会暂时改变特征维度；拼接和输出投影把它变回模型维度，方便后续的残差连接。原论文的多头公式和维度设置见第 3.2.2 节。

多头的作用是让不同的头学习不同的投影和注意力模式。它们都处理同一批位置，但每个头可以形成不同的 $Q,K,V$ 表示和位置权重。现代大语言模型仍常使用多头注意力，不过不少模型采用 **GQA**：查询头数量多于键和值头数量，多个查询头共享键和值头，以降低推理时 KV 缓存的开销。具体模型的配置会不同。

### 6. Information Flow Through an Encoder Block

设输入 $X\in\mathbb{R}^{n\times512}$。多头注意力的输出也是 $n\times512$，因此可以与输入逐元素相加：

$$
H=\operatorname{LayerNorm}\bigl(X+\operatorname{MHA}(X)\bigr)
$$

这里的残差加法让每个位置保留原有表示，同时加入注意力计算出的信息。LayerNorm 对**每个位置自己的 512 个特征**做归一化；它不会把不同位置混在一起，所以矩阵形状仍是 $n\times512$。

接下来是前馈网络 FFN。对 $H$ 的每一行使用同一组权重：

$$
\operatorname{FFN}(H) = \operatorname{ReLU}(HW_1+b_1)W_2+b_2
$$

论文中，$W_1$ 把特征维从 512 扩到 2048，$W_2$ 再投影回 512：

```
H                        (n, 512)
H × W₁, W₁:(512,2048)    (n, 2048)
ReLU                     (n, 2048)
× W₂, W₂:(2048,512)      (n, 512)
```


> **ReLU 将负数变成 0，非负数保持不变：**
> $$
> \operatorname{ReLU}(a)=\max(0,a)
> $$
> 例如：$[-2,3,-1,4]\rightarrow[0,3,0,4]$。它逐元素计算，**不改变形状，也没有可训练参数**。
>
>在 FFN 中：**它的核心作用是引入非线性。** 如果没有 ReLU，两次线性变换（含偏置）可以合并成一次：
> $$
> (hW_1+b_1)W_2+b_2=hW+b
> $$
> 加入 ReLU 后，不同输入会激活不同的中间通道，使 FFN 能表达更复杂的变换。整个过程对每个 token 独立进行，**不直接混合不同 token 的信息**。

最后再做一次残差相加和 LayerNorm：

$$
Y=\operatorname{LayerNorm}\bigl(H+\operatorname{FFN}(H)\bigr)
$$

因此整个 Encoder Block 的形状流是：

```
X (n,512)
  → 多头自注意力 (n,512)
  → 残差 + LayerNorm (n,512)
  → FFN: 512 → 2048 → 512 (n,512)
  → 残差 + LayerNorm
  → Y (n,512)
```

这也能区分两个子层的信息流：**注意力会混合不同行，也就是不同 token 的信息；FFN 对每一行独立做特征变换，不直接混合 token。** 原论文把这种 Encoder Layer 堆叠 6 次。其结构和公式见论文第 3.1、3.3 节。

现代大语言模型保留了“注意力 + 前馈网络 + 残差”的基本层结构，但具体实现常不同：例如，很多 Decoder-only 模型会在子层**之前**做 RMSNorm（Pre-Norm），前馈网络也常用 SwiGLU 等激活结构。原论文这里是子层之后做 LayerNorm（Post-Norm），FFN 使用 ReLU。

### 7. Cross-Attention in the Encoder–Decoder

**这一步的核心：交叉注意力中，$Q$ 来自 Decoder，$K,V$ 来自 Encoder。**

原论文的 Decoder Block 比 Encoder Block 多一个交叉注意力子层，顺序如下；每个子层都有自己的残差连接和归一化。

```text
Decoder 的输入表示
      ↓
带遮罩的自注意力 + Add & Norm
      ↓
交叉注意力       + Add & Norm  ← Encoder 的最终输出
      ↓
FFN            + Add & Norm
      ↓
下一个 Decoder Block
```

#### Two Matrices Can Have Different Numbers of Rows

假设：

- Encoder 处理了 5 个源序列 token，最终输出记为 $E$，形状为 $(5,512)$。
- Decoder 当前处理 3 个目标侧位置，经过第一个子层后得到 $U$，形状为 $(3,512)$。

这里的 5 和 3 是教学示例。你可以把它想成：用目标侧的 3 个位置，分别查询源序列的 5 个位置。交叉注意力允许源序列和目标序列长度不同。

先看一个头，沿用每头 64 维的设置：

| 矩阵 | 从哪里计算 | 形状 |
| --- | --- | --- |
| $Q$ | $UW^Q$ | $(3,64)$ |
| $K$ | $EW^K$ | $(5,64)$ |
| $V$ | $EW^V$ | $(5,64)$ |

这三个投影矩阵的形状都是 $(512,64)$。**自注意力与交叉注意力使用相同的注意力计算形式，区别在于投影前的输入来源。**

#### The Attention Matrix Is No Longer Square

由上面的形状直接相乘：

$$
QK^\mathsf{T}:\quad
\underbrace{(3,64)}_{Q}
\underbrace{(64,5)}_{K^\mathsf{T}}
=
\underbrace{(3,5)}_{\text{分数矩阵}}
$$

再缩放并逐行做 softmax：

$$
A=\operatorname{softmax}_{\text{逐行}}
\left(\frac{QK^\mathsf{T}}{\sqrt{64}}\right)
$$

因此，$A$ 有 3 行、5 列：

```text
                   Encoder 的位置
                  1   2   3   4   5
Decoder 的位置 1   ·   ·   ·   ·   ·
              2   ·   ·   ·   ·   ·
              3   ·   ·   ·   ·   ·
```

例如，$A_{2,4}$ 表示：**Decoder 的第 2 个位置，在这个头里聚合 Encoder 信息时，分给源序列第 4 个位置的权重。** 这由论文的注意力公式和输入来源直接推得。

#### Output Follows Query Positions

接下来乘以 $V$：

$$
Z=AV:\quad
\underbrace{(3,5)}_{A}
\underbrace{(5,64)}_{V}
=
\underbrace{(3,64)}_{Z}
$$

具体到第 2 行：

$$
z_2
=
A_{2,1}v_1
+
A_{2,2}v_2
+
A_{2,3}v_3
+
A_{2,4}v_4
+
A_{2,5}v_5
$$

虽然这里聚合了 **5 个源位置**的信息，但得到的是 **Decoder 第 2 个位置的一条新向量**。

所以，从矩阵乘法可以看出：

> **Attention 为每个查询生成一个输出向量。输出的行数由 $Q$ 的行数决定，单头输出的特征维度由 $V$ 的列数决定。**

把 8 个头的 $(3,64)$ 输出拼接，再经过输出投影，就得到 $(3,512)$。随后与 Decoder 侧的 $U$ 做残差相加，而不是与 Encoder 侧的 $E$ 相加。这与论文图 1 的连接方式一致。

### 8. Masked Self-Attention in the Decoder

#### Why Use a Causal Mask?

原论文的 Decoder 自注意力和 Encoder 自注意力一样，都是让一组位置之间互相计算注意力；区别是 Decoder 会遮住未来位置。对长度为 4 的 Decoder 输入，单头的 $Q,K,V$ 都是 $(4,64)$，分数矩阵是 $(4,4)$。

在 softmax **之前**，把不允许关注的位置分数设为负无穷：

$$
S_{ij} = \begin{cases} q_i\cdot k_j/\sqrt{64}, & j\le i\\ -\infty, & j>i \end{cases}
$$

这样 softmax 后，被遮住的位置权重恰好为 0：

```
查询位置       可关注的键位置
第 1 个位置    1
第 2 个位置    1, 2
第 3 个位置    1, 2, 3
第 4 个位置    1, 2, 3, 4
```

这里行是查询位置，列是被查询位置。比如第 3 行只能读取前 3 个位置；该行可用权重仍然合计为 1。Decoder 的第 3 个位置输出因此不会含有第 4 个位置的信息。

训练时，Decoder 输入相对目标序列右移一位，使每个位置根据已提供的前缀预测下一个 token。因果遮罩保证训练时不会“偷看”尚未生成的未来 token。原论文还说明，Decoder 的自注意力使用遮罩，而 Encoder-Decoder 注意力的键和值来自 Encoder 输出。

现代的 GPT 类 Decoder-only 模型沿用因果自注意力，因此生成时每个位置只能使用当前及之前的 token。它们通常没有原论文那种独立的 Encoder 和 Encoder-Decoder 交叉注意力层；这也是架构上的一个重要区别。

### 9. Worked Example

设当前前缀是 4 个 token：$[t_1,t_2,t_3,t_4]$。下面用原论文的 $d_{\text{model}}=512$、8 个头、每头 64 维来演示；词表大小记为 $V$。先看 Decoder 如何用这 4 个 token 预测 $t_5$。

#### Processing the Four Existing Tokens

输入表示矩阵有 4 行，每行对应一个 token：

$$
X\in\mathbb{R}^{4\times512}
$$

对单个注意力头，投影后：

```
Q、K、V：各为 (4, 64)
QKᵀ：      (4, 4)
注意力权重 A：(4, 4)
AV：       (4, 64)
```

$A$ 中每一行对应一个查询位置，每一列对应一个可读取的位置。因果遮罩会屏蔽未来位置：

```
查询位置       可读取的位置
t₁             t₁
t₂             t₁、t₂
t₃             t₁、t₂、t₃
t₄             t₁、t₂、t₃、t₄
```

8 个头的输出拼接后是 $(4,512)$，再经过输出投影仍是 $(4,512)$。FFN 会把特征维暂时扩到 2048，再投影回 512：

```
多头注意力输出      (4, 512)
FFN 第一层          (4, 2048)
FFN 第二层          (4, 512)
```

经过所有 Decoder Blocks 后，隐藏状态仍是：

$$
H\in\mathbb{R}^{4\times512}
$$

#### Predicting the Fifth Token from Row Four

词表投影把每个位置的隐藏状态变成词表分数：

$$
\text{logits}=HW_{\text{vocab}} \qquad (4,512)(512,V)=(4,V)
$$

这 4 行分别是基于不同长度前缀产生的预测。我们要续写**完整的 4-token 前缀**，所以取第 4 行：

$$
\text{logits}_{4}\in\mathbb{R}^{1\times V}
$$

对这一行沿词表维度做 softmax，得到每个候选 token 的概率，再按生成策略选出 $t_5$。**此时 $t_5$ 还没有作为输入送进模型；它是从概率分布中选出来的。**

#### How the KV Cache Works After Selecting $t_5$

选出 $t_5$ 后，才把它追加到前缀。它的 embedding 形状是 $(1,512)$。

在每一层、每个头中，旧的 K、V 已缓存，形状各为 $(4,64)$。新 token 产生：

```
Q_new、K_new、V_new：各为 (1, 64)
```

把新 K、V 追加进缓存后，各自变成 $(5,64)$。新位置的查询只需与 5 个位置的键计算分数：

$$
Q_{\text{new}}K_{\text{cache}}^\mathsf{T}: \quad(1,64)(64,5)=(1,5)
$$

乘上缓存的 V 后，新位置的注意力输出为 $(1,64)$。8 个头拼接并投影回 $(1,512)$，经过 FFN 后仍为 $(1,512)$，最终得到 $(1,V)$ 的 logits，用来预测 $t_6$。

所以，**预测 $t_5$ 时取的是前缀计算结果的最后一行；选出 $t_5$ 后，KV cache 让下一步只处理新 token 的一行，同时让它读取全部 5 个位置的信息。** 原论文的 Decoder 遮罩和右移目标设计见第 3.1、3.2 节；这里的逐 token 缓存是自回归推理中的计算复用。
