import Link from "next/link";
import { cookies } from "next/headers";
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Coins,
  Globe2,
  GraduationCap,
  Hammer,
  Languages,
  Laptop,
  Lightbulb,
  Library,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { getCurrentUser, LANG_COOKIE_NAME } from "@/lib/auth";
import { paths, plannedPaths } from "@/content";
import { pick, type Lang } from "@/lib/i18n";
import { Mark } from "@/components/Mark";
import { WorldScene } from "@/components/illustrations/WorldArt";
import { WORLDS } from "@/lib/worlds";

const CATEGORIES: { domain: string; en: string; es: string; icon: typeof BookOpen }[] = [
  { domain: "math", en: "Mathematics", es: "Matemáticas", icon: Compass },
  { domain: "english", en: "English", es: "Inglés", icon: Languages },
  { domain: "science", en: "Science", es: "Ciencia", icon: Lightbulb },
  { domain: "finance", en: "Financial literacy", es: "Educación financiera", icon: Coins },
  { domain: "business", en: "Business", es: "Negocios", icon: GraduationCap },
  { domain: "programming", en: "Programming", es: "Programación", icon: Laptop },
  { domain: "web", en: "Digital skills", es: "Habilidades digitales", icon: Globe2 },
  { domain: "ai", en: "Artificial intelligence", es: "Inteligencia artificial", icon: Bot },
];

