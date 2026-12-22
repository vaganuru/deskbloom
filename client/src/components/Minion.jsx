import { useId } from 'react'
import { t } from '../lib/i18n.js'

// Pip, the green apple buddy. One original SVG character that grows through 6 stages.
// Shapes are flat with one shadow side; the light comes from the top left.
const INK = '#16261d'
const SKIN = '#7cc84f'
const SKIN_SHADE = '#5aa83a'
const STALK = '#4e9a45'
const WOOD = '#6d4a30'
const SOIL = '#805a3e'
const EVERGREEN = { light: '#2f8a5a', dark: '#1f6b45' }
const FRESH = { light: '#8fd36a', dark: '#5aa83a' }

// Up to this size (the desktop corner, the orchard) Pip is drawn larger and without the soil.
const SMALL_SIZE = 110

const mirror = (x) => `translate(${2 * x} 0) scale(-1 1)`

// Pip's faces: happy, calm, rest (eyes closed), proud, surprised and sleepy.
// Open eyes blink every few seconds (see .minion-eyes in styles.css).
function Eyes({ cx, cy, scale: k, mood }) {
  const eyes = [cx - 12.5 * k, cx + 12.5 * k]
  const ink = { stroke: INK, strokeWidth: 2.6 * k, fill: 'none', strokeLinecap: 'round' }
  if (mood === 'rest') {
    return (
      <g className="minion-eyes--closed" {...ink}>
        {eyes.map((x) => <path key={x} d={`M${x - 4.5 * k} ${cy} q${4.5 * k} ${4.5 * k} ${9 * k} 0`} />)}
      </g>
    )
  }
  if (mood === 'proud') {
    return (
      <g className="minion-eyes--proud" {...ink}>
        {eyes.map((x) => <path key={x} d={`M${x - 4.5 * k} ${cy + 2 * k} q${4.5 * k} ${-7 * k} ${9 * k} 0`} />)}
      </g>
    )
  }
  if (mood === 'sleepy') {
    return (
      <g className="minion-eyes--sleepy" fill={INK}>
        {eyes.map((x) => <path key={x} d={`M${x - 4.8 * k} ${cy} h${9.6 * k} a${4.8 * k} ${4.6 * k} 0 0 1 ${-9.6 * k} 0z`} />)}
      </g>
    )
  }
  const open = (mood === 'surprised' ? 1.2 : 1) * k
  return (
    <g className="minion-eyes">
      {eyes.map((x) => <ellipse key={x} cx={x} cy={cy} rx={4.1 * open} ry={5.2 * open} fill={INK} />)}
      {eyes.map((x) => <circle key={x} cx={x + 1.3 * k} cy={cy - 1.9 * k} r={1.5 * k} fill="#fff" />)}
    </g>
  )
}

function Mouth({ cx, cy, scale: k, mood }) {
  const ink = { stroke: INK, strokeWidth: 2.6 * k, fill: 'none', strokeLinecap: 'round' }
  if (mood === 'calm' || mood === 'rest' || mood === 'sleepy') {
    return <path className="minion-mouth--small" d={`M${cx - 4 * k} ${cy + 9 * k} q${4 * k} ${1.6 * k} ${8 * k} 0`} {...ink} />
  }
  if (mood === 'surprised') {
    return <ellipse className="minion-mouth--o" cx={cx} cy={cy + 10 * k} rx={3 * k} ry={3.8 * k} fill={INK} />
  }
  if (mood === 'proud') {
    return <path className="minion-mouth--grin" d={`M${cx - 7 * k} ${cy + 6 * k} h${14 * k} a${7 * k} ${8 * k} 0 0 1 ${-14 * k} 0z`} fill={INK} />
  }
  return <path d={`M${cx - 5.5 * k} ${cy + 7 * k} q${5.5 * k} ${6.5 * k} ${11 * k} 0`} {...ink} />
}

function Face({ cx, cy, scale = 1, mood = 'happy' }) {
  return (
    <g className="minion-face" data-mood={mood}>
      <Eyes cx={cx} cy={cy} scale={scale} mood={mood} />
      {[-19.5, 19.5].map((dx) => (
        <ellipse key={dx} cx={cx + dx * scale} cy={cy + 8 * scale} rx={4.4 * scale} ry={2.8 * scale} fill="#ff9d9d" opacity="0.8" />
      ))}
      <Mouth cx={cx} cy={cy} scale={scale} mood={mood} />
    </g>
  )
}

function Leaf({ x, y, size = 1, turn = 0, color = EVERGREEN }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d="M0 0 C5 -13 21 -17 34 -8 C27 6 11 10 0 0z" fill={color.dark} />
      <path d="M0 0 C5 -13 21 -17 34 -8 Q16 -6 0 0z" fill={color.light} />
    </g>
  )
}

