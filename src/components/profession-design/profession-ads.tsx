import { Children, Fragment, type ReactNode } from "react";
import { RentesjekkAd } from "../rentesjekk-ad";
import { BookbeatBanner } from "./bookbeat-banner";
import styles from "./profession-ads.module.css";

export function SectionsWithAds({ children }: { children: ReactNode }) {
  return Children.toArray(children).map((section, index) => {
    const placement = `profession-design-gap-${index}` as const;
    return <Fragment key={placement}>
      {index > 0 && index % 2 === 0 && <div className={styles.slot}>
        {index % 4 === 2 ? <BookbeatBanner placement={placement} /> : <RentesjekkAd placement={placement} />}
      </div>}
      {section}
    </Fragment>;
  });
}
