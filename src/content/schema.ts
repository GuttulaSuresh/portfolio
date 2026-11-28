import matter from "gray-matter";
import { marked } from "marked";
import { FALLBACKS } from "./fallbacks";

export const LAYERS = ["about", "photon", "points", "silicon", "system", "surface", "next"] as const;
export type Layer = (typeof LAYERS)[number];

export const LAYER_LABELS: Record<Layer, string> = {
  about: "About", photon: "Photon", points: "Points", silicon: "Silicon", system: "System", surface: "Surface", next: "Next",
};

export const LAYER_BLURBS: Record<Layer, string> = {
  about: "start here", photon: "the sensor", points: "perception", silicon: "hardware", system: "the machine", surface: "things you can touch", next: "open threads",
};

export const STORY_KEYS = [
  "Trigger", "Question", "Why it was interesting", "Approach",
  "Tech and architecture", "Challenges", "Discoveries", "Next",
] as const;
export type StoryKey = (typeof STORY_KEYS)[number];

export interface Project {
  slug: string;
  title: string;
  layer: Layer;
  repo?: string;
  order: number;
  experiment?: string; // first experiment, kept for the article attribute
  experiments: string[]; // every experiment hosted by this project, in page order
  draft: boolean;
  kind: "story" | "note"; // a note is a short explainer: free Markdown body, no story sections
  body: string; // note body (Markdown); empty for stories
  sections: Record<StoryKey, string>; // markdown per section (stories only)
  images: { src: string; alt: string }[]; // optional screenshots shown above the story
  project?: string; // project number, e.g. "03"; parts of one initiative share it
  projectTitle?: string; // the initiative name for multi-part projects (index card title)
  part?: string; // e.g. "2 of 3"
  summary?: string; // one-line introduction for the project index
  contribution?: string; // "My contribution", only where the principal stated it
}

/** How each content section is labelled on the page (the content keys stay the same). */
export const SECTION_LABELS: Record<StoryKey, string> = {
  Trigger: "Overview", Question: "Objective", "Why it was interesting": "Technical challenge", Approach: "Engineering approach",
  "Tech and architecture": "Technology stack", Challenges: "Challenges", Discoveries: "Outcome and learnings", Next: "What's next",
};

const experimentsOf = (v: unknown): string[] =>
  v === undefined ? [] : (Array.isArray(v) ? v : [v]).map(String);

