import { BadRequestException } from '@nestjs/common';

const COMMON_PASSWORDS = new Set([
  'password',
  'password123',
  'password1234',
  '12345678',
  '123456789',
  '1234567890',
  '12345678910',
  'qwerty123',
  'qwerty12345',
  'qwertyuiop',
  'admin123',
  'admin1234',
  'administrator',
  'letmein123',
  'welcome123',
  'iloveyou',
  'abcdefgh',
  '11111111',
  '00000000',
]);

export function validatePassword(password: string): void {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128
  ) {
    throw new BadRequestException(
      'Password must contain between 8 and 128 characters',
    );
  }

  const normalizedPassword = password.trim().toLowerCase();

  if (COMMON_PASSWORDS.has(normalizedPassword)) {
    throw new BadRequestException(
      'Common passwords are not allowed',
    );
  }
}