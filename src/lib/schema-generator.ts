
import { BASE_URL } from "./constants";
import { BUSINESS } from "./businessInfo";

interface SchemaOptions {
  /** Clean entity name (e.g. the service name) - used for the Service name/serviceType and the breadcrumb. */
  title: string;
  /** Title of the page itself (the SEO title). Defaults to `title`. */
  pageTitle?: string;
  description: string;
  slug: string;
  type?: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage" | "Service" | "Article" | "BlogPosting";
  faqs?: Array<{ question: string; answer: string }>;
  breadcrumbTitle?: string;
  isService?: boolean;
  image?: string;
  servicesList?: Array<{ name: string; description?: string }>;
  /** Only emitted when real dates are known - nothing is fabricated. */
  datePublished?: string;
  dateModified?: string;
  /** Rating shown in search results; managed in Admin > Reviews. Omitted entirely when not provided. */
  aggregateRating?: AggregateRatingInput;
  /** Public profile URLs (Admin > Settings > Social Media). Falls back to the built-in list when omitted. */
  sameAs?: string[];
}

export type AggregateRatingInput = { ratingValue: number; reviewCount: number } | null | undefined;

const BUSINESS_ID = `${BASE_URL}/#business`;

const HOMEPAGE_SERVICES: Array<{ name: string; slug: string }> = [
  { name: "Deep Tissue Massage", slug: "deep-tissue-massage-maryland" },
  { name: "Sports Massage", slug: "maryland-sports-massage-therapist" },
  { name: "Infrared Therapy", slug: "infrared-therapy-in-maryland" },
  { name: "Cupping Therapy", slug: "cupping-therapy-maryland" },
  { name: "Myofascial Release Therapy", slug: "myofascial-release-maryland" },
  { name: "Acupressure", slug: "acupressure-maryland" },
  { name: "Hot Towel Massage", slug: "hot-towel-massage-maryland" },
  { name: "Hot Stone Massage", slug: "hot-stone-massage-maryland" },
  { name: "Stretch Therapy", slug: "maryland-stretch-therapy" },
  { name: "Corrective Movement Therapy", slug: "corrective-movement-maryland" }
];

/**
 * ONE business entity used on every page (same @id, same name/address/phone/hours everywhere), so search engines
 * see a single consistent business instead of an Organization + LocalBusiness on inner pages and a different
 * LocalBusiness on the homepage. Values per the confirmed business details.
 */
function buildBusinessEntity(opts: { aggregateRating?: AggregateRatingInput; withOfferCatalog?: boolean; sameAs?: string[] } = {}) {
  const { aggregateRating, withOfferCatalog } = opts;
  const sameAs = Array.isArray(opts.sameAs) ? opts.sameAs : [...BUSINESS.sameAs];
  return {
    // "Organization" is named explicitly: some auditors (Semrush) only recognise the business as an
    // Organization when the type says so, even though LocalBusiness is one.
    "@type": ["Organization", "LocalBusiness", "MassageTherapist"],
    "@id": BUSINESS_ID,
    "name": BUSINESS.name,
    "url": `${BASE_URL}/`,
    "logo": {
      "@type": "ImageObject",
      "url": `${BASE_URL}/icons/icon-512.png`,
      "width": 512,
      "height": 512
    },
    "image": `${BASE_URL}/icons/icon-512.png`,
    "telephone": BUSINESS.phoneE164,
    "email": BUSINESS.email,
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": BUSINESS.phoneE164,
      "email": BUSINESS.email,
      "contactType": "customer service",
      "areaServed": "US",
      "availableLanguage": "English"
    },
    ...(sameAs.length ? { "sameAs": sameAs } : {}),
    "description": "410 Muscle Therapy provides personalized massage therapy, sports massage, performance recovery, mobility restoration, and specialized muscle therapy services in Timonium, Maryland.",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": BUSINESS.streetAddress,
      "addressLocality": BUSINESS.locality,
      "addressRegion": BUSINESS.region,
      "postalCode": BUSINESS.postalCode,
      "addressCountry": BUSINESS.country
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": BUSINESS.geo.latitude,
      "longitude": BUSINESS.geo.longitude
    },
    "openingHoursSpecification": BUSINESS.hours.map(h => ({
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": h.days.length === 1 ? h.days[0] : [...h.days],
      "opens": h.opens,
      "closes": h.closes
    })),
    ...(aggregateRating && aggregateRating.reviewCount > 0 ? {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": String(aggregateRating.ratingValue),
        "reviewCount": String(aggregateRating.reviewCount)
      }
    } : {}),
    "areaServed": [
      { "@type": "City", "name": "Timonium" },
      { "@type": "City", "name": "Lutherville" },
      { "@type": "City", "name": "Cockeysville" },
      { "@type": "City", "name": "Towson" },
      { "@type": "City", "name": "Hunt Valley" },
      { "@type": "AdministrativeArea", "name": "Baltimore County" }
    ],
    "priceRange": "$$",
    "knowsAbout": [
      "Deep Tissue Massage",
      "Sports Massage",
      "Infrared Therapy",
      "Cupping Therapy",
      "Myofascial Release Therapy",
      "Acupressure",
      "Hot Towel Massage",
      "Hot Stone Massage",
      "Stretch Therapy",
      "Corrective Movement Therapy",
      "Performance Recovery Specialist"
    ],
    ...(withOfferCatalog ? {
      "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": "Massage Therapy and Performance Recovery Services",
        "itemListElement": HOMEPAGE_SERVICES.map(s => ({
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": s.name,
            "url": `${BASE_URL}/${s.slug}/`
          }
        }))
      }
    } : {})
  };
}

