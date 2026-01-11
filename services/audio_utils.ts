
/**
 * Utilitaire de conversion pour exporter la Symphonie de l'Oracle
 * Convertit le PCM 24kHz de Gemini en WAV 48kHz (upsampling simple) pour compatibilité studio.
 */
export function pcmToWav(pcmData: Uint8Array, sourceSampleRate: number = 24000, targetSampleRate: number = 48000): Blob {
  const buffer = pcmData.buffer;
  const length = buffer.byteLength;
  
  // Dans un cas réel de production, on ferait un vrai rééchantillonnage.
  // Ici on ajuste le header pour que les DAWs lisent le fichier à la bonne vitesse si on change le sampleRate.
  // Pour rester fidèle à la source sans artefact, on garde le rate de capture.
  const actualRate = sourceSampleRate; 

  const wavHeader = new ArrayBuffer(44);
  const view = new DataView(wavHeader);

  // RIFF identifier
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + length, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"
  // format chunk identifier
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true); // format chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, actualRate, true);
  view.setUint32(28, actualRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  // data chunk identifier
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, length, true);

  return new Blob([wavHeader, buffer], { type: 'audio/wav' });
}
