#!/usr/bin/env python3
"""
Trains two lightweight neural networks from scratch using NumPy + Pillow and exports
quantized Int8 weights to `ai-weights.js` for 100% in-browser, zero-backend inference:

1. Portfolio Intent Neural Network (512 hashed n-gram features -> 64 GELU -> 16 intents)
2. Hand-Drawn Digit Vision MLP (784 center-of-mass 28x28 grid -> 96 GELU -> 48 GELU -> 10 digits)
"""

import base64
import glob
import json
import math
import os
import random
import re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RNG = np.random.default_rng(42)
PY_RNG = random.Random(42)

# ---------------------------------------------------------------------------
# 1. Shared Math & Quantization Helpers
# ---------------------------------------------------------------------------
def gelu(x):
    return 0.5 * x * (1.0 + np.tanh(0.7978845608 * (x + 0.044715 * x * x * x)))

def d_gelu(x):
    # Fast accurate derivative of tanh-approximated GELU
    c = 0.7978845608
    inner = c * (x + 0.044715 * x * x * x)
    t = np.tanh(inner)
    sech2 = 1.0 - t * t
    d_inner = c * (1.0 + 3.0 * 0.044715 * x * x)
    return 0.5 * (1.0 + t) + 0.5 * x * sech2 * d_inner

def softmax(logits):
    shifted = logits - logits.max(axis=1, keepdims=True)
    exps = np.exp(shifted)
    return exps / exps.sum(axis=1, keepdims=True)

def quantize_tensor(arr):
    max_abs = float(np.max(np.abs(arr)))
    scale = max(max_abs / 127.0, 1e-8)
    q = np.clip(np.round(arr / scale), -127, 127).astype(np.int8)
    b64 = base64.b64encode(q.tobytes()).decode("ascii")
    return {"shape": list(arr.shape), "scale": round(scale, 8), "data": b64}


# ---------------------------------------------------------------------------
# 2. Deterministic Feature Hashing (matches JS fnv1a 32-bit unsigned exactly!)
# ---------------------------------------------------------------------------
HASH_DIM = 512

def fnv1a_32(text):
    h = 2166136261
    for ch in text:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h

def encode_text(query):
    clean = re.sub(r"[^a-z0-9+#.\s]", " ", query.lower())
    clean = re.sub(r"\s+", " ", clean).strip()
    vec = np.zeros(HASH_DIM, dtype=np.float32)
    if not clean:
        return vec
    words = clean.split(" ")
    # Word unigrams (weight 1.5) & bigrams (weight 1.25)
    for i, w in enumerate(words):
        idx = fnv1a_32("w:" + w) % HASH_DIM
        sign = 1.0 if (fnv1a_32("s:" + w) & 1) == 0 else -1.0
        vec[idx] += 1.5 * sign
        if i + 1 < len(words):
            bg = f"b:{w}_{words[i+1]}"
            bidx = fnv1a_32(bg) % HASH_DIM
            bsign = 1.0 if (fnv1a_32("s:" + bg) & 1) == 0 else -1.0
            vec[bidx] += 1.25 * bsign
    # Character 3-grams and 4-grams with boundary markers (typo resilience)
    padded = f"^{clean}$"
    for n in (3, 4):
        w_n = 0.75 if n == 3 else 0.6
        for i in range(max(0, len(padded) - n + 1)):
            gram = f"c{n}:{padded[i:i+n]}"
            gidx = fnv1a_32(gram) % HASH_DIM
            gsign = 1.0 if (fnv1a_32("s:" + gram) & 1) == 0 else -1.0
            vec[gidx] += w_n * gsign
    norm = float(np.linalg.norm(vec))
    if norm > 1e-6:
        vec /= norm
    return vec


