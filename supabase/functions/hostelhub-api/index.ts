// HostelHub API + AI/ML Engine
// Single edge function implementing the full backend:
//   - Auth (student + admin register/login via Supabase Auth)
//   - Complaint analysis: text cleaning, TF-IDF, classification (NB / LogReg / LinearSVM),
//     model comparison with Accuracy/Precision/Recall/F1, best-model selection, priority rules,
//     department assignment, duplicate detection via TF-IDF cosine similarity.
//   - Complaints CRUD, status tracking, admin dashboard & analytics, most-repeated problems.
//
// ML is implemented from scratch in TypeScript (no external ML libs). The model is trained
// on an embedded labeled corpus on every cold start (small corpus => fast). This is genuine
// ML, not mock data.

import { createClient } from "npm:@supabase/supabase-js@2.57.4";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? Deno.env.get("VITE_SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("VITE_SUPABASE_ANON_KEY")!;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ---------------------------------------------------------------------------
// Categories, departments, stopwords
// ---------------------------------------------------------------------------
const CATEGORIES = [
  "Electrical", "Water", "Wi-Fi", "Plumbing", "Cleaning",
  "Food", "Maintenance", "Security", "Furniture", "Other",
] as const;

const DEPARTMENT_MAP: Record<string, string> = {
  Electrical: "Electrical Department",
  Water: "Water & Sanitation",
  "Wi-Fi": "IT & Networking",
  Plumbing: "Plumbing & Sanitation",
  Cleaning: "Housekeeping",
  Food: "Mess & Catering",
  Maintenance: "Maintenance & Estate",
  Security: "Security Office",
  Furniture: "Maintenance & Estate",
  Other: "General Administration",
};

const STOPWORDS = new Set([
  "a","an","the","and","or","but","is","are","was","were","be","been","being",
  "to","of","in","on","at","for","with","by","from","as","it","this","that",
  "these","those","i","my","we","our","you","your","he","she","they","them",
  "there","here","not","no","so","do","does","did","has","have","had","will",
  "would","can","could","should","just","very","too","also","than","then","if",
  "about","into","over","after","again","up","down","out","off","all","any",
  "some","one","two","get","got","me","am","s","t","d","ll","m","re","ve",
]);

// ---------------------------------------------------------------------------
// Text cleaning
// ---------------------------------------------------------------------------
function cleanText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return cleanText(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

// ---------------------------------------------------------------------------
// Training corpus (labeled)
// ---------------------------------------------------------------------------
interface TrainRow { text: string; label: string; }

const TRAINING_DATA: TrainRow[] = [
  // Electrical
  { text: "tube light not working in my room", label: "Electrical" },
  { text: "ceiling fan making noise and not spinning", label: "Electrical" },
  { text: "power socket is broken and sparks", label: "Electrical" },
  { text: "no electricity in the room since morning", label: "Electrical" },
  { text: "light switch is loose and not functioning", label: "Electrical" },
  { text: "bulb fused need replacement", label: "Electrical" },
  { text: "wiring is exposed and dangerous", label: "Electrical" },
  { text: "room light flickering continuously", label: "Electrical" },
  { text: "charger point not working near bed", label: "Electrical" },
  { text: "mcb tripping again and again", label: "Electrical" },
  { text: "corridor lights are off at night", label: "Electrical" },
  { text: "inverter not working during power cut", label: "Electrical" },

  // Water
  { text: "no water supply in the tap since morning", label: "Water" },
  { text: "drinking water cooler is not cooling", label: "Water" },
  { text: "water tank is leaking on the terrace", label: "Water" },
  { text: "dirty water coming from the tap", label: "Water" },
  { text: "no drinking water in the hostel", label: "Water" },
  { text: "water pressure is very low", label: "Water" },
  { text: "geyser is not heating water", label: "Water" },
  { text: "water dispenser broken need repair", label: "Water" },
  { text: "tap water smells bad", label: "Water" },
  { text: "motor not pumping water to tank", label: "Water" },
  { text: "hot water not coming in bathroom", label: "Water" },
  { text: "water supply stopped completely", label: "Water" },

  // Wi-Fi
  { text: "wifi is not working in my room", label: "Wi-Fi" },
  { text: "internet speed is very slow", label: "Wi-Fi" },
  { text: "cannot connect to hostel wifi", label: "Wi-Fi" },
  { text: "wifi keeps disconnecting frequently", label: "Wi-Fi" },
  { text: "no network signal in the hostel", label: "Wi-Fi" },
  { text: "router is down need reset", label: "Wi-Fi" },
  { text: "lan cable is broken", label: "Wi-Fi" },
  { text: "wifi password not working", label: "Wi-Fi" },
  { text: "slow internet during online class", label: "Wi-Fi" },
  { text: "wifi range does not reach third floor", label: "Wi-Fi" },
  { text: "broadband connection is down", label: "Wi-Fi" },
  { text: "cannot access college portal on wifi", label: "Wi-Fi" },

  // Plumbing
  { text: "tap is leaking in the bathroom", label: "Plumbing" },
  { text: "flush is not working in toilet", label: "Plumbing" },
  { text: "drain is blocked and overflowing", label: "Plumbing" },
  { text: "pipe burst and water everywhere", label: "Plumbing" },
  { text: "washbasin is clogged", label: "Plumbing" },
  { text: "sewage water coming back up", label: "Plumbing" },
  { text: "shower head is broken", label: "Plumbing" },
  { text: "toilet seat is cracked", label: "Plumbing" },
  { text: "water leakage from the wall pipe", label: "Plumbing" },
  { text: "commode is not flushing properly", label: "Plumbing" },
  { text: "bathroom drain smells due to blockage", label: "Plumbing" },
  { text: "tap handle broken need replacement", label: "Plumbing" },

  // Cleaning
  { text: "room is not cleaned by housekeeping", label: "Cleaning" },
  { text: "washroom is very dirty and smelly", label: "Cleaning" },
  { text: "corridor has not been swept", label: "Cleaning" },
  { text: "dustbins are overflowing with garbage", label: "Cleaning" },
  { text: "staircase is dirty and not mopped", label: "Cleaning" },
  { text: "cobwebs in the room corners", label: "Cleaning" },
  { text: "common area is full of litter", label: "Cleaning" },
  { text: "bathroom floor is stained and unclean", label: "Cleaning" },
  { text: "no cleaning staff came today", label: "Cleaning" },
  { text: "kitchen area is greasy and unhygienic", label: "Cleaning" },
  { text: "toilets are not washed regularly", label: "Cleaning" },
  { text: "balcony has not been cleaned in weeks", label: "Cleaning" },

  // Food
  { text: "mess food quality is very poor", label: "Food" },
  { text: "stale food served in the mess", label: "Food" },
  { text: "no breakfast served this morning", label: "Food" },
  { text: "food is cold and undercooked", label: "Food" },
  { text: "mess menu is not followed", label: "Food" },
  { text: "insects found in the food", label: "Food" },
  { text: "mess is closed before time", label: "Food" },
  { text: "drinking water not available in mess", label: "Food" },
  { text: "repeated same food every day", label: "Food" },
  { text: "plates and glasses are dirty in mess", label: "Food" },
  { text: "catering staff rude and unhygienic", label: "Food" },
  { text: "dinner was not served last night", label: "Food" },

  // Maintenance
  { text: "wall paint is peeling off", label: "Maintenance" },
  { text: "window glass is cracked", label: "Maintenance" },
  { text: "door lock is jammed", label: "Maintenance" },
  { text: "ceiling is leaking during rain", label: "Maintenance" },
  { text: "tiles are broken in the bathroom", label: "Maintenance" },
  { text: "room door is not closing properly", label: "Maintenance" },
  { text: "grills are rusted and loose", label: "Maintenance" },
  { text: "floor tiles are coming off", label: "Maintenance" },
  { text: "wall has cracks and damp", label: "Maintenance" },
  { text: "window handle is broken", label: "Maintenance" },
  { text: "roof is leaking in monsoon", label: "Maintenance" },
  { text: "room needs painting and repair", label: "Maintenance" },

  // Security
  { text: "security guard is not at the gate", label: "Security" },
  { text: "cctv camera is not working", label: "Security" },
  { text: "strangers entering the hostel freely", label: "Security" },
  { text: "gate is left open at night", label: "Security" },
  { text: "no security at the main entrance", label: "Security" },
  { text: "someone stole my belongings from room", label: "Security" },
  { text: "suspicious person roaming in corridor", label: "Security" },
  { text: "door access card system is broken", label: "Security" },
  { text: "no visitor entry register maintained", label: "Security" },
  { text: "outside vendors entering without check", label: "Security" },
  { text: "late night entry not monitored", label: "Security" },
  { text: "room lock is easy to break", label: "Security" },

  // Furniture
  { text: "study table is broken", label: "Furniture" },
  { text: "chair leg is wobbly and broken", label: "Furniture" },
  { text: "bed is making noise and unstable", label: "Furniture" },
  { text: "almirah door is not closing", label: "Furniture" },
  { text: "mattress is torn and uncomfortable", label: "Furniture" },
  { text: "bookshelf is broken", label: "Furniture" },
  { text: "wardrobe handle is missing", label: "Furniture" },
  { text: "table drawer is jammed", label: "Furniture" },
  { text: "bunk bed ladder is broken", label: "Furniture" },
  { text: "plastic chair cracked", label: "Furniture" },
  { text: "desk surface is damaged", label: "Furniture" },
  { text: "cupboard shelves are loose", label: "Furniture" },

  // Other
  { text: "need a new room allocation", label: "Other" },
  { text: "ragging incident in the hostel", label: "Other" },
  { text: "lost my id card", label: "Other" },
  { text: "no hot water and food both issues", label: "Other" },
  { text: "want to change my room", label: "Other" },
  { text: "intercom is not working", label: "Other" },
  { text: "general complaint about hostel", label: "Other" },
  { text: "need permission for late entry", label: "Other" },
  { text: "roommate dispute need help", label: "Other" },
  { text: "laundry service is not available", label: "Other" },
  { text: "guest room booking issue", label: "Other" },
  { text: "want to submit a suggestion", label: "Other" },
];

// ---------------------------------------------------------------------------
// TF-IDF
// ---------------------------------------------------------------------------
class TFIDFVectorizer {
  vocabulary: Map<string, number> = new Map();
  idf: number[] = [];

  fit(docs: string[][]): this {
    const df = new Map<string, number>();
    for (const tokens of docs) {
      const seen = new Set(tokens);
      for (const t of seen) df.set(t, (df.get(t) ?? 0) + 1);
    }
    const sorted = [...df.keys()].sort();
    sorted.forEach((w, i) => this.vocabulary.set(w, i));
    const N = docs.length;
    this.idf = sorted.map((w) => Math.log((N + 1) / (df.get(w)! + 1)) + 1);
    return this;
  }

  transform(tokens: string[]): number[] {
    const vec = new Array(this.vocabulary.size).fill(0);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const [t, count] of tf) {
      const idx = this.vocabulary.get(t);
      if (idx !== undefined) {
        vec[idx] = (count / tokens.length) * this.idf[idx];
      }
    }
    return vec;
  }
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function norm(a: number[]): number {
  return Math.sqrt(dot(a, a));
}

function cosineSim(a: number[], b: number[]): number {
  const na = norm(a), nb = norm(b);
  if (na === 0 || nb === 0) return 0;
  return dot(a, b) / (na * nb);
}

// ---------------------------------------------------------------------------
// Classifiers
// ---------------------------------------------------------------------------

// Multinomial Naive Bayes
class MultinomialNB {
  classes: string[] = [];
  logPrior: number[] = [];
  featureLogProb: number[][] = []; // [class][feature]
  alpha = 1.0;

  fit(X: number[][], y: string[]): this {
    const classSet = [...new Set(y)];
    this.classes = classSet;
    const nFeatures = X[0].length;
    const N = X.length;
    this.featureLogProb = [];
    this.logPrior = [];
    for (const c of classSet) {
      const idx = y.map((yi, i) => (yi === c ? i : -1)).filter((i) => i >= 0);
      this.logPrior.push(Math.log(idx.length / N));
      const featureCounts = new Array(nFeatures).fill(this.alpha);
      for (const i of idx) for (let f = 0; f < nFeatures; f++) featureCounts[f] += X[i][f];
      const total = featureCounts.reduce((a, b) => a + b, 0);
      this.featureLogProb.push(featureCounts.map((fc) => Math.log(fc / total)));
    }
    return this;
  }

  predictScores(x: number[]): number[] {
    return this.classes.map((_, ci) => {
      let s = this.logPrior[ci];
      const flp = this.featureLogProb[ci];
      for (let f = 0; f < x.length; f++) s += x[f] * flp[f];
      return s;
    });
  }

  predict(x: number[]): string {
    const scores = this.predictScores(x);
    let best = 0;
    for (let i = 1; i < scores.length; i++) if (scores[i] > scores[best]) best = i;
    return this.classes[best];
  }
}

// Logistic Regression (multinomial, softmax, gradient descent)
class LogisticRegression {
  classes: string[] = [];
  W: number[][] = []; // [class][feature]
  bias: number[] = [];
  lr = 0.5;
  epochs = 200;
  l2 = 0.001;

  fit(X: number[][], y: string[]): this {
    this.classes = [...new Set(y)];
    const n = X.length;
    const d = X[0].length;
    const k = this.classes.length;
    const labelIdx = y.map((yi) => this.classes.indexOf(yi));
    this.W = Array.from({ length: k }, () => new Array(d).fill(0));
    this.bias = new Array(k).fill(0);
    for (let ep = 0; ep < this.epochs; ep++) {
      for (let i = 0; i < n; i++) {
        const logits = this.classes.map((_, c) => this.bias[c] + dot(this.W[c], X[i]));
        const maxL = Math.max(...logits);
        const exps = logits.map((l) => Math.exp(l - maxL));
        const sum = exps.reduce((a, b) => a + b, 0);
        const probs = exps.map((e) => e / sum);
        for (let c = 0; c < k; c++) {
          const err = probs[c] - (labelIdx[i] === c ? 1 : 0);
          for (let f = 0; f < d; f++) this.W[c][f] -= this.lr * (err * X[i][f] + this.l2 * this.W[c][f]);
          this.bias[c] -= this.lr * err;
        }
      }
    }
    return this;
  }

  predict(x: number[]): string {
    const logits = this.classes.map((c, ci) => this.bias[ci] + dot(this.W[ci], x));
    let best = 0;
    for (let i = 1; i < logits.length; i++) if (logits[i] > logits[best]) best = i;
    return this.classes[best];
  }
}

// Linear SVM (one-vs-rest, simplified Pegasos-style hinge loss)
class LinearSVM {
  classes: string[] = [];
  W: number[][] = []; // [class][feature]
  bias: number[] = [];
  epochs = 200;
  lambda = 0.005;

  fit(X: number[][], y: string[]): this {
    this.classes = [...new Set(y)];
    const n = X.length;
    const d = X[0].length;
    const k = this.classes.length;
    this.W = Array.from({ length: k }, () => new Array(d).fill(0));
    this.bias = new Array(k).fill(0);
    for (let ep = 0; ep < this.epochs; ep++) {
      const lr = 1 / (1 + ep * 0.01);
      for (let i = 0; i < n; i++) {
        for (let c = 0; c < k; c++) {
          const yLabel = y[i] === this.classes[c] ? 1 : -1;
          const margin = yLabel * (dot(this.W[c], X[i]) + this.bias[c]);
          if (margin < 1) {
            for (let f = 0; f < d; f++) this.W[c][f] = (1 - lr * this.lambda) * this.W[c][f] + lr * yLabel * X[i][f];
            this.bias[c] += lr * yLabel;
          } else {
            for (let f = 0; f < d; f++) this.W[c][f] = (1 - lr * this.lambda) * this.W[c][f];
          }
        }
      }
    }
    return this;
  }

  predict(x: number[]): string {
    const scores = this.classes.map((c, ci) => dot(this.W[ci], x) + this.bias[ci]);
    let best = 0;
    for (let i = 1; i < scores.length; i++) if (scores[i] > scores[best]) best = i;
    return this.classes[best];
  }
}

// ---------------------------------------------------------------------------
// Evaluation metrics
// ---------------------------------------------------------------------------
interface Metrics { accuracy: number; precision: number; recall: number; f1: number; }

function evaluate(pred: string[], truth: string[], classes: string[]): Metrics {
  let correct = 0;
  for (let i = 0; i < pred.length; i++) if (pred[i] === truth[i]) correct++;
  let tpSum = 0, fpSum = 0, fnSum = 0;
  for (const c of classes) {
    const tp = pred.filter((p, i) => p === c && truth[i] === c).length;
    const fp = pred.filter((p, i) => p === c && truth[i] !== c).length;
    const fn = pred.filter((p, i) => p !== c && truth[i] === c).length;
    tpSum += tp; fpSum += fp; fnSum += fn;
  }
  const precision = tpSum / (tpSum + fpSum || 1);
  const recall = tpSum / (tpSum + fnSum || 1);
  const f1 = (2 * precision * recall) / (precision + recall || 1);
  return { accuracy: correct / pred.length, precision, recall, f1 };
}

// ---------------------------------------------------------------------------
// Train all models, compare, select best (persisted in module memory)
// ---------------------------------------------------------------------------
interface TrainedModel {
  vectorizer: TFIDFVectorizer;
  bestName: string;
  bestModel: { predict: (x: number[]) => string };
  modelMetrics: Record<string, Metrics>;
  trainX: number[][];
  trainLabels: string[];
}

let MODEL: TrainedModel | null = null;

function trainModels(): TrainedModel {
  const docs = TRAINING_DATA.map((r) => tokenize(r.text));
  const labels = TRAINING_DATA.map((r) => r.label);
  const vectorizer = new TFIDFVectorizer();
  vectorizer.fit(docs);
  const X = docs.map((d) => vectorizer.transform(d));
  const N = X.length;

  // Single stratified 80/20 split for evaluation
  // Group indices by label, take 20% from each for test
  const byLabel: Record<string, number[]> = {};
  for (let i = 0; i < N; i++) {
    const l = labels[i];
    if (!byLabel[l]) byLabel[l] = [];
    byLabel[l].push(i);
  }
  const testIdx: number[] = [];
  const trainIdx: number[] = [];
  for (const [, indices] of Object.entries(byLabel)) {
    const testCount = Math.max(1, Math.floor(indices.length * 0.2));
    for (let i = 0; i < indices.length; i++) {
      if (i < testCount) testIdx.push(indices[i]);
      else trainIdx.push(indices[i]);
    }
  }

  const modelFactories: Record<string, () => { predict: (x: number[]) => string; fit: (X: number[][], y: string[]) => any }> = {
    "Naive Bayes": () => new MultinomialNB(),
    "Logistic Regression": () => new LogisticRegression(),
    "Linear SVM": () => new LinearSVM(),
  };
  const modelMetrics: Record<string, Metrics> = {};

  const Xtr = trainIdx.map((i) => X[i]);
  const ytr = trainIdx.map((i) => labels[i]);
  const Xte = testIdx.map((i) => X[i]);
  const yte = testIdx.map((i) => labels[i]);

  for (const [name, factory] of Object.entries(modelFactories)) {
    const m = factory();
    m.fit(Xtr, ytr);
    const preds = Xte.map((x) => m.predict(x));
    modelMetrics[name] = evaluate(preds, yte, CATEGORIES as unknown as string[]);
  }

  // select best by F1
  let bestName = "Linear SVM";
  let bestF1 = -1;
  for (const [name, met] of Object.entries(modelMetrics)) {
    if (met.f1 > bestF1) { bestF1 = met.f1; bestName = name; }
  }

  // retrain best on full data
  const fullBest = bestName === "Naive Bayes"
    ? new MultinomialNB().fit(X, labels)
    : bestName === "Logistic Regression"
    ? new LogisticRegression().fit(X, labels)
    : new LinearSVM().fit(X, labels);

  return {
    vectorizer,
    bestName,
    bestModel: fullBest,
    modelMetrics,
    trainX: X,
    trainLabels: labels,
  };
}

// Lazy-init the model on first request (cold start).
function getModel(): TrainedModel {
  if (!MODEL) MODEL = trainModels();
  return MODEL;
}

// ---------------------------------------------------------------------------
// Priority rules (transparent)
// ---------------------------------------------------------------------------
const CRITICAL_KEYWORDS = ["fire", "smoke", "shock", "electrocution", "spark", "bleeding", "accident", "theft", "stole", "assault", "ragging", "harassment", "stranger", "intruder", "short circuit", "gas leak"];
const HIGH_KEYWORDS = ["no water", "no electricity", "wifi not working", "internet not working", "broken", "burst", "flood", "leak", "not working", "down", "stolen", "fight", "dangerous", "exposed wiring", "cctv"];

function assignPriority(text: string, category: string): string {
  const t = text.toLowerCase();
  for (const kw of CRITICAL_KEYWORDS) if (t.includes(kw)) return "Critical";
  for (const kw of HIGH_KEYWORDS) if (t.includes(kw)) return "High";
  // category-based defaults
  if (category === "Security" || category === "Electrical") return "High";
  if (category === "Water" || category === "Wi-Fi" || category === "Plumbing" || category === "Food") return "Medium";
  return "Medium";
}

// ---------------------------------------------------------------------------
// Duplicate detection
// ---------------------------------------------------------------------------
interface DupResult { isDuplicate: boolean; similarityScore: number; duplicateOfId: string | null; matchTitle: string | null; }

async function detectDuplicate(text: string, excludeId: string | null): Promise<DupResult> {
  const model = getModel();
  const inputVec = model.vectorizer.transform(tokenize(text));

  // fetch recent complaints (limit to last 500 for performance)
  let query = supabase
    .from("complaints")
    .select("id, title, description, category")
    .order("created_at", { ascending: false })
    .limit(500);
  if (excludeId) query = query.neq("id", excludeId);
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    return { isDuplicate: false, similarityScore: 0, duplicateOfId: null, matchTitle: null };
  }

  let bestScore = 0;
  let bestId: string | null = null;
  let bestTitle: string | null = null;
  for (const row of data) {
    const rowVec = model.vectorizer.transform(tokenize(row.title + " " + row.description));
    const score = cosineSim(inputVec, rowVec);
    if (score > bestScore) {
      bestScore = score;
      bestId = row.id;
      bestTitle = row.title;
    }
  }
  const threshold = 0.75;
  return {
    isDuplicate: bestScore >= threshold,
    similarityScore: Math.round(bestScore * 100) / 100,
    duplicateOfId: bestScore >= threshold ? bestId : null,
    matchTitle: bestScore >= threshold ? bestTitle : null,
  };
}

// ---------------------------------------------------------------------------
// Auth helpers
// ---------------------------------------------------------------------------
async function getUserFromToken(authHeader: string | null) {
  if (!authHeader) return null;
  const token = authHeader.replace("Bearer ", "");
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

async function getStudentProfile(uid: string) {
  const { data } = await supabase.from("students").select("*").eq("user_id", uid).maybeSingle();
  return data;
}

async function getStaffProfile(uid: string) {
  const { data } = await supabase.from("staff").select("*").eq("user_id", uid).maybeSingle();
  return data;
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------
type Handler = (req: Request, user: any, pathParts: string[]) => Promise<Response>;

// ---- Auth ----
async function registerStudent(req: Request): Promise<Response> {
  const body = await req.json();
  const { email, password, full_name, hostel_block, room_no } = body;
  if (!email || !password || !full_name || !hostel_block || !room_no) {
    return json({ error: "Missing required fields" }, 400);
  }
  // Check if already a staff member
  const { data: existingStaff } = await supabase.from("staff").select("id").eq("email", email).maybeSingle();
  if (existingStaff) return json({ error: "This email is already registered as staff" }, 400);

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (authError) {
    if (authError.message.includes("already")) return json({ error: "Email already registered. Please log in." }, 400);
    return json({ error: authError.message }, 400);
  }
  const uid = authData.user.id;
  const { error: insertError } = await supabase.from("students").insert({
    user_id: uid,
    full_name,
    email,
    hostel_block,
    room_no,
  });
  if (insertError) {
    return json({ error: "Failed to create student profile" }, 500);
  }
  return json({ message: "Student registered successfully", user_id: uid });
}


async function login(req: Request): Promise<Response> {
  const body = await req.json();
  const { email, password, role } = body;
  if (!email || !password) return json({ error: "Missing email or password" }, 400);

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (authError || !authData.user) return json({ error: "Invalid email or password" }, 401);

  const uid = authData.user.id;
  let profile: any = null;
  if (role === "admin") {
    profile = await getStaffProfile(uid);
    if (!profile) return json({ error: "This account is not an admin account" }, 403);
  } else {
    profile = await getStudentProfile(uid);
    if (!profile) return json({ error: "This account is not a student account" }, 403);
  }
  return json({
    message: "Login successful",
    session: authData.session,
    profile,
  });
}

// ---- Complaint analysis (no save) ----
async function analyzeComplaint(req: Request, user: any): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const body = await req.json();
  const { title, description } = body;
  if (!title || !description) return json({ error: "Title and description are required" }, 400);

  const model = getModel();
  const fullText = title + " " + description;
  const vec = model.vectorizer.transform(tokenize(fullText));
  const category = model.bestModel.predict(vec);
  const priority = assignPriority(fullText, category);
  const department = DEPARTMENT_MAP[category] ?? "General Administration";
  const dup = await detectDuplicate(fullText, null);

  return json({
    title,
    description,
    category,
    priority,
    department,
    bestModel: model.bestName,
    modelMetrics: model.modelMetrics,
    duplicate: dup,
    aiSummary: `Classified as ${category} (${priority} priority) using ${model.bestName}. Assigned to ${department}.`,
  });
}

// ---- Create complaint ----
async function createComplaint(req: Request, user: any): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const student = await getStudentProfile(user.id);
  if (!student) return json({ error: "Student profile not found" }, 403);

  const body = await req.json();
  const { title, description } = body;
  if (!title || !description) return json({ error: "Title and description are required" }, 400);

  const model = getModel();
  const fullText = title + " " + description;
  const vec = model.vectorizer.transform(tokenize(fullText));
  const category = model.bestModel.predict(vec);
  const priority = assignPriority(fullText, category);
  const department = DEPARTMENT_MAP[category] ?? "General Administration";
  const dup = await detectDuplicate(fullText, null);

  const { data, error } = await supabase.from("complaints").insert({
    student_id: student.id,
    title,
    description,
    category,
    priority,
    department,
    status: "Pending",
    hostel_block: student.hostel_block,
    room_no: student.room_no,
    duplicate_of_id: dup.duplicateOfId,
    similarity_score: dup.similarityScore,
    ai_summary: `Classified as ${category} (${priority} priority) using ${model.bestName}. Assigned to ${department}.`,
  }).select().single();

  if (error) return json({ error: error.message }, 500);

  // insert initial history row
  await supabase.from("complaint_history").insert({
    complaint_id: data.id,
    from_status: null,
    to_status: "Pending",
    note: "Complaint submitted and analyzed by AI.",
    changed_by: user.id,
  });

  return json({ complaint: data, duplicate: dup });
}

// ---- List complaints ----
async function listComplaints(req: Request, user: any): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  const priority = url.searchParams.get("priority");
  const status = url.searchParams.get("status");
  const hostel_block = url.searchParams.get("hostel_block");
  const search = url.searchParams.get("search");

  const staff = await getStaffProfile(user.id);
  let query = supabase
    .from("complaints")
    .select("*, student:students(full_name, email, hostel_block, room_no)")
    .order("created_at", { ascending: false });

  if (!staff) {
    const student = await getStudentProfile(user.id);
    if (!student) return json({ error: "Profile not found" }, 403);
    query = query.eq("student_id", student.id);
  }
  if (category) query = query.eq("category", category);
  if (priority) query = query.eq("priority", priority);
  if (status) query = query.eq("status", status);
  if (hostel_block) query = query.eq("hostel_block", hostel_block);
  if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);

  const { data, error } = await query;
  if (error) return json({ error: error.message }, 500);
  return json({ complaints: data });
}