function Stem({ d, width, color }) {
  return <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" />
}

// The outline of an apple with its middle at x, y and radius r.
function appleShape(x, y, r) {
  const at = (dx, dy) => `${x + dx * r} ${y + dy * r}`
  return `M${at(0, -0.74)}
    C${at(0.25, -1.02)} ${at(1.1, -1.02)} ${at(1.07, -0.12)}
    C${at(1.04, 0.6)} ${at(0.6, 1)} ${at(0.3, 0.98)}
    C${at(0.15, 0.97)} ${at(0.1, 0.9)} ${at(0, 0.9)}
    C${at(-0.1, 0.9)} ${at(-0.15, 0.97)} ${at(-0.3, 0.98)}
    C${at(-0.6, 1)} ${at(-1.04, 0.6)} ${at(-1.07, -0.12)}
    C${at(-1.1, -1.02)} ${at(-0.25, -1.02)} ${at(0, -0.74)}z`
}

function Blossom({ x, y }) {
  return (
    <g className="pip-blossom" transform={`translate(${x} ${y}) scale(1.15)`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cy="-7.5" rx="5.6" ry="7.5" fill="#f9c6d0" stroke="#eda5b5" strokeWidth="0.8" transform={`rotate(${a})`} />
      ))}
      <circle r="4" fill="#f2b93b" />
    </g>
  )
}

function Crown({ x, y }) {
  return (
    <g className="pip-crown" transform={`translate(${x} ${y}) rotate(-10)`} fill="#f2b93b">
      <path d="M-20 0 L-23 -19 L-10 -10 L0 -25 L10 -10 L23 -19 L20 0 Q0 5 -20 0z" stroke="#f2b93b" strokeWidth="3" strokeLinejoin="round" />
      <path d="M-20 0 Q0 5 20 0 L20.7 -5 Q0 0 -20.7 -5z" fill="#d6962a" />
      <circle cx="-23" cy="-20" r="3" />
      <circle cy="-26" r="3.4" />
      <circle cx="23" cy="-20" r="3" />
    </g>
  )
}

// Pip as an apple, standing on the ground line. Each stage adds one thing to the one before.
function Apple({ size: r, ground, mood, twoLeaves, blossom, arms, crown }) {
  const clip = useId()
  const cx = 100
  const cy = ground - r * 0.95 - (arms ? 3 : 0)
  const top = cy - r * 0.74
  const shape = appleShape(cx, cy, r)
  return (
    <g>
      {arms && (
        <>
          <g fill="#3f8a34">
            <ellipse cx={cx - r * 0.36} cy={ground - 1} rx="10" ry="5.5" />
            <ellipse cx={cx + r * 0.36} cy={ground - 1} rx="10" ry="5.5" />
          </g>
          <g className="minion-arms">
            <Stem d={`M${cx - r * 0.98} ${cy + 6} q-14 -3 -17 -18`} width={6.5} color={SKIN_SHADE} />
            <Stem d={`M${cx + r * 0.98} ${cy + 6} q14 -3 17 -18`} width={6.5} color="#4e9a35" />
          </g>
        </>
      )}
      <Stem d={`M${cx} ${top + 3} q0 ${-r * 0.22} ${r * 0.1} ${-r * 0.4}`} width={5} color={WOOD} />
      <clipPath id={clip}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill={SKIN_SHADE} />
      <g clipPath={`url(#${clip})`}>
        <path d={appleShape(cx - r * 0.15, cy - r * 0.1, r * 1.02)} fill={SKIN} />
        <ellipse
          cx={cx - r * 0.6}
          cy={cy - r * 0.5}
          rx={r * 0.13}
          ry={r * 0.24}
          fill="#fff"
          opacity="0.38"
          transform={`rotate(28 ${cx - r * 0.6} ${cy - r * 0.5})`}
        />
      </g>
      <Leaf x={cx + 1} y={top - r * 0.1} size={r / 42} turn={crown ? 4 : -12} />
      {twoLeaves && (
        <g transform={mirror(cx)}>
          <Leaf x={cx} y={top - r * 0.1} size={r / 50} turn={-14} />
        </g>
      )}
      {blossom && <Blossom x={cx - 14} y={top - 3} />}
      {crown && <Crown x={cx - 12} y={top - 5} />}
      <Face cx={cx} cy={cy + r * 0.12} scale={r / 41} mood={mood} />
    </g>
  )
}

