import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PARTICLE_COUNT = 1000;

function Particles() {
  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const mouse = useRef({ x: 0, y: 0 });

  // Handle global mouse movements for parallax
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize coordinate space from -1 to 1
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Generate random positioning and behavior attributes for the particles
  const [positions, opacities, sizes, colors, speeds] = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const op = new Float32Array(PARTICLE_COUNT);
    const sz = new Float32Array(PARTICLE_COUNT);
    const col = new Float32Array(PARTICLE_COUNT * 3);
    const sp = new Float32Array(PARTICLE_COUNT);

    const color1 = new THREE.Color('#c8ff00'); // Layer 1 color
    const color2 = new THREE.Color('#00ff88'); // Layer 2 color

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Spreading particles in a 3D box, pushing depth far back behind camera
      pos[i * 3] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = -4.0 - Math.random() * 8.0;

      // Classifying layers
      if (Math.random() < 0.6) {
        // Layer 1 (60%): soft lime glowing orbs
        op[i] = 0.04 + Math.random() * 0.04; // 4-8% opacity
        sz[i] = 1.0 + Math.random() * 2.0;   // 1-3px size
        col[i * 3] = color1.r;
        col[i * 3 + 1] = color1.g;
        col[i * 3 + 2] = color1.b;
      } else {
        // Layer 2 (40%): soft teal glowing orbs
        op[i] = 0.02 + Math.random() * 0.03; // 2-5% opacity
        sz[i] = 0.5 + Math.random() * 1.5;   // 0.5-2px size
        col[i * 3] = color2.r;
        col[i * 3 + 1] = color2.g;
        col[i * 3 + 2] = color2.b;
      }

      // Drift speed
      sp[i] = 0.0002 + Math.random() * 0.0004;
    }

    return [pos, op, sz, col, sp];
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) }
  }), []);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();

      // Smoothly interpolate (lerp) cursor shifts for responsive parallax momentum
      const targetX = mouse.current.x;
      const targetY = mouse.current.y;
      materialRef.current.uniforms.uMouse.value.x += (targetX - materialRef.current.uniforms.uMouse.value.x) * 0.04;
      materialRef.current.uniforms.uMouse.value.y += (targetY - materialRef.current.uniforms.uMouse.value.y) * 0.04;
    }
  });

  const vertexShader = `
    uniform float uTime;
    uniform vec2 uMouse;
    attribute float aSpeed;
    attribute float aOpacity;
    attribute float aSize;
    attribute vec3 aColor;
    varying vec3 vColor;
    varying float vOpacity;

    void main() {
      vec3 pos = position;
      
      // y drift upward with speed multiplier
      pos.y += uTime * aSpeed * 2.0; 
      pos.y = mod(pos.y + 6.0, 12.0) - 6.0; // Wraps boundaries [-6, 6]
      
      // mouse parallax: shift opposite to cursor (strength 0.015)
      pos.xy -= uMouse * 0.015;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      
      // Attenuate sizing based on depth
      gl_PointSize = aSize * (120.0 / -mvPosition.z);
      
      vColor = aColor;
      vOpacity = aOpacity;
    }
  `;

  const fragmentShader = `
    varying vec3 vColor;
    varying float vOpacity;

    void main() {
      // Soft-edged orb glow logic
      float dist = length(gl_PointCoord - vec2(0.5));
      if (dist > 0.5) discard;
      
      float intensity = smoothstep(0.5, 0.0, dist);
      gl_FragColor = vec4(vColor, intensity * vOpacity);
    }
  `;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aSpeed"
          args={[speeds, 1]}
        />
        <bufferAttribute
          attach="attributes-aOpacity"
          args={[opacities, 1]}
        />
        <bufferAttribute
          attach="attributes-aSize"
          args={[sizes, 1]}
        />
        <bufferAttribute
          attach="attributes-aColor"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Nebula() {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 }
  }), []);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    varying vec2 vUv;
    uniform float uTime;

    // Fractional Brownian Motion noise helpers
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
                 mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x), u.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      vec2 shift = vec2(100.0);
      mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
      for (int i = 0; i < 4; ++i) {
        v += a * noise(p);
        p = rot * p * 2.0 + shift;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = vUv;
      vec2 p = (uv - 0.5) * 2.0;
      
      // Slow rotation over time
      float angle = uTime * 0.008;
      mat2 r = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
      p = r * p;

      // Morphing fbm textures
      float n1 = fbm(p + uTime * 0.01);
      float n2 = fbm(p - uTime * 0.015 + vec2(n1));
      
      // Hex colors: deep purple (#1a0a2e) & dark teal (#0a1f1a)
      vec3 colorPurple = vec3(0.102, 0.039, 0.180);
      vec3 colorTeal = vec3(0.039, 0.122, 0.102);
      
      vec3 finalColor = mix(colorPurple, colorTeal, n2);
      
      // Vignette circular frame mask
      float d = length(p);
      float mask = smoothstep(1.5, 0.0, d);
      
      // Final composite with a low visibility of 0.008 opacity
      gl_FragColor = vec4(finalColor * (n2 * 2.0 + 0.4), mask * 0.008);
    }
  `;

  return (
    <mesh ref={meshRef} position={[0, 0, -2]} scale={[16, 12, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

export default function CinematicAtmosphere() {
  return (
    <div
      className="cinematic-bg"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        background: 'var(--bg)',
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 60 }}
        style={{ pointerEvents: 'none' }}
      >
        <Nebula />
        <Particles />
      </Canvas>
    </div>
  );
}
