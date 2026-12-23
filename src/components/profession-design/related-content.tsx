import Image from "next/image";
import Link from "next/link";
import type { getProfessionDesignContent } from "@/lib/profession-design-content";
import { RelatedContentGrid } from "./related-content-grid";
import shared from "./profession-design.module.css";
import styles from "./related-content.module.css";

type RelatedContentProps = {
  content: Awaited<ReturnType<typeof getProfessionDesignContent>>;
  occupationLabel: string;
};

const imageSizes = "(max-width: 599px) calc(100vw - 44px), (max-width: 1023px) calc((100vw - 92px) / 2), (max-width: 1199px) calc((100vw - 128px) / 3), (max-width: 1280px) calc((100vw - 144px) / 3), 379px";

export function RelatedContent({ content, occupationLabel }: RelatedContentProps) {
  const label = occupationLabel.toLocaleLowerCase("nb-NO");
  return <section className={styles.section} aria-labelledby="related-content-heading">
    <div className={shared.container}>
      <h2 id="related-content-heading" tabIndex={-1} className={shared.sectionTitle}>Artikler og nyheter om {label}</h2>
      <div className={styles.browseLinks}>
        <Link href={content.categoryHref}>Se alle artikler <span aria-hidden="true">→</span></Link>
        <Link href="/nyheter">Se alle nyheter <span aria-hidden="true">→</span></Link>
      </div>
      {content.articles.length || content.news.length ? <RelatedContentGrid className={styles.grid}>
        {content.articles.map((post) => <li key={`article-${post.slug}`} data-related-content-card="article">
          <article>
            <Link href={`/blogg/${post.slug}`} className={styles.cardLink}>
              <div className={styles.image}><Image src={post.coverImage} alt={post.coverImageAlt ?? ""} fill sizes={imageSizes} /></div>
              <div className={styles.cardText}>
                <h3>{post.title}</h3>
                <p className={styles.description}>{post.description}</p>
              </div>
            </Link>
          </article>
        </li>)}
        {content.news.map((post) => <li key={`news-${post.slug}`} data-related-content-card="news">
          <article>
            <Link href={`/nyheter/${post.slug}`} className={styles.cardLink}>
              <div className={styles.image}><Image src={post.coverImage} alt={post.coverImageAlt} fill sizes={imageSizes} /></div>
              <div className={styles.cardText}>
                <h3>{post.title}</h3>
                <p className={styles.description}>{post.description}</p>
              </div>
            </Link>
          </article>
        </li>)}
      </RelatedContentGrid> : null}
      {!content.articles.length || !content.news.length ? <div className={styles.emptyStates}>
        {!content.articles.length ? <p>Det er foreløpig ingen artikler knyttet til {label}.</p> : null}
        {!content.news.length ? <p>Det er foreløpig ingen nyheter knyttet til {label}.</p> : null}
      </div> : null}
    </div>
  </section>;
}
