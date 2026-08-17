import React, { useEffect, useState, useRef } from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Custom shader for glowing joint warning/recovery points
const JointShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uGlowIntensity;
    uniform float uTime;
    varying vec2 vUv;
    varying vec3 vNormal;
    
    void main() {
      // Create a soft glowing edge highlight
      float intensity = pow(0.6 - dot(vNormal, vec3(0, 0, 1.0)), 2.0) * uGlowIntensity;
      
      // Subtle pulse effect using time
      float pulse = 0.8 + 0.2 * sin(uTime * 4.0);
      
      gl_FragColor = vec4(uColor, intensity * pulse);
    }
  `
};

export default function CinematicCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const skeletonRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  
  const [isMobile, setIsMobile] = useState(false);

  // Keep track of uniform references for scroll mapping
  const uniformsRef = useRef<{
    [jointName: string]: {
      uColor: { value: THREE.Color };
      uGlowIntensity: { value: number };
      uTime: { value: number };
    };
  }>({});

  // Responsive device classification
  useEffect(() => {
    const handleCheckMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleCheckMobile();
    window.addEventListener('resize', handleCheckMobile);
    return () => window.removeEventListener('resize', handleCheckMobile);
  }, []);

  useEffect(() => {
    // Return early if mobile fallback is active to prevent webgl mounting
    if (isMobile || !containerRef.current || !canvasRef.current) return;

    // --- 1. SETUP THREE.JS SCENE ---
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    const isTablet = width >= 768 && width <= 1024;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070809, 0.08); // Cinematic depth fog
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 10);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: !isTablet, // Disable antialiasing on tablet for GPU optimization
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    // Lower pixel ratio on tablet/slower devices to maintain 60 FPS
    renderer.setPixelRatio(isTablet ? 1 : Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    // --- 2. LIGHTING ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.05);
    scene.add(ambientLight);

    const spotLight = new THREE.SpotLight(0xadff2f, 15, 30, Math.PI / 4, 0.5, 1);
    spotLight.position.set(5, 10, 5);
    scene.add(spotLight);

    const backLight = new THREE.PointLight(0x98fb98, 5, 20);
    backLight.position.set(-5, -5, -5);
    scene.add(backLight);

    // --- 3. BUILD PROCEDURAL WIREFRAME SKELETON ---
    const skeletonGroup = new THREE.Group();
    scene.add(skeletonGroup);
    skeletonRef.current = skeletonGroup;

    // Design tokens: neon lime/green (healthy) and amber (warning)
    const healthyColor = new THREE.Color(0x98fb98);
    const warningColor = new THREE.Color(0xffa500);

    const boneMaterial = new THREE.LineBasicMaterial({
      color: healthyColor,
      transparent: true,
      opacity: 0.25
    });

    const joints: { [name: string]: THREE.Vector3 } = {
      head: new THREE.Vector3(0, 2.3, 0),
      neck: new THREE.Vector3(0, 1.8, 0),
      spineUpper: new THREE.Vector3(0, 1.2, 0),
      spineMid: new THREE.Vector3(0, 0.5, 0),
      spineLower: new THREE.Vector3(0, -0.2, 0),
      hipLeft: new THREE.Vector3(-0.5, -0.6, 0),
      hipRight: new THREE.Vector3(0.5, -0.6, 0),
      shoulderLeft: new THREE.Vector3(-0.8, 1.6, 0),
      shoulderRight: new THREE.Vector3(0.8, 1.6, 0),
      elbowLeft: new THREE.Vector3(-1.3, 1.0, -0.2),
      elbowRight: new THREE.Vector3(1.3, 1.0, -0.2),
      wristLeft: new THREE.Vector3(-1.7, 0.4, 0.1),
      wristRight: new THREE.Vector3(1.7, 0.4, 0.1),
      kneeLeft: new THREE.Vector3(-0.6, -1.6, 0.2),
      kneeRight: new THREE.Vector3(0.6, -1.6, 0.2),
      ankleLeft: new THREE.Vector3(-0.6, -2.6, 0.0),
      ankleRight: new THREE.Vector3(0.6, -2.6, 0.0)
    };

    // Draw bones connecting joints
    const connections = [
      ['neck', 'head'],
      ['neck', 'shoulderLeft'],
      ['neck', 'shoulderRight'],
      ['neck', 'spineUpper'],
      ['spineUpper', 'spineMid'],
      ['spineMid', 'spineLower'],
      ['spineLower', 'hipLeft'],
      ['spineLower', 'hipRight'],
      ['shoulderLeft', 'elbowLeft'],
      ['elbowLeft', 'wristLeft'],
      ['shoulderRight', 'elbowRight'],
      ['elbowRight', 'wristRight'],
      ['hipLeft', 'kneeLeft'],
      ['kneeLeft', 'ankleLeft'],
      ['hipRight', 'kneeRight'],
      ['kneeRight', 'ankleRight']
    ];

    connections.forEach(([from, to]) => {
      const p1 = joints[from];
      const p2 = joints[to];
      const geometry = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const line = new THREE.Line(geometry, boneMaterial);
      skeletonGroup.add(line);
    });

    // Create joint meshes with custom pulsing glow shader
    Object.entries(joints).forEach(([name, position]) => {
      const isCritical = ['neck', 'wristLeft', 'wristRight', 'spineLower', 'hipLeft', 'hipRight'].includes(name);
      
      const size = isCritical ? 0.09 : 0.05;
      const sphereGeo = new THREE.SphereGeometry(size, 16, 16);
      
      const uniforms = {
        uColor: { value: isCritical ? warningColor.clone() : healthyColor.clone() },
        uGlowIntensity: { value: isCritical ? 2.5 : 1.2 },
        uTime: { value: 0.0 }
      };
      
      uniformsRef.current[name] = uniforms;

      const jointMat = new THREE.ShaderMaterial({
        vertexShader: JointShader.vertexShader,
        fragmentShader: JointShader.fragmentShader,
        uniforms: uniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const sphere = new THREE.Mesh(sphereGeo, jointMat);
      sphere.position.copy(position);
      sphere.name = `joint_${name}`;
      skeletonGroup.add(sphere);
    });

    // Adjust skeleton group position
    skeletonGroup.position.set(0, -0.2, 0);

    // --- 4. BUILD FLOATING PARTICLES ---
    // Reduce particle count on tablets to optimize CPU cycles
    const particleCount = isTablet ? 60 : 150;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSpeeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePositions[i] = (Math.random() - 0.5) * 8;
      particlePositions[i + 1] = (Math.random() - 0.5) * 6;
      particlePositions[i + 2] = (Math.random() - 0.5) * 6;
      particleSpeeds[i / 3] = 0.005 + Math.random() * 0.01;
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const particleMaterial = new THREE.PointsMaterial({
      color: 0x98fb98,
      size: 0.04,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);
    particlesRef.current = particles;

    // --- 5. ANIMATION & RENDER LOOP ---
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Update shader time uniforms
      Object.values(uniformsRef.current).forEach(unif => {
        unif.uTime.value = elapsedTime;
      });

      // 1. Idle breathing animation (subtle scale oscillations)
      if (skeletonGroup) {
        const chestPulse = 1.0 + Math.sin(elapsedTime * 2.0) * 0.015;
        skeletonGroup.scale.set(1, chestPulse, 1);
        
        const shoulderL = skeletonGroup.getObjectByName('joint_shoulderLeft');
        const shoulderR = skeletonGroup.getObjectByName('joint_shoulderRight');
        if (shoulderL) shoulderL.position.y = 1.6 + Math.sin(elapsedTime * 2.0) * 0.01;
        if (shoulderR) shoulderR.position.y = 1.6 + Math.sin(elapsedTime * 2.0) * 0.01;
      }

      // 2. Animate particle float
      if (particles) {
        const positions = particles.geometry.attributes.position.array as Float32Array;
        for (let i = 1; i < positions.length; i += 3) {
          positions[i] += particleSpeeds[(i - 1) / 3];
          if (positions[i] > 3) {
            positions[i] = -3;
          }
        }
        particles.geometry.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    animate();

    // --- 6. GSAP SCROLL BINDINGS ---
    gsap.timeline({
      scrollTrigger: {
        trigger: "main",
        start: "top top",
        end: "30% top",
        scrub: 1
      }
    })
    .to(camera.position, { z: 6, y: 0.3, ease: "none" })
    .to(skeletonGroup.rotation, { y: 0.5, ease: "none" }, "<");

    gsap.timeline({
      scrollTrigger: {
        trigger: "main",
        start: "30% top",
        end: "50% top",
        scrub: 1,
        onEnter: () => {
          (window as any).microMoveAudio?.playWhoosh();
        },
        onEnterBack: () => {
          (window as any).microMoveAudio?.playWhoosh();
        }
      }
    })
    .to(camera.position, { x: 3, z: 8, y: -0.2, ease: "none" })
    .to(skeletonGroup.rotation, { y: Math.PI, ease: "none" }, "<")
    .to(boneMaterial, { opacity: 0.05, ease: "none" }, "<")
    .to(particleMaterial, { size: 0.08, opacity: 0.6, ease: "none" }, "<");

    const resetColor = healthyColor.clone();
    gsap.timeline({
      scrollTrigger: {
        trigger: "main",
        start: "50% top",
        end: "70% top",
        scrub: 1
      }
    })
    .to(camera.position, { x: 0, z: 7, y: 0.5, ease: "none" })
    .to(skeletonGroup.rotation, { y: Math.PI * 2, ease: "none" }, "<")
    .to(boneMaterial, { opacity: 0.3, ease: "none" }, "<")
    .to(particleMaterial, { size: 0.04, opacity: 0.35, ease: "none" }, "<")
    .to([
      uniformsRef.current.neck.uColor.value,
      uniformsRef.current.wristLeft.uColor.value,
      uniformsRef.current.wristRight.uColor.value,
      uniformsRef.current.spineLower.uColor.value,
      uniformsRef.current.hipLeft.uColor.value,
      uniformsRef.current.hipRight.uColor.value
    ], {
      r: resetColor.r,
      g: resetColor.g,
      b: resetColor.b,
      ease: "power2.out"
    }, "<")
    .to([
      uniformsRef.current.neck.uGlowIntensity,
      uniformsRef.current.wristLeft.uGlowIntensity,
      uniformsRef.current.wristRight.uGlowIntensity,
      uniformsRef.current.spineLower.uGlowIntensity,
      uniformsRef.current.hipLeft.uGlowIntensity,
      uniformsRef.current.hipRight.uGlowIntensity
    ], {
      value: 1.0,
      ease: "power2.out"
    }, "<");

    gsap.timeline({
      scrollTrigger: {
        trigger: "main",
        start: "70% top",
        end: "85% top",
        scrub: 1,
        onEnter: () => {
          (window as any).microMoveAudio?.playChime();
        }
      }
    })
    .to(camera.position, { y: 1.5, z: 5, ease: "power1.out" })
    .to(skeletonGroup.rotation, { y: Math.PI * 2.5, ease: "none" }, "<");

    gsap.timeline({
      scrollTrigger: {
        trigger: "main",
        start: "85% top",
        end: "bottom bottom",
        scrub: 1
      }
    })
    .to(camera.position, { y: 0.5, z: 9, ease: "power1.inOut" })
    .to(skeletonGroup.rotation, { y: Math.PI * 4, ease: "none" }, "<");

    // --- 7. RESIZE HANDLER ---
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;

      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, [isMobile]);

  // Mobile clean 2D vector fallback rendering
  if (isMobile) {
    return (
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          zIndex: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          background: '#070809'
        }}
      >
        <svg width="200" height="400" viewBox="0 0 100 200" style={{ opacity: 0.25 }}>
          {/* Skeleton lines */}
          <line x1="50" y1="30" x2="50" y2="100" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="50" y1="40" x2="25" y2="60" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="25" y1="60" x2="15" y2="85" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="50" y1="40" x2="75" y2="60" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="75" y1="60" x2="85" y2="85" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="50" y1="100" x2="35" y2="140" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="35" y1="140" x2="35" y2="180" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="50" y1="100" x2="65" y2="140" stroke="#98fb98" strokeWidth="1.5" />
          <line x1="65" y1="140" x2="65" y2="180" stroke="#98fb98" strokeWidth="1.5" />
          
          {/* Joints */}
          <circle cx="50" cy="20" r="7" fill="#98fb98" />
          <circle cx="50" cy="30" r="2.5" fill="#ffa500" />
          <circle cx="15" cy="85" r="2" fill="#ffa500" />
          <circle cx="85" cy="85" r="2" fill="#ffa500" />
          <circle cx="50" cy="100" r="2.5" fill="#ffa500" />
        </svg>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden'
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  );
}
