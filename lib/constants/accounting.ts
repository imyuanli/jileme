import {
  Apple,
  Baby,
  BookOpen,
  BriefcaseBusiness,
  Car,
  Cat,
  Cherry,
  Cigarette,
  CircleDollarSign,
  Dumbbell,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HeartHandshake,
  Home,
  HousePlug,
  Laptop,
  Package,
  Palette,
  Plane,
  ReceiptText,
  Salad,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Stethoscope,
  Ticket,
  TrainFront,
  Utensils,
  WalletCards,
  Wrench,
  type LucideIcon,
} from "lucide-react"

import type { AccountingPeriod, AccountingType } from "@/lib/api/accounting"

export type AccountingCategory = {
  code: string
  label: string
  icon: LucideIcon
}

export const ACCOUNTING_CATEGORIES: Record<AccountingType, AccountingCategory[]> = {
  expense: [
    { code: "food", label: "餐饮", icon: Utensils },
    { code: "shopping", label: "购物", icon: ShoppingBag },
    { code: "daily", label: "日用", icon: ReceiptText },
    { code: "transport", label: "交通", icon: TrainFront },
    { code: "vegetables", label: "蔬菜", icon: Salad },
    { code: "fruit", label: "水果", icon: Cherry },
    { code: "snacks", label: "零食", icon: Apple },
    { code: "sports", label: "运动", icon: Dumbbell },
    { code: "entertainment", label: "娱乐", icon: Gamepad2 },
    { code: "communication", label: "通讯", icon: Smartphone },
    { code: "clothing", label: "服饰", icon: Shirt },
    { code: "beauty", label: "美容", icon: Sparkles },
    { code: "housing", label: "住房", icon: Home },
    { code: "home", label: "居家", icon: HousePlug },
    { code: "children", label: "孩子", icon: Baby },
    { code: "elders", label: "长辈", icon: HeartHandshake },
    { code: "social", label: "社交", icon: HandCoins },
    { code: "travel", label: "旅行", icon: Plane },
    { code: "tobacco_alcohol", label: "烟酒", icon: Cigarette },
    { code: "digital", label: "数码", icon: Laptop },
    { code: "car", label: "汽车", icon: Car },
    { code: "medical", label: "医疗", icon: Stethoscope },
    { code: "books", label: "书籍", icon: BookOpen },
    { code: "study", label: "学习", icon: GraduationCap },
    { code: "pets", label: "宠物", icon: Cat },
    { code: "cash_gift", label: "礼金", icon: WalletCards },
    { code: "gift", label: "礼物", icon: Gift },
    { code: "office", label: "办公", icon: BriefcaseBusiness },
    { code: "repair", label: "维修", icon: Wrench },
    { code: "donation", label: "捐赠", icon: HeartHandshake },
    { code: "lottery", label: "彩票", icon: Ticket },
    { code: "family_friends", label: "亲友", icon: HandCoins },
    { code: "delivery", label: "快递", icon: Package },
  ],
  income: [
    { code: "salary", label: "工资", icon: CircleDollarSign },
    { code: "part_time", label: "兼职", icon: BriefcaseBusiness },
    { code: "investment", label: "理财", icon: HandCoins },
    { code: "cash_gift", label: "礼金", icon: Gift },
    { code: "other", label: "其它", icon: Palette },
  ],
}

export const ACCOUNTING_PERIODS: { value: AccountingPeriod; label: string }[] = [
  { value: "day", label: "今日" },
  { value: "week", label: "本周" },
  { value: "month", label: "本月" },
]

export const ACCOUNTING_CATEGORY_CODES: Record<AccountingType, Set<string>> = {
  expense: new Set(ACCOUNTING_CATEGORIES.expense.map((category) => category.code)),
  income: new Set(ACCOUNTING_CATEGORIES.income.map((category) => category.code)),
}

export function getAccountingCategory(type: AccountingType, code: string) {
  return ACCOUNTING_CATEGORIES[type].find((category) => category.code === code)
}

export function getAccountingCategoryLabel(type: AccountingType, code: string) {
  return getAccountingCategory(type, code)?.label
}
