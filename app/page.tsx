"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import photoPaths from "./photo-manifest.json";

const ARROW_LENGTH = 118;
const blossomColors = ["#e9518a", "#ed7ca2", "#f39ab1", "#d9447a", "#f4b6c4", "#efc465"];
const romanticQuotes = [
  "In every lifetime, I would still find my way to you.",
  "Your smile makes every ordinary moment feel golden.",
  "Home is wherever I get to be beside you.",
  "I keep finding new reasons to fall for you.",
  "With you, even the quiet moments become my favorites.",
  "You are my once-in-a-lifetime kind of love.",
];
const startingTargets = [
  { id: "one", x: 0.49, y: 0.25, color: "#e94d82" },
  { id: "two", x: 0.72, y: 0.27, color: "#f07198" },
  { id: "three", x: 0.57, y: 0.43, color: "#d83d73" },
  { id: "four", x: 0.82, y: 0.45, color: "#ed6090" },
];

const blossoms = (() => {
  const points: Array<{ x: number; y: number; size: number; delay: number; color: string }> = [];

  for (let row = 0, y = 0.72; y >= -0.84; row += 1, y -= 0.17) {
    for (let column = 0, x = -1; x <= 1; column += 1, x += 0.15) {
      const insideHeart = (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
      const seed = (row * 67 + column * 31) % 100;
      if (!insideHeart || seed < 23) continue;

      points.push({
        x: 280 + x * 132,
        y: 158 - y * 126,
        size: 0.95 + (seed % 60) / 100,
        delay: 0.55 + ((row * 11 + column * 7) % 30) / 10,
        color: blossomColors[seed % blossomColors.length],
      });
    }
  }

  return points;
})();

const treeBranches = [
  { d: "M280 510 C277 430 296 350 284 270", width: 10, delay: 0 },
  { d: "M285 355 C247 320 210 278 161 246 C140 226 132 195 130 158", width: 7, delay: 0.25 },
  { d: "M163 247 C127 255 101 242 78 222", width: 4, delay: 0.65 },
  { d: "M210 296 C214 256 205 218 184 190 C166 164 161 131 163 99", width: 5, delay: 0.72 },
  { d: "M184 192 C205 165 214 134 208 103", width: 3.5, delay: 0.92 },
  { d: "M285 282 C246 239 231 192 228 145 C203 119 193 87 195 59", width: 6, delay: 0.82 },
  { d: "M228 147 C251 123 264 95 259 63", width: 4, delay: 1.08 },
  { d: "M284 270 C325 228 337 184 341 145 C323 116 319 84 327 57", width: 6, delay: 0.96 },
  { d: "M341 146 C371 127 389 101 394 76", width: 4, delay: 1.2 },
  { d: "M341 146 C366 117 371 89 365 62", width: 3, delay: 1.38 },
  { d: "M284 355 C327 322 370 280 413 245 C435 224 444 196 443 165", width: 7, delay: 0.4 },
  { d: "M413 246 C449 252 476 239 496 219", width: 4, delay: 0.78 },
  { d: "M357 300 C356 256 379 220 397 190 C411 160 420 131 415 104", width: 5, delay: 1.02 },
  { d: "M397 190 C374 162 370 130 378 103", width: 3.5, delay: 1.24 },
];

type TargetMode = "four-hearts" | "moving-heart";
type GameStatus = "playing" | "failed" | "won";

function HeartIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M50 89 14.8 53.1C-5 31.7 12.6 8.2 32.2 12.5 42 14.6 47 21.3 50 27c3-5.7 8-12.4 17.8-14.5 19.6-4.3 37.2 19.2 17.4 40.6Z"
        fill={color}
      />
      <ellipse cx="34" cy="28" rx="8" ry="6" fill="#fff" opacity="0.62" transform="rotate(-28 34 28)" />
    </svg>
  );
}

