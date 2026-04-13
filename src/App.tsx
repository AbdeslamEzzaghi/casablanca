import React, { useState, useEffect, useCallback } from 'react';
import { Chess, Move, Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { Play, Users, UserPlus, Copy, Check, Trophy, ArrowRight, Info } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { positions, HistoricalPosition } from './data/positions';
import { cn } from './lib/utils';

// Connect to the same host
const socket: Socket = io({
  path: "/api/socket.io",
  transports: ['websocket', 'polling']
});

type ViewState = 'home' | 'lobby' | 'game';

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [matchCount, setMatchCount] = useState(3);
  const [isConnected, setIsConnected] = useState(socket.connected);
  
  const [room, setRoom] = useState<any>(null);
  const [game, setGame] = useState(new Chess());
  const [selectedPosition, setSelectedPosition] = useState<HistoricalPosition | null>(null);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [copied, setCopied] = useState(false);

  const [optionSquares, setOptionSquares] = useState<Record<string, React.CSSProperties>>({});
  const [lastMoveSquares, setLastMoveSquares] = useState<Record<string, React.CSSProperties>>({});

  useEffect(() => {
    function onConnect() {
      console.log("Connected to server");
      setIsConnected(true);
    }
    function onDisconnect() {
      console.log("Disconnected from server");
      setIsConnected(false);
    }
    function onConnectError(err: any) {
      console.error("Connection error:", err);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    // Catch if it connected before the effect ran
    setIsConnected(socket.connected);

    socket.on("room-updated", (updatedRoom) => {
      setRoom(updatedRoom);
    });

    socket.on("match-started", ({ currentMatch, matchCount, whitePlayerId, blackPlayerId, positionIndex, fen }) => {
      setRoom((prev: any) => ({ ...prev, currentMatch, matchCount }));
      const isWhite = socket.id === whitePlayerId;
      setPlayerColor(isWhite ? 'w' : 'b');
      
      const newGame = new Chess(fen);
      setGame(newGame);
      setSelectedPosition(positions[positionIndex]);
      setIsMyTurn(newGame.turn() === (isWhite ? 'w' : 'b'));
      setOptionSquares({});
      setLastMoveSquares({});
      setView('game');
    });

    socket.on("move-made", ({ move, fen, isGameOver, winnerId, draw, scores }) => {
      const newGame = new Chess(fen);
      setGame(newGame);
      setRoom((prev: any) => ({ ...prev, scores }));
      
      setLastMoveSquares({
        [move.from]: { backgroundColor: 'rgba(255, 255, 0, 0.4)' },
        [move.to]: { backgroundColor: 'rgba(255, 255, 0, 0.4)' }
      });

      setIsMyTurn(newGame.turn() === playerColor);
    });

    socket.on("player-disconnected", ({ playerId }) => {
      alert("Opponent disconnected!");
      setView('home');
      setRoom(null);
    });

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("room-updated");
      socket.off("match-started");
      socket.off("move-made");
      socket.off("player-disconnected");
    };
  }, [playerColor]);

  const handleCreateRoom = () => {
    if (!username.trim()) return;
    console.log("Creating room...");
    
    // Fallback timeout in case server doesn't respond
    const timeout = setTimeout(() => {
      alert("Server didn't respond. Please try again.");
    }, 5000);

    socket.emit("create-room", { username, matchCount }, (response: any) => {
      clearTimeout(timeout);
      console.log("Create room response:", response);
      if (response.success) {
        setRoomId(response.roomId);
        setRoom({
          id: response.roomId,
          players: [{ id: socket.id, name: username }],
          matchCount,
          currentMatch: 0,
          scores: { [socket.id as string]: 0 }
        });
        setView('lobby');
      } else {
        alert("Failed to create room: " + response.message);
      }
    });
  };

  const handleJoinRoom = () => {
    if (!username.trim() || !joinCode.trim()) return;
    console.log("Joining room...");
    
    const timeout = setTimeout(() => {
      alert("Server didn't respond. Please try again.");
    }, 5000);

    socket.emit("join-room", { roomId: joinCode.toUpperCase(), username }, (response: any) => {
      clearTimeout(timeout);
      console.log("Join room response:", response);
      if (response.success) {
        setRoomId(response.roomId);
        setRoom(response.room);
        setView('lobby');
      } else {
        alert(response.message);
      }
    });
  };

  const handleStartMatch = () => {
    socket.emit("start-match", { roomId });
  };

  const copyCode = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Chess logic
  function getMoveOptions(square: Square) {
    const moves = game.moves({
      square,
      verbose: true
    }) as Move[];
    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }

    const newSquares: Record<string, React.CSSProperties> = {};
    moves.map((move) => {
      newSquares[move.to] = {
        background:
          game.get(move.to as Square) && game.get(move.to as Square)?.color !== game.get(square)?.color
            ? 'radial-gradient(circle, rgba(0,0,0,.1) 85%, transparent 85%)'
            : 'radial-gradient(circle, rgba(0,0,0,.1) 25%, transparent 25%)',
        borderRadius: '50%'
      };
      return move;
    });
    newSquares[square] = {
      background: 'rgba(255, 255, 0, 0.4)'
    };
    setOptionSquares(newSquares);
    return true;
  }

  function onSquareClick({ square }: { square: string }) {
    if (!isMyTurn) return;
    
    // If we click on a piece of our color, show options
    const piece = game.get(square as Square);
    if (piece && piece.color === playerColor) {
      getMoveOptions(square as Square);
      return;
    }

    // Try to move
    const moves = game.moves({ verbose: true }) as Move[];
    const move = moves.find(m => optionSquares[m.from] && m.to === square);
    
    if (move) {
      socket.emit("make-move", { roomId, move: { from: move.from, to: move.to, promotion: 'q' } });
      setOptionSquares({});
    } else {
      setOptionSquares({});
    }
  }

  function onPieceDrag({ square }: { square: string | null }) {
    if (!isMyTurn || !square) return;
    const piece = game.get(square as Square);
    if (!piece || piece.color !== playerColor) return;
    getMoveOptions(square as Square);
  }

  function onDrop({ sourceSquare, targetSquare }: { sourceSquare: string, targetSquare: string | null }) {
    if (!isMyTurn || !targetSquare) return false;

    try {
      const moves = game.moves({ verbose: true }) as Move[];
      const move = moves.find(m => m.from === sourceSquare && m.to === targetSquare);
      
      if (move) {
        socket.emit("make-move", { roomId, move: { from: sourceSquare, to: targetSquare, promotion: 'q' } });
        setOptionSquares({});
        return true;
      }
    } catch (e) {
      return false;
    }
    return false;
  }

  const getOpponent = () => {
    if (!room) return null;
    return room.players.find((p: any) => p.id !== socket.id);
  };

  const getMyScore = () => room?.scores[socket.id] || 0;
  const getOpponentScore = () => {
    const opp = getOpponent();
    return opp ? (room?.scores[opp.id] || 0) : 0;
  };

  return (
    <div className="min-h-[100dvh] text-slate-900 font-sans flex flex-col relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ 
          backgroundImage: 'url("https://images.unsplash.com/photo-1539020140153-e479b8c22e70?q=80&w=2000&auto=format&fit=crop")',
        }}
      />
      <div className="absolute inset-0 z-0 bg-slate-900/60 backdrop-blur-[2px]"></div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative z-10 p-4 lg:p-8">
        
        {view === 'home' && (
          <div className="max-w-md w-full mx-auto mt-10 lg:mt-20 bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Casablanca Variant</h1>
              <p className="text-slate-500">Play historical equal positions online</p>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Your Name</label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  placeholder="Enter username..."
                />
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Host a Game</h3>
                <div className="flex gap-2 mb-4">
                  {[1, 3, 5].map(num => (
                    <button
                      key={num}
                      onClick={() => setMatchCount(num)}
                      className={cn(
                        "flex-1 py-2 rounded-lg text-sm font-medium transition-all",
                        matchCount === num 
                          ? "bg-blue-100 text-blue-700 border-2 border-blue-500" 
                          : "bg-slate-50 text-slate-600 border-2 border-transparent hover:bg-slate-100"
                      )}
                    >
                      Best of {num}
                    </button>
                  ))}
                </div>
                <button 
                  onClick={handleCreateRoom}
                  disabled={!username || !isConnected}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 text-white px-4 py-3 rounded-xl font-semibold transition-all shadow-sm active:scale-[0.98]"
                >
                  <Users className="w-5 h-5" /> {isConnected ? "Create Room" : "Connecting..."}
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Join a Game</h3>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all uppercase"
                    placeholder="Room Code"
                    maxLength={6}
                  />
                  <button 
                    onClick={handleJoinRoom}
                    disabled={!username || !joinCode || !isConnected}
                    className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-slate-900 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-sm active:scale-[0.98]"
                  >
                    <UserPlus className="w-5 h-5" /> Join
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'lobby' && room && (
          <div className="max-w-md w-full mx-auto mt-10 lg:mt-20 bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20 text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Game Lobby</h2>
            <p className="text-slate-500 mb-8">Best of {room.matchCount} matches</p>

            <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100">
              <p className="text-sm font-medium text-slate-500 mb-2">Room Code</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-4xl font-black tracking-widest text-slate-900">{room.id}</span>
                <button 
                  onClick={copyCode}
                  className="p-2 hover:bg-slate-200 rounded-lg transition-colors text-slate-600"
                >
                  {copied ? <Check className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
                    {room.players[0].name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-semibold text-slate-900">{room.players[0].name}</span>
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Host</span>
              </div>

              {room.players[1] ? (
                <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
                      {room.players[1].name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-semibold text-slate-900">{room.players[1].name}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Joined</span>
                </div>
              ) : (
                <div className="flex items-center justify-center p-4 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-medium">
                  Waiting for opponent...
                </div>
              )}
            </div>

            {room.players[0].id === socket.id ? (
              <button 
                onClick={handleStartMatch}
                disabled={room.players.length < 2}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-4 rounded-xl font-bold text-lg transition-all shadow-sm active:scale-[0.98]"
              >
                <Play className="w-5 h-5" /> Start Match 1
              </button>
            ) : (
              <div className="p-4 bg-slate-50 rounded-xl text-slate-600 font-medium">
                Waiting for host to start...
              </div>
            )}
          </div>
        )}

        {view === 'game' && room && (
          <div className="flex-1 flex flex-col xl:flex-row gap-6 lg:gap-8 items-center xl:items-start justify-center max-w-6xl mx-auto w-full">
            
            {/* Board Area */}
            <div className="w-full max-w-[600px] flex flex-col gap-4 shrink-0">
              
              {/* Opponent Info */}
              <div className="flex items-center justify-between bg-white/95 backdrop-blur-md px-4 lg:px-5 py-3 rounded-2xl border border-white/20 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold">
                    {getOpponent()?.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-semibold text-slate-800">{getOpponent()?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span className="font-bold text-lg">{getOpponentScore()}</span>
                </div>
              </div>
              
              <div className="w-full aspect-square rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-white/80 backdrop-blur-sm ring-1 ring-black/10">
                <Chessboard 
                  options={{
                    position: game.fen(),
                    onPieceDrop: onDrop,
                    onSquareClick: onSquareClick,
                    onPieceDrag: onPieceDrag,
                    boardOrientation: playerColor === 'w' ? 'white' : 'black',
                    darkSquareStyle: { backgroundColor: '#779556' },
                    lightSquareStyle: { backgroundColor: '#ebecd0' },
                    squareStyles: {
                      ...lastMoveSquares,
                      ...optionSquares,
                    },
                    animationDurationInMs: 300
                  }}
                />
              </div>

              {/* My Info */}
              <div className="flex items-center justify-between bg-white/95 backdrop-blur-md px-4 lg:px-5 py-3 rounded-2xl border border-white/20 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
                    {username.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-semibold text-slate-800">{username} (You)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span className="font-bold text-lg">{getMyScore()}</span>
                </div>
              </div>

              {/* Status Bar */}
              <div className="bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-xl text-center">
                {game.isGameOver() ? (
                  <div className="space-y-3">
                    <div className="text-lg font-bold text-slate-900">
                      {game.isDraw() ? "It's a Draw!" : (game.turn() === playerColor ? "You Lost!" : "You Won!")}
                    </div>
                    {room.players[0].id === socket.id && room.currentMatch < room.matchCount && (
                      <button 
                        onClick={handleStartMatch}
                        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-xl font-semibold transition-all shadow-sm active:scale-[0.98]"
                      >
                        Start Match {room.currentMatch + 1} <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                    {room.players[0].id !== socket.id && room.currentMatch < room.matchCount && (
                      <div className="text-sm text-slate-500">Waiting for host to start next match...</div>
                    )}
                    {room.currentMatch >= room.matchCount && (
                      <div className="space-y-3 mt-4 pt-4 border-t border-slate-200/50">
                        <div className="text-sm font-bold text-blue-600 uppercase tracking-wider">Series Complete!</div>
                        <button 
                          onClick={() => {
                            socket.emit("leave-room", { roomId });
                            setView('home');
                            setRoom(null);
                            setRoomId('');
                            setJoinCode('');
                          }}
                          className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-3 rounded-xl font-semibold transition-all shadow-sm active:scale-[0.98]"
                        >
                          Go Home
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <div className={cn(
                      "w-3 h-3 rounded-full shadow-inner shrink-0",
                      game.turn() === 'w' ? "bg-white border-2 border-slate-300" : "bg-slate-900 border-2 border-slate-700"
                    )} />
                    <span className="font-semibold text-slate-800">
                      {isMyTurn ? "Your turn" : "Opponent's turn"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Info Area */}
            <div className="w-full max-w-[600px] xl:max-w-md flex flex-col gap-6 shrink-0">
              <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-200/50 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                  <div className="flex items-center justify-between mb-3 relative z-10">
                    <div className="flex items-center gap-2 text-blue-600">
                      <Info className="w-5 h-5" />
                      <span className="font-bold tracking-widest uppercase text-[10px]">Historical Context</span>
                    </div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Match {room.currentMatch} of {room.matchCount}
                    </div>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mb-2 relative z-10 leading-tight">{selectedPosition?.title}</h2>
                  <p className="text-slate-500 text-xs leading-relaxed relative z-10 font-medium">
                    {selectedPosition?.game}
                  </p>
                </div>
                
                <div className="p-6 bg-white/50 space-y-6">
                  <div>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Opening</h3>
                    <div className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                      {selectedPosition?.opening}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Context</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      {selectedPosition?.context}
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
