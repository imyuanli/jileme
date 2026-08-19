import Link from "next/link"

const Logo = () => {
  return (
    <Link href="/console">
      <div className="flex items-center gap-1.5">
        <img src="/logo.svg" alt="logo" className="h-8 w-8" />
        <span className="text-lg font-bold">记了么</span>
      </div>
    </Link>
  )
}

export default Logo
