import { languageSchema, MEMBER_LIMITS, memberSegmentSchema } from '@strativu/shared';
import { z } from 'zod';

/**
 * Unsent sign-up form input, kept in sessionStorage so it survives switching the site language
 * (/az/signup → /en/signup remounts the form). Scoped to the tab and removed after a successful
 * registration.
 *
 * The password and consent are deliberately never stored: passwords never touch storage, and
 * consent must be given against the text in the language the person is reading.
 */
/**
 * Lenient on purpose: each field is checked on its own, and anything missing, `null` (e.g. an
 * unselected radio group) or invalid becomes `undefined` instead of discarding the whole draft.
 */
const lenient = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

const draftSchema = z.object({
  name: lenient(z.string().max(MEMBER_LIMITS.nameMax)),
  email: lenient(z.string().max(MEMBER_LIMITS.emailMax)),
  segment: lenient(memberSegmentSchema),
  interests: lenient(
    z.array(z.string().max(MEMBER_LIMITS.interestMax)).max(MEMBER_LIMITS.interestsMax),
  ),
  language: lenient(languageSchema),
  /** True once the person picked a language themselves; otherwise it follows the page locale. */
  languageChosen: lenient(z.boolean()),
});

export type SignupDraft = z.infer<typeof draftSchema>;

const STORAGE_KEY = 'strativu:signup-draft';

export function loadSignupDraft(): SignupDraft | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveSignupDraft(draft: SignupDraft): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Storage can be unavailable (private mode, blocked storage). The draft is a convenience.
  }
}

export function clearSignupDraft(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: see saveSignupDraft.
  }
}
