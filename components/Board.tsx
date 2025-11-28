import React, { useEffect, useRef } from 'react';
import { PlayedDomino } from '../types';
import { Tile } from './Tile';

interface BoardProps {
  playedTiles: PlayedDomino[];
  lastMoveSide?: 'left' | 'right' | null;
}

export const Board: React.FC<BoardProps> = ({ playedTiles, lastMoveSide }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto scroll to latest move or center
  useEffect(() => {
    if (scrollContainerRef.current) {
        const container = scrollContainerRef.current;
        // Simple heuristic: if playing on ends, scroll to that end
        if (lastMoveSide === 'right') {
            container.scrollLeft = container.scrollWidth;
        } else if (lastMoveSide === 'left') {
            container.scrollLeft = 0;
        } else {
             // Center on init
            container.scrollLeft = (container.scrollWidth - container.clientWidth) / 2;
        }
    }
  }, [playedTiles.length, lastMoveSide]);

  return (
    <div className="w-full h-full flex items-center justify-center bg-emerald-900/40 rounded-xl shadow-inner backdrop-blur-sm border border-white/10 relative overflow-hidden">
        {playedTiles.length === 0 && (
            <div className="text-white/30 text-xl font-medium animate-pulse">
                Sua vez! Jogue uma peça para começar.
            </div>
        )}
      <div 
        ref={scrollContainerRef}
        className="domino-scroll w-full h-full flex items-center overflow-x-auto px-10 py-8 gap-1 scroll-smooth"
      >
        <div className="flex flex-row items-center m-auto min-w-max gap-0.5">
          {playedTiles.map((tile, index) => {
            // Logic for visual rotation based on game flow
            // If it's a double, we usually show it vertical (which is default for `isVertical` prop on Tile component if we passed true)
            // However, in our Tile component, 'horizontal' (row) is default.
            // Doubles should be perpendicular to the flow.
            // Flow is Left-Right. So non-doubles are Horizontal. Doubles are Vertical.
            
            const isDouble = tile.left === tile.right;
            
            // If we have specific rotation logic from the engine (for corner pieces in a snake layout), we would use it.
            // For this linear layout:
            // - Doubles: Vertical
            // - Regular: Horizontal
            // However, the `Tile` component prop `isVertical` creates a vertical visual.
            // Our board flow is horizontal.
            // So a "Double" should be Vertical (perpendicular to board).
            // A regular tile should be Horizontal (parallel to board).
            
            return (
              <div key={tile.id} className="animate-pop flex-shrink-0 mx-[1px]">
                 <Tile 
                    left={tile.left} 
                    right={tile.right} 
                    isVertical={isDouble} 
                    // No click interaction on played tiles
                 />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
