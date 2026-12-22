// Run with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { parseReadme } from "../js/readme.js";

const base = "https://raw.githubusercontent.com/xavlios/Demo/HEAD/";

test("reads title, first sentence and first real image, skipping badges", () => {
	const got = parseReadme("# Demo\r\n\r\n[![Tests](https://img.shields.io/a.svg)](https://x.dev)\r\n\r\nA **bold** [tool](https://x.dev) for v1.5 games. More text.\r\n\r\n![Shot](docs/a.png)\r\n", base);
	assert.deepEqual(got, { title: "Demo", summary: "A bold tool for v1.5 games.", image: base + "docs/a.png" });
});

test("handles html images, a list intro and quotes", () => {
	const got = parseReadme('<img src="icon.png" width="96" alt="">\n\n# Fret\n\n> **Status:** still in progress today\n\nPlay and it writes down what you played:\n\n- tab', base);
	assert.deepEqual(got, { title: "Fret", summary: "Play and it writes down what you played.", image: base + "icon.png" });
});

test("ignores script urls, other hosts, and code samples", () => {
	const got = parseReadme("```\n# not a title\n![x](x.png)\n```\n![a](javascript:alert(1)) ![b](https://evil.example/b.png) ![c](http://[bad)", base);
	assert.equal(got.image, "");
	assert.equal(got.title, "");
});

test("empty readme gives empty fields", () => {
	assert.deepEqual(parseReadme("", base), { title: "", summary: "", image: "" });
});
