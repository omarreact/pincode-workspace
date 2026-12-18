import { useState } from "react";
import { ArrowUpRight, BookOpen, Github, Globe2, Map, Play, Radio, RadioTower, Search, X } from "lucide-react";

const projects = [
  { name: "LandBD", sub: "Land information & GIS", category: "Tools", domain: "landbd.pincodeit.com", href: "https://landbd.pincodeit.com", repo: "https://github.com/omarreact/shohoz-jomir-hishab", vercel: "https://vercel.com/omarreacts-projects/shohoz-jomir-hishab", icon: Map, accent: "lime" },
  { name: "PinFlix", sub: "Streaming & media", category: "Entertainment", domain: "pinflix.pincodeit.com", href: "https://pinflix.pincodeit.com", repo: "https://github.com/omarreact/PinFlix", vercel: "https://vercel.com/omarreacts-projects/pinflix", icon: Play, accent: "rose" },
  { name: "ILM", sub: "Research & publishing", category: "Tools", domain: "ilm.pincodeit.com", href: "https://ilm.pincodeit.com", repo: "https://github.com/omarreact/ilm_app", vercel: "https://vercel.com/omarreacts-projects/ilm-app", icon: BookOpen, accent: "violet" },
  { name: "Live IPTV", sub: "TV & entertainment", category: "Entertainment", domain: "iptv.pincodeit.com", href: "https://iptv.pincodeit.com", repo: "https://github.com/omarreact/live-iptv", vercel: "https://vercel.com/omarreacts-projects/live-iptv", icon: Radio, accent: "sky" },
];

export default function FeaturedProjects() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All projects");
  const filtered = projects.filter(project => (category === "All projects" || project.category === category) &&
    `${project.name} ${project.sub} ${project.domain}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section id="projects" className="featured-section" aria-labelledby="featured-title">
    <div className="sectionTitle"><div><div className="eyebrow">BUILT BY PINCODE IT</div><h2 id="featured-title">Your projects<span className="section-count" aria-hidden="true">04</span></h2><p>A shortcut to everything you’re building.</p></div><a className="text-action" href="/infra/repositories">All repositories <ArrowUpRight size={16}/></a></div>
    <div className="project-toolbar">
      <div className="project-filters" role="group" aria-label="Filter featured projects">{["All projects", "Tools", "Entertainment"].map(value => <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)}>{value}</button>)}</div>
      <label className="project-search"><Search size={16} aria-hidden="true"/><span className="sr-only">Search featured projects</span><input type="search" placeholder="Find a project…" value={query} onChange={event => setQuery(event.target.value)}/></label>
    </div>
    <div className="projectGrid">{filtered.map(project => <article className="project" key={project.name}>
      <div className="projectTop"><div className={`projectIcon ${project.accent}`}><project.icon size={23} strokeWidth={1.8}/></div><span className="projectBadge">REGISTERED</span></div>
      <h3>{project.name}</h3><p>{project.sub}</p><div className="domain"><Globe2 size={13}/>{project.domain}</div>
      <div className="projectActions"><a href={project.href} target="_blank" rel="noopener noreferrer">Open application <ArrowUpRight size={16}/></a><div className="project-provider-links"><a href={project.repo} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} GitHub repository`}><Github size={17}/></a><a href={project.vercel} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} Vercel project`}><RadioTower size={17}/></a></div></div>
    </article>)}</div>
    <p className="project-result" role="status">Showing {filtered.length} of {projects.length} featured projects · Availability is checked in each application.</p>
    {filtered.length === 0 && <div className="project-empty"><Search size={26}/><h3>No projects found</h3><p>Try another name or choose a different category.</p><button type="button" onClick={() => { setQuery(""); setCategory("All projects"); }}><X size={15}/> Clear filters</button></div>}
  </section>;
}
