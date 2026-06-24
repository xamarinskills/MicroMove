import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import neckStretch from '../assets/neck-stretch-pose.png';
import shoulderRoll from '../assets/shoulder-roll-pose.png';
import torsoTwist from '../assets/torso-twist-pose.png';
import catCow from '../assets/cat-cow-pose.png';
import wristStretch from '../assets/wrist-stretch-pose.png';

gsap.registerPlugin(ScrollTrigger);

const PAINS = [
    {
        emoji: '🦒',
        title: 'Tech Neck',
        desc: 'Forward head posture adds up to 60 lbs of pressure on your cervical spine. The longer you sit, the worse it gets.',
        tag: 'Most Common',
        pose: neckStretch,
        poseName: 'Neck Stretch'
    },
    {
        emoji: '🖱️',
        title: 'Carpal Tunnel',
        desc: 'Repetitive wrist movements from typing and mousing compress the median nerve, causing numbness and shooting pain.',
        tag: 'Preventable',
        pose: wristStretch,
        poseName: 'Wrist Stretch'
    },
    {
        emoji: '🔥',
        title: 'Lumbar Pain',
        desc: "Slumping flattens your spine's natural curve and compresses discs. 8 hours of sitting = serious long-term damage.",
        tag: 'High Risk',
        pose: catCow,
        poseName: 'Cat-Cow'
    },
    {
        emoji: '💀',
        title: 'Dead Butt Syndrome',
        desc: 'Your gluteal muscles literally forget how to fire. This cascades into knee pain, hip pain, and lower back collapse.',
        tag: 'Underrated',
        pose: torsoTwist,
        poseName: 'Standing Twist'
    },
    {
        emoji: '🦵',
        title: 'Tight Hip Flexors',
        desc: 'Sitting locks your hips in constant flexion, shortening muscles and deactivating glutes — compounding every other issue.',
        tag: 'Root Cause',
        pose: shoulderRoll,
        poseName: 'Shoulder Roll'
    },
];

export default function PainSection() {
    const sectionRef = useRef(null);
    const triggerRef = useRef(null);

    useEffect(() => {
        if (!sectionRef.current || !triggerRef.current) return;

        // Pin the entire viewport while scrubbing transitions
        const pinTimeline = gsap.timeline({
            scrollTrigger: {
                trigger: triggerRef.current,
                start: "top top",
                end: `+=${PAINS.length * 100}%`, // scroll length based on pages
                scrub: 1,
                pin: true,
                anticipatePin: 1
            }
        });

        // Loop through each pain item to crossfade character images & do camera dolly
        PAINS.forEach((pain, index) => {
            if (index === 0) return; // Skip first because it starts active

            const prevIndex = index - 1;
            
            // 1. Crossfade character image
            pinTimeline.to(`.story-pose-${prevIndex}`, {
                opacity: 0,
                scale: 1.1,
                x: -30,
                duration: 1
            }, index * 2) // trigger at timeline sequence
            .fromTo(`.story-pose-${index}`, 
                { opacity: 0, scale: 0.9, x: 30 },
                { opacity: 1, scale: 1.0, x: 0, duration: 1 },
                `<`
            )
            // 2. Scroll content panel text focus
            .to(`.story-content-${prevIndex}`, {
                opacity: 0.2,
                y: -20,
                duration: 0.8
            }, index * 2)
            .fromTo(`.story-content-${index}`,
                { opacity: 0.1, y: 20 },
                { opacity: 1, y: 0, duration: 0.8 },
                `<`
            );
        });

        return () => {
            ScrollTrigger.getAll().forEach(t => t.kill());
        };
    }, []);

    return (
        <div ref={triggerRef} className="scroll-story-container">
            <div ref={sectionRef} className="scroll-story-viewport">
                
                {/* Background Grid & Ambient glows */}
                <div className="story-grid-bg" />
                <div className="story-glow-left" />
                <div className="story-glow-right" />

                <div className="story-content-grid">
                    
                    {/* LEFT SIDE: Scrolling Descriptions */}
                    <div className="story-left-panel">
                        <div className="section-label">
                            <div className="section-label-line" />
                            <span>The Story</span>
                        </div>
                        <h2 className="story-main-title">
                            Your desk is quietly<br />
                            <span className="accent-lime">fighting you.</span>
                        </h2>

                        <div className="story-scroller">
                            {PAINS.map((p, idx) => (
                                <div 
                                    className={`story-content-card story-content-${idx} ${idx === 0 ? 'active' : ''}`}
                                    key={p.title}
                                >
                                    <span className="story-emoji">{p.emoji}</span>
                                    <span className="story-tag">{p.tag}</span>
                                    <h3 className="story-title">{p.title}</h3>
                                    <p className="story-desc">{p.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* CENTER SIDE: Character Pinned Crossfades */}
                    <div className="story-center-panel">
                        <div className="camera-frame">
                            <div className="depth-grid-indicator" />
                            {PAINS.map((p, idx) => (
                                <img 
                                    key={p.title}
                                    src={p.pose} 
                                    alt={p.poseName} 
                                    className={`story-pose-image story-pose-${idx} ${idx === 0 ? 'active' : ''}`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* RIGHT SIDE: Cyber Diagnostics Overlay */}
                    <div className="story-right-panel">
                        <div className="hud-diagnostic-box">
                            <div className="hud-box-header">
                                <span className="hud-scanner-line" />
                                <h4>PHYSIOLOGICAL DIAGNOSTIC</h4>
                            </div>
                            <div className="hud-diagnostic-stats">
                                <div className="stat-entry">
                                    <span>FATIGUE RANGE</span>
                                    <span className="value text-warning">HIGH</span>
                                </div>
                                <div className="stat-entry">
                                    <span>SYSTEM DISRUPTION</span>
                                    <span className="value text-warning">82%</span>
                                </div>
                                <div className="stat-entry">
                                    <span>IMPACT ZONE</span>
                                    <span className="value text-accent">MUSCULOSKELETAL</span>
                                </div>
                            </div>
                            <div className="hud-box-footer">
                                <span>STATUS: SCROLL TO REVEAL</span>
                            </div>
                        </div>
                    </div>

                </div>

            </div>
        </div>
    );
}
