import Link from "next/link";
import Image from "next/image";
import type { Member, Project } from "@/lib/content";
import { ArrowUpRight } from "./Icons";

export default function ProjectList({ projects, members }: { projects: Project[]; members: Member[] }) {
  return (
    <div className="projects">
      {projects.map((p) => {
        const author = members.find(m => m.slug === p.member);
        return (
          <Link href={`/work/${p.slug}`} key={p.slug} data-tone={author?.tone}>
            {p.image && <div className="media"><Image src={p.image} alt={p.imageAlt || p.title} fill sizes="(max-width:760px) 90vw, 550px" /></div>}
            <span className="eyebrow">{[author?.name, p.year].filter(Boolean).join(" · ")}</span>
            <h3>{p.title} <ArrowUpRight /></h3>
            <p>{p.summary}</p>
          </Link>
        );
      })}
    </div>
  );
}
