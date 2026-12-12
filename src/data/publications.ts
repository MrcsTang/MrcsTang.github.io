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
  year?: string;
  status?: string;
  kind: "publication" | "manuscript";
  links: { label: string; href: string }[];
};

export const publications: Publication[] = [
  {
    title: "CoDeR: Local Constraint-Compatible Retrieval Beyond Semantic Similarity",
    authors: [
      { name: "Xingkun Yin" },
      { name: "Xuebin Tang", highlight: true },
      { name: "Hongyang Du", corresponding: true },
    ],
    venue: "AAAI",
    year: "2027",
    kind: "publication",
    links: [{ label: "arXiv", href: "https://arxiv.org/abs/2606.13204" }],
  },
  {
    title:
      "Aligning Routing with Service Semantics in Logical Networks: A QoS-Driven Graph Attention Reinforcement Learning Framework",
    authors: [
      { name: "Xiaolong Cui" },
      { name: "Xuebin Tang", highlight: true },
      { name: "Yuchen Wang" },
      { name: "Xinyi Xu" },
      { name: "Xiying Fan" },
      { name: "Wei Huangfu", corresponding: true },
    ],
    venue: "IEEE TNSM",
    year: "2026",
    kind: "publication",
    links: [{ label: "DOI", href: "https://doi.org/10.1109/TNSM.2026.3731467" }],
  },
  {
    title: "Carnator: Fast Text-to-Video Generation with Generation-Native Compatibility-Guided Cross-Request Reuse",
    authors: [
      { name: "Xingkun Yin" },
      { name: "Xuebin Tang", highlight: true },
      { name: "Hongyang Du", corresponding: true },
    ],
    venue: "ICLR 2027",
    status: "Under Review",
    kind: "manuscript",
    links: [],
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
    links: [],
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
    links: [],
  },
];

export const authorNotes = "* Equal contribution. † Corresponding author.";
