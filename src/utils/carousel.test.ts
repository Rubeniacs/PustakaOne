import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_BOOKS } from '../data/seedData';
import {
  buildSpotlightSlides,
  getNextCarouselIndex,
  getPrevCarouselIndex,
  SPOTLIGHT_CAROUSEL_LIMIT,
} from './carousel';

test('buildSpotlightSlides returns up to 4 available books ordered by popularity', () => {
  const slides = buildSpotlightSlides(INITIAL_BOOKS);
  assert.equal(slides.length, SPOTLIGHT_CAROUSEL_LIMIT);
  assert.equal(slides[0].book.title, 'Atomic Habits');
  assert.equal(slides[0].kicker, 'Terpopuler #1');
  assert.equal(slides.every((s) => s.book.available), true);
  assert.ok(slides[0].book.borrowCount >= slides[1].book.borrowCount);
  assert.ok(slides[1].book.borrowCount >= slides[2].book.borrowCount);
  assert.ok(slides[2].book.borrowCount >= slides[3].book.borrowCount);
});

test('carousel navigation wraps cyclically in both directions', () => {
  assert.equal(getNextCarouselIndex(0, 4), 1);
  assert.equal(getNextCarouselIndex(3, 4), 0);
  assert.equal(getPrevCarouselIndex(0, 4), 3);
  assert.equal(getPrevCarouselIndex(2, 4), 1);
  assert.equal(getNextCarouselIndex(0, 0), 0);
});
