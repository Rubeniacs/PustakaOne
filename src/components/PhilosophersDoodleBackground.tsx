import { memo } from 'react';
import { PHILOSOPHERS_100 } from '../data/philosophers100';

/**
 * Subtle editorial intellectual doodle wallpaper used inside the Android app
 * (Onboarding & Login/Sign Up), matching the refined Alabaster doodle backdrop
 * behind the studio stage (Marx, Adam Smith, Jeremy Bentham, Socrates, Russell,
 * Nietzsche, Kant, Plato, open books, quills, spectacles, and laurels).
 */
export const PhilosophersDoodleBackground = memo(function PhilosophersDoodleBackground() {
  return (
    <div
      data-testid="philosophers-doodle-bg"
      data-figure-count={PHILOSOPHERS_100.length}
      className="absolute inset-0 overflow-hidden pointer-events-none select-none alabaster-doodle-inapp"
      aria-hidden="true"
    />
  );
});
