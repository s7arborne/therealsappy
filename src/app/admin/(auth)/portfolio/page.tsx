export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { CaseStudies } from "./CaseStudies";
import { ExperienceList } from "./ExperienceList";
import { ProfileForm } from "./ProfileForm";
import { Skills } from "./Skills";

export default async function PortfolioPage() {
  await requireAdmin();
  const [profile, caseStudies, experience, skills, projects] = await Promise.all([
    db.portfolioProfile.findUnique({ where: { id: "default" } }),
    db.caseStudy.findMany({ orderBy: { order: "asc" } }),
    db.experience.findMany({ orderBy: { startedAt: "desc" } }),
    db.skill.findMany({ orderBy: { order: "asc" } }),
    db.project.findMany({ orderBy: { order: "asc" }, select: { id: true, title: true } }),
  ]);
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 10 }}>Portfolio</h1>
      <p className="admin-note" style={{ marginBottom: 28 }}>Sections with nothing published stay off the page.</p>
      <CaseStudies studies={caseStudies} projects={projects} />
      <ExperienceList experience={experience} />
      <Skills skills={skills} />
      <ProfileForm profile={profile} />
    </div>
  );
}