# ---------------------------------------------------------------------------
# 3. Portfolio Intent Dataset & MLP Training
# ---------------------------------------------------------------------------
INTENT_DATA = {
    "greeting": [
        "hi", "hello", "hey there", "good morning", "good evening", "yo",
        "namaste", "hey qelzo", "hello qelzo", "hi qelzo", "hi who is this",
        "greetings", "hey can you help me", "hello there", "sup",
    ],
    "identity": [
        "who is ashutosh", "tell me about ashutosh yadav", "introduce ashutosh",
        "give me a quick bio", "who built this website", "about him",
        "what does ashutosh do", "summary of ashutoshs profile", "tell me about yourself",
        "who is the creator of this portfolio", "ashutosh yadav overview",
        "what is ashutosh passionate about", "describe ashutosh",
    ],
    "education": [
        "where does ashutosh study", "which college is he in", "what is btkit",
        "bipin tripathi kumaon institute of technology", "what degree is he pursuing",
        "which year of btech", "education background", "is he an ece student",
        "electronics and communication engineering student", "university and course details",
        "academic background", "what branch of engineering", "second year student",
    ],
    "projects_overview": [
        "what projects has he built", "show me his work", "list all projects",
        "best projects in this portfolio", "what apps did ashutosh create",
        "tell me about his software projects", "portfolio projects summary",
        "what has ashutosh made so far", "featured work", "things he built",
    ],
    "attendly": [
        "what is attendly", "tell me about attendly", "attendance management app",
        "how does attendly work", "face scanning attendance project",
        "student faculty admin dashboard app", "attendly live link",
        "tech stack of attendly", "attendlytrack vercel app", "class management attendance logs",
    ],
    "tivzo": [
        "what is tivzo", "tell me about tivzo", "event management workspace",
        "qr ticket and guest list app", "tivzo live website link",
        "continuous qr scanner project", "tivzo saclub tech workers dev",
        "how was tivzo built", "organiser dashboard registration pages", "csv guest reports app",
    ],
    "cygnus": [
        "what is cygnus", "tell me about cygnus club", "technical club he runs",
        "cygnus website", "club leadership experience", "cygnusclub vercel app",
        "community project cygnus", "team directory and member applications site",
        "is ashutosh leading a club", "what club does he run",
    ],
    "skills_software": [
        "what programming languages does he know", "software skills", "tech stack",
        "does he know react and typescript", "c and c++ experience",
        "database skills postgresql supabase", "git and web development skills",
        "frontend and backend technologies", "coding languages", "can he build web apps",
    ],
    "skills_hardware": [
        "electronics and robotics skills", "does he work with esp32 and arduino",
        "microcontrollers experience", "hardware projects and iot",
        "embedded systems interest", "core electronics background",
        "robotics and circuits", "connecting software with physical hardware",
        "iot and sensors", "arduino esp32 microcontroller",
    ],
    "achievements": [
        "google student ambassador experience", "achievements and awards",
        "techfest contest wins", "certifications", "cisco introduction to iot",
        "highlights and leadership", "did he win any competitions",
        "student meets hosted", "accomplishments", "badges and recognition",
    ],
    "creative_tools": [
        "what creative tools does he use", "canva and capcut",
        "design and video editing skills", "how does ashutosh approach design",
        "his working philosophy", "curiosity with purpose", "prototyping approach",
    ],
    "contact": [
        "how can i contact ashutosh", "what is his email address", "phone number",
        "hire ashutosh", "internship or collaboration", "get in touch",
        "aymail247 gmail com", "reach out to him", "send a message or email",
        "is he open to opportunities", "lets talk", "contact details",
    ],
    "socials": [
        "github profile link", "linkedin profile", "what is his github username",
        "octoqbit github", "source code repositories", "where can i see his code",
        "social links", "connect on linkedin",
    ],
    "ai_architecture": [
        "what is qelzo", "who made qelzo", "how does qelzo work", "tell me about qelzo",
        "why is it called qelzo", "qelzo neural model",
        "how does this ai work", "what ai model are you", "are you chatgpt or local",
        "is this running in the browser", "how was this neural network trained",
        "no api key zero backend ai", "tell me about the neural lab",
        "what architecture powers this assistant", "in browser ml model",
    ],
    "navigation": [
        "open work page", "go to about page", "take me to contact",
        "show skills page", "open the neural lab", "let me test the digit recognizer",
        "navigate to projects", "switch to ml demo",
    ],
}

