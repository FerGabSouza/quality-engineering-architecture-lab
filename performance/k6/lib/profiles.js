// Load profiles. Each is a k6 "ramping-arrival-rate" scenario so throughput is controlled
// by the test, not by how fast the system answers (open model).
export const PROFILES = {
  smoke: {
    startRate: 1,
    stages: [{ target: 5, duration: '30s' }],
    preAllocatedVUs: 5,
    maxVUs: 10,
  },
  load: {
    startRate: 5,
    stages: [
      { target: 30, duration: '1m' },
      { target: 30, duration: '2m' },
      { target: 0, duration: '30s' },
    ],
    preAllocatedVUs: 20,
    maxVUs: 60,
  },
  stress: {
    startRate: 10,
    stages: [
      { target: 60, duration: '1m' },
      { target: 120, duration: '1m' },
      { target: 200, duration: '1m' },
      { target: 0, duration: '30s' },
    ],
    preAllocatedVUs: 50,
    maxVUs: 300,
  },
  spike: {
    startRate: 5,
    stages: [
      { target: 5, duration: '30s' },
      { target: 250, duration: '10s' },
      { target: 250, duration: '30s' },
      { target: 5, duration: '10s' },
      { target: 5, duration: '30s' },
    ],
    preAllocatedVUs: 50,
    maxVUs: 400,
  },
  soak: {
    startRate: 20,
    stages: [{ target: 20, duration: __ENV.SOAK_DURATION || '30m' }],
    preAllocatedVUs: 20,
    maxVUs: 60,
  },
};

// Quality gates. Stress and spike relax latency because their purpose is to find the
// breaking point and observe recovery, but errors stay gated for every profile.
export function thresholdsFor(profile) {
  const relaxed = profile === 'stress' || profile === 'spike';
  return {
    http_req_failed: [
      { threshold: 'rate<0.01', abortOnFail: profile === 'stress', delayAbortEval: '30s' },
    ],
    checks: ['rate>0.99'],
    'http_req_duration{name:GET /products}': [relaxed ? 'p(95)<1500' : 'p(95)<300'],
    'http_req_duration{name:POST /orders}': [relaxed ? 'p(95)<3000' : 'p(95)<800', 'p(99)<2000'],
    dropped_iterations: [relaxed ? 'count<500' : 'count<10'],
  };
}
