import { parseReadme } from "./readme.js";

const USER = "xavlios";
const CACHE_KEY = "projects-v1";
const CACHE_MS = 10 * 60 * 1000; // GitHub allows 60 anonymous requests an hour per visitor

const list = document.getElementById("projects");
const status = document.getElementById("status");

async function load() {
	const cached = readCache();
	if (cached) render(cached.projects);
	if (cached && Date.now() - cached.time < CACHE_MS) return;

	try {
		const projects = await fetchProjects();
		render(projects);
		try { localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), projects })); } catch {}
	} catch {
		if (!cached) showError();
	}
}

function readCache() {
	try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { return null; }
}

async function fetchProjects() {
	// shortcut: shows the 100 most recently updated repos, add paging if you ever pass that
	const response = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`, { signal: AbortSignal.timeout(10000) });
	if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
	const repos = (await response.json())
		.filter(repo => !repo.fork && repo.name.toLowerCase() !== `${USER}.github.io`);

	return Promise.all(repos.map(async repo => {
		const readme = await fetchReadme(repo.name);
		return {
			title: readme.title || repo.name.replace(/[-_]+/g, " "),
			summary: repo.description || readme.summary,
			image: readme.image,
			url: repo.html_url,
			site: /^https?:\/\//.test(repo.homepage || "") ? repo.homepage : "",
			language: repo.language,
			updated: repo.pushed_at,
		};
	}));
}

async function fetchReadme(name) {
	const base = `https://raw.githubusercontent.com/${USER}/${name}/HEAD/`;
	try {
		const response = await fetch(base + "README.md", { signal: AbortSignal.timeout(5000) });
		return response.ok ? parseReadme(await response.text(), base) : {};
	} catch {
		return {}; // the project still shows, just without its picture
	}
}

function render(projects) {
	list.replaceChildren(...projects.map(projectItem));
	status.textContent = projects.length ? "" : "No public projects yet.";
}

function projectItem(project) {
	const item = element("li");

	if (project.image) {
		const cover = element("div", "cover");
		const image = element("img");
		image.alt = "";
		image.onload = () => image.classList.toggle("small", image.naturalWidth < 400);
		image.onerror = () => { cover.remove(); item.className = "plain"; };
		image.src = project.image;
		cover.append(image);
		item.append(cover);
	} else {
		item.className = "plain";
	}

	const heading = element("h3");
	const link = element("a", "", project.title);
	link.href = project.url;
	link.rel = "noopener";
	heading.append(link);
	item.append(heading);

	if (project.summary) item.append(element("p", "summary", project.summary));

	const date = new Date(project.updated).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
	item.append(element("p", "meta", `${project.language ? project.language + ", updated" : "Updated"} ${date}`));

	if (project.site) {
		const site = element("a", "site", "Visit site");
		site.href = project.site;
		site.rel = "noopener";
		site.setAttribute("aria-label", `Visit the ${project.title} site`);
		item.append(site);
	}
	return item;
}

function showError() {
	const link = element("a", "", "See them on GitHub");
	link.href = `https://github.com/${USER}?tab=repositories`;
	status.replaceChildren("The project list couldn’t load from GitHub. ", link, " or refresh in a few minutes.");
}

function element(tag, className = "", text = "") {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text) node.textContent = text;
	return node;
}

load();
