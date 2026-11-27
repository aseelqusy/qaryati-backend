export const VILLAGE_LOOKUP = Symbol('VILLAGE_LOOKUP');

export interface VillageLookupPort {
  exists(villageId: string): Promise<boolean>;
}