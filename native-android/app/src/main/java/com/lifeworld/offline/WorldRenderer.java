package com.lifeworld.offline;

import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.opengl.Matrix;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

/**
 * Pure OpenGL ES 2.0 3D Open-World Renderer for LIFE WORLD.
 * ZERO WebView, ZERO external libraries, ZERO internet — runs smoothly on Android 9 OILSKY M303-PRO.
 */
public class WorldRenderer implements GLSurfaceView.Renderer {
    public interface Listener {
        void onNearbyChanged(GameState.LocationDef loc);
    }

    private static final float HOME_OX = 220f, HOME_OZ = 220f;

    private static final String VS =
        "uniform mat4 uMVP;" +
        "uniform mat4 uModel;" +
        "uniform vec3 uLightDir;" +
        "attribute vec4 aPos;" +
        "attribute vec3 aNorm;" +
        "varying float vLight;" +
        "varying float vDist;" +
        "void main() {" +
        "  vec4 world = uModel * aPos;" +
        "  gl_Position = uMVP * aPos;" +
        "  vec3 n = normalize(mat3(uModel) * aNorm);" +
        "  float diff = max(dot(n, normalize(uLightDir)), 0.0);" +
        "  vLight = 0.42 + diff * 0.58 + (n.y * 0.12);" +
        "  vDist = length(gl_Position.xyz);" +
        "}";

    private static final String FS =
        "precision mediump float;" +
        "uniform vec4 uColor;" +
        "uniform vec3 uFogColor;" +
        "uniform float uFogDensity;" +
        "uniform float uEmissive;" +
        "varying float vLight;" +
        "varying float vDist;" +
        "void main() {" +
        "  vec3 lit = uColor.rgb * max(vLight, uEmissive);" +
        "  float fog = clamp(1.0 - exp(-vDist * uFogDensity), 0.0, 0.85);" +
        "  gl_FragColor = vec4(mix(lit, uFogColor, fog), uColor.a);" +
        "}";

    private final GameState state;
    private final Listener listener;

    private int program;
    private int uMVP, uModel, uLightDir, uColor, uFogColor, uFogDensity, uEmissive;
    private int aPos, aNorm;

    private FloatBuffer cubeVerts, cubeNorms;
    private int cubeCount = 36;
    private FloatBuffer pyrVerts, pyrNorms;
    private int pyrCount = 18;

    private final float[] proj = new float[16];
    private final float[] view = new float[16];
    private final float[] vp = new float[16];
    private final float[] model = new float[16];
    private final float[] mvp = new float[16];
    private final float[] tmp = new float[16];

    // Live input state
    public volatile float joyX = 0f, joyY = 0f;
    public volatile boolean runPressed = false;
    public volatile float camYaw = 0f;
    public volatile float camPitch = 0.46f;
    public volatile float planeBoost = 0f;

    private float walkPhase = 0f;
    private float worldTime = 0f;
    private float titleAngle = 0.4f;
    private long lastNs = 0;
    private String lastNearbyId = null;

    // Smoothed camera & pet
    private float camX = -30f, camY = 14f, camZ = 38f;
    private float petX = -32f, petZ = 22f;

    public WorldRenderer(GameState state, Listener listener) {
        this.state = state;
        this.listener = listener;
        buildUnitCube();
        buildUnitPyramid();
    }

    private void buildUnitCube() {
        float[] v = {
            // Front (+Z)
            -0.5f,-0.5f, 0.5f,  0.5f,-0.5f, 0.5f,  0.5f, 0.5f, 0.5f,
            -0.5f,-0.5f, 0.5f,  0.5f, 0.5f, 0.5f, -0.5f, 0.5f, 0.5f,
            // Back (-Z)
             0.5f,-0.5f,-0.5f, -0.5f,-0.5f,-0.5f, -0.5f, 0.5f,-0.5f,
             0.5f,-0.5f,-0.5f, -0.5f, 0.5f,-0.5f,  0.5f, 0.5f,-0.5f,
            // Left (-X)
            -0.5f,-0.5f,-0.5f, -0.5f,-0.5f, 0.5f, -0.5f, 0.5f, 0.5f,
            -0.5f,-0.5f,-0.5f, -0.5f, 0.5f, 0.5f, -0.5f, 0.5f,-0.5f,
            // Right (+X)
             0.5f,-0.5f, 0.5f,  0.5f,-0.5f,-0.5f,  0.5f, 0.5f,-0.5f,
             0.5f,-0.5f, 0.5f,  0.5f, 0.5f,-0.5f,  0.5f, 0.5f, 0.5f,
            // Top (+Y)
            -0.5f, 0.5f, 0.5f,  0.5f, 0.5f, 0.5f,  0.5f, 0.5f,-0.5f,
            -0.5f, 0.5f, 0.5f,  0.5f, 0.5f,-0.5f, -0.5f, 0.5f,-0.5f,
            // Bottom (-Y)
            -0.5f,-0.5f,-0.5f,  0.5f,-0.5f,-0.5f,  0.5f,-0.5f, 0.5f,
            -0.5f,-0.5f,-0.5f,  0.5f,-0.5f, 0.5f, -0.5f,-0.5f, 0.5f
        };
        float[] n = {
            0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1,
            0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
            -1,0,0, -1,0,0, -1,0,0, -1,0,0, -1,0,0, -1,0,0,
            1,0,0, 1,0,0, 1,0,0, 1,0,0, 1,0,0, 1,0,0,
            0,1,0, 0,1,0, 0,1,0, 0,1,0, 0,1,0, 0,1,0,
            0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0
        };
        cubeVerts = toBuffer(v);
        cubeNorms = toBuffer(n);
    }

