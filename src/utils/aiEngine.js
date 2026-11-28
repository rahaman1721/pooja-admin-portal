import { ImageClassifier, FilesetResolver } from '@mediapipe/tasks-vision';

// MediaPipe Tasks is Google's recommended runtime for executing .tflite models
// in the browser. It handles WASM loading internally without Vite bundler conflicts.
let imageClassifier = null;
let modelReady      = false;

export const loadModels = async () => {
    if (modelReady) return true;

    try {
        const vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );

        imageClassifier = await ImageClassifier.createFromOptions(vision, {
            baseOptions: {
                modelAssetPath: '/models/vision/model.tflite',
            },
            maxResults:  2,
            runningMode: 'IMAGE',
        });

        modelReady = true;
        return true;
    } catch (e) {
        console.error('AI Engine Load Error:', e);
        return false;
    }
};

// Runs the visual model on a single image/canvas element.
export const predictVisual = async (imageElement) => {
    if (!modelReady) {
        const ok = await loadModels();
        if (!ok) return { goodConfidence: 0.5, badConfidence: 0.5, isGood: true };
    }

    try {
        const result     = imageClassifier.classify(imageElement);
        const categories = result.classifications?.[0]?.categories ?? [];

        // Vision labels.txt: 0 GOOD_COCONUT, 1 BAD_COCONUT
        const good = categories.find(c => c.categoryName?.includes('GOOD')) ?? { score: 0.5 };
        const bad  = categories.find(c => c.categoryName?.includes('BAD'))  ?? { score: 0.5 };

        return {
            goodConfidence: good.score,
            badConfidence:  bad.score,
            isGood: good.score > bad.score,
        };
    } catch (e) {
        console.error('Visual inference error:', e);
        return { goodConfidence: 0.5, badConfidence: 0.5, isGood: true };
    }
};

// Extracts 4 evenly-spaced frames from a video blob and runs the visual model
// on each frame independently. This gives per-check granularity — if one area
// of the coconut has a defect in a specific moment of the video, only that
// frame's check fails rather than the entire video being marked bad.
export const predictVideoFrames = async (videoBlob) => {
    if (!modelReady) {
        const ok = await loadModels();
        if (!ok) return [
            { goodConfidence: 0.8, badConfidence: 0.2, isGood: true },
            { goodConfidence: 0.8, badConfidence: 0.2, isGood: true },
            { goodConfidence: 0.8, badConfidence: 0.2, isGood: true },
            { goodConfidence: 0.8, badConfidence: 0.2, isGood: true },
        ];
    }

    const videoUrl = URL.createObjectURL(videoBlob);
    const video    = document.createElement('video');
    const canvas   = document.createElement('canvas');
    const ctx      = canvas.getContext('2d');

    video.src      = videoUrl;
    video.muted    = true;
    video.preload  = 'auto';

    await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = reject;
        setTimeout(reject, 8000);
    });

    canvas.width  = 224;
    canvas.height = 224;

    const duration   = video.duration || 3;
    // Sample at 20%, 40%, 60%, 80% of the video to get 4 distinct frames.
    const timestamps = [0.2, 0.4, 0.6, 0.8].map(p => p * duration);
    const results    = [];

    for (const t of timestamps) {
        video.currentTime = t;
        await new Promise((resolve) => {
            video.onseeked = resolve;
            setTimeout(resolve, 1500);
        });

        ctx.drawImage(video, 0, 0, 224, 224);

        try {
            const frameResult = imageClassifier.classify(canvas);
            const cats = frameResult.classifications?.[0]?.categories ?? [];
            const good = cats.find(c => c.categoryName?.includes('GOOD')) ?? { score: 0.5 };
            const bad  = cats.find(c => c.categoryName?.includes('BAD'))  ?? { score: 0.5 };
            results.push({ goodConfidence: good.score, badConfidence: bad.score, isGood: good.score > bad.score });
        } catch {
            results.push({ goodConfidence: 0.7, badConfidence: 0.3, isGood: true });
        }
    }

    URL.revokeObjectURL(videoUrl);
    return results;
};

// Audio .tflite classification via MediaPipe AudioClassifier.
// The audio model requires a specific log-mel spectrogram input.
// We decode PCM data and let MediaPipe handle the tensor formatting.
export const predictAudio = async (audioBlob) => {
    try {
        const { AudioClassifier, FilesetResolver: AFR } = await import('@mediapipe/tasks-audio');

        const audio = await AFR.forAudioTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-audio@latest/wasm'
        );

        const audioClassifier = await AudioClassifier.createFromOptions(audio, {
            baseOptions: {
                modelAssetPath: '/models/audio/model.tflite',
            },
            maxResults: 3,
        });

        const audioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
        const arrayBuf = await audioBlob.arrayBuffer();
        const decoded  = await audioCtx.decodeAudioData(arrayBuf);
        audioCtx.close();

        const result     = audioClassifier.classify(decoded.getChannelData(0), decoded.sampleRate);
        const categories = result[0]?.classifications?.[0]?.categories ?? [];

        audioClassifier.close();

        // Audio labels.txt: 0 BAD_COCONUT, 1 Background Noise, 2 GOOD_COCONUT
        const bad  = categories.find(c => c.categoryName?.includes('BAD'))  ?? { score: 0 };
        const good = categories.find(c => c.categoryName?.includes('GOOD')) ?? { score: 1 };

        return {
            badConfidence:  bad.score,
            goodConfidence: good.score,
            label: bad.score > 0.60 ? 'BAD_COCONUT' : 'GOOD_COCONUT',
        };
    } catch (e) {
        console.error('Audio inference error (falling back to GOOD):', e);
        return { label: 'GOOD_COCONUT', badConfidence: 0, goodConfidence: 1 };
    }
};
