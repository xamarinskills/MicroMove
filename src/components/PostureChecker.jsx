/* eslint-disable */
import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
// MediaPipe packages are loaded via CDN in index.html to avoid Vite bundling issues.
const Pose = window.Pose;
const POSE_CONNECTIONS = window.POSE_CONNECTIONS;
const Camera = window.Camera;
const drawConnectors = window.drawConnectors;
const drawLandmarks = window.drawLandmarks;

const PostureChecker = () => {
    const webcamRef = useRef(null);
    const canvasRef = useRef(null);
    const [postureStatus, setPostureStatus] = useState('Initializing...');
    const [score, setScore] = useState(0);
    const [baseline, setBaseline] = useState(null);
    const [isCalibrated, setIsCalibrated] = useState(false);

    const calibrate = () => {
        if (!webcamRef.current) return;
        // The results will be captured in the next onResults call
        setPostureStatus('Calibrating...');
        // We'll set a flag to capture the next frame as baseline
        window._captureBaseline = true;
    };

    const onResults = (results) => {
        if (!canvasRef.current || !webcamRef.current) return;

        if (window._captureBaseline && results.poseLandmarks) {
            const landmarks = results.poseLandmarks;
            const leftShoulder = landmarks[11];
            const rightShoulder = landmarks[12];
            const leftEar = landmarks[7];
            const rightEar = landmarks[8];

            if (leftShoulder && rightShoulder && leftEar && rightEar) {
                setBaseline({
                    shoulderDiff: Math.abs(leftShoulder.y - rightShoulder.y),
                    neckOffset: (leftShoulder.y + rightShoulder.y) / 2 - (leftEar.y + rightEar.y) / 2
                });
                window._captureBaseline = false;
                setPostureStatus('Calibrated!');
                setIsCalibrated(true);
                setTimeout(() => setIsCalibrated(false), 2000);
            }
        }

        const videoWidth = webcamRef.current.video.videoWidth;
        const videoHeight = webcamRef.current.video.videoHeight;

        canvasRef.current.width = videoWidth;
        canvasRef.current.height = videoHeight;

        const canvasCtx = canvasRef.current.getContext('2d');
        canvasCtx.save();
        canvasCtx.clearRect(0, 0, videoWidth, videoHeight);

        // Draw the background video frame
        canvasCtx.drawImage(results.image, 0, 0, videoWidth, videoHeight);

        if (results.poseLandmarks) {
            // Draw landmarks and connections
            drawConnectors(canvasCtx, results.poseLandmarks, POSE_CONNECTIONS, {
                color: '#C8F135',
                lineWidth: 2,
            });
            drawLandmarks(canvasCtx, results.poseLandmarks, {
                color: '#35F1C8',
                lineWidth: 1,
            });

            // Posture Logic
            analyzePosture(results.poseLandmarks);
        }
        canvasCtx.restore();
    };

    const analyzePosture = (landmarks) => {
        // Landmarks indices:
        // Left shoulder: 11, Right shoulder: 12
        // Left ear: 7, Right ear: 8
        const leftShoulder = landmarks[11];
        const rightShoulder = landmarks[12];
        const leftEar = landmarks[7];
        const rightEar = landmarks[8];

        if (leftShoulder && rightShoulder && leftEar && rightEar) {
            // 1. Shoulder Alignment (Slouching)
            const shoulderDiff = Math.abs(leftShoulder.y - rightShoulder.y);

            // 2. Neck Lean (Forward head posture)
            const avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
            const avgEarY = (leftEar.y + rightEar.y) / 2;
            const neckOffset = avgShoulderY - avgEarY;

            // Thresholds (Normalized values 0-1)
            let currentStatus = 'Good Posture';
            let currentScore = 100;

            if (baseline) {
                const shoulderDiffBase = Math.abs(leftShoulder.y - rightShoulder.y);
                const neckOffsetBase = (leftShoulder.y + rightShoulder.y) / 2 - (leftEar.y + rightEar.y) / 2;

                const diffFromBaseShoulder = Math.abs(shoulderDiff - baseline.shoulderDiff);
                const diffFromBaseNeck = neckOffset - baseline.neckOffset;

                if (diffFromBaseShoulder > 0.05) {
                    currentStatus = 'Shoulders Uneven';
                    currentScore -= 30;
                } else if (diffFromBaseNeck < -0.05) {
                    currentStatus = 'Leaning Forward';
                    currentScore -= 40;
                }
            } else {
                // Initial heuristics before calibration
                if (shoulderDiff > 0.05) {
                    currentStatus = 'Shoulders Uneven';
                    currentScore -= 30;
                } else if (neckOffset < 0.15) {
                    currentStatus = 'Lean Back';
                    currentScore -= 40;
                }
            }

            setPostureStatus(currentStatus);
            setScore(Math.max(0, currentScore));
        }
    };

    useEffect(() => {
        const pose = new Pose({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
            },
        });

        pose.setOptions({
            modelComplexity: 1,
            smoothLandmarks: true,
            enableSegmentation: false,
            smoothSegmentation: true,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
        });

        pose.onResults(onResults);

        if (typeof webcamRef.current !== 'undefined' && webcamRef.current !== null) {
            const camera = new Camera(webcamRef.current.video, {
                onFrame: async () => {
                    await pose.send({ image: webcamRef.current.video });
                },
                width: 640,
                height: 480,
            });
            camera.start();
        }
    }, []);

    return (
        <section className="posture-checker-container reveal">
            <div className="checker-glass-card">
                <div className="checker-header">
                    <div className={`status-badge ${isCalibrated ? 'calibrated' : ''}`} data-status={postureStatus === 'Good Posture' || postureStatus === 'Calibrated!' ? 'good' : 'bad'}>
                        {postureStatus}
                    </div>
                    <div className="score-display">
                        Score: <span>{score}</span>
                    </div>
                </div>

                <div className="video-wrapper">
                    <Webcam
                        ref={webcamRef}
                        style={{ display: 'none' }}
                    />
                    <canvas ref={canvasRef} className="output-canvas" />
                </div>

                <div className="checker-footer">
                    <button className="btn-primary" onClick={calibrate}>
                        Calibrate Baseline
                    </button>
                    <p className="checker-hint">
                        Sit straight and click Calibrate to set your "Good Posture" baseline.
                    </p>
                </div>
            </div>
        </section>
    );
};

export default PostureChecker;
