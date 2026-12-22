/*
  Tracks on the Audio Editing page. To use your own recording, put the file in assets/audio/
  and change "file" (and the texts) below. Keep each track between 1:30 and 4:00.
*/
window.AUDIO_DATA = [
  {
    file: "assets/audio/01-whale-song-remix.mp3",
    title: "Whale Song Remix", type: "Sound design", duration: 204,
    concept: "A whale song you can actually hear: long low moans and rising upsweeps, arranged in phrases the way real blue and humpback whales repeat their songs.",
    tools: ["Audacity", "Python + ffmpeg", "Reverb", "Echo"],
    work: "Built the calls from slow sine sweeps (60–400 Hz), shaped each one with a fade-in and a long fade-out, arranged them into repeating phrases, added a 6 s reverb tail and a 0.6 s delayed echo, then normalised the mix to −16 LUFS.",
    author: "Aisha: sound design and mix · Aidana: arrangement feedback"
  },
  {
    file: "assets/audio/02-deep-ocean-soundscape.mp3",
    title: "Deep Ocean Soundscape", type: "Soundscape", duration: 220,
    concept: "What it might feel like 200 m down: dark, slow and very wide, with whales calling from far away.",
    tools: ["Audacity", "Python + ffmpeg", "Low-pass filter", "Reverb"],
    work: "Layered filtered brown noise (the water) with a low drone, cut everything above 900 Hz so it sounds deep, added distant calls every 8–12 s with heavy reverb, and made slow volume swells over 20 s.",
    author: "Aisha: recording and layering · Aidana: final listening test"
  },
  {
    file: "assets/audio/03-narration-why-they-sing.mp3",
    title: "Narration: Why They Sing", type: "Voice edit", duration: 112,
    concept: "A short spoken explanation of why whales make sound, for visitors who prefer to listen.",
    tools: ["Audacity", "Text-to-speech (flite)", "Compressor", "EQ"],
    work: "Wrote the script, generated the voice, removed the pauses that were too long, levelled the voice with a compressor, added a quiet music bed under it (−22 dB) and faded the bed in and out.",
    author: "Aidana: script · Aisha: voice edit and mix"
  },
  {
    file: "assets/audio/04-showreel-score-mix.mp3",
    title: "Showreel Score Mix", type: "Mix and master", duration: 105,
    concept: "The music for the showreel on the Video page, timed to the 14-second shots of the film.",
    tools: ["Audacity", "Python + ffmpeg", "Limiter"],
    work: "Wrote a four-chord pad, added a soft low pulse from 0:13 and a three-note motif that returns three times, balanced the parts, faded in and out, and limited the master to −1 dBTP at −16 LUFS.",
    author: "Aisha: music and master · Aidana: timing with the film"
  },
  {
    file: "assets/audio/05-krill-and-bubbles.mp3",
    title: "Krill and Bubbles", type: "Foley", duration: 135,
    concept: "Close-up sounds of feeding: what the whale's dinner might sound like.",
    tools: ["Audacity", "Python + ffmpeg", "Band-pass filter"],
    work: "Synthesised single bubbles and bubble bursts, made the crackle of a krill swarm from band-passed clicks, placed two slow 'lunges' at 0:40 and 1:30, and panned the bubbles left and right for space.",
    author: "Aidana: foley design · Aisha: panning and mix"
  },
  {
    file: "assets/audio/06-surface-breath.mp3",
    title: "Surface Breath", type: "Ambience", duration: 160,
    concept: "At the surface: waves, wind and the loud blow of a whale breathing out every 20–25 seconds.",
    tools: ["Audacity", "Python + ffmpeg", "EQ", "Reverb"],
    work: "Shaped noise into rolling waves with slow volume curves, built each breath from a burst of noise plus a low tone, placed six breaths 20–25 s apart and added a short outdoor reverb.",
    author: "Aidana: sound design · Aisha: mastering"
  }
];
