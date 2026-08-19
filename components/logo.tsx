import Image from "next/image"
import Link from "next/link"

type LogoProps = {
  href?: string
}

const Logo = ({ href = "/console" }: LogoProps) => {
  return (
    <Link href={href} className="flex items-center gap-1.5" aria-label="记了么">
      <Image src="/logo.svg" alt="" width={32} height={32} />
      <span className="text-lg font-bold">记了么</span>
    </Link>
  )
}

export default Logo
