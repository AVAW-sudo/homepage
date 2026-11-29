import type { Text } from "./lib/i18n";

// Site-wide settings. Empty links are hidden.
export const SITE = {
  title: "Jing Wang",
  titleZh: "王婧",
  description: "Jing Wang (王婧) — PhD student at Peking University working on algorithm–system co-design for agentic reinforcement learning: environments, rewards and rollout infrastructure.",
  author: "Jing Wang",
  locale: "en",
  email: "jingw@stu.pku.edu.cn",
  links: {
    github: "",          // e.g. "https://github.com/<you>"
    scholar: "",         // Google Scholar profile
    lab: "https://www.wict.pku.edu.cn/",
    advisor: "https://www.icst.pku.edu.cn/zhaodongyan/",
    videogymProject: "", // public VideoGym project page, once deployed
    videogymCode: "",    // public VideoGym code, once released
  },
};

export const NAV: { label: Text; href: string }[] = [
  { label: { en: "About", zh: "关于" }, href: "about/" },
  { label: "VideoGym", href: "posts/videogym/" },
  { label: { en: "Writing", zh: "文章" }, href: "posts/" },
];