// The little mound of soil Pip grows on.
function Soil() {
  return (
    <g className="pip-soil">
      <ellipse cx="100" cy="183" rx="62" ry="6" fill={INK} opacity="0.1" />
      <path d="M44 182 C52 166 76 162 100 162 S148 166 156 182 Q100 189 44 182z" fill={SOIL} />
      <path d="M52 174 C64 165 82 162 100 162 S136 165 148 174 Q100 168 52 174z" fill="#9b7152" />
    </g>
  )
}

// A brown apple pip with Pip's face, half in the soil.
function Seed({ cy, small, mood }) {
  const clip = useId()
  const shape = `M100 ${cy - 30} C112 ${cy - 18} 124 ${cy - 4} 124 ${cy + 8} A24 20 0 0 1 76 ${cy + 8} C76 ${cy - 4} 88 ${cy - 18} 100 ${cy - 30}z`
  return (
    <g className="pip-seed">
      {small && <ellipse cx="100" cy="184" rx="40" ry="6" fill={SOIL} />}
      <clipPath id={clip}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill="#a9683a" />
      <g clipPath={`url(#${clip})`}>
        <path d={shape} fill="#c98850" transform="translate(-5 -3)" />
      </g>
      <Face cx={100} cy={cy + 3} scale={0.72} mood={mood} />
      {!small && <path d="M70 168 Q100 160 130 168 Q124 176 100 176 T70 168z" fill={SOIL} />}
    </g>
  )
}

const seedY = (small) => (small ? 162 : 146)
const groundY = (small) => (small ? 184 : 170)

const STAGE_ART = {
  seed: ({ mood = 'calm', small }) => {
    const y = seedY(small)
    return (
      <g>
        <Stem d={`M100 ${y - 28} q0 -7 4 -12`} width={4} color={STALK} />
        <Leaf x={103} y={y - 38} size={0.5} turn={-10} color={FRESH} />
        <Seed cy={y} small={small} mood={mood} />
      </g>
    )
  },
  sprout: ({ mood, small }) => {
    const y = seedY(small)
    return (
      <g>
        <Stem d={`M100 ${y - 26} Q97 ${y - 42} 101 ${y - 56}`} width={5} color={STALK} />
        <Leaf x={101} y={y - 52} size={1.15} turn={-14} color={FRESH} />
        <g transform={mirror(101)}>
          <Leaf x={101} y={y - 44} size={0.95} turn={-8} color={FRESH} />
        </g>
        <Seed cy={y} small={small} mood={mood} />
      </g>
    )
  },
  sapling: ({ mood, small }) => <Apple size={29} ground={groundY(small)} mood={mood} twoLeaves />,
  blossom: ({ mood, small }) => <Apple size={36} ground={groundY(small)} mood={mood} blossom />,
  baby_apple: ({ mood, small }) => <Apple size={43} ground={groundY(small)} mood={mood} arms />,
  minion: ({ mood, small }) => <Apple size={50} ground={groundY(small)} mood={mood} arms crown />,
}

// A small glass of water Pip sips from during a water break.
function Cup() {
  return (
    <g className="minion-cup">
      <path d="M138 118 h22 l-3 30 h-16z" fill="#d8f1ff" stroke="#5aa9d6" strokeWidth="2" />
      <path d="M140 128 h18 l-2 19 h-14z" fill="#7cc8f2" opacity="0.8" />
    </g>
  )
}

// Little motion lines for a walk.
function Steps() {
  return (
    <g className="minion-steps" stroke="#9bb88a" strokeWidth="3" strokeLinecap="round">
      <path d="M34 150 h14" />
      <path d="M28 162 h18" />
      <path d="M34 174 h14" />
    </g>
  )
}

// activity: the habit Pip is doing with you while the break timer runs.
// mood: Pip's face for the moment (see Face); an eye break always closes the eyes.
export default function Minion({ stage = 'seed', animation = 'idle', activity = null, mood, size = 200, label }) {
  const Art = STAGE_ART[stage] || STAGE_ART.seed
  const small = size <= SMALL_SIZE
  const acting = activity && animation === 'idle'
  const className = acting ? `act-${activity}` : animation
  return (
    <svg
      className={`minion minion--${className}`}
      viewBox={small ? '22 38 156 156' : '0 0 200 200'}
      width={size}
      height={size}
      role="img"
      aria-label={label || t('Pip the green apple buddy, stage: {stage}', { stage })}
      data-stage={stage}
      data-animation={className}
    >
      {!small && <Soil />}
      <Art mood={acting && activity === 'rest_eyes' ? 'rest' : mood} small={small} />
      {acting && activity === 'water' && <Cup />}
      {acting && activity === 'walk' && <Steps />}
    </svg>
  )
}
