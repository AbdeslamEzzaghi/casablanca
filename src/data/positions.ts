export interface HistoricalPosition {
  id: string;
  title: string;
  game: string;
  opening: string;
  context: string;
  pgn: string;
  fen: string;
}

export const positions: HistoricalPosition[] = [
  {
    id: '1',
    title: 'The 19th Century Slugfest',
    game: 'Mikhail Chigorin vs. Wilhelm Steinitz (World Championship, 1889, Game 5)',
    opening: 'Evans Gambit, Slow Variation',
    context: 'Used in Round 1 of the 2024 Casablanca tournament. The evaluation is 0.0, but the board is incredibly tense. Black has a solid structure, but White has immense central pressure.',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. O-O Qf6 7. d4 Nge7 8. Bg5 Qd6 9. Qb3 O-O 10. Rd1 Bb6',
    fen: 'r1b2rk1/ppppnppp/1bnq4/4p1B1/2BPP3/1QP2N2/P4PPP/RN1R2K1 w - - 3 11'
  },
  {
    id: '2',
    title: 'The Dynamic French',
    game: 'Alexander Alekhine vs. Max Euwe (World Championship, 1935, Game 3)',
    opening: 'French Defense, Winawer Variation',
    context: 'Used in Round 4 of the 2024 Casablanca tournament. White has sacrificed structural integrity (doubled c-pawns) for rapid development and an aggressive queen sortie.',
    pgn: '1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. a3 Bxc3+ 5. bxc3 dxe4 6. Qg4 Nf6 7. Qxg7 Rg8 8. Qh6 c5 9. Ne2 Nbd7',
    fen: 'r1bqk1r1/pp1n1p1p/4pn1Q/2p5/3Pp3/P1P5/2P1NPPP/R1B1KB1R w KQq - 1 10'
  },
  {
    id: '3',
    title: 'The Modern Positional Grind',
    game: 'Garry Kasparov vs. Anatoly Karpov (World Championship, 1987, Game 1)',
    opening: 'English Opening, Agincourt Defense',
    context: 'A highly strategic, hypermodern battle. Both players have fianchettoed bishops, and the tension is entirely based on who controls the center squares. The engine gives +0.2.',
    pgn: '1. c4 e6 2. Nf3 Nf6 3. g3 d5 4. b3 Be7 5. Bg2 O-O 6. O-O b6 7. Bb2 Bb7 8. e3 Nbd7 9. Nc3 Ne4',
    fen: 'r2q1rk1/pbpnbppp/1p2p3/3p4/2P1n3/1PN1PNP1/PB1P1PBP/R2Q1RK1 w - - 3 10'
  },
  {
    id: '4',
    title: 'The Tactical Minefield',
    game: 'Robert James Fischer vs. Mikhail Tal (Candidates Tournament, 1959)',
    opening: 'Sicilian Defense, Najdorf / Sozin hybrid',
    context: 'An absolute classic. White has immense attacking potential on the kingside and center, while Black is preparing to strike back. The position is a knife-edge 0.0.',
    pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bc4 e6 7. Bb3 b5 8. f4 Bb7 9. f5 e5 10. Nde2 Nbd7 11. Bg5 Be7 12. Ng3 Qc7',
    fen: 'r3k2r/1bqnbppp/p2p1n2/1p2pPB1/4P3/1BN3N1/PPP3PP/R2QK2R w KQkq - 2 13'
  },
  {
    id: '5',
    title: 'The Sharp Queen Hunt',
    game: 'Anatoly Karpov vs. Garry Kasparov (World Championship, 1984, Game 12)',
    opening: 'Sicilian Defense, Richter-Rauzer',
    context: 'An incredibly sharp position where Black\'s queen is somewhat aggressively placed early on, and White has launched an immediate h-pawn attack.',
    pgn: '1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 d6 6. g4 h6 7. h4 Nc6 8. Rg1 h5 9. gxh5 Nxh5 10. Bg5 Nf6 11. Qd2 Qb6 12. Nb3 Bd7',
    fen: 'r3kb1r/pp1b1pp1/1qnppn2/6B1/4P2P/1NN5/PPPQ1P2/R3KBR1 w Qkq - 3 13'
  },
  {
    id: '6',
    title: 'The World Championship Open Ruy',
    game: 'Garry Kasparov vs. Viswanathan Anand (World Championship, 1995, Game 10)',
    opening: 'Ruy Lopez, Open Variation',
    context: 'White has sacrificed a pawn for rapid development and open lines, while Black has an exposed queen on c3. The engine evaluation is exactly +0.0, but human play is incredibly difficult for both sides.',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Nxe4 6. d4 b5 7. Bb3 d5 8. dxe5 Be6 9. Nbd2 Nc5 10. c3 d4 11. Ng5 dxc3 12. Nxe6 fxe6 13. bxc3 Qd3 14. Bc2 Qxc3',
    fen: 'r3kb1r/2p3pp/p1n1p3/1pn1P3/8/2q5/P1BN1PPP/R1BQ1RK1 w kq - 0 15'
  }
];
