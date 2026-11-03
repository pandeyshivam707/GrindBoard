import { resolveStudyItem, studyItemHref } from "./catalog";

/** Explicit configured origin only; never infer a permanent link from a request/preview host.
 * Matches the existing Auth HTTPS/explicit-loopback rule without importing request/Auth code. */
export function canonicalCoreLessonUrl(
  configuredOrigin: string | undefined,
  subject: string,
  slug: string,
): string | null {
  if (!configuredOrigin) return null;
  const item = resolveStudyItem(subject, slug);
  if (!item) return null;
  try {
    const origin = new URL(configuredOrigin);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
    const placeholder = ["example.com", "example.org", "example.net"].some(
      (host) =>
        origin.hostname === host || origin.hostname.endsWith(`.${host}`),
    );
    if (
      (origin.protocol !== "https:" &&
        !(local && origin.protocol === "http:")) ||
      origin.username ||
      origin.password ||
      origin.pathname !== "/" ||
      origin.search ||
      origin.hash ||
      placeholder
    )
      return null;
    return new URL(studyItemHref(item), origin.origin).href;
  } catch {
    return null;
  }
}
