# Frontend Mentor - Meet landing page solution

This is my solution to the [Meet landing page challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/meet-landing-page-rbTDS6OUR).

A responsive landing page for a fictional video conferencing platform, built with semantic HTML and CSS, with a focus on accessibility, responsive design, and maintainable code.

## Screenshot

![Meet landing page screenshot](./screenshot.png)

## Links

- [Live site on GitHub Pages](https://yehudahason.github.io/Meet-landing-page/)
- [Source code on GitHub](https://github.com/yehudahason/Meet-landing-page)

## Features

- Responsive layouts for mobile, tablet, and desktop.
- Responsive hero artwork, image gallery, and footer backgrounds.
- Keyboard-accessible navigation to the features section.
- Accessible download controls that explain why downloads are unavailable in this demo.
- No JavaScript or framework required to use the page.

## Built with

- Semantic HTML5
- CSS custom properties
- Flexbox and CSS Grid
- Mobile-first responsive design
- Red Hat Display typography
- Node.js built-in test runner
- Playwright and axe-core for browser and accessibility testing

## Accessibility

- Logical heading hierarchy and semantic page landmarks.
- Skip-to-content navigation and visible keyboard focus indicators.
- Appropriate alternative text for meaningful images.
- WCAG AA color contrast improvements.
- Support for 200% text resizing and small viewport widths.
- Windows forced-colors mode support.
- Clear disabled states and explanatory text for unavailable actions.

## Getting started

Clone the repository:

```bash
git clone https://github.com/yehudahason/Meet-landing-page.git
cd Meet-landing-page
```

Open `index.html` directly in your browser, or use a local static server. The page has no build step or runtime npm dependencies.

## Testing

Install the development dependencies and Chromium:

```bash
npm ci
npx playwright install chromium
```

Run the static and browser tests:

```bash
npm test
npm run test:browser
```

The test suite includes **3 static tests and 7 browser tests** covering:

- Local asset paths and color contrast.
- Semantic structure and accessible image alternatives.
- Keyboard navigation and focus management.
- Responsive layouts across eight viewport widths.
- Functionality with JavaScript disabled.
- 200% text resizing and forced-colors support.
- Automated WCAG A/AA accessibility checks with axe-core.

All 10 tests passed in local testing. Automated accessibility tests are not a substitute for manual testing with assistive technology.

## What I learned

- How to preserve an existing visual design while improving accessibility and responsiveness.
- How to structure a landing page with semantic landmarks, logical headings, and native HTML controls.
- How to use CSS custom properties and reusable classes to maintain a consistent design.
- How to build flexible layouts that reflow without clipping at small screen sizes or larger text sizes.
- How to improve contrast over photographic backgrounds and support system color preferences.
- How to automate keyboard, responsive layout, and accessibility regression tests using Playwright and axe-core.

## Author

Coded by [Yehuda Hason](https://www.frontendmentor.io/profile/yehudahason).
