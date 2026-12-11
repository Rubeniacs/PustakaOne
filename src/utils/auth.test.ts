import test from 'node:test';
import assert from 'node:assert/strict';
import { PHILOSOPHERS_100 } from '../data/philosophers100';
import {
  getPasswordStrength,
  isValidUnsriEmail,
  validateLoginInput,
  validateOtpCode,
  validateSignUpStep1,
  validateSignUpStep2,
} from './auth';

test('PHILOSOPHERS_100 contains exactly 100 unique thinkers including Marx, Adam Smith, Bentham, and Russell', () => {
  assert.equal(PHILOSOPHERS_100.length, 100);
  const names = new Set(PHILOSOPHERS_100.map((p) => p.name));
  assert.equal(names.size, 100);
  assert.ok(names.has('Karl Marx'));
  assert.ok(names.has('Adam Smith'));
  assert.ok(names.has('Jeremy Bentham'));
  assert.ok(names.has('Bertrand Russell'));
  assert.ok(names.has('Socrates'));
  assert.ok(names.has('Immanuel Kant'));
});

test('isValidUnsriEmail accepts @student.unsri.ac.id and @unsri.ac.id only', () => {
  assert.equal(isValidUnsriEmail('09031282429001@student.unsri.ac.id'), true);
  assert.equal(isValidUnsriEmail('dosen@unsri.ac.id'), true);
  assert.equal(isValidUnsriEmail('user@gmail.com'), false);
  assert.equal(isValidUnsriEmail('invalid-email'), false);
});

test('validateLoginInput rejects empty/malformed credentials and accepts valid input', () => {
  assert.ok(validateLoginInput({ email: '', password: 'password123' }));
  assert.ok(validateLoginInput({ email: 'not-an-email', password: 'password123' }));
  assert.ok(validateLoginInput({ email: 'raka@gmail.com', password: '123' }));
  assert.equal(
    validateLoginInput({
      email: '09031282429001@student.unsri.ac.id',
      password: 'password123',
    }),
    null
  );
});

test('validateSignUpStep1 enforces dual email (Unsri + personal) and password rules', () => {
  assert.ok(
    validateSignUpStep1({
      campusEmail: 'raka@gmail.com',
      personalEmail: 'raka.asli@gmail.com',
      password: 'password123',
    })
  );
  assert.ok(
    validateSignUpStep1({
      campusEmail: '09031282429001@student.unsri.ac.id',
      personalEmail: '09031282429001@student.unsri.ac.id',
      password: 'password123',
    })
  );
  assert.equal(
    validateSignUpStep1({
      campusEmail: '09031282429001@student.unsri.ac.id',
      personalEmail: 'raka.pratama@gmail.com',
      password: 'Password!24',
    }),
    null
  );
});

test('validateSignUpStep2 and validateOtpCode validate identity and 6-digit OTP + pledge', () => {
  assert.ok(
    validateSignUpStep2({
      fullName: 'A',
      jurusan: 'SI',
      angkatan: '2024',
      address: 'Indralaya',
    })
  );
  assert.equal(
    validateSignUpStep2({
      fullName: 'Raka Pratama',
      jurusan: 'Sistem Informasi',
      angkatan: 'Angkatan 2024',
      address: 'Jl. Nusantara No. 14, Indralaya',
    }),
    null
  );

  assert.ok(validateOtpCode('12345', true));
  assert.ok(validateOtpCode('123456', false));
  assert.equal(validateOtpCode('123456', true), null);

  assert.equal(getPasswordStrength('abc123').level, 2);
  assert.equal(getPasswordStrength('Pustaka!2026').level, 3);
});
