import { mountTaxonomyIndex } from '../ui/taxonomy-index.js';

export async function mountCategories(outlet, params) {
  return mountTaxonomyIndex(outlet, params, 'categories');
}
