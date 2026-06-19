const {
  weatherLabel,
  windDirection,
  computeScore,
  computeAlert,
  computeRecommendations
} = require('../logic');

describe('weatherLabel', () => {
  test.each([
    [0, 'Clear sky'],
    [1, 'Partly cloudy'],
    [2, 'Partly cloudy'],
    [3, 'Overcast'],
    [4, 'Fog'],
    [48, 'Fog'],
    [49, 'Rain'],
    [67, 'Rain'],
    [68, 'Snow'],
    [77, 'Snow'],
    [78, 'Showers'],
    [82, 'Showers'],
    [83, 'Thunderstorm'],
    [99, 'Thunderstorm'],
    [100, 'Unknown'],
    [120, 'Unknown']
  ])('weather code %i => "%s"', (code, expected) => {
    expect(weatherLabel(code)).toBe(expected);
  });
});

describe('windDirection', () => {
  test.each([
    [0, 'N'],
    [45, 'NE'],
    [90, 'E'],
    [135, 'SE'],
    [180, 'S'],
    [225, 'SW'],
    [270, 'W'],
    [315, 'NW']
  ])('bearing %i° => direction "%s"', (deg, expected) => {
    expect(windDirection(deg)).toBe(expected);
  });
});

describe('computeScore', () => {
  test('ideal conditions => high score', () => {
    expect(computeScore(22, 0, 10, 50)).toBeGreaterThanOrEqual(80);
  });

  test('thunderstorm => reduced score', () => {
    expect(computeScore(22, 95, 10, 50)).toBeLessThan(80);
  });
});

describe('computeAlert', () => {
  test('thunderstorm => high level', () => {
    expect(computeAlert(22, 95, 10).level).toBe('high');
  });

  test('nice day => low level', () => {
    expect(computeAlert(26, 0, 10).level).toBe('low');
  });
});

describe('computeRecommendations', () => {
  test('hot weather => light clothing', () => {
    const recos = computeRecommendations(28, 28, 0, 10, 50);
    expect(recos.some((r) => r.includes('Light clothing'))).toBe(true);
  });
});
