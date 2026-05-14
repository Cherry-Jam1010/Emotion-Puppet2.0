# Emotion Puppet

Emotion Puppet is a multimodal prototype for **emotion elicitation analysis in video creation**.  
It combines:

- `EEG-based emotion recognition` for whole-segment judgment
- `camera-based facial emotion tracking` for local temporal evidence
- `Live2D avatar feedback` for audience-state visualization
- `segment-level diagnosis` for creative revision suggestions

The project is no longer just an EEG demo. Its current goal is:

> determine whether a video segment successfully elicits a target emotion,  
> locate when the elicitation fails,  
> and provide revision hints for creators.

## 1. Data We Use

The current EEG pipeline is built on cached features derived from **SEED-VII**.

### EEG data summary

- Dataset: `SEED-VII`
- Number of subjects: `20`
- Number of trials: `1600`
- Emotion classes: `7`
  - `Anger`, `Disgust`, `Fear`, `Happy`, `Neutral`, `Sad`, `Surprise`
- Cached feature type used by the current inference path: `de_LDS`
- Feature dimension: `310`

Relevant files:

- [artifacts/seed_vii/feature_cache/de_LDS/summary.json](/f:/SEED_EEG_3D/artifacts/seed_vii/feature_cache/de_LDS/summary.json)
- [artifacts/seed_vii/feature_cache/de_LDS/manifest.csv](/f:/SEED_EEG_3D/artifacts/seed_vii/feature_cache/de_LDS/manifest.csv)
- [artifacts/seed_vii/summary.json](/f:/SEED_EEG_3D/artifacts/seed_vii/summary.json)

### Window statistics in the processed dataset

- Sampling rate: `200 Hz`
- Training window length: `4.0 s`
- Training stride: `2.0 s`
- Total windows in processed data: `138825`

## 2. Main Forward Processing

This is the most important preprocessing and inference chain in the current project.

### Step 1. Read cached EEG feature sequence

For one trial, the system loads a feature matrix:

\[
X \in \mathbb{R}^{T \times D}
\]

where:

- \(T\) is the sequence length of the trial
- \(D = 310\) is the feature dimension

Implementation:
- [infer_seed_vii_emotion.py](/f:/SEED_EEG_3D/infer_seed_vii_emotion.py:73)

### Step 2. Sliding-window segmentation

The sequence is split into overlapping windows:

\[
X^{(k)} = X[s_k : s_k + L]
\]

where:

- \(L\) is the window length
- \(s_k\) is the start index of the \(k\)-th window
- the inference stride is configurable at runtime

Implementation:
- [infer_seed_vii_emotion.py](/f:/SEED_EEG_3D/infer_seed_vii_emotion.py:28)

### Step 3. Window-wise standardization

Each window is normalized per feature dimension:

\[
\tilde{x}_{t,d} = \frac{x_{t,d} - \mu_d}{\max(\sigma_d, \epsilon)}
\]

where:

- \(\mu_d\) is the mean of dimension \(d\) inside the window
- \(\sigma_d\) is the standard deviation of dimension \(d\)
- \(\epsilon = 10^{-6}\)

Implementation:
- [infer_seed_vii_emotion.py](/f:/SEED_EEG_3D/infer_seed_vii_emotion.py:78)

### Step 4. 1D convolutional emotion classifier

Each normalized window is transposed to shape:

\[
(D, L)
\]

and passed to a temporal Conv1D model:

- `Conv1d(310 -> 256)`
- `Conv1d(256 -> 128)`
- `Conv1d(128 -> 64)`
- `AdaptiveAvgPool1d(1)`
- `Linear(64 -> 7)`

Implementation:
- [seed_vii_models.py](/f:/SEED_EEG_3D/seed_vii_models.py:5)

### Step 5. Softmax probability and trial-level aggregation

For each window, the classifier outputs logits \(z^{(k)}\), then:

\[
p_i^{(k)} = \frac{e^{z_i^{(k)}}}{\sum_{j=1}^{7} e^{z_j^{(k)}}}
\]

The trial-level probability is the mean across all windows:

\[
\bar{p}_i = \frac{1}{K}\sum_{k=1}^{K} p_i^{(k)}
\]

The final dominant emotion is:

\[
\hat{y} = \arg\max_i \bar{p}_i
\]

Implementation:
- [infer_seed_vii_emotion.py](/f:/SEED_EEG_3D/infer_seed_vii_emotion.py:97)

### Step 6. Continuous affect projection

The 7-class probability vector is further projected into continuous affect values:

