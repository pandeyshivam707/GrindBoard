/** Lightweight public shell labels; never import the curriculum or validators into Topbar. */
export const COMPANY_IDENTITIES = [
  { slug: "tcs", name: "TCS" },
  { slug: "infosys", name: "Infosys" },
  { slug: "capgemini", name: "Capgemini" },
  { slug: "jpmorgan-chase", name: "JPMorgan Chase" },
  { slug: "oracle", name: "Oracle" },
] as const;

export function getCompanyIdentity(slug: string) {
  return COMPANY_IDENTITIES.find((entry) => entry.slug === slug);
}
