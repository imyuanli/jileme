const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.jile.me"

export const SITE_URL = new URL(configuredSiteUrl)
export const SITE_NAME = "记了么"
export const SITE_TITLE = "记了么｜可插拔的 AI 生活记录 Agent"
export const SITE_DESCRIPTION =
  "记了么由小记 Agent 和可按需开启的生活子 App 组成，覆盖记账、日记、心情、日程、待办、打卡、目标、记录、档案、资产、人际与备忘，支持 AI 对话和手动操作。"
export const SITE_LOCALE = "zh_CN"

export function getSiteUrl(path = "/") {
  return new URL(path, SITE_URL).toString()
}