\[
v = \sum_i \bar{p}_i \cdot v_i,\qquad
a = \sum_i \bar{p}_i \cdot a_i
\]

where \(v_i\) and \(a_i\) are the predefined valence/arousal anchors of class \(i\).

Implementation:
- [orchestrator_api.py](/f:/SEED_EEG_3D/orchestrator_api.py:429)

### Step 7. Derived summary indicators

The system derives additional indicators used by the frontend and diagnosis:

\[
\text{intensity} = \frac{|v| + a}{2}
\]

\[
\text{stability} = p_{\max} - p_{\text{runner-up}}
\]

where:

- \(p_{\max}\) is the highest class probability
- \(p_{\text{runner-up}}\) is the second highest probability

Implementation:
- [orchestrator_api.py](/f:/SEED_EEG_3D/orchestrator_api.py:580)

## 3. Target Emotion Evaluation

The system supports explicit target-emotion checking.

Given a target emotion \(y^*\):

\[
\text{target\_match\_score} = \bar{p}_{y^*}
\]

\[
\text{elicitation\_gap} = \max(0, p_{\max} - \bar{p}_{y^*})
\]

This is then used to decide whether the target emotion has been successfully elicited.

Implementation:
- [segment_insights.py](/f:/SEED_EEG_3D/segment_insights.py:98)

## 4. Camera Emotion Tracking

The camera branch is browser-side and runs offline with local `face-api.js` assets.

It is used differently from EEG:

- `EEG` answers whether the whole segment worked
- `camera` records how the viewer’s facial emotion changes over time
- `practice.html` turns those changes into a time-axis emotion track below the video

Relevant files:

- [frontend/app.js](/f:/SEED_EEG_3D/frontend/app.js:1)
- [frontend/practice.js](/f:/SEED_EEG_3D/frontend/practice.js:1)
- [frontend/face-api-models](/f:/SEED_EEG_3D/frontend/face-api-models)

## 5. Frontend Structure

The project currently has three frontends:

- `/`  
  landing page and navigation

- `/index.html`  
  functional showcase page for EEG + camera + avatar + diagnosis demonstration

- `/practice.html`  
  creator-oriented workspace for video playback, emotion timeline review, time-window replay, and local revision suggestions

## 6. Core Features

- EEG trial-level emotion recognition from cached SEED-VII features
- target-emotion matching and elicitation-gap estimation
- deep diagnosis with failure windows and markdown report generation
- offline browser-based facial emotion recognition
- Live2D avatar driven by EEG, facial emotion, or fused local segment state
- creator-facing video analysis with emotion timeline and time-window replay

## 7. Repository Layout

```text
F:\SEED_EEG_3D\
├─ orchestrator_api.py
├─ infer_seed_vii_emotion.py
├─ seed_vii_models.py
├─ segment_insights.py
├─ README.md
├─ PRODUCT_BRIEF.md
├─ FIRST_RUN_GUIDE.md
├─ main.tex
├─ frontend\
│  ├─ home.html
│  ├─ index.html
│  ├─ app.js
│  ├─ practice.html
│  ├─ practice.js
│  ├─ live2d-manager.js
│  ├─ styles.css
│  ├─ vendor\
│  │  └─ face-api.min.js
│  └─ face-api-models\
├─ live2d\
└─ artifacts\
   └─ seed_vii\
```

## 8. How to Run

```powershell
cd F:\SEED_EEG_3D
.\.venv311\Scripts\python.exe -m uvicorn orchestrator_api:app --host 127.0.0.1 --port 8000 --reload
```

Then open:

```text
http://127.0.0.1:8000/
```

Do not open the HTML files with `file://`.

## 9. Suggested Usage

### Showcase mode

Use `/index.html` when you want to:

- demonstrate EEG inference
- show camera emotion recognition
- show avatar feedback
- generate diagnosis reports

### Practice mode

Use `/practice.html` when you want to:

- import a real video
- watch the emotion timeline below the video
- adjust a time window after playback
- replay that local time window
- inspect avatar-based audience-state simulation for that window

## 10. Current Limitations

- The EEG branch currently relies on cached SEED-VII features rather than raw-signal online decoding.
- Eye tracking is still represented as summarized input, not yet a fully integrated real-time stream.
- Local revision advice is currently based on EEG, camera emotion trajectory, and manually supplied context, not full automatic visual-semantic parsing of the video.

## 11. Additional Documents

- [PRODUCT_BRIEF.md](/f:/SEED_EEG_3D/PRODUCT_BRIEF.md)
- [FIRST_RUN_GUIDE.md](/f:/SEED_EEG_3D/FIRST_RUN_GUIDE.md)