def augment_text(phrase):
    out = [phrase]
    # Prefix / suffix conversational wrappers
    prefixes = ["can you ", "please ", "hey ", "quick question ", "id like to know ", ""]
    suffixes = ["?", " please", " right now", " for ashutosh", ""]
    for _ in range(3):
        p = PY_RNG.choice(prefixes) + phrase + PY_RNG.choice(suffixes)
        out.append(p.strip())
    # Mild character typo simulation
    if len(phrase) > 6:
        chars = list(phrase)
        idx = PY_RNG.randint(1, len(chars) - 2)
        chars.pop(idx)
        out.append("".join(chars))
    return out

def train_text_model():
    intents = list(INTENT_DATA.keys())
    X_list, y_list = [], []
    for label_idx, intent in enumerate(intents):
        for phrase in INTENT_DATA[intent]:
            for variant in augment_text(phrase):
                X_list.append(encode_text(variant))
                y_list.append(label_idx)

    X = np.stack(X_list).astype(np.float32)
    y = np.array(y_list, dtype=np.int64)
    perm = RNG.permutation(len(X))
    X, y = X[perm], y[perm]

    n_classes = len(intents)
    h_dim = 64
    W1 = (RNG.standard_normal((HASH_DIM, h_dim)) * math.sqrt(2.0 / HASH_DIM)).astype(np.float32)
    b1 = np.zeros(h_dim, dtype=np.float32)
    W2 = (RNG.standard_normal((h_dim, n_classes)) * math.sqrt(2.0 / h_dim)).astype(np.float32)
    b2 = np.zeros(n_classes, dtype=np.float32)

    # Adam states
    params = [W1, b1, W2, b2]
    m_state = [np.zeros_like(p) for p in params]
    v_state = [np.zeros_like(p) for p in params]
    beta1, beta2, eps = 0.9, 0.999, 1e-8
    step = 0
    epochs = 55
    batch_size = 32

    for epoch in range(epochs):
        lr = 0.008 * (0.5 * (1.0 + math.cos(math.pi * epoch / epochs))) + 0.0005
        idx = RNG.permutation(len(X))
        for start in range(0, len(X), batch_size):
            bx = X[idx[start:start + batch_size]]
            by = y[idx[start:start + batch_size]]
            bs = len(bx)

            z1 = bx @ W1 + b1
            a1 = gelu(z1)
            logits = a1 @ W2 + b2
            probs = softmax(logits)

            dlogits = probs.copy()
            dlogits[np.arange(bs), by] -= 1.0
            dlogits /= bs

            dW2 = a1.T @ dlogits + 1e-4 * W2
            db2 = dlogits.sum(axis=0)
            da1 = dlogits @ W2.T
            dz1 = da1 * d_gelu(z1)
            dW1 = bx.T @ dz1 + 1e-4 * W1
            db1 = dz1.sum(axis=0)

            step += 1
            for i, (p, g) in enumerate(zip(params, [dW1, db1, dW2, db2])):
                m_state[i] = beta1 * m_state[i] + (1 - beta1) * g
                v_state[i] = beta2 * v_state[i] + (1 - beta2) * (g * g)
                m_hat = m_state[i] / (1 - beta1 ** step)
                v_hat = v_state[i] / (1 - beta2 ** step)
                p -= lr * m_hat / (np.sqrt(v_hat) + eps)

    preds = np.argmax(gelu(X @ W1 + b1) @ W2 + b2, axis=1)
    acc = float((preds == y).mean())
    print(f"[Text MLP] Samples={len(X)}, Intents={n_classes}, Accuracy={acc*100:.2f}%")
    return {
        "dim": HASH_DIM,
        "intents": intents,
        "W1": quantize_tensor(W1),
        "b1": quantize_tensor(b1),
        "W2": quantize_tensor(W2),
        "b2": quantize_tensor(b2),
    }


