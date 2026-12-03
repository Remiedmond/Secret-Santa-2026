import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GAME_ITEMS = [
  { id: 'aquabike', type: 'good', icon: '/item_aquabike.png', label: 'Aquabike', points: 1 },
  { id: 'copies', type: 'bad', icon: '/item_copies.png', label: 'Copies', points: -2 },
];

const QUIZ_QUESTIONS = [
  {
    question: "L'excuse la plus classique en classe ?",
    options: [
      "Mon chien a mangé mon cahier",
      "J'étais en stage aquabike",
      "Le tableau a buggé",
    ],
    correct: 0,
    quip: "Classique indémodable !",
  },
  {
    question: "Le meilleur combo après l'école ?",
    options: [
      "Corriger 40 dictées d'un coup",
      "Pédaler dans l'eau en musique",
      "Faire l'appel 3 fois de suite",
    ],
    correct: 1,
    quip: "L'eau est bien plus fraîche que la salle des profs !",
  },
  {
    question: "Quelle expression déclenche une alerte rouge ?",
    options: [
      "C'est l'heure de la récré",
      "Merci maîtresse !",
      "Le goûter est prêt",
    ],
    correct: 1,
    quip: "Alerte maximale détectée !",
  },
];

const XMAS_DROPS = [
  { id: 'ball', kind: 'good', icon: '/xmas_ball.png', label: 'Boule', points: 1 },
  { id: 'tree', kind: 'good', icon: '/xmas_tree.png', label: 'Sapin', points: 2 },
  { id: 'bomb', kind: 'bad', emoji: '💣', label: 'Bombe', points: -2 },
];

const GRID_SIZE = 9;
const TARGET_SCORE = 15;
const LANE_CENTERS = [18, 50, 82]; // 3 colonnes (%) pour un contrôle net au pouce

