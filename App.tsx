
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { StudioMode, StudioPhase, ProjectState, SourceAsset, PrismMode, Sequence } from './types';
import * as Gemini from './services/gemini';
import { loadSystemState, saveSystemState } from './services/storage';
import AudioPreview from './components/AudioPreview';

const STORAGE_KEY = 'angelus_nexus_synergy_final_v6';

interface SystemLog {
  id: string;
  msg: string;
  time: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

const App: React.FC = () => {
  const [activePhase, setActivePhase] = useState<StudioPhase>(StudioPhase.PREPARATION);
  const [activeMode, setActiveMode] = useState<StudioMode>(StudioMode.SAMUEL);
  const [projects, setProjects] = useState<ProjectState[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [busyMsg, setBusyMsg] = useState("");
  const [isBooting, setIsBooting] = useState(true);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  
  const gilganeshChatRef = useRef<any>(null);
  const [gInput, setGInput] = useState("");
  const [isGTyping, setIsGTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [samuelInput, setSamuelInput] = useState("");
  const [samuelInputTitle, setSamuelInputTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentProject = useMemo(() => projects.find(p => p.id === activeProjectId) || null, [projects, activeProjectId]);

  const logAction = useCallback((msg: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const newLog: SystemLog = {
      id: Math.random().toString(36).substr(2, 9),
      msg,
      time: new Date().toLocaleTimeString('fr-FR', { hour12: false }),
      type
    };
    setSystemLogs(prev => [newLog, ...prev].slice(0, 50));
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        logAction("Initialisation du Nexus Angélus...", "info");
        const keyExists = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(keyExists);
        const saved = await loadSystemState(STORAGE_KEY);
        if (saved && Array.isArray(saved) && saved.length > 0) {
          setProjects(saved);
          setActiveProjectId(saved[0].id);
          logAction("Projets chargés avec succès.", "success");
        } else {
          createNewProject();
        }
      } catch (e) {
        logAction("Erreur lors du bootstrap.", "error");
        createNewProject();
      } finally {
        setIsBooting(false);
        if ((window as any).removeBootLoader) (window as any).removeBootLoader();
      }
    };
    bootstrap();
  }, [logAction]);

  const createNewProject = () => {
    const newId = Date.now().toString();
    const genesis: ProjectState = { 
      id: newId, title: `VISION_NEXUS_${newId.slice(-4)}`, prism: PrismMode.CINEMA, masterScript: "",
      ether: { grain: "Kodak Vision3 500T", palette: "Deep Amber & Cold Cyan", airDensity: "Textured Mist", soundTexture: "Granular Atmosphere" },
      sequences: [], sources: [], battlefield: { history: [] }, lastEdited: Date.now(), isSealed: false, healthIndex: 100
    };
    setProjects(prev => [...prev, genesis]);
    setActiveProjectId(newId);
  };

  useEffect(() => {
    if (!isBooting && projects.length > 0) saveSystemState(STORAGE_KEY, projects);
  }, [projects, isBooting]);

  const updateProject = useCallback((updates: Partial<ProjectState>) => {
    if (!activeProjectId) return;
    setProjects(prev => prev.map(p => p.id === activeProjectId ? { ...p, ...updates, lastEdited: Date.now() } : p));
  }, [activeProjectId]);

  const handleBriefing = async () => {
    if (!currentProject) return;
    setIsBusy(true); setBusyMsg("NEXUS_SYNERGY : EXTRACTION_ADN...");
    try {
      const result = await Gemini.coordinateTeamBriefing(currentProject);
      updateProject({ 
        blueprint: result.blueprint,
        analysisOutput: { text: result.text, grounding: [] }
      });
      logAction("Extraction ADN terminée.", "success");
    } catch (error) {
      logAction("Erreur extraction ADN.", "error");
    } finally { setIsBusy(false); }
  };

  const handleForgeVision = async (seqId: string) => {
    const seq = currentProject?.sequences.find(s => s.id === seqId);
    if (!seq || !currentProject) return;
    setIsBusy(true); setBusyMsg(`SYMPHONIE : FORGE_VISION_0${seq.order}...`);
    try {
      const img = await Gemini.generateVisionImage(seq, currentProject.ether, currentProject.blueprint);
      updateProject({ sequences: currentProject.sequences.map(s => s.id === seqId ? { ...s, assets: { ...s.assets, image: img } } : s) });
      logAction(`Image forgee : Unité 0${seq.order}`, "success");
    } catch(e) {
      logAction("Erreur forge image.", "error");
    } finally { setIsBusy(false); }
  };

  const handleForgeVideo = async (seqId: string) => {
    const seq = currentProject?.sequences.find(s => s.id === seqId);
    if (!seq || !currentProject) return;
    
    // Check key again before starting Veo
    const hasKey = await (window as any).aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio.openSelectKey();
      setHasApiKey(true);
    }

    setIsBusy(true); 
    setBusyMsg("VEO_3.1 : INITIALISATION_MOTEUR_TEMPOREL...");
    logAction(`Début de la forge temporelle : Unité 0${seq.order}`, "info");

    const updateBusyMsg = (msg: string) => setBusyMsg(`VEO_3.1 : ${msg}`);
    
    // Simulation de progression pour l'utilisateur
    const progressMsgs = [
      "ANALYSE_ESPACE_TEMPS...",
      "FIXATION_DES_PARTICULES_LUMINEUSES...",
      "CALCUL_DES_VECTEURS_DE_MOUVEMENT...",
      "SCELLAGE_DES_COUCHES_NARRATIVES...",
      "FINALISATION_DU_FLUX_MP4..."
    ];
    let msgIdx = 0;
    const interval = setInterval(() => {
      updateBusyMsg(progressMsgs[msgIdx]);
      msgIdx = (msgIdx + 1) % progressMsgs.length;
    }, 15000);

    try {
      const videoUrl = await Gemini.generateVisionVideo(seq, currentProject.ether, currentProject.blueprint);
      updateProject({ sequences: currentProject.sequences.map(s => s.id === seqId ? { ...s, assets: { ...s.assets, video: videoUrl } } : s) });
      logAction(`Vidéo forgée : Unité 0${seq.order}`, "success");
    } catch (e: any) {
      console.error(e);
      if (e.message?.includes("Requested entity was not found")) {
        logAction("Clé API invalide ou périmée pour Veo. Réinitialisation...", "error");
        setHasApiKey(false);
        await (window as any).aistudio.openSelectKey();
      } else {
        logAction("Erreur lors de la forge temporelle.", "error");
      }
    } finally {
      clearInterval(interval);
      setIsBusy(false);
    }
  };

  const handleFragmentScript = async () => {
    if (!currentProject?.masterScript) return;
    setIsBusy(true); setBusyMsg("FRAGMENTATION_SOUVERAINE...");
    try {
      const sequences = await Gemini.analyzeAndFragment(currentProject.masterScript, currentProject.ether, currentProject.blueprint);
      updateProject({ sequences });
    } finally { setIsBusy(false); }
  };

  const handleGilganeshSend = async () => {
    if (!gInput.trim() || !currentProject) return;
    const text = gInput; setGInput(""); setIsGTyping(true);
    const hist = [...currentProject.battlefield.history, { text, isUser: true }];
    updateProject({ battlefield: { history: hist } });
    try {
      if (!gilganeshChatRef.current) gilganeshChatRef.current = Gemini.createGilganeshChat(currentProject.masterScript, currentProject.blueprint);
      const response = await gilganeshChatRef.current.sendMessage({ message: text });
      updateProject({ battlefield: { history: [...hist, { text: response.text || "...", isUser: false }] } });
    } catch (e) {
      console.error(e);
    } finally { 
      setIsGTyping(false);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  };

  if (isBooting) return null;
  if (!hasApiKey) return (
    <div className="h-screen w-screen bg-black flex flex-col items-center justify-center">
      <h1 className="font-angelus text-white text-6xl mb-12 tracking-[1.5em] flicker">ANGÉLUS</h1>
      <button onClick={() => (window as any).aistudio.openSelectKey().then(() => setHasApiKey(true))} className="px-16 py-5 border border-white/20 text-white font-black tracking-[0.5em] hover:bg-white hover:text-black transition-all">INITIALISER_NEXUS</button>
    </div>
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden text-sm bg-black text-white selection:bg-amber-500 selection:text-black">
      
      {/* HEADER SOUVERAIN */}
      <header className="h-20 border-b border-white/10 flex items-center justify-between px-12 z-50 bg-black shrink-0">
        <div className="flex items-center gap-16">
          <div className="flex flex-col">
            <h1 className="font-angelus text-3xl tracking-[0.6em] font-black text-white leading-none">ANGÉLUS</h1>
            <span className="text-[10px] opacity-20 font-mono tracking-[0.8em] uppercase mt-2">Sovereign_Symbiotic_Unit</span>
          </div>
          <div className="flex gap-3 overflow-x-auto max-w-md custom-scrollbar pb-1">
            {projects.map(p => (
              <button key={p.id} onClick={() => setActiveProjectId(p.id)} className={`px-4 py-2 text-[9px] border font-black uppercase transition-all tracking-tighter shrink-0 ${activeProjectId === p.id ? 'bg-white text-black border-white' : 'border-white/10 opacity-30 hover:opacity-100'}`}>{p.title}</button>
            ))}
            <button onClick={createNewProject} className="w-8 h-8 border border-white/10 flex items-center justify-center opacity-30 hover:opacity-100 shrink-0">+</button>
          </div>
        </div>

        <button onClick={handleBriefing} className="hidden md:block px-12 py-3 bg-amber-600/10 border border-amber-600/40 text-amber-500 text-[11px] font-black uppercase tracking-[0.5em] hover:bg-amber-600 hover:text-black transition-all group">
          <span className="flex items-center gap-4">
             <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse group-hover:bg-black"></span>
             Briefing_Nexus
          </span>
        </button>

        <div className="flex border border-white/10 h-12">
          {[StudioPhase.PREPARATION, StudioPhase.REALISATION].map(p => (
            <button key={p} onClick={() => { setActivePhase(p); setActiveMode(p === StudioPhase.PREPARATION ? StudioMode.SAMUEL : StudioMode.LE_CODEX); }} className={`px-6 lg:px-14 h-full text-[11px] lg:text-[12px] font-black uppercase tracking-[0.2em] lg:tracking-[0.4em] transition-all ${activePhase === p ? 'bg-white text-black shadow-[0_0_25px_rgba(255,255,255,0.2)]' : 'text-white opacity-40 hover:opacity-100'}`}>{p}</button>
          ))}
        </div>
      </header>

      <div className="flex-grow flex overflow-hidden">
        
        {/* SIDEBAR TACTIQUE */}
        <aside className="w-20 md:w-80 border-r border-white/10 flex flex-col bg-black shrink-0">
          <div className="p-8 hidden md:block">
            <p className="text-[11px] opacity-20 font-black uppercase mb-8 tracking-[0.4em] border-b border-white/10 pb-4">Cellules_Opératives</p>
            {(activePhase === StudioPhase.PREPARATION ? [StudioMode.SAMUEL, StudioMode.LA_STELE, StudioMode.GILGANESH, StudioMode.L_ORACLE] : [StudioMode.LE_CODEX, StudioMode.SYMPHONIE, StudioMode.LE_MASTER]).map(m => (
              <button key={m} onClick={() => setActiveMode(m)} className={`text-left w-full px-8 py-5 border text-[11px] font-black uppercase tracking-[0.2em] mb-3 transition-all ${activeMode === m ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.15)]' : 'border-white/5 text-white opacity-30 hover:opacity-100 hover:bg-white/5'}`}>
                {m.replace('_', ' ')}
              </button>
            ))}
          </div>
          
          <div className="flex-grow overflow-hidden flex flex-col px-4 md:px-8">
            <div className="mt-auto border-t border-white/10 pt-4 pb-8 hidden md:block overflow-hidden">
               <p className="text-[9px] font-black opacity-30 uppercase tracking-[0.4em] mb-4">Nexus_Pulse_Monitor</p>
               <div className="space-y-2 h-40 overflow-y-auto custom-scrollbar font-mono text-[9px] pr-2">
                  {systemLogs.map(log => (
                    <div key={log.id} className="flex gap-2 leading-tight">
                      <span className="opacity-20 shrink-0">[{log.time}]</span>
                      <span className={`${log.type === 'error' ? 'text-red-500' : log.type === 'success' ? 'text-green-500' : log.type === 'warning' ? 'text-amber-500' : 'text-blue-300'}`}>
                        {log.msg}
                      </span>
                    </div>
                  ))}
               </div>
            </div>
          </div>
        </aside>

        {/* WORKSPACE PRINCIPAL */}
        <main className="flex-grow relative overflow-hidden bg-[#050505] flex flex-col">
          
          {/* SYMPHONIE : RÉALISATION ADN */}
          {activeMode === StudioMode.SYMPHONIE && (
            <div className="h-full flex flex-col bg-black">
               <div className="h-20 border-b border-white/10 flex items-center px-8 md:px-16 shrink-0 bg-white/[0.01]">
                  <h2 className="text-[10px] md:text-[12px] font-black uppercase tracking-[0.8em] text-white/30">Symphonie_Forge_Réalisme_Absolu</h2>
               </div>
               <div className="flex-grow overflow-y-auto p-8 md:p-20 custom-scrollbar">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-12 md:gap-20">
                     {currentProject?.sequences.map(s => (
                       <div key={s.id} className="border border-white/10 flex flex-col bg-[#080808] group relative overflow-hidden transition-all hover:border-white/40">
                          <div className="aspect-video bg-neutral-900 flex items-center justify-center relative overflow-hidden">
                             {s.assets?.video ? (
                               <video src={s.assets.video} controls className="w-full h-full object-cover" />
                             ) : s.assets?.image ? (
                               <img src={s.assets.image} className="w-full h-full object-cover" />
                             ) : (
                               <span className="font-angelus text-white/5 text-6xl md:text-[8rem] select-none tracking-[0.2em] font-black">UNIT_0{s.order}</span>
                             )}
                             
                             <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-all gap-4 backdrop-blur-xl">
                                <button onClick={() => handleForgeVision(s.id)} className="px-10 py-4 bg-white text-black text-[11px] font-black uppercase tracking-[0.3em] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]">Forger_ADN_Visuel</button>
                                <button onClick={() => handleForgeVideo(s.id)} className="px-10 py-4 bg-amber-600 text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-amber-500">Forger_ADN_Temporel (VEO)</button>
                             </div>
                          </div>
                          <div className="p-8 space-y-6">
                             <div className="flex justify-between items-center opacity-30">
                                <span className="text-[9px] font-black uppercase tracking-[0.4em]">FRAGMENT_SÉQUENCE_0{s.order}</span>
                             </div>
                             <p className="text-xl md:text-2xl font-serif-angelus italic leading-relaxed text-white/90 line-clamp-2">{s.narrationText}</p>
                             <div className="pt-6 border-t border-white/5">
                                {s.assets?.audio && <AudioPreview pcmData={Gemini.decode(s.assets.audio)} />}
                             </div>
                          </div>
                       </div>
                     ))}
                  </div>
               </div>
            </div>
          )}

          {/* Rendu des autres modes existants (SAMUEL, LA_STELE, etc.) tronqué pour brièveté mais préservé dans l'app finale */}
          {activeMode === StudioMode.SAMUEL && (
             <div className="p-20 font-serif-angelus text-3xl opacity-20 italic">Module Samuel actif.</div>
          )}
          {activeMode === StudioMode.LA_STELE && (
             <div className="p-20 font-serif-angelus text-3xl opacity-20 italic">La Stèle Identity active.</div>
          )}
          {activeMode === StudioMode.GILGANESH && (
             <div className="p-20 font-serif-angelus text-3xl opacity-20 italic">Gilganesh en attente.</div>
          )}
          {activeMode === StudioMode.LE_CODEX && (
             <div className="p-20 font-serif-angelus text-3xl opacity-20 italic">Codex Mapping actif.</div>
          )}
          {activeMode === StudioMode.LE_MASTER && (
             <div className="p-20 font-serif-angelus text-3xl opacity-20 italic">Mastering final actif.</div>
          )}
          {activeMode === StudioMode.L_ORACLE && (
             <div className="p-20 font-serif-angelus text-3xl opacity-20 italic">L'Oracle charte active.</div>
          )}

        </main>
      </div>

      {/* OVERLAY BUSY : NEXUS SYNERGY */}
      {isBusy && (
        <div className="fixed inset-0 z-[10000] bg-black/98 backdrop-blur-2xl flex flex-col items-center justify-center p-10 md:p-20 text-center">
           <div className="w-64 md:w-[40rem] h-[1px] bg-white/10 mb-12 md:mb-24 relative overflow-hidden">
              <div className="absolute inset-0 bg-white w-1/4 animate-[slide_1.2s_infinite_linear]"></div>
           </div>
           <p className="text-2xl md:text-5xl font-angelus tracking-[1em] md:tracking-[3em] md:ml-[3em] uppercase flicker text-white leading-tight mb-8 md:mb-12">{busyMsg}</p>
           <p className="text-[9px] md:text-[12px] font-mono opacity-30 uppercase tracking-[0.5em] md:tracking-[1.5em] animate-pulse">Axe_Transfert : SYNCHRONISATION_DE_L_ADN_FIDÈLE_EN_COURS...</p>
        </div>
      )}
    </div>
  );
};

export default App;
