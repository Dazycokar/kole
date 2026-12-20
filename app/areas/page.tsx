import type { Metadata } from "next";
import Link from "next/link";
import { CITIES } from "@/lib/areas";
import { readDb } from "@/lib/db";
import { publishedOnly } from "@/lib/queries";
import { slugify } from "@/lib/lists";
import { nairaShort } from "@/lib/format";
import Photo from "@/components/Photo";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Areas" };

export default async function Areas() {
  const live = publishedOnly(await readDb())
    .filter((property) => !property.demo)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const areasByCity = CITIES.map((city) => {
    const areas = live.filter((property) => property.city === city).reduce((groups, property) => {
      const current = groups.get(property.area);
      if (current) {
        current.count += 1;
        current.top = Math.max(current.top, property.price);
      } else {
        groups.set(property.area, { count: 1, photo: property.photos[0] ?? "", top: property.price });
      }
      return groups;
    }, new Map<string, { count: number; photo: string; top: number }>());
    return { city, areas: Array.from(areas, ([area, details]) => ({ area, ...details })) };
  }).filter(({ areas }) => areas.length > 0);

  return (
    <main className="page" id="top">
      <div className="wrap">
        <div className="rank-head">
          <p className="kicker-d">Where we list</p>
          <h1>Areas</h1>
          <p>Browse locations with live properties. Each area appears here as soon as a property is published there.</p>
        </div>
        {areasByCity.length === 0 && <div className="empty">Property locations will appear here as listings go live.</div>}
        {areasByCity.map(({ city, areas }) => (
          <section key={city} className="area-city">
            <h2>{city}</h2>
            <div className="tiles">
              {areas.map(({ area, count, photo, top }, i) => {
                return (
                  <Reveal key={area} delay={(i % 3) * 80} className="cell">
                    <article className="card tile">
                      <Photo photo={{ src: photo, alt: `${area} property` }} sizes="(max-width: 620px) 100vw, (max-width: 980px) 50vw, 33vw" />
                      <span className="card-shade" aria-hidden="true" />
                      <div className="card-top">
                        <span className="pill">{city}</span>
                        <span className="go" aria-hidden="true">↗</span>
                      </div>
                      <div className="card-body">
                        <h3>{area}</h3>
                        <p className="loc">
                          {count} {count === 1 ? "listing" : "listings"}
                          {top ? ` · up to ${nairaShort(top)}` : ""}
                        </p>
                      </div>
                      <Link href={`/areas/${slugify(area)}`} className="card-hit" aria-label={`Browse ${area}`} />
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
