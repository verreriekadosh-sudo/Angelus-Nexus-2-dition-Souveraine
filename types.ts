
export enum StudioPhase {
  PREPARATION = 'PRÉPARATION',
  REALISATION = 'RÉALISATION'
}

export enum StudioMode {
  SAMUEL = 'SAMUEL', 
  LA_STELE = 'LA_STELE', 
  L_ORACLE = 'L_ORACLE', 
  GILGANESH = 'GILGANESH',
  LE_CODEX = 'LE_CODEX', 
  SYMPHONIE = 'SYMPHONIE', 
  LE_MASTER = 'LE_MASTER'
}

export enum PrismMode {
  COMMERCIAL = 'PUBLICITÉ',
  CINEMA = 'CINÉMA',
  DOCUMENTARY = 'DOCUMENTAIRE',
  EXPERIMENTAL = 'EXPÉRIMENTAL'
}

export interface VisualIdentity {
  id: string;
  name: string;
  category: 'character' | 'location' | 'object';
  visualMarkers: string;
  technicalConstraint: string;
}

export interface ProjectBlueprint {
  identities: VisualIdentity[];
  narrativeTone: string;
  technicalGrammar: string;
}

export interface EtherConfig {
  grain: string;           
  palette: string;         
  airDensity: string;      
  soundTexture: string;
}

export interface TechnicalParams {
  focalLength: string;
  lighting: string;
  cameraMovement: string;
  rhythm: string;
  timing?: string;
}

export interface Sequence {
  id: string;
  order: number;
  header: string; 
  script: string;
  visualPrompt: string;
  narrationText: string;
  technical: TechnicalParams;
  linkedIdentityIds: string[]; // Axe de transfert : IDs du Blueprint liés à ce fragment
  fidelityScore: number;       // Score de fidélité au travail préparatoire
  assets: {
    image?: string; 
    audio?: string;
    video?: string;
  };
}

export type SourceType = 'web' | 'text' | 'image';

export interface SourceAsset {
  id: string;
  type: SourceType;
  data: string; 
  mimeType?: string;
  name: string;
}

export interface ProjectState {
  id: string;
  title: string;
  prism: PrismMode;
  masterScript: string;
  ether: EtherConfig;
  sequences: Sequence[];
  sources: SourceAsset[];
  blueprint?: ProjectBlueprint;
  isSealed: boolean;
  healthIndex: number;
  analysisOutput?: {
    text: string;
    grounding: any[];
  };
  battlefield: {
    history: {text: string, isUser: boolean, grounding?: any[]}[];
  };
  lastEdited: number;
}
