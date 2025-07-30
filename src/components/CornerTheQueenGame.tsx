import React, { useState, useEffect } from 'react';
import { Box, Grid, Paper, Typography, Button } from '@mui/material';

const BOARD_SIZE = 8; // 8x8 board
const WINNING_POSITION = { row: 0, col: 0 }; // (1,1) in 0-indexed

type Position = { row: number; col: number };
type Player = '先手' | '後手';

const CornerTheQueenGame: React.FC = () => {
  const [queenPosition, setQueenPosition] = useState<Position>({ row: 7, col: 7 }); // Start at (8,8) for example
  const [currentPlayer, setCurrentPlayer] = useState<Player>('先手');
  const [message, setMessage] = useState<string>('先手の番です。クイーンを動かしてください。');
  const [possibleMoves, setPossibleMoves] = useState<Position[]>([]);
  const [gameOver, setGameOver] = useState<boolean>(false);

  useEffect(() => {
    calculatePossibleMoves(queenPosition);
    if (queenPosition.row === WINNING_POSITION.row && queenPosition.col === WINNING_POSITION.col) {
      // クイーンを(1,1)に動かしたプレイヤーが勝者
      // useEffect実行時、currentPlayerはすでに次のプレイヤーになっているため、逆のプレイヤーが勝者
      const winner = currentPlayer === '先手' ? '後手' : '先手';
      setMessage(`${winner}の勝ちです！クイーンが(1,1)に到達しました！`);
      setGameOver(true);
    } else if (!gameOver) {
      setMessage(`${currentPlayer}の番です。クイーンを動かしてください。`);
    }
  }, [queenPosition, currentPlayer, gameOver]);

  const calculatePossibleMoves = (currentPos: Position) => {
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
    setPossibleMoves(moves);
  };

  const handleSquareClick = (row: number, col: number) => {
    if (gameOver) return;

    const clickedPosition = { row, col };
    const isValidMove = possibleMoves.some(
      (move) => move.row === clickedPosition.row && move.col === clickedPosition.col
    );

    if (isValidMove) {
      setQueenPosition(clickedPosition);
      setCurrentPlayer(prevPlayer => (prevPlayer === '先手' ? '後手' : '先手'));
    } else if (row === queenPosition.row && col === queenPosition.col) {
      setMessage("そこは現在のクイーンの位置です。有効な移動先を選んでください。");
    } else {
      setMessage("無効な移動です。クイーンは左、下、または左下斜めにのみ移動できます。");
    }
  };

  const resetGame = () => {
    setQueenPosition({ row: 7, col: 7 }); // Reset queen to initial position (8,8)
    setCurrentPlayer('先手');
    setMessage('先手の番です。クイーンを動かしてください。');
    setGameOver(false);
    calculatePossibleMoves({ row: 7, col: 7 });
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

  return (
    <Box sx={{ p: 2, textAlign: 'center' }}>
      <Typography variant="h4" gutterBottom>
        Corner The Queen (不偏ゲーム)
      </Typography>
      <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
        {message}
      </Typography>
      <Grid
        container
        sx={{
          width: BOARD_SIZE * 50, // Assuming 50px per square
          height: BOARD_SIZE * 50,
          margin: '0 auto',
        }}
      >
        {Array.from({ length: BOARD_SIZE }).map((_, rowIndex) => (
          Array.from({ length: BOARD_SIZE }).map((__, colIndex) => (
            <Grid item key={`${rowIndex}-${colIndex}`} xs={12 / BOARD_SIZE}>
              <Paper
                onClick={() => handleSquareClick(rowIndex, colIndex)}
                sx={{
                  width: 50,
                  height: 50,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: getSquareColor(rowIndex, colIndex),
                  cursor: gameOver ? 'not-allowed' : 'pointer',
                  '&:hover': {
                    backgroundColor: gameOver ? getSquareColor(rowIndex, colIndex) : (rowIndex + colIndex) % 2 === 0 ? '#e0c9a5' : '#a57853',
                  },
                  border: '1px solid rgba(0,0,0,0.1)',
                }}
              >
                {rowIndex === queenPosition.row && colIndex === queenPosition.col && (
                  <Typography
                    variant="h5"
                    sx={{ color: 'white' }}
                  >
                    ♕
                  </Typography>
                )}
                {possibleMoves.some(move => move.row === rowIndex && move.col === colIndex) && (
                  <Box
                    sx={{
                      width: 15,
                      height: 15,
                      borderRadius: '50%',
                      backgroundColor: 'rgba(0, 0, 0, 0.3)',
                    }}
                  />
                )}
              </Paper>
            </Grid>
          ))
        ))}
      </Grid>
      <Button variant="contained" color="primary" onClick={resetGame} sx={{ mt: 3 }}>
        ゲームをリセット
      </Button>
    </Box>
  );
};

export default CornerTheQueenGame;