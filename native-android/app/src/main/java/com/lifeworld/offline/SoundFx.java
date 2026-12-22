package com.lifeworld.offline;

import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;

/**
 * Pure procedural Android AudioTrack sound synthesizer — zero external audio files.
 */
public class SoundFx {
    public static boolean muted = false;

    public static void playTone(final double freq, final int durationMs, final double volume) {
        if (muted) return;
        new Thread(() -> {
            try {
                int sampleRate = 16000;
                int numSamples = (int) (sampleRate * (durationMs / 1000.0));
                short[] buffer = new short[numSamples];
                for (int i = 0; i < numSamples; i++) {
                    double env = 1.0 - (i / (double) numSamples);
                    double val = Math.sin(2.0 * Math.PI * i * freq / sampleRate) * env * volume;
                    buffer[i] = (short) (val * Short.MAX_VALUE);
                }
                AudioTrack track = new AudioTrack(
                    AudioManager.STREAM_MUSIC,
                    sampleRate,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,
                    buffer.length * 2,
                    AudioTrack.MODE_STATIC
                );
                track.write(buffer, 0, buffer.length);
                track.play();
                Thread.sleep(durationMs + 30);
                track.release();
            } catch (Exception ignored) {}
        }).start();
    }

    public static void click() { playTone(560, 45, 0.18); }
    public static void cash() {
        playTone(880, 90, 0.25);
        playTone(1320, 140, 0.22);
    }
    public static void reward() {
        playTone(523, 90, 0.22);
        playTone(659, 100, 0.22);
        playTone(784, 150, 0.24);
    }
    public static void door() { playTone(360, 110, 0.2); }
    public static void pet() { playTone(680, 90, 0.2); }
    public static void water() { playTone(480, 80, 0.16); }
}
