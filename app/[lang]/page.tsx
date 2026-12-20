import { ArrowRight, Award, Check, Clock, Gift, PenLine, ShieldCheck, Sparkles, Tag, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { Suspense } from "react";

import { CertificateShowcase, type ShowcaseEntry } from "@/components/home/certificate-showcase";
import { Phrased } from "@/components/phrased";
import { FinderCard } from "@/components/home/finder-card";
import { FinderProvider } from "@/components/home/finder-context";
import { FinderForm } from "@/components/home/finder-form";
import { FindBar } from "@/components/home/find-bar";
import { GlideSteps } from "@/components/home/glide-steps";
import { NowPill } from "@/components/home/now-pill";
import { LocalLink } from "@/components/language";
import { MomentCard, pricedAvailable } from "@/components/moments/moment-card";
import { RecentStrip } from "@/components/home/recent-strip";
import { Questions } from "@/components/questions";
import { RichText } from "@/components/rich-text";
import { TodayLink } from "@/components/today-link";
import { QUESTIONS } from "@/lib/about/questions";
import { occasionCoinPath } from "@/lib/certificate/emblem";
import { certificateLanguageFor } from "@/lib/certificate/languages";
import { CERTIFICATE_SIZES } from "@/lib/certificate/model";
import { sampleCertificatePath, samplesInEveryLanguage } from "@/lib/certificate/sample";
import { NATIONAL_PREFIX } from "@/lib/certificate/themes";
import { formatLongDate } from "@/lib/day/header";
import { glideSteps, lowestPrice, pricesFinePrint } from "@/lib/home/prices";
import { SHOWCASE, SHOWCASE_FIRST, showcaseName, showcaseNote, type ShowcaseItem } from "@/lib/home/showcase";
import { fill, ltr, plural } from "@/lib/i18n/copy";
import { FRAME } from "@/lib/i18n/copy/frame";
import { HOME } from "@/lib/i18n/copy/home";
import { OPEN_GRAPH_LOCALE, type SiteLanguage } from "@/lib/i18n/languages";
import { alternatesOf, localePath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { homeMoments } from "@/lib/moments/moments";
import { countriesWithNationalDays } from "@/lib/occasions/resolve";
import { defaultPricingConfig } from "@/lib/pricing/config";
import { siteCardImage } from "@/lib/share/cached";
import { siteUrl } from "@/lib/site";

// `/`, the home page:
// what this is in a headline and a sentence, the finder beside the chosen
// minute's grid card, then what a claim gives and costs. Everything here prerenders except
// the time, which only the browser knows, and Recently entered, which streams. Since M7.22
// in English at `/` and in Arabic at `/ar`.

/**
 * The claimable range, from the pricing config.
 * Its end moves each January, and this page prerenders, so it names the rule rather
 * than a year that would go stale.
 */
const { start } = defaultPricingConfig.claimable_range;

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const image = await siteCardImage(language);
  // The rule first, then what it is for, then what the registry does.
  // The range is not here: the steps below and the questions carry it.
  const { description } = HOME[language].meta;
  const path = localePath(language, "/");
  // The site's own line after the name, so the tab and a search result say what this is (the other pages' titles do).
  return {
    title: { absolute: `MinuteStamp · ${FRAME[language].site.description}` },
    description,
    alternates: alternatesOf(language, "/"),
    openGraph: {
      type: "website",
      siteName: "MinuteStamp",
      locale: OPEN_GRAPH_LOCALE[language],
      url: path,
      title: "MinuteStamp",
      description,
      images: [{ ...image, type: "image/png" }],
    },
    twitter: { card: "summary_large_image", title: "MinuteStamp", description, images: [{ url: image.url, alt: image.alt }] },
  };
}

/** The sample the gift section shows as a link preview in a chat. */
const GIFT_SAMPLE: ShowcaseItem = { theme: "birth" };

/**
 * The showcase as the page lists it, in every configured language; drawn once, since it
 * changes only with the designs. Every sample opens in the page's language, once certificates
 * are issued in it, else in English (the owner's choice, M7.23).
 */
async function showcaseEntries(language: SiteLanguage): Promise<ShowcaseEntry[]> {
  "use cache";
  cacheLife("max");
  return Promise.all(
    SHOWCASE.map(async (item) => ({
      key: item.theme,
      name: showcaseName(item, language),
      note: showcaseNote(item, language),
      coin: await occasionCoinPath(item.theme),
      national: item.theme.startsWith(NATIONAL_PREFIX),
      language: certificateLanguageFor(language),
      samples: samplesInEveryLanguage(item.theme),
    })),
  );
}

/** The six moments still free (2026-10-04): one being claimed or entered leaves, and the next takes its place. */
async function HomeMoments() {
  const free = await pricedAvailable((available) => homeMoments(available));
  return (
    <ul className="moments">
      {free.map((item) => (
        <MomentCard key={item.moment.id} {...item} />
      ))}
    </ul>
  );
}

export default async function HomePage() {
  const language = await siteLanguage();
  const words = HOME[language];
  const entries = await showcaseEntries(language);
  const first = Math.max(0, SHOWCASE.findIndex((item) => item.theme === SHOWCASE_FIRST));
  const steps = glideSteps(defaultPricingConfig, language);
  const from = ltr(lowestPrice());

  const howItWorks = [
    { icon: Clock, title: words.steps.pickTitle, text: fill(words.steps.pickText, { start: formatLongDate(start, language) }), example: "2019-06-03 · 14:20" },
    { icon: PenLine, title: words.steps.nameTitle, text: words.steps.nameText, example: words.steps.nameExample },
    { icon: Award, title: words.steps.keepTitle, text: words.steps.keepText, example: "2019-06-03 · 14:20 · #861" },
  ];

  return (
    <FinderProvider>
      <main className="home">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__inner">
            <div className="hero__copy">
              <NowPill />
              <h1 id="hero-title" className="hero__title">
                <Phrased text={words.hero.title} language={language} />
              </h1>
              <p className="hero__lede">{words.hero.lede}</p>
              <FinderForm />
              <ul className="hero__facts">
                <li>
                  <ShieldCheck aria-hidden="true" size={15} strokeWidth={1.75} />
                  {words.hero.once}
                </li>
                <li>
                  <Tag aria-hidden="true" size={15} strokeWidth={1.75} />
                  {fill(words.hero.from, { price: from })}
                </li>
                <li>
                  <TrendingUp aria-hidden="true" size={15} strokeWidth={1.75} />
                  {words.hero.neverFalls}
                </li>
              </ul>
            </div>
            <FinderCard />
          </div>
        </section>

        {/*
          Moments to explore, straight after the hero: a registry that opens empty has
          nothing else to browse yet, and these say what the idea is before a word explains it.
        */}
        <Suspense fallback={null}>
          <RecentStrip />
        </Suspense>

        <section className="band" aria-labelledby="moments-title">
          <div className="band__inner">
            <p className="eyebrow">
              <Sparkles aria-hidden="true" size={16} strokeWidth={1.75} />
              {words.moments.eyebrow}
            </p>
            <h2 id="moments-title" className="band__title">
              <Phrased text={words.moments.title} language={language} />
            </h2>
            <p className="band__lede">{words.moments.lede}</p>
            <Suspense fallback={<ul className="moments" aria-hidden="true" />}>
              <HomeMoments />
            </Suspense>
            <LocalLink href="/moments" className="link-arrow moments__all">
              {words.moments.all}
              <ArrowRight aria-hidden="true" size={15} strokeWidth={1.75} />
            </LocalLink>
          </div>
        </section>

        <section className="band" aria-labelledby="certificate-title">
          <div className="band__inner">
            <p className="eyebrow">
              <Award aria-hidden="true" size={16} strokeWidth={1.75} />
              {words.certificate.eyebrow}
            </p>
            <h2 id="certificate-title" className="band__title">
              <Phrased text={words.certificate.title} language={language} />
            </h2>
            <p className="band__lede">{words.certificate.lede}</p>
            <CertificateShowcase entries={entries} first={first} size={CERTIFICATE_SIZES.portrait}>
              <p className="showcase__also">
                <RichText
                  text={fill(words.certificate.also, { countries: plural(language, countriesWithNationalDays(), words.certificate.countries) })}
                  parts={{
                    national: (text) => <LocalLink href="/national-days">{text}</LocalLink>,
                    all: (text) => <LocalLink href="/occasions">{text}</LocalLink>,
                  }}
                />
              </p>
            </CertificateShowcase>
          </div>
        </section>

        <section className="band" aria-labelledby="steps-title">
          <div className="band__inner">
            <p className="eyebrow">
              <Sparkles aria-hidden="true" size={16} strokeWidth={1.75} />
              {words.steps.eyebrow}
            </p>
            <h2 id="steps-title" className="band__title">
              <Phrased text={words.steps.title} language={language} />
            </h2>
            <ol className="steps">
              {howItWorks.map(({ icon: Icon, title, text, example }, index) => (
                <li key={title} className="step">
                  <span className="step__number tabular">{index + 1}</span>
                  <h3 className="step__title">
                    <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
                    {title}
                  </h3>
                  <p className="step__text">{text}</p>
                  <p className="step__example tabular">{example}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="band" aria-labelledby="gift-title">
          <div className="band__inner gift">
            <div>
              <p className="eyebrow">
                <Gift aria-hidden="true" size={16} strokeWidth={1.75} />
                {words.gift.eyebrow}
              </p>
              <h2 id="gift-title" className="band__title">
                <Phrased text={words.gift.title} language={language} />
              </h2>
              <p className="band__lede">{words.gift.lede}</p>
              <ul className="gift__points">
                {[words.gift.name, words.gift.message, words.gift.link].map((point) => (
                  <li key={point}>
                    <Check aria-hidden="true" size={16} strokeWidth={1.75} />
                    <span>
                      <RichText text={point} parts={{ b: (text) => <b>{text}</b> }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <figure className="chat">
              <figcaption className="chat__head">
                <span className="chat__avatar" aria-hidden="true" />
                {words.gift.chatCaption}
              </figcaption>
              <div className="chat__bubble">
                <div className="chat__preview">
                  <Image
                    src={sampleCertificatePath({ ...GIFT_SAMPLE, language: certificateLanguageFor(language) }, "og")}
                    alt={words.gift.chatAlt}
                    width={CERTIFICATE_SIZES.og.width}
                    height={CERTIFICATE_SIZES.og.height}
                    sizes="(min-width: 64rem) 400px, 90vw"
                  />
                  <p className="chat__meta">
                    <b className="tabular">2027-03-14 · 09:41 · #582</b>
                    <span>{siteUrl().host}</span>
                  </p>
                </div>
                <p className="chat__text">{words.gift.chatText}</p>
                <span className="chat__time tabular">09:52</span>
              </div>
            </figure>
          </div>
        </section>

        <section className="band" aria-labelledby="prices-title">
          <div className="band__inner">
            <div className="prices">
              <div>
                <p className="eyebrow">
                  <Tag aria-hidden="true" size={16} strokeWidth={1.75} />
                  {words.prices.eyebrow}
                </p>
                <h2 id="prices-title" className="band__title">
                  <Phrased text={fill(words.prices.title, { price: from })} language={language} />
                </h2>
                <p className="band__lede">{words.prices.lede}</p>
              </div>
              <div>
                <GlideSteps steps={steps} />
                <p className="prices__fine">{pricesFinePrint(defaultPricingConfig, language)}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="band" aria-labelledby="faq-title">
          <div className="band__inner faq">
            <div>
              <p className="eyebrow">
                <ShieldCheck aria-hidden="true" size={16} strokeWidth={1.75} />
                {words.faq.eyebrow}
              </p>
              <h2 id="faq-title" className="band__title">
                <Phrased text={words.faq.title} language={language} />
              </h2>
            </div>
            <Questions questions={QUESTIONS[language]} />
          </div>
        </section>

        <section className="band" aria-labelledby="final-title">
          <div className="band__inner">
            <div className="final">
              <div>
                <h2 id="final-title" className="band__title">
                  <Phrased text={words.final.title} language={language} />
                </h2>
                <p className="final__text">{words.final.text}</p>
              </div>
              <div className="final__actions">
                <a href="#find" className="btn-primary">
                  {words.final.find}
                  <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
                </a>
                <TodayLink className="btn-secondary">{words.final.browse}</TodayLink>
              </div>
            </div>
          </div>
        </section>
      </main>
      <FindBar label={words.final.find} />
    </FinderProvider>
  );
}