    private void buildUnitPyramid() {
        float[] v = {
            // Front
            -0.5f, 0f, 0.5f,  0.5f, 0f, 0.5f,  0f, 1f, 0f,
            // Right
             0.5f, 0f, 0.5f,  0.5f, 0f,-0.5f,  0f, 1f, 0f,
            // Back
             0.5f, 0f,-0.5f, -0.5f, 0f,-0.5f,  0f, 1f, 0f,
            // Left
            -0.5f, 0f,-0.5f, -0.5f, 0f, 0.5f,  0f, 1f, 0f,
            // Base
            -0.5f, 0f,-0.5f,  0.5f, 0f,-0.5f,  0.5f, 0f, 0.5f,
            -0.5f, 0f,-0.5f,  0.5f, 0f, 0.5f, -0.5f, 0f, 0.5f
        };
        float[] n = {
            0,0.45f,0.89f, 0,0.45f,0.89f, 0,0.45f,0.89f,
            0.89f,0.45f,0, 0.89f,0.45f,0, 0.89f,0.45f,0,
            0,0.45f,-0.89f, 0,0.45f,-0.89f, 0,0.45f,-0.89f,
            -0.89f,0.45f,0, -0.89f,0.45f,0, -0.89f,0.45f,0,
            0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0
        };
        pyrVerts = toBuffer(v);
        pyrNorms = toBuffer(n);
    }

    private FloatBuffer toBuffer(float[] data) {
        ByteBuffer bb = ByteBuffer.allocateDirect(data.length * 4).order(ByteOrder.nativeOrder());
        FloatBuffer fb = bb.asFloatBuffer();
        fb.put(data).position(0);
        return fb;
    }

    private int compileShader(int type, String src) {
        int s = GLES20.glCreateShader(type);
        GLES20.glShaderSource(s, src);
        GLES20.glCompileShader(s);
        return s;
    }

    @Override
    public void onSurfaceCreated(GL10 gl, EGLConfig config) {
        GLES20.glEnable(GLES20.GL_DEPTH_TEST);
        int vs = compileShader(GLES20.GL_VERTEX_SHADER, VS);
        int fs = compileShader(GLES20.GL_FRAGMENT_SHADER, FS);
        program = GLES20.glCreateProgram();
        GLES20.glAttachShader(program, vs);
        GLES20.glAttachShader(program, fs);
        GLES20.glLinkProgram(program);
        GLES20.glUseProgram(program);

        uMVP = GLES20.glGetUniformLocation(program, "uMVP");
        uModel = GLES20.glGetUniformLocation(program, "uModel");
        uLightDir = GLES20.glGetUniformLocation(program, "uLightDir");
        uColor = GLES20.glGetUniformLocation(program, "uColor");
        uFogColor = GLES20.glGetUniformLocation(program, "uFogColor");
        uFogDensity = GLES20.glGetUniformLocation(program, "uFogDensity");
        uEmissive = GLES20.glGetUniformLocation(program, "uEmissive");
        aPos = GLES20.glGetAttribLocation(program, "aPos");
        aNorm = GLES20.glGetAttribLocation(program, "aNorm");
        lastNs = System.nanoTime();
    }

    @Override
    public void onSurfaceChanged(GL10 gl, int width, int height) {
        GLES20.glViewport(0, 0, width, Math.max(1, height));
        float aspect = width / (float) Math.max(1, height);
        Matrix.perspectiveM(proj, 0, 52f, aspect, 0.5f, 320f);
    }

