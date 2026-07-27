import { mountTaxonomyIndex } from '../ui/taxonomy-index.js';

export async function mountBrands(outlet, params) {
  return mountTaxonomyIndex(outlet, params, 'brands');
}
