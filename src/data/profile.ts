// Everything on the About page comes from here (source: CV, Nov 2026).

export const profile = {
  name: "Jing Wang",
  nameZh: "王婧",
  role: "PhD student · Computer Science",
  affiliation: "Wangxuan Institute of Computer Technology, Peking University",
  advisor: "Prof. Dongyan Zhao",
  location: "Beijing",
  tagline: "Algorithm–system co-design for agentic RL",
  bio: [
    "I am a third-year direct-PhD student at the Wangxuan Institute of Computer Technology, Peking University, advised by Prof. Dongyan Zhao.",
    "I work on algorithm–system co-design for **agentic reinforcement learning**. My starting point is the supply side of the training signal: the **task distribution**, the **reward** and the **environment** should be optimized online and scaled with the policy, not fixed before training starts.",
    "In practice that means building environments that re-allocate and generate their own tasks (**VideoGym**), reward mechanisms that evolve as the policy finds new failure modes (**AutoCredit**), and the asynchronous rollout infrastructure that both depend on.",
  ],
};

export const interests = [
  {
    key: "Algorithms",
    items: ["Policy optimization for long-horizon agentic RL", "Credit assignment across turns, frames and regions"],
  },
  {
    key: "Environments",
    items: ["Environment design and scaling", "Agent harnesses and verifiable rewards", "Reward-hacking defenses", "Co-evolution of environment and policy"],
  },
  {
    key: "Infrastructure",
    items: ["Asynchronous RL rollout", "Off-policy staleness control", "Train–inference consistency"],
  },
];

export const experience = [
  {
    org: "ByteDance",
    role: "Multimodal Algorithm Research Intern",
    project: "VideoGym",
    dates: "2025.11 – 2026.10",
    summary:
      "Environment scaling for long-horizon agentic RL. Built an adaptive RL environment for memory-augmented video agents: an EXP3-style bandit re-allocates rollouts across 8 (question type × raw/aug) arms, a TaskGenerator–Verifier pipeline synthesizes video-grounded tasks, and a multi-turn asynchronous VLM rollout harness on slime decouples retrieval from training.",
    result: "Five-benchmark accuracy 60.4% → 64.8% over fixed-distribution RL; graph-heavy +10.5 pp, visual-heavy +7.5 pp; ~3.3× original-question efficiency.",
    href: "posts/videogym/",
  },
  {
    org: "Shopee (Intelligence)",
    role: "Video-Generation RL Post-Training",
    project: "AutoCredit",
    dates: "2026.05 – 2026.10",
    summary:
      "Credit assignment and reward hacking in RL for video generation. An Auto Credit Assignment Agent turns prompt constraints into checking programs, maps violations to spatio-temporal local reward fields for the RL inner loop, and updates its verifier when independent review finds high-scoring failures.",
    result: "",
    href: "",
  },
];

export type Pub = {
  title: string;
  authors: string[];
  venue: string;
  status: "accepted" | "review" | "preprint";
  year: number;
  links: { label: string; href: string }[];
  note?: string;
};

export const publications: Pub[] = [
  {
    title: "VideoGym: An Adaptive RL Environment for Long-Video Agents",
    authors: ["Jing Wang", "Yi Ke Yun", "Yifeng Yao", "Huishuai Zhang", "Dongyan Zhao", "Tao Wang"],
    venue: "Under review",
    status: "review",
    year: 2026,
    links: [{ label: "Blog post", href: "posts/videogym/" }],
  },
  {
    title: "SAMPLE: Semantic Alignment through Temporal-Adaptive Multimodal Prompt Learning for Event-Based Open-Vocabulary Action Recognition",
    authors: ["Jing Wang", "Rui Zhao", "Ruiqin Xiong", "Xingtao Wang", "Xiaopeng Fan", "Tiejun Huang"],
    venue: "ICCV 2025",
    status: "accepted",
    year: 2025,
    links: [
      { label: "Paper", href: "https://openaccess.thecvf.com/content/ICCV2025/papers/Wang_SAMPLE_Semantic_Alignment_through_Temporal-Adaptive_Multimodal_Prompt_Learning_for_Event-Based_ICCV_2025_paper.pdf" },
    ],
  },
  {
    title: "K-frames: Scene-Driven Any-k Keyframe Selection for Long Video Understanding",
    authors: ["Yifeng Yao", "Yi Ke Yun", "Jing Wang", "Huishuai Zhang", "Dongyan Zhao", "et al."],
    venue: "Under review",
    status: "review",
    year: 2025,
    links: [{ label: "arXiv", href: "https://arxiv.org/abs/2510.13891" }],
  },
];

export const education = [
  { school: "Peking University", degree: "PhD (direct), Computer Science and Technology", detail: "Wangxuan Institute of Computer Technology · advisor Prof. Dongyan Zhao", dates: "2024.09 – present" },
  { school: "Chongqing University", degree: "B.Eng., Computer Science and Technology", detail: "GPA 91.8 / 100 · ranked 1 / 218", dates: "2020.09 – 2024.06" },
];

export const toolbox = [
  { key: "RL algorithms", items: ["PPO", "GRPO", "DAPO", "GSPO", "Off-policy correction (TIS)"] },
  { key: "Diffusion RL", items: ["Flow-GRPO", "DiffusionNFT", "DiffusionART"] },
  { key: "RL frameworks", items: ["slime", "verl", "Flow-Factory"] },
  { key: "Agent harness", items: ["Multi-turn rollout", "Tool calling", "Environment server ↔ trainer integration"] },
];

export const honors = [
  { year: "2024", text: "Outstanding Undergraduate Graduate of Chongqing" },
  { year: "2022", text: "National First Prize, China Undergraduate Mathematical Contest in Modeling (CUMCM)" },
  { year: "2022", text: "Finalist (top 2.5%), Mathematical Contest in Modeling (MCM/ICM)" },
  { year: "2021, 2022", text: "National Scholarship for undergraduates" },
];
