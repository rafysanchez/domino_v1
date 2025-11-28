import React from 'react';
import { TileValue } from '../types';
import { DOT_COLORS } from '../constants';

interface TileProps {
  left: TileValue;
  right: TileValue;
  isVertical?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  highlight?: boolean;
  small?: boolean;
  hidden?: boolean; // For AI back of tiles
}

const DotGrid: React.FC<{ value: TileValue; small?: boolean }> = ({ value, small }) => {
  // Dot layout configurations
  // 3x3 grid logic
  const dots = [];
  const color = DOT_COLORS[value];
  const sizeClass = small ? 'w-1.5 h-1.5' : 'w-2.5 h-2.5';
  
  // Standard domino dot positions
  const positions: Record<number, number[]> = {
    0: [],
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8], // 6 is typically two columns of 3, but on 3x3 grid: (0,3,6) and (2,5,8)
  };

  // Adjusting 6 to look like standard domino (2 columns)
  // Indices: 0 1 2 / 3 4 5 / 6 7 8
  const sixPositions = [0, 2, 3, 5, 6, 8];

  const activeIndices = value === 6 ? sixPositions : positions[value];

  for (let i = 0; i < 9; i++) {
    const isActive = activeIndices.includes(i);
    dots.push(
      <div
        key={i}
        className={`${sizeClass} rounded-full transition-all duration-300`}
        style={{
          backgroundColor: isActive ? color : 'transparent',
          boxShadow: isActive ? 'inset 0 0 2px rgba(0,0,0,0.3)' : 'none'
        }}
      />
    );
  }

  return (
    <div className="grid grid-cols-3 grid-rows-3 gap-0.5 p-1 w-full h-full place-items-center">
      {dots}
    </div>
  );
};

export const Tile: React.FC<TileProps> = ({
  left,
  right,
  isVertical = false,
  onClick,
  disabled = false,
  highlight = false,
  small = false,
  hidden = false,
}) => {
  
  if (hidden) {
    return (
      <div
        className={`
          relative bg-stone-100 rounded-lg shadow-lg border-2 border-stone-400
          ${isVertical ? (small ? 'w-8 h-16' : 'w-14 h-28') : (small ? 'w-16 h-8' : 'w-28 h-14')}
          flex items-center justify-center
          bg-gradient-to-br from-stone-200 to-stone-400
        `}
      >
        <div className="w-6 h-6 rounded-full bg-stone-500 opacity-20 border border-stone-600/30"></div>
      </div>
    );
  }

  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={`
        relative flex bg-[#fbf9f4] rounded-lg
        border-[1.5px] border-stone-300
        transition-all duration-300 select-none
        ${isVertical ? 'flex-col' : 'flex-row'}
        ${isVertical ? (small ? 'w-8 h-16' : 'w-14 h-28') : (small ? 'w-16 h-8' : 'w-28 h-14')}
        ${!disabled && onClick ? 'cursor-pointer hover:-translate-y-3 hover:shadow-2xl hover:border-stone-400 hover:z-20' : ''}
        ${disabled ? 'opacity-80 cursor-default grayscale-[0.4]' : 'shadow-[3px_6px_10px_rgba(0,0,0,0.3)]'}
        ${highlight ? 'ring-4 ring-emerald-400 ring-offset-2 ring-offset-stone-800 scale-105 z-10 shadow-emerald-500/20 !border-emerald-200' : ''}
      `}
    >
      {/* Half 1 */}
      <div className={`flex-1 flex items-center justify-center ${isVertical ? 'border-b' : 'border-r'} border-stone-300/60`}>
        <DotGrid value={left} small={small} />
      </div>
      
      {/* Divider Line (Visual) */}
      
      {/* Half 2 */}
      <div className="flex-1 flex items-center justify-center">
         <DotGrid value={right} small={small} />
      </div>
    </div>
  );
};