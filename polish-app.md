# The One — App Polish & Bug Report

**Review date:** 2 January 2027  
**Review target:** Local app at `http://localhost:5173/`  
**Review method:** Browser walkthrough of the landing page, demo letter, Terms, Privacy, Pricing/Expiry/Refunds, Contact/Grievance, and direct `/dashboard`, `/editor`, and `/admin` routes.

## Scope and confidence

This is a UI-level review. The grievance form was not submitted, and no age verification, sign-in, payment, or account action was completed. Authenticated editor/dashboard/admin behavior and post-submit confirmation states therefore remain unverified. Findings below distinguish directly observed issues from improvements that still need validation.

Priority guide: **P0** blocks trust or launch readiness; **P1** materially harms task completion or conversion; **P2** is polish, consistency, or quality work.

## Findings — highest impact first

### P0 — Replace the example abuse-report destination

- **Status:** Implemented and tested. Abuse links now open the grievance form with the card link prefilled; reports are persisted with a server-generated reference and acknowledgement deadline; admins have a PIN-verified review queue.
- **Observed:** The demo's **Report Abuse** link opens `mailto:grievance@example.com`, while a separate grievance form is available at `/grievance`.
- **Impact:** Reports can be sent to a placeholder address instead of the product's intake workflow; there is no visible ticket or case reference from the demo link.
- **Fix:** Route all abuse links to the grievance form, optionally preselecting the report category and carrying the card URL. After submission, show a ticket/reference ID and a clear next-step/SLA message; verify delivery and escalation operationally.
- **Acceptance:** Every report link opens the working form; no `example.com` or placeholder address is present in production; a test report yields a reference and receipt without exposing private card content.

### P0 — Remove legal and contact placeholders before launch

- **Status:** Implemented and tested in Terms, Privacy, Contact, and the shared legal footer; the public-source placeholder scan returns no matches.
- **Observed:** Terms, Contact, and legal footers still show placeholders for the operator's legal name, address/city, phone, grievance officer name/designation, and email domain. Terms also includes `[Aapka City]` for jurisdiction.
- **Impact:** Users cannot identify or reliably contact the operator, and published legal/contact pages look unfinished.
- **Fix:** Populate and verify every required operator/contact field; make email and phone links actionable; keep the same verified details across Terms, Contact, footer, and grievance acknowledgements. Do not publish fabricated values.
- **Acceptance:** Search all public routes for bracketed placeholders and `yourdomain.in`; the result is zero before production launch.

### P1 — Make pricing, refunds, and help discoverable from the landing page

- **Status:** Implemented and tested at a 390×844 viewport; all five footer links are visible, and Pricing/Refunds and Contact navigation open their intended pages.
- **Observed:** The landing view exposes Terms and Privacy links in the age-gate copy. It does not expose Contact, Pricing/Refunds, or Grievance links in the visible landing content. Those pages work when opened directly.
- **Impact:** Visitors must guess routes to understand price, expiry, refund conditions, or how to get help.
- **Fix:** Add a consistent, accessible footer (and a compact mobile equivalent) with Pricing/Refunds, Privacy, Terms, Contact, and Report Abuse links. Surface a concise pricing/expiry summary before the payment decision.
- **Acceptance:** Each trust/help page is reachable from every relevant public flow in one or two taps; the final payable total, validity, expiry/grace period, and refund conditions appear before payment confirmation.

### P1 — Finish the demo letter so it sells the real experience

- **Status:** Implemented and tested at desktop and 375×844 mobile viewports. The five-page demo uses original letter illustrations, has no blank titles or “Awaiting your photo” placeholder, and its sample copy and illustration captions are in Hinglish.
- **Observed:** The demo displays an **“Awaiting your photo”** empty-image panel and a later card section with a blank heading. Its sample letter is English while the surrounding interface is Hinglish.
- **Impact:** The first product preview reads as an unfinished draft and does not communicate the quality or consistency of a completed letter.
- **Fix:** Use an intentionally art-directed, rights-cleared sample image or a polished illustration; provide meaningful alt text. Give every page a non-empty title, and align sample copy with the selected interface language.
- **Acceptance:** The demo has no blank headings or accidental upload placeholders, and all pages look complete at common mobile and desktop widths.

### P1 — Preserve route intent when access requires sign-in

- **Status:** Implemented and tested on direct `/dashboard`, `/editor`, and `/admin` visits. Sender sign-in redirects carry a validated `returnTo` route; the returned sign-in prompt and signed-out admin denial were verified. An authenticated provider round-trip was not exercised without a test account.
- **Observed:** Direct unauthenticated visits to `/dashboard` and `/editor` show the landing page; `/admin` also resolves to `/`. The expected sign-in/authorization flow could not be exercised without authenticating.
- **Impact:** A user following a saved or shared deep link gets no explanation and may lose the intended destination.
- **Fix:** For sender routes, show a clear sign-in/age gate and preserve the requested path for return after authentication. For admin routes, use a deliberate unauthorized/not-found state rather than silently presenting the public landing page.
- **Acceptance:** Deep links show the correct access state, preserve the intended return path, and never expose private data to signed-out users.

