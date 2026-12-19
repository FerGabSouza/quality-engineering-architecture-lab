// Traffic model: 80% of iterations browse the catalog, 20% buy. 1 in 10 purchases uses a
// declining card. Select a profile with -e PROFILE=smoke|load|stress|spike|soak.
import { browse, checkout, login, provisionStock } from '../lib/shop.js';
import { PROFILES, thresholdsFor } from '../lib/profiles.js';

const PROFILE = __ENV.PROFILE || 'smoke';
const profile = PROFILES[PROFILE];
if (!profile) throw new Error(`Unknown PROFILE ${PROFILE}`);

const BUYABLE = [2, 6];

export const options = {
  scenarios: {
    [PROFILE]: { executor: 'ramping-arrival-rate', timeUnit: '1s', ...profile },
  },
  thresholds: thresholdsFor(PROFILE),
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  tags: { profile: PROFILE },
};

export function setup() {
  provisionStock(BUYABLE);
  return { token: login() };
}

export default function ({ token }) {
  const roll = Math.random();
  if (roll < 0.8) {
    browse(roll < 0.4 ? 'outdoor' : undefined);
    return;
  }
  const productId = BUYABLE[Math.floor(Math.random() * BUYABLE.length)];
  const card = roll > 0.98 ? '4000000000000002' : '4111111111111111';
  checkout(token, [{ productId, quantity: 1 }], card);
}
