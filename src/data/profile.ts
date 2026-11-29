// Everything on the About page comes from here (source: CV, Nov 2026).
// Text fields are { en, zh } for the language toggle; a plain string reads the same in both.
import type { Bi, Text } from "../lib/i18n";

export const profile = {
  name: "Jing Wang",
  nameZh: "王婧",
  role: { en: "PhD student · Computer Science", zh: "博士生 · 计算机科学与技术" },
  affiliation: { en: "Wangxuan Institute of Computer Technology, Peking University", zh: "北京大学王选计算机研究所" },
  advisor: { en: "Prof. Dongyan Zhao", zh: "赵东岩教授" },
  location: { en: "Beijing", zh: "北京" },
  tagline: { en: "Algorithm–system co-design for agentic RL", zh: "面向 Agentic RL 的算法与系统协同设计" },
  bio: [
    {
      en: "I am a third-year direct-PhD student at the Wangxuan Institute of Computer Technology, Peking University, advised by Prof. Dongyan Zhao.",
      zh: "我是北京大学王选计算机研究所的直博三年级学生，导师是赵东岩教授。",
    },
    {
      en: "I work on algorithm–system co-design for **agentic reinforcement learning**. My starting point is the supply side of the training signal: the **task distribution**, the **reward** and the **environment** should be optimized online and scaled with the policy, not fixed before training starts.",
      zh: "我研究面向 **Agentic 强化学习**的算法与系统协同设计。我的出发点是训练信号的供给侧：**任务分布**、**奖励**和**环境**应该随策略一起在线优化、一起扩展，而不是在训练开始前就固定下来。",
    },
    {
      en: "In practice that means building environments that re-allocate and generate their own tasks (**VideoGym**), reward mechanisms that evolve as the policy finds new failure modes (**AutoCredit**), and the asynchronous rollout infrastructure that both depend on.",
      zh: "具体来说，就是构建能自己重新分配、自己生成任务的环境（**VideoGym**），能随策略暴露出新失败模式而演化的奖励机制（**AutoCredit**），以及两者共同依赖的异步 rollout 基础设施。",
    },
  ] as Bi[],
};

export const interests: { key: Text; items: Text[] }[] = [
  {
    key: { en: "Algorithms", zh: "算法" },
    items: [
      { en: "Policy optimization for long-horizon agentic RL", zh: "长程 Agentic RL 的策略优化" },
      { en: "Credit assignment across turns, frames and regions", zh: "跨轮次、帧与区域的信用分配" },
    ],
  },
  {
    key: { en: "Environments", zh: "环境" },
    items: [
      { en: "Environment design and scaling", zh: "环境设计与扩展" },
      { en: "Agent harnesses and verifiable rewards", zh: "Agent harness 与可验证奖励" },
      { en: "Reward-hacking defenses", zh: "防御 reward hacking" },
      { en: "Co-evolution of environment and policy", zh: "环境与策略的协同演化" },
    ],
  },
  {
    key: { en: "Infrastructure", zh: "基础设施" },
    items: [
      { en: "Asynchronous RL rollout", zh: "异步 RL rollout" },
      { en: "Off-policy staleness control", zh: "Off-policy 数据陈旧度控制" },
      { en: "Train–inference consistency", zh: "训练与推理一致性" },
    ],
  },
];

export const experience: { org: Text; role: Text; project: string; dates: string; summary: Text; result: Text; href: string }[] = [
  {
    org: { en: "ByteDance", zh: "字节跳动" },
    role: { en: "Multimodal Algorithm Research Intern", zh: "多模态算法研究实习生" },
    project: "VideoGym",
    dates: "2025.11 – 2026.10",
    summary: {
      en: "Environment scaling for long-horizon agentic RL. Built an adaptive RL environment for memory-augmented video agents: an EXP3-style bandit re-allocates rollouts across 8 (question type × raw/aug) arms, a TaskGenerator–Verifier pipeline synthesizes video-grounded tasks, and a multi-turn asynchronous VLM rollout harness on slime decouples retrieval from training.",
      zh: "面向长程 Agentic RL 的环境扩展。为带记忆的视频 Agent 构建了自适应 RL 环境：EXP3 式 bandit 在 8 个（题型 × 原始/生成）arm 之间重新分配 rollout，TaskGenerator–Verifier 流水线合成基于视频内容的题目，基于 slime 的多轮异步 VLM rollout harness 把检索与训练解耦。",
    },
    result: {
      en: "Five-benchmark accuracy 60.4% → 64.8% over fixed-distribution RL; graph-heavy +10.5 pp, visual-heavy +7.5 pp; ~3.3× original-question efficiency.",
      zh: "相比固定题目分布的 RL，五个基准的平均准确率从 60.4% 提升到 64.8%；graph-heavy 提升 10.5 pp，visual-heavy 提升 7.5 pp；原始问题的利用效率提高约 3.3 倍。",
    },
    href: "posts/videogym/",
  },
  {
    org: "Shopee (Intelligence)",
    role: { en: "Video-Generation RL Post-Training", zh: "视频生成 RL 后训练" },
    project: "AutoCredit",
    dates: "2026.05 – 2026.10",
    summary: {
      en: "Credit assignment and reward hacking in RL for video generation. An Auto Credit Assignment Agent turns prompt constraints into checking programs, maps violations to spatio-temporal local reward fields for the RL inner loop, and updates its verifier when independent review finds high-scoring failures.",
      zh: "研究视频生成 RL 中的信用分配与 reward hacking。Auto Credit Assignment Agent 把 prompt 中的约束转成检查程序，把违规之处映射为时空局部奖励场供 RL 内循环使用，并在独立评审发现高分失败样本时更新自己的 verifier。",
    },
    result: "",
    href: "",
  },
];

