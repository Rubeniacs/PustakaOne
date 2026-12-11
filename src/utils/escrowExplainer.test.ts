import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ESCROW_EXPLAINER_STEPS,
  getEscrowProgressPercent,
  getNextEscrowStep,
  getPrevEscrowStep,
  isLastEscrowStep,
} from './escrowExplainer';

test('ESCROW_EXPLAINER_STEPS defines 4 ordered steps covering all Escrow concepts', () => {
  assert.equal(ESCROW_EXPLAINER_STEPS.length, 4);
  assert.deepEqual(
    ESCROW_EXPLAINER_STEPS.map((s) => s.stepNumber),
    [1, 2, 3, 4]
  );
  assert.deepEqual(
    ESCROW_EXPLAINER_STEPS.map((s) => s.animationKind),
    ['vault_hold', 'qris_lock', 'deadline_split', 'pst_refund']
  );
});

test('escrow explainer step helpers clamp bounds and compute progress percentages', () => {
  assert.equal(getNextEscrowStep(0), 1);
  assert.equal(getNextEscrowStep(3), 3);
  assert.equal(getPrevEscrowStep(0), 0);
  assert.equal(getPrevEscrowStep(2), 1);
  assert.equal(isLastEscrowStep(2), false);
  assert.equal(isLastEscrowStep(3), true);
  assert.equal(getEscrowProgressPercent(0), 25);
  assert.equal(getEscrowProgressPercent(1), 50);
  assert.equal(getEscrowProgressPercent(2), 75);
  assert.equal(getEscrowProgressPercent(3), 100);
});
