import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Box, Grid, Paper, Typography, Button, TextField, FormControlLabel, Switch, RadioGroup, Radio } from '@mui/material';

const WINNING_POSITION = { row: 0, col: 0 }; // (1,1) in 0-indexed
const MAX_BOARD_DISPLAY_SIZE = 600; // Maximum display size for the board in pixels
const AI_THINKING_TIME = 500; // milliseconds

type Position = { row: number; col: number };
type Player = '先手' | '後手';

type GameState = {
  queenPosition: Position;
  currentPlayer: Player;
};

const CornerTheQueenGame: React.FC = () => {
  const [inputBoardWidth, setInputBoardWidth] = useState<string>('8'); // String state for TextField
  const [inputBoardHeight, setInputBoardHeight] = useState<string>('7'); // String state for TextField
  const [boardWidth, setBoardWidth] = useState<number>(8); // Numeric state for game logic
  const [boardHeight, setBoardHeight] = useState<number>(7); // Numeric state for game logic
  const [gameStarted, setGameStarted] = useState<boolean>(false); // New state to track if game has started
  
  const [queenPosition, setQueenPosition] = useState<Position>({ row: 6, col: 7 });
  const [currentPlayer, setCurrentPlayer] = useState<Player>('先手');
  const [message, setMessage] = useState<string>('盤面サイズを設定して「ゲームを開始」ボタンを押してください。');
  const [gameOver, setGameOver] = useState<boolean>(false);

  const [history, setHistory] = useState<GameState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const [showPPositions, setShowPPositions] = useState<boolean>(false); // New state for P-position display toggle

  const [aiEnabled, setAiEnabled] = useState<boolean>(false);
  const [aiPlayer, setAiPlayer] = useState<Player>('後手');

  // Reset game state (but not gameStarted)
  const resetGameState = useCallback(() => {
    const initialQueenPosition = { row: boardHeight - 1, col: boardWidth - 1 };
    const initialPlayer: Player = '先手';

    setQueenPosition(initialQueenPosition);
    setCurrentPlayer(initialPlayer);
    setMessage('先手の番です。クイーンを動かしてください。');
    setGameOver(false);

    const initialState: GameState = {
      queenPosition: initialQueenPosition,
      currentPlayer: initialPlayer,
    };
    setHistory([initialState]);
    setHistoryIndex(0);
  }, [boardWidth, boardHeight]);

  useEffect(() => {
    if (gameStarted) {
      resetGameState();
    }
  }, [gameStarted, resetGameState]);

  const calculatePossibleMoves = useCallback((currentPos: Position): Position[] => {
    const moves: Position[] = [];

    // Move Left
    for (let c = 0; c < currentPos.col; c++) {
      moves.push({ row: currentPos.row, col: c });
    }

    // Move Down
    for (let r = 0; r < currentPos.row; r++) {
      moves.push({ row: r, col: currentPos.col });
    }

    // Move Lower-Left Diagonal
    let r = currentPos.row - 1;
    let c = currentPos.col - 1;
    while (r >= 0 && c >= 0) {
      moves.push({ row: r, col: c });
      r--;
      c--;
    }
    return moves;
  }, []);

  const possibleMoves = useMemo(() => calculatePossibleMoves(queenPosition), [queenPosition, calculatePossibleMoves]);

  // Calculate P/N status for all squares
  const pnStatus = useMemo(() => {
    const newPnStatus: boolean[][] = Array(boardHeight).fill(null).map(() => Array(boardWidth).fill(false));

    for (let r = 0; r < boardHeight; r++) {
      for (let c = 0; c < boardWidth; c++) {
        if (r === WINNING_POSITION.row && c === WINNING_POSITION.col) {
          newPnStatus[r][c] = true; // (0,0) is a P-position (no moves from here, current player loses)
          continue;
        }

        let canMoveToPPosition = false;
        // Check moves to the left
        for (let nextC = 0; nextC < c; nextC++) {
          if (newPnStatus[r][nextC]) { // If moving to a P-position
            canMoveToPPosition = true;
            break;
          }
        }
        if (canMoveToPPosition) {
          newPnStatus[r][c] = false; // N-position
          continue;
        }

        // Check moves downwards
        for (let nextR = 0; nextR < r; nextR++) {
          if (newPnStatus[nextR][c]) { // If moving to a P-position
            canMoveToPPosition = true;
            break;
          }
        }
        if (canMoveToPPosition) {
          newPnStatus[r][c] = false; // N-position
          continue;
        }

        // Check moves lower-left diagonally
        let tempR = r - 1;
        let tempC = c - 1;
        while (tempR >= 0 && tempC >= 0) {
          if (newPnStatus[tempR][tempC]) { // If moving to a P-position
            canMoveToPPosition = true;
            break;
          }
          tempR--;
          tempC--;
        }
        if (canMoveToPPosition) {
          newPnStatus[r][c] = false; // N-position
          continue;
        }

        // If no move leads to a P-position, then it's a P-position
        newPnStatus[r][c] = true;
      }
    }
    return newPnStatus;
  }, [boardWidth, boardHeight]);

  useEffect(() => {
    if (queenPosition.row === WINNING_POSITION.row && queenPosition.col === WINNING_POSITION.col) {
      // クイーンを(1,1)に動かしたプレイヤーが勝者
      // useEffect実行時、currentPlayerはすでに次のプレイヤーになっているため、逆のプレイヤーが勝者
      const winner = currentPlayer === '先手' ? '後手' : '先手';
      setMessage(`${winner}の勝ちです！クイーンが(1,1)に到達しました！`);
      setGameOver(true);
    } else {
      // After calculating possible moves for the *new* queen position,
      // if there are no moves, the *next* player loses.
      // The currentPlayer has already made their move.
      if (possibleMoves.length === 0) {
        const nextPlayer = currentPlayer === '先手' ? '後手' : '先手'; // This is the player who cannot move
        setMessage(`${nextPlayer}は動けるマスがありません。${nextPlayer}の負けです！`);
        setGameOver(true);
      } else if (!gameOver) {
        setMessage(`${currentPlayer}の番です。クイーンを動かしてください。`);
      }
    }
  }, [queenPosition, currentPlayer, gameOver, possibleMoves]);

  const makeMove = useCallback((newQueenPosition: Position, newCurrentPlayer: Player) => {
    setQueenPosition(newQueenPosition);
    setCurrentPlayer(newCurrentPlayer);

    // Save to history
    const newHistory = history.slice(0, historyIndex + 1); // Truncate if new move
    const newState: GameState = {
      queenPosition: newQueenPosition,
      currentPlayer: newCurrentPlayer,
    };
    setHistory([...newHistory, newState]);
    setHistoryIndex(newHistory.length);
  }, [history, historyIndex]);

  const handleSquareClick = (row: number, col: number) => {
    if (gameOver || !gameStarted) return;

    const clickedPosition = { row, col };
    const isValidMove = possibleMoves.some(
      (move) => move.row === clickedPosition.row && move.col === clickedPosition.col
    );

    if (isValidMove) {
      makeMove(clickedPosition, currentPlayer === '先手' ? '後手' : '先手');
    } else if (row === queenPosition.row && col === queenPosition.col) {
      setMessage("そこは現在のクイーンの位置です。有効な移動先を選んでください。");
    } else {
      setMessage("無効な移動です。クイーンは左、下、または左下斜めにのみ移動できます。");
    }
  };

  // AI Logic
  useEffect(() => {
    if (gameStarted && aiEnabled && currentPlayer === aiPlayer && !gameOver) {
      setMessage('AIが思考中です...');
      const timer = setTimeout(() => {
        const bestMoves: Position[] = [];
        const otherMoves: Position[] = [];

        possibleMoves.forEach(move => {
          // Check if moving to this position results in a P-position for the opponent
          // We need to calculate pnStatus for the *next* state
          // This is a simplified check, ideally we'd re-calculate pnStatus for the new board state
          // For now, we'll assume pnStatus is for the current board dimensions
          if (pnStatus[move.row][move.col]) { // If moving to a P-position for the opponent
            bestMoves.push(move);
          } else {
            otherMoves.push(move);
          }
        });

        let chosenMove: Position;
        if (bestMoves.length > 0) {
          // Choose a random best move
          chosenMove = bestMoves[Math.floor(Math.random() * bestMoves.length)];
        } else if (otherMoves.length > 0) {
          // If no best moves, choose a random other move
          chosenMove = otherMoves[Math.floor(Math.random() * otherMoves.length)];
        } else {
          // No moves possible, this case should be handled by game over logic
          return;
        }

        makeMove(chosenMove, currentPlayer === '先手' ? '後手' : '先手');
      }, AI_THINKING_TIME);
      return () => clearTimeout(timer);
    }
  }, [gameStarted, aiEnabled, aiPlayer, currentPlayer, gameOver, possibleMoves, pnStatus, makeMove]);

  const handleBoardWidthChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputBoardWidth(event.target.value);
  };

  const handleBoardHeightChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputBoardHeight(event.target.value);
  };

  const startGame = () => {
    const parsedWidth = parseInt(inputBoardWidth, 10);
    const parsedHeight = parseInt(inputBoardHeight, 10);

    if (isNaN(parsedWidth) || parsedWidth < 2 || parsedWidth > 50 ||
        isNaN(parsedHeight) || parsedHeight < 2 || parsedHeight > 50) {
      setMessage('有効な盤面サイズ (2-50) を入力してください。');
      return;
    }

    setBoardWidth(parsedWidth);
    setBoardHeight(parsedHeight);
    setGameStarted(true);
    // resetGameState will be called by useEffect due to gameStarted change
  };

  const resetGameAndAllowSizeChange = () => {
    setGameStarted(false);
    setInputBoardWidth(boardWidth.toString()); // Set input fields to current board dimensions
    setInputBoardHeight(boardHeight.toString()); // Set input fields to current board dimensions
    // resetGameState will be called by useEffect due to gameStarted change
  };

  const undo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const prevState = history[newIndex];
      setQueenPosition(prevState.queenPosition);
      setCurrentPlayer(prevState.currentPlayer);
      setHistoryIndex(newIndex);
      setGameOver(false); // If undoing, game is no longer over
      setMessage('手番を戻しました。');
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const nextState = history[newIndex];
      setQueenPosition(nextState.queenPosition);
      setCurrentPlayer(nextState.currentPlayer);
      setHistoryIndex(newIndex);
      setGameOver(false); // If redoing, game is no longer over (unless it was the final winning move)
      setMessage('手番を進めました。');
    }
  };

  const getSquareColor = (rowIndex: number, colIndex: number) => {
    const isQueen = rowIndex === queenPosition.row && colIndex === queenPosition.col;
    const isWinningSquare = rowIndex === WINNING_POSITION.row && colIndex === WINNING_POSITION.col;

    if (isQueen) {
      return currentPlayer === '先手' ? 'blue' : 'red';
    }
    if (isWinningSquare) return 'lightgreen';
    return (rowIndex + colIndex) % 2 === 0 ? '#f0d9b5' : '#b58863'; // Chessboard colors
  };

  // Calculate square size dynamically
  const squareSize = useMemo(() => {
    const maxDimension = Math.max(boardWidth, boardHeight);
    return Math.min(MAX_BOARD_DISPLAY_SIZE / maxDimension, 50); // Max 50px per square
  }, [boardWidth, boardHeight]);

  const settingsControls = (
    <>
      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <FormControlLabel
          control={
            <Switch
              checked={aiEnabled}
              onChange={(e) => setAiEnabled(e.target.checked)}
            />
          }
          label="AIを有効にする"
        />
        {aiEnabled && (
          <RadioGroup
            row
            value={aiPlayer}
            onChange={(e) => setAiPlayer(e.target.value as Player)}
            sx={{ display: 'inline-flex' }}
          >
            <FormControlLabel
              value="先手"
              control={<Radio />}
              label="AIが先手"
            />
            <FormControlLabel
              value="後手"
              control={<Radio />}
              label="AIが後手"
            />
          </RadioGroup>
        )}
      </Box>
      <FormControlLabel
        control={
          <Switch
            checked={showPPositions}
            onChange={(e) => setShowPPositions(e.target.checked)}
          />
        }
        label="P-ポジションを表示"
        sx={{ mt: 1, display: 'block' }}
      />
    </>
  );

  return (
    <Box sx={{ p: 2, textAlign: 'center' }}>
      <Typography variant="h4" gutterBottom>
        Corner The Queen (不偏ゲーム)
      </Typography>
      <Typography variant="h6" color="text.secondary" sx={{ mb: 2, minHeight: '1.5em' }}>
        {gameStarted ? message : '盤面サイズとゲーム設定を入力してください。'}
      </Typography>
      
      {!gameStarted ? (
        <Box sx={{ mb: 2, p: 2, border: '1px solid #ddd', borderRadius: '8px', maxWidth: 500, margin: '0 auto' }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 2 }}>
            <TextField
              label="盤面高さ (2-50)"
              type="number"
              value={inputBoardHeight}
              onChange={handleBoardHeightChange}
              inputProps={{ min: 2, max: 50 }}
              sx={{ width: 150 }}
            />
            <TextField
              label="盤面幅 (2-50)"
              type="number"
              value={inputBoardWidth}
              onChange={handleBoardWidthChange}
              inputProps={{ min: 2, max: 50 }}
              sx={{ width: 150 }}
            />
          </Box>
          {settingsControls}
          <Button variant="contained" color="primary" onClick={startGame} sx={{ mt: 2, display: 'block', margin: '16px auto 0' }}>
            ゲームを開始
          </Button>
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: `repeat(${boardWidth}, ${squareSize}px)`,
              gridTemplateRows: `repeat(${boardHeight}, ${squareSize}px)`,
              width: boardWidth * squareSize,
              height: boardHeight * squareSize,
              maxWidth: MAX_BOARD_DISPLAY_SIZE,
              maxHeight: MAX_BOARD_DISPLAY_SIZE,
              margin: '0 auto',
              mb: 3,
            }}
          >
            {Array.from({ length: boardHeight }).map((_, rowIndex) =>
              Array.from({ length: boardWidth }).map((__, colIndex) => (
                <Paper
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => handleSquareClick(rowIndex, colIndex)}
                  sx={{
                    width: squareSize,
                    height: squareSize,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: getSquareColor(rowIndex, colIndex),
                    cursor: gameOver ? 'not-allowed' : 'pointer',
                    '&:hover': {
                      backgroundColor:
                        gameOver
                          ? getSquareColor(rowIndex, colIndex)
                          : (rowIndex + colIndex) % 2 === 0
                          ? '#e0c9a5'
                          : '#a57853',
                    },
                    border: '1px solid rgba(0,0,0,0.1)',
                    position: 'relative',
                  }}
                >
                  {rowIndex === queenPosition.row &&
                    colIndex === queenPosition.col && (
                      <Typography variant="h5" sx={{ color: 'white' }}>
                        ♕
                      </Typography>
                    )}
                  {possibleMoves.some(
                    (move) =>
                      move.row === rowIndex && move.col === colIndex
                  ) && (
                    <Box
                      sx={{
                        width: squareSize * 0.3,
                        height: squareSize * 0.3,
                        borderRadius: '50%',
                        backgroundColor: 'rgba(0, 0, 0, 0.3)',
                      }}
                    />
                  )}
                  {pnStatus[rowIndex] &&
                    pnStatus[rowIndex][colIndex] &&
                    showPPositions && (
                      <Box
                        sx={{
                          width: squareSize * 0.2,
                          height: squareSize * 0.2,
                          borderRadius: '50%',
                          backgroundColor: 'rgba(255, 0, 0, 0.5)',
                          position: 'absolute',
                          top: '5px',
                          right: '5px',
                        }}
                      />
                    )}
                </Paper>
              ))
            )}
          </Box>
          <Box sx={{ mt: 3, mb: 2 }}>
            <Button
              variant="contained"
              color="primary"
              onClick={undo}
              disabled={historyIndex === 0}
              sx={{ mr: 2 }}
            >
              Undo
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={redo}
              disabled={historyIndex === history.length - 1}
              sx={{ mr: 2 }}
            >
              Redo
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={resetGameAndAllowSizeChange}
            >
              ゲームをリセット
            </Button>
          </Box>
          <Box sx={{ mt: 2, p: 2, border: '1px solid #ddd', borderRadius: '8px', maxWidth: 500, margin: '0 auto' }}>
            {settingsControls}
          </Box>
        </>
      )}
    </Box>
  );
};

export default CornerTheQueenGame;