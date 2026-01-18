import React, { useState, useEffect, useCallback } from 'react';
import { GameState, QuizItem } from './types';
import { QUIZ_DATA, TARGET_ANSWERS } from './constants';
import GameEngine from './components/GameEngine';
import { Trophy, RefreshCw, Star, Info, CheckCircle, AlertCircle, Timer } from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    const saved = localStorage.getItem('sermonRunHighScoreV2');
    return saved ? parseInt(saved) : 0;
  });
  const [correctCount, setCorrectCount] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [currentQuiz, setCurrentQuiz] = useState<QuizItem | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [shuffledQuizIndices, setShuffledQuizIndices] = useState<number[]>([]);
  const [isInvincible, setIsInvincible] = useState(false);
  
  // Timing for bonus points
  const [quizStartTime, setQuizStartTime] = useState<number>(0);
  const [bonusEarned, setBonusEarned] = useState(0);

  const initQuizOrder = useCallback(() => {
    const indices = Array.from({ length: QUIZ_DATA.length }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setShuffledQuizIndices(indices);
  }, []);

  useEffect(() => {
    initQuizOrder();
  }, [initQuizOrder]);

  const startGame = useCallback(() => {
    setCorrectCount(0);
    setAttempts(0);
    setScore(0);
    setIsInvincible(false);
    initQuizOrder();
    setGameState(GameState.PLAYING);
  }, [initQuizOrder]);

  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore);
    setGameState(GameState.GAMEOVER);
  }, []);

  const handleGameClear = useCallback((finalScore: number) => {
    const totalScore = finalScore + 10000;
    setScore(totalScore);
    setHighScore(prev => {
      const newHigh = Math.max(prev, totalScore);
      localStorage.setItem('sermonRunHighScoreV2', newHigh.toString());
      return newHigh;
    });
    setGameState(GameState.CLEAR);
  }, []);

  const onTriggerQuiz = useCallback(() => {
    setShuffledQuizIndices(prevIndices => {
      const nextIdx = prevIndices[correctCount % QUIZ_DATA.length];
      if (nextIdx !== undefined) {
        setCurrentQuiz(QUIZ_DATA[nextIdx]);
        setQuizStartTime(Date.now());
        setGameState(GameState.QUIZ);
      }
      return prevIndices;
    });
  }, [correctCount]);

  const handleQuizAnswer = (index: number) => {
    if (!currentQuiz) return;
    setAttempts(prev => prev + 1);
    
    if (index === currentQuiz.a) {
      const timeTaken = (Date.now() - quizStartTime) / 1000;
      // Bonus logic: Max 5000, decays over 20 seconds
      const bonus = Math.max(0, Math.floor(5000 - (timeTaken * 250)));
      
      setBonusEarned(bonus);
      setIsCorrect(true);
      setCorrectCount(prev => prev + 1);
      setIsInvincible(true);
      setScore(prev => prev + 1000 + bonus);
    } else {
      setIsCorrect(false);
      setBonusEarned(0);
      setScore(prev => Math.max(0, prev - 500));
    }
    setShowResultModal(true);
  };

  const closeResultAndResume = () => {
    setShowResultModal(false);
    if (isCorrect && correctCount >= TARGET_ANSWERS) {
      handleGameClear(score);
    } else {
      setGameState(GameState.PLAYING);
    }
  };

  return (
    <div className="relative w-full h-screen bg-slate-900 flex items-center justify-center overflow-hidden">
      <GameEngine 
        gameState={gameState} 
        onGameOver={handleGameOver}
        onGameClear={handleGameClear}
        onTriggerQuiz={onTriggerQuiz}
        updateScore={setScore}
        isInvincibleExternal={isInvincible}
        setIsInvincibleExternal={setIsInvincible}
      />

      {gameState !== GameState.START && (
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-20">
          <div className="flex flex-col gap-2">
            <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 text-white flex items-center gap-2 shadow-lg">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>최고: {Math.floor(highScore)}</span>
            </div>
            <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 text-white flex items-center gap-2 shadow-lg">
              <span className="text-blue-400 font-bold">점수:</span>
              <span className="text-xl font-mono">{Math.floor(score)}</span>
            </div>
          </div>
          
          <div className="bg-black/50 backdrop-blur-md px-6 py-3 rounded-full border border-green-400/50 text-green-400 font-bold text-2xl flex items-center gap-3 shadow-[0_0_15px_rgba(74,222,128,0.3)]">
            정답: {correctCount} / {TARGET_ANSWERS}
          </div>
        </div>
      )}

      {isInvincible && gameState === GameState.PLAYING && (
        <div className="absolute top-32 left-1/2 -translate-x-1/2 z-30 animate-pulse pointer-events-none">
          <div className="bg-yellow-500/80 text-white px-6 py-2 rounded-full font-bold text-lg shadow-[0_0_20px_rgba(234,179,8,0.6)] border-2 border-yellow-200">
             🔥 성령 충만 (무적 모드) 🔥
          </div>
        </div>
      )}

      {gameState === GameState.START && (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-6 text-center text-white backdrop-blur-sm">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-yellow-400 drop-shadow-[0_5px_15px_rgba(251,191,36,0.6)]">
            말씀 런: 유월절 탈출
          </h1>
          <div className="max-w-md bg-white/10 p-8 rounded-3xl border border-white/20 mb-8 text-center">
            <p className="text-xl md:text-2xl mb-4 leading-relaxed">
              10개의 퀴즈를 모두 맞히고 탈출하세요!<br/>
              빨리 맞힐수록 보너스 점수가 큽니다!
            </p>
          </div>
          <button 
            onClick={startGame}
            className="group relative inline-flex items-center justify-center px-10 py-4 font-bold text-white transition-all duration-200 bg-red-600 rounded-full focus:outline-none shadow-lg hover:bg-red-500 active:translate-y-1"
          >
            모험 시작하기
          </button>
        </div>
      )}

      {gameState === GameState.GAMEOVER && (
        <div className="absolute inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-6 text-center text-white">
          <h1 className="text-6xl font-bold mb-4 text-red-500 drop-shadow-lg">게임 종료</h1>
          <p className="text-2xl mb-8">장애물에 부딪혔습니다. 다시 도전해볼까요?</p>
          <div className="bg-white/10 px-8 py-4 rounded-2xl mb-8 border border-white/20">
            <p className="text-xl">최종 점수: <span className="text-yellow-400 font-bold">{Math.floor(score)}</span></p>
          </div>
          <button 
            onClick={startGame}
            className="flex items-center gap-2 bg-white text-black px-8 py-3 rounded-full font-bold hover:bg-gray-200 transition-colors shadow-lg"
          >
            <RefreshCw className="w-5 h-5" /> 다시 도전하기
          </button>
        </div>
      )}

      {gameState === GameState.CLEAR && (
        <div className="absolute inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-6 text-center text-white">
          <Star className="w-24 h-24 text-yellow-400 fill-yellow-400 mb-6 animate-bounce" />
          <h1 className="text-6xl font-bold mb-4 text-yellow-400 drop-shadow-lg">미션 완료!</h1>
          <p className="text-2xl mb-8">모든 말씀을 마음에 새기고 탈출했습니다!</p>
          <div className="bg-white/10 px-8 py-4 rounded-2xl mb-8 border border-white/20">
            <p className="text-xl mb-2">최종 점수: <span className="text-yellow-400 font-bold">{Math.floor(score)}</span></p>
            <p className="text-lg text-green-400">최고 기록: {Math.floor(highScore)}</p>
          </div>
          <button 
            onClick={startGame}
            className="flex items-center gap-2 bg-yellow-400 text-black px-10 py-4 rounded-full font-bold hover:bg-yellow-300 transition-colors shadow-lg"
          >
            <RefreshCw className="w-5 h-5" /> 새로운 여정 시작
          </button>
        </div>
      )}

      {gameState === GameState.QUIZ && currentQuiz && !showResultModal && (
        <div className="absolute inset-0 bg-black/80 z-40 flex items-center justify-center p-4 backdrop-blur-md">
          <div className="bg-slate-800 border-2 border-blue-500 rounded-3xl p-8 max-w-2xl w-full shadow-[0_0_50px_rgba(59,130,246,0.5)]">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <Info className="w-8 h-8 text-blue-400" />
                <h2 className="text-2xl font-bold text-white">말씀 퀴즈</h2>
              </div>
              <div className="flex items-center gap-2 text-yellow-400 animate-pulse">
                <Timer className="w-5 h-5" />
                <span className="font-mono text-lg">보너스 감소 중...</span>
              </div>
            </div>
            <p className="text-xl text-white mb-8 leading-relaxed font-medium">
              {currentQuiz.q}
            </p>
            <div className="grid gap-4">
              {currentQuiz.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuizAnswer(idx)}
                  className="w-full text-left p-5 rounded-2xl bg-slate-700 hover:bg-slate-600 border border-slate-600 hover:border-blue-400 text-white transition-all duration-200 text-lg group"
                >
                  <span className="inline-block w-8 h-8 rounded-full bg-slate-800 text-blue-400 text-center leading-8 mr-4 group-hover:bg-blue-400 group-hover:text-white transition-colors">
                    {idx + 1}
                  </span>
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showResultModal && currentQuiz && (
        <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <div className={`max-w-md w-full rounded-3xl p-8 border-2 shadow-2xl transition-all scale-110 ${
            isCorrect ? 'bg-green-900/40 border-green-500 shadow-green-500/30' : 'bg-red-900/40 border-red-500 shadow-red-500/30'
          }`}>
            <div className="flex flex-col items-center text-center">
              {isCorrect ? (
                <>
                  <CheckCircle className="w-20 h-20 text-green-400 mb-4 animate-bounce" />
                  <h3 className="text-3xl font-bold text-white mb-2">정답입니다!</h3>
                  <div className="text-yellow-400 font-bold text-xl mb-4">
                    +1000 점 {bonusEarned > 0 && `(보너스 +${bonusEarned}!)`}
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle className="w-20 h-20 text-red-400 mb-4" />
                  <h3 className="text-3xl font-bold text-white mb-2">오답입니다...</h3>
                </>
              )}
              
              <div className="my-6 p-4 bg-black/30 rounded-2xl text-lg text-gray-200 italic">
                "{currentQuiz.msg}"
              </div>

              <button
                onClick={closeResultAndResume}
                className={`w-full py-4 rounded-2xl font-bold text-xl transition-all ${
                  isCorrect 
                    ? 'bg-green-500 hover:bg-green-400 text-white' 
                    : 'bg-red-500 hover:bg-red-400 text-white'
                }`}
              >
                {isCorrect ? '계속하기' : '다시 시도'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