const cleanText = (v: any) => String(v || "").replace(/<[^>]*>/g, "").trim();

function buildFaqEntities(faqs: Array<{ question?: string; answer?: string; q?: string; a?: string }> | undefined) {
  return (faqs || [])
    .filter(f => (f.question || (f as any).q) && (f.answer || (f as any).a))
    .map(f => ({
      "@type": "Question",
      "name": cleanText(f.question || (f as any).q),
      "acceptedAnswer": {
        "@type": "Answer",
        "text": cleanText(f.answer || (f as any).a)
      }
    }));
}

export function getHomepageSchemas(
  servicesList?: Array<{ name: string }>,
  faqs?: Array<{ question?: string; answer?: string; q?: string; a?: string }>,
  aggregateRating?: AggregateRatingInput,
  sameAs?: string[],
  dates?: { datePublished?: string; dateModified?: string }
) {
  void servicesList; // kept for call-site compatibility; the homepage offer catalog is fixed

  const websiteSchema = {
    "@type": "WebSite",
    "@id": `${BASE_URL}/#website`,
    "url": `${BASE_URL}/`,
    "name": "410 Muscle Therapy",
    "publisher": {
      "@id": BUSINESS_ID
    }
  };

  const webpageSchema = {
    "@type": "WebPage",
    "@id": `${BASE_URL}/#webpage`,
    "url": `${BASE_URL}/`,
    "name": "Performance Recovery Specialist Timonium | 410 Muscle Therapy",
    "isPartOf": {
      "@id": `${BASE_URL}/#website`
    },
    "about": {
      "@id": BUSINESS_ID
    },
    "mainEntity": {
      "@id": BUSINESS_ID
    },
    ...(dates?.datePublished ? { "datePublished": dates.datePublished } : {}),
    ...(dates?.dateModified ? { "dateModified": dates.dateModified } : {})
  };

  const homepageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      buildBusinessEntity({ aggregateRating, withOfferCatalog: true, sameAs }),
      websiteSchema,
      webpageSchema
    ]
  };

  let faqSchema: any = null;
  const entities = buildFaqEntities(faqs);
  if (entities.length > 0) {
    faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${BASE_URL}/#faq`,
      "mainEntity": entities
    };
  }

  return {
    homepageSchema,
    faqSchema
  };
}

