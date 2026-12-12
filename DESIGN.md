# Design system

## Direction

An English-language academic profile and reading archive. The visual identity is flat, concise, and analytical, guided by Intellectual Ambition, Relentless Exploration, and Strategic Realism. The supplied portrait, publication records, education, and notes provide the site's character.

## Color

| Token | Value | Role |
| --- | --- | --- |
| Paper | `#F8F9FC` | Main background |
| White | `#FFFFFF` | Embedded document and neutral content surfaces |
| Ink | `#172033` | Primary text |
| Blue | `#1E3A8A` | Links, icons, and structural emphasis |
| Violet | `#5B21B6` | Current navigation, manuscript status, and focus |
| Rule | `#D9DFEA` | Section separators |
| Muted | `#46516A` | Supporting text |

## Typography

- Baskervville Variable for the wordmark and page or section headings.
- Instrument Sans Variable for navigation, interface labels, and English body text.
- The device's Chinese sans-serif fallback for Chinese note content.
- KaTeX for mathematical notation and code fonts only for code samples.

## Layout

- A 72px top navigation with the active page marked by a 2px violet rule.
- About uses a 248px left profile column and a flexible research-content column on desktop.
- The content column is capped at 74 characters per line for prose and remains left aligned.
- Mobile moves the profile into the first content block and exposes navigation through a labeled menu button.
- Article pages use a reading column and a sticky table of contents on desktop. Mobile presents the table of contents as a disclosure.

## Components

- Publications appear as bibliographic entries separated by rules.
- Notes are organized in four sections and use English index labels. Existing course-note titles remain in Chinese.
- Paper and algorithm note bodies preserve their source language and technical formatting.
- Academic links use one 18px blue line icon and a visible text label.
- Panels use open space and separators. The site has no gradients, card grid, decorative illustration, or motion beyond native navigation behavior.

## Accessibility and responsive behavior

- Use semantic navigation, headings, ordered lists, descriptive image alternatives, and a skip link.
- Keep keyboard focus visible and respect reduced-motion preferences.
- Preserve math and tables within narrow screens using local horizontal overflow where needed.
- Use explicit image dimensions to avoid layout shifts.