export default function App() {
  // 'mode_select' | 'intro_nathalie' | 'stage1' | 'stage2' | 'stage3' | 'mystery' | 'reveal' | 'others_game' | 'others_end'
  const [screen, setScreen] = useState('mode_select');

  // États Stage 1 (Whack-a-Mole)
  const [score, setScore] = useState(0);
  const [activeHoles, setActiveHoles] = useState(Array(GRID_SIZE).fill(null));
  const [feedback, setFeedback] = useState(null);

  // États Stage 2 (Quiz)
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizToast, setQuizToast] = useState(null);

  // États Stage 3 (Sprint Aquabike)
  const [sprintProgress, setSprintProgress] = useState(0);
  const [sprintTimeLeft, setSprintTimeLeft] = useState(8);

  // États Mode Les Autres (Mini-jeu traîneau de Noël)
  const [othersScore, setOthersScore] = useState(0);
  const [othersTimeLeft, setOthersTimeLeft] = useState(15);
  const [sleighLane, setSleighLane] = useState(1); // 0 = gauche, 1 = centre, 2 = droite
  const [fallingDrops, setFallingDrops] = useState([]);
  const [xmasFlash, setXmasFlash] = useState(null);

  const sleighLaneRef = useRef(sleighLane);
  sleighLaneRef.current = sleighLane;
  const dropIdRef = useRef(0);

  // Boucle Whack-a-Mole pour Stage 1 (Nathalie)
  useEffect(() => {
    if (screen !== 'stage1') return;

    const interval = setInterval(() => {
      const holeIndex = Math.floor(Math.random() * GRID_SIZE);
      const item = GAME_ITEMS[Math.floor(Math.random() * GAME_ITEMS.length)];

      setActiveHoles((prev) => {
        const next = [...prev];
        next[holeIndex] = item;
        return next;
      });

      setTimeout(() => {
        setActiveHoles((prev) => {
          const next = [...prev];
          if (next[holeIndex] === item) next[holeIndex] = null;
          return next;
        });
      }, 1100);
    }, 850);

    return () => clearInterval(interval);
  }, [screen]);

  // Passage automatique du Stage 1 au Stage 2
  useEffect(() => {
    if (screen === 'stage1' && score >= TARGET_SCORE) {
      const timer = setTimeout(() => {
        setActiveHoles(Array(GRID_SIZE).fill(null));
        setQuizIndex(0);
        setQuizToast(null);
        setScreen('stage2');
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [score, screen]);

  // Chrono du Stage 3 (Sprint Aquabike)
  useEffect(() => {
    if (screen !== 'stage3') return;

    const timer = setInterval(() => {
      setSprintTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setSprintProgress(100);
          setTimeout(() => setScreen('mystery'), 450);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [screen]);

  // Victoire immédiate du Stage 3 dès que la jauge atteint 100 %
  useEffect(() => {
    if (screen === 'stage3' && sprintProgress >= 100) {
      const timer = setTimeout(() => setScreen('mystery'), 350);
      return () => clearTimeout(timer);
    }
  }, [sprintProgress, screen]);

  // Boucle Mode Les Autres : apparition des boules, sapins et bombes + chute vers le traîneau
  useEffect(() => {
    if (screen !== 'others_game') return;

    const spawnTimer = setInterval(() => {
      const lane = Math.floor(Math.random() * 3);
      const template = XMAS_DROPS[Math.floor(Math.random() * XMAS_DROPS.length)];
      dropIdRef.current += 1;

      setFallingDrops((prev) => [
        ...prev,
        {
          id: dropIdRef.current,
          lane,
          y: 6,
          ...template,
        },
      ]);
    }, 750);

    const tickTimer = setInterval(() => {
      setFallingDrops((prev) => {
        const remaining = [];
        let deltaScore = 0;
        let lastEvent = null;

        for (const drop of prev) {
          const nextY = drop.y + 11;

          // Zone du traîneau en bas de l'arène
          if (nextY >= 74 && nextY <= 92 && drop.lane === sleighLaneRef.current) {
            deltaScore += drop.points;
            lastEvent = drop.points > 0 ? `+${drop.points}` : `${drop.points}`;
            continue;
          }

          if (nextY < 102) {
            remaining.push({ ...drop, y: nextY });
          }
        }

        if (deltaScore !== 0) {
          setOthersScore((s) => Math.max(0, s + deltaScore));
          setXmasFlash(lastEvent);
          setTimeout(() => setXmasFlash(null), 450);
        }

        return remaining;
      });
    }, 110);

    const countdown = setInterval(() => {
      setOthersTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdown);
          clearInterval(spawnTimer);
          clearInterval(tickTimer);
          setFallingDrops([]);
          setScreen('others_end');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(spawnTimer);
      clearInterval(tickTimer);
      clearInterval(countdown);
    };
  }, [screen]);

  const startNathalieRun = () => {
    setScore(0);
    setActiveHoles(Array(GRID_SIZE).fill(null));
    setQuizIndex(0);
    setQuizToast(null);
    setSprintProgress(0);
    setSprintTimeLeft(8);
    setScreen('stage1');
  };

  const startOthersRun = () => {
    setOthersScore(0);
    setOthersTimeLeft(15);
    setSleighLane(1);
    setFallingDrops([]);
    setXmasFlash(null);
    setScreen('others_game');
  };

  const handleStage1Whack = (index) => {
    const item = activeHoles[index];
    if (!item) return;

    setScore((prev) => Math.max(0, prev + item.points));
    setFeedback({ index, points: item.points });
    setTimeout(() => setFeedback(null), 500);

    setActiveHoles((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handleQuizAnswer = (optionIdx) => {
    const current = QUIZ_QUESTIONS[quizIndex];
    const isCorrect = optionIdx === current.correct;
    setQuizToast(isCorrect ? `BIEN VU ! ${current.quip}` : `PAS LOIN ! ${current.quip}`);

    setTimeout(() => {
      setQuizToast(null);
      if (quizIndex + 1 < QUIZ_QUESTIONS.length) {
        setQuizIndex((prev) => prev + 1);
      } else {
        setSprintProgress(0);
        setSprintTimeLeft(8);
        setScreen('stage3');
      }
    }, 900);
  };

  const handleSprintTap = () => {
    setSprintProgress((prev) => Math.min(100, prev + 10));
  };

  const moveSleigh = (dir) => {
    setSleighLane((prev) => Math.max(0, Math.min(2, prev + dir)));
  };

  const isXmasScreen = screen === 'others_game' || screen === 'others_end';

  const getHeaderInfo = () => {
    if (screen === 'stage1') return { left: 'STAGE 1/3', right: `SCORE: ${score}/${TARGET_SCORE}` };
    if (screen === 'stage2') return { left: 'STAGE 2/3', right: `QUIZ ${quizIndex + 1}/${QUIZ_QUESTIONS.length}` };
    if (screen === 'stage3') return { left: 'STAGE 3/3', right: `${sprintTimeLeft}S • ${sprintProgress}%` };
    if (screen === 'others_game') return { left: 'NOËL 16-BIT', right: `${othersTimeLeft}S • ${othersScore} PTS` };
    if (screen === 'others_end') return { left: 'NOËL 16-BIT', right: `SCORE: ${othersScore}` };
    return { left: 'SECRET SANTA', right: '16-BIT' };
  };

  const headerInfo = getHeaderInfo();

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between p-4 relative overflow-hidden select-none">
      {/* Décor de fond : Noël pour le mode autres, Salle de classe pour le reste */}
      <img
        src={isXmasScreen ? '/background_xmas.jpg' : '/background_classroom.jpg'}
        alt={isXmasScreen ? 'Village de Noël Pixel' : 'Fond Classe'}
        className="absolute inset-0 w-full h-full object-cover pixelated z-0"
      />
      <div className="absolute inset-0 bg-black/45 z-0" />

      {/* Header HUD */}
      <header className="w-full max-w-sm z-10 mt-2">
        <div
          className={`${
            isXmasScreen ? 'bg-red-900/95 border-yellow-300' : 'bg-emerald-900/95 border-white'
          } border-4 p-3 flex justify-between items-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]`}
        >
          <h1 className="text-[10px] text-yellow-300 tracking-wider">★ {headerInfo.left} ★</h1>
          <div className="text-[10px] text-white font-bold">{headerInfo.right}</div>
        </div>
      </header>

      {/* Zone de jeu Mobile First */}
      <main className="w-full max-w-sm z-10 my-auto">
        {/* ÉCRAN 0 : SÉLECTEUR DE MODE */}
        {screen === 'mode_select' && (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900/95 border-4 border-yellow-400 p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-4"
          >
            <h2 className="text-xs text-yellow-300 leading-relaxed">CHOISIS TON JOUEUR</h2>
            <p className="text-[9px] text-gray-300 leading-relaxed">
              Qui a pris le téléphone pour le Secret Santa ?
            </p>

            <button
              onClick={() => setScreen('intro_nathalie')}
              className="w-full py-3.5 px-3 bg-rose-600 hover:bg-rose-500 border-2 border-white text-[10px] text-white font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
            >
              MODE NATHALIE 
            </button>

            <button
              onClick={startOthersRun}
              className="w-full py-3.5 px-3 bg-red-600 hover:bg-red-500 border-2 border-yellow-300 text-[10px] text-yellow-200 font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
            >
              🎄 MODE LES AUTRES (MINI-JEU NOËL)
            </button>
          </motion.div>
        )}

        {/* INTRO MODE NATHALIE */}
        {screen === 'intro_nathalie' && (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900/95 border-4 border-yellow-500 p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-4"
          >
            <h2 className="text-xs text-yellow-400 leading-relaxed">MISSION SECRET SANTA</h2>
            <img src="/sprite_teacher.png" alt="Maîtresse" className="w-28 h-auto pixelated" />
            <p className="text-[9px] leading-relaxed text-gray-200">
              3 étapes t'attendent : Aquabike & Copies, Quiz de la classe, puis Sprint final avant l'indice !
            </p>
            <button
              onClick={startNathalieRun}
              className="w-full py-3 bg-green-600 hover:bg-green-500 border-2 border-white text-xs text-white font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
            >
              [ PRESS START ]
            </button>
            <button
              onClick={() => setScreen('mode_select')}
              className="text-[8px] text-gray-400 underline"
            >
              ← Changer de mode
            </button>
          </motion.div>
        )}

        {/* STAGE 1 : WHACK-A-MOLE */}
        {screen === 'stage1' && (
          <div className="space-y-3">
            <div className="bg-slate-900/90 border-2 border-white px-3 py-2 text-center text-[9px] text-yellow-200">
              Tape sur l'Aquabike (+1), évite les Copies (-2) !
            </div>
            <div className="grid grid-cols-3 gap-3 p-3 bg-amber-950/90 border-4 border-amber-700 rounded-lg shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
              {activeHoles.map((item, index) => (
                <div
                  key={index}
                  onClick={() => handleStage1Whack(index)}
                  className="relative aspect-square bg-amber-900/70 border-4 border-amber-800 rounded flex items-center justify-center overflow-hidden active:bg-amber-800 cursor-pointer"
                >
                  <AnimatePresence>
                    {item && (
                      <motion.img
                        key={item.id}
                        src={item.icon}
                        alt={item.label}
                        initial={{ y: 50, scale: 0.2 }}
                        animate={{ y: 0, scale: 1 }}
                        exit={{ y: 50, scale: 0.2 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                        className="w-4/5 h-auto pixelated pointer-events-none drop-shadow-[2px_2px_0_rgba(0,0,0,1)]"
                      />
                    )}
                  </AnimatePresence>

                  {feedback && feedback.index === index && (
                    <div
                      className={`absolute text-xl font-bold ${
                        feedback.points > 0 ? 'text-yellow-300' : 'text-red-400'
                      } animate-bounce drop-shadow-[2px_2px_0_#000]`}
                    >
                      {feedback.points > 0 ? `+${feedback.points}` : feedback.points}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STAGE 2 : QUIZ */}
        {screen === 'stage2' && (
          <motion.div
            key={quizIndex}
            initial={{ x: 25, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-slate-900/95 border-4 border-cyan-400 p-4 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-3"
          >
            <p className="text-[10px] text-yellow-300 leading-relaxed">
              {QUIZ_QUESTIONS[quizIndex].question}
            </p>

            <div className="space-y-2.5">
              {QUIZ_QUESTIONS[quizIndex].options.map((opt, idx) => (
                <button
                  key={idx}
                  disabled={Boolean(quizToast)}
                  onClick={() => handleQuizAnswer(idx)}
                  className="w-full py-3 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-70 border-2 border-white text-[9px] text-white text-left leading-relaxed shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5"
                >
                  ► {opt}
                </button>
              ))}
            </div>

            {quizToast && (
              <div className="bg-emerald-950 border-2 border-emerald-400 p-2 text-[9px] text-emerald-300 leading-relaxed">
                {quizToast}
              </div>
            )}
          </motion.div>
        )}

        {/* STAGE 3 : SPRINT AQUABIKE */}
        {screen === 'stage3' && (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-sky-950/95 border-4 border-yellow-400 p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-4"
          >
            <h2 className="text-xs text-yellow-300 leading-relaxed">SPRINT AQUABIKE !</h2>
            <p className="text-[9px] text-sky-100 leading-relaxed">
              Pédale à fond avant la fin du chrono pour atteindre 100 % !
            </p>

            <img src="/item_aquabike.png" alt="Aquabike" className="w-24 h-auto pixelated animate-bounce" />

            <div className="w-full h-6 bg-black border-2 border-white p-0.5">
              <div
                className="h-full bg-emerald-400 transition-all duration-100"
                style={{ width: `${sprintProgress}%` }}
              />
            </div>

            <button
              onClick={handleSprintTap}
              className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black border-2 border-white text-xs font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
            >
               PÉDALER ! ({sprintProgress}%)
            </button>
          </motion.div>
        )}

        {/* MESSAGE MYSTÈRE */}
        {screen === 'mystery' && (
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-sky-950/95 border-4 border-sky-400 p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-4"
          >
            <h2 className="text-xs text-yellow-300 leading-relaxed">3 STAGES VALIDÉS !</h2>
            <p className="text-[9px] text-gray-200 leading-relaxed">
              "Tu gères la salle de classe comme le grand bassin. Prête pour le mot de la fin ?"
            </p>
            <button
              onClick={() => setScreen('reveal')}
              className="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-black border-2 border-white text-xs font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
            >
              DÉCOUVRIR L'INDICE ►
            </button>
          </motion.div>
        )}

        {/* RÉVÉLATION FINALE */}
        {screen === 'reveal' && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-red-950/95 border-4 border-yellow-400 p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-4"
          >
            <img src="/mug_revelation.png" alt="Merci Maîtresse" className="w-64 h-auto pixelated" />


            <div className="border-t-2 border-dashed border-gray-600 w-full pt-3">
              <p className="text-[8px] text-emerald-400 mb-1">TON SECRET SANTA EST :</p>
              <p className="text-lg text-white font-bold tracking-wider">⭐ REMI ⭐</p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={startNathalieRun}
                className="py-1.5 px-3 bg-slate-800 border border-white text-[8px] text-gray-300"
              >
                Rejouer ↺
              </button>
              <button
                onClick={() => setScreen('mode_select')}
                className="py-1.5 px-3 bg-slate-800 border border-white text-[8px] text-gray-300"
              >
                Accueil
              </button>
            </div>
          </motion.div>
        )}

        {/* MODE LES AUTRES : MINI-JEU NOËL BROS (TRAÎNEAU + BOULES & SAPINS) */}
        {screen === 'others_game' && (
          <div className="space-y-3">
            <div className="bg-red-950/90 border-2 border-yellow-300 px-3 py-2 text-center text-[8px] text-yellow-100 leading-relaxed">
              Boule (+1) & Sapin (+2) dans le traîneau ! Évite 💣 (-2)
            </div>

            {/* Arène verticale style Mario Bros / Noël */}
            <div className="relative h-72 w-full bg-slate-950/65 border-4 border-yellow-400 rounded-lg overflow-hidden shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
              {/* Repères de voies */}
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/15" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/15" />

              {xmasFlash && (
                <div
                  className={`absolute top-2 right-2 z-20 text-sm font-bold ${
                    xmasFlash.startsWith('+') ? 'text-yellow-300' : 'text-red-400'
                  } drop-shadow-[2px_2px_0_#000]`}
                >
                  {xmasFlash}
                </div>
              )}

              {/* Objets qui tombent */}
              {fallingDrops.map((drop) => (
                <div
                  key={drop.id}
                  style={{
                    left: `${LANE_CENTERS[drop.lane]}%`,
                    top: `${drop.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute z-10 pointer-events-none"
                >
                  {drop.icon ? (
                    <img
                      src={drop.icon}
                      alt={drop.label}
                      className="w-11 h-11 object-contain pixelated drop-shadow-[2px_2px_0_#000]"
                    />
                  ) : (
                    <span className="text-2xl drop-shadow-[2px_2px_0_#000]">{drop.emoji}</span>
                  )}
                </div>
              ))}

              {/* Traîneau contrôlé par le joueur */}
              <img
                src="/xmas_sleigh.png"
                alt="Traîneau de Noël"
                style={{
                  left: `${LANE_CENTERS[sleighLane]}%`,
                  top: '83%',
                  transform: 'translate(-50%, -50%)',
                }}
                className="w-16 h-auto pixelated z-10 transition-all duration-100 drop-shadow-[2px_2px_0_#000] absolute"
              />
            </div>

            {/* Commandes tactiles Gauche / Droite */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => moveSleigh(-1)}
                className="py-3.5 bg-red-600 hover:bg-red-500 active:translate-y-0.5 border-2 border-white text-xs text-yellow-200 font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              >
                ◄ GAUCHE
              </button>
              <button
                onClick={() => moveSleigh(1)}
                className="py-3.5 bg-emerald-600 hover:bg-emerald-500 active:translate-y-0.5 border-2 border-white text-xs text-yellow-200 font-bold shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              >
                DROITE ►
              </button>
            </div>
          </div>
        )}

        {/* MODE LES AUTRES : FIN SANS SPOIL */}
        {screen === 'others_end' && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-red-950/95 border-4 border-yellow-400 p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-4"
          >
            <h2 className="text-xs text-yellow-300">TOURNÉE DE NOËL TERMINÉE !</h2>
            <p className="text-sm text-white font-bold">SCORE : {othersScore} PTS</p>
            <p className="text-[9px] text-amber-100 leading-relaxed">
              Chut ! On ne gâche pas l'énigme de la maîtresse, chacun son tour pour découvrir le Secret Santa !
            </p>
            <div className="w-full space-y-2">
              <button
                onClick={startOthersRun}
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 border-2 border-white text-[10px] text-white font-bold"
              >
                RETENTER LE RECORD ↺
              </button>
              <button
                onClick={() => setScreen('mode_select')}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 border-2 border-white text-[9px] text-gray-200"
              >
                RETOUR À L'ACCUEIL
              </button>
            </div>
          </motion.div>
        )}
      </main>

      <footer className="text-[8px] text-gray-300 z-10 text-center">
         Secret Santa 2026. Made with ❤️<br></br> Tous droits réservés.
      </footer>

      <style>{`
        .pixelated {
          image-rendering: pixelated;
          image-rendering: crisp-edges;
        }
      `}</style>
    </div>
  );
}
