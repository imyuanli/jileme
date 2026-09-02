const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000"

export const SITE_URL = new URL(configuredSiteUrl)
export const SITE_NAME = "记了么"
export const SITE_DESCRIPTION =
  "记了么是一个 all in one 生活记录平台，把账目、日记、目标、打卡、日程和笔记收进同一个地方。"
export const SITE_LOCALE = "zh_CN"

export function getSiteUrl(path = "/") {
  return new URL(path, SITE_URL).toString()
}
