import { cache } from 'react';
import { checkPublication } from './publication';

// Share the same entries across metadata, layout and page within a render.
export const getPortfolio = cache(() => checkPublication().portfolio);
