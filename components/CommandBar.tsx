import React, { useState, useEffect, useRef } from 'react';
import { Send, Sparkles, Mic, StopCircle } from 'lucide-react';

interface CommandBarProps {
  onCommand: (text: string) => void;
  isProcessing: boolean;
  activeSectionTitle?: string;
}

const CommandBar: React.FC<CommandBarProps> = ({ onCommand, isProcessing, activeSectionTitle }) => {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isProcessing) {
      onCommand(input.trim());
      setInput('');
    }
  };

  useEffect(() => {
    // Auto-focus on mount
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 z-30 pointer-events-none flex justify-center">
      <div className="pointer-events-auto w-full max-w-3xl">
        <form 
          onSubmit={handleSubmit}
          className="relative bg-white/90 backdrop-blur-md shadow-2xl border border-stone-200/60 rounded-2xl p-2 flex items-center gap-2 transition-all duration-300 focus-within:ring-4 focus-within:ring-blue-100/50 focus-within:border-blue-300 focus-within:shadow-blue-200/20"
        >
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-50 text-blue-600 shrink-0">
            {isProcessing ? (
              <Sparkles className="w-5 h-5 animate-pulse" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={activeSectionTitle 
              ? `Yapay zekadan "${activeSectionTitle}" bölümünü yazmasını veya düzenlemesini isteyin...` 
              : "Rapor konunuzu tanımlayın veya bir soru sorun..."}
            className="flex-1 bg-transparent border-none outline-none text-stone-800 placeholder-stone-400 text-lg py-2 px-2"
            disabled={isProcessing}
          />

          <button
            type="submit"
            disabled={!input.trim() || isProcessing}
            className={`p-3 rounded-xl transition-all duration-200 ${
              input.trim() && !isProcessing
                ? 'bg-stone-900 text-white shadow-lg hover:bg-stone-800 hover:scale-105'
                : 'bg-stone-100 text-stone-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        
        <div className="text-center mt-2 pb-2">
            <p className="text-xs text-stone-500 font-medium shadow-sm bg-white/80 inline-block px-3 py-1 rounded-full backdrop-blur-sm border border-stone-200">
                {isProcessing ? "ScholarFlow düşünüyor..." : activeSectionTitle ? `Bağlam: ${activeSectionTitle}` : "Planlamaya hazır"}
            </p>
        </div>
      </div>
    </div>
  );
};

export default CommandBar;