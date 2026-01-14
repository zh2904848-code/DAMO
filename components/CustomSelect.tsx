
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

interface Option {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  value: string | string[];
  onChange: (value: any) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  multiple?: boolean;
  max?: number;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({ value, onChange, options, placeholder = "请选择...", disabled = false, className = "", multiple = false, max }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Helper to get labels
  const getDisplayLabel = () => {
      if (multiple && Array.isArray(value)) {
          if (value.length === 0) return placeholder;
          return value.map(v => options.find(o => o.value === v)?.label.split(' (')[0]).join(', ');
      }
      const option = options.find(o => o.value === value);
      return option ? option.label : placeholder;
  };

  const isSelected = (val: string) => {
      if (multiple && Array.isArray(value)) {
          return value.includes(val);
      }
      return value === val;
  };

  const handleSelect = (val: string) => {
      if (multiple && Array.isArray(value)) {
          if (value.includes(val)) {
              onChange(value.filter(v => v !== val));
          } else {
              if (max && value.length >= max) return;
              onChange([...value, val]);
          }
          // Keep open and maintain focus for multi-select
          buttonRef.current?.focus(); 
      } else {
          onChange(val);
          setIsOpen(false);
          buttonRef.current?.focus(); // Return focus to button after selection
      }
  };

  // Toggle dropdown and calculate position
  const toggleDropdown = () => {
    if (disabled) return;
    
    if (!isOpen) {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCoords({
          top: rect.bottom + window.scrollY + 8, // Add some margin
          left: rect.left + window.scrollX,
          width: rect.width
        });
      }
      // Initialize highlight index to current selection or 0
      let initialIndex = 0;
      if (!multiple && value) {
          initialIndex = options.findIndex(o => o.value === value);
      }
      setHighlightedIndex(initialIndex >= 0 ? initialIndex : 0);
    }
    setIsOpen(!isOpen);
  };

  // Keyboard Navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (disabled) return;

      if (!isOpen) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              toggleDropdown();
          }
          return;
      }

      switch (e.key) {
          case 'ArrowDown':
              e.preventDefault();
              setHighlightedIndex(prev => (prev < options.length - 1 ? prev + 1 : 0));
              break;
          case 'ArrowUp':
              e.preventDefault();
              setHighlightedIndex(prev => (prev > 0 ? prev - 1 : options.length - 1));
              break;
          case 'Enter':
          case ' ':
              e.preventDefault();
              if (highlightedIndex >= 0 && highlightedIndex < options.length) {
                  const option = options[highlightedIndex];
                  const isDisabled = (multiple && max && (value as string[]).length >= max && !isSelected(option.value)) || option.disabled;
                  if (!isDisabled) {
                      handleSelect(option.value);
                  }
              }
              break;
          case 'Escape':
              e.preventDefault();
              setIsOpen(false);
              buttonRef.current?.focus();
              break;
          case 'Tab':
              setIsOpen(false);
              break;
      }
  };

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isOpen &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Close on scroll (external only) or resize
  useEffect(() => {
    const handleScroll = (event: Event) => {
      if (isOpen) {
         if (dropdownRef.current && dropdownRef.current.contains(event.target as Node)) {
             return;
         }
         setIsOpen(false);
      }
    };

    const handleResize = () => {
      if (isOpen) setIsOpen(false);
    };

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen]);

  // Auto-scroll to highlighted item
  useEffect(() => {
      if (isOpen && dropdownRef.current && highlightedIndex >= 0) {
          const listContainer = dropdownRef.current;
          // Structure: div (listContainer) -> div (wrapper) -> button[] (options)
          const optionNode = listContainer.children[0]?.children[highlightedIndex] as HTMLElement;
          
          if (optionNode) {
              const containerTop = listContainer.scrollTop;
              const containerBottom = containerTop + listContainer.clientHeight;
              const optionTop = optionNode.offsetTop;
              const optionBottom = optionTop + optionNode.offsetHeight;

              if (optionTop < containerTop) {
                  listContainer.scrollTop = optionTop;
              } else if (optionBottom > containerBottom) {
                  listContainer.scrollTop = optionBottom - listContainer.clientHeight;
              }
          }
      }
  }, [highlightedIndex, isOpen]);

  const displayLabel = getDisplayLabel();
  const hasSelection = multiple ? (Array.isArray(value) && value.length > 0) : !!options.find(o => o.value === value);

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleDropdown}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={`w-full flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-left outline-none transition-all ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/10 cursor-pointer focus:ring-2 focus:ring-indigo-500/50'} ${isOpen ? 'ring-2 ring-indigo-500 bg-slate-900 border-indigo-500/50' : ''}`}
      >
        <span className={`block truncate ${hasSelection ? 'text-white font-medium' : 'text-slate-500'}`}>
          {displayLabel}
        </span>
        <div className="flex items-center gap-2">
            {multiple && max && (
                <span className="text-[9px] text-slate-500 bg-white/5 px-1.5 rounded">{(value as string[]).length}/{max}</span>
            )}
            <ChevronDown size={14} className={`text-slate-500 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-indigo-400' : ''}`} />
        </div>
      </button>

      {isOpen && createPortal(
        <div 
          ref={dropdownRef}
          style={{ 
            position: 'absolute', 
            top: coords.top, 
            left: coords.left, 
            width: coords.width,
            zIndex: 9999 
          }}
          className="bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl max-h-60 overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-100"
        >
          {options.length > 0 ? (
            <div className="p-1.5 space-y-0.5">
              {options.map((option, index) => {
                 const selected = isSelected(option.value);
                 const isDisabled = (multiple && max && (value as string[]).length >= max && !selected) || option.disabled;
                 const isHighlighted = index === highlightedIndex;
                 
                 return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isDisabled as boolean}
                    onClick={() => !isDisabled && handleSelect(option.value)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    title={`${option.label}${option.description ? ' - ' + option.description : ''}${option.disabled ? ' (Coming Soon)' : ''}`}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs transition-colors group text-left
                      ${selected ? 'bg-indigo-600 text-white' : ''}
                      ${isDisabled ? 'opacity-50 cursor-not-allowed text-slate-500 bg-transparent' : ''}
                      ${!selected && !isDisabled && isHighlighted ? 'bg-white/10 text-white' : ''}
                      ${!selected && !isDisabled && !isHighlighted ? 'text-slate-300' : ''}
                    `}
                  >
                    <div className="min-w-0 flex-1 mr-2">
                      <div className="font-bold truncate group-hover:overflow-visible group-hover:whitespace-normal group-hover:break-words">{option.label}</div>
                      {option.description && <div className={`text-[9px] mt-0.5 truncate group-hover:overflow-visible group-hover:whitespace-normal group-hover:break-words ${selected ? 'text-indigo-200' : 'text-slate-500 group-hover:text-slate-400'}`}>{option.description}</div>}
                    </div>
                    {selected && <Check size={12} className="shrink-0" />}
                  </button>
                 );
              })}
            </div>
          ) : (
            <div className="p-4 text-center text-xs text-slate-500">无可用选项</div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
};
