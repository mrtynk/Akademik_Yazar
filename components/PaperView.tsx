import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Section } from '../types';
import { Loader2, Edit3, RefreshCw, CheckCircle2, Save, X, Bold, Italic, Heading1, Heading2, HelpCircle } from 'lucide-react';

interface PaperViewProps {
  title: string;
  sections: Section[];
  activeSectionId: string | null;
  onGenerate: (sectionId: string) => void;
  onSelectSection: (sectionId: string) => void;
  onUpdateContent: (sectionId: string, content: string) => void;
}

const PaperView: React.FC<PaperViewProps> = ({ title, sections, activeSectionId, onGenerate, onSelectSection, onUpdateContent }) => {
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const startEditing = (section: Section) => {
    setEditingSectionId(section.id);
    setEditContent(section.content);
  };

  const cancelEditing = () => {
    setEditingSectionId(null);
    setEditContent('');
  };

  const saveEditing = (sectionId: string) => {
    onUpdateContent(sectionId, editContent);
    setEditingSectionId(null);
  };

  const applyFormat = (format: 'bold' | 'italic' | 'h2' | 'h3') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;
    
    // --- HEADING LOGIC (Line-based) ---
    if (format === 'h2' || format === 'h3') {
        // Find the start and end of the line where the cursor is
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        let lineEnd = value.indexOf('\n', end);
        if (lineEnd === -1) lineEnd = value.length;
        
        const lineContent = value.substring(lineStart, lineEnd);
        const prefix = format === 'h2' ? '## ' : '### ';
        
        let newLineContent = '';
        
        // Check if currently has this specific heading
        if (lineContent.startsWith(prefix)) {
            // Remove it (Toggle off)
            newLineContent = lineContent.substring(prefix.length);
        } else {
            // Remove any other existing heading markers (h1-h6) to replace them
            const cleanContent = lineContent.replace(/^#{1,6}\s/, '');
            newLineContent = prefix + cleanContent;
        }

        const newValue = value.substring(0, lineStart) + newLineContent + value.substring(lineEnd);
        setEditContent(newValue);
        
        // Restore focus and cursor
        requestAnimationFrame(() => {
            if (textareaRef.current) {
                textareaRef.current.focus();
                // Move cursor to end of modified line
                const newCursorPos = lineStart + newLineContent.length;
                textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
            }
        });
        return;
    }

    // --- INLINE FORMAT LOGIC (Bold/Italic) ---
    const selected = value.substring(start, end);
    const wrapper = format === 'bold' ? '**' : '*';
    const wrapperLen = wrapper.length;

    // Check surrounding context
    const before = value.substring(0, start);
    const after = value.substring(end);
    
    // Case 1: Selection strictly contains the wrapper (e.g. user selected "**word**")
    const isSelectedWrapped = selected.startsWith(wrapper) && selected.endsWith(wrapper) && selected.length >= 2 * wrapperLen;
    
    // Case 2: Wrappers are immediately outside the selection (e.g. user selected "word" inside "**word**")
    const isWrappedAround = before.endsWith(wrapper) && after.startsWith(wrapper);

    let newValue = '';
    let newStart = start;
    let newEnd = end;

    if (isSelectedWrapped) {
        // Remove wrapper from inside selection
        const inner = selected.substring(wrapperLen, selected.length - wrapperLen);
        newValue = before + inner + after;
        newStart = start;
        newEnd = end - (wrapperLen * 2);
    } else if (isWrappedAround) {
        // Remove wrapper from outside selection
        const newBefore = before.substring(0, before.length - wrapperLen);
        const newAfter = after.substring(wrapperLen);
        newValue = newBefore + selected + newAfter;
        newStart = start - wrapperLen;
        newEnd = end - wrapperLen;
    } else {
        // Add wrapper
        if (selected.length > 0) {
            newValue = before + wrapper + selected + wrapper + after;
            newStart = start + wrapperLen;
            newEnd = end + wrapperLen;
        } else {
            // No selection: Insert placeholder wrapper and put cursor inside
            newValue = before + wrapper + wrapper + after;
            newStart = start + wrapperLen;
            newEnd = start + wrapperLen;
        }
    }

    setEditContent(newValue);

    requestAnimationFrame(() => {
        if (textareaRef.current) {
            textareaRef.current.focus();
            textareaRef.current.setSelectionRange(newStart, newEnd);
        }
    });
  };

  // Resize textarea automatically
  useEffect(() => {
    if (editingSectionId && textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [editContent, editingSectionId]);

  return (
    <div className="max-w-4xl mx-auto bg-paper shadow-sm min-h-[calc(100vh-2rem)] border border-stone-200 p-8 md:p-16 my-8 rounded-sm">
      <div className="text-center mb-16 pb-8 border-b border-stone-200">
        <h1 className="font-serif text-4xl md:text-5xl font-bold text-stone-900 mb-4">{title}</h1>
        <p className="text-stone-500 font-serif italic">Taslak Akademik Rapor</p>
      </div>

      <div className="space-y-12">
        {sections.map((section) => (
          <div 
            key={section.id} 
            id={`section-${section.id}`}
            className={`group relative transition-all duration-300 ${activeSectionId === section.id ? 'ring-2 ring-blue-100 p-4 -m-4 rounded-lg bg-white/50' : ''}`}
            onClick={() => onSelectSection(section.id)}
          >
            {/* Section Header */}
            <div className="flex justify-between items-baseline mb-4">
              <h2 className="font-serif text-2xl font-bold text-stone-800">{section.title}</h2>
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {editingSectionId !== section.id && (
                    <>
                        <span className="text-xs uppercase tracking-wider font-semibold text-stone-400">
                        {section.status === 'pending' && 'BEKLİYOR'}
                        {section.status === 'drafting' && 'YAZILIYOR'}
                        {section.status === 'completed' && 'TAMAMLANDI'}
                        {section.status === 'editing' && 'DÜZENLENİYOR'}
                        </span>
                        {section.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                    </>
                )}
              </div>
            </div>

            {/* Content Area */}
            <div className="font-serif text-lg leading-relaxed text-stone-700">
              {editingSectionId === section.id ? (
                /* Edit Mode */
                <div className="bg-white border border-blue-200 rounded-lg shadow-sm p-4">
                    {/* Toolbar */}
                    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-stone-100 select-none">
                        <button 
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyFormat('bold')} 
                            className="p-2 hover:bg-stone-100 rounded text-stone-600 transition-colors" 
                            title="Kalın (Bold)"
                        >
                            <Bold className="w-4 h-4" />
                        </button>
                        <button 
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyFormat('italic')} 
                            className="p-2 hover:bg-stone-100 rounded text-stone-600 transition-colors" 
                            title="İtalik"
                        >
                            <Italic className="w-4 h-4" />
                        </button>
                        <div className="w-px h-4 bg-stone-200 mx-1"></div>
                        <button 
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyFormat('h2')} 
                            className="p-2 hover:bg-stone-100 rounded text-stone-600 transition-colors" 
                            title="Ana Başlık (H2)"
                        >
                            <Heading1 className="w-4 h-4" />
                        </button>
                        <button 
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyFormat('h3')} 
                            className="p-2 hover:bg-stone-100 rounded text-stone-600 transition-colors" 
                            title="Alt Başlık (H3)"
                        >
                            <Heading2 className="w-4 h-4" />
                        </button>
                        <div className="flex-1"></div>
                        <div className="flex items-center gap-1 text-xs text-stone-400">
                           <HelpCircle className="w-3 h-3" />
                           <span>Markdown Modu</span>
                        </div>
                    </div>

                    <textarea
                        ref={textareaRef}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full min-h-[300px] resize-none outline-none font-serif text-lg leading-relaxed text-stone-800 bg-transparent placeholder-stone-300"
                        placeholder="İçeriğinizi buraya yazın..."
                        autoFocus
                    />
                    
                    <div className="flex justify-end gap-2 mt-4 pt-2 border-t border-stone-100">
                        <button 
                            onClick={cancelEditing}
                            className="px-3 py-1.5 text-sm font-medium text-stone-500 hover:text-stone-700 hover:bg-stone-100 rounded-md flex items-center gap-1"
                        >
                            <X className="w-4 h-4" /> İptal
                        </button>
                        <button 
                            onClick={() => saveEditing(section.id)}
                            className="px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md flex items-center gap-1"
                        >
                            <Save className="w-4 h-4" /> Kaydet
                        </button>
                    </div>
                </div>
              ) : (
                /* Read Mode */
                <>
                    {section.content ? (
                        <div className="relative group/content">
                            <div className="prose prose-stone max-w-none">
                            <ReactMarkdown>{section.content}</ReactMarkdown>
                            </div>
                            
                            {/* Manual Edit Button (appears on hover or if active) */}
                            <div className={`absolute top-0 right-0 ${activeSectionId === section.id ? 'opacity-100' : 'opacity-0 group-hover/content:opacity-100'} transition-opacity`}>
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        startEditing(section);
                                    }}
                                    className="p-2 bg-white border border-stone-200 shadow-sm rounded-full text-stone-400 hover:text-blue-600 hover:border-blue-300 transition-colors"
                                    title="Bu bölümü düzenle"
                                >
                                    <Edit3 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="border-2 border-dashed border-stone-200 rounded-lg p-8 flex flex-col items-center justify-center text-center bg-stone-50/50">
                        <p className="text-stone-500 mb-2 italic">{section.description}</p>
                        {section.status === 'drafting' ? (
                            <div className="flex items-center gap-2 text-blue-600">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span className="font-medium text-sm">İçerik oluşturuluyor...</span>
                            </div>
                        ) : (
                             <div className="flex gap-2">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onGenerate(section.id);
                                    }}
                                    className="mt-4 px-4 py-2 bg-white border border-stone-300 shadow-sm rounded-md text-sm font-medium text-stone-600 hover:text-blue-600 hover:border-blue-300 transition-colors flex items-center gap-2"
                                >
                                    <RefreshCw className="w-4 h-4" />
                                    Bölümü Oluştur
                                </button>
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        startEditing(section);
                                    }}
                                    className="mt-4 px-4 py-2 bg-white border border-stone-300 shadow-sm rounded-md text-sm font-medium text-stone-600 hover:text-blue-600 hover:border-blue-300 transition-colors flex items-center gap-2"
                                >
                                    <Edit3 className="w-4 h-4" />
                                    Elle Yaz
                                </button>
                            </div>
                        )}
                        </div>
                    )}
                </>
              )}
            </div>

            {/* Editing Overlay (Visual cue when active) */}
            {activeSectionId === section.id && section.status !== 'drafting' && !editingSectionId && (
               <div className="absolute -right-6 top-0 h-full hidden xl:flex flex-col justify-center">
                  <div className="bg-blue-600 w-1 h-12 rounded-full opacity-20"></div>
               </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PaperView;