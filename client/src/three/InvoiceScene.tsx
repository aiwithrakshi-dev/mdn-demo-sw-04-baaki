/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrthographicCamera } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type InvoiceSceneProps = {
  progress?: number;
  className?: string;
};

type ScenePalette = {
  paper: string;
  surface: string;
  line: string;
  ink: string;
  ink2: string;
  paid: string;
  age1: string;
  age2: string;
  age3: string;
  age4: string;
};

const readToken = (styles: CSSStyleDeclaration, name: string, fallback: string) =>
  styles.getPropertyValue(name).trim() || fallback;

function getPalette(): ScenePalette {
  const styles = getComputedStyle(document.documentElement);
  return {
    paper: readToken(styles, "--paper", "#f7f8f9"),
    surface: readToken(styles, "--surface", "#ffffff"),
    line: readToken(styles, "--line", "#e1e4e9"),
    ink: readToken(styles, "--ink", "#111418"),
    ink2: readToken(styles, "--ink-2", "#59606b"),
    paid: readToken(styles, "--paid", "#157347"),
    age1: readToken(styles, "--age-1", "#a16207"),
    age2: readToken(styles, "--age-2", "#c2410c"),
    age3: readToken(styles, "--age-3", "#b42318"),
    age4: readToken(styles, "--age-4", "#7a1712"),
  };
}

function InvoiceSheet({
  index,
  progress,
  palette,
}: {
  index: number;
  progress: number;
  palette: ScenePalette;
}) {
  const ageColors = [palette.age1, palette.age2, palette.age3, palette.age4];
  const ageColor = ageColors[index];
  const lift = Math.min(1, Math.max(0, progress * 1.35 - index * 0.18));
  const settle = Math.min(1, Math.max(0, (progress - 0.46) / 0.54));
  const pileY = (index - 1.5) * 0.12;
  const pileZ = index * 0.14;
  const liftY = pileY + lift * (1.1 + index * 0.08);
  const liftX = (index - 1.5) * 0.15 * (1 - settle);
  const liftRotation = (index - 1.5) * 0.12 * (1 - lift) + (index % 2 ? 0.18 : -0.13) * lift * (1 - settle);
  const stackY = (index - 1.5) * 0.16;
  const stackZ = (3 - index) * 0.08;
  const x = THREE.MathUtils.lerp(liftX, 0, settle);
  const y = THREE.MathUtils.lerp(liftY, stackY, settle);
  const z = THREE.MathUtils.lerp(pileZ + lift * 0.18, stackZ, settle);
  const rotation = THREE.MathUtils.lerp(liftRotation, (index - 1.5) * 0.015, settle);

  return (
    <group position={[x, y, z]} rotation={[0, 0, rotation]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.65, 1.68, 0.045]} />
        <meshStandardMaterial color={palette.surface} roughness={0.82} metalness={0.02} />
      </mesh>
      <mesh position={[-1.28, 0, 0.03]}>
        <boxGeometry args={[0.06, 1.63, 0.052]} />
        <meshStandardMaterial color={ageColor} roughness={0.8} />
      </mesh>
      <mesh position={[-0.75, 0.48, 0.032]}>
        <boxGeometry args={[0.7, 0.035, 0.055]} />
        <meshStandardMaterial color={palette.ink2} roughness={0.85} />
      </mesh>
      <mesh position={[-0.72, 0.29, 0.032]}>
        <boxGeometry args={[1.25, 0.025, 0.055]} />
        <meshStandardMaterial color={palette.line} roughness={0.9} />
      </mesh>
      <mesh position={[-0.72, 0.16, 0.032]}>
        <boxGeometry args={[1.08, 0.025, 0.055]} />
        <meshStandardMaterial color={palette.line} roughness={0.9} />
      </mesh>
      <mesh position={[0.64, -0.48, 0.033]}>
        <boxGeometry args={[0.72, 0.12, 0.055]} />
        <meshStandardMaterial color={palette.ink} roughness={0.78} />
      </mesh>
    </group>
  );
}

function SceneContents({ progress, palette }: { progress: number; palette: ScenePalette }) {
  const { invalidate } = useThree();
  const previousProgress = useRef(progress);
  useEffect(() => {
    if (previousProgress.current !== progress) {
      previousProgress.current = progress;
      invalidate();
    }
  }, [invalidate, progress]);

  const sheetIndexes = useMemo(() => [0, 1, 2, 3], []);
  return (
    <>
      <color attach="background" args={[palette.paper]} />
      <ambientLight intensity={1.35} color={palette.surface} />
      <directionalLight castShadow color={palette.surface} intensity={3.2} position={[-3, 4, 5]} />
      <pointLight color={palette.paid} intensity={0.45} position={[3, 1, 2]} />
      <group rotation={[-0.18, 0.08, -0.08]} position={[0, -0.1, 0]}>
        {sheetIndexes.map(index => (
          <InvoiceSheet index={index} key={index} palette={palette} progress={progress} />
        ))}
        <mesh position={[0, -0.05, -0.02]} scale={[1, 0.12 + progress * 0.02, 1]}>
          <boxGeometry args={[2.86, 0.11, 1.82]} />
          <meshStandardMaterial color={palette.paid} roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.08, 0.3]} rotation={[0, 0, 0]}>
          <boxGeometry args={[2.9, 0.17, 0.14]} />
          <meshStandardMaterial color={palette.paid} roughness={0.82} />
        </mesh>
      </group>
      <ContactShadows color={palette.ink} opacity={0.22} scale={5.2} blur={2.4} far={4} resolution={256} />
    </>
  );
}

export function InvoiceScene({ progress = 0, className = "" }: InvoiceSceneProps) {
  const palette = useMemo(() => getPalette(), []);
  return (
    <div className={`public-three-scene ${className}`} aria-label="Invoices moving from due to paid" role="img">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop="demand"
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))}
      >
        <OrthographicCamera makeDefault position={[0, 0.3, 6]} zoom={205} near={0.1} far={100} />
        <SceneContents palette={palette} progress={progress} />
      </Canvas>
    </div>
  );
}
