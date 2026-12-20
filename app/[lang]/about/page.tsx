import { CalendarDays, Clock, FileText, Info, ListChecks, MessageCircleQuestion, Stamp, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Questions } from "@/components/questions";
import { RichText } from "@/components/rich-text";
import { QUESTIONS } from "@/lib/about/questions";
import { dateBandRows, minuteBandRows, priceRules, stepRows, workedExamples } from "@/lib/about/schedule";
import { formatLongDate } from "@/lib/day/header";
import { fill } from "@/lib/i18n/copy";
import { ABOUT } from "@/lib/i18n/copy/about";
import { alternatesOf, linkPath } from "@/lib/i18n/paths";
import { siteLanguage } from "@/lib/i18n/server";
import { defaultPricingConfig } from "@/lib/pricing/config";
import { MINUTES_PER_DAY } from "@/lib/pricing/minute";

// `/about`: what this is and is
// not, and the published price schedule the pricing spec requires (implementation requirement
// 5): the three things a price is made of, the glide, worked examples and the never-falls
// promise in its own words. Everything is read from the pricing config, so it prerenders,
// and in each of the site's languages.

// The range's end moves each January, and this page prerenders: it names the rule.
const { start } = defaultPricingConfig.claimable_range;

export async function generateMetadata(): Promise<Metadata> {
  const language = await siteLanguage();
  const { title, description } = ABOUT[language].meta;
  return { title, description, alternates: alternatesOf(language, "/about") };
}

export default async function AboutPage() {
  const language = await siteLanguage();
  const words = ABOUT[language];
  const { prices } = words;
  const facts = [
    { icon: Stamp, ...words.facts.once, text: fill(words.facts.once.text, { total: MINUTES_PER_DAY, start: formatLongDate(start, language) }) },
    { icon: Clock, ...words.facts.clock },
    { icon: FileText, ...words.facts.record },
  ];
  const minutes = minuteBandRows(defaultPricingConfig, language);
  const steps = stepRows(defaultPricingConfig, language);
  const dates = dateBandRows(defaultPricingConfig, language);
  const examples = workedExamples(defaultPricingConfig, language);
  const rules = priceRules(defaultPricingConfig, language);

  return (
    <main className="doc-page">
      <header className="doc-page__head">
        <p className="eyebrow">
          <Info aria-hidden="true" size={16} strokeWidth={1.75} />
          {words.eyebrow}
        </p>
        <h1 className="doc-page__title">{words.title}</h1>
        <p className="doc-page__lede">{words.lede}</p>
      </header>

      <ul className="doc-rules">
        {facts.map(({ icon: Icon, title, text }) => (
          <li key={title} className="doc-rule">
            <h2 className="doc-rule__title">
              <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
              {title}
            </h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>

      <section id="prices" className="doc-section" aria-labelledby="prices-title">
        <h2 id="prices-title" className="doc-section__title">
          <Tag aria-hidden="true" size={18} strokeWidth={1.75} />
          {prices.title}
        </h2>
        <div className="promise">
          <p className="promise__words">{prices.promise}</p>
          <p className="promise__reason">{prices.reason}</p>
        </div>

        <p className="doc-section__text">{prices.made}</p>
        <ol className="price-steps">
          <li>{prices.steps.take}</li>
          <li>{prices.steps.multiply}</li>
        </ol>

        {/* Only where a minute's own time of day changes what it costs. It does not, since
            M7.9, and a table of four identical rows would say less than none. */}
        {minutes.length > 0 && (
          <>
            <h3 className="schedule__title">
              <Clock aria-hidden="true" size={16} strokeWidth={1.75} />
              {prices.minute.title}
            </h3>
            <div className="schedule">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{prices.minute.name}</th>
                    <th scope="col">{prices.minute.which}</th>
                    <th scope="col" className="schedule__number">{prices.minute.perDay}</th>
                    <th scope="col" className="schedule__number">{prices.minute.price}</th>
                  </tr>
                </thead>
                <tbody>
                  {minutes.map((row) => (
                    <tr key={row.band}>
                      <th scope="row">{row.name}</th>
                      <td className={row.band === "pattern" || row.band === "signature" ? "schedule__times" : undefined}>{row.which}</td>
                      <td className="schedule__number">{row.perDay}</td>
                      <td className="schedule__number">{row.base}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <h3 className="schedule__title">
          <ListChecks aria-hidden="true" size={16} strokeWidth={1.75} />
          {prices.step.title}
        </h3>
        <p className="doc-section__text">{prices.step.text}</p>
        <div className="schedule">
          <table>
            <thead>
              <tr>
                <th scope="col">{prices.step.name}</th>
                <th scope="col">{prices.step.when}</th>
                <th scope="col" className="schedule__number">{prices.step.floor}</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((row) => (
                <tr key={row.band}>
                  <th scope="row">{row.name}</th>
                  <td>{row.when}</td>
                  <td className="schedule__number">{row.floor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="schedule__title">
          <CalendarDays aria-hidden="true" size={16} strokeWidth={1.75} />
          {prices.date.title}
        </h3>
        <p className="doc-section__text">{prices.date.text}</p>
        <div className="schedule">
          <table>
            <thead>
              <tr>
                <th scope="col">{prices.date.name}</th>
                <th scope="col">{prices.date.which}</th>
                <th scope="col" className="schedule__number">{prices.date.multiplier}</th>
              </tr>
            </thead>
            <tbody>
              {dates.map((row) => (
                <tr key={row.band}>
                  <th scope="row">{row.name}</th>
                  <td>{row.which}</td>
                  <td className="schedule__number">{row.multiplier}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="schedule__title">
          <Tag aria-hidden="true" size={16} strokeWidth={1.75} />
          {prices.examples.title}
        </h3>
        <div className="schedule">
          <table>
            <thead>
              <tr>
                <th scope="col">{prices.examples.minute}</th>
                <th scope="col">{prices.examples.date}</th>
                <th scope="col">{prices.examples.step}</th>
                <th scope="col">{prices.examples.sum}</th>
                <th scope="col" className="schedule__number">{prices.examples.price}</th>
              </tr>
            </thead>
            <tbody>
              {examples.map((row) => (
                <tr key={`${row.date} ${row.minute}`}>
                  <th scope="row" className="schedule__times">{row.minute}</th>
                  <td>{row.date}</td>
                  <td>{row.step}</td>
                  <td className="schedule__times">{row.calculation}</td>
                  <td className="schedule__number">{row.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="doc-rules">
          {rules.map(({ title, text }) => (
            <li key={title} className="doc-rule">
              <h4 className="doc-rule__title">{title}</h4>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="questions" className="doc-section" aria-labelledby="questions-title">
        <h2 id="questions-title" className="doc-section__title">
          <MessageCircleQuestion aria-hidden="true" size={18} strokeWidth={1.75} />
          {words.questions}
        </h2>
        <div className="doc-section__body">
          <Questions questions={QUESTIONS[language]} />
        </div>
      </section>

      <p className="doc-page__note">
        <RichText text={words.note} parts={{ privacy: (name) => <Link href={linkPath(language, "/privacy")}>{name}</Link> }} />
      </p>
    </main>
  );
}
