// Links from a tasting to the matching ready-made trips on roamthrough.com.
// Slugs are defined in the Roam app (scripts/spirit_trips.py and its templates).
const TRIPS = [
  { slug: "wine-bordeaux-5", name: "Bordeaux", detail: "5 days in France" },
  { slug: "tuscany-wine-7", name: "Tuscany", detail: "7 days in Italy" },
  { slug: "napa-valley-5", name: "Napa Valley", detail: "5 days in California" },
];

export default function TripCta() {
  return (
    <aside className="card trip-cta" aria-label="See where wine is made">
      <h2>See where wine is made</h2>
      <p className="muted">Free day-by-day plans on Roam Through. Opens in a new tab.</p>
      {TRIPS.map((t) => (
        <a key={t.slug} className="btn block" href={`https://www.roamthrough.com/explore/${t.slug}?utm_source=wineroam`} target="_blank" rel="noopener">
          {t.name}<small>{t.detail}</small>
        </a>
      ))}
    </aside>
  );
}
