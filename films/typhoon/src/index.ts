import { FilmDef } from './types';
import { DURATION, Film } from './film';
import words from './words.json';
export const typhoon: FilmDef = { id: 'Typhoon', duration: DURATION, words, create: (c, o) => Film.create(c, o) as never };
