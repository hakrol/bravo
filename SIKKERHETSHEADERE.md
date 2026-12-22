# Sikkerhetsheadere – kontroll og tilbakeføring

## Implementasjon

Headerne settes samlet i `headers()` i `next.config.ts` for `/:path*`.
Endringen bruker ikke nonce eller dynamisk rendering og endrer ikke cache,
samtykke, metadata eller eksisterende omdirigeringer og omskrivinger.

| Header | Verdi |
| --- | --- |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Content-Security-Policy` | `object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'` |

I produksjonsbygg (`NODE_ENV=production`), også på Vercel-forhåndsvisninger,
håndheves dessuten `upgrade-insecure-requests`. Berørte HTTP-ressurser oppgraderes
til HTTPS og feiler dersom HTTPS-utgaven ikke finnes; det finnes ingen tilbakefall
til HTTP. Direktivet utelates ved lokal utvikling. Kontroller særlig dynamiske
ressurser fra Clickio i nettleseren.

Vercel beholder ansvaret for eksisterende HSTS: `max-age=63072000`.
Denne endringen setter ikke HSTS, `includeSubDomains` eller `preload`.
Forutsetningen er at eksterne nettsteder ikke trenger å ramme inn Lønnsinnsikt,
og at nettstedet ikke trenger kamera, mikrofon eller posisjon.

## Kandidatpolicy – bare rapportering

Produksjonsbygg sender i tillegg `Content-Security-Policy-Report-Only` med
kandidatlisten i `next.config.ts`. Denne policyen blokkerer ingen ressurser.
Avvik leses manuelt i nettleserkonsollen; det finnes ingen rapporteringsserver
eller sentral innsamling. Inline-skript og inline-stiler tillates i kandidaten.
Dette er ikke en streng CSP mot injiserte inline-skript.

**Ikke flytt kandidatpolicyen til håndheving uten en egen gjennomgang.**
Domenelisten for Clickio/Google og særlig `frame-src 'self'` er ikke verifisert
mot faktisk nettverkstrafikk. Dokumenter nødvendige avvik med ressurs, domene,
utløsende handling og funksjon før en senere endring vurderes.

`frame-ancestors` i grunnpolicyen styrer hvem som kan ramme inn Lønnsinnsikt.
`frame-src` i kandidatpolicyen styrer hvilke rammer nettstedet selv kan laste,
inkludert eventuelle Clickio-rammer. Samtykkets skjulte TCF-ramme må fortsatt virke.

## Kontroller før publisering

- Kjør `npm run lint -- --ignore-pattern .next-build/**`, `npx tsc --noEmit`
  og `npm run build`. `.next-build` er genererte filer fra annet lokalt arbeid.
- Bekreft at eksisterende statiske sider fortsatt genereres statisk.
- Kontroller faktiske HTTP-headere og statuskoder på `/`, `/kontakt`,
  `/yrke/elektrikere-lonn`, `/blogg/hva-tjener-en-geolog`, `/api/salary`,
  en ukjent adresse, `/blogg/geolog-lonn` og
  `/l%C3%B8nnsforskjell-mellom-kvinner-og-menn`.
- Kontroller at utvikling ikke sender HTTPS-oppgradering eller kandidatpolicy,
  og at produksjonsbygg sender begge. Kandidaten skal alltid være Report-Only.
- Test direkte lasting og intern navigasjon, mobilmeny, diagrammer, Lønnsjekk
  og vurdering av jobbtilbud.
- Test Clickio ved første besøk, avslag, aksept og gjenåpning av personvernvalg.
  Kontroller nettverk, HTTPS-feil, analyseforespørsler og annonselenker.
- Test kontaktskjema med avskåret e-postutsending. Ikke send en ekte testmelding.
- Sammenlign rendret hovedinnhold, canonical, robots-direktiver, strukturerte
  data og statuskoder før og etter endringen på representative sider.
- Kontroller `X-Robots-Tag` separat for forhåndsvisning og produksjonsdomene.
  Vercel setter normalt `noindex` på forhåndsvisninger og unike utrullingsadresser.
  Egne forhåndsvisningsdomener må kontrolleres særskilt. Et forventet `noindex`
  på en forhåndsvisning skal ikke fjernes for å få en grønn SEO-kontroll.

## Utrulling og oppfølging

Publisering utføres ikke automatisk. Før godkjent publisering skal ansvarlig
registrere faktisk fungerende produksjonsutrulling (Vercel-URL/ID og tilhørende
Git-commit), og utgangspunktet for klikk/visninger i Search Console og besøk i
analyseverktøyene. Det lokale utgangspunktet for dette arbeidet er
`176abc57f42b25d078867b635e4071c1e31d6f83` med eksisterende, separate arbeidsendringer;
dette dokumenterer ikke hvilken commit som er publisert i produksjon.
Produksjonsutrullingen kan ikke identifiseres sikkert fra lokalt repo alene.

- Etter publisering: kontroller headerne, representative brukerflyter og
  CDN-cache på produksjonsdomenet.
- Kjør URL-inspeksjon med direktetest i Search Console på forsiden,
  elektrikernes yrkesside og geologartikkelen. Kontroller tilgang, rendring
  og indekserbarhet.
- Kontroller funksjon og måling samme dag og neste dag. Vurder trafikkutviklingen
  etter én uke; ta hensyn til forsinkelse og vanlig variasjon i datakildene.