export function parseProject(slug: string, md: string): Project {
  const { data, content } = matter(md);
  if (!LAYERS.includes(data.layer)) throw new Error(`${slug}: unknown layer "${data.layer}"`);
  if (typeof data.title !== "string") throw new Error(`${slug}: missing title`);

  const found: Partial<Record<StoryKey, string>> = {};
  for (const chunk of content.split(/^## /m).slice(1)) {
    const nl = chunk.indexOf("\n");
    const heading = (nl < 0 ? chunk : chunk.slice(0, nl)).trim();
    if ((STORY_KEYS as readonly string[]).includes(heading)) found[heading as StoryKey] = nl < 0 ? "" : chunk.slice(nl + 1).trim();
  }
  const kind = data.kind === "note" ? "note" : "story";
  if (kind === "story") for (const key of STORY_KEYS) if (found[key] === undefined) throw new Error(`${slug}: missing "## ${key}" section`);

  return {
    slug,
    title: data.title,
    layer: data.layer,
    repo: data.repo,
    order: Number(data.order ?? 0),
    experiment: experimentsOf(data.experiment)[0],
    experiments: experimentsOf(data.experiment),
    draft: data.draft === true,
    kind,
    body: kind === "note" ? content.trim() : "",
    images: Array.isArray(data.images) ? data.images.map((i: { src: string; alt?: string }) => ({ src: String(i.src), alt: String(i.alt ?? "") })) : [],
    sections: found as Record<StoryKey, string>,
    project: data.project === undefined ? undefined : String(data.project).padStart(2, "0"),
    projectTitle: data.project_title,
    part: data.part === undefined ? undefined : String(data.part),
    summary: data.summary,
    contribution: data.contribution,
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function renderProject(p: Project, next?: Project): string {
  const attrs = [`id="${esc(p.slug)}"`, `class="project"`, `data-kind="${p.kind}"`, `data-draft="${p.draft}"`];
  if (p.experiment) attrs.push(`data-experiment="${esc(p.experiment)}"`);
  const no = p.project ? `<p class="project-no mono">Project ${p.project}${p.part ? ` · part ${esc(p.part)}` : ""}</p>` : "";
  const head = `<header>${no}<h3 class="project-title">${esc(p.title)}</h3>${
    p.repo ? `<a class="repo" href="${esc(p.repo)}">code →</a>` : ""}</header>`;
  const host = p.experiments.map((id) => `<div class="exp-host" data-host="${esc(id)}">${FALLBACKS[id] ?? ""}</div>`).join("");
  const isPlaceholder = (md: string) => !md.trim() || /^\(your words\)$/i.test(md.trim());
  const SUMMARY: StoryKey[] = ["Approach", "Tech and architecture", "Discoveries"];
  const contribution = p.contribution ? `<div class="summary-col contribution"><p class="summary-label mono">My contribution</p><p>${esc(p.contribution)}</p></div>` : "";
  const gallery = p.images.length
    ? `<figure class="gallery">${p.images.map((i) => `<a href="${esc(i.src)}" target="_blank" rel="noopener"><img src="${esc(i.src)}" alt="${esc(i.alt)}" loading="lazy" decoding="async"></a>`).join("")}</figure>`
    : "";
  const full = p.kind === "note" ? "" : STORY_KEYS.filter((k) => !isPlaceholder(p.sections[k])).map((k) => `<section class="story-part"><h4>${SECTION_LABELS[k]}</h4>${marked.parse(p.sections[k], { async: false })}</section>`).join("");
  const story = p.kind === "note"
    ? marked.parse(p.body, { async: false }) as string
    : `<div class="summary">${isPlaceholder(p.sections.Question) ? "" : `<p class="hook">${esc(p.sections.Question.replace(/\s+/g, " ").trim())}</p>`}<div class="summary-cols">${
        contribution + SUMMARY.filter((k) => !isPlaceholder(p.sections[k])).map((k) => `<div class="summary-col"><p class="summary-label mono">${SECTION_LABELS[k]}</p>${marked.parse(p.sections[k], { async: false })}</div>`).join("")
      }</div></div><details class="full-story"><summary>Read the full project</summary><div class="full-grid">${full}</div></details>`;
  const nextLink = next ? `<a class="next-project" href="#${esc(next.slug)}"><span class="mono">Next · Project ${next.project}${next.part ? ` · part ${esc(next.part)}` : ""}</span> ${esc(next.projectTitle && next.part && next.projectTitle !== next.title ? next.projectTitle + ": " + next.title : next.title)} →</a>` : "";
  return `<article ${attrs.join(" ")}>${head}${host}${gallery}<div class="story">${story}</div>${nextLink}</article>`;
}

/** HTML for every layer section, projects sorted by `order`. Empty layers still render their wrapper. */
/** Layers drawn as colour bands. */
const CINEMA = new Set<Layer>(["about", "photon", "points", "silicon", "system", "surface"]);

/** One card per numbered project (parts merged), linking to its first part. */
function renderIndex(numbered: Project[]): string {
  const firsts = numbered.filter((p, i) => numbered.findIndex((q) => q.project === p.project) === i);
  const parts = (no: string) => numbered.filter((q) => q.project === no).length;
  return `<nav class="project-index" aria-label="Projects"><p class="pi-title mono">${firsts.length} projects · start anywhere</p><div class="pi-grid">${firsts.map((p) => `<a class="pi-card" href="#${esc(p.slug)}"><span class="pi-no mono">${p.project}</span><span class="pi-name">${esc(p.projectTitle ?? p.title)}</span>${p.summary ? `<span class="pi-line">${esc(p.summary)}</span>` : ""}${parts(p.project!) > 1 ? `<span class="pi-parts mono">${parts(p.project!)} parts</span>` : ""}</a>`).join("")}</div></nav>`;
}

export function renderLayers(projects: Project[]): string {
  const sorted = LAYERS.flatMap((layer) => projects.filter((p) => p.layer === layer).sort((a, b) => a.order - b.order));
  const numbered = sorted.filter((p) => p.project);
  const nextOf = (p: Project) => (p.project ? numbered[numbered.indexOf(p) + 1] : undefined);
  return LAYERS.map((layer, i) => {
    const items = sorted.filter((p) => p.layer === layer);
    const body = items.map((p) => renderProject(p, nextOf(p)) + (layer === "about" && p === items[0] && numbered.length ? renderIndex(numbered) : "")).join("");
    return `<section id="layer-${layer}" class="layer${CINEMA.has(layer) ? " panel cinema" : ""}" data-layer="${layer}"><h2 class="layer-title"><span class="mono">${String(i).padStart(2, "0")}</span> ${LAYER_LABELS[layer]} <span class="layer-blurb">${LAYER_BLURBS[layer]}</span></h2>${body}</section>`;
  }).join("\n");
}

/** The depth gauge: plain anchors, so it works as navigation with JS off. */
export function renderGauge(): string {
  return `<nav class="gauge" aria-label="Layers">${LAYERS.map(
    (l) => `<a href="#layer-${l}" class="mono" aria-current="false"><span class="tick" aria-hidden="true"></span>${LAYER_LABELS[l]}</a>`,
  ).join("")}</nav>`;
}
