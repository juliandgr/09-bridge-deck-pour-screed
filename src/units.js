export function formatTemp(tempF, unitSystem) {
  if (unitSystem === 'si') {
    const c = ((tempF - 32) * 5) / 9;
    return `${c.toFixed(0)} °C`;
  }
  return `${tempF.toFixed(0)} °F`;
}

export function formatWind(mph, unitSystem) {
  if (unitSystem === 'si') {
    return `${(mph * 1.60934).toFixed(0)} km/h`;
  }
  return `${mph.toFixed(0)} mph`;
}

export function formatEvap(lbFt2Hr, unitSystem) {
  if (unitSystem === 'si') {
    // 1 lb/ft²/hr = 4.8824 kg/m²/hr
    return `${(lbFt2Hr * 4.8824).toFixed(2)} kg/m²/h`;
  }
  return `${lbFt2Hr.toFixed(2)} lb/ft²/h`;
}

export function formatInches(inches, unitSystem) {
  if (unitSystem === 'si') {
    return `${(inches * 25.4).toFixed(0)} mm`;
  }
  return `${inches >= 0 ? '+' : ''}${inches.toFixed(2)} in`;
}