# ---------------------------------------------------------------------------
# 4. Vision Digit Dataset (Procedural Human Strokes + Multi-Font Glyphs)
# ---------------------------------------------------------------------------
def normalize_28x28(gray_arr):
    """Exact same bounding-box -> 20x20 fit -> center-of-mass 28x28 placement used in browser JS."""
    ys, xs = np.where(gray_arr > 0.08)
    if len(xs) == 0:
        return np.zeros((28, 28), dtype=np.float32)
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    crop = gray_arr[y0:y1, x0:x1]
    ch, cw = crop.shape
    scale = 20.0 / max(ch, cw)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    pil_crop = Image.fromarray(np.clip(crop * 255.0, 0, 255).astype(np.uint8))
    resized = np.array(pil_crop.resize((nw, nh), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    canvas = np.zeros((28, 28), dtype=np.float32)
    ox = (28 - nw) // 2
    oy = (28 - nh) // 2
    canvas[oy:oy + nh, ox:ox + nw] = resized

    # Shift so center-of-mass sits at (13.5, 13.5)
    total = float(canvas.sum())
    if total > 1e-5:
        grid_y, grid_x = np.mgrid[0:28, 0:28]
        cx = float((canvas * grid_x).sum() / total)
        cy = float((canvas * grid_y).sum() / total)
        sx = int(np.clip(round(13.5 - cx), -4, 4))
        sy = int(np.clip(round(13.5 - cy), -4, 4))
        shifted = np.zeros_like(canvas)
        src_x0, src_x1 = max(0, -sx), min(28, 28 - sx)
        src_y0, src_y1 = max(0, -sy), min(28, 28 - sy)
        shifted[src_y0 + sy:src_y1 + sy, src_x0 + sx:src_x1 + sx] = canvas[src_y0:src_y1, src_x0:src_x1]
        canvas = shifted

    mx = float(canvas.max())
    if mx > 1e-5:
        canvas /= mx
    return canvas

# Multi-style normalized stroke templates in [0, 1] x [0, 1] coordinate box for human mouse/touch drawing
DIGIT_TEMPLATES = {
    0: [
        [[(0.5, 0.08), (0.84, 0.22), (0.86, 0.52), (0.80, 0.80), (0.50, 0.92), (0.20, 0.80), (0.15, 0.50), (0.20, 0.20), (0.5, 0.08)]],
        [[(0.52, 0.10), (0.78, 0.26), (0.76, 0.74), (0.48, 0.90), (0.24, 0.74), (0.24, 0.26), (0.52, 0.10)]],
    ],
    1: [
        [[(0.50, 0.08), (0.50, 0.92)]],
        [[(0.32, 0.24), (0.52, 0.08), (0.52, 0.92)]],
        [[(0.30, 0.24), (0.50, 0.08), (0.50, 0.90)], [(0.28, 0.90), (0.72, 0.90)]],
    ],
    2: [
        [[(0.22, 0.26), (0.38, 0.10), (0.68, 0.12), (0.80, 0.28), (0.68, 0.50), (0.20, 0.90), (0.84, 0.90)]],
        [[(0.24, 0.22), (0.52, 0.08), (0.78, 0.24), (0.60, 0.56), (0.22, 0.88), (0.82, 0.88)]],
    ],
    3: [
        [[(0.24, 0.16), (0.56, 0.08), (0.78, 0.24), (0.66, 0.46), (0.42, 0.48), (0.72, 0.54), (0.82, 0.74), (0.54, 0.92), (0.20, 0.84)]],
        [[(0.24, 0.12), (0.78, 0.12), (0.48, 0.46), (0.80, 0.68), (0.56, 0.90), (0.22, 0.84)]],
    ],
    4: [
        [[(0.26, 0.10), (0.20, 0.58), (0.84, 0.58)], [(0.64, 0.12), (0.64, 0.92)]],
        [[(0.66, 0.08), (0.18, 0.64), (0.86, 0.64)], [(0.66, 0.08), (0.66, 0.92)]],
    ],
    5: [
        [[(0.78, 0.10), (0.28, 0.10), (0.24, 0.46), (0.60, 0.44), (0.80, 0.62), (0.68, 0.86), (0.24, 0.88)]],
        [[(0.26, 0.10), (0.24, 0.45), (0.64, 0.44), (0.80, 0.66), (0.56, 0.90), (0.22, 0.86)], [(0.26, 0.10), (0.78, 0.10)]],
    ],
    6: [
        [[(0.70, 0.10), (0.36, 0.28), (0.20, 0.60), (0.30, 0.86), (0.62, 0.90), (0.80, 0.70), (0.66, 0.50), (0.24, 0.56)]],
        [[(0.64, 0.08), (0.26, 0.46), (0.24, 0.78), (0.54, 0.92), (0.78, 0.74), (0.62, 0.52), (0.26, 0.58)]],
    ],
    7: [
        [[(0.18, 0.12), (0.84, 0.12), (0.40, 0.92)]],
        [[(0.18, 0.14), (0.82, 0.12), (0.44, 0.92)], [(0.32, 0.52), (0.72, 0.52)]],
    ],
    8: [
        [[(0.50, 0.48), (0.26, 0.34), (0.28, 0.14), (0.52, 0.08), (0.74, 0.16), (0.72, 0.36), (0.50, 0.48), (0.22, 0.66), (0.26, 0.86), (0.52, 0.92), (0.78, 0.84), (0.76, 0.64), (0.50, 0.48)]],
        [[(0.50, 0.08), (0.74, 0.24), (0.24, 0.72), (0.50, 0.92), (0.76, 0.72), (0.26, 0.24), (0.50, 0.08)]],
    ],
    9: [
        [[(0.76, 0.38), (0.58, 0.52), (0.26, 0.44), (0.22, 0.22), (0.50, 0.08), (0.76, 0.22), (0.76, 0.52), (0.64, 0.92)]],
        [[(0.74, 0.36), (0.48, 0.48), (0.24, 0.34), (0.30, 0.12), (0.66, 0.12), (0.76, 0.36), (0.44, 0.92)]],
    ],
}

def catmull_rom_chain(pts, steps_per_seg=10):
    if len(pts) <= 2:
        return pts
    padded = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(padded) - 2):
        p0, p1, p2, p3 = padded[i - 1], padded[i], padded[i + 1], padded[i + 2]
        for s in range(steps_per_seg):
            t = s / steps_per_seg
            t2, t3 = t * t, t * t * t
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2*p0[0] - 5*p1[0] + 4*p2[0] - p3[0]) * t2 + (-p0[0] + 3*p1[0] - 3*p2[0] + p3[0]) * t3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2*p0[1] - 5*p1[1] + 4*p2[1] - p3[1]) * t2 + (-p0[1] + 3*p1[1] - 3*p2[1] + p3[1]) * t3)
            out.append((x, y))
    out.append(pts[-1])
    return out

