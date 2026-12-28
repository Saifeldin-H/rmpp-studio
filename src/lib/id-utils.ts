import { nanoid } from 'nanoid';

export interface Identified {
  id: string;
}

export type WithOptionalId<T extends Identified> = Omit<T, 'id'> & Partial<Identified>;

export function wrapWithId<T extends Identified>(value: WithOptionalId<T>): T {
  if (typeof value.id === 'string' && value.id.length > 0) {
    return value as T;
  }
  return { ...value, id: nanoid() } as T;
}

export function byId(idToSearchFor: string | number) {
  return ({ id }: Identified) => id === idToSearchFor;
}
