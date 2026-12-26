import { Logo } from '@/components/common/Logo'
import { AuroraBackground } from '@/components/common/AuroraBackground'

/** Layout des pages d'authentification — carte centrée. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <AuroraBackground />
      <header className="flex justify-center p-6">
        <Logo />
      </header>
      {/* La barre d'onglets du bas est désormais globale (layout racine) :
          on réserve sa hauteur pour que la carte reste cliquable. */}
      <main className="flex flex-1 items-start justify-center px-4 pb-[calc(4rem+var(--bottom-nav-h,0px))] sm:items-center md:pb-16">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