def render_procedural_digit(digit):
    strokes = PY_RNG.choice(DIGIT_TEMPLATES[digit])
    img = Image.new("L", (64, 64), 0)
    draw = ImageDraw.Draw(img)
    slant = PY_RNG.uniform(-0.24, 0.24)
    sx = PY_RNG.uniform(0.75, 1.15)
    sy = PY_RNG.uniform(0.82, 1.12)
    rot = PY_RNG.uniform(-16.0, 16.0) * math.pi / 180.0
    cos_r, sin_r = math.cos(rot), math.sin(rot)
    width = PY_RNG.randint(3, 7)

    for stroke in strokes:
        jittered = [
            (px + PY_RNG.uniform(-0.045, 0.045), py + PY_RNG.uniform(-0.045, 0.045))
            for (px, py) in stroke
        ]
        smooth = catmull_rom_chain(jittered, steps_per_seg=8) if len(jittered) > 2 else jittered
        transformed = []
        for (px, py) in smooth:
            cx, cy = (px - 0.5) * sx, (py - 0.5) * sy
            cx += slant * (-cy)
            rx = cx * cos_r - cy * sin_r
            ry = cx * sin_r + cy * cos_r
            transformed.append((32.0 + rx * 44.0, 32.0 + ry * 44.0))
        draw.line(transformed, fill=255, width=width, joint="curve")
        for (tx, ty) in (transformed[0], transformed[-1]):
            r = width * 0.45
            draw.ellipse((tx - r, ty - r, tx + r, ty + r), fill=255)

    if PY_RNG.random() < 0.7:
        img = img.filter(ImageFilter.GaussianBlur(radius=PY_RNG.uniform(0.4, 1.0)))
    return normalize_28x28(np.array(img, dtype=np.float32) / 255.0)

