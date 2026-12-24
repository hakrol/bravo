import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { OccupationDetailViewModel } from "./occupation-detail-view-models";
import { getAnnualSalaryPoints } from "./profession-design";
import { getProfessionMinimumWageData } from "./profession-design-minimum-wage";

// Sett PROFESSION_TEST_PORT til porten for et lokalt produksjonsbygg (next start).
const port = process.env.PROFESSION_TEST_PORT;
const directory = "src/lib/generated/occupation-detail-view-models/";

async function load(path: string, expectedStatus = 200) {
  const response = await fetch(`http://127.0.0.1:${Number(port)}${path}`, { redirect: "manual" });
  assert.equal(response.status, expectedStatus, path);
  // Sjekk serverrendret HTML uten Next.js sine serialiserte komponentdata.
  return (await response.text()).replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/g, "");
}

test("produksjon viser alle yrker med riktig år, minstelønn, meny og kanonisk adresse", { skip: !port }, async () => {
  const { pages }: { pages: { slug: string; fileName: string }[] } =
    JSON.parse(readFileSync(directory + "index.json", "utf8"));
  const expected = new Set<string>();
  for (const { slug, fileName } of pages) {
    const { detailPage, data }: OccupationDetailViewModel = JSON.parse(readFileSync(directory + fileName, "utf8"));
    expected.add(detailPage.href);
    const html = await load(`/yrke/${slug}`);
    assert.match(html, /data-profession-design=/, slug);
    assert.doesNotMatch(html, /designprøve|name="robots"[^>]*noindex|id="lonnsestimat"/, slug);
    assert.equal(html.match(/<h1\b/g)?.length, 1, slug);
    assert.equal(new URL(html.match(/<link rel="canonical" href="([^"]+)"/)![1]).pathname, detailPage.href, slug);

    const points = getAnnualSalaryPoints(data.medianBasicSalarySeries);
    const graphs = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>(.*?)<\/script>/g)]
      .flatMap((match) => JSON.parse(match[1])["@graph"] ?? []);
    const dataset = graphs.find((entry) => entry["@type"] === "Dataset");
    assert.equal(dataset?.identifier, detailPage.occupationCode, slug);
    assert.equal(dataset.temporalCoverage, points.at(-1)?.year.toString(), slug);
    assert.equal(html.includes('id="salary-growth-heading"'), points.length >= 2, slug);

    const minimum = getProfessionMinimumWageData(detailPage.occupationCode);
    assert.equal(html.includes("data-minimum-wage-section"), !!minimum, slug);
    if (minimum) {
      const industry = minimum.industries.find((item) => item.id === minimum.defaultIndustryId)!;
      const category = industry.categories.find((item) => item.id === industry.defaultCategoryId)!;
      const value = html.match(/data-minimum-wage-current[^>]*><number-flow-react[^>]*data-value="([^"]+)"/)?.[1];
      assert.equal(value === undefined ? null : Number(value), category.current?.hourlyRate ?? null, slug);
    }

    const menu = html.match(/<nav[^>]+data-profession-nav[^>]*>([\s\S]*?)<\/nav>/)![1];
    const links = [...menu.matchAll(/href="#([^"]+)"/g)];
    for (const [, id] of links) assert.equal(html.split(`id="${id}"`).length, 2, `${slug}#${id}`);
    const gaps = [...html.matchAll(/data-ad-placement="profession-design-gap-(\d+)"/g)].map((match) => Number(match[1]));
    assert.deepEqual(gaps, links.map((_, index) => index).filter((index) => index > 0 && index % 2 === 0), slug);
  }

  const sitemap = await load("/sitemap.xml");
  const addresses = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  assert.deepEqual(new Set(addresses.filter((path) => path.startsWith("/yrke/"))), expected);
  assert.doesNotMatch(sitemap, /yrke-test-design1|flygere-lonn-test-design1|yrke-demo/);
});

test("ukjente yrker og lokale yrkestester gir 404 i produksjon", { skip: !port }, async () => {
  for (const path of ["/yrke/ukjent-yrke-lonn", "/yrke-test-design1/elektrikere-lonn",
    "/flygere-lonn-test-design1", "/yrke-demo/elektrikere"]) {
    assert.doesNotMatch(await load(path, 404), /data-profession-design=|designprøve/, path);
  }
});
