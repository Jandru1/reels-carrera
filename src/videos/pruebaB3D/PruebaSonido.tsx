// Prueba de sonido sobre PruebaB2 (v3): narrador ElevenLabs, subtítulos palabra a palabra,
// música de tensión con ducking y efectos (chute, red, destello de la viñeta).
import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { PruebaB2 } from "./PruebaB3D";
import { KICK_F, ENTRY_F, PANEL_FLASH, FPS, TOTAL } from "./timeline";
import timings from "./narrador_timings.json";

const WORDS = timings.words as { word: string; start: number; end: number; sentence: number }[];

// % de vídeo dedicado a cada pista; el narrador empieza en el fotograma 0 (audio 7,38 s < 8 s).
const NARR_START_F = 0;
const NARR_END_F = NARR_START_F + Math.ceil(WORDS[WORDS.length - 1].end * FPS) + 3;

const MUSIC_DUCKED = 0.16;
const MUSIC_FREE = 0.38;
const musicVolume = (f: number) => {
  // baja mientras habla el narrador; sube con rampa al terminar
  return interpolate(
    f,
    [0, NARR_END_F - 8, NARR_END_F + 8, TOTAL],
    [MUSIC_DUCKED, MUSIC_DUCKED, MUSIC_FREE, MUSIC_FREE],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
};

const Subtitulos: React.FC = () => {
  const frame = useCurrentFrame();
  const t = (frame - NARR_START_F) / FPS;
  if (t < 0) return null;
  let active = -1;
  for (let i = 0; i < WORDS.length; i++) {
    if (t >= WORDS[i].start) active = i;
  }
  if (active < 0) return null;
  // tras la última palabra, mantener la última frase visible 0,4 s y desaparecer
  if (t > WORDS[WORDS.length - 1].end + 0.4) return null;
  const sid = WORDS[active].sentence;
  const frase = WORDS.filter((w) => w.sentence === sid);
  const activeInFrase = frase.findIndex((w) => w === WORDS[active]);
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 130 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 22px",
          maxWidth: 940,
          textAlign: "center",
          fontFamily: "'Helvetica Neue', Arial, sans-serif",
          fontSize: 74,
          lineHeight: 1.15,
          fontWeight: 800,
          letterSpacing: 0.5,
          textTransform: "uppercase",
          textShadow: "0 4px 18px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)",
        }}
      >
        {frase.map((w, i) => {
          const pasado = i < activeInFrase;
          const actual = i === activeInFrase;
          return (
            <span
              key={i}
              style={{
                color: actual ? "#ffffff" : pasado ? "#9a9a9a" : "rgba(255,255,255,0.32)",
                fontWeight: actual ? 900 : 800,
                transform: actual ? "scale(1.06)" : "scale(1)",
                transition: "none",
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const PruebaSonido: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#140c16" }}>
      <PruebaB2 />
      <Subtitulos />
      <Audio src={staticFile("audio/narrador.mp3")} startFrom={0} volume={1} />
      <Audio src={staticFile("audio/musica_tension.wav")} volume={musicVolume} />
      <Sequence from={KICK_F} durationInFrames={15}>
        <Audio src={staticFile("audio/sfx_chute.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={PANEL_FLASH[0]} durationInFrames={12}>
        <Audio src={staticFile("audio/sfx_destello.wav")} volume={0.35} />
      </Sequence>
      <Sequence from={ENTRY_F} durationInFrames={20}>
        <Audio src={staticFile("audio/sfx_red.wav")} volume={0.8} />
      </Sequence>
    </AbsoluteFill>
  );
};
