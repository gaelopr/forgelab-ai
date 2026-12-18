import Link from "next/link";
import * as React from "react";
import {
  Home,
  Compass,
  FolderKanban,
  MessageCircle,
  Trophy,
  RefreshCw,
  Users,
  Settings,
  ShieldCheck,
  GraduationCap,
  Calculator,
  Leaf,
  BookOpen,
  Palette,
  Wrench,
} from "lucide-react";
import { NavLink } from "./NavLink";
import { OfflineStatus } from "./OfflineStatus";
import { SignOutButton } from "./SignOutButton";
import { Mark } from "./Mark";
import { MobileNav } from "./layout/MobileNav";
import { PreferenceSync } from "./PreferenceSync";
import { WORLDS } from "@/lib/worlds";
import { translator, type Lang } from "@/lib/i18n";
import type { Profile, User } from "@/lib/db";

const WORLD_ICONS = {
  mathematics: Calculator,
  science: Leaf,
  reading: BookOpen,
  creativity: Palette,
  inventors: Wrench,
} as const;

export function AppShell({
  user,
  profile,
  lang,
  children,
}: {
  user: User;
  profile: Profile;
  lang: Lang;
  children: React.ReactNode;
}) {
  const tr = translator(lang);
  const es = lang === "es";
  const communityEnabled = process.env.COMMUNITY_ENABLED !== "false";
  const firstName = user.name ? user.name.split(" ")[0] : es ? "Explorador" : "Explorer";

  const spaceItems = [
    { href: "/paths", label: es ? "Rutas de aprendizaje" : "Learning paths", icon: Compass },
    { href: "/projects", label: es ? "Proyectos" : "Projects", icon: FolderKanban },
    { href: "/tutor", label: es ? "Acompañante" : "Companion", icon: MessageCircle },
    { href: "/portfolio", label: es ? "Mi portafolio" : "My portfolio", icon: Trophy },
    { href: "/classes", label: es ? "Clases" : "Classes", icon: GraduationCap },
    { href: "/review", label: es ? "Repaso diario" : "Daily review", icon: RefreshCw },
    ...(communityEnabled
      ? [{ href: "/community", label: es ? "Comunidad" : "Community", icon: Users }]
      : []),
    { href: "/settings", label: tr("nav.settings"), icon: Settings },
  ];

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        {es ? "Saltar al contenido" : "Skip to main content"}
      </a>
      <PreferenceSync
        fontScale={profile.font_scale}
        dyslexia={Boolean(profile.dyslexia)}
        highContrast={Boolean(profile.high_contrast)}
        reduceMotion={Boolean(profile.reduce_motion)}
        readingMode={profile.reading_mode}
        readingWidth={profile.reading_width}
        lowBandwidth={Boolean(profile.low_bandwidth)}
        lang={lang}
      />
      <header className="mobile-topbar">
        <Link href="/dashboard" className="brand">
          <Mark /> Openlearn
        </Link>
        <Link className="mobile-avatar" href="/settings" aria-label={es ? "Ajustes y perfil" : "Settings and profile"}>
          {firstName.charAt(0).toUpperCase()}
        </Link>
      </header>

      <aside className="sidebar">
        <Link href="/dashboard" className="brand">
          <Mark /> Openlearn
        </Link>

        <nav className="sidebar-nav" aria-label={tr("nav.main")}>
          <ul className="nav-list">
            <li>
              <NavLink href="/dashboard" exact>
                <Home size={17} aria-hidden="true" /> {es ? "Inicio" : "Home"}
              </NavLink>
            </li>
          </ul>

          <p className="nav-section">{es ? "Mundos" : "Worlds"}</p>
          <ul className="nav-list">
            {WORLDS.map((world) => {
              const Icon = WORLD_ICONS[world.slug];
              return (
                <li key={world.slug}>
                  <NavLink href={`/worlds/${world.slug}`}>
                    <span className={`nav-world-dot world-${world.slug}`} aria-hidden="true">
                      <Icon size={14} />
                    </span>
                    {es ? world.name.es ?? world.name.en : world.name.en}
                  </NavLink>
                </li>
              );
            })}
          </ul>

          <p className="nav-section">{es ? "Mi espacio" : "My space"}</p>
          <ul className="nav-list">
            {spaceItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <NavLink href={item.href}>
                    <Icon size={17} aria-hidden="true" /> {item.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>

          {user.role === "educator" || user.role === "admin" ? (
            <>
              <p className="nav-section">{es ? "Equipo" : "Team"}</p>
              <ul className="nav-list">
                <li>
                  <NavLink href="/educator">
                    <GraduationCap size={17} aria-hidden="true" /> {tr("nav.educator")}
                  </NavLink>
                </li>
                {user.role === "admin" ? (
                  <li>
                    <NavLink href="/admin">
                      <ShieldCheck size={17} aria-hidden="true" /> {tr("nav.admin")}
                    </NavLink>
                  </li>
                ) : null}
              </ul>
            </>
          ) : null}
        </nav>

        <div className="rail-foot">
          <div className="rail-person">
            <Link href="/settings" className="rail-avatar" aria-label={es ? "Abrir ajustes" : "Open settings"}>
              {firstName.charAt(0).toUpperCase()}
            </Link>
            <span>
              <span className="rail-name">{user.name || (es ? "Explorador" : "Explorer")}</span>
              <span className="rail-role">{user.role}</span>
            </span>
          </div>
          <div className="row-between rail-actions">
            <OfflineStatus lang={lang} />
            <SignOutButton lang={lang} label={tr("nav.signout")} />
          </div>
          <p className="rail-note">
            {profile.low_bandwidth ? (es ? "Modo de pocos datos" : "Low-data mode") : es ? "Datos completos" : "Full data"}
          </p>
        </div>
      </aside>

      <div id="main" className="page" tabIndex={-1}>
        <div className="page-inner">{children}</div>
      </div>

      <MobileNav lang={lang} userName={user.name} communityEnabled={communityEnabled} />
    </div>
  );
}
