import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateCapturedObject,
  type ImageQualityMetrics,
} from './objectVerification';

const GOOD_QUALITY: ImageQualityMetrics = {
  width: 960,
  height: 1280,
  meanLuminance: 138,
  contrastStdDev: 48,
  sharpnessScore: 22,
  edgeDensity: 0.14,
  stripeScore: 0.28,
};

test('rejects dark, blank, flat, or blurry photos before accepting any object', () => {
  const dark = evaluateCapturedObject({
    target: 'frontCover',
    quality: { ...GOOD_QUALITY, meanLuminance: 12 },
  });
  assert.equal(dark.valid, false);
  assert.ok(dark.reason.toLowerCase().includes('gelap'));

  const flatWall = evaluateCapturedObject({
    target: 'frontCover',
    quality: { ...GOOD_QUALITY, contrastStdDev: 6, edgeDensity: 0.005 },
  });
  assert.equal(flatWall.valid, false);
  assert.ok(flatWall.reason.toLowerCase().includes('polos'));

  const blurry = evaluateCapturedObject({
    target: 'ktm',
    quality: { ...GOOD_QUALITY, sharpnessScore: 2.1 },
  });
  assert.equal(blurry.valid, false);
  assert.ok(blurry.reason.toLowerCase().includes('buram'));
});

test('frontCover accepts real books via ML Kit and rejects unrelated objects like cups or selfies', () => {
  const realBook = evaluateCapturedObject({
    target: 'frontCover',
    quality: GOOD_QUALITY,
    expectedBookTitle: 'Atomic Habits',
    nativeVision: {
      labels: [
        { text: 'Book', confidence: 0.91 },
        { text: 'Publication', confidence: 0.84 },
      ],
      recognizedText: 'ATOMIC HABITS\nJAMES CLEAR',
      textBlockCount: 2,
    },
  });
  assert.equal(realBook.valid, true);
  assert.ok(realBook.badgeLabel.includes('Sampul Cocok'));

  const randomCup = evaluateCapturedObject({
    target: 'frontCover',
    quality: GOOD_QUALITY,
    nativeVision: {
      labels: [
        { text: 'Cup', confidence: 0.88 },
        { text: 'Coffee', confidence: 0.74 },
      ],
      recognizedText: '',
      textBlockCount: 0,
    },
  });
  assert.equal(randomCup.valid, false);
  assert.ok(randomCup.reason.includes('Gelas'));

  const selfie = evaluateCapturedObject({
    target: 'frontCover',
    quality: GOOD_QUALITY,
    nativeVision: {
      labels: [
        { text: 'Selfie', confidence: 0.93 },
        { text: 'Person', confidence: 0.89 },
      ],
      recognizedText: '',
      textBlockCount: 0,
    },
  });
  assert.equal(selfie.valid, false);
  assert.ok(selfie.reason.includes('Selfie'));
});

test('pageEdges accepts book paper stack and rejects random objects', () => {
  const realPages = evaluateCapturedObject({
    target: 'pageEdges',
    quality: GOOD_QUALITY,
    nativeVision: {
      labels: [
        { text: 'Paper', confidence: 0.82 },
        { text: 'Book', confidence: 0.76 },
      ],
      recognizedText: '',
      textBlockCount: 0,
    },
  });
  assert.equal(realPages.valid, true);

  const keyboard = evaluateCapturedObject({
    target: 'pageEdges',
    quality: GOOD_QUALITY,
    nativeVision: {
      labels: [{ text: 'Keyboard', confidence: 0.91 }],
      recognizedText: 'QWERTY',
      textBlockCount: 1,
    },
  });
  assert.equal(keyboard.valid, false);
  assert.ok(keyboard.reason.includes('Keyboard'));
});

test('ktm accepts real student ID with NIM/Unsri text and rejects arbitrary photos', () => {
  const realKtm = evaluateCapturedObject({
    target: 'ktm',
    quality: GOOD_QUALITY,
    nativeVision: {
      labels: [
        { text: 'Identity document', confidence: 0.79 },
        { text: 'Person', confidence: 0.65 },
      ],
      recognizedText:
        'UNIVERSITAS SRIWIJAYA\nKARTU TANDA MAHASISWA\n09031282429001\nSISTEM INFORMASI',
      textBlockCount: 4,
    },
  });
  assert.equal(realKtm.valid, true);
  assert.ok(realKtm.badgeLabel.includes('KTM'));

  const randomShoe = evaluateCapturedObject({
    target: 'ktm',
    quality: GOOD_QUALITY,
    nativeVision: {
      labels: [{ text: 'Shoe', confidence: 0.92 }],
      recognizedText: '',
      textBlockCount: 0,
    },
  });
  assert.equal(randomShoe.valid, false);
  assert.ok(randomShoe.reason.includes('Sepatu'));

  const randomNoText = evaluateCapturedObject({
    target: 'ktm',
    quality: GOOD_QUALITY,
    nativeVision: {
      labels: [{ text: 'Table', confidence: 0.7 }],
      recognizedText: '',
      textBlockCount: 0,
    },
  });
  assert.equal(randomNoText.valid, false);
});
