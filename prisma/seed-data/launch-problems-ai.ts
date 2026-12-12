/**
 * Launch content (Blueprint C4): starter problems in AI & Machine Learning — measurable,
 * data-heavy problems where a quick chatbot answer isn't enough.
 */
import type { StarterProblem } from "./launch-problems";

export const aiProblems: StarterProblem[] = [
  {
    key: "ai-01",
    category: "ai-ml",
    tech: ["yolo", "pytorch", "python"],
    title: "YOLOv8 misses small vehicles (under 16 px) in drone imagery",
    summary: "A traffic-monitoring detector reaches good mAP on cars near the camera but misses most distant vehicles in 4K drone frames.",
    description: `## Context
We count vehicles at junctions from 4K drone video (altitude ~120 m). The model is YOLOv8s fine-tuned on 6,500 labelled frames resized to 1280 px.

## The problem
Vehicles larger than 32 px are detected well, but objects under 16 px (two-wheelers, distant cars) are mostly missed, so counts are 30–40% low at busy junctions. Inference must keep up with live video.`,
    current: "mAP@0.5 is 0.71 overall but recall for objects under 16 px is 0.29.",
    expected: "Recall for objects under 16 px of at least 0.65, with overall mAP@0.5 not dropping.",
    attempted: "Training at 1920 px (GPU memory limits batch size to 2), mosaic and copy-paste augmentation, an extra P2 head from a forum post (training diverged). Asked ChatGPT; it suggested SAHI tiling but we're unsure about the speed cost.",
    constraints: "Inference on an RTX 4070 must stay at 10+ FPS on 4K frames. Labels use COCO format.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "YOLOv8s (ultralytics 8.2)",
      task: "Object detection",
      dataset: "6,500 labelled 4K drone frames from 14 junctions, 5 classes, 80/20 split by junction; small-object subset of 900 frames for evaluation.",
      trainingEnvironment: "Single RTX 4090 workstation",
      currentMetrics: "mAP@0.5 = 0.71; recall (objects < 16 px) = 0.29",
      targetMetrics: "Recall (objects < 16 px) ≥ 0.65; mAP@0.5 ≥ 0.71",
      frameworkVersions: "PyTorch 2.3, ultralytics 8.2",
      hardwareConstraints: "Inference on RTX 4070 at ≥ 10 FPS on 3840×2160 frames",
    },
    outcome: "A training and inference recipe that detects small vehicles reliably at the required speed.",
    criteria: [
      "Recall ≥ 0.65 for objects under 16 px on the held-out junctions",
      "Overall mAP@0.5 ≥ 0.71 on the same split",
      "≥ 10 FPS on 4K frames on an RTX 4070 (benchmark script output)",
      "Training config and weights reproducible from the shared scripts",
    ],
  },
  {
    key: "ai-02",
    category: "ai-ml",
    tech: ["hugging-face-transformers", "pytorch", "python"],
    title: "Fine-tuned BERT ticket classifier is badly overconfident (ECE 0.18)",
    summary: "A support-ticket router is accurate but its confidence scores are unusable for deciding when to send tickets to a human.",
    description: `## Context
We route support tickets into 14 queues with a fine-tuned \`bert-base-multilingual-cased\`. Tickets below a confidence threshold should go to a human triage team.

## The problem
Accuracy is 0.89, but the model is overconfident: 40% of wrong predictions have confidence above 0.95. The expected calibration error (ECE) is 0.18, so no threshold gives a good trade-off between automation and errors.`,
    current: "Accuracy 0.89, ECE 0.18; 40% of errors have confidence > 0.95.",
    expected: "ECE below 0.04 with accuracy maintained, and a threshold that automates 70% of tickets at ≤ 3% error.",
    attempted: "Label smoothing 0.1 (ECE 0.14), temperature scaling on the training set (overfit). Claude explained temperature scaling but we're unsure how to validate it properly.",
    constraints: "Tickets in English, Hindi and Hinglish. Inference on CPU, under 60 ms per ticket.",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "bert-base-multilingual-cased, fine-tuned",
      task: "Classification",
      dataset: "48k labelled tickets (14 classes, imbalanced: largest 22%, smallest 1.5%), split 70/15/15 by month.",
      currentMetrics: "Accuracy 0.89; macro-F1 0.81; ECE (15 bins) 0.18",
      targetMetrics: "ECE ≤ 0.04; accuracy ≥ 0.89; 70% automation at ≤ 3% error",
      frameworkVersions: "transformers 4.41, PyTorch 2.3",
      hardwareConstraints: "CPU inference (8 vCPU) under 60 ms per ticket",
    },
    outcome: "A calibrated model plus a validated confidence threshold for routing.",
    criteria: [
      "ECE ≤ 0.04 on the held-out test month",
      "Accuracy ≥ 0.89 on the same split",
      "Threshold automating ≥ 70% of tickets with ≤ 3% error, shown with a coverage–risk curve",
      "CPU latency under 60 ms per ticket",
    ],
  },
  {
    key: "ai-03",
    category: "ai-ml",
    tech: ["langchain", "python"],
    title: "RAG assistant answers wrongly when the facts are inside PDF tables",
    summary: "An internal policy assistant retrieves the right documents but misses numbers that live in tables, so answers are confidently wrong.",
    description: `## Context
A retrieval-augmented assistant answers HR and finance policy questions from 1,200 PDFs. Pipeline: PyPDF text extraction → 800-token chunks → embeddings → top-5 retrieval → LLM answer with citations.

## The problem
On our 300-question evaluation set, answers whose facts sit in tables (allowances, limits, rates by grade) are wrong 58% of the time. Extracted table text is scrambled, so the right chunk is either not retrieved or unreadable.`,
    current: "Answer accuracy 0.61 overall and 0.42 on table questions; retrieval recall@5 0.52 for table questions.",
    expected: "Answer accuracy ≥ 0.85 overall and ≥ 0.80 on table questions, with correct citations.",
    attempted: "Smaller chunks (worse context), unstructured.io hi_res partitioning (slow, still breaks merged cells), a reranker (helped recall slightly). ChatGPT suggested converting tables to Markdown, but merged headers get lost.",
    constraints: "Documents can't leave our cloud account. Answer latency under 6 s. Re-indexing all PDFs must take under 2 hours.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Embedding model + hosted LLM via LangChain retrieval chain",
      task: "NLP / text",
      dataset: "1,200 policy PDFs (about 9,000 tables), 300 evaluation questions with gold answers and source pages; 110 questions depend on tables.",
      currentMetrics: "Answer accuracy 0.61 (table questions 0.42); recall@5 for table questions 0.52",
      targetMetrics: "Answer accuracy ≥ 0.85; table questions ≥ 0.80; citation correctness ≥ 0.90",
      frameworkVersions: "LangChain 0.2, pypdf 4",
      hardwareConstraints: "Answer latency ≤ 6 s; full re-index ≤ 2 hours",
    },
    outcome: "An ingestion and retrieval pipeline that preserves table structure and answers table questions correctly.",
    criteria: [
      "Answer accuracy ≥ 0.85 on the 300-question set (graded by the provided script)",
      "Accuracy ≥ 0.80 on the 110 table questions",
      "Citation correctness ≥ 0.90",
      "Median answer latency ≤ 6 s and full re-index ≤ 2 hours",
    ],
  },
  {
    key: "ai-04",
    category: "ai-ml",
    tech: ["python", "pandas", "scikit-learn"],
    title: "Retail demand forecast misses promotion weeks (MAPE 38%)",
    summary: "Weekly SKU-store forecasts are fine on normal weeks but badly underestimate demand during promotions and festivals.",
    description: `## Context
We forecast weekly demand for 4,000 SKUs across 85 stores to drive replenishment. The current model is a gradient-boosted regressor on lag features plus calendar features.

## The problem
On promotion and festival weeks (Diwali, Eid, end-of-season sales) MAPE is 38% and we run out of stock; on normal weeks it is 14%. Promotions are planned 6 weeks ahead, so their details are known at forecast time.`,
    current: "MAPE 38% on promotion/festival weeks, 14% on normal weeks.",
    expected: "MAPE ≤ 20% on promotion weeks without making normal weeks worse.",
    attempted: "Holiday dummies, Prophet per SKU (too slow, worse accuracy), log-transforming the target. An AI assistant suggested adding discount depth, which helped a little (MAPE 33%).",
    constraints: "Forecast must run nightly in under 45 minutes on 16 CPU cores. Many SKUs have under 2 years of history.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "LightGBM regressor with lag/rolling features",
      task: "Forecasting",
      dataset: "3 years of weekly sales for 4,000 SKUs × 85 stores, promotion calendar with discount depth and display type, festival calendar; last 26 weeks held out.",
      currentMetrics: "MAPE promotion weeks 38%, normal weeks 14%; bias −21% on promotion weeks",
      targetMetrics: "MAPE promotion weeks ≤ 20%; normal weeks ≤ 14%; |bias| ≤ 5%",
      frameworkVersions: "pandas 2.2, LightGBM 4.3, scikit-learn 1.4",
      hardwareConstraints: "Nightly run ≤ 45 minutes on 16 cores",
    },
    outcome: "A forecasting approach that captures promotion and festival uplift, validated on the holdout.",
    criteria: [
      "MAPE ≤ 20% on promotion and festival weeks in the 26-week holdout",
      "MAPE ≤ 14% on normal weeks",
      "Absolute bias ≤ 5% on promotion weeks",
      "Nightly run under 45 minutes on 16 cores",
    ],
  },
  {
    key: "ai-05",
    category: "ai-ml",
    tech: ["scikit-learn", "python", "pandas"],
    title: "Fraud model on 0.2% positive rate: PR-AUC stuck at 0.31",
    summary: "A card-fraud classifier catches too little fraud at an acceptable false-positive rate because of extreme class imbalance.",
    description: `## Context
We score card transactions for fraud. Fraud is 0.2% of 40M transactions. Analysts can review 2,000 alerts per day.

## The problem
PR-AUC is 0.31. At the 2,000-alerts-per-day budget we catch only 38% of fraud value. SMOTE improved ROC-AUC but not the alert budget metric.`,
    current: "PR-AUC 0.31; 38% of fraud value caught within 2,000 daily alerts.",
    expected: "PR-AUC ≥ 0.50 and ≥ 60% of fraud value caught within the same alert budget.",
    attempted: "SMOTE, class weights, XGBoost with scale_pos_weight, a few velocity features. ChatGPT recommended SMOTE again and focal loss.",
    constraints: "Scoring under 30 ms per transaction. Features must be computable in real time from the last 30 days of history.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "XGBoost classifier",
      task: "Classification",
      dataset: "40M anonymized transactions over 12 months (0.2% fraud), with merchant, device, amount and time fields; last 2 months held out (time-based split).",
      currentMetrics: "PR-AUC 0.31; fraud value caught at 2,000 alerts/day 38%",
      targetMetrics: "PR-AUC ≥ 0.50; fraud value caught ≥ 60% at the same alert budget",
      frameworkVersions: "scikit-learn 1.4, XGBoost 2.0, pandas 2.2",
      hardwareConstraints: "Online scoring ≤ 30 ms",
    },
    outcome: "Feature engineering and a training/evaluation approach that meet the alert-budget target.",
    criteria: [
      "PR-AUC ≥ 0.50 on the 2-month time-based holdout",
      "≥ 60% of fraud value caught within 2,000 alerts per day",
      "All features computable online from 30 days of history (documented)",
      "Scoring ≤ 30 ms per transaction",
    ],
  },
  {
    key: "ai-06",
    category: "architecture-design",
    tech: ["mlflow", "python"],
    title: "Design drift monitoring for a credit-risk model in production",
    summary: "We only notice model degradation months later from default rates; we need early, reliable drift signals.",
    description: `## Context
A credit-risk scoring model (gradient boosting, 140 features) approves loans. Ground truth (default or not) arrives 6–12 months after scoring. Models are tracked in MLflow.

## The problem
Last year approval quality dropped after a marketing campaign changed the applicant mix, and we found out 7 months later. We need monitoring that warns early without flooding the team with false alarms.`,
    current: "No drift monitoring; degradation discovered from defaults 6–12 months later.",
    expected: "Early warning of meaningful population or prediction drift within 2 weeks, with few false alarms.",
    attempted: "PSI on all 140 features weekly (dozens of alerts every week), Evidently reports (useful but nobody knew what to act on). Claude explained PSI vs KS tests but not how to set actionable thresholds.",
    constraints: "Regulated lender: alerts must be explainable to the risk committee. Batch scoring of ~15k applications/day.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "EXPLANATION",
    template: {
      model: "LightGBM credit-risk scorer, 140 features",
      task: "Classification",
      dataset: "2 years of scored applications with outcomes for the first year; the period containing last year's campaign is labelled as a known drift event.",
      currentMetrics: "No monitoring; known drift detected 7 months late",
      targetMetrics: "Known drift event flagged within 2 weeks; ≤ 1 false alert per month on stable periods",
      frameworkVersions: "MLflow 2.13, Python 3.11",
    },
    outcome: "A monitoring design (metrics, thresholds, alert routing, response playbook) validated on the historical drift event.",
    criteria: [
      "Flags last year's campaign drift within 2 weeks in a backtest",
      "No more than 1 false alert per month on the stable periods of the backtest",
      "Explains which signals to monitor (inputs, scores, proxies) and why",
      "Includes a response playbook the risk committee can follow",
    ],
  },
  {
    key: "ai-07",
    category: "bug-error",
    tech: ["onnx", "pytorch", "python"],
    title: "ONNX export gives different outputs from PyTorch (max difference 0.3)",
    summary: "A segmentation model exported to ONNX produces visibly different masks in ONNX Runtime than in PyTorch.",
    description: `## Context
A U-Net-style model with attention gates and custom upsampling is exported with \`torch.onnx.export\` (opset 17) for deployment with ONNX Runtime on CPU.

## The problem
Outputs differ by up to 0.3 (logits) and masks change on object edges. Differences appear only after the attention blocks. The export reports no errors.`,
    current: "Max absolute logit difference 0.3; mask IoU between PyTorch and ONNX outputs 0.91.",
    expected: "Max difference below 1e-3 and mask IoU above 0.999 between PyTorch and ONNX Runtime.",
    attempted: "Different opsets (13–18), do_constant_folding=False, exporting in eval mode (already). ChatGPT suggested checking dropout, which is off.",
    constraints: "Must run on ONNX Runtime 1.18 CPU. Can't retrain the model.",
    difficulty: "ADVANCED",
    effort: "HALF_DAY",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "U-Net with attention gates (custom), 31M parameters",
      task: "Segmentation",
      dataset: "200 validation images used to compare PyTorch and ONNX outputs.",
      currentMetrics: "Max abs logit diff 0.3; IoU(PyTorch mask, ONNX mask) 0.91",
      targetMetrics: "Max abs diff < 1e-3; IoU ≥ 0.999",
      frameworkVersions: "PyTorch 2.3, ONNX opset 17, ONNX Runtime 1.18",
      hardwareConstraints: "CPU inference, x86-64",
    },
    outcome: "The cause of the mismatch found and an export that matches PyTorch.",
    criteria: [
      "Max absolute difference < 1e-3 on all 200 images (comparison script output)",
      "Mask IoU ≥ 0.999 between PyTorch and ONNX",
      "Root cause explained (which operator and why)",
      "CPU latency no worse than the current ONNX model",
    ],
  },
  {
    key: "ai-08",
    category: "optimization",
    tech: ["pytorch", "onnx", "python"],
    title: "INT8 quantization drops accuracy by 9 points on an edge classifier",
    summary: "Post-training quantization makes our defect classifier fast enough for the edge device but too inaccurate to use.",
    description: `## Context
A MobileNetV3-Large defect classifier (6 classes) runs on an ARM edge box at the factory line. FP32 meets accuracy but is too slow; INT8 is fast enough but loses accuracy.

## The problem
FP32: 94.1% accuracy, 48 ms per image. Static INT8 (ONNX Runtime): 85.0% accuracy, 14 ms. The line needs ≤ 20 ms per image.`,
    current: "INT8 accuracy 85.0% vs FP32 94.1%; INT8 latency 14 ms.",
    expected: "≥ 93% accuracy at ≤ 20 ms per image on the edge device.",
    attempted: "Per-channel quantization, 500 calibration images, excluding the first and last layers (91%, 26 ms). An AI assistant suggested quantization-aware training but we're unsure how to set it up correctly.",
    constraints: "Edge device: ARM Cortex-A76 (4 cores), no GPU. ONNX Runtime 1.18. Retraining is allowed.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "MobileNetV3-Large, 6 classes",
      task: "Classification",
      dataset: "18k labelled images of metal parts (6 defect classes), 70/15/15 split by production batch.",
      currentMetrics: "FP32 94.1% / 48 ms; INT8 85.0% / 14 ms",
      targetMetrics: "Accuracy ≥ 93% at ≤ 20 ms per image",
      frameworkVersions: "PyTorch 2.3, ONNX Runtime 1.18",
      hardwareConstraints: "ARM Cortex-A76 ×4, no GPU, 4 GB RAM",
    },
    outcome: "A quantized model meeting accuracy and latency, with the procedure to reproduce it.",
    criteria: [
      "Test accuracy ≥ 93% on the held-out batches",
      "Median latency ≤ 20 ms on the Cortex-A76 device (benchmark output)",
      "Per-class recall within 3 points of FP32",
      "Reproducible scripts for training/quantization",
    ],
  },
  {
    key: "ai-09",
    category: "ai-ml",
    tech: ["pytorch", "opencv", "python"],
    title: "Road crack segmentation loses thin cracks (IoU 0.41)",
    summary: "A pavement-inspection model detects wide cracks but breaks thin hairline cracks into fragments or misses them.",
    description: `## Context
We map road cracks from a vehicle-mounted camera (2048×1024 frames). A DeepLabV3+ model segments cracks; outputs feed a maintenance-priority score.

## The problem
Thin cracks (1–3 px wide) are fragmented or missed, so crack length is underestimated by ~45%. IoU is 0.41, mostly lost on thin structures. Shadows and lane markings cause false positives.`,
    current: "IoU 0.41; crack length underestimated by ~45%; false positives on shadows and lane paint.",
    expected: "IoU ≥ 0.60 and crack length error within ±15%.",
    attempted: "Dice + BCE loss, higher resolution crops, CLAHE preprocessing. ChatGPT suggested a UNet++, which was similar.",
    constraints: "Inference ≥ 8 FPS on an NVIDIA Jetson Orin NX for live surveys.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "DeepLabV3+ (ResNet-50 backbone)",
      task: "Segmentation",
      dataset: "3,100 annotated frames from 4 cities with pixel masks; test set from a fifth city.",
      currentMetrics: "IoU 0.41; crack-length error −45%",
      targetMetrics: "IoU ≥ 0.60; crack-length error within ±15%",
      frameworkVersions: "PyTorch 2.3, segmentation-models-pytorch 0.3",
      hardwareConstraints: "≥ 8 FPS on Jetson Orin NX",
    },
    outcome: "A model and post-processing that preserve thin cracks and estimate length accurately.",
    criteria: [
      "IoU ≥ 0.60 on the unseen-city test set",
      "Crack length error within ±15% on the test set",
      "≥ 8 FPS on Jetson Orin NX (benchmark)",
      "False-positive rate on shadows and lane markings reported before/after",
    ],
  },
  {
    key: "ai-10",
    category: "ai-ml",
    tech: ["pytorch", "python", "pandas"],
    title: "Recommender ignores new items: cold-start recall@20 is 0.08",
    summary: "A course-recommendation model performs well for established courses but almost never recommends newly launched ones.",
    description: `## Context
An e-learning platform recommends courses with a two-tower model trained on 18 months of interactions. About 60 new courses launch each month.

## The problem
New courses get almost no exposure for their first 6 weeks, so they never collect interactions. Recall@20 for courses under 30 days old is 0.08, versus 0.34 overall.`,
    current: "Recall@20 for new courses 0.08 vs 0.34 overall; new courses get under 1% of impressions.",
    expected: "Recall@20 ≥ 0.25 for new courses without reducing overall recall@20 below 0.33.",
    attempted: "Random exploration slots (hurt click-through), popularity boosting (favoured the same few). Claude explained content-based towers but we haven't evaluated one offline.",
    constraints: "Course metadata available: title, description, skills, level, instructor, price. Serving latency ≤ 80 ms.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Two-tower retrieval model (user/item embeddings)",
      task: "Recommendation",
      dataset: "18 months of interactions (2.4M users, 3,800 courses, 61M events) and course metadata; last month held out, with courses launched that month as the cold-start set.",
      currentMetrics: "Recall@20 overall 0.34; new courses 0.08",
      targetMetrics: "Recall@20 new courses ≥ 0.25; overall ≥ 0.33",
      frameworkVersions: "PyTorch 2.3",
      hardwareConstraints: "Serving latency ≤ 80 ms at p95",
    },
    outcome: "A cold-start strategy evaluated offline, with a plan for an online A/B test.",
    criteria: [
      "Recall@20 ≥ 0.25 for new courses on the holdout month",
      "Overall recall@20 ≥ 0.33",
      "p95 serving latency ≤ 80 ms",
      "A/B test design with success metric and sample size",
    ],
  },
  {
    key: "ai-11",
    category: "ai-ml",
    tech: ["opencv", "pytorch", "hugging-face-transformers"],
    title: "Invoice field extraction for Indian GST invoices: F1 0.71",
    summary: "Extracting GSTIN, invoice number, dates, taxes and totals from varied scanned invoices is too error-prone for automation.",
    description: `## Context
An accounts-payable team receives ~30k invoices/month from 4,000 vendors: scans, phone photos and PDFs, in English with some Hindi. We extract 12 fields including GSTIN, HSN codes, CGST/SGST/IGST amounts and totals.

## The problem
Field-level F1 is 0.71. Errors cluster on phone photos (skew, shadows), multi-page invoices and tax tables. Each error costs manual correction time.`,
    current: "Field-level F1 0.71; 46% of invoices need at least one manual correction.",
    expected: "Field-level F1 ≥ 0.93 and ≤ 15% of invoices needing correction.",
    attempted: "Tesseract + regex rules, a LayoutLMv3 fine-tune on 1,500 invoices (F1 0.82 on clean scans, 0.61 on photos), image deskewing. GPT-4 extraction was accurate on samples but too costly at our volume.",
    constraints: "Data must stay in India (no external API calls with invoice data). Processing ≤ 4 s per page on a single T4 GPU.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "LayoutLMv3-base fine-tuned + Tesseract OCR",
      task: "Other",
      dataset: "3,200 labelled invoices (12 fields), 40% phone photos; test set of 600 from vendors unseen in training.",
      currentMetrics: "Field-level F1 0.71 (photos 0.61); 46% invoices need correction",
      targetMetrics: "Field-level F1 ≥ 0.93; ≤ 15% invoices need correction",
      frameworkVersions: "transformers 4.41, OpenCV 4.9, Tesseract 5",
      hardwareConstraints: "≤ 4 s per page on one NVIDIA T4; on-premise only",
    },
    outcome: "An extraction pipeline meeting accuracy targets on unseen vendors, including GSTIN validation.",
    criteria: [
      "Field-level F1 ≥ 0.93 on the 600-invoice unseen-vendor test set",
      "≤ 15% of test invoices need any correction",
      "GSTIN checksum validation applied to extracted values",
      "≤ 4 s per page on a T4, with no external API calls",
    ],
  },
  {
    key: "ai-12",
    category: "bug-error",
    tech: ["pytorch", "cuda", "python"],
    title: "Transformer training loss becomes NaN after ~3k steps with mixed precision",
    summary: "Pre-training a 350M-parameter model diverges to NaN with bf16/fp16 autocast, wasting GPU days.",
    description: `## Context
We pre-train a 350M decoder-only transformer on domain text (code + documentation) with AdamW, cosine schedule, warmup 2,000 steps, on 8×A100 with DDP.

## The problem
Loss falls normally, then spikes and becomes NaN between steps 2,800 and 3,500. With fp32 it trains (3x slower). Gradient norms explode just before the NaN, mostly in attention layers.`,
    current: "Loss becomes NaN at ~3k steps in bf16; fp32 is stable but 3x slower.",
    expected: "Stable bf16 training through 50k steps with loss matching fp32 within 1%.",
    attempted: "Gradient clipping at 1.0, lowering LR to 3e-4 (delays the NaN to 6k steps), fp16 with GradScaler (scaler collapses). An AI assistant suggested a lower LR again.",
    constraints: "8×A100 80GB, budget of 4 GPU-days for experiments. Architecture changes are allowed if justified.",
    difficulty: "EXPERT",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Decoder-only transformer, 350M parameters (GPT-style)",
      task: "Generative",
      dataset: "42B tokens of code and documentation; 10M-token validation set.",
      trainingEnvironment: "8×A100 80GB, DDP",
      currentMetrics: "NaN at step ~3k (bf16); fp32 stable",
      targetMetrics: "Stable to 50k steps in bf16; validation loss within 1% of fp32 at 10k steps",
      frameworkVersions: "PyTorch 2.3, CUDA 12.1, FlashAttention 2",
      hardwareConstraints: "Experiment budget 4 GPU-days",
    },
    outcome: "The cause of divergence identified and a stable mixed-precision training setup.",
    criteria: [
      "Training reaches 50k steps in bf16 with no NaN or loss spike above 2x the running mean",
      "Validation loss within 1% of fp32 at 10k steps",
      "Root cause explained with gradient/activation statistics",
      "Throughput at least 2.5x the fp32 run",
    ],
  },
  {
    key: "ai-13",
    category: "optimization",
    tech: ["pytorch", "cuda", "numpy"],
    title: "GPU sits at 35% utilization because the data pipeline can't keep up",
    summary: "Image-model training is bottlenecked by the DataLoader; epochs take 3x longer than the GPU needs.",
    description: `## Context
Training an EfficientNet-B3 on 1.8M JPEG images (average 900 KB) stored on network-attached storage. Augmentations: random resized crop, color jitter, RandAugment.

## The problem
\`nvidia-smi\` shows 30–40% GPU utilization; profiling shows the training loop waiting on the next batch. One epoch takes 2 h 40 min; the GPU alone would need ~50 min.`,
    current: "35% GPU utilization; 2 h 40 min per epoch.",
    expected: "≥ 85% GPU utilization and under 1 hour per epoch on the same machine.",
    attempted: "num_workers 16 → 32 (CPU at 100%), pin_memory, persistent_workers. ChatGPT suggested increasing num_workers further.",
    constraints: "One machine: 1× A100 40GB, 32 vCPU, 128 GB RAM, data on NFS. Augmentation policy must stay equivalent.",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "EfficientNet-B3 (timm)",
      task: "Classification",
      dataset: "1.8M JPEG images (~1.6 TB) across 1,000 classes on NFS.",
      trainingEnvironment: "1× A100 40GB, 32 vCPU, 128 GB RAM",
      currentMetrics: "GPU utilization 35%; 2 h 40 min per epoch",
      targetMetrics: "GPU utilization ≥ 85%; ≤ 60 min per epoch",
      frameworkVersions: "PyTorch 2.3, torchvision 0.18, timm 1.0",
    },
    outcome: "A data pipeline that feeds the GPU, with profiling evidence.",
    criteria: [
      "Average GPU utilization ≥ 85% over a full epoch (logged)",
      "Epoch time ≤ 60 minutes",
      "Top-1 accuracy after 5 epochs within 0.5 points of the current pipeline",
      "Profiler traces before/after attached",
    ],
  },
  {
    key: "ai-14",
    category: "ai-ml",
    tech: ["hugging-face-transformers", "python", "pytorch"],
    title: "Duplicate-question detection for a support forum: F1 0.68",
    summary: "We want to suggest existing answers when users post questions, but the similarity model flags many false duplicates.",
    description: `## Context
A developer-tools support forum has 210k questions. When a user types a question we want to show likely duplicates with their accepted answers.

## The problem
Using cosine similarity of an off-the-shelf sentence embedding with a threshold of 0.82 gives F1 0.68. It confuses questions with the same keywords but different versions or error codes (e.g. "error 401 on v2 API" vs "error 403 on v3 API").`,
    current: "Duplicate F1 0.68; precision 0.61 at the chosen threshold.",
    expected: "F1 ≥ 0.85 with precision ≥ 0.85, so suggestions are trusted.",
    attempted: "Different embedding models, adding titles + bodies, a higher threshold (recall collapsed). Claude suggested a cross-encoder reranker but we haven't built the training data.",
    constraints: "Suggestions must appear within 300 ms while typing. 210k questions, growing 400/day.",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "all-MiniLM-L6-v2 sentence embeddings + cosine threshold",
      task: "NLP / text",
      dataset: "210k questions; 6,000 moderator-labelled pairs (duplicate / not), test set of 1,500 pairs.",
      currentMetrics: "F1 0.68; precision 0.61; recall 0.77",
      targetMetrics: "F1 ≥ 0.85; precision ≥ 0.85",
      frameworkVersions: "sentence-transformers 3.0, transformers 4.41",
      hardwareConstraints: "≤ 300 ms end-to-end suggestion latency on CPU",
    },
    outcome: "A retrieval + scoring approach for duplicate suggestions that meets precision and latency.",
    criteria: [
      "F1 ≥ 0.85 and precision ≥ 0.85 on the 1,500-pair test set",
      "p95 latency ≤ 300 ms on CPU for a 210k index",
      "Version and error-code mismatches handled (error analysis on 50 examples)",
    ],
  },
  {
    key: "ai-15",
    category: "ai-ml",
    tech: ["python", "scikit-learn", "numpy"],
    title: "Vibration anomaly detection raises 40 false alarms a week on factory motors",
    summary: "Maintenance engineers ignore our anomaly alerts because most are false; real bearing failures still get missed.",
    description: `## Context
Accelerometers on 120 motors sample at 10 kHz. Every 10 minutes we compute FFT band energies and run an Isolation Forest per motor.

## The problem
We get ~40 alerts per week; engineers confirm only 2–3. Two real bearing failures last quarter were not flagged early. Load changes (motor speed) seem to trigger alerts.`,
    current: "~40 alerts/week with ~6% precision; 2 of 5 real failures missed.",
    expected: "≤ 5 alerts/week with ≥ 50% precision and every failure flagged at least 48 hours ahead.",
    attempted: "Per-motor contamination tuning, adding RMS and kurtosis features, a simple autoencoder. An AI assistant suggested more training data, which we don't have for failures.",
    constraints: "Only 5 labelled failures in history. Must run on an edge gateway (4-core ARM).",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Isolation Forest per motor on FFT band energies",
      task: "Other",
      dataset: "14 months of 10-minute feature windows for 120 motors, speed setpoints, maintenance log with 5 confirmed bearing failures and their dates.",
      currentMetrics: "~40 alerts/week; precision ~6%; 3/5 failures detected (median 20 h ahead)",
      targetMetrics: "≤ 5 alerts/week; precision ≥ 50%; 5/5 failures detected ≥ 48 h ahead",
      frameworkVersions: "scikit-learn 1.4, NumPy 1.26, SciPy 1.13",
      hardwareConstraints: "Edge gateway, 4-core ARM, 2 GB RAM",
    },
    outcome: "A detection approach robust to load changes, backtested on the 14-month history.",
    criteria: [
      "Backtest shows ≤ 5 alerts per week on average",
      "Alert precision ≥ 50% against the maintenance log",
      "All 5 recorded failures flagged at least 48 hours before the log date",
      "Runs within the gateway's CPU and memory budget",
    ],
  },
  {
    key: "ai-16",
    category: "ai-ml",
    tech: ["langchain", "python"],
    title: "LLM extraction from customer emails breaks the JSON schema 14% of the time",
    summary: "An order-amendment assistant extracts structured requests from emails, but invalid or incomplete JSON blocks automation.",
    description: `## Context
Customers email order changes ("change delivery to Friday, add 2 more of SKU 4471"). An LLM extracts a JSON object (order ID, action list, dates, quantities) validated with Pydantic.

## The problem
14% of outputs fail validation (wrong types, missing fields, extra text), and 6% pass validation but contain wrong values (dates misread, quantities from signatures).`,
    current: "14% schema failures and 6% wrong-but-valid extractions on the evaluation set.",
    expected: "≤ 1% schema failures and ≤ 2% wrong extractions, with ambiguous emails routed to humans.",
    attempted: "Stricter prompts with examples, JSON mode, retry-on-failure (cost up 30%). ChatGPT suggested more examples in the prompt.",
    constraints: "Per-email cost under ₹1.5 and latency under 5 s. Emails are in English and Hindi.",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Hosted LLM via LangChain with Pydantic output parser",
      task: "NLP / text",
      dataset: "900 anonymized emails with gold JSON; 150 are deliberately ambiguous and should be routed to a human.",
      currentMetrics: "Schema failures 14%; wrong-but-valid 6%; ambiguous emails routed 0%",
      targetMetrics: "Schema failures ≤ 1%; wrong-but-valid ≤ 2%; ≥ 90% of ambiguous emails routed",
      frameworkVersions: "LangChain 0.2, Pydantic 2.7",
      hardwareConstraints: "Cost ≤ ₹1.5 and latency ≤ 5 s per email",
    },
    outcome: "An extraction pipeline with constrained output, validation and confident routing of ambiguous cases.",
    criteria: [
      "≤ 1% schema failures on the 900-email set",
      "≤ 2% wrong-but-valid extractions",
      "≥ 90% of the 150 ambiguous emails routed to a human",
      "Average cost ≤ ₹1.5 and latency ≤ 5 s per email",
    ],
  },
  {
    key: "ai-17",
    category: "ai-ml",
    tech: ["keras", "tensorflow", "python"],
    title: "Chest X-ray classifier overfits on 800 images",
    summary: "A pneumonia screening prototype hits 99% training accuracy but generalizes poorly to images from another hospital.",
    description: `## Context
A research prototype classifies chest X-rays as normal / pneumonia using an ImageNet-pretrained DenseNet121 in Keras, trained on 800 labelled images from one hospital.

## The problem
Training accuracy is 99%, internal validation AUC 0.93, but on 300 images from a second hospital AUC falls to 0.74. Grad-CAM shows the model focusing on text markers and image borders.`,
    current: "External-hospital AUC 0.74; Grad-CAM attention on markers and borders.",
    expected: "External AUC ≥ 0.88 with attention on lung fields.",
    attempted: "Heavy augmentation, dropout 0.5, freezing more layers. An AI assistant recommended collecting more data, which takes months.",
    constraints: "Research use only, not clinical. No additional labelled data for 3 months; unlabelled images from both hospitals are available.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "DenseNet121 (ImageNet pretrained)",
      task: "Classification",
      dataset: "800 labelled X-rays (hospital A), 300 labelled X-rays for external test (hospital B), 6,000 unlabelled images from both hospitals.",
      currentMetrics: "Internal AUC 0.93; external AUC 0.74",
      targetMetrics: "External AUC ≥ 0.88; sensitivity ≥ 0.85 at specificity 0.80",
      frameworkVersions: "TensorFlow 2.16, Keras 3",
    },
    outcome: "A training approach that generalizes to the second hospital, with evidence the model looks at the lungs.",
    criteria: [
      "AUC ≥ 0.88 on the 300 external images",
      "Sensitivity ≥ 0.85 at specificity 0.80 on the external set",
      "Grad-CAM on 30 random images shows attention on lung fields (images attached)",
      "No external images used for training or tuning",
    ],
  },
  {
    key: "ai-18",
    category: "ai-ml",
    tech: ["scikit-learn", "python", "pandas"],
    title: "Churn model explanations change completely between monthly retrains",
    summary: "Account managers lost trust because SHAP top drivers for the same customer differ every month though predictions barely change.",
    description: `## Context
A B2B churn model (gradient boosting, 85 features) is retrained monthly. Account managers see each customer's top 5 SHAP drivers in the CRM.

## The problem
For the same customer with similar data, top drivers change between retrains (e.g. "support tickets" one month, "seats used" the next) while the churn score changes by under 2 points. Many features are highly correlated.`,
    current: "Top-5 driver overlap between consecutive retrains is 34% on stable customers.",
    expected: "Top-5 driver overlap ≥ 80% for customers whose data barely changed, with accuracy maintained.",
    attempted: "Fixing random seeds, averaging SHAP over 5 seeds, removing a few correlated features by hand. Claude explained SHAP and correlated features but not a production approach.",
    constraints: "PR-AUC must not drop below 0.62. Explanations must stay per customer.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "EXPLANATION",
    template: {
      model: "LightGBM classifier, 85 features, monthly retrain",
      task: "Classification",
      dataset: "24 months of monthly snapshots for 11k customer accounts with churn labels; a set of 2,000 stable customers for explanation-stability tests.",
      currentMetrics: "PR-AUC 0.64; top-5 SHAP overlap between retrains 34%",
      targetMetrics: "PR-AUC ≥ 0.62; top-5 overlap ≥ 80% on stable customers",
      frameworkVersions: "scikit-learn 1.4, LightGBM 4.3, shap 0.45",
    },
    outcome: "An approach (feature grouping, model or explanation changes) that gives stable, actionable explanations.",
    criteria: [
      "Top-5 driver overlap ≥ 80% across 3 consecutive retrains on the stable set",
      "PR-AUC ≥ 0.62 on the latest holdout month",
      "Explains why instability happens and how the approach fixes it",
    ],
  },
  {
    key: "ai-19",
    category: "ai-ml",
    tech: ["opencv", "onnx", "python"],
    title: "Blur faces and number plates in dashcam video at 30 FPS on CPU",
    summary: "We must anonymize fleet dashcam footage before review, but our detector runs at 6 FPS and misses small faces.",
    description: `## Context
A fleet-safety product stores dashcam clips (1080p, 30 FPS). Privacy rules require faces and number plates to be blurred before human reviewers see them.

## The problem
Our current pipeline (two separate detectors + per-frame blur) runs at 6 FPS on an 8-core CPU and misses 18% of faces under 24 px and plates at angles. Missing even one frame is a privacy incident.`,
    current: "6 FPS on CPU; 82% face recall, 87% plate recall per frame.",
    expected: "≥ 30 FPS on the same CPU with ≥ 98% recall on faces and plates (frame level).",
    attempted: "Lowering resolution (recall dropped), running detection every 3rd frame (missed fast-moving objects). ChatGPT suggested a GPU, which our review servers don't have.",
    constraints: "Intel Xeon 8-core CPU, no GPU. Over-blurring is acceptable; under-blurring is not.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "COMPLETE_IMPLEMENTATION",
    template: {
      model: "Two detectors (face + plate), ONNX Runtime CPU",
      task: "Object detection",
      dataset: "400 annotated clips (day, night, rain) with per-frame boxes for faces and plates.",
      currentMetrics: "6 FPS; face recall 0.82; plate recall 0.87 (frame level)",
      targetMetrics: "≥ 30 FPS; face and plate recall ≥ 0.98 (frame level)",
      frameworkVersions: "OpenCV 4.9, ONNX Runtime 1.18",
      hardwareConstraints: "8-core Intel Xeon, no GPU",
    },
    outcome: "A complete anonymization pipeline with tracking that meets speed and recall on CPU.",
    criteria: [
      "≥ 30 FPS on 1080p clips on the 8-core CPU",
      "Frame-level recall ≥ 0.98 for faces and for plates on the annotated clips",
      "Night and rain subsets reported separately, each ≥ 0.95",
      "Command-line tool processes a clip end to end",
    ],
  },
  {
    key: "ai-20",
    category: "ai-ml",
    tech: ["langchain", "python", "sql"],
    title: "Text-to-SQL on our analytics schema is right only 61% of the time",
    summary: "Business users ask questions in plain English, but generated SQL often joins the wrong tables or misreads our metric definitions.",
    description: `## Context
An internal analytics assistant turns questions into SQL over a warehouse with 140 tables (orders, subscriptions, marketing, finance). Many metrics have company-specific definitions (e.g. "active customer", "net revenue").

## The problem
On our 250-question benchmark, execution accuracy is 61%. Errors: wrong joins between similar tables, ignored business definitions, wrong date logic (fiscal year starts in April).`,
    current: "Execution accuracy 61% on the 250-question benchmark.",
    expected: "Execution accuracy ≥ 85%, with clarifying questions instead of guesses when a request is ambiguous.",
    attempted: "Putting the full schema in the prompt (too long, worse), a few-shot set of 20 examples (68%). Claude suggested schema linking but we're not sure how to implement it.",
    constraints: "Read-only access; queries must finish within 30 s. No customer data may leave our cloud.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Hosted LLM via LangChain SQL chain",
      task: "NLP / text",
      dataset: "Warehouse schema (140 tables) with column descriptions, a metrics glossary of 60 definitions, and 250 benchmark questions with gold SQL and expected results.",
      currentMetrics: "Execution accuracy 0.61",
      targetMetrics: "Execution accuracy ≥ 0.85; ≥ 80% of ambiguous questions answered with a clarifying question",
      frameworkVersions: "LangChain 0.2, Snowflake SQL dialect",
      hardwareConstraints: "End-to-end answer ≤ 30 s",
    },
    outcome: "A text-to-SQL pipeline using schema linking and the metrics glossary, evaluated on the benchmark.",
    criteria: [
      "Execution accuracy ≥ 0.85 on the 250-question benchmark",
      "≥ 80% of the 30 ambiguous benchmark questions get a clarifying question",
      "Fiscal-year logic correct in all date-related benchmark questions",
      "Only read-only SQL is ever executed",
    ],
  },
  {
    key: "ai-21",
    category: "optimization",
    tech: ["mlflow", "pytorch", "python"],
    title: "Hyperparameter search costs 200 GPU-hours per model; need it under 40",
    summary: "Every new model version triggers a grid search that takes days and a large share of our GPU budget.",
    description: `## Context
We tune a text classifier (fine-tuned transformer) for 9 client domains. Each tuning run is a grid over learning rate, batch size, warmup, weight decay and epochs — about 200 GPU-hours. Results are tracked in MLflow.

## The problem
Tuning blocks releases for 3–4 days per domain and eats 60% of our GPU budget. Most grid points are clearly bad early in training.`,
    current: "~200 GPU-hours and 3–4 days per domain to tune.",
    expected: "≤ 40 GPU-hours per domain with final macro-F1 within 0.5 points of the grid search.",
    attempted: "Random search with fewer trials (sometimes 2 points worse), reducing epochs. ChatGPT recommended Bayesian optimization without details for our setup.",
    constraints: "4× A10G GPUs shared by the team. Results must be logged in MLflow.",
    difficulty: "INTERMEDIATE",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "DeBERTa-v3-base fine-tuned per domain",
      task: "Classification",
      dataset: "9 domain datasets (8k–60k examples each) with fixed train/val/test splits and the full grid-search results for comparison.",
      currentMetrics: "200 GPU-hours per domain; reference macro-F1 from the grid per domain",
      targetMetrics: "≤ 40 GPU-hours; macro-F1 within 0.5 points of the grid result on every domain",
      frameworkVersions: "PyTorch 2.3, transformers 4.41, MLflow 2.13",
      hardwareConstraints: "4× A10G 24GB",
    },
    outcome: "A tuning strategy (search algorithm, early stopping, budgets) with results across all 9 domains.",
    criteria: [
      "≤ 40 GPU-hours per domain (MLflow logs)",
      "Macro-F1 within 0.5 points of the grid result on all 9 domains",
      "Reusable script integrated with MLflow",
    ],
  },
  {
    key: "ai-22",
    category: "ai-ml",
    tech: ["pytorch", "hugging-face-transformers", "python"],
    title: "Multi-label product tagging with 1,400 labels: rare tags never predicted",
    summary: "A catalogue tagger predicts the 200 most common tags well but almost never assigns the long tail.",
    description: `## Context
An e-commerce marketplace tags products with attributes (style, occasion, material, fit…) from 1,400 labels using title, description and one image. The model is a text encoder with a sigmoid head.

## The problem
Micro-F1 is 0.72, but macro-F1 is 0.31: 900 labels with fewer than 50 examples are almost never predicted. Merchandisers need the rare tags for filters.`,
    current: "Micro-F1 0.72; macro-F1 0.31; 900 labels with recall under 0.1.",
    expected: "Macro-F1 ≥ 0.50 with micro-F1 ≥ 0.72.",
    attempted: "Class-weighted BCE (precision crashed), per-label thresholds tuned on validation (small gain). An AI assistant suggested oversampling, which we found impractical for multi-label data.",
    constraints: "Inference ≤ 100 ms per product on a T4. Label hierarchy available (labels belong to 40 groups).",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "XLM-RoBERTa-base encoder + sigmoid head",
      task: "Classification",
      dataset: "310k products with multi-label annotations (1,400 labels in 40 groups, long-tailed), title, description and image URL.",
      currentMetrics: "Micro-F1 0.72; macro-F1 0.31",
      targetMetrics: "Macro-F1 ≥ 0.50; micro-F1 ≥ 0.72",
      frameworkVersions: "PyTorch 2.3, transformers 4.41",
      hardwareConstraints: "≤ 100 ms per product on an NVIDIA T4",
    },
    outcome: "A model and training strategy that handle the long tail, evaluated by frequency bucket.",
    criteria: [
      "Macro-F1 ≥ 0.50 on the test split",
      "Micro-F1 ≥ 0.72 on the test split",
      "Results reported for head, medium and tail label buckets",
      "≤ 100 ms per product on a T4",
    ],
  },
  {
    key: "ai-23",
    category: "ai-ml",
    tech: ["opencv", "pytorch", "python"],
    title: "Exercise rep counting miscounts squats and push-ups from phone video",
    summary: "A fitness app counts reps from pose keypoints, but camera angle and fast reps cause 25% counting errors.",
    description: `## Context
A fitness app counts squats, push-ups and lunges from the front phone camera using a pose-estimation model and angle thresholds on knees and elbows.

## The problem
Counts are wrong in 25% of sets: side angles hide joints, fast reps are merged, and partial reps are counted. Users stop trusting the app.`,
    current: "Exact-count accuracy 75% per set; partial reps counted as full reps.",
    expected: "Exact-count accuracy ≥ 95% per set and partial reps flagged.",
    attempted: "Smoothing keypoints with a moving average (added lag), per-user calibration rep. ChatGPT suggested better thresholds.",
    constraints: "Must run on-device at 30 FPS on mid-range Android phones (Snapdragon 7-series).",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Pose estimation (17 keypoints) + rule-based counter",
      task: "Other",
      dataset: "620 labelled exercise videos (3 exercises, 48 people, varied angles) with per-rep start/end timestamps and partial-rep labels.",
      currentMetrics: "Exact-count accuracy 75%; partial-rep detection 0%",
      targetMetrics: "Exact-count accuracy ≥ 95%; partial-rep detection F1 ≥ 0.80",
      frameworkVersions: "PyTorch 2.3 (training), OpenCV 4.9",
      hardwareConstraints: "On-device 30 FPS on Snapdragon 7-series",
    },
    outcome: "A counting approach robust to angle and speed, evaluated on the labelled videos.",
    criteria: [
      "Exact rep count in ≥ 95% of sets in the test videos",
      "Partial-rep detection F1 ≥ 0.80",
      "Runs at 30 FPS on a Snapdragon 7-series phone",
    ],
  },
  {
    key: "ai-24",
    category: "bug-error",
    tech: ["scikit-learn", "pandas", "python"],
    title: "Validation AUC 0.97 but production AUC 0.71 — suspected data leakage",
    summary: "A hospital-readmission model looked excellent offline and performs poorly in production; we suspect leakage.",
    description: `## Context
A 30-day readmission model was trained on 3 years of encounter data with 220 features from the data warehouse, including diagnosis codes, labs and discharge information.

## The problem
Offline validation AUC is 0.97, but over 3 months in production AUC is 0.71. Top features include "discharge disposition" and counts of follow-up appointments, which may not be known at prediction time.`,
    current: "Offline AUC 0.97; production AUC 0.71.",
    expected: "An honest offline evaluation that matches production within 0.03 AUC, and the best leak-free model.",
    attempted: "Random K-fold (where we got 0.97), removing 3 suspicious features (0.93 offline, still too high). Claude listed common leakage types; we need a systematic audit.",
    constraints: "Prediction happens at discharge time. Research use; not for clinical decisions without review.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "EXPLANATION",
    template: {
      model: "Gradient-boosted classifier, 220 features",
      task: "Classification",
      dataset: "3 years of de-identified encounters (180k) with feature timestamps, and 3 months of production predictions with outcomes.",
      currentMetrics: "Offline AUC 0.97; production AUC 0.71",
      targetMetrics: "Offline AUC within 0.03 of a production-like backtest; best leak-free AUC reported",
      frameworkVersions: "scikit-learn 1.4, pandas 2.2",
    },
    outcome: "A leakage audit listing leaking features and evaluation flaws, with a corrected training setup.",
    criteria: [
      "Every leaking feature listed with the evidence (timestamp availability)",
      "Corrected evaluation uses a time-based split with prediction-time features only",
      "Corrected offline AUC within 0.03 of the 3-month production AUC",
    ],
  },
  {
    key: "ai-25",
    category: "optimization",
    tech: ["python", "numpy"],
    title: "Vector search over 20M embeddings: p95 380 ms, need 50 ms",
    summary: "Semantic search for a legal-documents product is too slow at our corpus size and the index barely fits in memory.",
    description: `## Context
We search 20M paragraph embeddings (768 dimensions, float32) with an HNSW index. Queries also filter by jurisdiction and date range.

## The problem
p95 latency is 380 ms and the index uses 74 GB of RAM. With filters, recall@10 drops to 0.81 because filtering happens after the approximate search.`,
    current: "p95 380 ms; 74 GB RAM; recall@10 0.81 with filters.",
    expected: "p95 ≤ 50 ms, RAM ≤ 32 GB, filtered recall@10 ≥ 0.95.",
    attempted: "Lowering ef_search (recall dropped), scalar quantization in a test (RAM ok, recall 0.88). ChatGPT suggested a managed vector database, which isn't allowed for this data.",
    constraints: "Self-hosted only, one 64 GB RAM / 16 vCPU machine per replica. Corpus grows 1M/month.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "768-d sentence embeddings with an HNSW index",
      task: "Other",
      dataset: "20M embeddings with jurisdiction and date metadata; 2,000 benchmark queries with exact top-10 ground truth (brute force).",
      currentMetrics: "p95 380 ms; RAM 74 GB; filtered recall@10 0.81",
      targetMetrics: "p95 ≤ 50 ms; RAM ≤ 32 GB; filtered recall@10 ≥ 0.95",
      frameworkVersions: "Python 3.11, NumPy 1.26, hnswlib / FAISS",
      hardwareConstraints: "64 GB RAM, 16 vCPU per replica, no GPU",
    },
    outcome: "An indexing approach (compression, filtering strategy) meeting latency, memory and recall.",
    criteria: [
      "p95 ≤ 50 ms on the 2,000 benchmark queries",
      "Index RAM ≤ 32 GB",
      "Filtered recall@10 ≥ 0.95 against brute-force ground truth",
      "Insertion strategy for 1M new embeddings per month",
    ],
  },
  {
    key: "ai-26",
    category: "ai-ml",
    tech: ["hugging-face-transformers", "pytorch", "python"],
    title: "Fine-tuned 7B model for insurance Q&A hallucinates policy details",
    summary: "A small open model fine-tuned on our policy Q&A invents coverage limits and exclusions in 18% of answers.",
    description: `## Context
We fine-tuned a 7B open-weight instruction model with LoRA on 12k question–answer pairs about our insurance products so it can run on-premise.

## The problem
On a 400-question evaluation, 18% of answers state wrong limits, waiting periods or exclusions with full confidence. It rarely says "I don't know" even for products not in the training data.`,
    current: "18% of answers contain fabricated policy details; 2% abstain on out-of-scope questions.",
    expected: "≤ 3% fabricated details and ≥ 90% abstention on out-of-scope questions.",
    attempted: "More epochs (worse), lower temperature, adding “answer only from the policy” to the system prompt. Claude suggested retrieval, which we'd like evaluated properly against fine-tuning.",
    constraints: "Must run on-premise on 2× A10G 24GB. Answer latency ≤ 4 s.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "7B open-weight instruction model + LoRA",
      task: "Generative",
      dataset: "12k Q&A training pairs, 85 policy wording documents, 400-question evaluation set (60 out-of-scope) with gold answers.",
      currentMetrics: "Fabricated details 18%; out-of-scope abstention 2%",
      targetMetrics: "Fabricated details ≤ 3%; out-of-scope abstention ≥ 90%; correct answers ≥ 85%",
      frameworkVersions: "transformers 4.41, PEFT 0.11, PyTorch 2.3",
      hardwareConstraints: "2× A10G 24GB on-premise; latency ≤ 4 s",
    },
    outcome: "A system (retrieval, fine-tuning and/or verification) that answers faithfully from policy wording.",
    criteria: [
      "≤ 3% answers with fabricated details on the 400-question set (graded rubric)",
      "≥ 90% abstention on the 60 out-of-scope questions",
      "≥ 85% fully correct answers",
      "p95 latency ≤ 4 s on 2× A10G",
    ],
  },
  {
    key: "ai-27",
    category: "ai-ml",
    tech: ["pytorch", "opencv", "python"],
    title: "Satellite change detection flags seasonal vegetation as new construction",
    summary: "A model detecting unauthorized construction from Sentinel-2 imagery produces many false positives every monsoon.",
    description: `## Context
A municipal project compares Sentinel-2 image pairs (10 m resolution) to flag new construction. We use a Siamese U-Net on RGB + NIR bands.

## The problem
Precision drops from 0.78 in dry months to 0.31 after the monsoon: vegetation growth, flooding and cloud shadows are flagged as change. Inspectors waste visits.`,
    current: "Precision 0.31 on monsoon pairs vs 0.78 on dry-season pairs; recall 0.80.",
    expected: "Precision ≥ 0.70 in every season with recall ≥ 0.75.",
    attempted: "Cloud masking with the scene classification layer, NDVI thresholding as a post-filter (removed real construction on vegetated plots). An AI assistant suggested more training data.",
    constraints: "Free Sentinel-2 data only; processing a district (2,500 km²) per month must take ≤ 2 hours on one GPU.",
    difficulty: "ADVANCED",
    effort: "WEEK_PLUS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Siamese U-Net (RGB + NIR)",
      task: "Segmentation",
      dataset: "1,900 labelled image-pair tiles (256×256) across 3 districts and all seasons; test tiles from a fourth district.",
      currentMetrics: "Precision monsoon 0.31 / dry 0.78; recall 0.80",
      targetMetrics: "Precision ≥ 0.70 every season; recall ≥ 0.75",
      frameworkVersions: "PyTorch 2.3, rasterio 1.3, OpenCV 4.9",
      hardwareConstraints: "≤ 2 hours per district per month on one RTX 3090",
    },
    outcome: "A change-detection approach robust to seasonal effects, evaluated per season on the unseen district.",
    criteria: [
      "Precision ≥ 0.70 for each season on the unseen district",
      "Recall ≥ 0.75 overall",
      "District processing ≤ 2 hours on one RTX 3090",
    ],
  },
  {
    key: "ai-28",
    category: "ai-ml",
    tech: ["pytorch", "python", "numpy"],
    title: "Reinforcement learning agent for warehouse picking routes doesn't converge",
    summary: "A PPO agent learning picker routes in a warehouse simulator plateaus below our simple heuristic.",
    description: `## Context
We built a warehouse simulator (grid with 1,200 locations, 6 pickers, order batches) and trained a PPO agent to assign and route picks, aiming to beat our nearest-neighbour heuristic.

## The problem
After 40M environment steps, the agent's average order completion time is 11% worse than the heuristic, and training curves oscillate. Reward is negative time per step plus +10 per completed order.`,
    current: "Agent 11% slower than the heuristic after 40M steps; unstable learning curves.",
    expected: "Agent at least 8% faster than the heuristic on the evaluation scenarios.",
    attempted: "Reward scaling, larger networks, curriculum from 2 to 6 pickers. ChatGPT suggested tuning the learning rate.",
    constraints: "Simulator provided (Python, ~3,000 steps/s per core). Compute: 32 CPU cores and 1 GPU for 1 week.",
    difficulty: "EXPERT",
    effort: "WEEK_PLUS",
    help: "EXPLANATION",
    template: {
      model: "PPO (actor-critic, MLP policy)",
      task: "Reinforcement learning",
      dataset: "Warehouse simulator with 50 fixed evaluation scenarios built from real order histories.",
      currentMetrics: "Average completion time +11% vs nearest-neighbour heuristic",
      targetMetrics: "Average completion time ≤ −8% vs heuristic across the 50 scenarios",
      frameworkVersions: "PyTorch 2.3, Gymnasium 0.29",
      hardwareConstraints: "32 CPU cores + 1 GPU for 1 week",
    },
    outcome: "A diagnosis of why learning fails and a formulation (observation, action, reward) that beats the heuristic.",
    criteria: [
      "Explains the failure modes with evidence from training logs",
      "Agent ≥ 8% faster than the heuristic on the 50 evaluation scenarios",
      "Results stable across 3 random seeds",
    ],
  },
  {
    key: "ai-29",
    category: "ai-ml",
    tech: ["pytorch", "python", "pandas"],
    title: "Active learning to cut labelling cost for a defect-image classifier",
    summary: "Labelling new defect images costs ₹40 each; we want the same accuracy with far fewer labels.",
    description: `## Context
A textile factory classifies fabric defects (12 types) from line-scan images. 150k unlabelled images arrive monthly; experts label 2,000 per month at ₹40 each.

## The problem
Randomly chosen images are mostly "no defect" or common defects, so rare defects stay under-represented and accuracy on them is 0.52. We need to choose which images to label.`,
    current: "Rare-defect recall 0.52 after labelling 10,000 randomly chosen images.",
    expected: "Rare-defect recall ≥ 0.80 with no more than 6,000 labelled images.",
    attempted: "Uncertainty sampling with softmax entropy (selected blurry, useless images), clustering embeddings. An AI assistant gave a general overview of active learning strategies.",
    constraints: "Expert labelling capacity: 500 images per week. Retraining once a week on one GPU.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "ResNet-50 classifier, 12 classes",
      task: "Classification",
      dataset: "10,000 labelled images (for simulation, with labels hidden), 150k unlabelled images, 2,000-image balanced test set.",
      currentMetrics: "Rare-defect recall 0.52 with 10,000 random labels",
      targetMetrics: "Rare-defect recall ≥ 0.80 with ≤ 6,000 labels; overall accuracy ≥ current",
      frameworkVersions: "PyTorch 2.3, torchvision 0.18",
      hardwareConstraints: "One GPU, weekly retraining",
    },
    outcome: "An active learning loop simulated on the labelled pool, ready to run weekly.",
    criteria: [
      "Simulation reaches rare-defect recall ≥ 0.80 within 6,000 labels",
      "Overall test accuracy not lower than the 10,000-random-label baseline",
      "Selection strategy filters out low-quality (blurry) images",
      "Learning curves for random vs active selection attached",
    ],
  },
  {
    key: "ai-30",
    category: "optimization",
    tech: ["pytorch", "docker", "onnx"],
    title: "Model serving cold start takes 40 s on serverless GPUs",
    summary: "Our image-captioning API scales to zero to save cost, but the first request after idle waits 40 seconds.",
    description: `## Context
An image-captioning model (1.2 GB weights) is served from a Docker container on a serverless GPU platform that scales to zero after 5 minutes idle.

## The problem
Cold start is ~40 s: image pull (~14 s), Python imports (~6 s), weight loading to GPU (~12 s) and CUDA warmup (~8 s). Users see timeouts in the morning and after quiet periods.`,
    current: "~40 s cold start; warm p95 is 450 ms.",
    expected: "Cold start ≤ 8 s without keeping a GPU always on.",
    attempted: "Smaller base image (saved 4 s), lazy imports. Claude suggested keeping one instance warm, which doubles our monthly cost.",
    constraints: "Serverless GPU (scale to zero). Monthly budget can't increase more than 15%.",
    difficulty: "ADVANCED",
    effort: "ONE_TO_THREE_DAYS",
    help: "TECHNICAL_SOLUTION",
    template: {
      model: "Vision-encoder + text-decoder captioning model (1.2 GB)",
      task: "Generative",
      dataset: "Load profile of 30 days of request timestamps for cost simulation.",
      currentMetrics: "Cold start ~40 s; warm p95 450 ms",
      targetMetrics: "Cold start ≤ 8 s; warm p95 ≤ 450 ms; cost increase ≤ 15%",
      frameworkVersions: "PyTorch 2.3, ONNX Runtime GPU 1.18, Docker",
      hardwareConstraints: "Serverless NVIDIA L4 instances, scale to zero",
    },
    outcome: "A packaging and loading strategy (and, if needed, warm-up policy) meeting cold-start and cost targets.",
    criteria: [
      "Measured cold start ≤ 8 s over 10 trials",
      "Warm p95 latency ≤ 450 ms",
      "Cost simulation on the 30-day load profile shows ≤ 15% increase",
      "Breakdown of the cold-start timeline before and after",
    ],
  },
];