### P2 — Resolve unused font preload warnings

- **Status:** Implemented and tested. Removed stale unhashed font preload paths; a fresh landing-page load now has zero console warnings, and the self-hosted Montserrat, Playfair Display, and Great Vibes fonts load normally through CSS when needed.
- **Observed:** Browser console warnings repeatedly report that the Montserrat, Playfair Display, Great Vibes, and Sacramento font files were preloaded but not used shortly after page load.
- **Impact:** Unneeded preloads can compete with critical assets and add avoidable network work; repeated warnings also obscure real errors.
- **Fix:** Preload only fonts actually used above the fold, load decorative/script fonts on demand, and keep font-display behavior resilient.
- **Acceptance:** A clean landing-page load produces no unused-preload warnings, and text remains legible while fonts load or when custom fonts fail.

### P2 — Make language and copy treatment consistent

- **Status:** Implemented and tested. Hinglish remains the default; a persistent Hinglish/English switch now covers Terms, Privacy, Pricing/Refunds, Contact, and Grievance. Verified English/Hinglish rendering, cross-page preference, and the mobile grievance layout at 390px.
- **Observed:** Navigation, legal pages, and much of the workflow use Hinglish, while the demo's letter copy and some labels use English.
- **Impact:** The voice feels inconsistent and can make important consent, pricing, or support information harder to understand.
- **Fix:** Choose a consistent default language per flow and provide a visible language switch if both audiences are intended. Keep legal, pricing, error, and confirmation messages in the same language as the surrounding flow.
- **Acceptance:** A user can complete the public journey without an unexplained language switch; translated labels and legal/help links remain equivalent.

### P2 — Add a systematic accessibility and responsive pass

- **Status:** Implemented and targeted-smoke-tested. Added skip navigation and focus styling, accessible landmarks/forms/progress, keyboard-managed native dialogs, reduced-motion handling, and mobile overflow improvements. The production build and `git diff --check` pass; keyboard skip navigation reaches the main landmark, demo and grievance routes have no horizontal overflow at 390px, grievance controls expose names, and a fresh public-page load has no console errors.
- **Still needs validation:** No authenticated editor/dashboard/admin workflow was available, so those modal interactions were not exercised in-browser. This was not a full assistive-technology audit; validate with a screen reader and measure contrast across every authenticated/editor state before claiming full WCAG 2.2 AA conformance.
- **Fix:** Test WCAG 2.2 AA contrast, visible focus, semantic headings/landmarks, keyboard-only operation, reduced motion, descriptive image alternatives, and form errors announced to assistive technology. Check touch targets and safe-area spacing on narrow mobile screens.
- **Acceptance:** No critical keyboard or screen-reader blockers; normal text meets 4.5:1 contrast and large text 3:1; forms identify errors beside the affected fields and announce them accessibly.

## Professional design principles to stand out

1. **Make the product promise tangible.** Lead with a complete, beautiful demo rather than an empty state; show the recipient experience and a concise “how it works” sequence.
2. **Use a recognizable, restrained visual system.** Preserve the romantic dark-and-gold identity, but reserve script typography for short accents. Use a highly readable body face, consistent spacing, a small color palette, and one clear primary action per screen.
3. **Earn trust at decision points.** Put real operator/support details, privacy, abuse reporting, price, expiry, and refunds where users need them—not only on standalone routes.
4. **Design for the recipient as well as the sender.** Keep the letter immersive and private, make loading/locked/expired states feel intentional, and give recipients a clear, safe way to reply or report abuse.
5. **Prefer clarity over pressure.** Use transparent pricing and optional add-ons, no preselected extras or fake urgency, and make consent and deletion choices understandable.
6. **Treat mobile as the primary experience.** Validate one-handed controls, readable line lengths, safe-area insets, image cropping, and performance in in-app browsers.
7. **Make failure states humane.** Provide useful empty, upload, network, payment, and submission states with recovery actions instead of silent redirects or dead ends.

## Compliance-informed design baseline

The required `dev/documents/legalCompliance.md` emphasizes accessible abuse/takedown handling, clear privacy and consent information, and transparent pricing/refund disclosures. The `dev/documents/developmentPlan.md` prioritizes a mobile-first viewer and sender workflow. These are used here as product-design requirements, not as independent legal advice or verification that any cited legal interpretation is current.
