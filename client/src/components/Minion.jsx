import { t } from '../lib/i18n.js'

// Pip, the green apple buddy. One original SVG character that grows through 6 stages.
const GREEN = '#7ccf4c'
const GREEN_DARK = '#4e9a2a'

// Pip's faces: happy, calm, rest (eyes closed), proud, surprised and sleepy.
// Open eyes blink every few seconds (see .minion-eyes in styles.css).
function Eyes({ cx, cy, scale, mood }) {
  const eye = 4 * scale
  const gap = 11 * scale
  const ink = { stroke: '#2b2b2b', strokeWidth: 2 * scale, fill: 'none', strokeLinecap: 'round' }
  if (mood === 'rest') {
    return (
      <g className="minion-eyes--closed" {...ink}>
        <path d={`M${cx - gap - eye} ${cy} q${eye} ${eye} ${eye * 2} 0`} />
        <path d={`M${cx + gap - eye} ${cy} q${eye} ${eye} ${eye * 2} 0`} />
      </g>
    )
  }
  if (mood === 'proud') {
    return (
      <g className="minion-eyes--proud" {...ink}>
        <path d={`M${cx - gap - eye} ${cy + eye / 2} q${eye} ${-eye * 1.6} ${eye * 2} 0`} />
        <path d={`M${cx + gap - eye} ${cy + eye / 2} q${eye} ${-eye * 1.6} ${eye * 2} 0`} />
      </g>
    )
  }
  if (mood === 'sleepy') {
    return (
      <g className="minion-eyes--sleepy">
        <ellipse cx={cx - gap} cy={cy + eye / 3} rx={eye} ry={eye / 2} fill="#2b2b2b" />
        <ellipse cx={cx + gap} cy={cy + eye / 3} rx={eye} ry={eye / 2} fill="#2b2b2b" />
        <path d={`M${cx - gap - eye * 1.2} ${cy - eye / 6} h${eye * 2.4} M${cx + gap - eye * 1.2} ${cy - eye / 6} h${eye * 2.4}`} {...ink} />
      </g>
    )
  }
  const r = mood === 'surprised' ? eye * 1.3 : eye
  return (
    <g className="minion-eyes">
      <circle cx={cx - gap} cy={cy} r={r} fill="#2b2b2b" />
      <circle cx={cx + gap} cy={cy} r={r} fill="#2b2b2b" />
      <circle cx={cx - gap + r / 3} cy={cy - r / 3} r={r / 3} fill="#fff" />
      <circle cx={cx + gap + r / 3} cy={cy - r / 3} r={r / 3} fill="#fff" />
    </g>
  )
}

function Mouth({ cx, cy, scale, mood }) {
  const ink = { stroke: '#2b2b2b', strokeWidth: 2 * scale, strokeLinecap: 'round' }
  if (mood === 'calm' || mood === 'rest' || mood === 'sleepy') {
    return <path className="minion-mouth--small" d={`M${cx - 5 * scale} ${cy + 9 * scale} h${10 * scale}`} {...ink} />
  }
  if (mood === 'surprised') {
    return <ellipse className="minion-mouth--o" cx={cx} cy={cy + 10 * scale} rx={3 * scale} ry={4 * scale} fill="#2b2b2b" />
  }
  if (mood === 'proud') {
    return (
      <path
        className="minion-mouth--grin"
        d={`M${cx - 8 * scale} ${cy + 6 * scale} q${8 * scale} ${12 * scale} ${16 * scale} 0z`}
        fill="#8a2f3a"
        {...ink}
      />
    )
  }
  return <path d={`M${cx - 6 * scale} ${cy + 7 * scale} q${6 * scale} ${7 * scale} ${12 * scale} 0`} fill="none" {...ink} />
}

function Face({ cx, cy, scale = 1, mood = 'happy' }) {
  const gap = 11 * scale
  return (
    <g className="minion-face" data-mood={mood}>
      <Eyes cx={cx} cy={cy} scale={scale} mood={mood} />
      <ellipse cx={cx - gap - 6 * scale} cy={cy + 8 * scale} rx={4 * scale} ry={2.5 * scale} fill="#ff9aa2" opacity="0.8" />
      <ellipse cx={cx + gap + 6 * scale} cy={cy + 8 * scale} rx={4 * scale} ry={2.5 * scale} fill="#ff9aa2" opacity="0.8" />
      <Mouth cx={cx} cy={cy} scale={scale} mood={mood} />
    </g>
  )
}

function Leaf({ x, y, size = 1, flip = false }) {
  return (
    <path
      d={`M${x} ${y} q${(flip ? -1 : 1) * 14 * size} ${-14 * size} ${(flip ? -1 : 1) * 26 * size} ${-6 * size} q${(flip ? 1 : -1) * 10 * size} ${12 * size} ${(flip ? 1 : -1) * 26 * size} ${6 * size}z`}
      fill={GREEN_DARK}
    />
  )
}