    private void drawBox(float x, float y, float z, float sx, float sy, float sz, float rotY, int color, float emissive) {
        Matrix.setIdentityM(model, 0);
        Matrix.translateM(model, 0, x, y, z);
        if (rotY != 0f) Matrix.rotateM(model, 0, rotY * 57.29578f, 0f, 1f, 0f);
        Matrix.scaleM(model, 0, sx, sy, sz);
        Matrix.multiplyMM(mvp, 0, vp, 0, model, 0);
        GLES20.glUniformMatrix4fv(uModel, 1, false, model, 0);
        GLES20.glUniformMatrix4fv(uMVP, 1, false, mvp, 0);
        float a = ((color >> 24) & 0xFF) / 255f;
        float r = ((color >> 16) & 0xFF) / 255f;
        float g = ((color >> 8) & 0xFF) / 255f;
        float b = (color & 0xFF) / 255f;
        GLES20.glUniform4f(uColor, r, g, b, a <= 0f ? 1f : a);
        GLES20.glUniform1f(uEmissive, emissive);
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, 0, cubeVerts);
        GLES20.glVertexAttribPointer(aNorm, 3, GLES20.GL_FLOAT, false, 0, cubeNorms);
        GLES20.glEnableVertexAttribArray(aPos);
        GLES20.glEnableVertexAttribArray(aNorm);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, cubeCount);
    }

    private void drawPyramid(float x, float y, float z, float sx, float sy, float sz, float rotY, int color) {
        Matrix.setIdentityM(model, 0);
        Matrix.translateM(model, 0, x, y, z);
        if (rotY != 0f) Matrix.rotateM(model, 0, rotY * 57.29578f, 0f, 1f, 0f);
        Matrix.scaleM(model, 0, sx, sy, sz);
        Matrix.multiplyMM(mvp, 0, vp, 0, model, 0);
        GLES20.glUniformMatrix4fv(uModel, 1, false, model, 0);
        GLES20.glUniformMatrix4fv(uMVP, 1, false, mvp, 0);
        float r = ((color >> 16) & 0xFF) / 255f;
        float g = ((color >> 8) & 0xFF) / 255f;
        float b = (color & 0xFF) / 255f;
        GLES20.glUniform4f(uColor, r, g, b, 1f);
        GLES20.glUniform1f(uEmissive, 0f);
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, 0, pyrVerts);
        GLES20.glVertexAttribPointer(aNorm, 3, GLES20.GL_FLOAT, false, 0, pyrNorms);
        GLES20.glEnableVertexAttribArray(aPos);
        GLES20.glEnableVertexAttribArray(aNorm);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, pyrCount);
    }

    public void teleportTo(float x, float z, boolean inside) {
        state.insideHome = inside;
        if (inside) {
            state.playerX = HOME_OX;
            state.playerZ = HOME_OZ + 2.5f;
            state.playerYaw = 3.14f;
            camYaw = 3.14f;
        } else {
            state.playerX = x;
            state.playerZ = z;
        }
    }

    @Override
    public void onDrawFrame(GL10 gl) {
        long now = System.nanoTime();
        float dt = Math.min(0.05f, Math.max(0.001f, (now - lastNs) / 1_000_000_000f));
        lastNs = now;
        worldTime += dt;

        // Day/night progression
        if (state.started && !state.timePaused) {
            state.timeMinutes += dt * 3.0f;
            if (state.timeMinutes >= 1440f) {
                state.timeMinutes -= 1440f;
                state.day += 1;
                state.dailyIncome = 0;
                state.dailyExpenses = 0;
            }
        }
        if (planeBoost > 0f) planeBoost = Math.max(0f, planeBoost - dt * 0.2f);

        updatePlayer(dt);

        // Sky & lighting colors based on time of day
        float h = (state.timeMinutes % 1440f) / 60f;
        boolean night = h >= 20.5f || h < 5.5f;
        boolean evening = h >= 17f && h < 20.5f;
        float skyR, skyG, skyB, lightX = 0.6f, lightY = 1.0f, lightZ = 0.45f;
        float glow = 0f;
        if (night) {
            skyR = 0.11f; skyG = 0.18f; skyB = 0.31f; glow = 1.0f;
        } else if (evening) {
            skyR = 0.87f; skyG = 0.60f; skyB = 0.42f; lightX = -0.8f; lightY = 0.45f; glow = 0.65f;
        } else {
            skyR = 0.56f; skyG = 0.78f; skyB = 0.93f; glow = 0f;
        }

        GLES20.glClearColor(skyR, skyG, skyB, 1f);
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT | GLES20.GL_DEPTH_BUFFER_BIT);
        GLES20.glUseProgram(program);
        GLES20.glUniform3f(uLightDir, lightX, lightY, lightZ);
        GLES20.glUniform3f(uFogColor, skyR, skyG, skyB);
        GLES20.glUniform1f(uFogDensity, state.insideHome ? 0.002f : 0.0056f);

        updateCamera(dt);
        Matrix.setLookAtM(view, 0, camX, camY, camZ,
            state.started ? state.playerX : 0f,
            state.started ? 1.8f : 2.5f,
            state.started ? state.playerZ : -4f,
            0f, 1f, 0f);
        Matrix.multiplyMM(vp, 0, proj, 0, view, 0);

        if (state.insideHome) {
            drawHomeInterior();
        } else {
            drawCityWorld(glow);
        }

        // Player character
        float swing = (Math.hypot(joyX, joyY) > 0.1f && state.activeVehicle.equals("none"))
            ? (float) Math.sin(walkPhase) * 0.45f : 0f;
        drawCharacter(state.playerX, state.playerZ, state.playerYaw,
            state.skinTone, state.hairColor, state.topColor, state.bottomColor, state.isDress, swing,
            !state.insideHome && !state.activeVehicle.equals("none") ? 0.35f : 0f);

        // Drivable vehicle under player
        if (!state.insideHome && !state.activeVehicle.equals("none")) {
            drawVehicle(state.playerX, state.playerZ, state.playerYaw, state.activeVehicle, 0xFF2F7299);
        }

        // Adopted pet companion follows player
        if (state.adoptedPetSpecies != null && !state.insideHome) {
            float tx = state.playerX - (float) Math.sin(state.playerYaw) * 2.1f;
            float tz = state.playerZ - (float) Math.cos(state.playerYaw) * 2.1f;
            petX += (tx - petX) * Math.min(1f, dt * 3.5f);
            petZ += (tz - petZ) * Math.min(1f, dt * 3.5f);
            drawBox(petX, 0.35f, petZ, 0.55f, 0.42f, 0.72f, state.playerYaw, state.adoptedPetColor, 0f);
            drawBox(petX, 0.62f, petZ + 0.3f, 0.42f, 0.38f, 0.4f, state.playerYaw, state.adoptedPetColor, 0f);
        }
    }

    private void updatePlayer(float dt) {
        if (!state.started) return;
        float mag = (float) Math.hypot(joyX, joyY);
        if (mag > 0.08f) {
            float nx = joyX / Math.max(1f, mag);
            float nz = joyY / Math.max(1f, mag);
            float s = (float) Math.sin(camYaw);
            float c = (float) Math.cos(camYaw);
            float wx = nx * c + nz * s;
            float wz = -nx * s + nz * c;
            float speed = runPressed ? 11.5f : 7.0f;
            if (!state.insideHome) {
                if (state.activeVehicle.equals("bicycle")) speed = 13.5f;
                else if (state.activeVehicle.equals("scooter")) speed = 16.5f;
                else if (state.activeVehicle.equals("car")) speed = 22.0f;
            }
            state.playerX += wx * speed * dt;
            state.playerZ += wz * speed * dt;
            if (state.insideHome) {
                state.playerX = Math.max(HOME_OX - 5f, Math.min(HOME_OX + 5f, state.playerX));
                state.playerZ = Math.max(HOME_OZ - 4f, Math.min(HOME_OZ + 4f, state.playerZ));
            } else {
                state.playerX = Math.max(-72f, Math.min(72f, state.playerX));
                state.playerZ = Math.max(-68f, Math.min(50f, state.playerZ));
            }
            state.playerYaw = (float) Math.atan2(wx, wz);
            walkPhase += dt * (runPressed ? 13f : 9f);
        }

        // Detect nearest building door
        GameState.LocationDef best = null;
        if (state.insideHome) {
            best = GameState.LOCATIONS[0];
        } else {
            float bestDist = 11.5f;
            for (GameState.LocationDef loc : GameState.LOCATIONS) {
                float d = (float) Math.hypot(state.playerX - loc.doorX, state.playerZ - loc.doorZ);
                if (d < bestDist) {
                    bestDist = d;
                    best = loc;
                }
            }
        }
        String nextId = best == null ? null : best.id;
        if ((nextId == null && lastNearbyId != null) || (nextId != null && !nextId.equals(lastNearbyId))) {
            lastNearbyId = nextId;
            listener.onNearbyChanged(best);
        }
    }

    private void updateCamera(float dt) {
        if (!state.started) {
            titleAngle += dt * 0.14f;
            camX = (float) Math.cos(titleAngle) * 62f;
            camY = 30f;
            camZ = (float) Math.sin(titleAngle) * 62f;
            return;
        }
        float dist = state.insideHome ? 12f : 18.5f;
        float h = state.insideHome ? 8.2f : (float) Math.sin(camPitch) * dist + 2.4f;
        float horiz = state.insideHome ? 9.5f : (float) Math.cos(camPitch) * dist;
        float tx = state.playerX + (float) Math.sin(camYaw) * horiz;
        float tz = state.playerZ + (float) Math.cos(camYaw) * horiz;
        float k = Math.min(1f, dt * 6.5f);
        camX += (tx - camX) * k;
        camY += (h - camY) * k;
        camZ += (tz - camZ) * k;
    }

    private void drawCityWorld(float glow) {
        // Ocean & island
        drawBox(0f, -0.9f, 0f, 360f, 0.5f, 360f, 0f, 0xFF3390B4, 0f);
        drawBox(0f, -0.45f, -6f, 168f, 0.9f, 146f, 0f, 0xFF6DA35B, 0f);

        // Distant hills
        drawPyramid(-95f, -0.5f, -72f, 44f, 22f, 38f, 0.3f, 0xFF568A52);
        drawPyramid(28f, -0.5f, -96f, 56f, 26f, 42f, 0.1f, 0xFF568A52);
        drawPyramid(98f, -0.5f, -64f, 46f, 20f, 40f, 0.4f, 0xFF4F824C);

        // Roads grid + lane dashes
        drawBox(0f, 0.04f, -24f, 114f, 0.08f, 6.8f, 0f, 0xFF404752, 0f);
        drawBox(0f, 0.04f, 24f, 114f, 0.08f, 6.8f, 0f, 0xFF404752, 0f);
        drawBox(-32f, 0.04f, 0f, 6.8f, 0.08f, 56f, 0f, 0xFF404752, 0f);
        drawBox(32f, 0.04f, 0f, 6.8f, 0.08f, 56f, 0f, 0xFF404752, 0f);
        drawBox(0f, 0.04f, -4f, 64f, 0.08f, 5.4f, 0f, 0xFF404752, 0f);
        for (int i = -50; i <= 50; i += 8) {
            drawBox(i, 0.09f, -24f, 3.2f, 0.02f, 0.28f, 0f, 0xFFF0CF65, 0.15f);
            drawBox(i, 0.09f, 24f, 3.2f, 0.02f, 0.28f, 0f, 0xFFF0CF65, 0.15f);
        }

        // Beach & pier & lighthouse & boat
        drawBox(34f, 0.03f, 48f, 64f, 0.14f, 30f, 0f, 0xFFE5CF9C, 0f);
        drawBox(28f, 0.26f, 58f, 4.4f, 0.3f, 14f, 0f, 0xFFB88C5E, 0f);
        drawBox(60f, 5.5f, 46f, 3.2f, 11f, 3.2f, 0f, 0xFFF8FAFC, 0f);
        drawBox(60f, 5.0f, 46f, 3.4f, 2.2f, 3.4f, 0f, 0xFFC4453A, 0f);
        drawBox(60f, 11.4f, 46f, 2.6f, 1.4f, 2.6f, 0f, 0xFFFFE57F, 0.85f);
        float bob = (float) Math.sin(worldTime * 1.5f) * 0.2f;
        drawBox(42f, 0.1f + bob, 66f, 2.8f, 0.8f, 6.2f, 0.2f, 0xFFF8FAFC, 0f);
        drawBox(42f, 2.8f + bob, 66f, 0.2f, 4.8f, 2.8f, 0.2f, 0xFFFFF7ED, 0f);

        // Central park plaza & fountain
        drawBox(0f, 0.06f, 0f, 18f, 0.12f, 18f, 0f, 0xFFD8D2C7, 0f);
        drawBox(0f, 0.55f, 0f, 5.6f, 0.9f, 5.6f, 0f, 0xFFCBC4B8, 0f);
        drawBox(0f, 1.0f, 0f, 4.6f, 0.22f, 4.6f, 0f, 0xFF45A8CC, 0f);
        drawBox(0f, 2.0f, 0f, 1.1f, 2.4f, 1.1f, 0f, 0xFFD8D4CC, 0f);
        for (int i = 0; i < 6; i++) {
            float t = (worldTime * 1.4f + i / 6f) % 1f;
            float a = (float) (i * Math.PI / 3.0);
            drawBox((float) Math.cos(a) * t * 2.1f, 3.0f + (float) Math.sin(t * 3.14f) * 1.4f - t * 1.8f,
                (float) Math.sin(a) * t * 2.1f, 0.28f, 0.28f, 0.28f, 0f, 0xFFBFEFFF, 0.4f);
        }

        // All city buildings
        for (GameState.LocationDef loc : GameState.LOCATIONS) {
            if (loc.isOpenAir) continue;
            // Sidewalk pad
            drawBox(loc.x, 0.1f, loc.z, loc.w + 2.2f, 0.2f, loc.d + 2.2f, 0f, 0xFFCBC4B8, 0f);
            // Main body
            drawBox(loc.x, loc.h / 2f + 0.2f, loc.z, loc.w, loc.h, loc.d, 0f, loc.color, 0f);
            // Roof
            if (loc.id.equals("home") || loc.id.equals("bakery") || loc.id.equals("pet_clinic")) {
                drawPyramid(loc.x, loc.h + 0.2f, loc.z, loc.w + 1.4f, 3.6f, loc.d + 1.4f, 0f, loc.accent);
            } else {
                drawBox(loc.x, loc.h + 0.5f, loc.z, loc.w + 0.6f, 0.7f, loc.d + 0.6f, 0f, loc.accent, 0f);
            }
            // Front door & glowing beacon
            drawBox(loc.x, 1.6f, loc.z + loc.d / 2f + 0.08f, 2.2f, 2.8f, 0.2f, 0f, 0xFF5D3D27, 0f);
            drawBox(loc.doorX, 0.14f, loc.doorZ, 2.4f, 0.08f, 2.4f, 0f, loc.accent, 0.55f);
            // Windows
            int winCol = glow > 0.1f ? 0xFFFFD580 : 0xFF9FD0EB;
            int rows = loc.id.equals("hotel") ? 3 : 1;
            for (int r = 0; r < rows; r++) {
                drawBox(loc.x - loc.w * 0.28f, 2.7f + r * 3.2f, loc.z + loc.d / 2f + 0.08f, 1.6f, 1.6f, 0.14f, 0f, winCol, glow);
                drawBox(loc.x + loc.w * 0.28f, 2.7f + r * 3.2f, loc.z + loc.d / 2f + 0.08f, 1.6f, 1.6f, 0.14f, 0f, winCol, glow);
            }
            // Airport control tower
            if (loc.id.equals("airport")) {
                drawBox(loc.x + loc.w * 0.36f, 7.5f, loc.z - 2f, 2.6f, 15f, 2.6f, 0f, 0xFFE6EDF2, 0f);
                drawBox(loc.x + loc.w * 0.36f, 15.5f, loc.z - 2f, 4.2f, 2.2f, 4.2f, 0f, winCol, 0.4f + glow * 0.4f);
            }
            // Hotel swimming pool
            if (loc.id.equals("hotel")) {
                drawBox(loc.x, 0.16f, loc.z + loc.d / 2f + 4.2f, 8.2f, 0.26f, 4.8f, 0f, 0xFF39A7CC, 0.1f);
            }
        }

        // Airport runway & flying airplane
        drawBox(38f, 0.06f, -62f, 68f, 0.08f, 9f, 0f, 0xFF333B45, 0f);
        float cycle = (worldTime * (0.45f + planeBoost * 1.3f)) % 18f;
        float px = cycle < 9f ? 10f + (cycle / 9f) * 85f : -65f + ((cycle - 9f) / 9f) * 75f;
        float py = cycle < 9f ? Math.max(0.8f, (cycle - 2.5f) * 3.8f) : Math.max(0.8f, (9f - cycle) * 2.5f);
        drawBox(px, py, -62f, 9.5f, 1.6f, 1.7f, 0f, 0xFFF1F5F9, 0.1f);
        drawBox(px, py, -62f, 2.4f, 0.3f, 10.6f, 0f, 0xFFE2E8F0, 0f);
        drawBox(px - 4.4f, py + 1.4f, -62f, 1.8f, 2.2f, 0.3f, 0f, 0xFF29628F, 0f);

        // Magic Garden / Farm live 3D crop plots + windmill
        drawBox(-55f, 4.0f, -48f, 2.6f, 8f, 2.6f, 0f, 0xFFD9CBB3, 0f);
        drawBox(-55f, 7.6f, -46.4f, 0.65f, 6.2f, 0.2f, worldTime * 0.9f, 0xFFB5543E, 0f);
        drawBox(-55f, 7.6f, -46.4f, 6.2f, 0.65f, 0.2f, worldTime * 0.9f, 0xFFB5543E, 0f);
        for (int i = 0; i < state.farmPlots.size(); i++) {
            GameState.FarmPlot fp = state.farmPlots.get(i);
            if (!fp.unlocked) continue;
            float bx = -49f + (i % 4) * 3.6f;
            float bz = -46f + (i / 4) * 3.6f;
            drawBox(bx, 0.14f, bz, 2.7f, 0.22f, 2.7f, 0f, 0xFF735134, 0f);
            if (fp.cropId != null) {
                float gh = 0.25f + (fp.growth / 100f) * 1.15f;
                drawBox(bx - 0.55f, 0.24f + gh / 2f, bz, 0.35f, gh, 0.35f, 0f, 0xFF458C44, 0f);
                drawBox(bx + 0.55f, 0.24f + gh / 2f, bz, 0.35f, gh, 0.35f, 0f, 0xFF458C44, 0f);
                if (fp.growth >= 100f) {
                    int cc = fp.cropId.equals("carrot") ? 0xFFD96F2B
                        : fp.cropId.equals("tomato") ? 0xFFC9433B
                        : fp.cropId.equals("strawberry") ? 0xFFD64564 : 0xFFD9A83B;
                    drawBox(bx, 0.24f + gh + 0.25f, bz, 0.55f, 0.55f, 0.55f, 0f, cc, 0.15f);
                }
            }
        }

        // Animal Park roaming pets
        for (int i = 0; i < 4; i++) {
            float a = worldTime * (0.45f + i * 0.1f) + i * 1.5f;
            float ax = -46f + (float) Math.cos(a) * (2.5f + i * 0.8f);
            float az = 8f + (float) Math.sin(a) * (2.5f + i * 0.8f);
            int ac = i == 0 ? 0xFFB8834B : i == 1 ? 0xFFD98F52 : i == 2 ? 0xFFF2EDE4 : 0xFF4A9EC7;
            drawBox(ax, 0.45f + (float) Math.abs(Math.sin(worldTime * 4f + i)) * 0.16f, az, 0.65f, 0.5f, 0.85f, -a, ac, 0f);
        }

        // Trees
        float[][] trees = {
            {-60,28}, {-54,38}, {-26,38}, {-12,38}, {14,34}, {-60,-24}, {-60,-4},
            {60,4}, {62,-28}, {-9,-9}, {9,-9}, {-9,9}, {9,9}
        };
        for (float[] t : trees) {
            drawBox(t[0], 1.5f, t[1], 0.7f, 3.0f, 0.7f, 0f, 0xFF704D30, 0f);
            drawBox(t[0], 3.8f, t[1], 3.0f, 2.8f, 3.0f, 0.4f, 0xFF4D9150, 0f);
        }

        // Streetlamps
        float[][] lamps = {{-14,-20},{14,-20},{-14,20},{14,20},{-28,0},{28,0}};
        for (float[] lp : lamps) {
            drawBox(lp[0], 2.5f, lp[1], 0.28f, 5.0f, 0.28f, 0f, 0xFF334155, 0f);
            drawBox(lp[0], 5.1f, lp[1], 0.65f, 0.65f, 0.65f, 0f, 0xFFFFE599, 0.25f + glow * 0.9f);
        }

        // Traffic cars looping the main road
        int[] carColors = {0xFFC94C4C, 0xFF3C7DA6, 0xFF4A8F63, 0xFFD9A43B};
        for (int i = 0; i < 4; i++) {
            float a = worldTime * 0.26f + i * 1.57f;
            float cx = (float) Math.cos(a) * 32f;
            float cz = (float) Math.sin(a) * 24f;
            float nx = (float) Math.cos(a + 0.05f) * 32f;
            float nz = (float) Math.sin(a + 0.05f) * 24f;
            drawVehicle(cx, cz, (float) Math.atan2(nx - cx, nz - cz), "car", carColors[i]);
        }

        // Walking NPC pedestrians
        int[] npcCols = {0xFF3B759C, 0xFFC75D4F, 0xFF4E8F64, 0xFFCF9334, 0xFF7E5A96, 0xFFB8687D};
        for (int i = 0; i < 6; i++) {
            float a = worldTime * (0.18f + i * 0.03f) + i * 1.05f;
            float nx = (float) Math.cos(a) * (10f + (i % 3) * 8f);
            float nz = (float) Math.sin(a) * (10f + (i % 3) * 6f);
            drawCharacter(nx, nz, -a, 0xFFE5B892, 0xFF3A281D, npcCols[i], 0xFF334155, i % 3 == 0,
                (float) Math.sin(worldTime * 7f + i) * 0.42f, 0f);
        }
    }

    private void drawHomeInterior() {
        float scale = state.homeTier == 3 ? 1.32f : state.homeTier == 2 ? 1.16f : 1f;
        float fw = 12f * scale, fd = 10f * scale;
        drawBox(HOME_OX, -0.1f, HOME_OZ, fw, 0.2f, fd, 0f, state.floorColor, 0.1f);
        drawBox(HOME_OX, 2.2f, HOME_OZ - fd / 2f, fw, 4.4f, 0.3f, 0f, state.wallColor, 0.15f);
        drawBox(HOME_OX - fw / 2f, 2.2f, HOME_OZ, 0.3f, 4.4f, fd, 0f, state.wallColor, 0.12f);
        drawBox(HOME_OX + fw / 2f, 2.2f, HOME_OZ, 0.3f, 4.4f, fd, 0f, state.wallColor, 0.12f);
        drawBox(HOME_OX, 2.4f, HOME_OZ - fd / 2f + 0.18f, 3.0f, 1.8f, 0.12f, 0f, 0xFFA6E0FF, 0.65f);

        for (GameState.FurnitureItem fi : state.furniture) {
            float fx = HOME_OX + fi.x;
            float fz = HOME_OZ + fi.z;
            if (fi.type.equals("bed")) {
                drawBox(fx, 0.42f, fz, 2.1f, 0.62f, 2.5f, fi.rot, 0xFF5C82A8, 0f);
                drawBox(fx, 0.85f, fz - 1.1f, 2.1f, 0.9f, 0.25f, fi.rot, 0xFF6E492C, 0f);
            } else if (fi.type.equals("sofa")) {
                drawBox(fx, 0.35f, fz, 2.5f, 0.55f, 1.0f, fi.rot, 0xFF5E7F6D, 0f);
                drawBox(fx, 0.78f, fz - 0.38f, 2.5f, 0.65f, 0.25f, fi.rot, 0xFF4C6959, 0f);
            } else if (fi.type.equals("table")) {
                drawBox(fx, 0.78f, fz, 1.8f, 0.14f, 1.4f, fi.rot, 0xFFB58453, 0f);
                drawBox(fx, 0.38f, fz, 0.22f, 0.76f, 0.22f, fi.rot, 0xFF6E492C, 0f);
            } else if (fi.type.equals("lamp")) {
                drawBox(fx, 0.85f, fz, 0.14f, 1.7f, 0.14f, 0f, 0xFF475569, 0f);
                drawBox(fx, 1.8f, fz, 0.72f, 0.5f, 0.72f, 0f, 0xFFF5D98A, 0.8f);
            } else if (fi.type.equals("plant")) {
                drawBox(fx, 0.25f, fz, 0.52f, 0.5f, 0.52f, 0f, 0xFFB86842, 0f);
                drawBox(fx, 0.8f, fz, 0.85f, 0.8f, 0.85f, 0f, 0xFF4C8F52, 0f);
            } else if (fi.type.equals("fridge")) {
                drawBox(fx, 1.0f, fz, 1.0f, 2.0f, 0.88f, fi.rot, 0xFF78AEB8, 0f);
            } else if (fi.type.equals("wardrobe")) {
                drawBox(fx, 1.15f, fz, 1.8f, 2.3f, 0.85f, fi.rot, 0xFF9C6E46, 0f);
            } else if (fi.type.equals("tub")) {
                drawBox(fx, 0.36f, fz, 2.0f, 0.72f, 1.1f, fi.rot, 0xFFF1F5F9, 0f);
            } else {
                drawBox(fx, 0.45f, fz, 1.2f, 0.85f, 0.9f, fi.rot, 0xFFC47B4D, 0f);
            }
        }
    }

    private void drawCharacter(float x, float z, float yaw, int skin, int hair, int top, int bottom, boolean dress, float swing, float liftY) {
        // Legs
        drawBox(x - 0.14f, 0.4f + liftY, z + swing * 0.25f, 0.2f, 0.72f, 0.22f, yaw, bottom, 0f);
        drawBox(x + 0.14f, 0.4f + liftY, z - swing * 0.25f, 0.2f, 0.72f, 0.22f, yaw, bottom, 0f);
        // Torso
        drawBox(x, 1.15f + liftY, z, dress ? 0.62f : 0.52f, dress ? 0.85f : 0.65f, 0.34f, yaw, top, 0f);
        // Arms
        drawBox(x - 0.34f, 1.15f + liftY, z - swing * 0.25f, 0.16f, 0.56f, 0.16f, yaw, top, 0f);
        drawBox(x + 0.34f, 1.15f + liftY, z + swing * 0.25f, 0.16f, 0.56f, 0.16f, yaw, top, 0f);
        // Head & hair
        drawBox(x, 1.8f + liftY, z, 0.48f, 0.48f, 0.48f, yaw, skin, 0f);
        drawBox(x, 2.02f + liftY, z, 0.52f, 0.22f, 0.52f, yaw, hair, 0f);
    }

    private void drawVehicle(float x, float z, float yaw, String type, int color) {
        if (type.equals("car")) {
            drawBox(x, 0.66f, z, 2.1f, 0.72f, 4.0f, yaw, color, 0f);
            drawBox(x, 1.32f, z, 1.75f, 0.66f, 2.1f, yaw, 0xFF78B3D4, 0f);
            drawBox(x - 0.9f, 0.38f, z + 1.15f, 0.38f, 0.65f, 0.65f, yaw, 0xFF1E242B, 0f);
            drawBox(x + 0.9f, 0.38f, z + 1.15f, 0.38f, 0.65f, 0.65f, yaw, 0xFF1E242B, 0f);
            drawBox(x - 0.9f, 0.38f, z - 1.15f, 0.38f, 0.65f, 0.65f, yaw, 0xFF1E242B, 0f);
            drawBox(x + 0.9f, 0.38f, z - 1.15f, 0.38f, 0.65f, 0.65f, yaw, 0xFF1E242B, 0f);
        } else {
            drawBox(x, 0.36f, z, 0.38f, 0.22f, 1.6f, yaw, color, 0f);
            drawBox(x, 0.28f, z + 0.65f, 0.16f, 0.5f, 0.5f, yaw, 0xFF1E242B, 0f);
            drawBox(x, 0.28f, z - 0.65f, 0.16f, 0.5f, 0.5f, yaw, 0xFF1E242B, 0f);
            drawBox(x, 0.9f, z + 0.6f, 0.1f, 0.9f, 0.1f, yaw, 0xFFD0D7DE, 0f);
        }
    }
}
