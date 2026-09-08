export const SITE_KEYWORDS = [
  "记了么",
  "小记",
  "小记 AI",
  "小记 Agent",
  "AI 生活助手",
  "AI 个人助手",
  "生活记录 Agent",
  "个人生活 Agent",
  "智能生活记录",
  "生活管理平台",
  "一站式生活管理",
  "可插拔子 App",
  "可插拔生活应用",
  "模块化生活管理",
  "个性化生活工具",
  "按需开启功能",
  "AI 记录",
  "AI 对话记录",
  "自然语言记录",
  "手动记录",
  "AI 记账",
  "手动记账",
  "预算管理",
  "多账本",
  "日记",
  "心情记录",
  "情绪记录",
  "日程管理",
  "待办清单",
  "习惯打卡",
  "目标管理",
  "自定义记录",
  "睡眠记录",
  "运动记录",
  "健康记录",
  "档案管理",
  "宠物档案",
  "植物档案",
  "资产管理",
  "个人资产",
  "人际关系管理",
  "联系人档案",
  "备忘录",
  "笔记",
]

export type SubAppStatus = "已经支持" | "持续完善" | "逐步开放"

export type SubAppDefinition = {
  description: string
  examples: string[]
  id:
    | "accounting"
    | "diary"
    | "mood"
    | "schedule"
    | "todo"
    | "habit"
    | "goals"
    | "records"
    | "archives"
    | "assets"
    | "relationships"
    | "memo"
    | "notes"
    | "essay"
  name: string
  status: SubAppStatus
}

export const SUB_APPS: SubAppDefinition[] = [
  {
    id: "accounting",
    name: "记账",
    description: "记录收入与支出，管理账本、预算和共同记账。",
    examples: ["AI 记账", "手动记账", "预算管理", "多账本"],
    status: "已经支持",
  },
  {
    id: "diary",
    name: "日记",
    description: "把一天的经历、感受和想留下的片段写成日记。",
    examples: ["生活日记", "每日记录", "回忆整理"],
    status: "逐步开放",
  },
  {
    id: "mood",
    name: "心情",
    description: "记录当下情绪、身体感受和状态变化。",
    examples: ["心情记录", "情绪记录", "状态回顾"],
    status: "逐步开放",
  },
  {
    id: "schedule",
    name: "日程",
    description: "安排会议、约会、纪念日和其他重要时刻。",
    examples: ["日程管理", "事件记录", "日历提醒"],
    status: "逐步开放",
  },
  {
    id: "todo",
    name: "待办",
    description: "收好需要完成的事情、截止时间和提醒。",
    examples: ["待办清单", "任务管理", "事项提醒"],
    status: "逐步开放",
  },
  {
    id: "habit",
    name: "打卡",
    description: "创建习惯项目，记录完成历史和连续坚持。",
    examples: ["习惯打卡", "每日打卡", "打卡统计"],
    status: "持续完善",
  },
  {
    id: "goals",
    name: "目标",
    description: "拆解长期目标，跟踪进度、里程碑和关联习惯。",
    examples: ["目标管理", "进度追踪", "目标复盘"],
    status: "持续完善",
  },
  {
    id: "records",
    name: "记录",
    description: "创建自己需要的记录项目，每张卡片都有独立详情。",
    examples: ["睡眠记录", "健身记录", "喝水记录", "用药记录"],
    status: "逐步开放",
  },
  {
    id: "archives",
    name: "档案",
    description: "为重要生命和事物建立可以长期维护的档案。",
    examples: ["宠物档案", "猫咪档案", "植物档案", "成长档案"],
    status: "逐步开放",
  },
  {
    id: "assets",
    name: "资产",
    description: "整理个人和家庭拥有的资产、设备与重要物品。",
    examples: ["房产记录", "车辆资产", "数码设备", "收藏品"],
    status: "逐步开放",
  },
  {
    id: "relationships",
    name: "人际",
    description: "保存重要人物、关系信息、日期和相处记录。",
    examples: ["家人", "朋友", "同事", "客户"],
    status: "逐步开放",
  },
  {
    id: "memo",
    name: "备忘",
    description: "快速留下稍后需要处理、回看或提醒自己的事情。",
    examples: ["快速备忘", "重要事项", "临时提醒"],
    status: "逐步开放",
  },
  {
    id: "notes",
    name: "笔记",
    description: "整理资料、知识和需要长期保存的信息。",
    examples: ["学习笔记", "阅读笔记", "资料整理"],
    status: "逐步开放",
  },
  {
    id: "essay",
    name: "随笔",
    description: "接住灵感、想法和不需要固定格式的文字。",
    examples: ["灵感记录", "碎片想法", "生活随笔"],
    status: "逐步开放",
  },
]

export const AGENT_FEATURES = [
  "连接用户按需开启的生活子 App",
  "通过自然语言理解记录意图",
  "支持 AI 对话记录与手动操作",
  "只读取和操作用户已经开启的子 App",
  "查询、整理并回顾已有生活数据",
]

export const PRODUCT_FAQS = [
  {
    question: "记了么是什么？",
    answer:
      "记了么是由小记 Agent 和多个可插拔生活子 App 组成的生活记录平台。你可以按需使用记账、日记、心情、日程、待办、打卡、目标、记录、档案、资产、人际和备忘等功能。",
  },
  {
    question: "小记 AI 能做什么？",
    answer:
      "小记是连接各个生活子 App 的 Agent。它根据自然语言理解你要做什么，并在你已经开启的子 App 中帮助记录、查询、更新和回顾数据。",
  },
  {
    question: "什么是可插拔生活子 App？",
    answer:
      "每个人需要的生活工具都不同。你可以在设置中打开需要的子 App、关闭不需要的功能，让自己的工作台和小记 Agent 保持简单。",
  },
  {
    question: "关闭子 App 后，小记还会读取它吗？",
    answer:
      "不会。小记只读取和操作你已经开启的子 App；关闭的子 App 不进入小记 Agent 的可用范围。",
  },
  {
    question: "必须通过 AI 才能记录吗？",
    answer:
      "不需要。你既可以直接告诉小记，也可以手动进入对应子 App 创建、查看和修改内容。AI 与手动操作同时支持。",
  },
  {
    question: "“记录”里可以添加什么？",
    answer:
      "你可以添加睡眠记录、健身记录、喝水记录、体重记录、身体状态或用药记录，也可以按照自己的需要继续创建其他记录项目。",
  },
  {
    question: "“档案”里可以保存什么？",
    answer:
      "档案适合长期维护重要生命和事物的信息，例如小猫、小狗、小兔子和植物。每个档案以卡片呈现，并拥有自己的详情。",
  },
  {
    question: "记了么目前已经支持哪些能力？",
    answer:
      "当前已经支持收入与支出、多账本、预算和共同记账，小记也能协助查询账目、为已有项目打卡和更新目标进度。更多子 App 会逐步开放。",
  },
]
