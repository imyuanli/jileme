import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

type DiceBearAvatarProps = {
  seed: string
  className?: string
}

export function DiceBearAvatar({ seed, className }: DiceBearAvatarProps) {
  const displayName = seed.trim() || "jileme"
  const generatedAvatar = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(displayName)}`

  return (
    <Avatar className={className}>
      <AvatarImage src={generatedAvatar} alt={`${displayName} 的头像`} />
      <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}
