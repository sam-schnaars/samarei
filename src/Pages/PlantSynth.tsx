// Plant synth: a Raspberry Pi that turns a plant's tiny electrical changes into music. The code and
// screenshots live in ~/Desktop/plantsynth; this panel is the write-up.

const SHOTS = [
  { src: "/projects/plantsynth/breadboard.webp", caption: "The wiring: pads on the leaves, an INA333 amplifier, an ADS1115 converter and a Raspberry Pi feeding a MIDI keyboard." },
  { src: "/projects/plantsynth/play-along.webp", caption: "Play-along: the plant's notes fall toward the keyboard and you try to hit them." },
  { src: "/projects/plantsynth/falling-notes.webp", caption: "Full screen: the live signal across the top, the next note on its way down." },
];

const FEATURES: [string, string][] = [
  ["Reads the plant", "Electrode pads pick up microvolt changes in the leaves. An instrumentation amp boosts them, and the Pi samples them 40 times a second."],
  ["Learns its baseline", "For the first five seconds it learns the plant's normal noise, then plays a note or chord whenever the signal wiggles past that."],
  ["Always in key", "Every note lands in a scale: major or minor pentatonic, dorian or lydian, as single notes, triads or four-note chords."],
  ["Plays real instruments", "Straight into a USB MIDI keyboard, or over Wi-Fi to the studio on my Mac, which can also drive GarageBand or Logic."],
  ["Plant Synth Studio", "A browser app with the live signal, the chord being played, and knobs for instrument, attack, reverb, chorus, sensitivity and scale."],
  ["Duet with it", "Hold a chord on the keyboard and the plant plays only those notes; its wobble bends them. Or record a video with the camera, graph and sound in one file."],
];

export default function PlantSynth() {
  return (
    <div className="h-full w-full overflow-y-auto bg-white font-serif text-black">
      <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
        <p className="max-w-3xl text-base leading-relaxed md:text-lg">
          A houseplant that plays music. Tiny electrical changes in its leaves become notes and chords on a MIDI
          keyboard, always in key.
        </p>
        <img
          src="/projects/plantsynth/studio.webp"
          alt="Plant Synth Studio: the plant's live signal, the chord it's playing (Dsus4/A), a keyboard and sound knobs"
          className="mt-6 w-full rounded-lg border border-gray-200 shadow-md"
        />

        <h3 className="mt-12 text-2xl">what it does</h3>
        <div className="mt-5 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {FEATURES.map(([title, body]) => (
            <div key={title}>
              <h4 className="text-lg">{title}</h4>
              <p className="mt-1.5 font-sans text-[15px] leading-relaxed text-gray-700">{body}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-12 text-2xl">how it's built</h3>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {SHOTS.map((s) => (
            <figure key={s.src}>
              <img src={s.src} alt={s.caption} loading="lazy" decoding="async" className="w-full rounded-lg border border-gray-200 shadow-sm" />
              <figcaption className="mt-2 font-sans text-sm leading-relaxed text-gray-600">{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
