
import {
  PopulationRules,
  PopulationRuleError,
} from './population.rules';

describe('PopulationRules', () => {
  describe('validateValue', () => {
    it.each([1, 100, 5000])(
      'should accept positive integer %s',
      (value) => {
        expect(() =>
          PopulationRules.validateValue(value),
        ).not.toThrow();
      },
    );

    it.each([0, -100, 2.5, NaN, Infinity])(
      'should reject invalid population value %s',
      (value) => {
        expect(() =>
          PopulationRules.validateValue(value),
        ).toThrow(PopulationRuleError);
      },
    );
  });

  describe('validateYear', () => {
    const currentYear = new Date().getFullYear();

    it.each([1800, 1950, 2000, currentYear])(
      'should accept valid year %s',
      (year) => {
        expect(() =>
          PopulationRules.validateYear(year),
        ).not.toThrow();
      },
    );

    it.each([1799, currentYear + 1, 2020.5])(
      'should reject invalid year %s',
      (year) => {
        expect(() =>
          PopulationRules.validateYear(year),
        ).toThrow(PopulationRuleError);
      },
    );
  });

  describe('validateSource', () => {
    it('should accept an existing source ID value', () => {
      expect(() =>
        PopulationRules.validateSource('source-1'),
      ).not.toThrow();
    });

    it.each(['', '   '])(
      'should reject empty source "%s"',
      (sourceId) => {
        expect(() =>
          PopulationRules.validateSource(sourceId),
        ).toThrow(PopulationRuleError);
      },
    );
  });

  describe('validateRejectionReason', () => {
    it('should accept a valid rejection reason', () => {
      expect(() =>
        PopulationRules.validateRejectionReason(
          'Incorrect population information',
        ),
      ).not.toThrow();
    });

    it.each(['', '   '])(
      'should reject empty reason "%s"',
      (reason) => {
        expect(() =>
          PopulationRules.validateRejectionReason(reason),
        ).toThrow(PopulationRuleError);
      },
    );
  });
});
