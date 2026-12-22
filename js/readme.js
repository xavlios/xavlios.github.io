const IMAGE = /!\[[^\]]*\]\(\s*<?([^)\s>]+)[^)]*\)|<img\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>/gi;
const IMAGE_HOSTS = ["https://raw.githubusercontent.com/", "https://github.com/user-attachments/"];

// Pulls a display title, one-sentence summary and cover image out of a README.
// `base` is the raw URL of the README's folder, used to resolve relative image paths.
export function parseReadme(markdown, base) {
	const text = markdown.replace(/\r/g, "").replace(/```[\s\S]*?```|<!--[\s\S]*?-->/g, "");

	let image = "";
	for (const match of text.matchAll(IMAGE)) {
		let url;
		try { url = new URL(match[1] || match[2], base).href; } catch { continue; }
		// The host check skips status badges, which live elsewhere.
		if (IMAGE_HOSTS.some(host => url.startsWith(host))) { image = url; break; }
	}

	const plain = text
		.replace(IMAGE, "")
		.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/<[^>]+>/g, "")
		.replace(/\*\*|__|`/g, "");
	const title = (plain.match(/^#\s+(.+)$/m)?.[1] || "").trim();
	const paragraph = plain.split(/\n\s*\n/)
		.map(block => block.trim())
		.find(block => block.length > 20 && !/^(#|>|\||[-*+]\s|\d+\.\s)/.test(block)) || "";

	return { title, summary: firstSentence(paragraph), image };
}

function firstSentence(paragraph) {
	const line = paragraph.replace(/\s+/g, " ");
	const sentence = (line.match(/^.*?[.!?](?=\s|$)/)?.[0] || line).replace(/:$/, ".");
	return sentence.length <= 220 ? sentence : sentence.slice(0, 220).replace(/\s+\S*$/, "") + "…";
}
