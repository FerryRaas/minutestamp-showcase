import { ChevronDown } from "lucide-react";

import type { Question } from "@/lib/about/questions";

// The questions as a list of disclosures, the first open (the home page, and /about).
export function Questions({ questions }: { questions: readonly Question[] }) {
  return (
    <div className="faq__list">
      {questions.map(({ question, answer }, index) => (
        <details key={question} className="faq__item" open={index === 0}>
          <summary>
            {question}
            <ChevronDown aria-hidden="true" size={16} strokeWidth={1.75} />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}
