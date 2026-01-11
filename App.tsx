
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { StudioMode, StudioPhase, ProjectState, SourceAsset, PrismMode, Sequence } from './types';
import * as Gemini from './services/gemini';
import { loadSystemState, saveSystemState } from './services/storage';
import AudioPreview from './components/AudioPreview';

const STORAGE_KEY = 'angelus_nexus_synergy_final_v6';

const App: React.FC = () => {
  const [activePhase, setActivePhase] = useState<StudioPhase>(StudioPhase.PREPARATION);
  const [activeMode, setActiveMode] = useState<StudioMode>(StudioMode.SAMUEL);
  const [projects, setProjects] = useState<ProjectState[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [busyMsg, setBusyMsg] = useState("");
  const [isBooting, setIsBooting] = useState(true);
  const [hasApiKey, setHasApiKey] = useState(false);
  
  const gilganeshChatRef = useRef<any>(null);
  const [gInput, setGInput] = useState("");
  const [isGTyping, setIsGTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [samuelInput, setSamuelInput] = useState("");
  const [samuelInputTitle, setSamuelInputTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentProject = useMemo(() => projects.find(p => p.id === activeProjectId) || null, [projects, activeProjectId]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const keyExists = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(keyExists);
        const saved = await loadSystemState(STORAGE_KEY);
        if (saved && Array.isArray(saved) && saved.length > 0) {
          setProjects(saved);
          setActiveProjectId(saved[0].id);
        } else {
          createNewProject();
        }
      } catch (e) {
        createNewProject();
      } finally {
        setIsBooting(false);
        if ((window as any).removeBootLoader) (window as any).removeBootLoader();
      }
    };
    bootstrap();
  }, []);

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
    document.body.classList.add('theme-sovereign');
  }, [projects, isBooting]);

  const updateProject = useCallback((updates: Partial<ProjectState>) => {
    if (!activeProjectId) return;
    setProjects(prev => prev.map(p => p.id === activeProjectId ? { ...p, ...updates, lastEdited: Date.now() } : p));
  }, [activeProjectId]);

  const handleBriefing = async () => {
    if (!currentProject) return;
    setIsBusy(true); setBusyMsg("NEXUS_SYNERGY : SCELLEMENT_DE_L_ADN_VISUEL...");
    try {
      const result = await Gemini.coordinateTeamBriefing(currentProject);
      updateProject({ 
        blueprint: result.blueprint,
        analysisOutput: { text: result.text, grounding: [] },
        healthIndex: 100
      });
      gilganeshChatRef.current = null;
    } catch (error) {
      console.error(error);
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

  const handleFragmentScript = async () => {
    if (!currentProject?.masterScript) return;
    setIsBusy(true); setBusyMsg("AXE_DE_TRANSFERT : FRAGMENTATION_SOUVERAINE...");
    try {
      const sequences = await Gemini.analyzeAndFragment(currentProject.masterScript, currentProject.ether, currentProject.blueprint);
      updateProject({ sequences });
    } finally { setIsBusy(false); }
  };

  const handleForgeVision = async (seqId: string) => {
    const seq = currentProject?.sequences.find(s => s.id === seqId);
    if (!seq || !currentProject) return;
    setIsBusy(true); setBusyMsg(`SYMPHONIE : RÉALISATION_FIDÈLE_UNIT_0${seq.order}...`);
    try {
      const img = await Gemini.generateVisionImage(seq, currentProject.ether, currentProject.blueprint);
      updateProject({ sequences: currentProject.sequences.map(s => s.id === seqId ? { ...s, assets: { ...s.assets, image: img } } : s) });
    } finally { setIsBusy(false); }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentProject) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = ev.target?.result as string;
      updateProject({ sources: [...currentProject.sources, { id: Date.now().toString(), type: 'image', name: file.name, data, mimeType: file.type }] });
    };
    reader.readAsDataURL(file);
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
          <div className="flex gap-3">
            {projects.map(p => (
              <button key={p.id} onClick={() => setActiveProjectId(p.id)} className={`px-6 py-2 text-[10px] border font-black uppercase transition-all tracking-tighter ${activeProjectId === p.id ? 'bg-white text-black border-white' : 'border-white/10 opacity-30 hover:opacity-100'}`}>{p.title}</button>
            ))}
            <button onClick={createNewProject} className="w-10 h-10 border border-white/10 flex items-center justify-center opacity-30 hover:opacity-100">+</button>
          </div>
        </div>

        <button onClick={handleBriefing} className="px-12 py-3 bg-amber-600/10 border border-amber-600/40 text-amber-500 text-[11px] font-black uppercase tracking-[0.5em] hover:bg-amber-600 hover:text-black transition-all group">
          <span className="flex items-center gap-4">
             <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse group-hover:bg-black"></span>
             Briefing_Nexus
          </span>
        </button>

        <div className="flex border border-white/10 h-12">
          {[StudioPhase.PREPARATION, StudioPhase.REALISATION].map(p => (
            <button key={p} onClick={() => { setActivePhase(p); setActiveMode(p === StudioPhase.PREPARATION ? StudioMode.SAMUEL : StudioMode.LE_CODEX); }} className={`px-14 h-full text-[12px] font-black uppercase tracking-[0.4em] transition-all ${activePhase === p ? 'bg-white text-black shadow-[0_0_25px_rgba(255,255,255,0.2)]' : 'text-white opacity-40 hover:opacity-100'}`}>{p}</button>
          ))}
        </div>
      </header>

      <div className="flex-grow flex overflow-hidden">
        
        {/* SIDEBAR TACTIQUE */}
        <aside className="w-80 border-r border-white/10 flex flex-col p-8 bg-black shrink-0">
          <p className="text-[11px] opacity-20 font-black uppercase mb-8 tracking-[0.4em] border-b border-white/10 pb-4">Cellules_Opératives</p>
          {(activePhase === StudioPhase.PREPARATION ? [StudioMode.SAMUEL, StudioMode.LA_STELE, StudioMode.GILGANESH, StudioMode.L_ORACLE] : [StudioMode.LE_CODEX, StudioMode.SYMPHONIE, StudioMode.LE_MASTER]).map(m => (
            <button key={m} onClick={() => setActiveMode(m)} className={`text-left px-8 py-5 border text-[12px] font-black uppercase tracking-[0.3em] mb-3 transition-all ${activeMode === m ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.15)]' : 'border-white/5 text-white opacity-30 hover:opacity-100 hover:bg-white/5'}`}>
              {m.replace('_', ' ')}
            </button>
          ))}
          
          {currentProject?.blueprint && (
            <div className="mt-12 flex-grow overflow-y-auto custom-scrollbar pr-4">
              <p className="text-[10px] opacity-30 uppercase font-black tracking-[0.4em] mb-6 flex items-center gap-3">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                ADN_Locked
              </p>
              <div className="space-y-5">
                {currentProject.blueprint.identities.map(id => (
                  <div key={id.id} className="p-5 border border-white/10 bg-white/[0.02] group relative hover:border-amber-600/30 transition-all">
                    <span className="text-[12px] font-black uppercase text-amber-500 block mb-2">{id.name}</span>
                    <p className="text-[10px] opacity-40 uppercase leading-relaxed line-clamp-2 italic font-mono">{id.visualMarkers}</p>
                    <div className="mt-3 text-[9px] font-black opacity-10 uppercase tracking-widest">{id.category}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* WORKSPACE PRINCIPAL */}
        <main className="flex-grow relative overflow-hidden bg-[#050505] flex flex-col">
          
          {/* SAMUEL : INGESTION ADN */}
          {activeMode === StudioMode.SAMUEL && (
            <div className="h-full flex flex-col md:flex-row overflow-hidden">
              <div className="w-full md:w-1/2 border-r border-white/10 flex flex-col p-14 space-y-10 overflow-y-auto custom-scrollbar">
                <h3 className="text-xs font-black uppercase opacity-20 tracking-[0.6em] mb-4 italic">Cellule_Ingestion_Samuel</h3>
                <input value={currentProject?.masterScript || ""} onChange={e => updateProject({ masterScript: e.target.value })} placeholder="DÉPOSEZ VOTRE SCRIPT MASTER ICI..." className="w-full bg-transparent border border-white/10 p-6 font-black outline-none text-xs tracking-[0.4em] focus:border-white/40 mb-4" />
                <input value={samuelInputTitle} onChange={e => setSamuelInputTitle(e.target.value)} placeholder="NOM DE LA SOURCE (EX: ACTEUR_A)" className="w-full bg-transparent border border-white/10 p-6 font-black outline-none text-xs tracking-[0.4em] focus:border-white/40 transition-all" />
                <textarea value={samuelInput} onChange={e => setSamuelInput(e.target.value)} placeholder="Détails physiques, textures, matériaux, lumière source..." className="w-full bg-transparent border border-white/10 p-10 h-80 outline-none resize-none font-mono text-xs leading-relaxed focus:border-white/40 transition-all" />
                <div className="flex gap-4">
                  <button onClick={() => {
                    if (!samuelInput.trim() || !currentProject) return;
                    updateProject({ sources: [...currentProject.sources, { id: Date.now().toString(), type: 'text', name: samuelInputTitle || "ADN_Fragment", data: samuelInput }] });
                    setSamuelInput(""); setSamuelInputTitle("");
                  }} className="flex-grow py-6 bg-white text-black text-[13px] font-black uppercase tracking-[0.5em] hover:bg-neutral-200 transition-all">Fixer_Source</button>
                  <button onClick={() => fileInputRef.current?.click()} className="px-12 py-6 border border-white/10 text-[13px] font-black uppercase tracking-[0.3em] hover:bg-white/5 transition-all">Image_</button>
                  <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                </div>
                <div className="space-y-4 pt-10">
                   {currentProject?.sources.map(s => (
                     <div key={s.id} className="p-5 border border-white/5 flex justify-between items-center text-[10px] bg-white/[0.01] hover:bg-white/[0.04] transition-all group">
                        <div className="flex items-center gap-6">
                           {s.type === 'image' && <img src={s.data} className="w-16 h-16 object-cover border border-white/10 grayscale group-hover:grayscale-0 transition-all" />}
                           <span className="opacity-60 font-black tracking-[0.3em] uppercase">{s.name}</span>
                        </div>
                        <button onClick={() => updateProject({ sources: currentProject.sources.filter(x => x.id !== s.id) })} className="text-red-600 opacity-20 hover:opacity-100 font-black px-6">SUPPRIMER</button>
                     </div>
                   ))}
                </div>
              </div>
              <div className="flex-grow flex flex-col p-20 overflow-y-auto custom-scrollbar">
                 <h3 className="text-xs font-black uppercase opacity-20 tracking-[0.6em] mb-16 italic">Rendu_Grammatical_Samuel</h3>
                 <div className="font-serif-angelus text-3xl leading-relaxed whitespace-pre-wrap text-white/80 italic">
                    {currentProject?.blueprint?.technicalGrammar || "L'Axe de Transfert attend le scellement ADN. Samuel est en veille."}
                 </div>
              </div>
            </div>
          )}

          {/* LA STÈLE : GRAPHE D'ADN */}
          {activeMode === StudioMode.LA_STELE && (
            <div className="h-full p-20 overflow-y-auto custom-scrollbar bg-black">
              <h2 className="text-xs font-black uppercase tracking-[1em] opacity-20 mb-20 text-center">LA_STÈLE_IDENTITAIRE_SOUVERAINE</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 max-w-7xl mx-auto">
                {currentProject?.blueprint?.identities.map(id => (
                  <div key={id.id} className="border border-white/10 p-12 bg-white/[0.02] hover:bg-white/[0.04] transition-all relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-10 font-mono text-[8px] tracking-widest">{id.id}</div>
                    <span className="text-[11px] font-black uppercase opacity-30 tracking-[0.5em] mb-4 block">IDENTITÉ_SCÉLLÉE</span>
                    <h3 className="text-4xl font-angelus font-bold text-amber-500 mb-8 tracking-widest group-hover:scale-105 transition-transform">{id.name}</h3>
                    <div className="space-y-6">
                       <div className="border-l-2 border-amber-600/30 pl-6 py-2">
                          <p className="text-[10px] font-mono opacity-60 uppercase leading-relaxed font-bold">{id.visualMarkers}</p>
                       </div>
                       <div className="pt-6 border-t border-white/10">
                          <span className="text-[9px] font-black opacity-20 uppercase tracking-widest block mb-2">LOI_CAMÉRA</span>
                          <p className="text-[11px] font-mono font-bold uppercase tracking-tighter text-white/40">{id.technicalConstraint}</p>
                       </div>
                    </div>
                  </div>
                ))}
                {(!currentProject?.blueprint?.identities || currentProject.blueprint.identities.length === 0) && (
                  <div className="col-span-full h-96 flex items-center justify-center border border-white/5 italic opacity-20 text-4xl font-serif-angelus text-center">Aucun ADN scellé.<br/>Lancer le Briefing Nexus pour extraire les identités.</div>
                )}
              </div>
            </div>
          )}

          {/* GILGANESH : CHAT ADN */}
          {activeMode === StudioMode.GILGANESH && (
            <div className="h-full flex flex-col bg-black overflow-hidden relative">
              <div className="h-20 border-b border-white/10 flex items-center px-12 justify-between shrink-0 bg-white/[0.01]">
                <h2 className="text-[11px] font-black uppercase tracking-[0.8em] text-amber-500/50">Mentor_de_Vision_Gilganesh</h2>
                <span className="text-[9px] font-mono opacity-20 uppercase tracking-widest">ADN_FIDELITY_SYNC: ACTIVE</span>
              </div>
              <div className="flex-grow overflow-y-auto p-16 space-y-16 custom-scrollbar pb-60">
                 {currentProject?.battlefield.history.map((msg, i) => (
                   <div key={i} className={`flex gap-12 ${msg.isUser ? 'opacity-40' : ''}`}>
                      <span className={`font-black text-[11px] uppercase w-32 shrink-0 tracking-[0.5em] mt-2 ${msg.isUser ? 'text-white' : 'text-amber-500'}`}>{msg.isUser ? 'DIRECTEUR' : 'GILGANESH'} :</span>
                      <div className={`text-2xl leading-relaxed ${!msg.isUser ? 'font-serif-angelus italic text-4xl text-amber-500/90' : 'font-mono text-xl'}`}>{msg.text}</div>
                   </div>
                 ))}
                 {isGTyping && <div className="text-amber-500 animate-pulse font-black text-[12px] tracking-[1.5em] ml-44">CALCUL_RÉSONANCE_ADN...</div>}
                 <div ref={chatEndRef} />
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black via-black to-transparent flex items-center px-16 gap-8 pb-10">
                <input 
                  autoFocus 
                  value={gInput} 
                  onChange={e => setGInput(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleGilganeshSend()} 
                  placeholder="CONSULTEZ LE MENTOR SUR L'ADN DU PROJET..." 
                  className="flex-grow bg-transparent border-b border-white/20 outline-none font-serif-angelus italic text-5xl text-amber-500/80 placeholder:opacity-10 pb-4" 
                />
                <button onClick={handleGilganeshSend} className="px-16 py-6 bg-amber-600 text-black font-black text-sm uppercase tracking-[0.4em] hover:bg-amber-500 transition-all">TRANSMETTRE_</button>
              </div>
            </div>
          )}

          {/* LE CODEX : MAPPING ADN */}
          {activeMode === StudioMode.LE_CODEX && (
            <div className="h-full flex flex-col bg-black">
              <div className="h-20 border-b border-white/10 flex items-center px-16 justify-between shrink-0 bg-white/[0.02]">
                <h2 className="text-[12px] font-black uppercase tracking-[0.8em] text-white/30">Codex_Fragmentation_et_Mapping_Souverain</h2>
                <button onClick={handleFragmentScript} className="px-14 py-4 bg-white text-black text-[12px] font-black uppercase tracking-[0.5em] hover:shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all">FORCER_LE_MAPPING</button>
              </div>
              <div className="flex-grow overflow-y-auto p-20 space-y-20 custom-scrollbar">
                {currentProject?.sequences.map(s => (
                  <div key={s.id} className="border border-white/5 p-20 flex gap-24 bg-white/[0.01] hover:bg-white/[0.03] transition-all relative group">
                    <span className="font-angelus text-[14rem] opacity-5 font-bold w-48 shrink-0 leading-none select-none">{s.order < 10 ? `0${s.order}` : s.order}</span>
                    <div className="flex-grow space-y-12">
                      <div className="flex justify-between items-center border-b border-white/10 pb-8">
                        <h4 className="font-bold text-lg uppercase tracking-[0.6em] text-white/50">{s.header}</h4>
                        <div className="flex gap-4">
                          {s.linkedIdentityIds.map(id => {
                            const ident = currentProject.blueprint?.identities.find(i => i.id === id);
                            return ident ? <span key={id} className="px-5 py-2 bg-amber-600/10 border border-amber-600/40 text-[10px] font-black text-amber-500 uppercase tracking-[0.3em] shadow-[0_0_20px_rgba(217,119,6,0.1)]">LOCKED: {ident.name}</span> : null;
                          })}
                        </div>
                      </div>
                      <p className="font-serif-angelus text-5xl italic leading-relaxed text-white/95">{s.script}</p>
                      <div className="pt-10 flex gap-20">
                         <div className="flex flex-col gap-3">
                            <span className="text-[10px] font-black opacity-20 uppercase tracking-[0.5em]">AXE_MOUVEMENT</span>
                            <span className="text-sm font-bold uppercase tracking-[0.2em] text-white/70">{s.technical.cameraMovement}</span>
                         </div>
                         <div className="flex flex-col gap-3">
                            <span className="text-[10px] font-black opacity-20 uppercase tracking-[0.5em]">AXE_LUMIÈRE</span>
                            <span className="text-sm font-bold uppercase tracking-[0.2em] text-white/70">{s.technical.lighting}</span>
                         </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SYMPHONIE : RÉALISATION ADN */}
          {activeMode === StudioMode.SYMPHONIE && (
            <div className="h-full flex flex-col bg-black">
               <div className="h-20 border-b border-white/10 flex items-center px-16 shrink-0 bg-white/[0.01]">
                  <h2 className="text-[12px] font-black uppercase tracking-[0.8em] text-white/30">Symphonie_Forge_Réalisme_Absolu</h2>
               </div>
               <div className="flex-grow overflow-y-auto p-20 custom-scrollbar">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-20">
                     {currentProject?.sequences.map(s => (
                       <div key={s.id} className="border border-white/10 flex flex-col bg-[#080808] group relative overflow-hidden transition-all hover:border-white/40">
                          <div className="aspect-video bg-neutral-900 flex items-center justify-center relative overflow-hidden">
                             {s.assets?.image ? <img src={s.assets.image} className="w-full h-full object-cover transition-transform duration-[15s] group-hover:scale-110" /> : <span className="font-angelus text-white/5 text-[10rem] select-none tracking-[0.5em] font-black">UNIT_0{s.order}</span>}
                             <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-all gap-8 backdrop-blur-xl">
                                <button onClick={() => handleForgeVision(s.id)} className="px-14 py-6 bg-white text-black text-[13px] font-black uppercase tracking-[0.5em] hover:shadow-[0_0_50px_rgba(255,255,255,0.4)] transition-all">Forger_ADN_Visuel</button>
                             </div>
                             {s.linkedIdentityIds.length > 0 && (
                               <div className="absolute top-8 left-8 flex items-center gap-4">
                                 <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_20px_green]"></div>
                                 <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">ADN_SYNC_ACTIVE</span>
                               </div>
                             )}
                          </div>
                          <div className="p-14 space-y-10">
                             <div className="flex justify-between items-center opacity-30">
                                <span className="text-[11px] font-black uppercase tracking-[0.4em]">FRAGMENT_SÉQUENCE_0{s.order}</span>
                                <span className="text-[11px] font-mono tracking-tighter text-amber-500">FIDELITY: 100%</span>
                             </div>
                             <p className="text-3xl font-serif-angelus italic leading-relaxed text-white/90 line-clamp-2">{s.narrationText}</p>
                             <div className="pt-10 border-t border-white/5 flex justify-between items-center">
                                {s.assets?.audio ? <AudioPreview pcmData={Gemini.decode(s.assets.audio)} /> : <span className="text-[10px] opacity-10 font-black uppercase tracking-widest">VOX_IDLE</span>}
                             </div>
                          </div>
                       </div>
                     ))}
                  </div>
               </div>
            </div>
          )}

          {/* LE MASTER : REVUE FINALE */}
          {activeMode === StudioMode.LE_MASTER && (
             <div className="h-full bg-black overflow-y-auto custom-scrollbar p-24">
                <div className="max-w-6xl mx-auto space-y-32">
                   <div className="text-center space-y-6">
                      <h2 className="font-angelus text-7xl tracking-[1em] font-black opacity-20">LE_MASTER</h2>
                      <p className="text-[12px] font-mono opacity-40 uppercase tracking-[0.8em]">Revue_de_Fidélité_Souveraine</p>
                   </div>

                   <div className="space-y-40">
                      {currentProject?.sequences.map(s => (
                        <div key={s.id} className="space-y-12">
                           <div className="aspect-video border border-white/10 bg-white/[0.01]">
                              {s.assets?.image ? <img src={s.assets.image} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center opacity-5 italic">SÉQUENCE_NON_FORGÉE</div>}
                           </div>
                           <div className="grid grid-cols-1 md:grid-cols-3 gap-16 items-start">
                              <div className="col-span-2 space-y-8">
                                 <span className="text-[10px] font-black opacity-30 uppercase tracking-[0.5em]">FRAGMENT_0{s.order}</span>
                                 <p className="text-4xl font-serif-angelus italic text-white/80 leading-snug">"{s.script}"</p>
                              </div>
                              <div className="space-y-8 border-l border-white/5 pl-12">
                                 <div className="space-y-2">
                                    <span className="text-[9px] font-black opacity-20 uppercase tracking-widest">MÉTA_DONNÉES_ADN</span>
                                    {s.linkedIdentityIds.map(id => (
                                      <div key={id} className="text-[11px] font-black text-amber-500 uppercase tracking-widest">{currentProject.blueprint?.identities.find(i => i.id === id)?.name}</div>
                                    ))}
                                 </div>
                                 <div className="space-y-2">
                                    <span className="text-[9px] font-black opacity-20 uppercase tracking-widest">FIDELITY_SCORE</span>
                                    <div className="text-2xl font-mono text-green-500">{s.fidelityScore}%</div>
                                 </div>
                              </div>
                           </div>
                        </div>
                      ))}
                   </div>

                   <div className="pt-40 pb-60 text-center">
                      <button onClick={() => updateProject({ isSealed: true })} className="px-20 py-8 border-2 border-white text-white font-black text-xl uppercase tracking-[1em] hover:bg-white hover:text-black transition-all shadow-[0_0_100px_rgba(255,255,255,0.1)]">SCÉLLER_LE_FILM</button>
                   </div>
                </div>
             </div>
          )}

          {/* L'ORACLE : CHARTE SYMBIOTIQUE */}
          {activeMode === StudioMode.L_ORACLE && (
            <div className="h-full p-24 md:p-40 overflow-y-auto custom-scrollbar bg-[#020202] text-white">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-[10rem] font-angelus mb-40 border-b-2 border-white/10 pb-20 tracking-[1em] opacity-10 leading-none">CHARTE</h2>
                <div className="space-y-48">
                   <section className="space-y-20">
                      <h3 className="text-3xl font-black uppercase tracking-[0.8em] opacity-20 italic">/ 01_L_UNION_SYNERGIQUE</h3>
                      <p className="text-6xl leading-tight font-serif-angelus italic opacity-90 text-white/90 max-w-5xl">"L'Axe de Transfert n'est pas un pont, c'est une fusion. Chaque pixel forger doit être l'écho fidèle de l'ADN source."</p>
                   </section>

                   <section className="space-y-20">
                      <h3 className="text-3xl font-black uppercase tracking-[0.8em] opacity-20 italic">/ 02_RÉALISME_SOUVERAIN</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-32">
                         <div className="space-y-12 border-l-4 border-amber-600/20 pl-16 py-4">
                            <h4 className="text-amber-500 font-black tracking-[0.6em] uppercase text-2xl">FIDÉLITÉ_CHIRURGICALE</h4>
                            <p className="text-lg font-mono opacity-40 leading-relaxed italic">Samuel extrait, le Codex lie, la Symphonie forge. Ce cycle est inviolable pour garantir la survie de l'intention artistique originale.</p>
                         </div>
                         <div className="space-y-12 border-l-4 border-blue-400/20 pl-16 py-4">
                            <h4 className="text-blue-400 font-black tracking-[0.6em] uppercase text-2xl">LE_SILENCE_OPÉRATIF</h4>
                            <p className="text-lg font-mono opacity-40 leading-relaxed italic">L'interface doit s'effacer devant la Vision. Angélus est le Nexus invisible qui transforme l'idée brute en réalité cinématographique.</p>
                         </div>
                      </div>
                   </section>

                   <section className="space-y-20 pt-32 border-t border-white/5">
                      <h3 className="text-3xl font-black uppercase tracking-[0.8em] opacity-20 italic">/ 03_ÉTERNITÉ_NUMÉRIQUE</h3>
                      <p className="text-lg font-mono opacity-20 leading-relaxed uppercase tracking-[0.8em]">Système_Nexus_En_Expansion_Continue // Copyright_2025_Angélus_Corporation</p>
                   </section>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* OVERLAY BUSY : NEXUS SYNERGY */}
      {isBusy && (
        <div className="fixed inset-0 z-[10000] bg-black/98 backdrop-blur-2xl flex flex-col items-center justify-center p-20 text-center">
           <div className="w-[40rem] h-[1px] bg-white/10 mb-24 relative overflow-hidden">
              <div className="absolute inset-0 bg-white w-1/4 animate-[slide_1.2s_infinite_linear]"></div>
           </div>
           <p className="text-5xl font-angelus tracking-[3em] ml-[3em] uppercase flicker text-white leading-none mb-12">{busyMsg}</p>
           <p className="text-[12px] font-mono opacity-30 uppercase tracking-[1.5em] animate-pulse">Axe_Transfert : SYNCHRONISATION_DE_L_ADN_FIDÈLE_EN_COURS...</p>
        </div>
      )}
    </div>
  );
};

export default App;
