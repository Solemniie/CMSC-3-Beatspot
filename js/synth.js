/* Generated lofi music (Web Audio API): chords, bass, drums and a random melody.
   Nothing here touches the page. player.js feeds it one 16th-note step at a time. */

export const STEPS_PER_TRACK = 512;                 // 32 bars x 16 steps

const CHORD_SHAPES = {
  m9: [0, 3, 7, 10, 14],                            // minor 9th
  M9: [0, 4, 7, 11, 14],                            // major 9th
  d9: [0, 4, 7, 10, 14]                             // dominant 9th
};
const PENTATONIC = [0, 2, 4, 7, 9];
const MELODY_STEPS = [0, 3, 6, 8, 11, 14];

const midiToHz = (note) => 440 * 2 ** ((note - 69) / 12);
const chance = (probability) => Math.random() < probability;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Length of one 16th note in seconds. */
export const sixteenth = (track) => 60 / (track.bpm || 72) / 4;

/** One soft note. */
function playNote({ ctx, bus }, time, midi, length, volume, wave = 'triangle') {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = wave;
  oscillator.frequency.value = midiToHz(midi);
  oscillator.detune.value = (Math.random() - 0.5) * 14;        // slightly out of tune = warm
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(volume, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
  oscillator.connect(gain);
  gain.connect(bus);
  oscillator.start(time);
  oscillator.stop(time + length + 0.05);
}

function playKick({ ctx, bus }, time) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.frequency.setValueAtTime(130, time);
  oscillator.frequency.exponentialRampToValueAtTime(40, time + 0.15);
  gain.gain.setValueAtTime(0.9, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
  oscillator.connect(gain);
  gain.connect(bus);
  oscillator.start(time);
  oscillator.stop(time + 0.35);
}

/** Snare and hi-hat are both filtered noise. */
function playNoiseHit({ ctx, bus, noise }, time, isSnare) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noise;
  filter.type = isSnare ? 'bandpass' : 'highpass';
  filter.frequency.value = isSnare ? 1800 : 7000;
  gain.gain.setValueAtTime(isSnare ? 0.45 : 0.1, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + (isSnare ? 0.18 : 0.04));
  source.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  source.start(time, Math.random());
  source.stop(time + 0.2);
}

/** Decide what plays on this 16th-note step. audio = { ctx, bus, noise }. */
export function scheduleStep(audio, track, step, time) {
  const length = sixteenth(track);
  const beat = step % 16;
  const [root, shape] = track.p[Math.floor(step / 16) % 4];
  const chord = CHORD_SHAPES[shape].map((interval) => root + interval);

  if (step % 2 === 1) time += length * 0.3;                     // swing

  // chord on beat 1, sometimes a short stab later in the bar
  if (beat === 0) chord.forEach((note, i) => playNote(audio, time + i * 0.012, note, length * 15, 0.06));
  if (beat === 10 && chance(0.6)) chord.slice(1, 4).forEach((note) => playNote(audio, time, note, length * 3, 0.04));

  // bass
  if (beat === 0 || beat === 10) playNote(audio, time, root - 24, length * 4, 0.3, 'sine');

  // drums
  if (beat === 0 || beat === 10 || (beat === 7 && chance(0.3))) playKick(audio, time);
  if (beat === 4 || beat === 12) playNoiseHit(audio, time, true);
  if (beat % 2 === 0 && chance(0.85)) playNoiseHit(audio, time, false);

  // random melody note from a pentatonic scale
  if (MELODY_STEPS.includes(beat) && chance(0.33)) {
    const octave = chance(0.3) ? 24 : 12;
    playNote(audio, time, root + octave + pick(PENTATONIC), length * 3, 0.05, 'sine');
  }
}