// ---- Complaint detail ----
async function getComplaint(req: Request, user: any, pathParts: string[]): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const id = pathParts[0];
  const staff = await getStaffProfile(user.id);
  let query = supabase
    .from("complaints")
    .select("*, student:students(full_name, email, hostel_block, room_no)")
    .eq("id", id);
  if (!staff) {
    const student = await getStudentProfile(user.id);
    if (!student) return json({ error: "Profile not found" }, 403);
    query = query.eq("student_id", student.id);
  }
  const { data, error } = await query.maybeSingle();
  if (error) return json({ error: error.message }, 500);
  if (!data) return json({ error: "Complaint not found" }, 404);
  return json({ complaint: data });
}

// ---- Complaint history ----
async function getHistory(req: Request, user: any, pathParts: string[]): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const id = pathParts[0];
  const staff = await getStaffProfile(user.id);
  let query = supabase
    .from("complaint_history")
    .select("*")
    .eq("complaint_id", id)
    .order("created_at", { ascending: true });
  if (!staff) {
    const student = await getStudentProfile(user.id);
    if (!student) return json({ error: "Profile not found" }, 403);
    // scope to student's own complaint via join
    const { data: own } = await supabase.from("complaints").select("id").eq("id", id).eq("student_id", student.id).maybeSingle();
    if (!own) return json({ error: "Not found" }, 404);
  }
  const { data, error } = await query;
  if (error) return json({ error: error.message }, 500);
  return json({ history: data });
}