function HeartGame({ onComplete, onRetry }: { onComplete: () => void; onRetry: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const flightHandled = useRef(false);
  const pendingHit = useRef<string | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [aimAngle, setAimAngle] = useState(-42);
  const [flight, setFlight] = useState({ x: 0, y: 0 });
  const [flightDuration, setFlightDuration] = useState(0.55);
  const [isFlying, setIsFlying] = useState(false);
  const [targetMode, setTargetMode] = useState<TargetMode>("four-hearts");
  const [hearts, setHearts] = useState(startingTargets);
  const [arrowsRemaining, setArrowsRemaining] = useState(6);
  const [gameStatus, setGameStatus] = useState<GameStatus>("playing");
  const [message, setMessage] = useState("Drag the arrow to aim, then release to shoot");
  const [isMovingHeartHit, setIsMovingHeartHit] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const startAim = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (gameStatus !== "playing" || isFlying || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    isDragging.current = true;
  };

  const moveAim = (event: React.PointerEvent<HTMLButtonElement>) => {
    const stage = stageRef.current;
    if (!isDragging.current || !stage || isFlying) return;
    const rect = stage.getBoundingClientRect();
    const originX = rect.left + stageSize.width * 0.24;
    const originY = rect.top + stageSize.height * 0.73 + 12;
    const angle = (Math.atan2(event.clientY - originY, event.clientX - originX) * 180) / Math.PI;
    setAimAngle(Math.max(-88, Math.min(78, angle)));
  };

  const shoot = () => {
    isDragging.current = false;
    const stage = stageRef.current;
    if (!stage || gameStatus !== "playing" || isFlying || stageSize.width === 0) return;

    const stageRect = stage.getBoundingClientRect();
    const radians = (aimAngle * Math.PI) / 180;
    const directionX = Math.cos(radians);
    const directionY = Math.sin(radians);
    const originX = stageSize.width * 0.24;
    const originY = stageSize.height * 0.73 + 12;
    const targets = Array.from(stage.querySelectorAll<HTMLElement>("[data-heart-id]"));
    const hit = targets
      .map((target) => {
        const rect = target.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - stageRect.left - originX;
        const dy = rect.top + rect.height / 2 - stageRect.top - originY;
        const distanceAlongArrow = dx * directionX + dy * directionY;
        const distanceFromArrow = Math.abs(dx * directionY - dy * directionX);
        return {
          id: target.dataset.heartId ?? "",
          distanceAlongArrow,
          distanceFromArrow,
          radius: Math.max(rect.width, rect.height) * 0.56,
        };
      })
      .filter((target) => target.distanceAlongArrow > 0 && target.distanceFromArrow <= target.radius)
      .sort((first, second) => first.distanceAlongArrow - second.distanceAlongArrow)[0];

    const travelDistance = hit?.distanceAlongArrow ?? Math.hypot(stageSize.width, stageSize.height) * 1.15;
    setFlight({
      x: directionX * travelDistance - ARROW_LENGTH * directionX,
      y: directionY * travelDistance - ARROW_LENGTH * directionY,
    });
    setFlightDuration(0.42 + Math.min(0.48, (travelDistance / Math.max(stageSize.width, stageSize.height)) * 0.28));
    pendingHit.current = hit?.id || null;
    flightHandled.current = false;
    setIsFlying(true);
    setMessage("Your arrow is on its way");
  };

  const finishShot = () => {
    if (!isFlying || flightHandled.current) return;
    flightHandled.current = true;
    const hitId = pendingHit.current;
    pendingHit.current = null;
    setIsFlying(false);
    setFlight({ x: 0, y: 0 });
    const arrowsAfterShot = arrowsRemaining - 1;
    setArrowsRemaining(arrowsAfterShot);

    if (hitId) {
      setMessage("A lovely hit!");
      if (targetMode === "four-hearts") {
        const nextHearts = hearts.filter((heart) => heart.id !== hitId);
        setHearts(nextHearts);
        if (nextHearts.length === 0) {
          setTargetMode("moving-heart");
          setArrowsRemaining(3);
          setMessage("Now hit the moving heart");
        } else if (arrowsAfterShot === 0) {
          setGameStatus("failed");
          setMessage("Out of arrows. Give it another try?");
        }
      } else {
        setGameStatus("won");
        setIsMovingHeartHit(true);
        setMessage("Every heart, found");
        window.setTimeout(onComplete, 720);
      }
      return;
    }

    if (arrowsAfterShot === 0) {
      setGameStatus("failed");
      setMessage("Out of arrows. Give it another try?");
    } else {
      setMessage("Missed. Adjust your aim and try again");
    }
  };

  return (
    <motion.main className="heart-game" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="game-scene" ref={stageRef}>
        <header className="game-hud">
          <p className="game-note">a little something, for you</p>
          <h1>{targetMode === "four-hearts" ? "Find the four hearts" : "One last heart"}</h1>
          <div className="game-progress">
            <span>{targetMode === "four-hearts" ? `${hearts.length} hearts left` : "moving target"}</span>
            <span>{arrowsRemaining} arrows left</span>
          </div>
          <div className="arrow-lives" aria-label={`${arrowsRemaining} arrows remaining`}>
            {Array.from({ length: targetMode === "four-hearts" ? 6 : 3 }, (_, index) => (
              <span className={`arrow-life${index >= arrowsRemaining ? " arrow-life-used" : ""}`} key={index} />
            ))}
          </div>
        </header>

        <AnimatePresence>
          {targetMode === "four-hearts" && hearts.map((heart, index) => (
            <motion.div
              className="target-heart-position"
              key={heart.id}
              style={{ left: `${heart.x * 100}%`, top: `${heart.y * 100}%` }}
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.7, y: -24 }}
              transition={{ duration: 0.38, delay: index * 0.12 }}
            >
              <motion.div
                className="target-heart-motion"
                data-heart-id={heart.id}
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 2.4 + index * 0.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <HeartIcon color={heart.color} />
              </motion.div>
            </motion.div>
          ))}
          {targetMode === "moving-heart" && (
            <div className="target-heart-position moving-heart-position" style={{ left: "70%", top: "34%" }}>
              <motion.div
                className="target-heart-motion"
                data-heart-id="moving"
                animate={
                  isMovingHeartHit
                    ? { opacity: 0, scale: 0.4, y: stageSize.height * 0.58, rotate: 135 }
                    : { x: [0, Math.min(115, stageSize.width * 0.16), 0, -Math.min(115, stageSize.width * 0.16), 0], y: [0, -12, 0, 10, 0] }
                }
                transition={isMovingHeartHit ? { duration: 0.55 } : { duration: 3.1, repeat: Infinity, ease: "easeInOut" }}
              >
                <HeartIcon color="#eb4c84" />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <svg className="bow-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 25 61 Q 14 73 25 85" className="bow-curve" />
          <path d="M 25 61 L 28 73 L 25 85" className="bow-string" />
        </svg>
        <div className="aim-guide" aria-hidden="true" style={{ transform: `rotate(${aimAngle}deg)` }} />

        <motion.button
          className="game-arrow"
          type="button"
          aria-label="Drag to aim the arrow; release to shoot. Use left and right arrow keys to aim."
          disabled={isFlying || gameStatus !== "playing"}
          onPointerDown={startAim}
          onPointerMove={moveAim}
          onPointerUp={shoot}
          onPointerCancel={() => { isDragging.current = false; }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              setAimAngle((angle) => Math.max(-88, Math.min(78, angle + (event.key === "ArrowLeft" ? -4 : 4))));
            } else if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              shoot();
            }
          }}
          animate={{ x: isFlying ? flight.x : 0, y: isFlying ? flight.y : 0, rotate: aimAngle }}
          transition={isFlying
            ? { x: { duration: flightDuration, ease: "easeIn" }, y: { duration: flightDuration, ease: "easeIn" } }
            : { x: { type: "spring", stiffness: 360, damping: 30 }, y: { type: "spring", stiffness: 360, damping: 30 }, rotate: { type: "spring", stiffness: 250, damping: 24 } }}
          onAnimationComplete={finishShot}
        >
          <span className="arrow-shaft" />
          <span className="arrow-head" />
          <span className="arrow-feather arrow-feather-top" />
          <span className="arrow-feather arrow-feather-bottom" />
        </motion.button>

        <p className="game-prompt" aria-live="polite">{message}</p>
        {gameStatus === "failed" && (
          <div className="game-over" role="alert">
            <p>So close, love!</p>
            <button type="button" onClick={onRetry}>Try again</button>
          </div>
        )}
      </div>
    </motion.main>
  );
}

