export const SOURCE_LOOKUP = Symbol('SOURCE_LOOKUP');

export interface SourceInfo {
  id: string;
  reliability: number;
}

export interface SourceLookupPort {
  findById(sourceId: string): Promise<SourceInfo | null>;
}