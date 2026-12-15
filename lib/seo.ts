import type { Metadata } from "next";
import { BRAND, SITE_URL, OG_IMAGE } from "./config";
import { CITIES } from "@/data/catalog";
import type { City, District, Faq, Subject } from "@/data/catalog";

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

interface PageMetaInput {
  title: string;
  description: string;
  path: string;
}

/** ميتاداتا موحّدة: canonical + Open Graph + Twitter لكل صفحة. */
export function pageMetadata({
  title,
  description,
  path,
}: PageMetaInput): Metadata {
  const url = absoluteUrl(path);
  const fullTitle = `${title} | ${BRAND.nameAr}`;
  return {
    title: fullTitle,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: BRAND.nameAr,
      locale: "ar_SA",
      type: "website",
      images: [{ url: absoluteUrl(OG_IMAGE), width: 1200, height: 630, alt: BRAND.nameAr }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [absoluteUrl(OG_IMAGE)],
    },
  };
}

/* ---------------- عناوين الصفحات ---------------- */

/** H1 صفحة المادة داخل مدينة أو حي: "معلمة لغة إنجليزية خصوصية في جدة" */
export function subjectHeading(subject: Subject, placeName: string): string {
  return `${subject.h1Prefix} ${placeName}`;
}

export function subjectPageTitle(
  subject: Subject,
  placeName: string
): string {
  return `${subject.h1Prefix} ${placeName}`;
}

export function subjectPageDescription(
  subject: Subject,
  placeName: string
): string {
  const kind = subject.kind === "program" ? "برنامج" : "دروس";
  return `${kind} ${subject.nameAr} في ${placeName} مع معلمين ومعلمات خبرة — ${subject.stages}. حصص حضورية أو أونلاين، ومتابعة دورية. تواصل عبر واتساب لترشيح المعلمة المناسبة.`;
}

/* ---------------- JSON-LD ---------------- */

type Json = Record<string, unknown>;

/**
 * الكيان الأساسي: خدمة معلمات خصوصيات تعمل في مناطق، لا منشأة لها مقرّ.
 *
 * النوع Organization لا LocalBusiness ولا EducationalOrganization:
 * - EducationalOrganization يصرّح بأننا مؤسسة تعليمية مرخّصة، وهو غير صحيح.
 * - LocalBusiness يقتضي مقرًّا يزوره العميل، ولا مقرّ لنا؛ وبلا عنوان حقيقي
 *   يبقى الحقل إما ناقصًا أو مُختلَقًا، وكلاهما أسوأ من عدم ادّعائه أصلًا.
 * ولذلك: لا address، والتغطية يعبّر عنها areaServed وحده.
 */
export function organizationSchema(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: BRAND.nameAr,
    alternateName: BRAND.nameEn,
    description: BRAND.tagline,
    url: SITE_URL,
    image: absoluteUrl(OG_IMAGE),
    telephone: `+${BRAND.whatsapp}`,
    // تُشتقّ من البيانات لا تُكتب يدويًا: القائمة الثابتة بقيت على
    // مدينتين بعد التوسّع إلى تسع.
    areaServed: CITIES.map((c) => ({ "@type": "City", name: c.nameAr })),
    contactPoint: {
      "@type": "ContactPoint",
      telephone: `+${BRAND.whatsapp}`,
      contactType: "customer service",
      availableLanguage: ["ar", "en"],
    },
  };
}

/**
 * تغطية الخدمة في مكان بعينه.
 *
 * كان هذا LocalBusiness لكل مدينة مع addressLocality باسم المدينة — أي
 * عنوان فرع لا وجود له. الخدمة تُقدَّم في منزل الطالب أو أونلاين، فلا فرع
 * في أي مدينة. البديل Service مرتبط بالمنظمة الأساسية عبر @id، مع
 * areaServed للمكان: يصف التغطية الحقيقية دون ادّعاء موقع.
 */
export function areaServiceSchema(city: City, district?: District): Json {
  const placeName = district ? `${district.nameArFull} — ${city.nameAr}` : city.nameAr;
  const path = district ? `/${city.slug}/${district.slug}` : `/${city.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${SITE_URL}${path}#service`,
    name: `${BRAND.nameAr} — ${placeName}`,
    serviceType: "دروس خصوصية",
    description: BRAND.tagline,
    url: absoluteUrl(path),
    image: absoluteUrl(OG_IMAGE),
    areaServed: {
      "@type": district ? "Place" : "City",
      name: placeName,
      ...(district ? {} : { addressRegion: city.region, addressCountry: "SA" }),
    },
    provider: { "@id": `${SITE_URL}/#organization` },
  };
}

export function serviceSchema(
  subject: Subject,
  placeName: string,
  path: string
): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${SITE_URL}${path}#service`,
    serviceType: subject.nameAr,
    name: `${subject.h1Prefix} ${placeName}`,
    description: subject.intro,
    url: absoluteUrl(path),
    areaServed: { "@type": "Place", name: placeName },
    provider: { "@id": `${SITE_URL}/#organization` },
    audience: { "@type": "EducationalAudience", educationalRole: "student" },
  };
}

export function faqSchema(faqs: Faq[], path: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${SITE_URL}${path}#faq`,
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbSchema(crumbs: Crumb[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}
