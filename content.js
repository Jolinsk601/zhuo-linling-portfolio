/* Projects and articles for the single-page site.
   Edit this file when the lists grow. The page renders it; there is no CMS.
   Strings below are copied from this site. Anything unknown is the placeholder 「待补充」.
   The AIGC entry reuses the former on-site job block (removed from the public page
   in be7be63). Metrics that were not written inside that block are not copied here.
*/
(function () {
  var placeholder = "待补充";

  window.SITE_CONTENT = {
    filters: ["商业项目", "独立产品", "创意实验"],
    projects: [
      {
        id: "career-os",
        name: "职引 Career OS",
        kicker: "基于 LLM Agent 的职业成长系统 · MVP",
        summary: "面向职业发展与成长场景，将目标分析、职业方向推荐、岗位能力 Gap 分析、成长路径规划与任务反馈连接成可持续提升的 Agent 闭环。",
        status: "MVP · 进行中",
        date: "2026.07–至今",
        tags: ["Next.js", "TypeScript", "LLM Agent", "DeepSeek API"],
        category: "独立产品",
        href: "https://career-ai-os.onrender.com",
        detail: {
          background: placeholder,
          pain: placeholder,
          solution: "面向职业发展与成长场景，将目标分析、职业方向推荐、岗位能力 Gap 分析、成长路径规划与任务反馈连接成可持续提升的 Agent 闭环。",
          features: ["目标分析", "职业方向推荐", "岗位能力 Gap 分析", "成长路径规划", "任务反馈"],
          design: placeholder,
          architecture: placeholder,
          validation: placeholder,
          contribution: placeholder,
          retro: placeholder
        }
      },
      {
        id: "aigc-gifts",
        name: "AIGC 虚拟礼物生成中台",
        kicker: "AIGC 虚拟内容生产平台建设与业务落地",
        summary: "负责 AIGC 能力在虚拟礼物生产场景的产品化落地，推进内容生产中台一期上线验收与二期功能迭代，围绕短动画、长动画等多类型虚拟外显内容建立标准化生产能力。",
        status: "一期上线验收 / 二期功能迭代",
        date: "2025.09–2026.04",
        tags: ["AIGC", "虚拟礼物", "短动画", "长动画"],
        category: "商业项目",
        href: "",
        detail: {
          background: "负责 AIGC 能力在虚拟礼物生产场景的产品化落地，推进内容生产中台一期上线验收与二期功能迭代，围绕短动画、长动画等多类型虚拟外显内容建立标准化生产能力。",
          pain: placeholder,
          solution: placeholder,
          features: [
            "AI 工作流设计：梳理 AIGC 生产流程与业务需求，沉淀 Prompt 模板、生成规范与质量标准。",
            "平台体验优化：收集内部使用反馈并评估问题优先级，持续提升生成质量与产品可用率。",
            "AI 能力平台迭代：推动长动画、虚拟勋章、座驾等外显能力接入，以统一参数模板降低业务使用门槛。",
            "规模化推广：通过培训、使用手册与反馈闭环推动平台在公司内部 100+ 用户规模化使用。"
          ],
          design: placeholder,
          architecture: placeholder,
          validation: "通过培训、使用手册与反馈闭环推动平台在公司内部 100+ 用户规模化使用。",
          contribution: placeholder,
          retro: placeholder
        }
      },
      {
        id: "friend-manual",
        name: "朋友说明书",
        kicker: "AI 人格洞察与个性化内容生成 · MVP",
        summary: "把开放式问答转化为人格标签、行为模式和价值特征，再生成个性化身份卡与关系说明书，用“自我画像 → 好友反馈 → 关系理解”的互动机制探索 AI 与社交理解。",
        status: "MVP · 进行中",
        date: "2026.06–至今",
        tags: ["Next.js", "TypeScript", "AI Persona", "Content System"],
        category: "独立产品",
        href: "https://friend-manual-demo.onrender.com",
        detail: {
          background: placeholder,
          pain: placeholder,
          solution: "把开放式问答转化为人格标签、行为模式和价值特征，再生成个性化身份卡与关系说明书，用“自我画像 → 好友反馈 → 关系理解”的互动机制探索 AI 与社交理解。",
          features: ["人格标签", "行为模式", "价值特征", "个性化身份卡", "关系说明书"],
          design: placeholder,
          architecture: placeholder,
          validation: placeholder,
          contribution: placeholder,
          retro: placeholder
        }
      }
    ],
    articles: [
      {
        id: "article-placeholder",
        placeholder: true,
        category: placeholder,
        cover: "",
        title: placeholder,
        summary: placeholder,
        date: placeholder,
        tags: [placeholder],
        wechatUrl: ""
      }
    ]
  };
})();