export default async function LandingPage() {
  const store = await cookies();
  const lang: Lang = store.get(LANG_COOKIE_NAME)?.value === "es" ? "es" : "en";
  const user = await getCurrentUser();
  const es = lang === "es";
  const mainCta = user ? (es ? "Ir a mi inicio" : "Go to my home") : es ? "Empieza gratis" : "Start learning for free";

  return (
    <div>
      <header className="site-head">
        <Link href="/" className="brand">
          <Mark />
          Openlearn
        </Link>
        <nav aria-label={es ? "Menú principal" : "Main menu"}>
          <Link href="/paths">{es ? "Explorar" : "Explore"}</Link>
          <Link href="/tutor">{es ? "Acompañante" : "Companion"}</Link>
          {user ? (
            <Link className="btn btn-sm btn-primary" href="/dashboard">
              {es ? "Mi inicio" : "My home"}
            </Link>
          ) : (
            <>
              <Link href="/login">{es ? "Iniciar sesión" : "Sign in"}</Link>
              <Link className="btn btn-sm btn-primary" href="/signup">
                {es ? "Empieza gratis" : "Start free"}
              </Link>
            </>
          )}
        </nav>
      </header>

      <main id="main" tabIndex={-1} className="landing">
        <section className="landing-hero">
          <div>
            <p className="eyebrow">{es ? "Aprendizaje práctico · Gratis siempre" : "Practical learning · Free forever"}</p>
            <h1>
              {es ? (
                <>
                  Tu futuro no debería depender de <em>dónde empiezas</em>.
                </>
              ) : (
                <>
                  Your future shouldn&apos;t depend on <em>where you start</em>.
                </>
              )}
            </h1>
            <p className="hero-sub">
              {es
                ? "Aprende habilidades prácticas, construye proyectos reales y abre nuevas oportunidades con una plataforma de aprendizaje diseñada para todos."
                : "Learn practical skills, build real projects, and unlock opportunities with a learning platform designed for everyone."}
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href={user ? "/dashboard" : "/signup"}>
                {mainCta} <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="btn btn-quiet" href="/paths">
                {es ? "Explorar rutas de aprendizaje" : "Explore learning paths"}
              </Link>
            </div>
            <p className="hero-note">
              {es
                ? "Sin cursos caros. Sin requisitos complicados. Solo un lugar para empezar."
                : "No expensive courses. No complicated requirements. Just a place to start."}
            </p>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="visual-card">
              <div className="visual-kicker">
                <Hammer size={16} />
                {es ? "Tu proyecto de hoy" : "Your project today"}
              </div>
              <p className="visual-title">{es ? "Planifica un mes con poco dinero" : "Plan a month with little money"}</p>
              <ol className="visual-steps">
                <li className="done">
                  <span>1</span>
                  {es ? "Mira un problema real" : "See a real problem"}
                </li>
                <li className="done">
                  <span>2</span>
                  {es ? "Aprende la idea paso a paso" : "Learn the idea step by step"}
                </li>
                <li>
                  <span>3</span>
                  {es ? "Construye algo útil" : "Build something useful"}
                </li>
              </ol>
              <div className="visual-row">
                <span className="badge badge-blue">45 {es ? "min" : "min"}</span>
                <span className="small muted">{es ? "Funciona sin conexión" : "Works offline"}</span>
              </div>
              <div className="bar" style={{ marginTop: "0.7rem" }}>
                <span style={{ width: "66%" }} />
              </div>
            </div>

            <div className="visual-card">
              <div className="visual-kicker">
                <BookOpen size={16} />
                {es ? "Aprende haciendo" : "Learn by doing"}
              </div>
              <div className="visual-row" style={{ marginTop: "0.55rem" }}>
                <span className="small">{es ? "Proyecto real" : "Real project"}</span>
                <span className="badge badge-ok">{es ? "A tu ritmo" : "Your pace"}</span>
              </div>
            </div>

            <div className="visual-bot">
              <Bot size={18} />
              <span>
                {es
                  ? "«Antes de responder, dime: ¿qué parte ya entiendes?»"
                  : "“Before I answer, tell me: which part do you already understand?”"}
              </span>
            </div>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            <span>Learn · Understand · Apply · Build · Reflect</span>
            <span>Aprende · Comprende · Aplica · Construye · Reflexiona</span>
            <span>Learn · Understand · Apply · Build · Reflect</span>
            <span>Aprende · Comprende · Aplica · Construye · Reflexiona</span>
          </div>
        </div>

        <section className="landing-section" aria-labelledby="worlds-heading">
          <div className="landing-section-head">
            <p className="eyebrow">{es ? "Un universo para explorar" : "A universe to explore"}</p>
            <h2 id="worlds-heading">{es ? "Cinco mundos. Un solo lugar." : "Five worlds. One place."}</h2>
            <p>
              {es
                ? "Cada mundo tiene su propio color, sus personajes y su camino de aprendizaje."
                : "Each world has its own colour, its own characters and its own learning path."}
            </p>
          </div>
          <div className="landing-worlds-grid">
            {WORLDS.map((world) => (
              <Link
                key={world.slug}
                href={`/worlds/${world.slug}`}
                className="landing-world"
                data-world={world.slug}
              >
                <span className="landing-world-art" aria-hidden="true">
                  <WorldScene world={world.slug} />
                </span>
                <span className="landing-world-body">
                  <strong>{es ? world.name.es ?? world.name.en : world.name.en}</strong>
                  <span>{es ? world.kicker.es ?? world.kicker.en : world.kicker.en}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="landing-section" aria-labelledby="pillars-heading">
          <div className="landing-section-head">
            <p className="eyebrow">{es ? "Educación sin barreras" : "Education without barriers"}</p>
            <h2 id="pillars-heading">
              {es ? "Aprender no debería ser un privilegio." : "Learning should not be a privilege."}
            </h2>
            <p>
              {es
                ? "Cada parte de Openlearn está pensada para personas con poco tiempo, pocos datos o conexión inestable."
                : "Every part of Openlearn is made for people with little time, little data or an unreliable connection."}
            </p>
          </div>
          <div className="pillar-grid">
            {[
              {
                icon: ShieldCheck,
                en: "Free to start",
                es: "Gratis para empezar",
                dEn: "Core lessons and projects stay free. No card and no subscription.",
                dEs: "Las lecciones y proyectos base son gratis. Sin tarjeta ni suscripción.",
              },
              {
                icon: WifiOff,
                en: "Made for low connectivity",
                es: "Pensado para poca conexión",
                dEn: "Save a path, study offline, and sync when you get online again.",
                dEs: "Guarda una ruta, estudia sin conexión y sincroniza cuando vuelvas.",
              },
              {
                icon: Bot,
                en: "Personal learning help",
                es: "Ayuda de aprendizaje personal",
                dEn: "An honest companion gives hints and questions. It never fakes AI.",
                dEs: "Un acompañante honesto da pistas y preguntas. Nunca finge tener IA.",
              },
              {
                icon: Hammer,
                en: "Learn by building",
                es: "Aprende construyendo",
                dEn: "Every topic ends with a practical project you can show.",
                dEs: "Cada tema termina con un proyecto práctico que puedes mostrar.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <article className="pillar" key={item.en}>
                  <div className="pillar-icon">
                    <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                  </div>
                  <h3>{es ? item.es : item.en}</h3>
                  <p>{es ? item.dEs : item.dEn}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="landing-section" aria-labelledby="learn-heading">
          <div className="landing-section-head">
            <p className="eyebrow">{es ? "Lo que puedes aprender" : "Learn something useful"}</p>
            <h2 id="learn-heading">{es ? "Aprende algo útil para tu vida." : "Learn something useful for your life."}</h2>
            <p>
              {es
                ? "Empezamos por materias básicas y habilidades para el trabajo. Las rutas nuevas se publican cuando están completas."
                : "We start with core subjects and work skills. New paths are published only when they are complete."}
            </p>
          </div>
          <div className="category-grid">
            {CATEGORIES.map((category) => {
              const available = paths.find((path) => path.domain === category.domain);
              const planned = plannedPaths.find((item) => item.domain === category.domain);
              const Icon = category.icon;
              const label = es ? category.es : category.en;
              const content = (
                <>
                  <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                  <strong>{label}</strong>
                  <span>
                    {available
                      ? es
                        ? "Ruta disponible"
                        : "Path available"
                      : planned
                        ? es
                          ? "En desarrollo"
                          : "In development"
                        : es
                          ? "Próximamente"
                          : "Coming soon"}
                  </span>
                </>
              );
              return available ? (
                <Link className="category-card available" key={category.domain} href={`/paths/${available.id}`}>
                  {content}
                </Link>
              ) : (
                <div className="category-card" key={category.domain}>
                  {content}
                  {planned ? <span className="sr-only">{pick(planned.title, lang)}</span> : null}
                </div>
              );
            })}
          </div>
          <p className="small muted" style={{ marginTop: "1rem" }}>
            {es
              ? "Las tarjetas marcadas como «En desarrollo» todavía no son cursos. Así no mostramos contenido incompleto."
              : "Cards marked “In development” are not courses yet. That way we never show unfinished content."}
          </p>
        </section>

        <section className="landing-section" aria-labelledby="how-heading">
          <div className="landing-section-head">
            <p className="eyebrow">{es ? "Cómo funciona" : "How Openlearn works"}</p>
            <h2 id="how-heading">{es ? "Tres pasos sencillos." : "Three simple steps."}</h2>
          </div>
          <div className="how-grid">
            {[
              {
                en: "Choose something you want to learn.",
                es: "Elige algo que quieras aprender.",
                dEn: "Start from a real goal, not a long list of theory.",
                dEs: "Empieza con una meta real, no con una lista larga de teoría.",
              },
              {
                en: "Build a real project while you learn.",
                es: "Construye un proyecto real mientras aprendes.",
                dEn: "Short steps, clear examples and practice you can finish today.",
                dEs: "Pasos cortos, ejemplos claros y práctica que puedes terminar hoy.",
              },
              {
                en: "Show your skills through your work.",
                es: "Muestra tus habilidades con tu trabajo.",
                dEn: "Save what you build in a portfolio you control.",
                dEs: "Guarda lo que construyes en un portafolio que tú controlas.",
              },
            ].map((step, index) => (
              <article className="how-step" key={step.en}>
                <span className="how-num">{index + 1}</span>
                <h3>{es ? step.es : step.en}</h3>
                <p>{es ? step.dEs : step.dEn}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section" aria-labelledby="circumstances-heading">
          <div className="landing-section-head">
            <p className="eyebrow">{es ? "Para la vida real" : "Designed for real circumstances"}</p>
            <h2 id="circumstances-heading">
              {es ? "Hecho para la conexión y el tiempo que tienes." : "Designed for the connection and time you have."}
            </h2>
          </div>
          <div className="circumstance-grid">
            {[
              { icon: WifiOff, en: "Offline access", es: "Acceso sin conexión", dEn: "Download a full path before you lose signal.", dEs: "Descarga una ruta completa antes de quedarte sin señal." },
              { icon: Library, en: "Low-data mode", es: "Modo de pocos datos", dEn: "Text first, no autoplay, fewer background requests.", dEs: "Texto primero, sin reproducción automática y menos solicitudes." },
              { icon: BookOpen, en: "Adjustable reading", es: "Lectura ajustable", dEn: "Text size, high contrast, dyslexia spacing and reduced motion.", dEs: "Tamaño de texto, alto contraste, espaciado para dislexia y menos movimiento." },
              { icon: Compass, en: "Free resources", es: "Recursos gratuitos", dEn: "A resource vault of open textbooks and free practice.", dEs: "Una colección de libros abiertos y práctica gratuita." },
              { icon: CheckCircle2, en: "Flexible sessions", es: "Sesiones flexibles", dEn: "Study for 10, 20 or 30 minutes. Return when you can.", dEs: "Estudia 10, 20 o 30 minutos. Vuelve cuando puedas." },
              { icon: Laptop, en: "No expensive equipment", es: "Sin equipo costoso", dEn: "Works on a basic smartphone and a shared device.", dEs: "Funciona en un teléfono básico y en un dispositivo compartido." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div className="circumstance" key={item.en}>
                  <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                  <div>
                    <strong>{es ? item.es : item.en}</strong>
                    <span>{es ? item.dEs : item.dEn}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="landing-cta">
          <p className="eyebrow">{es ? "Tu punto de partida" : "Your starting point"}</p>
          <h2>{es ? "Tu punto de partida no define tu destino." : "Your starting point doesn't define your destination."}</h2>
          <p>
            {es
              ? "Empieza con una ruta pequeña. Construye algo que puedas usar. Sigue cuando estés listo."
              : "Start with one small path. Build something you can use. Keep going when you are ready."}
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href={user ? "/dashboard" : "/signup"}>
              {es ? "Empieza tu camino" : "Start your journey"} <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="btn btn-quiet" href="/paths">
              {es ? "Ver rutas disponibles" : "See available paths"}
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <Link href="/" className="brand" style={{ minHeight: 36 }}>
            <Mark />
            Openlearn
          </Link>
          <p style={{ maxWidth: "42ch" }}>
            {es
              ? "Openlearn es un proyecto educativo abierto. Los registros muestran trabajo evaluado; no son una acreditación oficial."
              : "Openlearn is an open education project. Records show assessed work; they are not an official accreditation."}
          </p>
        </div>
      </footer>
    </div>
  );
}
