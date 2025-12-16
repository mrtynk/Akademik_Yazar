import React, { useState, useEffect, useCallback } from 'react';
import { Paper, Section, AppMode } from './types';
import Sidebar from './components/Sidebar';
import PaperView from './components/PaperView';
import CommandBar from './components/CommandBar';
import { generateOutline, streamSectionContent, modifySectionContent, determineIntent, createNewSection } from './services/geminiService';
import { Menu, FileText, ArrowRight, Download } from 'lucide-react';

const App: React.FC = () => {
  // State
  const [mode, setMode] = useState<AppMode>('initial');
  const [paper, setPaper] = useState<Paper>({ title: '', sections: [] });
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Handlers
  const handleCommand = async (text: string) => {
    setIsProcessing(true);
    try {
      if (mode === 'initial') {
        // Assume initial command is the topic
        const outline = await generateOutline(text);
        const sectionsWithStatus: Section[] = outline.sections.map(s => ({
          ...s,
          content: '',
          status: 'pending'
        }));
        setPaper({ title: outline.title, sections: sectionsWithStatus });
        setMode('planning');
        if (sectionsWithStatus.length > 0) {
            setActiveSectionId(sectionsWithStatus[0].id);
        }
      } else {
        // Complex intent handling
        const intent = await determineIntent(text, paper.sections);
        
        if (intent.type === 'generate_section' || (intent.type === 'modify_section' && !intent.targetSectionId && !activeSectionId)) {
            // Fallback: If intent is vague but we are in planning/drafting, try to find a section that matches user input or use active
            const targetId = intent.targetSectionId || activeSectionId;
            if (targetId) {
                await generateSectionContent(targetId);
            }
        } else if (intent.type === 'modify_section') {
            const targetId = intent.targetSectionId || activeSectionId;
             if (targetId) {
                await modifySection(targetId, text);
            }
        } else if (intent.type === 'add_section') {
            const { title, description, insertAfterId } = await createNewSection(text, paper.sections);
            const newSection: Section = {
                id: `sec-${Date.now()}`,
                title,
                description,
                content: '',
                status: 'pending'
            };
            
            setPaper(prev => {
                const newSections = [...prev.sections];
                // Find where to insert
                if (insertAfterId === null) {
                    newSections.unshift(newSection);
                } else {
                    const index = newSections.findIndex(s => s.id === insertAfterId);
                    if (index !== -1) {
                        newSections.splice(index + 1, 0, newSection);
                    } else {
                        newSections.push(newSection);
                    }
                }
                return { ...prev, sections: newSections };
            });

            // Switch view to new section
            setTimeout(() => {
                 setActiveSectionId(newSection.id);
                 const element = document.getElementById(`section-${newSection.id}`);
                 if (element) element.scrollIntoView({ behavior: 'smooth' });
            }, 100);

        } else {
             // Default behavior: If we have an active section, assume modification or generation request for it
             if (activeSectionId) {
                 const section = paper.sections.find(s => s.id === activeSectionId);
                 if (section) {
                     if (section.content) {
                         await modifySection(section.id, text);
                     } else {
                         await generateSectionContent(section.id);
                     }
                 }
             }
        }
      }
    } catch (error) {
      console.error("Error processing command:", error);
      alert("Bir şeyler ters gitti. Lütfen API anahtarınızı kontrol edin veya tekrar deneyin.");
    } finally {
      setIsProcessing(false);
    }
  };

  const generateSectionContent = async (sectionId: string) => {
    const sectionIndex = paper.sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) return;

    const section = paper.sections[sectionIndex];
    
    // Update status to drafting
    updateSection(sectionId, { status: 'drafting' });

    // Get context (previous sections content summary or full text if short)
    const prevSections = paper.sections.slice(0, sectionIndex);
    const context = prevSections.map(s => `[Section: ${s.title}]\n${s.content.substring(0, 500)}...`).join('\n\n');

    try {
      await streamSectionContent(section, paper.title, context, paper.sections, (chunk) => {
        updateSection(sectionId, { content: chunk });
      });
      updateSection(sectionId, { status: 'completed' });
    } catch (error) {
      console.error("Error generating content:", error);
      updateSection(sectionId, { status: 'pending' });
    }
  };

  const modifySection = async (sectionId: string, instruction: string) => {
      const section = paper.sections.find(s => s.id === sectionId);
      if (!section || !section.content) return;

      updateSection(sectionId, { status: 'editing' });
      try {
          const newContent = await modifySectionContent(section.content, instruction, section.title);
          updateSection(sectionId, { content: newContent, status: 'completed' });
      } catch (error) {
          console.error("Error modifying content:", error);
          updateSection(sectionId, { status: 'completed' });
      }
  };

  const updateSection = (id: string, updates: Partial<Section>) => {
    setPaper(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === id ? { ...s, ...updates } : s)
    }));
  };

  const handleUpdateSectionContent = (id: string, newContent: string) => {
    updateSection(id, { content: newContent });
  };

  const scrollToSection = (id: string) => {
      const element = document.getElementById(`section-${id}`);
      if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
  };

  const handleSelectSection = (id: string) => {
      setActiveSectionId(id);
      scrollToSection(id);
  };

  const handleExport = () => {
    const content = paper.sections.map(s => `# ${s.title}\n\n${s.content}`).join('\n\n');
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${paper.title.replace(/\s+/g, '_')}_Rapor.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen overflow-hidden text-stone-900 bg-[#f3f4f6]">
      {/* Sidebar (Only visible after initial mode) */}
      {mode !== 'initial' && (
        <Sidebar 
          sections={paper.sections} 
          activeSectionId={activeSectionId} 
          onSelectSection={handleSelectSection}
          isOpen={isSidebarOpen}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden">
        {/* Top Header */}
        {mode !== 'initial' && (
            <header className="h-16 border-b border-stone-200 bg-white flex items-center px-4 justify-between shrink-0 z-10">
            <div className="flex items-center gap-4">
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-stone-100 rounded-md">
                    <Menu className="w-5 h-5 text-stone-600" />
                </button>
                <div className="text-sm font-medium text-stone-500 truncate max-w-[200px] md:max-w-md">
                    {paper.title}
                </div>
            </div>
            <div className="flex items-center gap-2">
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-2 px-3 py-1.5 bg-stone-900 text-white text-xs font-medium rounded-md hover:bg-stone-800 transition-colors"
                >
                  <Download className="w-3 h-3" />
                  <span className="hidden sm:inline">Dışarı Aktar</span>
                </button>
            </div>
            </header>
        )}

        {/* Scrollable Area */}
        <main className="flex-1 overflow-y-auto custom-scroll relative">
          {mode === 'initial' ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-2xl mx-auto">
              <div className="w-20 h-20 bg-blue-100 rounded-2xl flex items-center justify-center mb-8 text-blue-600 shadow-xl shadow-blue-100/50">
                <FileText className="w-10 h-10" />
              </div>
              <h1 className="text-4xl md:text-5xl font-serif font-bold text-stone-900 mb-6">
                Bugün ne yazıyorsunuz?
              </h1>
              <p className="text-lg text-stone-600 mb-12 leading-relaxed">
                Lisans düzeyindeki akademik ödevlerinizi planlamanıza, taslak oluşturmanıza ve geliştirmenize yardımcı olabilirim. 
                Konunuzu veya araştırma sorunuzu söyleyerek başlayın.
              </p>
              
              <div className="w-full max-w-lg bg-white p-2 rounded-2xl shadow-lg border border-stone-200 flex gap-2">
                 {/* This mimics the command bar visual for the hero section */}
                 <div className="flex-1 px-4 py-3 text-stone-400 italic bg-stone-50 rounded-xl text-left border border-transparent">
                    ör., "Yapay zekanın modern eğitime etkisi"
                 </div>
                 <div className="flex items-center justify-center w-12 bg-stone-900 text-white rounded-xl">
                    <ArrowRight className="w-5 h-5" />
                 </div>
              </div>
              <p className="mt-8 text-sm text-stone-400">
                  Başlamak için konunuzu aşağıdaki çubuğa yazın.
              </p>
            </div>
          ) : (
            <div className="pb-32 px-4 md:px-0">
               <PaperView 
                  title={paper.title} 
                  sections={paper.sections} 
                  activeSectionId={activeSectionId}
                  onGenerate={generateSectionContent}
                  onSelectSection={handleSelectSection}
                  onUpdateContent={handleUpdateSectionContent}
               />
            </div>
          )}
        </main>

        {/* Sticky Command Bar */}
        <CommandBar 
            onCommand={handleCommand} 
            isProcessing={isProcessing} 
            activeSectionTitle={activeSectionId ? paper.sections.find(s => s.id === activeSectionId)?.title : undefined}
        />
      </div>
    </div>
  );
};

export default App;