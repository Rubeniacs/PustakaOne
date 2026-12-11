import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialHostUpgradeDraft,
  evaluateHostUpgradeProgress,
  maskPayoutAccount,
  validateFirstBookStep,
  validateKtmStep,
  validatePayoutPactStep,
} from './hostUpgrade';

test('initial host upgrade draft starts at 0/3 progress and points to ktm step first', () => {
  const draft = createInitialHostUpgradeDraft('Lobby Fasilkom');
  const progress = evaluateHostUpgradeProgress(draft);

  assert.equal(progress.completedCount, 0);
  assert.equal(progress.totalSteps, 3);
  assert.equal(progress.percent, 0);
  assert.equal(progress.isReadyToActivate, false);
  assert.equal(progress.nextIncompleteStep, 'ktm');
});

test('step validators enforce KTM photo, 1 book + 2 ownership photos, and payout + host pact', () => {
  const draft = createInitialHostUpgradeDraft();

  // Step 1: KTM
  assert.ok(validateKtmStep(draft));
  draft.ktmPhoto = {
    previewUrl: null,
    capturedAt: '09:41 WIB',
    source: 'camera',
  };
  assert.equal(validateKtmStep(draft), null);

  // Step 2: First book + 2 physical photos
  assert.ok(validateFirstBookStep(draft));
  draft.bookTitle = 'Filosofi Teras';
  draft.bookAuthor = 'Henry Manampiring';
  draft.bookDeposit = 45000;
  // Still invalid without 2 physical photos
  assert.ok(validateFirstBookStep(draft));
  draft.bookPhotos = {
    frontCover: { previewUrl: null, capturedAt: '09:42 WIB', source: 'camera' },
    pageEdges: null,
  };
  assert.ok(validateFirstBookStep(draft));
  draft.bookPhotos.pageEdges = {
    previewUrl: null,
    capturedAt: '09:42 WIB',
    source: 'camera',
  };
  assert.equal(validateFirstBookStep(draft), null);

  // Step 3: Payout + Host-only pact
  assert.ok(validatePayoutPactStep(draft));
  draft.payoutAccount = '08123'; // too short
  assert.ok(validatePayoutPactStep(draft));
  draft.payoutAccount = '0812-7890-1234';
  assert.ok(validatePayoutPactStep(draft)); // pacts unchecked
  draft.pactOwnedBook = true;
  draft.pactFastResponse = true;
  assert.equal(validatePayoutPactStep(draft), null);

  // Full progress check
  const finalProgress = evaluateHostUpgradeProgress(draft);
  assert.equal(finalProgress.completedCount, 3);
  assert.equal(finalProgress.percent, 100);
  assert.equal(finalProgress.isReadyToActivate, true);
  assert.equal(finalProgress.nextIncompleteStep, null);
});

test('maskPayoutAccount obscures middle digits while preserving prefix and suffix', () => {
  assert.equal(maskPayoutAccount('0812-7890-1234'), '0812••••1234');
  assert.equal(maskPayoutAccount('123456'), '123456');
});
