import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getNextOnboardingStep,
  getOnboardingProgressPercent,
  getPrevOnboardingStep,
  isLastOnboardingStep,
  ONBOARDING_STEPS,
} from './onboarding.ts';

test('ONBOARDING_STEPS defines exactly 4 ordered steps covering all animations', () => {
  assert.equal(ONBOARDING_STEPS.length, 4);
  assert.deepEqual(
    ONBOARDING_STEPS.map((s) => s.stepNumber),
    [1, 2, 3, 4]
  );
  assert.deepEqual(
    ONBOARDING_STEPS.map((s) => s.animationKind),
    ['reading', 'dual_role', 'escrow_qris', 'verified_campus']
  );
  for (const step of ONBOARDING_STEPS) {
    assert.ok(step.title.length > 8);
    assert.ok(step.description.length > 20);
  }
});

test('step navigation helpers clamp bounds and report progress accurately', () => {
  assert.equal(getNextOnboardingStep(0), 1);
  assert.equal(getNextOnboardingStep(2), 3);
  assert.equal(getNextOnboardingStep(3), 3);
  assert.equal(getPrevOnboardingStep(0), 0);
  assert.equal(getPrevOnboardingStep(3), 2);

  assert.equal(isLastOnboardingStep(0), false);
  assert.equal(isLastOnboardingStep(2), false);
  assert.equal(isLastOnboardingStep(3), true);

  assert.equal(getOnboardingProgressPercent(0), 25);
  assert.equal(getOnboardingProgressPercent(1), 50);
  assert.equal(getOnboardingProgressPercent(2), 75);
  assert.equal(getOnboardingProgressPercent(3), 100);
});