function Apple({ size, mood, arms, crown }) {
  const cx = 100
  const cy = 125
  const r = size
  return (
    <g>
      {arms && (
        <g className="minion-arms" stroke={GREEN_DARK} strokeWidth="6" strokeLinecap="round" fill="none">
          <path d={`M${cx - r + 4} ${cy + 4} q-18 -6 -22 -24`} />
          <path d={`M${cx + r - 4} ${cy + 4} q18 -6 22 -24`} />
        </g>
      )}
      {arms && (
        <g fill={GREEN_DARK}>
          <ellipse cx={cx - r * 0.4} cy={cy + r * 0.95} rx="9" ry="5" />
          <ellipse cx={cx + r * 0.4} cy={cy + r * 0.95} rx="9" ry="5" />
        </g>
      )}
      <path
        d={`M${cx} ${cy - r * 0.8}
           C${cx + r * 0.5} ${cy - r * 1.15} ${cx + r * 1.15} ${cy - r * 0.7} ${cx + r} ${cy + r * 0.1}
           C${cx + r * 0.9} ${cy + r * 0.85} ${cx + r * 0.35} ${cy + r * 1.05} ${cx} ${cy + r * 0.85}
           C${cx - r * 0.35} ${cy + r * 1.05} ${cx - r * 0.9} ${cy + r * 0.85} ${cx - r} ${cy + r * 0.1}
           C${cx - r * 1.15} ${cy - r * 0.7} ${cx - r * 0.5} ${cy - r * 1.15} ${cx} ${cy - r * 0.8}z`}
        fill={GREEN}
        stroke={GREEN_DARK}
        strokeWidth="2"
      />
      <ellipse cx={cx - r * 0.45} cy={cy - r * 0.35} rx={r * 0.16} ry={r * 0.28} fill="#fff" opacity="0.35" />
      <path d={`M${cx} ${cy - r * 0.8} q2 -14 8 -20`} stroke="#6b4423" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Leaf x={cx + 4} y={cy - r * 0.8 - 10} size={r / 45} />
      {crown && (
        <g fill="#ffd54a" stroke="#e0a800" strokeWidth="1.5">
          <path d={`M${cx - 18} ${cy - r * 0.8 - 2} l4 -18 l9 10 l5 -14 l5 14 l9 -10 l4 18z`} />
        </g>
      )}
      <Face cx={cx} cy={cy} scale={r / 40} mood={mood} />
    </g>
  )
}

// A little flower for the garden bed.
function Flower({ x, y, petal, size = 1 }) {
  const r = 3 * size
  return (
    <g className="garden-flower">
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r} cy={y + Math.sin((a * Math.PI) / 180) * r} r={r * 0.85} fill={petal} />
      ))}
      <circle cx={x} cy={y} r={r * 0.7} fill="#ffd54a" />
    </g>
  )
}

// The garden bed under Pip: a sunny glow, rich soil, fresh grass and a few colourful flowers.
function Soil() {
  return (
    <g className="garden">
      <Glow />
      <ellipse cx="100" cy="185" rx="66" ry="12" fill="#6e4325" />
      <ellipse cx="100" cy="181" rx="62" ry="9" fill="#9a6440" />
      <ellipse cx="100" cy="177" rx="60" ry="6" fill="#7fd858" />
      <g fill="#5cbf3a">
        <path d="M46 178 l3 -10 l3 10z M58 176 l2 -8 l3 8z M140 176 l2 -9 l3 9z M152 178 l3 -10 l3 10z" />
        <path d="M74 175 l2 -7 l2 7z M124 175 l2 -7 l2 7z" />
      </g>
      <g fill="#a6ec7c">
        <path d="M51 178 l2 -7 l2 7z M146 177 l2 -7 l2 7z M66 176 l2 -6 l2 6z M132 176 l2 -6 l2 6z" />
      </g>
      <Flower x={52} y={170} petal="#ff8fb1" />
      <Flower x={150} y={170} petal="#ffffff" />
      <Flower x={138} y={178} petal="#c9a7ff" size={0.7} />
      <Flower x={64} y={180} petal="#ffb36b" size={0.7} />
      <ellipse cx="84" cy="188" rx="3" ry="1.6" fill="#c8b6a6" />
      <ellipse cx="118" cy="189" rx="2.4" ry="1.3" fill="#c8b6a6" />
    </g>
  )
}

