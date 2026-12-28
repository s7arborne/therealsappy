import { Code2 } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { ProjectCard } from "@/components/public/ProjectCard";
import { SectionShell } from "@/components/public/SectionShell";
import { getProjects } from "@/lib/content";

export const revalidate = 60;
export const metadata: Metadata = { title: "Projects", description: "Things I've designed and built." };

export default async function ProjectsPage() {
  const projects = await getProjects();
  return (
    <SectionShell title="Projects" intro="Things I've designed and built — products I work on, side projects, and experiments that escaped the lab.">
      {projects.length === 0 && <EmptyState icon={Code2} title="No projects yet">{"They'll show up here once they're published."}</EmptyState>}
      {projects.map(p => <ProjectCard key={p.id} project={p} />)}
    </SectionShell>
  );
}
