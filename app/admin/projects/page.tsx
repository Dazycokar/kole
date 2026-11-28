import { redirect } from "next/navigation";
import Link from "next/link";
import { getUser, isAdmin } from "@/lib/auth";
import { readDb } from "@/lib/db";
import ListingRow from "@/components/ListingRow";

export const dynamic = "force-dynamic";

export default async function AdminProjects() {
  const user = await getUser();
  if (!isAdmin(user)) redirect("/admin");
  const db = await readDb();
  const projects = db.properties
    .filter((property) => property.ongoingProject)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <>
      <div className="sec-head slim">
        <div>
          <h2>Ongoing projects</h2>
          <p>Manage homes under construction and estates in development.</p>
        </div>
        <Link className="btn solid" href="/admin/properties/new?project=1">Add ongoing project</Link>
      </div>
      {projects.length === 0 ? (
        <div className="empty">No ongoing projects yet. <Link href="/admin/properties/new?project=1">Add your first project</Link>.</div>
      ) : (
        <div className="tablewrap">
          <table className="atable">
            <thead>
              <tr><th>Project</th><th>Price</th><th>Availability</th><th>Visibility</th><th><span className="sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <ListingRow key={project.id} p={project} isAdmin interest={db.saves.filter((save) => save.propertyId === project.id).length} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