export type Pub = {
  title: string;
  authors: string[];
  venue: Text;
  status: "accepted" | "review" | "preprint";
  year: number;
  links: { label: Text; href: string }[];
  note?: string;
};

const underReview: Bi = { en: "Under review", zh: "审稿中" };

export const publications: Pub[] = [
  {
    title: "VideoGym: An Adaptive RL Environment for Long-Video Agents",
    authors: ["Jing Wang", "Yi Ke Yun", "Yifeng Yao", "Huishuai Zhang", "Dongyan Zhao", "Tao Wang"],
    venue: underReview,
    status: "review",
    year: 2026,
    links: [{ label: { en: "Blog post", zh: "博客文章" }, href: "posts/videogym/" }],
  },
  {
    title: "SAMPLE: Semantic Alignment through Temporal-Adaptive Multimodal Prompt Learning for Event-Based Open-Vocabulary Action Recognition",
    authors: ["Jing Wang", "Rui Zhao", "Ruiqin Xiong", "Xingtao Wang", "Xiaopeng Fan", "Tiejun Huang"],
    venue: "ICCV 2025",
    status: "accepted",
    year: 2025,
    links: [
      { label: { en: "Paper", zh: "论文" }, href: "https://openaccess.thecvf.com/content/ICCV2025/papers/Wang_SAMPLE_Semantic_Alignment_through_Temporal-Adaptive_Multimodal_Prompt_Learning_for_Event-Based_ICCV_2025_paper.pdf" },
    ],
  },
  {
    title: "K-frames: Scene-Driven Any-k Keyframe Selection for Long Video Understanding",
    authors: ["Yifeng Yao", "Yi Ke Yun", "Jing Wang", "Huishuai Zhang", "Dongyan Zhao", "et al."],
    venue: underReview,
    status: "review",
    year: 2025,
    links: [{ label: "arXiv", href: "https://arxiv.org/abs/2510.13891" }],
  },
];

export const education: { school: Text; degree: Text; detail: Text; dates: Text }[] = [
  {
    school: { en: "Peking University", zh: "北京大学" },
    degree: { en: "PhD (direct), Computer Science and Technology", zh: "直博，计算机科学与技术" },
    detail: { en: "Wangxuan Institute of Computer Technology · advisor Prof. Dongyan Zhao", zh: "王选计算机研究所 · 导师 赵东岩教授" },
    dates: { en: "2024.09 – present", zh: "2024.09 – 至今" },
  },
  {
    school: { en: "Chongqing University", zh: "重庆大学" },
    degree: { en: "B.Eng., Computer Science and Technology", zh: "工学学士，计算机科学与技术" },
    detail: { en: "GPA 91.8 / 100 · ranked 1 / 218", zh: "GPA 91.8 / 100 · 专业排名 1 / 218" },
    dates: "2020.09 – 2024.06",
  },
];

export const toolbox: { key: Text; items: Text[] }[] = [
  { key: { en: "RL algorithms", zh: "RL 算法" }, items: ["PPO", "GRPO", "DAPO", "GSPO", { en: "Off-policy correction (TIS)", zh: "Off-policy 修正（TIS）" }] },
  { key: { en: "Diffusion RL", zh: "扩散模型 RL" }, items: ["Flow-GRPO", "DiffusionNFT", "DiffusionART"] },
  { key: { en: "RL frameworks", zh: "RL 框架" }, items: ["slime", "verl", "Flow-Factory"] },
  {
    key: "Agent harness",
    items: [
      { en: "Multi-turn rollout", zh: "多轮 rollout" },
      { en: "Tool calling", zh: "工具调用" },
      { en: "Environment server ↔ trainer integration", zh: "环境服务 ↔ 训练框架对接" },
    ],
  },
];

export const honors: { year: string; text: Text }[] = [
  { year: "2024", text: { en: "Outstanding Undergraduate Graduate of Chongqing", zh: "重庆市优秀本科毕业生" } },
  { year: "2022", text: { en: "National First Prize, China Undergraduate Mathematical Contest in Modeling (CUMCM)", zh: "全国大学生数学建模竞赛 全国一等奖" } },
  { year: "2022", text: { en: "Finalist (top 2.5%), Mathematical Contest in Modeling (MCM/ICM)", zh: "美国大学生数学建模竞赛（MCM/ICM）Finalist（前 2.5%）" } },
  { year: "2021, 2022", text: { en: "National Scholarship for undergraduates", zh: "本科生国家奖学金" } },
];