function HeartPhotoGallery({ reducedMotion }: { reducedMotion: boolean }) {
  const [openedHearts, setOpenedHearts] = useState<number[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);
  const [burstingHeart, setBurstingHeart] = useState<number | null>(null);
  const photos = photoPaths.slice(0, 6);

  const finishBurst = (index: number) => {
    if (burstingHeart !== index) return;
    setOpenedHearts((opened) => opened.includes(index) ? opened : [...opened, index]);
    setSelectedPhoto(index);
    setBurstingHeart(null);
  };

  return (
    <section className="heart-photo-gallery" aria-label="Birthday photo memories">
      <header className="gallery-heading">
        <p>ALL MY HEART, FOR YOU</p>
        <h2>Little pieces of us</h2>
      </header>

      {photos.length > 0 ? (
        <>
          <div className="memory-heart-grid">
            {photos.map((photo, index) => {
              const isOpened = openedHearts.includes(index);
              const isBursting = burstingHeart === index;

              return (
                <motion.button
                  className={`memory-heart${isOpened ? " memory-heart-opened" : ""}`}
                  key={photo}
                  type="button"
                  aria-label={`Open photo memory ${index + 1}`}
                  disabled={burstingHeart !== null}
                  onClick={() => {
                    if (isOpened) {
                      setSelectedPhoto(index);
                      return;
                    }
                    setBurstingHeart(index);
                  }}
                  animate={isBursting
                    ? { scale: [1, 1.28, 1.65, 0], rotate: [0, -8, 13, -16], opacity: [1, 1, 0.8, 0] }
                    : { scale: isOpened ? 0.58 : 1, opacity: isOpened ? 0.26 : 1 }}
                  whileHover={!isOpened ? { y: -7, scale: 1.08 } : undefined}
                  whileTap={!isOpened ? { scale: 0.92 } : undefined}
                  transition={{ duration: reducedMotion ? 0.01 : 0.58, ease: "easeOut" }}
                  onAnimationComplete={() => finishBurst(index)}
                >
                  {isOpened ? <span className="memory-heart-open-mark" aria-hidden="true" /> : <HeartIcon color={blossomColors[index % blossomColors.length]} />}
                  <span className="memory-heart-number">{String(index + 1).padStart(2, "0")}</span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {selectedPhoto !== null && photos[selectedPhoto] && (
              <motion.figure
                className="memory-reveal"
                key={photos[selectedPhoto]}
                initial={{ opacity: 0, y: 22, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.97 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.48 }}
              >
                <div className="memory-reveal-image-wrap">
                  <Image
                    src={photos[selectedPhoto]}
                    alt={`Birthday photo memory ${selectedPhoto + 1}`}
                    fill
                    sizes="(max-width: 600px) 78vw, 330px"
                    className={`memory-reveal-image${selectedPhoto === 0 ? " memory-reveal-image-first" : ""}`}
                    priority={selectedPhoto === 0}
                  />
                </div>
                <figcaption className="memory-quote">&ldquo;{romanticQuotes[selectedPhoto % romanticQuotes.length]}&rdquo;</figcaption>
              </motion.figure>
            )}
          </AnimatePresence>
        </>
      ) : (
        <p className="gallery-empty">Add portrait photos to the public folder to fill these hearts.</p>
      )}
    </section>
  );
}

function BirthdayGarden({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <motion.main
      className="birthday-garden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.65 }}
    >
      <div className="falling-hearts" aria-hidden="true">
        {Array.from({ length: 13 }, (_, index) => (
          <motion.svg
            className="falling-heart"
            key={index}
            viewBox="0 0 24 24"
            style={{ left: `${18 + ((index * 29) % 76)}%`, top: `${-12 - ((index * 17) % 45)}%`, color: blossomColors[index % blossomColors.length] }}
            initial={{ opacity: 0, y: -12, rotate: index % 2 ? -25 : 25 }}
            animate={reducedMotion ? { opacity: 0.4 } : { opacity: [0, 0.9, 0], y: [0, 360 + (index % 4) * 55], rotate: [0, 120, 245] }}
            transition={reducedMotion
              ? { duration: 0.01 }
              : { duration: 4.4 + (index % 3) * 0.8, delay: 2 + index * 0.42, repeat: Infinity, ease: "linear" }}
          >
            <path d="M12 21S1.6 14.5 1.6 7.8a5.2 5.2 0 0 1 9.3-3.2l1.1 1.3 1.1-1.3a5.2 5.2 0 0 1 9.3 3.2C22.4 14.5 12 21 12 21Z" fill="currentColor" />
          </motion.svg>
        ))}
      </div>

      <svg className="tree-art" viewBox="0 0 560 520" role="img" aria-label="A tree blooming with pink heart-shaped flowers">
        <g className="tree-branches">
          {treeBranches.map((branch, index) => (
            <motion.path
              key={branch.d}
              d={branch.d}
              strokeWidth={branch.width}
              initial={{ pathLength: 0, opacity: 0.55 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.95, delay: reducedMotion ? 0 : branch.delay, ease: "easeOut" }}
              className={index === 0 ? "tree-trunk" : "tree-branch"}
            />
          ))}
        </g>
        <g className="blossom-canopy">
          {blossoms.map((flower) => (
            <g key={`${flower.x}-${flower.y}`} transform={`translate(${flower.x} ${flower.y})`}>
              <motion.g
                initial={{ opacity: 0, scale: 0.15 }}
                animate={{ opacity: 1, scale: flower.size }}
                transition={{ duration: reducedMotion ? 0.01 : 0.48, delay: reducedMotion ? 0 : flower.delay, type: "spring", stiffness: 190, damping: 12 }}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              >
                <path
                  d="M0 7 C-2 5 -8.5 0.5 -8.5 -4 C-8.5 -10 -2 -12 0 -7 C2 -12 8.5 -10 8.5 -4 C8.5 0.5 2 5 0 7Z"
                  fill={flower.color}
                />
                <ellipse cx="-2" cy="-5.2" rx="1.5" ry="2" fill="#fff7f0" opacity="0.58" />
              </motion.g>
            </g>
          ))}
        </g>
      </svg>

      <div className="garden-layout">
        <motion.header
          className="garden-title"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.8, delay: reducedMotion ? 0 : 0.8 }}
        >
          <p>... make it count</p>
          <h1>Happy Birthday</h1>
          <span>here&apos;s to a year that blooms</span>
        </motion.header>
        <HeartPhotoGallery reducedMotion={reducedMotion} />
      </div>
    </motion.main>
  );
}

type PagePhase = "game" | "title" | "garden";

export default function Home() {
  const [phase, setPhase] = useState<PagePhase>("game");
  const [gameVersion, setGameVersion] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (phase !== "title") return;
    const timer = window.setTimeout(() => setPhase("garden"), prefersReducedMotion ? 600 : 2100);
    return () => window.clearTimeout(timer);
  }, [phase, prefersReducedMotion]);

  return (
    <AnimatePresence mode="wait">
      {phase === "game" && (
        <HeartGame
          key={`game-${gameVersion}`}
          onComplete={() => setPhase("title")}
          onRetry={() => setGameVersion((version) => version + 1)}
        />
      )}
      {phase === "title" && (
        <motion.main
          className="birthday-title-screen"
          key="title"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.45 }}
        >
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            JUST FOR YOU
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.42, duration: 0.7 }}>
            Happy<br />Birthday
          </motion.h1>
        </motion.main>
      )}
      {phase === "garden" && <BirthdayGarden key="garden" reducedMotion={Boolean(prefersReducedMotion)} />}
    </AnimatePresence>
  );
}