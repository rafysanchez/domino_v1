import React, { useState, useEffect, useCallback } from 'react';
import { GameState, GameStatus, PlayerType, Domino, PlayedDomino, TileValue } from './types';
import { generateDeck, shuffleDeck } from './constants';
import { Tile } from './components/Tile';
import { Board } from './components/Board';
import { getBoardEnds, getPlayableTiles, findBestMove, normalizeMove, calculateHandValue } from './services/dominoEngine';
import { Info, RotateCcw, Play, Users, Cpu, Trophy, AlertTriangle } from 'lucide-react';

const INITIAL_HAND_SIZE = 7;

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    humanHand: [],
    aiHand: [],
    board: [],
    turn: 'human',
    status: GameStatus.LOBBY,
    winner: null,
    log: []
  });
  
  const [lastMoveSide, setLastMoveSide] = useState<'left' | 'right' | null>(null);

  // Sound effects helper (using browser speech for simplicity or just visual feedback)
  const addToLog = (msg: string) => {
    setGameState(prev => ({ ...prev, log: [msg, ...prev.log.slice(0, 4)] }));
  };

  const startNewGame = () => {
    const fullDeck = shuffleDeck(generateDeck());
    const humanHand = fullDeck.slice(0, INITIAL_HAND_SIZE);
    const aiHand = fullDeck.slice(INITIAL_HAND_SIZE, INITIAL_HAND_SIZE * 2);
    const deck = fullDeck.slice(INITIAL_HAND_SIZE * 2);

    // Determine who starts - player with highest double, or just random
    // Classic rule: Player with 6-6 starts. If no one, 5-5, etc.
    // Simplified: Human starts for UX.
    
    setGameState({
      deck,
      humanHand,
      aiHand,
      board: [],
      turn: 'human',
      status: GameStatus.PLAYING,
      winner: null,
      log: ['Jogo iniciado! Sua vez.']
    });
    setLastMoveSide(null);
  };

  const checkWinCondition = (currentHumanHand: Domino[], currentAiHand: Domino[], currentDeck: Domino[], currentBoard: PlayedDomino[]) => {
    // 1. Empty hand
    if (currentHumanHand.length === 0) return 'human';
    if (currentAiHand.length === 0) return 'ai';

    // 2. Blocked game (Fechado)
    // If deck is empty AND neither player can move
    if (currentDeck.length === 0) {
       const humanMoves = getPlayableTiles(currentHumanHand, currentBoard);
       const aiMoves = getPlayableTiles(currentAiHand, currentBoard);
       
       if (humanMoves.length === 0 && aiMoves.length === 0) {
         const humanScore = calculateHandValue(currentHumanHand);
         const aiScore = calculateHandValue(currentAiHand);
         if (humanScore < aiScore) return 'human';
         if (aiScore < humanScore) return 'ai';
         return 'draw';
       }
    }
    return null;
  };

  const handleDraw = () => {
    if (gameState.status !== GameStatus.PLAYING) return;
    if (gameState.deck.length === 0) {
        addToLog("O monte está vazio!");
        return;
    }

    const newDeck = [...gameState.deck];
    const tile = newDeck.pop();
    if (!tile) return;

    setGameState(prev => ({
        ...prev,
        deck: newDeck,
        humanHand: [...prev.humanHand, tile],
        log: ["Você comprou uma peça.", ...prev.log]
    }));
  };

  const handlePass = useCallback(() => {
     addToLog("Você passou a vez.");
     setGameState(prev => ({ ...prev, turn: 'ai' }));
  }, []);

  const handleHumanPlay = (tile: Domino) => {
    if (gameState.status !== GameStatus.PLAYING || gameState.turn !== 'human') return;

    const boardEnds = getBoardEnds(gameState.board);
    
    // Check validity
    // If board is empty, left/right doesn't matter, we define it.
    let playSide: 'left' | 'right' | null = null;
    
    if (boardEnds.left === null) {
        playSide = 'left';
    } else {
        const fitsLeft = tile.left === boardEnds.left || tile.right === boardEnds.left;
        const fitsRight = tile.left === boardEnds.right || tile.right === boardEnds.right;

        // Ambiguity check: if it fits BOTH sides (e.g. Board 4...4 and we have 4-4), 
        // normally user chooses. For simplicity here: Play Left by default or ask.
        // Let's implement a simple "Click Left/Right" overlay if ambiguous? 
        // OR simpler: Just attach to right if possible (standard flow), else left.
        
        if (fitsRight) playSide = 'right';
        else if (fitsLeft) playSide = 'left';
        else return; // Invalid
    }

    const playedTile = normalizeMove(tile, playSide!, boardEnds);
    const newBoard = playSide === 'left' ? [playedTile, ...gameState.board] : [...gameState.board, playedTile];
    const newHand = gameState.humanHand.filter(t => t.id !== tile.id);

    // Check winner
    const winner = checkWinCondition(newHand, gameState.aiHand, gameState.deck, newBoard);

    setGameState(prev => ({
        ...prev,
        board: newBoard,
        humanHand: newHand,
        turn: winner ? prev.turn : 'ai',
        status: winner ? GameStatus.FINISHED : GameStatus.PLAYING,
        winner: winner || null,
        log: [`Você jogou [${tile.left}|${tile.right}]`, ...prev.log]
    }));
    setLastMoveSide(playSide);
  };

  // AI Turn Effect
  useEffect(() => {
    if (gameState.turn === 'ai' && gameState.status === GameStatus.PLAYING) {
        const timer = setTimeout(() => {
            const { aiHand, board, deck, humanHand } = gameState;
            const move = findBestMove(aiHand, board);

            if (move) {
                // Play
                const boardEnds = getBoardEnds(board);
                const playedTile = normalizeMove(move.tile, move.side, boardEnds);
                const newBoard = move.side === 'left' ? [playedTile, ...board] : [...board, playedTile];
                const newAiHand = aiHand.filter(t => t.id !== move.tile.id);
                
                const winner = checkWinCondition(humanHand, newAiHand, deck, newBoard);

                setGameState(prev => ({
                    ...prev,
                    board: newBoard,
                    aiHand: newAiHand,
                    turn: winner ? prev.turn : 'human',
                    status: winner ? GameStatus.FINISHED : GameStatus.PLAYING,
                    winner: winner || null,
                    log: [`PC jogou [${move.tile.left}|${move.tile.right}]`, ...prev.log]
                }));
                setLastMoveSide(move.side);

            } else {
                // Draw or Pass
                if (deck.length > 0) {
                    // Draw
                    const newDeck = [...deck];
                    const tile = newDeck.pop()!;
                    setGameState(prev => ({
                        ...prev,
                        deck: newDeck,
                        aiHand: [...prev.aiHand, tile],
                        log: ["PC comprou uma peça.", ...prev.log]
                    }));
                    // Effect will re-run because state changed, allowing AI to try the new tile or draw again
                } else {
                    // Pass
                    // Check if blocked completely
                    const humanCanMove = getPlayableTiles(humanHand, board).length > 0;
                    if (!humanCanMove) {
                        // Game Over - Blocked
                        const winner = checkWinCondition(humanHand, aiHand, deck, board);
                        setGameState(prev => ({
                            ...prev,
                            status: GameStatus.FINISHED,
                            winner: winner || 'draw',
                            log: ["Jogo fechado!", ...prev.log]
                        }));
                    } else {
                        setGameState(prev => ({
                            ...prev,
                            turn: 'human',
                            log: ["PC passou a vez.", ...prev.log]
                        }));
                    }
                }
            }
        }, 1000); // 1s delay for realism

        return () => clearTimeout(timer);
    }
  }, [gameState]);


  // Derived State for UI
  const playableTiles = gameState.status === GameStatus.PLAYING && gameState.turn === 'human' 
    ? getPlayableTiles(gameState.humanHand, gameState.board)
    : [];
    
  const canDraw = gameState.status === GameStatus.PLAYING && gameState.turn === 'human' && playableTiles.length === 0 && gameState.deck.length > 0;
  const mustPass = gameState.status === GameStatus.PLAYING && gameState.turn === 'human' && playableTiles.length === 0 && gameState.deck.length === 0;

  return (
    <div className="min-h-screen bg-stone-900 flex flex-col font-sans text-stone-200 selection:bg-emerald-500 selection:text-white">
      
      {/* Header */}
      <header className="flex-none p-4 bg-stone-800 border-b border-stone-700 shadow-lg z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-600 rounded-lg">
                    <Play size={24} className="text-white" fill="currentColor" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-emerald-400 tracking-wide">Dominó Master</h1>
                    <p className="text-xs text-stone-400">Clássico</p>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <div className="hidden md:flex flex-col items-end">
                    <span className="text-xs text-stone-500 uppercase tracking-wider font-semibold">Peças no Monte</span>
                    <span className="text-lg font-mono text-emerald-400">{gameState.deck.length}</span>
                </div>
                <button 
                    onClick={startNewGame}
                    className="flex items-center gap-2 bg-stone-700 hover:bg-stone-600 active:bg-stone-500 text-white px-4 py-2 rounded-full transition-colors text-sm font-medium border border-stone-600"
                >
                    <RotateCcw size={16} />
                    <span className="hidden sm:inline">Novo Jogo</span>
                </button>
            </div>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        
        {/* Background Texture */}
        <div className="absolute inset-0 opacity-5 pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}>
        </div>

        {/* AI Hand Area (Top) */}
        <div className="flex-none h-24 sm:h-32 w-full flex items-center justify-center p-4 relative z-10">
            <div className="bg-stone-800/50 backdrop-blur-md px-6 py-2 rounded-2xl border border-white/5 shadow-xl flex gap-1 sm:gap-2">
                {gameState.status === GameStatus.LOBBY ? (
                    <span className="text-stone-500 italic">Aguardando início...</span>
                ) : (
                    gameState.aiHand.map((tile) => (
                        <Tile key={tile.id} left={tile.left} right={tile.right} hidden small />
                    ))
                )}
            </div>
            {gameState.turn === 'ai' && gameState.status === GameStatus.PLAYING && (
                <div className="absolute top-full mt-2 bg-emerald-500 text-stone-900 text-xs font-bold px-3 py-1 rounded-full animate-bounce shadow-lg flex items-center gap-1">
                    <Cpu size={12} /> Pensando...
                </div>
            )}
        </div>

        {/* Board Area (Middle) */}
        <div className="flex-1 w-full relative p-2 sm:p-6 flex flex-col justify-center overflow-hidden">
            <Board playedTiles={gameState.board} lastMoveSide={lastMoveSide} />
            
            {/* Game Over Overlay */}
            {gameState.status === GameStatus.FINISHED && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-stone-800 border-2 border-emerald-500/50 p-8 rounded-2xl shadow-2xl text-center max-w-sm mx-4 transform transition-all scale-100">
                        {gameState.winner === 'human' ? (
                            <div className="mb-4 inline-block p-4 rounded-full bg-emerald-500/20 text-emerald-400">
                                <Trophy size={48} />
                            </div>
                        ) : gameState.winner === 'ai' ? (
                             <div className="mb-4 inline-block p-4 rounded-full bg-red-500/20 text-red-400">
                                <Cpu size={48} />
                            </div>
                        ) : (
                             <div className="mb-4 inline-block p-4 rounded-full bg-yellow-500/20 text-yellow-400">
                                <Users size={48} />
                            </div>
                        )}
                        
                        <h2 className="text-3xl font-bold text-white mb-2">
                            {gameState.winner === 'human' ? 'Você Venceu!' : gameState.winner === 'ai' ? 'Computador Venceu' : 'Empate!'}
                        </h2>
                        <p className="text-stone-400 mb-6">
                            {gameState.winner === 'draw' ? 'O jogo trancou.' : 'Bom jogo! Tente novamente.'}
                        </p>
                        <button 
                            onClick={startNewGame}
                            className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-stone-900 font-bold rounded-xl transition-colors shadow-lg shadow-emerald-500/20"
                        >
                            Jogar Novamente
                        </button>
                    </div>
                </div>
            )}
        </div>

        {/* Player Hand Area (Bottom) */}
        <div className="flex-none min-h-[160px] bg-stone-800 border-t border-stone-700 relative z-20 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
            <div className="h-full max-w-7xl mx-auto flex flex-col md:flex-row items-stretch">
                
                {/* Controls Left */}
                <div className="flex-none w-full md:w-48 p-4 flex flex-row md:flex-col justify-between md:justify-center gap-4 bg-stone-800/80 md:border-r border-stone-700/50">
                     <div className="flex flex-col">
                        <span className="text-xs text-stone-500 font-bold uppercase">Sua Mão</span>
                        <span className="text-xl font-mono text-stone-200">{calculateHandValue(gameState.humanHand)} pts</span>
                    </div>

                    <div className="flex gap-2 md:flex-col">
                        <button 
                            onClick={handleDraw}
                            disabled={!canDraw}
                            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium transition-all text-sm
                                ${canDraw 
                                    ? 'bg-amber-600 text-white hover:bg-amber-500 shadow-lg shadow-amber-900/50' 
                                    : 'bg-stone-700 text-stone-500 cursor-not-allowed opacity-50'}
                            `}
                        >
                            Comprar
                        </button>
                        
                         <button 
                            onClick={handlePass}
                            disabled={!mustPass}
                            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium transition-all text-sm
                                ${mustPass 
                                    ? 'bg-red-600 text-white hover:bg-red-500 shadow-lg shadow-red-900/50 animate-pulse' 
                                    : 'bg-stone-700 text-stone-500 cursor-not-allowed opacity-50'}
                            `}
                        >
                            Passar
                        </button>
                    </div>
                </div>

                {/* Hand Tiles - Centered and Vertical */}
                <div className="flex-1 w-full overflow-x-auto domino-scroll relative bg-stone-800/30">
                    <div className="flex items-center gap-4 px-8 py-8 h-full min-w-max mx-auto justify-center">
                        {gameState.status === GameStatus.LOBBY ? (
                             <div className="text-stone-500 text-sm font-medium animate-pulse">
                                Pressione "Novo Jogo" para receber suas peças
                             </div>
                        ) : (
                            gameState.humanHand.map((tile) => {
                                const isPlayable = playableTiles.some(t => t.id === tile.id);
                                return (
                                    <div key={tile.id} className={`${isPlayable ? '-translate-y-4' : ''} transition-transform duration-300`}>
                                        <Tile 
                                            left={tile.left} 
                                            right={tile.right} 
                                            onClick={() => isPlayable && handleHumanPlay(tile)}
                                            disabled={!isPlayable || gameState.turn !== 'human'}
                                            highlight={isPlayable}
                                            isVertical={true} // Display vertical for hand
                                        />
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                 {/* Log Right (Hidden on mobile) */}
                 <div className="hidden lg:flex flex-none w-64 p-4 border-l border-stone-700/50 bg-stone-800/80 flex-col">
                     <div className="text-xs font-bold text-stone-500 mb-2 flex items-center gap-1">
                        <Info size={12} /> REGISTRO
                     </div>
                     <div className="flex flex-col gap-2 overflow-y-auto max-h-32">
                        {gameState.log.map((msg, idx) => (
                            <div key={idx} className="text-xs text-stone-300 font-mono border-l-2 border-stone-600 pl-2">
                                {msg}
                            </div>
                        ))}
                     </div>
                 </div>
            </div>
        </div>

      </main>
    </div>
  );
}