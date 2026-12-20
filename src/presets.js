/*
 * PulseFX — built-in presets and shared constants.
 * Loaded as a classic script in the renderer (no bundler needed).
 */
(function () {
  'use strict';

  const EQ_FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const EQ_LABELS = ['31', '62', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];

  const EFFECT_KEYS = ['bass', 'clarity', 'ambience', 'surround', 'dynamic'];
  const EFFECT_META = {
    bass: {
      label: 'Bass Boost',
      hint: 'Deep, weighty low end',
    },
    clarity: {
      label: 'Clarity',
      hint: 'Crisp presence and air',
    },
    ambience: {
      label: 'Ambience',
      hint: 'Lush room-like reverb',
    },
    surround: {
      label: 'Surround',
      hint: 'Wider stereo soundstage',
    },
    dynamic: {
      label: 'Dynamic Boost',
      hint: 'Lifts quiet details, tames peaks',
    },
  };

  // PulseFX ships with a single signature theme: Pulse Pink.
  const THEMES = [
    { id: 'pink', name: 'Pulse Pink', accent: '#ff2d87', accent2: '#ff9ccf' },
  ];

  const DEFAULT_EFFECTS = {
    bass: 0,
    clarity: 0,
    ambience: 0,
    surround: 0,
    dynamic: 0,
  };

  function makePreset(id, name, description, eq, effects) {
    return {
      id,
      name,
      description,
      eq: eq.slice(),
      effects: Object.assign({}, DEFAULT_EFFECTS, effects),
      builtin: true,
    };
  }

  const BUILT_IN_PRESETS = [
    makePreset(
      'music',
      'Music',
      'Balanced warmth and presence',
      [2, 1.5, 1, 0, -0.5, 0.5, 1.5, 2, 2.5, 2],
      { bass: 25, clarity: 30, ambience: 18, surround: 30, dynamic: 25 }
    ),
    makePreset(
      'movies',
      'Movies',
      'Cinematic bass and wide soundstage',
      [3, 2.5, 1.5, 0, 0, 1, 2, 3, 3, 2],
      { bass: 38, clarity: 35, ambience: 30, surround: 45, dynamic: 40 }
    ),
    makePreset(
      'gaming',
      'Gaming',
      'Crisp footsteps, punchy impact',
      [3, 2.5, 1, 0, -1, 0.5, 2, 3, 3.5, 3],
      { bass: 40, clarity: 45, ambience: 8, surround: 55, dynamic: 42 }
    ),
    makePreset(
      'vocals',
      'Vocals',
      'Clear speech, podcasts and calls',
      [-3, -2, -1, 0, 2, 3, 3, 2, 1, 0],
      { bass: 5, clarity: 55, ambience: 0, surround: 0, dynamic: 30 }
    ),
    makePreset(
      'rock',
      'Rock',
      'Punchy guitars and driving drums',
      [4, 3, 1.5, -1, -1, 1, 2.5, 3, 4, 3.5],
      { bass: 35, clarity: 38, ambience: 12, surround: 30, dynamic: 28 }
    ),
    makePreset(
      'electronic',
      'Electronic',
      'Tight bass, sparkling highs',
      [5, 4, 2, 0, -1, 1, 2, 3, 4, 4],
      { bass: 55, clarity: 30, ambience: 12, surround: 40, dynamic: 30 }
    ),
    makePreset(
      'bass',
      'Bass Boost',
      'Deep, heavy low end',
      [6, 5, 3, 1, 0, 0, 0, 0, 0, 0],
      { bass: 72, clarity: 10, ambience: 0, surround: 20, dynamic: 22 }
    ),
    makePreset(
      'night',
      'Late Night',
      'Mellow, soft treble for quiet hours',
      [2, 1.5, 0.5, 1, 2, 1, 0, -2, -4, -6],
      { bass: 20, clarity: 12, ambience: 35, surround: 22, dynamic: 25 }
    ),
    makePreset(
      'flat',
      'Flat',
      'No coloring — pure signal',
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      {}
    ),
  ];

  window.PulsePresets = {
    EQ_FREQUENCIES,
    EQ_LABELS,
    EFFECT_KEYS,
    EFFECT_META,
    DEFAULT_EFFECTS,
    THEMES,
    BUILT_IN_PRESETS,
  };
})();
