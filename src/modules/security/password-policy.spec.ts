import { BadRequestException } from '@nestjs/common';
import { validatePassword } from './password-policy';

describe('Password Policy', () => {
  it('should accept a valid password', () => {
    expect(() =>
      validatePassword('QaryatiSecure2026!')
    ).not.toThrow();
  });

  it('should reject passwords shorter than 8 characters', () => {
    expect(() =>
      validatePassword('abc123')
    ).toThrow(BadRequestException);
  });

  it('should reject passwords longer than 128 characters', () => {
    expect(() =>
      validatePassword('a'.repeat(129))
    ).toThrow(BadRequestException);
  });

  it('should reject common passwords', () => {
    expect(() =>
      validatePassword('password123')
    ).toThrow(BadRequestException);
  });

  it('should reject common numeric passwords', () => {
    expect(() =>
      validatePassword('12345678')
    ).toThrow(BadRequestException);
  });

  it('should reject common passwords regardless of case', () => {
    expect(() =>
      validatePassword('PASSWORD123')
    ).toThrow(BadRequestException);
  });

  it('should reject common passwords with surrounding spaces', () => {
    expect(() =>
      validatePassword('  password123  ')
    ).toThrow(BadRequestException);
  });

  it('should accept a password of exactly 8 characters', () => {
    expect(() =>
      validatePassword('Qr7!mK2z')
    ).not.toThrow();
  });

  it('should accept a password of exactly 128 characters', () => {
    expect(() =>
      validatePassword('Qr7!mK2z'.repeat(16))
    ).not.toThrow();
  });
});