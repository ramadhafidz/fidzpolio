import { cache } from 'react';
import { checkPublication } from './publication';

// Share validated entries and facts across metadata, layout and page in a render.
export const getPublication = cache(() => checkPublication());
export const getPortfolio = () => getPublication().portfolio;
