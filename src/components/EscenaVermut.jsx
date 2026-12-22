// Dibujo de la entrada: dos dobles y un vermut al caer la tarde. Hace de «foto» de ejemplo
export default function EscenaVermut(props) {
  const luces = [[38, 30, 17], [92, 58, 11], [142, 24, 14], [205, 46, 20], [262, 22, 12], [300, 66, 16], [18, 84, 12], [246, 88, 9], [168, 74, 8]]
  const Doble = ({ x }) => (
    <g transform={`translate(${x} 0)`}>
      <path d="M-19 84h38l-5.500 88h-27z" fill="#E3A236" />
      <path d="M-13 96l4 66" stroke="#F6CE7C" strokeWidth="3.500" strokeLinecap="round" />
      <rect x="-22" y="76" width="44" height="15" rx="7.500" fill="#FBF3E1" />
    </g>
  )
  return (
    <svg viewBox="0 0 320 212" preserveAspectRatio="xMidYMid slice" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="ev-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EFA868" /><stop offset=".62" stopColor="#B4584A" /><stop offset="1" stopColor="#7C3B3F" /></linearGradient>
        <filter id="ev-luz" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.500" /></filter>
      </defs>
      <rect width="320" height="212" fill="url(#ev-cielo)" />
      <g filter="url(#ev-luz)">{luces.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 3 ? '#FFD58C' : '#FFB3A0'} opacity=".42" />)}</g>
      <rect y="150" width="320" height="62" fill="#5B3A29" /><rect y="150" width="320" height="3" fill="#7A513A" />
      <Doble x={98} /><Doble x={162} />
      <g transform="translate(226 0)">
        <rect x="-21" y="112" width="42" height="62" rx="6" fill="#7E231D" /><rect x="-21" y="112" width="42" height="8" rx="4" fill="#A8463A" />
        <circle cx="17" cy="113" r="14" fill="#EE9A38" /><circle cx="17" cy="113" r="9.500" fill="#F6B65C" />
        <circle cx="-7" cy="136" r="5" fill="#6F8A35" /><circle cx="-6" cy="135" r="1.600" fill="#B8412F" />
      </g>
    </svg>
  )
}
