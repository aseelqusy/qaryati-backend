export class PopulationRuleError extends Error {}

export class PopulationRules {
  static validateValue(value: number): void {
    if (!Number.isInteger(value) || value <= 0) {
      throw new PopulationRuleError(
        'Population value must be a positive integer',
      );
    }
  }

  static validateYear(referenceYear: number): void {
    const currentYear = new Date().getFullYear();

    if (
      !Number.isInteger(referenceYear) ||
      referenceYear < 1800 ||
      referenceYear > currentYear
    ) {
      throw new PopulationRuleError(
        `Reference year must be between 1800 and ${currentYear}`,
      );
    }
  }

  static validateSource(sourceId: string): void {
    if (!sourceId || !sourceId.trim()) {
      throw new PopulationRuleError(
        'Source is required',
      );
    }
  }

  static validateRejectionReason(reason: string): void {
    if (!reason || !reason.trim()) {
      throw new PopulationRuleError(
        'Rejection reason is required',
      );
    }
  }
}