export function generateSchema(options: SchemaOptions) {
  const {
    title,
    pageTitle,
    description,
    slug = "",
    type = "WebPage",
    faqs,
    breadcrumbTitle,
    isService,
    image,
    servicesList,
    datePublished,
    dateModified,
    aggregateRating,
    sameAs
  } = options;
  const safeSlug = String(slug || "");
  const normalizedSlug = safeSlug.startsWith('/') ? safeSlug : `/${safeSlug}`;
  const isRoot = normalizedSlug === '/' || normalizedSlug === '';

  if (isRoot) {
    return getHomepageSchemas(servicesList, faqs, aggregateRating, sameAs, { datePublished, dateModified });
  }

  const pageUrl = `${BASE_URL}${normalizedSlug.endsWith('/') ? normalizedSlug : `${normalizedSlug}/`}`;
  const webPageName = pageTitle || title;

  // 1. WebSite Schema
  const websiteSchema = {
    "@type": "WebSite",
    "@id": `${BASE_URL}/#website`,
    "url": `${BASE_URL}/`,
    "name": "410 Muscle Therapy",
    "publisher": { "@id": BUSINESS_ID }
  };

  // 2. BreadcrumbList Schema
  const pathSegments = (isService ? [safeSlug.replace(/^services\//, '').replace(/^\/+|\/+$/g, '')] : safeSlug.split('/')).filter(Boolean);
  const breadcrumbList = pathSegments.length > 0 ? {
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": `${BASE_URL}/`
      },
      ...(isService
        ? [
            { "@type": "ListItem", "position": 2, "name": breadcrumbTitle || title, "item": pageUrl }
          ]
        : pathSegments.map((segment, index) => {
            const url = `${BASE_URL}/${pathSegments.slice(0, index + 1).join('/')}/`;
            return {
              "@type": "ListItem",
              "position": index + 2,
              "name": index === pathSegments.length - 1 ? (breadcrumbTitle || title) : segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' '),
              "item": url
            };
          }))
    ]
  } : null;

  const dates = {
    ...(datePublished ? { "datePublished": datePublished } : {}),
    ...(dateModified ? { "dateModified": dateModified } : {}),
  };

  // 3. Page entity. For service pages the page itself is a WebPage about the Service (below).
  const mainEntitySchema: any = isService
    ? {
        "@type": "Service",
        "@id": `${pageUrl}#service`,
        "url": pageUrl,
        "name": title,
        "serviceType": title,
        "description": description,
        "provider": { "@id": BUSINESS_ID },
        "areaServed": { "@type": "AdministrativeArea", "name": "Baltimore County, Maryland" },
        ...(image ? { "image": image } : {}),
      }
    : {
        "@type": type,
        "@id": `${pageUrl}#${type.toLowerCase()}`,
        "url": pageUrl,
        "name": webPageName,
        "description": description,
        ...dates,
        "inLanguage": "en",
        "isPartOf": { "@id": `${BASE_URL}/#website` },
        "about": { "@id": BUSINESS_ID },
        ...(breadcrumbList ? { "breadcrumb": { "@id": `${pageUrl}#breadcrumb` } } : {}),
        ...(image ? {
          "image": {
            "@type": "ImageObject",
            "url": image
          },
          "primaryImageOfPage": {
            "@id": `${pageUrl}#primaryimage`
          }
        } : {})
      };

  // Service pages: a WebPage (named after the page's SEO title, nothing appended) that is about the Service.
  const servicePageSchema: any = isService ? {
    "@type": "WebPage",
    "@id": `${pageUrl}`,
    "url": pageUrl,
    "name": webPageName,
    "description": description,
    ...dates,
    "inLanguage": "en",
    "isPartOf": { "@id": `${BASE_URL}/#website` },
    "about": { "@id": `${pageUrl}#service` },
    "mainEntity": { "@id": `${pageUrl}#service` },
    ...(breadcrumbList ? { "breadcrumb": { "@id": `${pageUrl}#breadcrumb` } } : {}),
    ...(image ? { "primaryImageOfPage": { "@id": `${pageUrl}#primaryimage` } } : {})
  } : null;

  const graph: any[] = [
    buildBusinessEntity({ aggregateRating, sameAs }),
    websiteSchema
  ];

  if (breadcrumbList) {
    graph.push(breadcrumbList);
  }

  if (servicePageSchema) {
    graph.push(servicePageSchema);
  }

  graph.push(mainEntitySchema);

  if (image) {
    graph.push({
      "@type": "ImageObject",
      "@id": `${pageUrl}#primaryimage`,
      "url": image,
      "contentUrl": image
    });
  }

  const faqEntities = buildFaqEntities(faqs);
  if (faqEntities.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      "mainEntity": faqEntities
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph
  };
}

/**
 * Custom JSON-LD pasted into a page's SEO > Schema tab.
 * Accepts raw JSON (object or array) or one/several pasted <script type="application/ld+json"> blocks.
 * Returns the list of JSON-LD objects, or null when empty/invalid (the automatic schema is then used, so a typo can never break a page).
 */
export function parseCustomSchema(raw: any): any[] | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const text = raw.trim();
  const chunks: string[] = [];
  const scriptRe = /<script[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = scriptRe.exec(text)) !== null) chunks.push(m[1]);
  if (chunks.length === 0) chunks.push(text);
  const out: any[] = [];
  for (const c of chunks) {
    try {
      const v = JSON.parse(c.trim());
      if (Array.isArray(v)) out.push(...v); else out.push(v);
    } catch {
      return null;
    }
  }
  return out.filter((x) => x && typeof x === "object").length ? out : null;
}

/** JSON-LD safe to embed in a <script> tag (cannot close the tag early). */
export const serializeJsonLd = (value: any): string => JSON.stringify(value).replace(/</g, "\\u003c");

/** "replace" (default): the custom schema is the ONLY schema on that page. "append": it is added after the automatic one. */
export const customSchemaMode = (seo: any): "replace" | "append" => (seo?.schemaMode === "append" ? "append" : "replace");
