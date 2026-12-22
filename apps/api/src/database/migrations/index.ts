import { MergedBaseline1766000010000 } from './1766000010000-merged-baseline.js';
import { SearchVocabulary1766000020000 } from './1766000020000-search-vocabulary.js';

// Developer reset baseline. Previous migrations are intentionally not executed.
export const MIGRATIONS = [
    MergedBaseline1766000010000, 
    SearchVocabulary1766000020000,
];