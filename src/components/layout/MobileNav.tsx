"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, FolderKanban, MessageCircle, Trophy } from "lucide-react";

export function MobileNav({ lang }: { lang: string; userName?: string; communityEnabled?: boolean }) {
  const es = lang === "es";
  const pathname = usePathname();
  const items = [
    { href: "/dashboard", label: es ? "Inicio" : "Home", icon: Home },
    { href: "/paths", label: es ? "Explorar" : "Explore", icon: Compass },
    { href: "/projects", label: es ? "Proyectos" : "Projects", icon: FolderKanban },
    { href: "/tutor", label: es ? "Guía" : "Guide", icon: MessageCircle },
    { href: "/portfolio", label: es ? "Mi obra" : "My work", icon: Trophy },
  ];

  return (
    <nav className="mobile-nav" aria-label={es ? "Navegación principal" : "Main navigation"}>
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="mobile-nav-link"
            aria-current={active ? "page" : undefined}
          >
            <Icon size={19} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
