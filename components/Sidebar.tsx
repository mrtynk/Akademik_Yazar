import React from 'react';
import { Section } from '../types';
import { BookOpen, Check, Circle, FileText, ChevronRight } from 'lucide-react';

interface SidebarProps {
  sections: Section[];
  activeSectionId: string | null;
  onSelectSection: (id: string) => void;
  isOpen: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ sections, activeSectionId, onSelectSection, isOpen }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 left-0 w-72 bg-white border-r border-stone-200 z-20 flex flex-col shadow-lg md:shadow-none transform transition-transform duration-300 ease-in-out md:relative md:transform-none">
      <div className="p-6 border-b border-stone-100 bg-stone-50/50">
        <div className="flex items-center gap-2 text-stone-800 font-bold text-xl font-serif">
          <BookOpen className="w-6 h-6 text-blue-700" />
          <span>ScholarFlow</span>
        </div>
        <p className="text-xs text-stone-500 mt-1 pl-8">Yapay Zeka Akademik Asistan</p>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll p-4">
        <h3 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-4 px-2">Taslak</h3>
        <div className="space-y-1">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => onSelectSection(section.id)}
              className={`w-full text-left px-3 py-3 rounded-lg flex items-start gap-3 transition-all duration-200 group ${
                activeSectionId === section.id
                  ? 'bg-blue-50 text-blue-900 shadow-sm ring-1 ring-blue-100'
                  : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              <div className="mt-1">
                 {section.content ? (
                   <Check className={`w-4 h-4 ${activeSectionId === section.id ? 'text-blue-600' : 'text-green-500'}`} />
                 ) : (
                   <Circle className={`w-4 h-4 ${activeSectionId === section.id ? 'text-blue-400' : 'text-stone-300'}`} />
                 )}
              </div>
              <div className="flex-1">
                <span className={`block text-sm font-medium ${activeSectionId === section.id ? 'text-blue-900' : 'text-stone-700'}`}>
                  {section.title}
                </span>
                {activeSectionId === section.id && (
                  <span className="text-xs text-blue-600/70 block mt-1 line-clamp-2">
                    {section.description}
                  </span>
                )}
              </div>
              {activeSectionId === section.id && <ChevronRight className="w-4 h-4 text-blue-400 mt-1" />}
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-4 border-t border-stone-100 bg-stone-50/50 text-xs text-stone-400 text-center">
         {sections.filter(s => s.status === 'completed').length} / {sections.length} Bölüm Hazır
      </div>
    </div>
  );
};

export default Sidebar;