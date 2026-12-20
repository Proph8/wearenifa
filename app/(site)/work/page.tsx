import ProjectList from "@/components/ProjectList";
import { getMembers, getProjects } from "@/lib/content";

export const metadata = {
  title: "Work",
  description: "AI products, automation and software projects by Mohammed Nisham and Fazna Fathima Shaju.",
  alternates: { canonical: "/work" },
  openGraph: { url: "/work", title: "Work · Nifa" },
};

export default async function Work() {
  const [projects, members] = await Promise.all([getProjects(), getMembers()]);
  return (
    <section className="container section-tight">
      <header className="archive-head">
        <h1 className="hero-title">Our <em>work</em></h1>
        <p className="lead">Products and tools we’ve built for the people we work with.</p>
      </header>
      <ProjectList projects={projects} members={members} />
    </section>
  );
}
