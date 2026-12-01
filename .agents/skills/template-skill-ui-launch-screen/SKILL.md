---
name: template-skill-ui-launch-screen
description: Maintain minimal and branded launch presentation and exit behavior.
---

# Launch screen

Import `LaunchScreen` from `@components/ui`.
Source: [launch-screen/](../../../src/components/ui/launch-screen/).

- Required: `exiting`, `onExitComplete`. Optional: `onReady`,
  `mode: 'minimal' | 'branded'`; direct callers default to branded.
  The root passes the configured brand's `presentation.launch`.
- Minimal renders native loading without artwork, hold or slide; completion
  requires layout, foreground activity and `exiting`.
- Branded centers the configured artwork and keeps the app name in its accessible
  loading label. The cancellable two-second foreground hold starts after layout
  and artwork readiness, overlapping page preparation. The two-second upward
  slide starts once the page is ready. Backgrounding pauses the hold and cancels
  the slide at the current offset; resume continues. Guard duplicate completion.
- Reduced motion retains the branded hold, freezes artwork and skips the slide.
  Enabling it during exit completes after the hold. Pause Lottie when inactive.
- Keep artwork in `RNHostView` and text in native content. Preserve bundled
  asset selection and static imports in existing brand configuration.
- The splash edge uses private `LaunchWave` cached paths and
  `LAUNCH_WAVE_HEIGHT`; it does not depend on page headers or their contours.
  It respects activity/reduced motion and keeps moving during the branded slide.

## Root readiness boundary

Startup state belongs to the root; this component owns presentation.

- Restore appearance, language, motion and device preferences concurrently with
  fonts. The template root has no auth restoration; the existing `(auth)` route
  group owns session restoration and recovery readiness.
  Mount the overlay after appearance and font readiness/fallback.
- `onReady` follows overlay native layout and, for Lottie, a load, failure or
  bounded timeout. The root can then hide the native splash.
  Set `exiting` only after a usable page or recovery frame lays out underneath.
- Successful `app-ready` requires resolved fonts/fallback, hydrated preferences
  and language, initial usable page layout and overlay exit.
- Preserve branded `app-brand-screen`, `app-brand-artwork`, `app-brand-version`
  and minimal `app-launch-minimal` selectors.

Verify the configured brand, cold start, font fallback, background
resume and reduced motion on native devices. Static checks do not verify
startup timing or rendering.