def load_fonts():
    candidates = [
        "/Users/ashutoshyadav/ashutoshportfolio/public/media/cormorant-garamond-medium.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Avenir.ttc",
        "/System/Library/Fonts/Avenir Next.ttc",
        "/System/Library/Fonts/Courier.ttc",
        "/System/Library/Fonts/Geneva.ttf",
        "/System/Library/Fonts/Kohinoor.ttc",
        "/System/Library/Fonts/HelveticaNeue.ttc",
    ]
    loaded = []
    for path in candidates:
        if os.path.exists(path):
            for sz in (36, 42, 48):
                try:
                    loaded.append(ImageFont.truetype(path, sz))
                except Exception:
                    pass
    return loaded

def render_font_digit(digit, fonts):
    font = PY_RNG.choice(fonts)
    img = Image.new("L", (64, 64), 0)
    draw = ImageDraw.Draw(img)
    draw.text((16, 6), str(digit), fill=255, font=font)
    angle = PY_RNG.uniform(-18.0, 18.0)
    img = img.rotate(angle, resample=Image.Resampling.BILINEAR)
    # Random shear
    shear = PY_RNG.uniform(-0.22, 0.22)
    img = img.transform((64, 64), Image.Transform.AFFINE, (1, shear, -shear * 24, 0, 1, 0), resample=Image.Resampling.BILINEAR)
    if PY_RNG.random() < 0.65:
        img = img.filter(ImageFilter.GaussianBlur(radius=PY_RNG.uniform(0.4, 1.1)))
    return normalize_28x28(np.array(img, dtype=np.float32) / 255.0)

