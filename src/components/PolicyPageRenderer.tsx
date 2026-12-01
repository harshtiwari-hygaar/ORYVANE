import type { Metadata } from "next";
import Link from "next/link";
import { getPolicyByPath } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";
import { buildOrganizationJsonLd, buildBreadcrumbJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { FaqAccordion } from "@/components/FaqAccordion";

export function buildPolicyMetadata(path: string): Metadata {
  const policy = getPolicyByPath(path);
  const siteUrl = getSiteUrl();
  if (!policy) return {};
  return {
    title: policy.seo.title,
    description: policy.seo.description,
    keywords: policy.seo.keywords || undefined,
    robots: policy.seo.robots || undefined,
    alternates: {
      canonical: `${siteUrl}${policy.path}`,
      languages: {
        "x-default": `${siteUrl}${policy.path}`,
      },
    },
  };
}

export function PolicyPageRenderer({ path }: { path: string }) {
  const policy = getPolicyByPath(path);
  if (!policy) return null;

  const siteUrl = getSiteUrl();
  const orgLd = buildOrganizationJsonLd(siteUrl);
  const lastBreadcrumbName = policy.h1 || policy.seo.title.split("|")[0].trim();
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", item: `${siteUrl}/` },
    { name: lastBreadcrumbName, item: `${siteUrl}${policy.path}` },
  ]);

  const ogTitle = policy.seo.og["og:title"]?.[0];
  const ogDescription = policy.seo.og["og:description"]?.[0];
  const ogUrl = policy.seo.og["og:url"]?.[0]
    ? `${siteUrl}${policy.path}`
    : undefined;

  return (
    <>
      {ogTitle && <meta property="og:title" content={ogTitle} />}
      {ogDescription && <meta property="og:description" content={ogDescription} />}
      {ogUrl && <meta property="og:url" content={ogUrl} />}

      <JsonLd data={orgLd} />
      {policy.n === "29" && <JsonLd data={breadcrumbLd} />}

      <div className="mx-auto max-w-5xl px-4 py-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-gray-500">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-black">
                Home
              </Link>
            </li>
            <li>/</li>
            <li className="font-semibold text-gray-900">{lastBreadcrumbName}</li>
          </ol>
        </nav>

        {policy.n === "29" ? (
          <div>
            <h1 className="lower-header mb-6 text-2xl sm:text-3xl font-bold uppercase tracking-wide text-gray-900">
              {policy.h1 || "Jeans Fit Guide"}
            </h1>
            <div className="space-y-4">
              {policy.fit_banners.map((banner, idx) => (
                <div key={idx} className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                  <Link href="/new-arrivals/men?category=jeans" className="block">
                    <img
                      src={banner.src}
                      alt={banner.alt}
                      className="w-full h-auto object-cover"
                    />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ) : policy.n === "28" ? (
          <div>
            <h1 className="mb-6 text-2xl sm:text-3xl font-bold uppercase tracking-wide text-gray-900">
              {policy.h1 || "FAQs"}
            </h1>
            <FaqAccordion faqs={policy.faqs} />
          </div>
        ) : (
          <article className="rounded-lg border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
            {policy.h1 && (
              <h1 className="mb-6 border-b border-gray-200 pb-4 text-2xl sm:text-3xl font-bold uppercase tracking-wide text-gray-900">
                {policy.h1}
              </h1>
            )}
            <div
              className="policy-prose space-y-4 text-sm leading-relaxed text-gray-700 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-gray-900 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-gray-900 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-red-700 [&_a]:underline [&_.topic-title]:mt-6 [&_.topic-title]:block [&_.topic-title]:text-base [&_.topic-title]:font-bold [&_.topic-title]:text-gray-900 [&_.flex_box]:grid [&_.flex_box]:sm:grid-cols-2 [&_.flex_box]:gap-6 [&_.flex_box]:mt-6 [&_.call_container]:rounded-lg [&_.call_container]:border [&_.call_container]:border-gray-200 [&_.call_container]:p-5 [&_.call_container]:bg-gray-50 [&_.content-container]:mt-8 [&_.content-container]:grid [&_.content-container]:sm:grid-cols-2 [&_.content-container]:gap-6 [&_.content-container]:items-center [&_.content-container_img]:rounded-lg [&_.content-container_img]:w-full"
              dangerouslySetInnerHTML={{ __html: policy.body_html }}
            />
          </article>
        )}
      </div>
    </>
  );
}
