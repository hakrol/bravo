import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { getAllBlogPosts, getBlogPostsByCategory } from "@/lib/blog";
import { getBlogCategoryByOccupationSlug } from "@/lib/blog-taxonomy";
import { getNewsPostsByOccupationSlug } from "@/lib/nyheter";

async function buildArticleIndex() {
  const posts = (await getAllBlogPosts()).filter((post) => !post.draft);
  return Promise.all(posts.map(async (post) => {
    const source = await readFile(path.join(process.cwd(), "src", "content", "blog", `${post.slug}.mdx`), "utf8");
    const occupations = new Set([...source.matchAll(/\]\(\/yrke\/([^\s)]+)\)/g)].map((match) => match[1]));
    return { post, occupations };
  }));
}

// Innholdet er statisk i et produksjonsbygg. Del indeksen mellom yrkene slik
// at MDX-filene ikke leses på nytt for hver side. Utvikling leser ferske filer.
let articleIndex: ReturnType<typeof buildArticleIndex> | undefined;
function getArticleIndex() {
  if (process.env.NODE_ENV === "development") return buildArticleIndex();
  return articleIndex ??= buildArticleIndex().catch((error) => {
    articleIndex = undefined;
    throw error;
  });
}

/** Samme yrkeskobling som aktiv side; artikler uten yrkeskategori må lenke til yrket. */
export async function getProfessionDesignContent(occupationSlug: string) {
  const category = getBlogCategoryByOccupationSlug(occupationSlug);
  const [articles, news] = await Promise.all([
    category
      ? getBlogPostsByCategory(category.slug).then((posts) => posts.filter((post) => !post.draft).slice(0, 5))
      : getArticleIndex().then((index) => index.filter(({ occupations }) => occupations.has(occupationSlug)).map(({ post }) => post).slice(0, 5)),
    getNewsPostsByOccupationSlug(occupationSlug),
  ]);

  return { articles, news: news.filter((post) => !post.draft && !post.isTest), categoryHref: category?.href ?? "/blogg" };
}
