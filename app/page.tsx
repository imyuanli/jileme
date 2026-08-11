import Link from "next/link";
import { BookMarked, CircleDollarSign, NotebookPen, Target } from "lucide-react";

const modules = [
  { name: "记账", description: "先记录收入、支出和月度概览", icon: CircleDollarSign },
  { name: "日记", description: "后续承接每日心情和事件", icon: NotebookPen },
  { name: "目标", description: "后续追踪长期目标和阶段成果", icon: Target },
  { name: "笔记", description: "后续收纳碎片想法和资料", icon: BookMarked }
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f7f0e4] text-stone-950">
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center gap-12 px-5 py-14 lg:px-10">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex rounded-full border border-stone-900/10 bg-white/55 px-4 py-2 text-sm text-stone-700 shadow-sm">
            jileme · 一个关于记录的应用
          </div>
          <h1 className="text-5xl font-semibold tracking-[-0.05em] md:text-7xl">
            从记账开始，慢慢长成你的生活记录系统。
          </h1>
          <p className="max-w-2xl text-lg leading-8 text-stone-700">
            工作台会承载所有记录模块。第一阶段先支持邮箱密码登录，并为记账功能准备入口。
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-full bg-stone-950 px-5 text-sm font-medium text-[#fffaf0] transition hover:bg-stone-800"
            >
              登录
            </Link>
            <Link
              href="/home"
              className="inline-flex h-9 items-center justify-center rounded-full border border-stone-300 bg-white/60 px-5 text-sm font-medium transition hover:bg-white"
            >
              进入工作台
            </Link>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {modules.map((module) => {
            const Icon = module.icon;

            return (
              <div
                key={module.name}
                className="rounded-[2rem] border border-stone-900/10 bg-white/55 p-5 shadow-sm"
              >
                <Icon className="mb-8 size-6 text-emerald-800" />
                <h2 className="text-lg font-medium">{module.name}</h2>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {module.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
