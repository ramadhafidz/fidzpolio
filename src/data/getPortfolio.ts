import { cache } from 'react';
import { loadPortfolio } from './content';

// Share the same entries across metadata, layout and page within a render.
export const getPortfolio = cache(() => loadPortfolio());
