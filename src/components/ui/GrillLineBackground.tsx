import { useMemo } from 'react';
import { Dimensions } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';

const TILE = 120;
const ROTATION = 25;

function Tile({ x, y }: { x: number; y: number }) {
  return (
    <G x={x} y={y}>
      {/* Green wavy line */}
      <Path
        d="M0 60 Q30 40 60 60 T120 60"
        fill="none"
        stroke="#093500"
        strokeWidth="1.5"
      />
      {/* Orange wavy line */}
      <Path
        d="M0 30 Q30 10 60 30 T120 30"
        fill="none"
        stroke="#f36b1d"
        strokeWidth="1"
      />
      {/* Green circle accent */}
      <Circle cx={90} cy={90} r={18} fill="none" stroke="#093500" strokeWidth="1" />
      {/* Orange cross marks */}
      <Path
        d="M20 100 L40 80 M30 105 L50 85"
        fill="none"
        stroke="#f36b1d"
        strokeWidth="0.8"
      />
    </G>
  );
}

export default function GrillLineBackground() {
  const tiles = useMemo(() => {
    const { width, height } = Dimensions.get('window');
    // Expand coverage beyond screen bounds so rotation doesn't leave gaps
    const diag = Math.sqrt(width * width + height * height);
    const cols = Math.ceil(diag / TILE) + 2;
    const rows = Math.ceil(diag / TILE) + 2;
    const result: { x: number; y: number }[] = [];
    for (let r = -1; r < rows; r++) {
      for (let c = -1; c < cols; c++) {
        result.push({ x: c * TILE, y: r * TILE });
      }
    }
    return result;
  }, []);

  return (
    <Svg
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
      pointerEvents="none"
      opacity={0.07}
    >
      <G rotation={ROTATION} originX="50%" originY="50%">
        {tiles.map((t, i) => (
          <Tile key={i} x={t.x} y={t.y} />
        ))}
      </G>
    </Svg>
  );
}
