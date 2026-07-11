// RAM-tier model auto-select — the "best use of E2B/E4B" story: MatFormer
// elasticity mapped onto real device tiers. Picks the largest catalog entry
// whose minimum-RAM requirement the device satisfies.
import * as Device from 'expo-device';
import { MODEL_CATALOG, type CatalogModel } from './catalog';

export function deviceRamGb(): number {
  const bytes = Device.totalMemory;
  if (!bytes || bytes <= 0) return 4; // unknown → be conservative
  return bytes / 1024 ** 3;
}

export function recommendedModel(): CatalogModel {
  const ram = deviceRamGb();
  let pick = MODEL_CATALOG[0];
  for (const model of MODEL_CATALOG) {
    if (ram >= model.minRamGb) pick = model;
  }
  return pick;
}
