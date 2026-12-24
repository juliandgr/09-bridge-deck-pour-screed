/**
 * Conceptual Bridge Deck Concrete Pour, ACI 305R Evaporation Rate (Menzel Formula),
 * and Euler-Bernoulli Steel Plate Girder Camber Deflection Model (educational visualization only).
 *
 * 1) Menzel Formula (ACI 305R):
 *    E [kg/m^2/h] = 5 * ((Tc_C + 18)^2.5 - r * (Ta_C + 18)^2.5) * (V_kmh + 4) * 1e-6
 *    E [lb/ft^2/h] = E [kg/m^2/h] / 4.8824
 *
 * 2) Girder Dead-Load Deflection (120 ft main river span, 5 plate girders @ 8 ft spacing):
 *    w_deck = 1.15 kip/ft per girder (8.5 in slab + SIP forms + screed)
 *    E_steel = 29,000 ksi, I_girder = 26,500 in^4
 *    delta_uniform = (5 * w * L^4) / (384 * E * I)  ~ 2.15 in
 */
export function evaluateDeckPour(state) {
  const ta = state.ambientTempF;
  const tc = state.concreteTempF;
  const r = state.relHumidityPct / 100;
  const v = state.windMph;

  // ACI 305R / Menzel formula in °C and km/h -> kg/m²/h -> lb/ft²/h
  const taC = ((ta - 32) * 5) / 9;
  const tcC = ((tc - 32) * 5) / 9;
  const vKmh = v * 1.60934;
  const evapKgM2H = Math.max(
    0.02,
    5 * (Math.pow(tcC + 18, 2.5) - r * Math.pow(taC + 18, 2.5)) * (vKmh + 4) * 1e-6
  );
  const rawEvap = evapKgM2H / 4.8824;

  // Evaporation retarder / mist fogger + wet burlap cuts surface moisture loss ~62%
  const effEvap = state.foggerActive ? rawEvap * 0.38 : rawEvap;

  const evapStatus = effEvap > 0.20 ? 'fail' : effEvap > 0.14 ? 'warn' : 'ok';
  const crackSeverity = effEvap > 0.16 ? Math.min(1, (effEvap - 0.16) / 0.16) : 0;

  // Real Euler-Bernoulli uniform dead-load deflection on 120 ft span (60-in plate girder, I = 85,000 in^4)
  const L_in = 120 * 12; // 1440 in
  const w_kip_in = 1.15 / 12; // 0.0958 kip/in per girder
  const E_ksi = 29000;
  const I_in4 = 85000;
  const baseFullDeflIn = (5 * w_kip_in * Math.pow(L_in, 4)) / (384 * E_ksi * I_in4); // ~2.17 in

  // Fabrication upward camber built into steel girders: +2.40 in at midspan
  const initialCamberIn = 2.40;
  const p = state.pourProgressPct / 100;

  let seqFactor = 1.0;
  let asymBias = 0.0;
  if (state.pourSequence === 'balanced') {
    // Symmetrical balanced sequence matches design dead-load camber closely
    seqFactor = 0.96;
    asymBias = 0.0;
  } else if (state.pourSequence === 'end_to_end') {
    // Continuous end-to-end pour creates an advancing wave bias across the span
    seqFactor = 1.12;
    asymBias = Math.sin(p * Math.PI) * 0.42;
  } else {
    // Midspan-heavy unbalanced pour concentrates wet concrete in the high-moment center zone
    seqFactor = 1.48;
    asymBias = 0.0;
  }

  const loadCurve =
    state.pourSequence === 'midspan_first'
      ? Math.pow(Math.min(1, p * 1.35), 0.72)
      : Math.pow(p, 1.12);

  const deadLoadDeflIn = baseFullDeflIn * seqFactor * loadCurve;
  const residualCamberIn = initialCamberIn - deadLoadDeflIn;

  // Conceptual reference: finished deck camber should remain >= 0.0 in (no sag below design grade)
  const camberStatus = residualCamberIn < -0.20 ? 'fail' : residualCamberIn < 0.08 ? 'warn' : 'ok';

  const overallStatus =
    evapStatus === 'fail' || camberStatus === 'fail'
      ? 'fail'
      : evapStatus === 'warn' || camberStatus === 'warn'
        ? 'warn'
        : 'ok';

  return {
    concreteTempF: tc,
    rawEvap,
    effEvap,
    evapStatus,
    crackSeverity,
    deadLoadDeflIn,
    residualCamberIn,
    camberStatus,
    asymBias,
    overallStatus,
  };
}
