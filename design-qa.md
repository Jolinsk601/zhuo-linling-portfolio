# Article detail design QA

- Source visual truth: `/var/folders/yk/mxj7vph933s07tstywnzcsm40000gn/T/codex-clipboard-97b9ac3c-456c-4f08-bff8-05a0b6eeead7.png`
- Implementation: local article detail page on `codex/ios-transparent-hero`
- Reference system: Heti 0.9.6 Chinese typography rules, adapted to the site's existing visual language
- States checked: published article loaded from Supabase
- Viewports checked: desktop 1440×1000 and mobile 390×844

## Comparison

The annotated source requested three independent horizontal regions: a wide title region, a separate cover-image region, and a separate readable body region. The implementation now follows that hierarchy. The title uses the full page grid rather than the body measure, the cover is centered in its own wider container, and the prose is constrained to an 820px reading column.

## Findings and fixes

1. The original title and body shared a narrow 920px container. Split the generated DOM into header, cover, and body regions.
2. The first mobile pass broke the title into too many lines. Reduced the mobile display size and tightened its spacing.
3. The first desktop pass remained too poster-like. Reduced the desktop fluid maximum so long titles generally settle into two lines.
4. Applied Chinese-first typography to article prose while retaining the site's violet accents, paper background, and sans-serif heading voice.
5. Added resilient styles for lists, quotations, code, tables, dividers, links, and inline images.
6. Verified the published article loads, navigation remains present, the cover renders, the full body is available, and the browser console reports no warnings or errors.

final result: passed
