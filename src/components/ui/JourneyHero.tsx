import { JourneyArt, type JourneyArtKind } from "@/components/illustrations/JourneyArt";

export function JourneyHero({
  art,
  eyebrow,
  title,
  description,
  children,
  tone = "forest",
}: {
  art: JourneyArtKind;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  tone?: "forest" | "sky" | "sun" | "lavender" | "peach";
}) {
  return (
    <section className={`journey-hero journey-hero-${tone}`}>
      <div className="journey-hero-copy">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {description ? <p className="lede">{description}</p> : null}
        {children ? <div className="journey-hero-actions">{children}</div> : null}
      </div>
      <div className="journey-hero-art" aria-hidden="true">
        <JourneyArt kind={art} />
      </div>
    </section>
  );
}