def train_vision_model():
    fonts = load_fonts()
    samples_per_digit = 2200
    X_list, y_list = [], []
    for d in range(10):
        for i in range(samples_per_digit):
            if i < int(samples_per_digit * 0.65) or not fonts:
                arr = render_procedural_digit(d)
            else:
                arr = render_font_digit(d, fonts)
            X_list.append(arr.reshape(-1))
            y_list.append(d)

    X = np.stack(X_list).astype(np.float32)
    y = np.array(y_list, dtype=np.int64)
    perm = RNG.permutation(len(X))
    X, y = X[perm], y[perm]

    split = int(len(X) * 0.9)
    X_train, y_train = X[:split], y[:split]
    X_val, y_val = X[split:], y[split:]

    h1_dim, h2_dim, out_dim = 96, 48, 10
    W1 = (RNG.standard_normal((784, h1_dim)) * math.sqrt(2.0 / 784)).astype(np.float32)
    b1 = np.zeros(h1_dim, dtype=np.float32)
    W2 = (RNG.standard_normal((h1_dim, h2_dim)) * math.sqrt(2.0 / h1_dim)).astype(np.float32)
    b2 = np.zeros(h2_dim, dtype=np.float32)
    W3 = (RNG.standard_normal((h2_dim, out_dim)) * math.sqrt(2.0 / h2_dim)).astype(np.float32)
    b3 = np.zeros(out_dim, dtype=np.float32)

    params = [W1, b1, W2, b2, W3, b3]
    m_state = [np.zeros_like(p) for p in params]
    v_state = [np.zeros_like(p) for p in params]
    beta1, beta2, eps = 0.9, 0.999, 1e-8
    step = 0
    epochs = 22
    batch_size = 128

    for epoch in range(epochs):
        lr = 0.0035 * (0.5 * (1.0 + math.cos(math.pi * epoch / epochs))) + 0.0002
        idx = RNG.permutation(len(X_train))
        for start in range(0, len(X_train), batch_size):
            bx = X_train[idx[start:start + batch_size]]
            by = y_train[idx[start:start + batch_size]]
            bs = len(bx)

            z1 = bx @ W1 + b1
            a1 = gelu(z1)
            z2 = a1 @ W2 + b2
            a2 = gelu(z2)
            logits = a2 @ W3 + b3
            probs = softmax(logits)

            dlogits = probs.copy()
            dlogits[np.arange(bs), by] -= 1.0
            dlogits /= bs

            dW3 = a2.T @ dlogits + 1e-4 * W3
            db3 = dlogits.sum(axis=0)
            da2 = dlogits @ W3.T
            dz2 = da2 * d_gelu(z2)
            dW2 = a1.T @ dz2 + 1e-4 * W2
            db2 = dz2.sum(axis=0)
            da1 = dz2 @ W2.T
            dz1 = da1 * d_gelu(z1)
            dW1 = bx.T @ dz1 + 1e-4 * W1
            db1 = dz1.sum(axis=0)

            step += 1
            for i, (p, g) in enumerate(zip(params, [dW1, db1, dW2, db2, dW3, db3])):
                m_state[i] = beta1 * m_state[i] + (1 - beta1) * g
                v_state[i] = beta2 * v_state[i] + (1 - beta2) * (g * g)
                m_hat = m_state[i] / (1 - beta1 ** step)
                v_hat = v_state[i] / (1 - beta2 ** step)
                p -= lr * m_hat / (np.sqrt(v_hat) + eps)

    val_logits = gelu(gelu(X_val @ W1 + b1) @ W2 + b2) @ W3 + b3
    val_acc = float((np.argmax(val_logits, axis=1) == y_val).mean())
    print(f"[Vision MLP] Train={len(X_train)}, Val={len(X_val)}, Val Accuracy={val_acc*100:.2f}%")

    # Also export 5 clean sample 28x28 tensors so visitors can one-tap test digits too
    samples = {}
    for d in [3, 5, 7, 8, 2]:
        sample_grid = render_procedural_digit(d)
        samples[str(d)] = [round(float(v), 3) for v in sample_grid.reshape(-1)]

    return {
        "W1": quantize_tensor(W1),
        "b1": quantize_tensor(b1),
        "W2": quantize_tensor(W2),
        "b2": quantize_tensor(b2),
        "W3": quantize_tensor(W3),
        "b3": quantize_tensor(b3),
        "samples": samples,
        "valAccuracy": round(val_acc, 4),
    }


def main():
    text_Payload = train_text_model()
    vision_Payload = train_vision_model()
    bundle = {
        "version": "1.0.0",
        "text": text_Payload,
        "vision": vision_Payload,
    }
    out_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ai-weights.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("// Generated by scripts/train-portfolio-ai.py — quantized Int8 neural weights for local browser inference.\n")
        f.write("export const AI_WEIGHTS = ")
        json.dump(bundle, f, separators=(",", ":"))
        f.write(";\n")
    size_kb = os.path.getsize(out_path) / 1024.0
    print(f"Exported quantized weights to {out_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
