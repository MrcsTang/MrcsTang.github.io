export type Author = {
  name: string;
  highlight?: boolean;
  equalContribution?: boolean;
  corresponding?: boolean;
};

export type Publication = {
  title: string;
  authors: Author[];
  venue: string;
  status: string;
  kind: "publication" | "manuscript";
  summary: string;
  figure: { src: string; width: number; height: number; alt: string };
  paperLink?: { label: "PDF" | "Publisher"; href: string };
  codeUrl?: string;
};

export const publications: Publication[] = [
  {
    title: "CoDeR: Local Constraint-Compatible Retrieval Beyond Semantic Similarity",
    authors: [
      { name: "Xingkun Yin" },
      { name: "Xuebin Tang", highlight: true },
      { name: "Hongyang Du", corresponding: true },
    ],
    venue: "AAAI 2027",
    status: "Accepted",
    kind: "publication",
    summary: "CoDeR separates topical relevance from constraint compatibility so documents that violate explicit requirements, such as negation or exclusion, rank lower even when they closely match the query topic.",
    figure: {
      src: "/assets/publications/coder.webp",
      width: 864,
      height: 712,
      alt: "CoDeR framework for topical retrieval and constraint-based scoring",
    },
    paperLink: { label: "PDF", href: "https://arxiv.org/pdf/2606.13204" },
  },
  {
    title:
      "Aligning Routing With Service Intent in Logical Networks: A QoS-Driven Graph Attention Reinforcement Learning Framework",
    authors: [
      { name: "Xiaolong Cui" },
      { name: "Xuebin Tang", highlight: true },
      { name: "Yuchen Wang" },
      { name: "Xinyi Xu" },
      { name: "Xiying Fan" },
      { name: "Wei Huangfu", corresponding: true },
    ],
    venue: "IEEE TNSM",
    status: "Published",
    kind: "publication",
    summary: "QGARL guides graph attention with each service’s quality-of-service objective, enabling a reinforcement learning agent to adapt routing to different service intents in logical networks.",
    figure: {
      src: "/assets/publications/qgarl.webp",
      width: 896,
      height: 804,
      alt: "QGARL framework for service-intent-aware routing",
    },
    paperLink: { label: "Publisher", href: "https://ieeexplore.ieee.org/document/11683539/" },
  },
  {
    title: "Carnator: Fast Text-to-Video Generation with Generation-Native Compatibility-Guided Cross-Request Reuse",
    authors: [
      { name: "Xingkun Yin" },
      { name: "Xuebin Tang", highlight: true },
      { name: "Mingkun Xu" },
      { name: "Hongyang Du", corresponding: true },
    ],
    venue: "ICLR 2027",
    status: "Under Review",
    kind: "manuscript",
    summary: "Carnator probes early diffusion states to decide whether and how much of an earlier generation’s latent trajectory and sparse attention pattern can be reused for a new text-to-video request.",
    figure: {
      src: "/assets/publications/carnator.webp",
      width: 1800,
      height: 538,
      alt: "Carnator workflow for probing compatibility and reusing computation across requests",
    },
    paperLink: { label: "PDF", href: "https://arxiv.org/pdf/2609.32420" },
  },
  {
    title: "GRACE: Graph-Aware Routing Along with Compression for End-to-End Optimization",
    authors: [
      { name: "Xuebin Tang", highlight: true, equalContribution: true },
      { name: "Xiaolong Cui", equalContribution: true, corresponding: true },
      { name: "Zixu Wang" },
      { name: "Zhenghao Xu" },
      { name: "Wei Huangfu", corresponding: true },
    ],
    venue: "IEEE TNSM",
    status: "Major Revision Resubmitted",
    kind: "manuscript",
    summary: "GRACE jointly selects routes and in-network compression points to minimize end-to-end latency in backbone networks, accounting for how each compression decision changes downstream traffic load.",
    figure: {
      src: "/assets/publications/grace.webp",
      width: 902,
      height: 350,
      alt: "GRACE framework for joint routing and in-network compression",
    },
  },
  {
    title: "JANUS: Reciprocal Dual-Phase Learning for LLM Empowered Cloud-Edge Intelligence",
    authors: [
      { name: "Xuebin Tang", highlight: true, equalContribution: true },
      { name: "Nicholas Y. Liu", equalContribution: true },
      { name: "Victor H. Chen", corresponding: true },
      { name: "Zelin Li" },
      { name: "Hong Yan", corresponding: true },
    ],
    venue: "IEEE TMC",
    status: "Under Review",
    kind: "manuscript",
    summary: "JANUS transfers task knowledge in both directions between cloud and edge language models, then uses interleaved reconstruction at inference time to strengthen models on resource-constrained devices.",
    figure: {
      src: "/assets/publications/janus.webp",
      width: 1712,
      height: 680,
      alt: "JANUS framework for cloud-edge knowledge transfer and inference",
    },
  },
  {
    title: "From Commitments to Execution: Economic Governance in Collaborative Learning of Large Models",
    authors: [
      { name: "Yaojin Ma" },
      { name: "Junwei Jian" },
      { name: "Xuebin Tang", highlight: true },
      { name: "Huiming Chen" },
      { name: "Hong Yan" },
    ],
    venue: "The Web Conference 2027",
    status: "Under Review",
    kind: "manuscript",
    summary: "This work models cloud-edge collaborative learning as a contract between a cloud platform and edge clients. Its ODRC policy sets a floor for formal protections and offers additional rewards when the value of continued cooperation makes those rewards self-enforcing.",
    figure: {
      src: "/assets/publications/odrc.webp",
      width: 1794,
      height: 1008,
      alt: "ODRC framework for protecting client investments and applying conditional rewards in federated learning",
    },
  },
];

export const authorNotes = "* Equal contribution. † Corresponding author.";
