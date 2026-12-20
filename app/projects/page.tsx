import type { Metadata } from "next";
import { readDb } from "@/lib/db";
import PropertyCard from "@/components/PropertyCard";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Ongoing projects",
  description: "Explore homes under construction and estates in development, with full purchase, installment and investment options.",
};

export default async function Projects() {
  const db = await readDb();
  const projects = db.properties
    .filter((property) => property.published && !property.demo && property.ongoingProject)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <main className="page" id="top">
      <div className="wrap">
        <div className="rank-head">
          <p className="kicker-d">A home or estate in progress</p>
          <h1>Ongoing projects</h1>
          <p>Discover homes under construction and estates still in development. Depending on the project, you may be able to buy in full, pay by installments or invest. Ask Kolé to confirm current availability and terms.</p>
        </div>
        <div className="grid">
          {projects.length === 0 && <div className="empty">There are no ongoing projects listed right now. Please check back soon.</div>}
          {projects.map((project, index) => (
            <Reveal key={project.id} delay={(index % 3) * 90} className="cell">
              <PropertyCard p={project} />
            </Reveal>
          ))}
        </div>
        <p className="project-disclaimer">Kolé does not process payments or guarantee investment returns. Confirm the terms and have your lawyer review all documents before committing.</p>
      </div>
    </main>
  );
}