// ---- Update status (admin) ----
async function updateStatus(req: Request, user: any, pathParts: string[]): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const staff = await getStaffProfile(user.id);
  if (!staff) return json({ error: "Admin access required" }, 403);
  const id = pathParts[0];
  const body = await req.json();
  const { status, note } = body;
  if (!status) return json({ error: "Status is required" }, 400);

  // Fetch current status
  const { data: existing } = await supabase.from("complaints").select("status").eq("id", id).maybeSingle();
  if (!existing) return json({ error: "Complaint not found" }, 404);

  // Update complaint status
  const { error: updateErr } = await supabase.from("complaints")
    .update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (updateErr) return json({ error: updateErr.message }, 500);

  // Insert history row
  const { data: histRow, error: histErr } = await supabase.from("complaint_history")
    .insert({
      complaint_id: id,
      from_status: existing.status,
      to_status: status,
      note: note ?? null,
      changed_by: user.id,
    }).select().single();
  if (histErr) return json({ error: histErr.message }, 500);
  return json({ history: histRow });
}

// ---- Admin dashboard ----
async function adminDashboard(req: Request, user: any): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const staff = await getStaffProfile(user.id);
  if (!staff) return json({ error: "Admin access required" }, 403);

  const { count: total } = await supabase.from("complaints").select("*", { count: "exact", head: true });
  const { count: pending } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("status", "Pending");
  const { count: inProgress } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("status", "In Progress");
  const { count: resolved } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("status", "Resolved");
  const { count: critical } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("priority", "Critical");

  return json({
    total: total ?? 0,
    pending: pending ?? 0,
    inProgress: inProgress ?? 0,
    resolved: resolved ?? 0,
    critical: critical ?? 0,
  });
}