- Undersøk målingsfeil ved fall i registrerte besøk. Sammenhold analyseverktøyene
  med klikk og visninger i Search Console før fallet tolkes som mindre Google-trafikk.

## Tilbakeføring

Hold `next.config.ts` og denne dokumentasjonen i en egen commit uten andre
produktendringer. Finn headercommiten med
`git log -1 --format="%H %s" -- next.config.ts`. Kontroller at det faktisk er
den isolerte headercommiten før tilbakeføring.

Ved feil i samtykke, sentrale funksjoner, rendring eller indekserbarhet:

1. Reverser bare headercommiten på en rettingsbranch med `git revert <commit-id>`.
   Ikke bruk `git reset --hard`, som kan fjerne annet arbeid.
2. Bygg og kontroller rettingen. Publiser den etter godkjenning.
3. Kontroller at responsene faktisk har de forventede headerne etter tilbakeføring.

Ved akutt driftsfeil kan ansvarlig bruke den registrerte, fungerende Vercel-
utrullingen hvis dette ikke reverserer nyere, nødvendige endringer.

## Utført lokal kontroll 22. desember 2026

- Produksjonsbygg før og etter headerendringen besto, begge med 688/688 genererte
  sider. De samme 683 prerender-rutene og 7 dynamiske rutemønstrene finnes i
  prerender-manifestet før og etter. TypeScript-kontrollen besto også separat.
- `npx eslint next.config.ts` og `git diff --check` for endringen besto.
  Full lint, uten den genererte `.next-build`-mappen, fant 8 eksisterende feil og
  7 advarsler allerede før konfigurasjonsendringen. Feilene gjelder blant annet
  React Hooks og memoization i eksisterende diagram- og bloggkomponenter.
- Konfigurasjonen er kontrollert for utvikling, produksjon og
  `NODE_ENV=production` med `VERCEL_ENV=preview`. Et faktisk HTTP-svar fra den
  eksisterende utviklingsserveren på port 3000 bekreftet grunnheaderne uten
  HTTPS-oppgradering eller kandidatpolicy. Den eksisterende serveren ble ikke stoppet.
- HTTP-kontrollen før/etter omfattet de representative adressene over, pluss
  `/lonnsjekk`, `/jobbtilbud` og API-valideringssvaret uten `occupationCode`.
  Statuskoder, omdirigeringsmål, cache-header, `X-Robots-Tag`, serverrendret
  hovedtekst, canonical, robots-meta og JSON-LD var uendret.
- Innholds-, API- og feilsvar samt den eksisterende omskrivingen hadde de nye
  headerne. Gyldige forespørsler til occupation-distribution, occupation-insights
  og occupation-comparison svarte 200 med headere og JSON. `robots.txt` og
  `sitemap.xml` svarte 200 med headere og produksjonsadresser.
- Kontaktskjemaets servervalidering og vellykkede Server Action ble kontrollert
  med dummydata. Testserveren avskar Resend-kallet lokalt og returnerte et
  testsvar. Ingen e-post ble sendt. Dette verifiserer ikke nettleserens interaksjon.
- Det var ingen åpenbare HTTP-ressursadresser i undersøkte komponenter og
  innholdsfiler; de observerte HTTP-adressene var SVG-navnerom.

### Observerte begrensninger og kontroller som gjenstår

Next.js 16.2.1 sin lokale produksjonsserver utelater egendefinerte headere på
308-svar fra `redirects()`. Dette ble observert på blant annet
`/blogg/geolog-lonn` og bekreftet i installert Next.js-kode
(`node_modules/next/dist/server/lib/router-utils/resolve-routes.js`, som returnerer
`resHeaders: null` for disse omdirigeringene). Omdirigeringen beholder 308 og
riktig mål; målsiden svarer 200 med headerne. Kontroller også selve 308-svaret hos
Vercel før publisering. Denne leveransen endrer ikke omdirigeringene eller Proxy
for å omgå rammeverkets oppførsel.

`/api/salary` svarte 500 både før og etter endringen, med feilen
«Lokalt SSB-lager støtter foreløpig bare snapshot for tabell 11658.» Headerne er
verifisert også på dette svaret. Dette eksisterende dataproblemet er ikke rettet
som del av headerendringen.

Nettlesertilgangen via utvidelsen var utilgjengelig, og miljøet godkjente ikke
Edge-automatisering. Interaktiv testing av Clickio, nettverkstrafikk, hydrering,
mobilmeny, diagrammer og verktøyenes brukerflyter er derfor **ikke utført**.
Disse kontrollene må gjennomføres før publisering. Det samme gjelder faktisk
Vercel-forhåndsvisning, HSTS/CDN og `noindex` på utrullingsadressene, registrering
av fungerende produksjonsutrulling og måleutgangspunkt, samt Search Console.
Ingenting er publisert, og ingen fremtidig oppfølging er automatisk planlagt.

## Kilder

- Lokal Next.js-dokumentasjon: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/headers.md`
  og `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`.
- [MDN: upgrade-insecure-requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/upgrade-insecure-requests).
- [Vercel: Response headers, HSTS og noindex](https://vercel.com/docs/headers/response-headers).
- [Clickio: CSP-støtte](https://docs.clickio.com/books/clickio-consent-cmp/page/content-security-protocol-csp-support).
