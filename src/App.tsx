import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  RotateCcw, 
  Play, 
  ChevronRight, 
  Info, 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  History,
  TrendingUp,
  Target,
  User
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Card, GameState, Action, GtoAdvice, Street, Player, Position } from './types';
import { createDeck, getCardColor, getSuitSymbol, formatCard } from './services/pokerEngine';
import { getGtoAdvice } from './services/geminiGto';

const INITIAL_STACK = 1000;
const BIG_BLIND = 20;
const SMALL_BLIND = 10;
const POSITIONS: Position[] = ['UTG', 'CO', 'BTN', 'SB', 'BB'];

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [deck, setDeck] = useState<Card[]>([]);
  const [advice, setAdvice] = useState<GtoAdvice | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAdvice, setShowAdvice] = useState(false);
  const [stats, setStats] = useState({ handsPlayed: 0, score: 0 });
  const [betAmount, setBetAmount] = useState(BIG_BLIND * 2);

  const startNewHand = useCallback(() => {
    const newDeck = createDeck();
    const playerHole: [Card, Card] = [newDeck[0], newDeck[1]];
    
    // Randomize user position
    const userPosIndex = Math.floor(Math.random() * 5);
    
    const players: Player[] = POSITIONS.map((pos, i) => ({
      id: `p${i}`,
      name: i === userPosIndex ? '你' : `玩家 ${i + 1}`,
      stack: INITIAL_STACK,
      position: pos,
      isFolded: false,
      isUser: i === userPosIndex
    }));

    // Post blinds
    const sbIndex = POSITIONS.indexOf('SB');
    const bbIndex = POSITIONS.indexOf('BB');
    players[sbIndex].stack -= SMALL_BLIND;
    players[bbIndex].stack -= BIG_BLIND;

    const newState: GameState = {
      players,
      playerHoleCards: playerHole,
      board: [],
      pot: SMALL_BLIND + BIG_BLIND,
      currentBet: BIG_BLIND,
      activePlayerIndex: userPosIndex, // Always start with user for training purposes
      street: 'preflop',
      history: []
    };
    
    setDeck(newDeck.slice(10));
    setGameState(newState);
    setAdvice(null);
    setShowAdvice(false);
    setBetAmount(BIG_BLIND * 2);
  }, []);

  const handleAction = async (action: Action, amount?: number) => {
    if (!gameState) return;
    
    setLoading(true);
    const result = await getGtoAdvice(gameState, { action, amount });
    setAdvice(result);
    setShowAdvice(true);
    setLoading(false);

    if (result.evaluation === 'excellent' || result.evaluation === 'good') {
      setStats(prev => ({ ...prev, score: prev.score + 10 }));
      if (result.evaluation === 'excellent') confetti();
    } else {
      setStats(prev => ({ ...prev, score: Math.max(0, prev.score - 5) }));
    }
  };

  const nextStreet = () => {
    if (!gameState) return;
    
    const streets: Street[] = ['preflop', 'flop', 'turn', 'river'];
    const currentIndex = streets.indexOf(gameState.street);
    
    if (currentIndex === 3) {
      startNewHand();
      setStats(prev => ({ ...prev, handsPlayed: prev.handsPlayed + 1 }));
      return;
    }

    const nextStreet = streets[currentIndex + 1];
    let newBoard = [...gameState.board];
    let cardsToDeal = 0;

    if (nextStreet === 'flop') cardsToDeal = 3;
    else if (nextStreet === 'turn' || nextStreet === 'river') cardsToDeal = 1;

    newBoard = [...newBoard, ...deck.slice(0, cardsToDeal)];
    
    setGameState(prev => prev ? ({
      ...prev,
      street: nextStreet,
      board: newBoard,
      currentBet: 0,
    }) : null);
    
    setDeck(prev => prev.slice(cardsToDeal));
    setAdvice(null);
    setShowAdvice(false);
  };

  const userPlayer = gameState?.players.find(p => p.isUser);
  const otherPlayers = gameState?.players.filter(p => !p.isUser) || [];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Trophy className="text-black w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">GTO 扑克教练</h1>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">5人局模拟器 v2.0</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6 font-mono text-sm">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-zinc-500 uppercase">局数</span>
              <span className="font-bold">{stats.handsPlayed}</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-zinc-500 uppercase">得分</span>
              <span className="font-bold text-emerald-400">{stats.score}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Game Table */}
        <div className="lg:col-span-8 space-y-6">
          {!gameState ? (
            <div className="aspect-video bg-zinc-900 rounded-3xl border border-zinc-800 flex flex-col items-center justify-center space-y-6 shadow-2xl">
              <div className="w-24 h-24 bg-zinc-800 rounded-full flex items-center justify-center animate-pulse">
                <Target className="w-12 h-12 text-zinc-600" />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">准备好开始 5人局 练习了吗？</h2>
                <p className="text-zinc-500 max-w-xs mx-auto">模拟真实多人局环境，学习在不同位置下的 GTO 策略。</p>
              </div>
              <button 
                onClick={startNewHand}
                className="px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-all active:scale-95 flex items-center gap-2 shadow-xl shadow-emerald-500/20"
              >
                <Play className="w-5 h-5 fill-current" />
                开始 5人局 练习
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Table Area */}
              <div className="relative aspect-[16/10] bg-[#0f1115] rounded-[3rem] border-8 border-zinc-800 shadow-2xl overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-900/10 via-transparent to-transparent opacity-50" />
                
                {/* Opponents Positions */}
                <div className="absolute inset-0 pointer-events-none">
                  {/* Left Middle */}
                  <div className="absolute top-1/2 left-12 -translate-y-1/2">
                    <OpponentView player={otherPlayers[0]} />
                  </div>
                  {/* Top Left */}
                  <div className="absolute top-16 left-1/4 -translate-x-1/2">
                    <OpponentView player={otherPlayers[1]} />
                  </div>
                  {/* Top Right */}
                  <div className="absolute top-16 left-3/4 -translate-x-1/2">
                    <OpponentView player={otherPlayers[2]} />
                  </div>
                  {/* Right Middle */}
                  <div className="absolute top-1/2 right-12 -translate-y-1/2">
                    <OpponentView player={otherPlayers[3]} />
                  </div>
                </div>

                {/* Center Area: Pot and Board */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none -translate-y-8">
                  {/* Pot */}
                  <div className="mb-8 flex flex-col items-center bg-zinc-900/60 backdrop-blur-md px-6 py-2 rounded-2xl border border-zinc-700/50 shadow-xl">
                    <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono mb-0.5">当前底池</div>
                    <div className="text-3xl font-bold font-mono text-emerald-400">${gameState.pot}</div>
                  </div>

                  {/* Board Cards */}
                  <div className="flex gap-3">
                    <AnimatePresence mode="popLayout">
                      {gameState.board.length === 0 && (
                        <div className="text-zinc-700 font-mono text-sm uppercase tracking-widest italic opacity-50">
                          {gameState.street === 'preflop' ? '翻牌前阶段' : '等待行动...'}
                        </div>
                      )}
                      {gameState.board.map((card: Card, i: number) => (
                        <CardView key={`${card.rank}-${card.suit}-${i}`} card={card} />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Player Area */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-4">
                  <div className="flex gap-4">
                    {gameState.playerHoleCards.map((card: Card, i: number) => (
                      <CardView key={`hole-${i}`} card={card} />
                    ))}
                  </div>
                  <div className="px-4 py-2 bg-emerald-500/10 backdrop-blur rounded-full border border-emerald-500/30 text-sm font-mono text-emerald-400 flex items-center gap-3">
                    <User className="w-4 h-4" />
                    <span className="font-bold border-r border-emerald-500/30 pr-3">{translatePosition(userPlayer?.position || 'BTN')}</span>
                    <span>${userPlayer?.stack}</span>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex gap-2">
                    {gameState.currentBet === 0 ? (
                      <>
                        <ActionButton 
                          onClick={() => handleAction('check')} 
                          disabled={loading || showAdvice}
                          variant="secondary"
                        >
                          过牌 (CHECK)
                        </ActionButton>
                        <ActionButton 
                          onClick={() => handleAction('bet', betAmount)} 
                          disabled={loading || showAdvice}
                          variant="primary"
                        >
                          下注 (BET) ${betAmount}
                        </ActionButton>
                      </>
                    ) : (
                      <>
                        <ActionButton 
                          onClick={() => handleAction('fold')} 
                          disabled={loading || showAdvice}
                          variant="danger"
                        >
                          弃牌 (FOLD)
                        </ActionButton>
                        <ActionButton 
                          onClick={() => handleAction('call')} 
                          disabled={loading || showAdvice}
                          variant="secondary"
                        >
                          跟注 (CALL) ${gameState.currentBet}
                        </ActionButton>
                        <ActionButton 
                          onClick={() => handleAction('raise', betAmount)} 
                          disabled={loading || showAdvice}
                          variant="primary"
                        >
                          加注 (RAISE) ${betAmount}
                        </ActionButton>
                      </>
                    )}
                  </div>

                  {showAdvice && (
                    <button 
                      onClick={nextStreet}
                      className="px-6 py-3 bg-zinc-100 text-black font-bold rounded-xl hover:bg-white transition-all flex items-center gap-2"
                    >
                      继续
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {gameState.currentBet >= 0 && !showAdvice && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <QuickBetButton 
                        label="1/2 底池" 
                        onClick={() => setBetAmount(Math.floor(gameState.pot * 0.5))} 
                      />
                      <QuickBetButton 
                        label="3/4 底池" 
                        onClick={() => setBetAmount(Math.floor(gameState.pot * 0.75))} 
                      />
                      <QuickBetButton 
                        label="1x 底池" 
                        onClick={() => setBetAmount(gameState.pot)} 
                      />
                      <QuickBetButton 
                        label="全押 (ALL-IN)" 
                        onClick={() => setBetAmount(userPlayer?.stack || 0)} 
                        variant="danger"
                      />
                    </div>
                    <div className="flex items-center gap-4 bg-zinc-800/50 p-3 rounded-xl border border-zinc-700">
                      <input 
                        type="range" 
                        min={BIG_BLIND} 
                        max={userPlayer?.stack || 0} 
                        step={BIG_BLIND}
                        value={betAmount}
                        onChange={(e) => setBetAmount(Number(e.target.value))}
                        className="flex-1 accent-emerald-500"
                      />
                      <span className="font-mono text-lg font-bold w-20 text-center text-emerald-400">${betAmount}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Analysis */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden flex flex-col h-full min-h-[500px]">
            <div className="p-4 border-b border-zinc-800 bg-zinc-800/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm uppercase tracking-wider">GTO 分析报告</h3>
              </div>
              {loading && (
                <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                  计算中...
                </div>
              )}
            </div>

            <div className="flex-1 p-6 overflow-y-auto">
              {!showAdvice && !loading && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                  <History className="w-12 h-12" />
                  <p className="text-sm">做出决策后，此处将显示 GTO 分析和教练建议。</p>
                </div>
              )}

              {loading && (
                <div className="space-y-6">
                  <div className="h-8 bg-zinc-800 rounded animate-pulse w-1/2" />
                  <div className="h-24 bg-zinc-800 rounded animate-pulse" />
                  <div className="space-y-2">
                    <div className="h-4 bg-zinc-800 rounded animate-pulse w-3/4" />
                    <div className="h-4 bg-zinc-800 rounded animate-pulse w-2/3" />
                  </div>
                </div>
              )}

              {showAdvice && advice && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {/* Evaluation Header */}
                  <div className="flex items-center gap-3">
                    <EvaluationIcon evaluation={advice.evaluation} />
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase font-mono">评价</div>
                      <div className={`text-lg font-bold uppercase ${getEvaluationColor(advice.evaluation)}`}>
                        {translateEvaluation(advice.evaluation)}
                      </div>
                    </div>
                  </div>

                  {/* Best Action */}
                  <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700">
                    <div className="text-[10px] text-zinc-500 uppercase font-mono mb-2">GTO 最佳动作</div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xl uppercase">{translateAction(advice.bestAction)}</span>
                      {advice.bestAmount && advice.bestAmount > 0 && (
                        <span className="font-mono text-emerald-400">${advice.bestAmount}</span>
                      )}
                    </div>
                  </div>

                  {/* Strategy Mix */}
                  <div className="space-y-3">
                    <div className="text-[10px] text-zinc-500 uppercase font-mono">策略频率分布</div>
                    <div className="space-y-2">
                      {advice.strategy.map((s, i) => (
                        <div key={i} className="space-y-1">
                          <div className="flex justify-between text-xs font-mono">
                            <span className="uppercase">{translateAction(s.action as Action)}</span>
                            <span>{s.frequency}%</span>
                          </div>
                          <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${s.frequency}%` }}
                              className={`h-full ${s.action === advice.bestAction ? 'bg-emerald-500' : 'bg-zinc-600'}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="space-y-2">
                    <div className="text-[10px] text-zinc-500 uppercase font-mono flex items-center gap-1">
                      <Info className="w-3 h-3" />
                      教练点评
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed italic">
                      "{advice.explanation}"
                    </p>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="p-4 border-t border-zinc-800">
              <button 
                onClick={startNewHand}
                className="w-full py-3 border border-zinc-700 hover:bg-zinc-800 rounded-xl text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                重置练习
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function OpponentView({ player }: { player: Player }) {
  return (
    <div className="flex flex-col items-center space-y-3">
      {/* Opponent Cards (Backs) */}
      {!player.isFolded && (
        <div className="flex -space-x-8 mb-1 scale-75 origin-bottom">
          <div className="w-14 h-20 bg-zinc-800 rounded-lg border-2 border-zinc-700 shadow-xl flex items-center justify-center overflow-hidden relative">
            <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,_transparent,_transparent_5px,_rgba(255,255,255,0.03)_5px,_rgba(255,255,255,0.03)_10px)]" />
            <Target className="w-6 h-6 text-zinc-700 opacity-20" />
          </div>
          <div className="w-14 h-20 bg-zinc-800 rounded-lg border-2 border-zinc-700 shadow-xl flex items-center justify-center overflow-hidden relative rotate-6">
            <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,_transparent,_transparent_5px,_rgba(255,255,255,0.03)_5px,_rgba(255,255,255,0.03)_10px)]" />
            <Target className="w-6 h-6 text-zinc-700 opacity-20" />
          </div>
        </div>
      )}
      
      <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${player.isFolded ? 'bg-zinc-900 border-zinc-800 opacity-50' : 'bg-zinc-800 border-zinc-700 shadow-lg'}`}>
        <User className={`w-6 h-6 ${player.isFolded ? 'text-zinc-700' : 'text-zinc-400'}`} />
      </div>
      <div className="px-2 py-0.5 bg-zinc-900/80 backdrop-blur rounded-full border border-zinc-700 text-[10px] font-mono whitespace-nowrap flex flex-col items-center">
        <span className="text-emerald-400 font-bold">{translatePosition(player.position)}</span>
        <span className="text-zinc-400">${player.stack}</span>
      </div>
    </div>
  );
}

function translatePosition(pos: Position) {
  const map: Record<Position, string> = {
    UTG: '枪口位 (UTG)',
    CO: '关位 (CO)',
    BTN: '按钮位 (BTN)',
    SB: '小盲位 (SB)',
    BB: '大盲位 (BB)'
  };
  return map[pos];
}

function QuickBetButton({ label, onClick, variant = 'secondary' }: { 
  label: string, 
  onClick: () => void,
  variant?: 'secondary' | 'danger'
}) {
  return (
    <button 
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95 ${
        variant === 'danger' 
          ? 'bg-red-500/10 text-red-500 border border-red-500/30 hover:bg-red-500/20' 
          : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700 hover:text-zinc-100'
      }`}
    >
      {label}
    </button>
  );
}

function translateEvaluation(evalStr: string) {
  const map: Record<string, string> = {
    excellent: '完美决策',
    good: '优秀决策',
    mediocre: '一般决策',
    blunder: '重大失误'
  };
  return map[evalStr] || evalStr;
}

function translateAction(action: Action) {
  const map: Record<string, string> = {
    fold: '弃牌',
    check: '过牌',
    call: '跟注',
    bet: '下注',
    raise: '加注'
  };
  return map[action] || action;
}

const CardView: React.FC<{ card: Card; large?: boolean }> = ({ card, large = false }) => {
  const color = getCardColor(card.suit);
  const suitSymbol = getSuitSymbol(card.suit);
  return (
    <motion.div 
      initial={{ scale: 0.8, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      className={`
        ${large ? 'w-20 h-28' : 'w-14 h-20'} 
        bg-white rounded-lg shadow-xl flex flex-col justify-between p-1.5 border-2 border-zinc-200 relative overflow-hidden
      `}
    >
      {/* Top Left */}
      <div className="flex flex-col items-center leading-[0.8] self-start z-10">
        <span className={`font-bold ${large ? 'text-xl' : 'text-sm'} ${color}`}>{card.rank}</span>
        <span className={`${large ? 'text-lg' : 'text-xs'} ${color}`}>{suitSymbol}</span>
      </div>

      {/* Center Large Suit (Watermark style) */}
      <div className={`absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.08] ${large ? 'text-5xl' : 'text-3xl'} ${color}`}>
        {suitSymbol}
      </div>

      {/* Bottom Right (Upright, not mirrored/rotated) */}
      <div className="flex flex-col items-center leading-[0.8] self-end z-10">
        <span className={`${large ? 'text-lg' : 'text-xs'} ${color}`}>{suitSymbol}</span>
        <span className={`font-bold ${large ? 'text-xl' : 'text-sm'} ${color}`}>{card.rank}</span>
      </div>
    </motion.div>
  );
}

function ActionButton({ children, onClick, disabled, variant }: { 
  children: React.ReactNode, 
  onClick: () => void, 
  disabled?: boolean,
  variant: 'primary' | 'secondary' | 'danger'
}) {
  const base = "px-6 py-3 font-bold rounded-xl transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none text-sm tracking-wide";
  const variants = {
    primary: "bg-emerald-500 text-black hover:bg-emerald-400 shadow-lg shadow-emerald-500/20",
    secondary: "bg-zinc-800 text-zinc-100 hover:bg-zinc-700 border border-zinc-700",
    danger: "bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/30"
  };

  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]}`}>
      {children}
    </button>
  );
}

function EvaluationIcon({ evaluation }: { evaluation: string }) {
  switch (evaluation) {
    case 'excellent': return <CheckCircle2 className="w-8 h-8 text-emerald-400" />;
    case 'good': return <CheckCircle2 className="w-8 h-8 text-blue-400" />;
    case 'mediocre': return <AlertCircle className="w-8 h-8 text-yellow-400" />;
    case 'blunder': return <XCircle className="w-8 h-8 text-red-400" />;
    default: return <Info className="w-8 h-8 text-zinc-400" />;
  }
}

function getEvaluationColor(evaluation: string) {
  switch (evaluation) {
    case 'excellent': return 'text-emerald-400';
    case 'good': return 'text-blue-400';
    case 'mediocre': return 'text-yellow-400';
    case 'blunder': return 'text-red-400';
    default: return 'text-zinc-400';
  }
}
