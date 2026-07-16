# MicroMove Dashboard Typography Confirmation

**Project:** MicroMove Dashboard Redesign\
**Version:** 1.0\
**Status:** Approved for Development

## Dashboard Analysis

The supplied dashboard (1024×1536) presents a premium dark health-tech
SaaS aesthetic with glassmorphism cards, neon lime accents, circular KPI
widgets, and a clean enterprise layout. The typography should reinforce
clarity, trust, and hierarchy rather than appear decorative.

## Typography Goals

-   Excellent readability during long work sessions
-   Strong visual hierarchy
-   High contrast on dark backgrounds
-   Consistent metrics and timer display
-   Enterprise-grade healthcare SaaS appearance

## Approved Font System

### 1. Display Font

**Plus Jakarta Sans**

Use for: - Hero headline - Section titles - Health Score - KPI numbers -
Major CTAs

Weights: - 600 - 700 - 800

### 2. UI Font

**Inter**

Use for: - Navigation - Card titles - Body copy - Labels - Settings -
Notifications - Forms

Weights: - 400 - 500 - 600 - 700

### 3. Numeric Font

**JetBrains Mono**

Use for: - Countdown timer - Time values - Numeric statistics -
Technical values

Weights: - 700 - 800

## Recommended Scale

  Element           Font                  Weight   Size
  ----------------- ------------------- -------- ------
  Hero H1           Plus Jakarta Sans        800   56px
  Section Heading   Plus Jakarta Sans        700   28px
  Card Title        Inter                    600   20px
  Body              Inter                    400   16px
  Caption           Inter                    500   12px
  KPI Number        Plus Jakarta Sans        800   40px
  Health Score      Plus Jakarta Sans        800   64px
  Timer             JetBrains Mono           800   56px

## Letter Spacing

-   Hero: -2%
-   Headings: -1%
-   Body: 0%
-   Labels: +8% uppercase
-   Buttons: +1%

## Accessibility

-   Minimum body size: 16px
-   Minimum secondary text: 14px
-   WCAG AA contrast
-   1.5 line-height for paragraphs
-   Numeric displays use tabular alignment where available

## CSS Font Stack

``` css
--font-display: "Plus Jakarta Sans", Inter, system-ui, sans-serif;
--font-body: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
--font-mono: "JetBrains Mono", Consolas, monospace;
```

## Final Approval

  Category    Font
  ----------- -------------------
  Display     Plus Jakarta Sans
  Interface   Inter
  Numbers     JetBrains Mono

**Decision:** This typography system best matches the premium visual
language of the uploaded dashboard while maximizing readability and
consistency across desktop, tablet, and mobile.
