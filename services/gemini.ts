
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ProjectState, Sequence, EtherConfig, SourceAsset, PrismMode, ProjectBlueprint, VisualIdentity } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * BRIEFING SOUVERAIN : Extraction chirurgicale de l'ADN visuel.
 */
export async function coordinateTeamBriefing(project: ProjectState): Promise<{ text: string, blueprint: ProjectBlueprint }> {
  const ai = getAI();
  
  const visualParts = project.sources
    .filter(s => s.type === 'image' && s.data.startsWith('data:'))
    .map(s => ({ inlineData: { data: s.data.split(',')[1], mimeType: s.mimeType || 'image/jpeg' } }));

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [
        ...visualParts,
        { text: `PROTOCOLE D'EXTRACTION D'ADN VISUEL.
          SCRIPT MASTER: ${project.masterScript}
          SOURCES TEXTUELLES: ${project.sources.filter(s => s.type !== 'image').map(s => s.data).join('\n')}
          
          MISSION: Analyser les images sources pour extraire des fiches d'identité VISUELLES ABSOLUES.
          Décris la structure osseuse, la peau, les yeux des personnages.
          Décris les textures et matériaux des lieux.
          Ces données serviront de 'Lois de Rendu' pour la forge.` }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          blueprint: {
            type: Type.OBJECT,
            properties: {
              identities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    category: { type: Type.STRING, enum: ['character', 'location', 'object'] },
                    visualMarkers: { type: Type.STRING },
                    technicalConstraint: { type: Type.STRING }
                  },
                  required: ["id", "name", "category", "visualMarkers"]
                }
              },
              narrativeTone: { type: Type.STRING },
              technicalGrammar: { type: Type.STRING }
            },
            required: ["identities", "narrativeTone", "technicalGrammar"]
          }
        },
        required: ["summary", "blueprint"]
      },
      systemInstruction: "Tu es le Nexus Central d'Angélus. Ton but est le RÉALISME ABSOLU."
    }
  });

  const data = JSON.parse(response.text || "{}");
  return { 
    text: data.summary || "Coordination établie.", 
    blueprint: data.blueprint 
  };
}

/**
 * FORGE DE VISION : Réalisation fidèle aux identités scellées.
 */
export async function generateVisionImage(sequence: Sequence, ether: EtherConfig, blueprint?: ProjectBlueprint): Promise<string> {
  const ai = getAI();
  
  let identityContext = "";
  if (blueprint && sequence.linkedIdentityIds.length > 0) {
    const identities = blueprint.identities.filter(id => sequence.linkedIdentityIds.includes(id.id));
    identities.forEach(id => {
      identityContext += `\n[IDENTITY_LOCK: ${id.name.toUpperCase()} - PHYSICAL_ATTRIBUTES: ${id.visualMarkers}. TECH_RULE: ${id.technicalConstraint}]`;
    });
  }

  const prompt = `CINEMATIC MASTERPIECE STILL. ${sequence.visualPrompt}. Atmosphere: ${ether.grain}, ${ether.palette}, ${ether.airDensity}. Camera: ${sequence.technical.focalLength}, ${sequence.technical.lighting}, ${sequence.technical.cameraMovement}. RULES: ${identityContext}`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: { parts: [{ text: prompt }] },
    config: { 
      imageConfig: { aspectRatio: "16:9", imageSize: "1K" }
    }
  });
  
  const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
  return part?.inlineData ? `data:image/png;base64,${part.inlineData.data}` : "";
}

/**
 * FORGE TEMPORELLE (VEO 3.1) : Génération de la vidéo finale du fragment.
 */
export async function generateVisionVideo(sequence: Sequence, ether: EtherConfig, blueprint?: ProjectBlueprint): Promise<string> {
  const ai = getAI(); // Ré-initialisation pour garantir l'usage de la clé la plus récente
  
  let identityContext = "";
  if (blueprint && sequence.linkedIdentityIds.length > 0) {
    const identities = blueprint.identities.filter(id => sequence.linkedIdentityIds.includes(id.id));
    identities.forEach(id => {
      identityContext += ` Locked identity: ${id.name} (${id.visualMarkers}).`;
    });
  }

  const prompt = `Cinematic video sequence. ${sequence.visualPrompt}. ${identityContext} Atmosphere: ${ether.palette}. Ultra-realistic, 4k detail.`;

  const videoConfig: any = {
    numberOfVideos: 1,
    resolution: '720p',
    aspectRatio: '16:9'
  };

  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    // Si une image existe déjà pour cette séquence, on l'utilise comme frame de départ
    image: sequence.assets.image ? {
      imageBytes: sequence.assets.image.split(',')[1],
      mimeType: 'image/png'
    } : undefined,
    config: videoConfig
  });

  // Polling de l'opération
  let delay = 2000;
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, delay));
    delay = Math.min(delay * 2, 10000);
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Échec de la génération vidéo.");

  // Récupération des bytes MP4 avec la clé API
  const videoResp = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  const blob = await videoResp.blob();
  return URL.createObjectURL(blob);
}

/**
 * CODEX : Fragmentation et Mapping d'Identités.
 */
export async function analyzeAndFragment(script: string, ether: EtherConfig, blueprint?: ProjectBlueprint): Promise<Sequence[]> {
  const ai = getAI();
  const bpContext = blueprint ? blueprint.identities.map(i => `${i.id}:${i.name}`).join(', ') : "None";
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `FRAGMENTATION AXE DE TRANSFERT. Identités Scellées: ${bpContext}. Script: ${script}. Diviser en fragments narratifs.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            order: { type: Type.INTEGER },
            header: { type: Type.STRING },
            script: { type: Type.STRING },
            visualPrompt: { type: Type.STRING },
            narrationText: { type: Type.STRING },
            linkedIdentityIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            technical: {
              type: Type.OBJECT,
              properties: {
                focalLength: { type: Type.STRING },
                lighting: { type: Type.STRING },
                cameraMovement: { type: Type.STRING },
                rhythm: { type: Type.STRING }
              }
            }
          },
          required: ["id", "order", "header", "script", "visualPrompt", "narrationText", "technical", "linkedIdentityIds"]
        }
      }
    }
  });
  
  const rawData = JSON.parse(response.text || "[]");
  return rawData.map((s: any) => ({
    ...s,
    fidelityScore: 100,
    assets: { image: "", audio: "", video: "" }
  }));
}

export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

export function encode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export async function generateSpeech(text: string, voiceName: string): Promise<string> {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
    }
  });
  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
}

export function createGilganeshChat(scriptContext: string, blueprint?: ProjectBlueprint) {
  const ai = getAI();
  return ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: `Tu es GILGANESH. Ton but est de sublimer l'ADN scellé dans le blueprint.`
    }
  });
}