// A soft sunny glow behind the youngest stages.
function Glow() {
  return (
    <g className="garden-glow">
      <circle cx="100" cy="140" r="62" fill="#fff4b8" opacity="0.5" />
      <circle cx="100" cy="140" r="40" fill="#fff9d9" opacity="0.55" />
    </g>
  )
}

// A shiny golden seed with Pip's face.
function Seed({ cy, mood }) {
  return (
    <g className="pip-seed">
      <ellipse cx="100" cy={cy} rx="21" ry="16.5" fill="#ffd166" stroke="#d99418" strokeWidth="2" />
      <ellipse cx="100" cy={cy + 6} rx="17" ry="8" fill="#f6b93b" opacity="0.6" />
      <ellipse cx="91" cy={cy - 8} rx="6" ry="3.2" fill="#fff" opacity="0.6" transform={`rotate(-20 91 ${cy - 8})`} />
      <Face cx={100} cy={cy - 1} scale={0.55} mood={mood} />
    </g>
  )
}

function Twinkle({ x, y, size = 1, color = '#ffd54a' }) {
  const k = size
  return <path className="garden-twinkle" d={`M${x} ${y - 6 * k} l${1.6 * k} ${4.4 * k} l${4.4 * k} ${1.6 * k} l${-4.4 * k} ${1.6 * k} l${-1.6 * k} ${4.4 * k} l${-1.6 * k} ${-4.4 * k} l${-4.4 * k} ${-1.6 * k} l${4.4 * k} ${-1.6 * k}z`} fill={color} />
}

const STAGE_ART = {
  seed: ({ mood }) => (
    <g>
      <Soil />
      <path d="M100 148 q-1 -8 5 -12" stroke="#4caf50" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M105 136 q8 -6 14 0 q-7 6 -14 0z" fill="#8be04e" stroke="#4caf50" strokeWidth="1" />
      <Seed cy={164} mood={mood || 'calm'} />
      <Twinkle x={66} y={140} />
      <Twinkle x={138} y={132} size={0.7} color="#ff8fb1" />
      <Twinkle x={142} y={158} size={0.5} />
    </g>
  ),
  sprout: ({ mood }) => (
    <g>
      <Soil />
      <path d="M100 152 q-3 -20 2 -40" stroke="#4caf50" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M102 116 q16 -20 34 -10 q-14 18 -34 10z" fill="#8be04e" stroke="#4caf50" strokeWidth="1.5" />
      <path d="M104 114 q14 -6 26 -6" stroke="#5cbf3a" strokeWidth="1.5" fill="none" />
      <path d="M101 126 q-16 -16 -32 -8 q12 16 32 8z" fill="#a6ec7c" stroke="#4caf50" strokeWidth="1.5" />
      <path d="M99 124 q-12 -5 -24 -5" stroke="#5cbf3a" strokeWidth="1.5" fill="none" />
      <g className="garden-dew">
        <path d="M126 104 q3 5 0 7 q-3 -2 0 -7z" fill="#9fdcff" stroke="#5aa9d6" strokeWidth="0.8" />
        <circle cx="125.4" cy="108" r="0.8" fill="#fff" />
      </g>
      <Seed cy={166} mood={mood} />
      <Twinkle x={62} y={134} size={0.7} color="#ff8fb1" />
      <Twinkle x={146} y={146} size={0.6} />
    </g>
  ),
  sapling: ({ mood }) => (
    <g>
      <Soil />
      <Apple size={24} mood={mood || 'happy'} />
    </g>
  ),
  blossom: ({ mood }) => (
    <g>
      <Soil />
      <Apple size={30} mood={mood || 'happy'} />
      <g transform="translate(78 88)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-7" rx="5" ry="7" fill="#ffc7d9" transform={`rotate(${a})`} />
        ))}
        <circle r="4" fill="#ffd54a" />
      </g>
    </g>
  ),
  baby_apple: ({ mood }) => (
    <g>
      <Soil />
      <Apple size={36} mood={mood || 'happy'} arms />
    </g>
  ),
  minion: ({ mood }) => (
    <g>
      <Soil />
      <Apple size={44} mood={mood || 'happy'} arms crown />
      <g fill="#ffd54a" className="minion-sparkles">
        <path d="M30 60 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" />
        <path d="M165 50 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2z" />
        <path d="M170 120 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" />
      </g>
    </g>
  ),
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
  const acting = activity && animation === 'idle'
  const className = acting ? `act-${activity}` : animation
  return (
    <svg
      className={`minion minion--${className}`}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={label || t('Pip the green apple buddy, stage: {stage}', { stage })}
      data-stage={stage}
      data-animation={className}
    >
      <Art mood={acting && activity === 'rest_eyes' ? 'rest' : mood} />
      {acting && activity === 'water' && <Cup />}
      {acting && activity === 'walk' && <Steps />}
    </svg>
  )
}
