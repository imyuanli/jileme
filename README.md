This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## 产品定位

记了么由一个“小记 Agent”和多个可按需开启的生活子 App 组成。用户可以通过 AI
对话或手动页面操作记账、日记、心情、日程、待办、打卡、目标、记录、档案、资产、
人际、备忘、笔记与随笔等功能；小记只读取和操作用户已经开启的子 App。

“记录”中的睡眠、健身、喝水等项目，以及“档案”中的宠物、植物等卡片，都是对应
子 App 内的用户数据，不是新的子 App。

## SEO 与 GEO 配置

生产环境使用 `https://www.jile.me` 作为 canonical、Open Graph、sitemap 和结构化数据地址。
如需覆盖默认值，请设置：

```bash
NEXT_PUBLIC_SITE_URL=https://www.jile.me
```

未设置时同样默认使用正式地址，避免生产部署意外输出 localhost canonical。

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3002](http://localhost:3002) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