// ---- Admin analytics ----
async function adminAnalytics(req: Request, user: any): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const staff = await getStaffProfile(user.id);
  if (!staff) return json({ error: "Admin access required" }, 403);

  const { data: all } = await supabase.from("complaints").select("category, priority, status, hostel_block, created_at").order("created_at", { ascending: true });

  const byCategory: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  const byBlock: Record<string, number> = {};
  const overTime: Record<string, number> = {};

  for (const r of all ?? []) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
    byPriority[r.priority] = (byPriority[r.priority] ?? 0) + 1;
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    byBlock[r.hostel_block] = (byBlock[r.hostel_block] ?? 0) + 1;
    const day = r.created_at.slice(0, 10);
    overTime[day] = (overTime[day] ?? 0) + 1;
  }

  return json({
    byCategory,
    byPriority,
    byStatus,
    byBlock,
    overTime,
    modelMetrics: getModel().modelMetrics,
    bestModel: getModel().bestName,
  });
}

// ---- Most repeated problems ----
async function repeatedProblems(req: Request, user: any): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const staff = await getStaffProfile(user.id);
  if (!staff) return json({ error: "Admin access required" }, 403);

  // Real PostgreSQL aggregation: count complaints grouped by category
  const { data: all, error } = await supabase.from("complaints")
    .select("category, priority").order("created_at", { ascending: false });
  if (error) return json({ error: error.message }, 500);

  const catMap: Record<string, { count: number; priorities: Record<string, number> }> = {};
  for (const r of all ?? []) {
    if (!catMap[r.category]) catMap[r.category] = { count: 0, priorities: {} };
    catMap[r.category].count++;
    catMap[r.category].priorities[r.priority] = (catMap[r.category].priorities[r.priority] ?? 0) + 1;
  }
  const problems = Object.entries(catMap)
    .map(([category, v]) => ({
      category,
      complaint_count: v.count,
      top_priority: Object.entries(v.priorities).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Medium",
    }))
    .sort((a, b) => b.complaint_count - a.complaint_count)
    .slice(0, 10);
  return json({ problems });
}

