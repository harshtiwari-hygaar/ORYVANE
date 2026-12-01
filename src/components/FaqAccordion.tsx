"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function FaqAccordion({
  faqs,
}: {
  faqs: { question: string; answer: string }[];
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
      {faqs.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.question} className="accordion-block px-5">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between py-4 text-left"
            >
              <h4 className="accord-title text-sm font-extrabold text-gray-900 sm:text-base">
                {item.question}
              </h4>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-gray-500" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
              )}
            </button>
            <div
              className={`accord-content pb-4 text-sm leading-relaxed text-gray-700 ${
                isOpen ? "show block" : "hidden"
              }`}
            >
              <p className="whitespace-pre-line">{item.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