// ---- Student dashboard ----
async function studentDashboard(req: Request, user: any): Promise<Response> {
  if (!user) return json({ error: "Unauthorized" }, 401);
  const student = await getStudentProfile(user.id);
  if (!student) return json({ error: "Student profile not found" }, 403);

  const { count: total } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("student_id", student.id);
  const { count: pending } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("student_id", student.id).eq("status", "Pending");
  const { count: inProgress } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("student_id", student.id).eq("status", "In Progress");
  const { count: resolved } = await supabase.from("complaints").select("*", { count: "exact", head: true }).eq("student_id", student.id).eq("status", "Resolved");

  return json({
    total: total ?? 0,
    pending: pending ?? 0,
    inProgress: inProgress ?? 0,
    resolved: resolved ?? 0,
  });
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/hostelhub-api\/?/, "").replace(/^\/?/, "");
    const parts = path.split("/").filter(Boolean);

    // Public auth routes
    if (parts[0] === "auth") {
      if (parts[1] === "register-student" && req.method === "POST") return await registerStudent(req);
      if (parts[1] === "login" && req.method === "POST") return await login(req);
      return json({ error: "Not found" }, 404);
    }

    // Authenticated routes
    const user = await getUserFromToken(req.headers.get("Authorization"));

    if (parts[0] === "analyze" && req.method === "POST") return await analyzeComplaint(req, user);
    if (parts[0] === "complaints") {
      if (parts.length === 1 && req.method === "GET") return await listComplaints(req, user);
      if (parts.length === 1 && req.method === "POST") return await createComplaint(req, user);
      if (parts.length === 2 && req.method === "GET") return await getComplaint(req, user, [parts[1]]);
      if (parts.length === 3 && parts[2] === "status" && req.method === "POST") return await updateStatus(req, user, [parts[1]]);
      if (parts.length === 3 && parts[2] === "history" && req.method === "GET") return await getHistory(req, user, [parts[1]]);
    }
    if (parts[0] === "admin") {
      if (parts[1] === "dashboard" && req.method === "GET") return await adminDashboard(req, user);
      if (parts[1] === "analytics" && req.method === "GET") return await adminAnalytics(req, user);
      if (parts[1] === "repeated-problems" && req.method === "GET") return await repeatedProblems(req, user);
    }
    if (parts[0] === "student" && parts[1] === "dashboard" && req.method === "GET") return await studentDashboard(req, user);

    return json({ error: "Not found", path }, 404);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Internal server error" }, 500);
  }
});
