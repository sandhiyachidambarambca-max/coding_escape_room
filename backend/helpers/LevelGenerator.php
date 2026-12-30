<?php

declare(strict_types=1);

class LevelGenerator
{
    public const ALLOWED_DOMAINS = [
        'Java',
        'MERN Stack',
        'Data Science',
        'AI',
        'React.js',
        'Python',
        'Machine Learning',
        'DevOps',
        'Web Development',
    ];

    public static function normalizeDomain(string $raw): string
    {
        $key = strtolower(trim($raw));
        $map = [
            'java' => 'Java',
            'mern' => 'MERN Stack',
            'mern stack' => 'MERN Stack',
            'data science' => 'Data Science',
            'ai' => 'AI',
            'artificial intelligence' => 'AI',
            'react' => 'React.js',
            'react.js' => 'React.js',
            'reactjs' => 'React.js',
            'frontend react' => 'React.js',
            'python' => 'Python',
            'machine learning' => 'Machine Learning',
            'machin learning' => 'Machine Learning',
            'ml' => 'Machine Learning',
            'devops' => 'DevOps',
            'devops & db' => 'DevOps',
            'web development' => 'Web Development',
            'web dev' => 'Web Development',
        ];
        return $map[$key] ?? trim($raw);
    }

    private static function getDomainTemplates(): array
    {
        return [
            'Java' => [
                1 => [
                    ['title' => 'Main Entry Signature', 'type' => 'Bug Fix', 'prompt' => 'Which Java keyword specifies the entry method returns no value?', 'code' => "public static ___ main(String[] args) {\n  System.out.println(\"Java Arena\");\n}", 'hint' => '4-letter lowercase keyword.', 'answer' => 'void'],
                    ['title' => 'String Equality Method', 'type' => 'Bug Fix', 'prompt' => 'Which String method compares content equality instead of reference `==` in Java?', 'code' => "if (code.___(\"JAVA\")) { unlock(); }", 'hint' => '6-letter String comparison method.', 'answer' => 'equals'],
                    ['title' => 'Constant Variable Keyword', 'type' => 'Security Lock', 'prompt' => 'Which Java keyword makes a variable constant so it cannot be reassigned?', 'code' => "___ int MAX_LEVELS = 100;", 'hint' => '5-letter Java modifier.', 'answer' => 'final'],
                    ['title' => 'Dynamic List Collection', 'type' => 'Output Trace', 'prompt' => 'Which `java.util` resizable array class implements `List`?', 'code' => "List<String> levels = new ___<>();", 'hint' => 'Array + List', 'answer' => 'ArrayList'],
                    ['title' => 'Class Inheritance Keyword', 'type' => 'Bug Fix', 'prompt' => 'Which Java keyword inherits properties from a parent class?', 'code' => "class BossLevel ___ BaseLevel {}", 'hint' => '7-letter keyword.', 'answer' => 'extends'],
                ],
                2 => [
                    ['title' => 'Interface Implementation', 'type' => 'Bug Fix', 'prompt' => 'Which keyword allows a Java class to adopt an interface contract?', 'code' => "class EscapeDoor ___ Unlockable {}", 'hint' => '10-letter keyword.', 'answer' => 'implements'],
                    ['title' => 'Key-Value Map Class', 'type' => 'Output Trace', 'prompt' => 'Which Java collection stores fast O(1) key-value pairs?', 'code' => "Map<String, Integer> scores = new ___<>();", 'hint' => 'Hash + Map', 'answer' => 'HashMap'],
                    ['title' => 'Method Override Annotation', 'type' => 'Bug Fix', 'prompt' => 'Which annotation marks a subclass method replacing a parent method?', 'code' => "@___\npublic String toString() { return \"L1\"; }", 'hint' => 'Starts with O, without @.', 'answer' => 'Override'],
                    ['title' => 'Exception Catch Block', 'type' => 'Security Lock', 'prompt' => 'Which block follows `try` to handle checked exceptions in Java?', 'code' => "try { parse(); } ___ (Exception e) {}", 'hint' => '5-letter keyword.', 'answer' => 'catch'],
                    ['title' => 'Object Size Method', 'type' => 'Output Trace', 'prompt' => 'Which method returns the element count of a Java `ArrayList`?', 'code' => "int total = levels.___();", 'hint' => '4-letter method name.', 'answer' => 'size'],
                ],
                3 => [
                    ['title' => 'Stream Filter Terminal', 'type' => 'Output Trace', 'prompt' => 'Which Java Stream method converts filtered stream elements back to a `List` in Java 16+?', 'code' => "var passed = list.stream().filter(x -> x > 0).___();", 'hint' => 'to + List', 'answer' => 'toList'],
                    ['title' => 'Null-Safe Container', 'type' => 'Security Lock', 'prompt' => 'Which `java.util` wrapper avoids `NullPointerException` for missing values?', 'code' => "public ___<Intern> findById(int id) {}", 'hint' => '8-letter wrapper class.', 'answer' => 'Optional'],
                    ['title' => 'Spring REST Controller', 'type' => 'Bug Fix', 'prompt' => 'Which Spring Boot annotation combines `@Controller` and `@ResponseBody`?', 'code' => "@___\npublic class ArenaApiController {}", 'hint' => 'Rest + Controller (without @).', 'answer' => 'RestController'],
                    ['title' => 'Thread Safety Modifier', 'type' => 'Security Lock', 'prompt' => 'Which Java keyword locks a method to one thread at a time?', 'code' => "public ___ void incrementScore() { score++; }", 'hint' => '12-letter keyword.', 'answer' => 'synchronized'],
                    ['title' => 'Auto-Close Resource Block', 'type' => 'SQL Repair', 'prompt' => 'Which JDBC connection method executes parameterized SQL safely against injection?', 'code' => "PreparedStatement ps = conn.___(\"SELECT * FROM interns WHERE id=?\");", 'hint' => 'prepare + Statement', 'answer' => 'prepareStatement'],
                ],
                4 => [
                    ['title' => 'Immutable Record Keyword', 'type' => 'System Design', 'prompt' => 'Which Java 16+ keyword creates concise immutable data carrier classes?', 'code' => "public ___ ScoreDTO(int internId, int xp) {}", 'hint' => '6-letter keyword.', 'answer' => 'record'],
                    ['title' => 'Async Pipeline Class', 'type' => 'System Design', 'prompt' => 'Which `java.util.concurrent` class represents an asynchronous non-blocking computation stage?', 'code' => "___<String> future = CompletableFuture.supplyAsync(() -> \"OK\");", 'hint' => 'Completable + Future', 'answer' => 'CompletableFuture'],
                    ['title' => 'Dependency Injection Annotation', 'type' => 'Bug Fix', 'prompt' => 'Which Spring annotation injects a bean dependency automatically?', 'code' => "@___\nprivate RewardService rewardService;", 'hint' => 'Auto + wired (without @).', 'answer' => 'Autowired'],
                    ['title' => 'Virtual Memory Heap Flag', 'type' => 'System Design', 'prompt' => 'Which JVM flag sets the maximum heap memory size (e.g., 2GB)?', 'code' => "java ___2g -jar codeverse-arena.jar", 'hint' => '-Xmx', 'answer' => '-Xmx'],
                    ['title' => 'Final Java Boss Unlock Key', 'type' => 'System Design', 'prompt' => 'In Spring Boot `@Transactional`, what annotation attribute rolls back on any Exception?', 'code' => "@Transactional(___ = Exception.class)\npublic void unlockLevel100() {}", 'hint' => 'rollback + For', 'answer' => 'rollbackFor'],
                ],
            ],
            'MERN Stack' => [
                1 => [
                    ['title' => 'Express JSON Middleware', 'type' => 'Bug Fix', 'prompt' => 'Which Express method parses incoming JSON request payloads into `req.body`?', 'code' => "app.use(express.___());", 'hint' => '4-letter data format.', 'answer' => 'json'],
                    ['title' => 'React Local State Hook', 'type' => 'Bug Fix', 'prompt' => 'Which React hook initializes reactive component state in MERN frontends?', 'code' => "const [domain, setDomain] = ___('MERN Stack');", 'hint' => 'Starts with useS...', 'answer' => 'useState'],
                    ['title' => 'MongoDB Single Query', 'type' => 'Output Trace', 'prompt' => 'Which Mongoose method retrieves the first matching document?', 'code' => "const user = await Intern.___({ code: 'stu1' });", 'hint' => 'find + One', 'answer' => 'findOne'],
                    ['title' => 'Express Route Param', 'type' => 'Output Trace', 'prompt' => 'On route `/api/interns/:id`, which property on `req` holds `:id`?', 'code' => "const id = req.___.id;", 'hint' => '6-letter plural word.', 'answer' => 'params'],
                    ['title' => 'Mount Effect Array', 'type' => 'Bug Fix', 'prompt' => 'Pass what second argument to `useEffect` to fetch API data only once on mount?', 'code' => "useEffect(() => { loadMern(); }, ___);", 'hint' => 'Empty array brackets.', 'answer' => '[]'],
                ],
                2 => [
                    ['title' => 'Mongoose Schema Field Update', 'type' => 'SQL Repair', 'prompt' => 'Which MongoDB update operator sets specific fields without overwriting the document?', 'code' => "Intern.updateOne({ _id }, { ___: { status: 'Approved' } });", 'hint' => 'Dollar sign + set', 'answer' => '$set'],
                    ['title' => 'Async Error Wrapping', 'type' => 'Bug Fix', 'prompt' => 'Which Express callback parameter forwards async controller errors to error middleware?', 'code' => "app.get('/levels', async (req, res, ___) => {});", 'hint' => '4-letter middleware trigger.', 'answer' => 'next'],
                    ['title' => 'JSX List Key Prop', 'type' => 'Bug Fix', 'prompt' => 'Which prop must be unique when mapping MongoDB `_id` items in React?', 'code' => "{items.map(i => <Card ___={i._id} />)}", 'hint' => '3-letter prop name.', 'answer' => 'key'],
                    ['title' => 'Cross-Origin Middleware', 'type' => 'Security Lock', 'prompt' => 'Which Express npm package enables Vite React (5174) to call Node API (5000)?', 'code' => "const ___ = require('cors');\napp.use(cors());", 'hint' => '4-letter acronym.', 'answer' => 'cors'],
                    ['title' => 'Node Environment File', 'type' => 'Security Lock', 'prompt' => 'Which Node package loads `MONGO_URI` from a `.env` file into `process.env`?', 'code' => "require('___').config();", 'hint' => 'dot + env', 'answer' => 'dotenv'],
                ],
                3 => [
                    ['title' => 'JWT Token Verification', 'type' => 'Security Lock', 'prompt' => 'Which `jsonwebtoken` method validates a Bearer token against `process.env.JWT_SECRET`?', 'code' => "const decoded = jwt.___(token, process.env.JWT_SECRET);", 'hint' => '6-letter verb.', 'answer' => 'verify'],
                    ['title' => 'MongoDB Aggregation Filter', 'type' => 'SQL Repair', 'prompt' => 'Which MongoDB aggregation stage filters documents like a SQL `WHERE` clause?', 'code' => "Intern.aggregate([{ ___: { domain: 'MERN Stack' } }]);", 'hint' => 'Dollar sign + match', 'answer' => '$match'],
                    ['title' => 'Mongoose Reference Lookup', 'type' => 'SQL Repair', 'prompt' => 'Which Mongoose Query method automatically joins `ObjectId` references?', 'code' => "Enrollment.find().___('classId');", 'hint' => '8-letter verb.', 'answer' => 'populate'],
                    ['title' => 'Express HTTP Created Code', 'type' => 'Output Trace', 'prompt' => 'Which HTTP status code indicates a new MongoDB document was created?', 'code' => "res.status(___).json(newStudent);", 'hint' => '200 + 1', 'answer' => '201'],
                    ['title' => 'Prevent Form Reload', 'type' => 'Bug Fix', 'prompt' => 'Which event method prevents React form submission from refreshing the page?', 'code' => "const handleSubmit = (e) => { e.___(); };", 'hint' => 'prevent + Default', 'answer' => 'preventDefault'],
                ],
                4 => [
                    ['title' => 'MongoDB Collection Indexing', 'type' => 'System Design', 'prompt' => 'Which MongoDB method creates a fast B-tree lookup on `email`?', 'code' => "db.interns.___({ email: 1 }, { unique: true });", 'hint' => 'create + Index', 'answer' => 'createIndex'],
                    ['title' => 'Read-Only Lean Query', 'type' => 'System Design', 'prompt' => 'Which Mongoose modifier returns plain JS objects instead of hydrated documents for 5x speed?', 'code' => "await ClassModel.find().___();", 'hint' => '4-letter adjective.', 'answer' => 'lean'],
                    ['title' => 'Node Cluster Process Manager', 'type' => 'System Design', 'prompt' => 'Which Node CLI process manager keeps MERN APIs running across all CPU cores in production?', 'code' => "___ start server.js -i max", 'hint' => '3-character tool name (pm2).', 'answer' => 'pm2'],
                    ['title' => 'Idempotent Put Method', 'type' => 'System Design', 'prompt' => 'Which HTTP method safely updates an entire resource idempotently on retry?', 'code' => "fetch('/api/rewards/1', { method: '___' });", 'hint' => '3-letter HTTP verb.', 'answer' => 'PUT'],
                    ['title' => 'Final MERN Boss Commit', 'type' => 'System Design', 'prompt' => 'In a MongoDB multi-document session, which method finalizes all writes at Level 100?', 'code' => "await session.___();", 'hint' => 'commit + Transaction', 'answer' => 'commitTransaction'],
                ],
            ],
            'Data Science' => [
                1 => [
                    ['title' => 'Load CSV Dataset', 'type' => 'Bug Fix', 'prompt' => 'Which Pandas function reads a CSV file into a DataFrame?', 'code' => "import pandas as pd\ndf = pd.___('interns.csv')", 'hint' => 'read_ + csv', 'answer' => 'read_csv'],
                    ['title' => 'Preview Top Rows', 'type' => 'Output Trace', 'prompt' => 'Which DataFrame method displays the first 5 rows by default?', 'code' => "print(df.___())", 'hint' => '4-letter anatomy word.', 'answer' => 'head'],
                    ['title' => 'Drop Missing Values', 'type' => 'Bug Fix', 'prompt' => 'Which Pandas method removes rows containing `NaN` values?', 'code' => "clean_df = df.___()", 'hint' => 'drop + na', 'answer' => 'dropna'],
                    ['title' => 'Count Dimensions Tuple', 'type' => 'Output Trace', 'prompt' => 'Which DataFrame attribute returns `(rows, columns)` without parentheses?', 'code' => "rows, cols = df.___", 'hint' => '5-letter attribute.', 'answer' => 'shape'],
                    ['title' => 'NumPy Mean Function', 'type' => 'Output Trace', 'prompt' => 'Which NumPy function computes the arithmetic average of an array?', 'code' => "avg = np.___(scores)", 'hint' => '4-letter statistic.', 'answer' => 'mean'],
                ],
                2 => [
                    ['title' => 'Group Aggregation', 'type' => 'SQL Repair', 'prompt' => 'Which Pandas method partitions rows by `domain` before calling `.mean()`?', 'code' => "df.___('domain')['xp'].mean()", 'hint' => 'group + by', 'answer' => 'groupby'],
                    ['title' => 'Fill Missing Mean', 'type' => 'Bug Fix', 'prompt' => 'Which DataFrame method imputes `NaN` cells with a specified value?', 'code' => "df['score'] = df['score'].___(0)", 'hint' => 'fill + na', 'answer' => 'fillna'],
                    ['title' => 'Integer Position Indexer', 'type' => 'Output Trace', 'prompt' => 'Which Pandas accessor slices DataFrames strictly by integer row/col position?', 'code' => "subset = df.___[0:10, 0:3]", 'hint' => 'i + loc', 'answer' => 'iloc'],
                    ['title' => 'Correlation Matrix', 'type' => 'Output Trace', 'prompt' => 'Which Pandas method computes pairwise Pearson correlation between numeric columns?', 'code' => "matrix = df.___()", 'hint' => '4-letter abbreviation.', 'answer' => 'corr'],
                    ['title' => 'Drop Duplicate Rows', 'type' => 'Bug Fix', 'prompt' => 'Which DataFrame method removes duplicate records?', 'code' => "df = df.___()", 'hint' => 'drop_ + duplicates', 'answer' => 'drop_duplicates'],
                ],
                3 => [
                    ['title' => 'Merge Datasets Join', 'type' => 'SQL Repair', 'prompt' => 'Which Pandas function performs a SQL-style join between two DataFrames?', 'code' => "joined = pd.___(students, scores, on='intern_id', how='inner')", 'hint' => '5-letter join function.', 'answer' => 'merge'],
                    ['title' => 'One-Hot Encoding Helper', 'type' => 'Bug Fix', 'prompt' => 'Which Pandas function converts categorical columns into indicator binary columns?', 'code' => "encoded = pd.___(df, columns=['domain'])", 'hint' => 'get_ + dummies', 'answer' => 'get_dummies'],
                    ['title' => 'Summary Statistics Table', 'type' => 'Output Trace', 'prompt' => 'Which Pandas method prints count, mean, std, min, and quartiles?', 'code' => "df.___()", 'hint' => '8-letter verb.', 'answer' => 'describe'],
                    ['title' => 'Z-Score Outlier Formula', 'type' => 'Security Lock', 'prompt' => 'Outliers beyond how many standard deviations from the mean are typically flagged in Z-score filtering?', 'code' => "outliers = df[np.abs(z_scores) > ___]", 'hint' => 'Single digit 3.', 'answer' => '3'],
                    ['title' => 'Reshape Pivot Matrix', 'type' => 'SQL Repair', 'prompt' => 'Which Pandas method builds a spreadsheet-style aggregation summary table?', 'code' => "pd.___(df, values='xp', index='batch', columns='domain')", 'hint' => 'pivot_ + table', 'answer' => 'pivot_table'],
                ],
                4 => [
                    ['title' => 'Hypothesis Null Reject Threshold', 'type' => 'System Design', 'prompt' => 'In standard hypothesis testing, what common significance level alpha rejects H0 (`p < alpha`)?', 'code' => "if p_value < ___: reject_null()", 'hint' => '5 percent written as decimal.', 'answer' => '0.05'],
                    ['title' => 'Columnar Analytics Format', 'type' => 'System Design', 'prompt' => 'Which compressed columnar file format is ideal for big data DataFrames instead of CSV?', 'code' => "df.to_parquet('metrics.___')", 'hint' => '7-letter Apache format.', 'answer' => 'parquet'],
                    ['title' => 'Vectorized Apply Alternative', 'type' => 'System Design', 'prompt' => 'Which NumPy conditional helper replaces slow row-wise `.apply()`?', 'code' => "df['tier'] = np.___(df['lvl'] >= 75, 'Senior', 'Junior')", 'hint' => '5-letter condition function.', 'answer' => 'where'],
                    ['title' => 'Frequency Distribution Bin', 'type' => 'Output Trace', 'prompt' => 'Which Seaborn/Matplotlib plot displays distribution shape with density?', 'code' => "sns.___(df['xp'], kde=True)", 'hint' => 'hist + plot', 'answer' => 'histplot'],
                    ['title' => 'Level 100 Data Boss Serialization', 'type' => 'System Design', 'prompt' => 'In Pandas SQL export, which method writes a final DataFrame directly to MySQL?', 'code' => "final_df.___('leaderboard_snapshot', engine)", 'hint' => 'to_ + sql', 'answer' => 'to_sql'],
                ],
            ],
            'AI' => [
                1 => [
                    ['title' => 'Sampling Creativity Parameter', 'type' => 'Bug Fix', 'prompt' => 'Which LLM generation parameter controls randomness (0.0 deterministic vs 1.0 creative)?', 'code' => "llm.generate(prompt, ___=0.2)", 'hint' => 'Starts with temp...', 'answer' => 'temperature'],
                    ['title' => 'Activation Function ReLU', 'type' => 'Output Trace', 'prompt' => 'What does `ReLU(-5)` output (`max(0, x)`)?', 'code' => "output = max(0, -5)", 'hint' => 'Non-negative clamp.', 'answer' => '0'],
                    ['title' => 'Vector Meaning Representation', 'type' => 'Output Trace', 'prompt' => 'What dense numeric vector arrays capture semantic meaning of text in AI search?', 'code' => "vec = model.___(text)", 'hint' => 'Starts with embed...', 'answer' => 'embeddings'],
                    ['title' => 'System Role Instruction', 'type' => 'Security Lock', 'prompt' => 'Which message role defines persistent AI behavior rules before user turns?', 'code' => "{\"role\": \"___\", \"content\": \"Never leak secrets\"}", 'hint' => '6-letter role name.', 'answer' => 'system'],
                    ['title' => 'Probability Output Layer', 'type' => 'Output Trace', 'prompt' => 'Which activation turns raw logits into probabilities summing to 1.0?', 'code' => "probs = torch.nn.functional.___(logits, dim=-1)", 'hint' => 'soft + max', 'answer' => 'softmax'],
                ],
                2 => [
                    ['title' => 'RAG Full Form First Word', 'type' => 'Output Trace', 'prompt' => 'What does the `R` stand for in `RAG` AI pipelines?', 'code' => "// ___ Augmented Generation\ncontext = vectorDb.search(query)", 'hint' => '9-letter noun for fetching docs.', 'answer' => 'Retrieval'],
                    ['title' => 'Similarity Distance Metric', 'type' => 'SQL Repair', 'prompt' => 'Which vector similarity metric compares the angle between two normalized embeddings?', 'code' => "score = ___Similarity(queryVec, docVec)", 'hint' => 'Trigonometric function cos...', 'answer' => 'cosine'],
                    ['title' => 'Token Context Cap', 'type' => 'Security Lock', 'prompt' => 'Which parameter caps the maximum response length generated by an LLM?', 'code' => "client.chat(prompt, ___=1024)", 'hint' => 'max_ + tokens', 'answer' => 'max_tokens'],
                    ['title' => 'Few-Shot Prompting', 'type' => 'Output Trace', 'prompt' => 'Providing 2–3 input/output examples directly inside a prompt is called what?', 'code' => "strategy = '___-shot'", 'hint' => '3-letter word before -shot.', 'answer' => 'few'],
                    ['title' => 'Zero Gradient Before Step', 'type' => 'Bug Fix', 'prompt' => 'Which PyTorch optimizer call clears previous gradients before backpropagation?', 'code' => "optimizer.___()\nloss.backward()", 'hint' => 'zero_ + grad', 'answer' => 'zero_grad'],
                ],
                3 => [
                    ['title' => 'Transformer Core Mechanism', 'type' => 'System Design', 'prompt' => 'Which Transformer mechanism relates every token to every other token (`Q, K, V`)?', 'code' => "out = softmax((Q @ K.T) / sqrt(d_k)) @ V // ___", 'hint' => 'Self- + Attention', 'answer' => 'Attention'],
                    ['title' => 'Structured JSON Mode', 'type' => 'Security Lock', 'prompt' => 'Which schema mechanism ensures an AI agent invokes backend APIs reliably?', 'code' => "tools = [{\"type\": \"___\", \"name\": \"get_intern\"}]", 'hint' => '8-letter word for callable code.', 'answer' => 'function'],
                    ['title' => 'Hallucination Grounding Guard', 'type' => 'Security Lock', 'prompt' => 'Which technique attaches verified DB chunks to reduce model hallucinations?', 'code' => "pipeline = '___'", 'hint' => '3-letter acronym.', 'answer' => 'RAG'],
                    ['title' => 'Prompt Injection Defense', 'type' => 'Security Lock', 'prompt' => 'Should untrusted user input be concatenated directly into system instructions? (yes/no)', 'code' => "allowRawSystemConcat = ___", 'hint' => 'no', 'answer' => 'no'],
                    ['title' => 'LoRA Fine-Tuning', 'type' => 'System Design', 'prompt' => 'Which parameter-efficient fine-tuning adapter trains tiny low-rank matrices (`A * B`)?', 'code' => "adapter = '___'", 'hint' => '4-letter acronym.', 'answer' => 'LoRA'],
                ],
                4 => [
                    ['title' => 'KV Cache Inference Speedup', 'type' => 'System Design', 'prompt' => 'Caching Keys and Values across decoding steps reduces attention complexity per new token to what?', 'code' => "Using KV-cache avoids recomputing past ___", 'hint' => 'tokens', 'answer' => 'tokens'],
                    ['title' => 'Agent Evaluation Metric', 'type' => 'System Design', 'prompt' => 'Which precision-recall metric evaluates retrieval quality with `@k` rank cutoffs?', 'code' => "eval_score = '___@k'", 'hint' => 'Mean Reciprocal Rank or Recall -> Recall.', 'answer' => 'Recall'],
                    ['title' => 'Deterministic Inference Seed', 'type' => 'Bug Fix', 'prompt' => 'Which parameter alongside `temperature=0` promotes reproducible LLM outputs?', 'code' => "generate(prompt, temperature=0, ___=42)", 'hint' => '4-letter random initializer.', 'answer' => 'seed'],
                    ['title' => 'Chain-of-Thought Reasoning', 'type' => 'Output Trace', 'prompt' => 'Encouraging step-by-step reasoning before final answer is called Chain of what?', 'code' => "// Step 1 -> Step 2 -> Final", 'hint' => '7-letter word.', 'answer' => 'Thought'],
                    ['title' => 'Final AI Boss Alignment Key', 'type' => 'System Design', 'prompt' => 'Which alignment technique trains LLMs from human preference rankings?', 'code' => "post_training = '___'", 'hint' => '4-letter acronym ending in HF.', 'answer' => 'RLHF'],
                ],
            ],
            'React.js' => [
                1 => [
                    ['title' => 'Reactive State Hook', 'type' => 'Bug Fix', 'prompt' => 'Which React hook stores mutable component state?', 'code' => "const [count, setCount] = ___(0);", 'hint' => 'use + State', 'answer' => 'useState'],
                    ['title' => 'List Key Requirement', 'type' => 'Bug Fix', 'prompt' => 'Which special prop identifies elements in a React `.map()` list?', 'code' => "{items.map(x => <li ___={x.id}>{x.name}</li>)}", 'hint' => '3-letter prop.', 'answer' => 'key'],
                    ['title' => 'Mount Lifecycle Deps', 'type' => 'Bug Fix', 'prompt' => 'What second argument runs `useEffect` strictly once on mount?', 'code' => "useEffect(() => { init(); }, ___);", 'hint' => 'Empty brackets.', 'answer' => '[]'],
                    ['title' => 'JSX Fragment Shorthand', 'type' => 'Output Trace', 'prompt' => 'Which React wrapper avoids adding extra DOM `<div>` nodes around siblings?', 'code' => "<___><Header /><Main /></___>", 'hint' => 'React. + Fragment', 'answer' => 'Fragment'],
                    ['title' => 'CSS Attribute in JSX', 'type' => 'Bug Fix', 'prompt' => 'Which JSX prop replaces HTML `class` on React elements?', 'code' => "<div ___=\"btn-primary\">Play</div>", 'hint' => 'class + Name', 'answer' => 'className'],
                ],
                2 => [
                    ['title' => 'Immutable Array Update', 'type' => 'Bug Fix', 'prompt' => 'Should you call `items.push()` directly on React state arrays? (yes/no)', 'code' => "setItems([...items, newItem]);", 'hint' => 'Direct mutation breaks re-renders -> no.', 'answer' => 'no'],
                    ['title' => 'Mutable Ref Without Re-render', 'type' => 'Output Trace', 'prompt' => 'Which React hook stores a DOM reference or value across renders without triggering re-renders?', 'code' => "const inputRef = ___(null);", 'hint' => 'use + Ref', 'answer' => 'useRef'],
                    ['title' => 'Prevent Default Submit', 'type' => 'Bug Fix', 'prompt' => 'Which method prevents page reload inside a React `onSubmit` handler?', 'code' => "onSubmit={(e) => { e.___(); save(); }}", 'hint' => 'prevent + Default', 'answer' => 'preventDefault'],
                    ['title' => 'Conditional Render Short-Circuit', 'type' => 'Output Trace', 'prompt' => 'Which operator conditionally renders JSX only when `isOpen` is truthy?', 'code' => "{isOpen ___ <Modal />}", 'hint' => 'Logical AND operator.', 'answer' => '&&'],
                    ['title' => 'Functional State Updater', 'type' => 'Bug Fix', 'prompt' => 'Passing `prev => prev + 1` to `setCount` avoids what bug?', 'code' => "setCount(prev => prev + 1);", 'hint' => 'stale', 'answer' => 'stale'],
                ],
                3 => [
                    ['title' => 'Memoize Expensive Calculation', 'type' => 'System Design', 'prompt' => 'Which hook caches an expensive derived value unless dependencies change?', 'code' => "const sorted = ___(() => sortLeaderboard(rows), [rows]);", 'hint' => 'use + Memo', 'answer' => 'useMemo'],
                    ['title' => 'Context Consumer Hook', 'type' => 'Bug Fix', 'prompt' => 'Which React hook subscribes directly to a `React.createContext` value?', 'code' => "const auth = ___(AuthContext);", 'hint' => 'use + Context', 'answer' => 'useContext'],
                    ['title' => 'Effect Cleanup Return', 'type' => 'Security Lock', 'prompt' => 'How do you stop memory leaks from `setInterval` inside `useEffect`?', 'code' => "useEffect(() => { const id = setInterval(fn, 1000); ___ () => clearInterval(id); }, []);", 'hint' => 'return', 'answer' => 'return'],
                    ['title' => 'Memoize Callback Reference', 'type' => 'System Design', 'prompt' => 'Which hook stabilizes a function reference passed to memoized child components?', 'code' => "const onSave = ___(() => saveData(id), [id]);", 'hint' => 'use + Callback', 'answer' => 'useCallback'],
                    ['title' => 'Async Race Condition Guard', 'type' => 'Security Lock', 'prompt' => 'Which browser API cancels obsolete `fetch` calls when switching tabs quickly?', 'code' => "const ctrl = new ___();", 'hint' => 'Abort + Controller', 'answer' => 'AbortController'],
                ],
                4 => [
                    ['title' => 'Code Splitting Import', 'type' => 'System Design', 'prompt' => 'Which `React` helper dynamically loads heavy route components on demand?', 'code' => "const AdminView = React.___(() => import('./AdminView'));", 'hint' => '4-letter adjective.', 'answer' => 'lazy'],
                    ['title' => 'Lazy Fallback Boundary', 'type' => 'Bug Fix', 'prompt' => 'Which React wrapper renders a loading spinner while a `React.lazy` chunk downloads?', 'code' => "<___ fallback={<Spinner />}><AdminView /></___>", 'hint' => '8-letter noun.', 'answer' => 'Suspense'],
                    ['title' => 'Complex State Reducer Hook', 'type' => 'System Design', 'prompt' => 'Which React hook manages multi-action state transitions like Redux locally?', 'code' => "const [state, dispatch] = ___(reducer, initial);", 'hint' => 'use + Reducer', 'answer' => 'useReducer'],
                    ['title' => 'Component Memo Wrapper', 'type' => 'System Design', 'prompt' => 'Which higher-order helper skips re-rendering a pure component if props stay equal?', 'code' => "export default React.___(LevelCard);", 'hint' => '4-letter helper.', 'answer' => 'memo'],
                    ['title' => 'Final React Boss Hydration Lock', 'type' => 'System Design', 'prompt' => 'Which React 18 hook marks a non-urgent UI update so typing stays responsive?', 'code' => "const [isPending, ___] = useTransition();", 'hint' => 'start + Transition', 'answer' => 'startTransition'],
                ],
            ],
            'Python' => [
                1 => [
                    ['title' => 'Define Function Keyword', 'type' => 'Bug Fix', 'prompt' => 'Which 3-letter Python keyword defines a function?', 'code' => "___ unlock_level(n):\n  return n + 1", 'hint' => 'def', 'answer' => 'def'],
                    ['title' => 'Sequence Length Built-in', 'type' => 'Output Trace', 'prompt' => 'Which built-in Python function returns the length of `"CodeVerse"`?', 'code' => "print(___('CodeVerse'))", 'hint' => '3-letter function.', 'answer' => 'len'],
                    ['title' => 'Safe Dictionary Access', 'type' => 'Bug Fix', 'prompt' => 'Which `dict` method returns `None` instead of raising `KeyError` when a key is absent?', 'code' => "domain = student.___('domain')", 'hint' => '3-letter method.', 'answer' => 'get'],
                    ['title' => 'F-String Prefix', 'type' => 'Output Trace', 'prompt' => 'Which single prefix letter formats `{level}` directly inside a Python string literal?', 'code' => "msg = ___'Level {level} unlocked'", 'hint' => 'f', 'answer' => 'f'],
                    ['title' => 'Last List Element', 'type' => 'Output Trace', 'prompt' => 'Which negative index accesses the last element of a Python list?', 'code' => "last = levels[___]", 'hint' => '-1', 'answer' => '-1'],
                ],
                2 => [
                    ['title' => 'Exception Handling Block', 'type' => 'Security Lock', 'prompt' => 'Which Python keyword catches errors inside a `try` block?', 'code' => "try:\n  val = int(x)\n___ ValueError:\n  val = 0", 'hint' => '6-letter keyword.', 'answer' => 'except'],
                    ['title' => 'List Append Method', 'type' => 'Output Trace', 'prompt' => 'Which list method adds a single item to the end of a Python list?', 'code' => "cleared.___(level)", 'hint' => '6-letter verb.', 'answer' => 'append'],
                    ['title' => 'Anonymous Lambda Function', 'type' => 'Bug Fix', 'prompt' => 'Which Python keyword creates an inline one-expression anonymous function?', 'code' => "square = ___ x: x * x", 'hint' => '6-letter Greek letter.', 'answer' => 'lambda'],
                    ['title' => 'Class Constructor Name', 'type' => 'Bug Fix', 'prompt' => 'Which dunder method initializes new Python class instances?', 'code' => "class Intern:\n  def ___(self, name): self.name = name", 'hint' => '__init__', 'answer' => '__init__'],
                    ['title' => 'Context File Closer', 'type' => 'Security Lock', 'prompt' => 'Which keyword automatically closes files even if an exception occurs?', 'code' => "___ open('levels.json') as f:\n  data = f.read()", 'hint' => '4-letter keyword.', 'answer' => 'with'],
                ],
                3 => [
                    ['title' => 'Generator Lazy Yield', 'type' => 'System Design', 'prompt' => 'Which Python keyword returns values lazily one by one from a generator?', 'code' => "def next_lvl():\n  for i in range(1, 101):\n    ___ i", 'hint' => '5-letter keyword.', 'answer' => 'yield'],
                    ['title' => 'Unique Collection Type', 'type' => 'Output Trace', 'prompt' => 'Which built-in Python type stores unordered unique items with O(1) lookup?', 'code' => "seen = ___([1, 2, 2, 3])", 'hint' => '3-letter type.', 'answer' => 'set'],
                    ['title' => 'Enumerate Loop Helper', 'type' => 'Bug Fix', 'prompt' => 'Which built-in yields `(index, value)` pairs cleanly during `for` loops?', 'code' => "for idx, lvl in ___(levels):", 'hint' => '9-letter built-in.', 'answer' => 'enumerate'],
                    ['title' => 'Virtual Environment Module', 'type' => 'Bug Fix', 'prompt' => 'Which built-in module creates isolated Python environments (`python -m ___ .venv`)?', 'code' => "python -m ___ .venv", 'hint' => '4-letter module.', 'answer' => 'venv'],
                    ['title' => 'Decorator Syntax Prefix', 'type' => 'Output Trace', 'prompt' => 'Which single symbol wraps a Python function with a decorator?', 'code' => "___login_required\ndef dashboard(): pass", 'hint' => 'At symbol @.', 'answer' => '@'],
                ],
                4 => [
                    ['title' => 'Async Coroutine Keyword', 'type' => 'System Design', 'prompt' => 'Which keyword awaits an `async def` coroutine result in `asyncio`?', 'code' => "data = ___ fetch_levels()", 'hint' => '5-letter keyword.', 'answer' => 'await'],
                    ['title' => 'Dataclass Decorator', 'type' => 'System Design', 'prompt' => 'Which `dataclasses` decorator auto-generates `__init__` and `__repr__`?', 'code' => "@___\nclass Level: num: int", 'hint' => 'data + class', 'answer' => 'dataclass'],
                    ['title' => 'Multithreading GIL Note', 'type' => 'System Design', 'prompt' => 'What 3-letter lock prevents two Python threads from executing bytecode in parallel on CPU-bound tasks?', 'code' => "// Bypass ___ with multiprocessing", 'hint' => 'Global Interpreter Lock.', 'answer' => 'GIL'],
                    ['title' => 'Type Safety Static Hint', 'type' => 'Bug Fix', 'prompt' => 'Which Python annotation marks a value that can either be `int` or `None` (`int | None`)?', 'code' => "def get_xp() -> ___:", 'hint' => 'int | None', 'answer' => 'Optional'],
                    ['title' => 'Final Python Boss FastAPI', 'type' => 'System Design', 'prompt' => 'Which validation library powers FastAPI schemas (`BaseModel`)?', 'code' => "from ___ import BaseModel", 'hint' => '8-letter library.', 'answer' => 'pydantic'],
                ],
            ],
            'Machine Learning' => [
                1 => [
                    ['title' => 'Split Train and Test', 'type' => 'Bug Fix', 'prompt' => 'Which `sklearn.model_selection` function splits data into train and test subsets?', 'code' => "X_tr, X_te, y_tr, y_te = ___(X, y, test_size=0.2)", 'hint' => 'train_test_split', 'answer' => 'train_test_split'],
                    ['title' => 'Model Training Method', 'type' => 'Output Trace', 'prompt' => 'Which scikit-learn estimator method learns weights from `(X_train, y_train)`?', 'code' => "model.___(X_train, y_train)", 'hint' => '3-letter verb.', 'answer' => 'fit'],
                    ['title' => 'Inference Method', 'type' => 'Output Trace', 'prompt' => 'Which scikit-learn method generates predictions on `X_test`?', 'code' => "preds = model.___(X_test)", 'hint' => '7-letter verb.', 'answer' => 'predict'],
                    ['title' => 'Continuous vs Discrete Target', 'type' => 'Output Trace', 'prompt' => 'Predicting a continuous number (like house price) is called classification or regression?', 'code' => "task_type = '___'", 'hint' => '10-letter word.', 'answer' => 'regression'],
                    ['title' => 'Unsupervised Label Availability', 'type' => 'Output Trace', 'prompt' => 'Does K-Means clustering require ground-truth labels `y`? (yes/no)', 'code' => "kmeans.fit(X)", 'hint' => 'no', 'answer' => 'no'],
                ],
                2 => [
                    ['title' => 'Prevent Feature Scale Bias', 'type' => 'Bug Fix', 'prompt' => 'Which scikit-learn scaler standardizes features to mean 0 and unit variance?', 'code' => "scaler = ___()\nX_scaled = scaler.fit_transform(X_train)", 'hint' => 'Standard + Scaler', 'answer' => 'StandardScaler'],
                    ['title' => 'Prevent Test Data Leakage', 'type' => 'Security Lock', 'prompt' => 'Should `scaler.fit()` ever be called on `X_test`? (yes/no)', 'code' => "scaler.transform(X_test) // ONLY transform!", 'hint' => 'no', 'answer' => 'no'],
                    ['title' => 'High Train Low Test Score', 'type' => 'Bug Fix', 'prompt' => 'What problem happens when train accuracy is 99% but test accuracy is 54%?', 'code' => "diagnosis = '___'", 'hint' => 'over + fitting', 'answer' => 'overfitting'],
                    ['title' => 'Classification Imbalance Metric', 'type' => 'Output Trace', 'prompt' => 'Which harmonic mean of precision and recall evaluates imbalanced classes better than accuracy?', 'code' => "score = ___score(y_true, y_pred)", 'hint' => 'F1 or F1-Score -> F1', 'answer' => 'F1'],
                    ['title' => 'Cross Validation Helper', 'type' => 'Output Trace', 'prompt' => 'Evaluating across `k=5` rotating folds is called what validation?', 'code' => "scores = cross_val_score(model, X, y, cv=5)", 'hint' => '5-letter word before validation.', 'answer' => 'cross'],
                ],
                3 => [
                    ['title' => 'Ensemble Bagging Trees', 'type' => 'System Design', 'prompt' => 'Which tree ensemble averages multiple bootstrapped decision trees to cut variance?', 'code' => "clf = ___Classifier(n_estimators=100)", 'hint' => 'Random + Forest', 'answer' => 'RandomForest'],
                    ['title' => 'L1 Feature Sparsity Penalty', 'type' => 'Security Lock', 'prompt' => 'Which regression adds L1 penalty that shrinks weak feature weights to exact zero?', 'code' => "from sklearn.linear_model import ___", 'hint' => '5-letter word (Lasso).', 'answer' => 'Lasso'],
                    ['title' => 'Step Size Optimizer Hyperparameter', 'type' => 'Bug Fix', 'prompt' => 'In Gradient Descent, what parameter controls step magnitude per weight update (`lr`)?', 'code' => "w = w - ___ * grad", 'hint' => 'learning_ + rate', 'answer' => 'learning_rate'],
                    ['title' => 'Dimensionality Reduction PCA', 'type' => 'System Design', 'prompt' => 'Which orthogonal transformation projects correlated features onto top principal components?', 'code' => "from sklearn.decomposition import ___", 'hint' => '3-letter acronym.', 'answer' => 'PCA'],
                    ['title' => 'Pipeline Leak Shield', 'type' => 'Security Lock', 'prompt' => 'Which scikit-learn wrapper bundles preprocessing + model so cross-validation never leaks?', 'code' => "pipe = ___([('scaler', StandardScaler()), ('clf', SVC())])", 'hint' => '8-letter wrapper.', 'answer' => 'Pipeline'],
                ],
                4 => [
                    ['title' => 'Gradient Boosted Trees', 'type' => 'System Design', 'prompt' => 'Which popular library builds sequential residual-correcting gradient boosted trees?', 'code' => "import ___ as xgb", 'hint' => 'xg + boost', 'answer' => 'xgboost'],
                    ['title' => 'Bias-Variance Tradeoff', 'type' => 'Output Trace', 'prompt' => 'An underfit model with overly simple assumptions has high variance or high bias?', 'code' => "issue = 'high ___'", 'hint' => '4-letter word.', 'answer' => 'bias'],
                    ['title' => 'Model Drift Detection', 'type' => 'System Design', 'prompt' => 'When live production inputs change distribution vs training data, it is called data what?', 'code' => "alert('Data ___ detected!')", 'hint' => '5-letter word.', 'answer' => 'drift'],
                    ['title' => 'Threshold-Independent Curve', 'type' => 'Output Trace', 'prompt' => 'What 3-letter area under the ROC curve scores binary ranking performance from 0.5 to 1.0?', 'code' => "roc_auc_score(y_test, y_prob) // ___", 'hint' => 'Area Under Curve.', 'answer' => 'AUC'],
                    ['title' => 'Final ML Boss Deployment Format', 'type' => 'System Design', 'prompt' => 'Which open cross-runtime format exports trained PyTorch/sklearn models for C++/JS inference?', 'code' => "export_model(clf, 'model.___')", 'hint' => '4-letter format (onnx).', 'answer' => 'onnx'],
                ],
            ],
            'DevOps' => [
                1 => [
                    ['title' => 'Docker Base Image Clause', 'type' => 'Bug Fix', 'prompt' => 'Which Dockerfile instruction specifies the base parent image?', 'code' => "___ node:20-alpine\nWORKDIR /app", 'hint' => '4-letter uppercase instruction.', 'answer' => 'FROM'],
                    ['title' => 'Build Docker Image', 'type' => 'Output Trace', 'prompt' => 'Which `docker` subcommand compiles a `Dockerfile` into a local image?', 'code' => "docker ___ -t codeverse-api .", 'hint' => '5-letter verb.', 'answer' => 'build'],
                    ['title' => 'Unix Execute Permission', 'type' => 'Security Lock', 'prompt' => 'Which Linux command grants executable permissions (`+x`) on a deploy script?', 'code' => "___ +x deploy.sh", 'hint' => '5-letter command.', 'answer' => 'chmod'],
                    ['title' => 'List Running Containers', 'type' => 'Output Trace', 'prompt' => 'Which short `docker` subcommand lists currently running containers?', 'code' => "docker ___", 'hint' => '2-letter command.', 'answer' => 'ps'],
                    ['title' => 'Default HTTPS Port', 'type' => 'Security Lock', 'prompt' => 'Which standard TCP port serves encrypted HTTPS traffic?', 'code' => "allow tcp port ___", 'hint' => '443', 'answer' => '443'],
                ],
                2 => [
                    ['title' => 'Multi-Container Compose Up', 'type' => 'Bug Fix', 'prompt' => 'Which flag runs `docker compose up` detached in the background?', 'code' => "docker compose up ___", 'hint' => '-d', 'answer' => '-d'],
                    ['title' => 'Kubernetes Pod Listing', 'type' => 'Output Trace', 'prompt' => 'Which `kubectl` command displays pods in the active namespace?', 'code' => "kubectl ___ pods", 'hint' => '3-letter verb.', 'answer' => 'get'],
                    ['title' => 'Systemd Service Restart', 'type' => 'Bug Fix', 'prompt' => 'Which Linux utility restarts background services like `nginx`?', 'code' => "sudo ___ restart nginx", 'hint' => 'system + ctl', 'answer' => 'systemctl'],
                    ['title' => 'GitHub Actions Triggers', 'type' => 'Output Trace', 'prompt' => 'Which top-level YAML key defines workflow events like `push` or `pull_request`?', 'code' => "___:\n  push:\n    branches: [main]", 'hint' => '2-letter key.', 'answer' => 'on'],
                    ['title' => 'Container Environment File', 'type' => 'Security Lock', 'prompt' => 'Should production DB passwords be hardcoded inside a `Dockerfile`? (yes/no)', 'code' => "# Inject via secrets/env, not ENV PASS=123", 'hint' => 'no', 'answer' => 'no'],
                ],
                3 => [
                    ['title' => 'Terraform Plan Preview', 'type' => 'System Design', 'prompt' => 'Which Terraform command previews infrastructure changes without applying them?', 'code' => "terraform ___", 'hint' => '4-letter noun/verb.', 'answer' => 'plan'],
                    ['title' => 'Nginx Reverse Proxy Directive', 'type' => 'Bug Fix', 'prompt' => 'Which Nginx directive forwards API traffic to `http://127.0.0.1:8000`?', 'code' => "location /api {\n  ___ http://127.0.0.1:8000;\n}", 'hint' => 'proxy_ + pass', 'answer' => 'proxy_pass'],
                    ['title' => 'Kubernetes Self-Healing Probe', 'type' => 'Security Lock', 'prompt' => 'Which K8s probe restarts a deadlocked container automatically?', 'code' => "___Probe:\n  httpGet: { path: /health, port: 8000 }", 'hint' => 'liveness', 'answer' => 'liveness'],
                    ['title' => 'Zero-Downtime Deployment Strategy', 'type' => 'System Design', 'prompt' => 'Which deployment pattern keeps old Blue environment live while validating Green?', 'code' => "strategy: Blue-___", 'hint' => 'Green', 'answer' => 'Green'],
                    ['title' => 'Container Layer Cache Order', 'type' => 'Bug Fix', 'prompt' => 'Copy `package.json` BEFORE `COPY . .` to preserve Docker build what?', 'code' => "COPY package*.json ./\nRUN npm ci", 'hint' => '5-letter word.', 'answer' => 'cache'],
                ],
                4 => [
                    ['title' => 'Prometheus Metrics Format', 'type' => 'System Design', 'prompt' => 'Which HTTP path conventionally exposes Prometheus telemetry metrics?', 'code' => "scrape_path: '/___'", 'hint' => '7-letter plural noun.', 'answer' => 'metrics'],
                    ['title' => 'Git Revert vs Reset', 'type' => 'Security Lock', 'prompt' => 'Which safe Git command creates a new undo commit on a shared `main` branch without rewriting history?', 'code' => "git ___ HEAD", 'hint' => '6-letter verb.', 'answer' => 'revert'],
                    ['title' => 'Horizontal Pod Autoscaling', 'type' => 'System Design', 'prompt' => 'Which 3-letter K8s object scales pod replicas based on CPU or memory?', 'code' => "kind: HorizontalPodAutoscaler // ___", 'hint' => 'HPA', 'answer' => 'HPA'],
                    ['title' => 'Least-Privilege Container User', 'type' => 'Security Lock', 'prompt' => 'Which Dockerfile directive switches execution away from `root` to an unprivileged account?', 'code' => "___ appuser", 'hint' => '4-letter uppercase instruction.', 'answer' => 'USER'],
                    ['title' => 'Final DevOps Boss Rollout', 'type' => 'System Design', 'prompt' => 'Which `kubectl` command checks live status or rolls back a failed Deployment?', 'code' => "kubectl ___ undo deployment/codeverse", 'hint' => 'rollout', 'answer' => 'rollout'],
                ],
            ],
            'Web Development' => [
                1 => [
                    ['title' => 'Semantic Page Navigation Tag', 'type' => 'Bug Fix', 'prompt' => 'Which HTML5 semantic tag wraps primary navigation links?', 'code' => "<___><a href='/levels'>Levels</a></___>", 'hint' => '3-letter tag.', 'answer' => 'nav'],
                    ['title' => 'Flexbox Row Layout', 'type' => 'Bug Fix', 'prompt' => 'Which CSS `display` value turns a container into a horizontal flexible layout?', 'code' => ".navbar { display: ___; gap: 12px; }", 'hint' => '4-letter CSS value.', 'answer' => 'flex'],
                    ['title' => 'DOM Element Lookup', 'type' => 'Output Trace', 'prompt' => 'Which `document` method selects the first element matching a CSS selector?', 'code' => "const btn = document.___('.play-btn');", 'hint' => 'query + Selector', 'answer' => 'querySelector'],
                    ['title' => 'Link Destination Attribute', 'type' => 'Bug Fix', 'prompt' => 'Which HTML `<a>` attribute sets the destination URL?', 'code' => "<a ___=\"/domain\">Choose Domain</a>", 'hint' => '4-letter attribute.', 'answer' => 'href'],
                    ['title' => 'HTTP Success Status Code', 'type' => 'Output Trace', 'prompt' => 'Which 3-digit HTTP status code means a GET request succeeded OK?', 'code' => "if (res.status === ___) loadPage();", 'hint' => '200', 'answer' => '200'],
                ],
                2 => [
                    ['title' => 'CSS Grid Columns', 'type' => 'Bug Fix', 'prompt' => 'Which CSS property defines track columns in `display: grid`?', 'code' => ".cards { display: grid; ___: repeat(3, 1fr); }", 'hint' => 'grid-template-columns', 'answer' => 'grid-template-columns'],
                    ['title' => 'Browser Persistent Storage', 'type' => 'Output Trace', 'prompt' => 'Which browser Storage API persists key-value strings across browser restarts?', 'code' => "___.setItem('domain', 'Web Development');", 'hint' => 'local + Storage', 'answer' => 'localStorage'],
                    ['title' => 'Accessible Image Description', 'type' => 'Security Lock', 'prompt' => 'Which `<img>` attribute provides fallback text for screen readers and broken images?', 'code' => "<img src=\"trophy.png\" ___=\"Trophy\" />", 'hint' => '3-letter attribute.', 'answer' => 'alt'],
                    ['title' => 'Fetch POST Request Method', 'type' => 'Bug Fix', 'prompt' => 'Which HTTP method sends a JSON body to create or submit data in `fetch()`?', 'code' => "fetch('/api/submit', { method: '___', body })", 'hint' => '4-letter uppercase method.', 'answer' => 'POST'],
                    ['title' => 'Responsive Media Rule', 'type' => 'Bug Fix', 'prompt' => 'Which CSS at-rule adapts styles when viewport width is <= 768px?', 'code' => "___ (max-width: 768px) { .sidebar { display: none; } }", 'hint' => '@media', 'answer' => '@media'],
                ],
                3 => [
                    ['title' => 'Prevent XSS InnerHTML Bug', 'type' => 'Security Lock', 'prompt' => 'Which DOM property inserts plain user text safely without executing `<script>` tags?', 'code' => "el.___ = userInput; // XSS safe", 'hint' => 'text + Content', 'answer' => 'textContent'],
                    ['title' => 'Box Sizing Border Model', 'type' => 'Bug Fix', 'prompt' => 'Which `box-sizing` value includes padding and border inside declared `width`?', 'code' => "* { box-sizing: ___; }", 'hint' => 'border- + box', 'answer' => 'border-box'],
                    ['title' => 'Debounce Search Calls', 'type' => 'System Design', 'prompt' => 'Which JS timer function delays API search until user pauses typing?', 'code' => "timer = ___(runSearch, 300);", 'hint' => 'set + Timeout', 'answer' => 'setTimeout'],
                    ['title' => 'Strict Equality Check', 'type' => 'Bug Fix', 'prompt' => 'Which JavaScript operator compares both value and type (`5 === "5"` -> false)?', 'code' => "if (role ___ 'admin') allow();", 'hint' => 'Three equals signs.', 'answer' => '==='],
                    ['title' => 'Same-Origin Protection', 'type' => 'Security Lock', 'prompt' => 'What HTTP response header lets a backend authorize cross-origin browser requests?', 'code' => "Access-Control-Allow-___: *", 'hint' => 'Origin', 'answer' => 'Origin'],
                ],
                4 => [
                    ['title' => 'Lazy Image Loading Attr', 'type' => 'System Design', 'prompt' => 'Which `<img>` attribute defers off-screen image fetching for faster initial load?', 'code' => "<img src=\"banner.jpg\" ___=\"lazy\" />", 'hint' => '7-letter attribute.', 'answer' => 'loading'],
                    ['title' => 'HttpOnly Cookie Security', 'type' => 'Security Lock', 'prompt' => 'Which cookie flag prevents client JavaScript `document.cookie` from reading auth tokens?', 'code' => "Set-Cookie: sid=xyz; ___; Secure", 'hint' => 'Http + Only', 'answer' => 'HttpOnly'],
                    ['title' => 'Semantic Button vs Div', 'type' => 'Bug Fix', 'prompt' => 'Which native HTML tag gives keyboard Enter/Space focus and accessibility automatically?', 'code' => "<___ type=\"button\">Submit</___>", 'hint' => '6-letter tag.', 'answer' => 'button'],
                    ['title' => 'Preconnect Resource Hint', 'type' => 'System Design', 'prompt' => 'Which `<link rel="...">` speeds up Google Fonts DNS + TLS handshake early?', 'code' => "<link rel=\"___\" href=\"https://fonts.googleapis.com\" />", 'hint' => 'pre + connect', 'answer' => 'preconnect'],
                    ['title' => 'Final Web Boss Service Worker', 'type' => 'System Design', 'prompt' => 'Which browser background API enables offline caching and Progressive Web Apps?', 'code' => "navigator.___.register('/sw.js')", 'hint' => 'service + Worker', 'answer' => 'serviceWorker'],
                ],
            ],
        ];
    }

    /**
     * Progressive challenge templates grouped by 4 tiers (25 levels each -> 100 levels total).
     */
    private static function getTemplates(): array
    {
        return [
            // Tier 1: Foundations & Logic (Levels 1-25)
            1 => [
                [
                    'title' => 'Strict Identity Operator',
                    'type' => 'Security Lock',
                    'prompt' => 'Which PHP operator checks both value AND type to avoid "0" == false bugs?',
                    'code' => "\$input = '0';\nif (\$input ___ 0) { /* strict match */ }",
                    'hint' => 'Three characters: equals signs.',
                    'answer' => '===',
                ],
                [
                    'title' => 'Array First Index',
                    'type' => 'Output Trace',
                    'prompt' => 'Given $levels = ["L1", "L2", "L3"], what index accesses "L1"?',
                    'code' => "\$levels = ['L1', 'L2', 'L3'];\necho \$levels[___];",
                    'hint' => 'Zero-based indexing.',
                    'answer' => '0',
                ],
                [
                    'title' => 'Const Reassignment Error',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which JavaScript keyword should replace `const` when a variable like `level` must be reassigned?',
                    'code' => "const level = 1;\nlevel = level + 1;",
                    'hint' => 'Three-letter block-scoped mutable variable keyword.',
                    'answer' => 'let',
                ],
                [
                    'title' => 'String Length Property',
                    'type' => 'Output Trace',
                    'prompt' => 'What is the output of `"CRM".length` in JavaScript?',
                    'code' => "console.log('CRM'.length);",
                    'hint' => 'Count the characters in CRM.',
                    'answer' => '3',
                ],
                [
                    'title' => 'PHP Variable Prefix',
                    'type' => 'Bug Fix',
                    'prompt' => 'What single symbol must precede every PHP variable name?',
                    'code' => "score = 100;\necho score;",
                    'hint' => 'Standard PHP sigil character.',
                    'answer' => '$',
                ],
                [
                    'title' => 'Boolean Negation',
                    'type' => 'Output Trace',
                    'prompt' => 'What does `!false` evaluate to in JavaScript and PHP?',
                    'code' => "const unlocked = !false;",
                    'hint' => 'Opposite of false.',
                    'answer' => 'true',
                ],
                [
                    'title' => 'JSON Parse Method',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which `JSON` method converts a JSON string into a JavaScript object?',
                    'code' => "const obj = JSON.___('{\"level\":1}');",
                    'hint' => 'Opposite of stringify.',
                    'answer' => 'parse',
                ],
            ],
            // Tier 2: Frontend & React Mastery (Levels 26-50)
            2 => [
                [
                    'title' => 'Mount-Only Effect',
                    'type' => 'Bug Fix',
                    'prompt' => 'Pass what exact syntax as the second argument of `useEffect` so it runs only once on mount?',
                    'code' => "useEffect(() => {\n  loadLevels();\n});",
                    'hint' => 'Empty dependency array.',
                    'answer' => '[]',
                ],
                [
                    'title' => 'List Reconciliation Prop',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which React prop name must be unique on mapped list items?',
                    'code' => "{levels.map((lvl) => (\n  <div ___={lvl.id}>{lvl.title}</div>\n))}",
                    'hint' => 'Three-letter prop name.',
                    'answer' => 'key',
                ],
                [
                    'title' => 'State Hook Name',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which React hook creates local reactive state in a function component?',
                    'code' => "const [level, setLevel] = ___(1);",
                    'hint' => 'Starts with useS...',
                    'answer' => 'useState',
                ],
                [
                    'title' => 'Prevent Form Reload',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which method on event `e` stops default HTML form submission refresh?',
                    'code' => "function onSubmit(e) {\n  e.___();\n}",
                    'hint' => 'prevent + Default',
                    'answer' => 'preventDefault',
                ],
                [
                    'title' => 'Button Double-Submit Guard',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which HTML button attribute prevents clicking while `saving` is true?',
                    'code' => "<button ___={saving}>Submit Level</button>",
                    'hint' => 'Standard HTML attribute for inactive buttons.',
                    'answer' => 'disabled',
                ],
                [
                    'title' => 'Fetch Response JSON',
                    'type' => 'Output Trace',
                    'prompt' => 'Which method on a Fetch `Response` parses the body as JSON?',
                    'code' => "const res = await fetch('/api/classes');\nconst data = await res.___();",
                    'hint' => '4-letter lowercase method.',
                    'answer' => 'json',
                ],
                [
                    'title' => 'Conditional CSS Class',
                    'type' => 'Output Trace',
                    'prompt' => 'What value does `isDone ? "unlocked" : "locked"` return when `isDone` is `true`?',
                    'code' => "const cls = true ? 'unlocked' : 'locked';",
                    'hint' => 'First branch of ternary.',
                    'answer' => 'unlocked',
                ],
            ],
            // Tier 3: Backend PHP & MySQL (Levels 51-75)
            3 => [
                [
                    'title' => 'Group Filter Clause',
                    'type' => 'SQL Repair',
                    'prompt' => 'Which SQL keyword filters aggregated rows after `GROUP BY` instead of `WHERE`?',
                    'code' => "SELECT intern_id, COUNT(*) AS cnt\nFROM student_level_progress\nGROUP BY intern_id\n___ cnt >= 100;",
                    'hint' => '6-letter SQL keyword.',
                    'answer' => 'HAVING',
                ],
                [
                    'title' => 'Null Comparison Operator',
                    'type' => 'SQL Repair',
                    'prompt' => 'What two-word SQL operator replaces `= NULL` when checking missing timestamps?',
                    'code' => "SELECT * FROM company_rewards WHERE issued_at = NULL;",
                    'hint' => 'IS ____',
                    'answer' => 'IS NULL',
                ],
                [
                    'title' => 'PDO Rollback Method',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which PDO method undoes partial SQL writes inside a `catch` block?',
                    'code' => "catch (Throwable \$e) {\n  \$pdo->___();\n}",
                    'hint' => 'camelCase: roll + Back',
                    'answer' => 'rollBack',
                ],
                [
                    'title' => 'Unique Enrollment Constraint',
                    'type' => 'SQL Repair',
                    'prompt' => 'Which SQL constraint prevents duplicate `(intern_id, class_id)` rows?',
                    'code' => "ALTER TABLE student_class_enrollments\nADD ______ KEY uq_sc (intern_id, class_id);",
                    'hint' => '6-letter uppercase SQL constraint.',
                    'answer' => 'UNIQUE',
                ],
                [
                    'title' => 'Unauthorized HTTP Code',
                    'type' => 'Security Lock',
                    'prompt' => 'Which 3-digit HTTP status code indicates missing/invalid authentication?',
                    'code' => "http_response_code(___); // Unauthorized",
                    'hint' => '401 or 403? Unauthorized is 40x.',
                    'answer' => '401',
                ],
                [
                    'title' => 'Conflict HTTP Code',
                    'type' => 'Security Lock',
                    'prompt' => 'Which 3-digit HTTP status code signals a duplicate/state conflict (e.g. level already locked)?',
                    'code' => "http_response_code(___); // Conflict",
                    'hint' => '409 means Conflict.',
                    'answer' => '409',
                ],
                [
                    'title' => 'Foreign Key Cascade',
                    'type' => 'SQL Repair',
                    'prompt' => 'Which `ON DELETE` action removes child level rows automatically when a class is deleted?',
                    'code' => "FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE _______",
                    'hint' => '7-letter SQL keyword.',
                    'answer' => 'CASCADE',
                ],
            ],
            // Tier 4: Architecture, Security & Scale (Levels 76-100)
            4 => [
                [
                    'title' => 'Prepared Statement Safety',
                    'type' => 'Security Lock',
                    'prompt' => 'Which PDO method prepares a parameterized SQL query to prevent SQL injection?',
                    'code' => "\$stmt = \$pdo->___('SELECT * FROM classes WHERE id = :id');",
                    'hint' => '7-letter method name.',
                    'answer' => 'prepare',
                ],
                [
                    'title' => 'Row Lock Clause',
                    'type' => 'System Design',
                    'prompt' => 'Which MySQL `SELECT ...` clause locks the selected row inside a transaction until commit?',
                    'code' => "SELECT * FROM student_class_enrollments WHERE id = :id FOR ______;",
                    'hint' => 'FOR + UPDATE',
                    'answer' => 'FOR UPDATE',
                ],
                [
                    'title' => 'Atomic Transaction Start',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which PDO method starts an atomic transaction before completing Level 100 and issuing a reward?',
                    'code' => "\$pdo->___();\n// mark level 100 + unlock reward\n\$pdo->commit();",
                    'hint' => 'begin + Transaction',
                    'answer' => 'beginTransaction',
                ],
                [
                    'title' => 'Password Hashing Function',
                    'type' => 'Security Lock',
                    'prompt' => 'Which built-in PHP function securely hashes passwords using bcrypt/argon2?',
                    'code' => "\$hash = ___(\$plain, PASSWORD_DEFAULT);",
                    'hint' => 'password_hash',
                    'answer' => 'password_hash',
                ],
                [
                    'title' => 'Idempotency Guarantee',
                    'type' => 'System Design',
                    'prompt' => 'Which HTTP method is inherently idempotent when updating an existing resource state: POST or PUT?',
                    'code' => "// Updating reward dispatch state safely\nMethod: ___",
                    'hint' => '3-letter HTTP method.',
                    'answer' => 'PUT',
                ],
                [
                    'title' => 'Final Boss: Level 100 Unlock Key',
                    'type' => 'System Design',
                    'prompt' => 'To complete the 100-level progression and unlock the Company Reward, what keyword commits the final transaction in SQL?',
                    'code' => "START TRANSACTION;\nUPDATE student_class_enrollments SET completed_levels = 100, status = 'Completed';\nINSERT INTO company_rewards (...);\n______;",
                    'hint' => '6-letter SQL keyword to finalize a transaction.',
                    'answer' => 'COMMIT',
                ],
            ],
        ];
    }

    public static function tierNameForLevel(int $levelNumber): string
    {
        if ($levelNumber <= 25) {
            return 'Tier 1: Foundations (1-25)';
        }
        if ($levelNumber <= 50) {
            return 'Tier 2: Frontend & UI (26-50)';
        }
        if ($levelNumber <= 75) {
            return 'Tier 3: Backend & SQL (51-75)';
        }
        return 'Tier 4: Architecture & Scale (76-100)';
    }

    public static function generateLevelsForClass(
        PDO $pdo,
        int $classId,
        string $category = 'Full-Stack',
        int $totalLevels = 100
    ): void {
        self::generateLevelsIntoTable($pdo, 'class_levels', 'class_id', $classId, $category, $totalLevels);
    }

    public static function generateLevelsForPack(
        PDO $pdo,
        int $packId,
        string $category = 'Full-Stack',
        int $totalLevels = 100
    ): void {
        self::generateLevelsIntoTable($pdo, 'level_pack_items', 'pack_id', $packId, $category, $totalLevels);
    }

    private static function generateLevelsIntoTable(
        PDO $pdo,
        string $tableName,
        string $fkColumn,
        int $fkId,
        string $category = 'Full-Stack',
        int $totalLevels = 100
    ): void {
        $totalLevels = max(1, min(100, $totalLevels));
        $normalizedDomain = self::normalizeDomain($category);
        $domainTemplates = self::getDomainTemplates();
        $templates = $domainTemplates[$normalizedDomain] ?? self::getTemplates();

        $stmt = $pdo->prepare("
            INSERT INTO {$tableName}
                ({$fkColumn}, level_number, tier_name, title, challenge_type, prompt, code_snippet, hint_text, expected_answer, points)
            VALUES
                (:fk_id, :level_number, :tier_name, :title, :challenge_type, :prompt, :code_snippet, :hint_text, :expected_answer, :points)
        ");

        for ($lvl = 1; $lvl <= $totalLevels; $lvl++) {
            $tier = $lvl <= 25 ? 1 : ($lvl <= 50 ? 2 : ($lvl <= 75 ? 3 : 4));
            $pool = $templates[$tier];

            // Ensure Level 100 always gets the Final Boss template
            if ($lvl === 100 && $tier === 4) {
                $tpl = $pool[count($pool) - 1];
            } else {
                $tpl = $pool[($lvl - 1) % count($pool)];
            }

            $points = 50 + ($tier - 1) * 25;
            if ($lvl === 100) {
                $points = 500;
            }

            $stmt->execute([
                ':fk_id' => $fkId,
                ':level_number' => $lvl,
                ':tier_name' => self::tierNameForLevel($lvl),
                ':title' => sprintf('Level %d: %s', $lvl, $tpl['title']),
                ':challenge_type' => $tpl['type'],
                ':prompt' => sprintf('[%s · L%d/%d] %s', $normalizedDomain, $lvl, $totalLevels, $tpl['prompt']),
                ':code_snippet' => $tpl['code'],
                ':hint_text' => $tpl['hint'],
                ':expected_answer' => $tpl['answer'],
                ':points' => $points,
            ]);
        }
    }

    /**
     * Find or auto-create a 100-level class tailored to the approved domain and enroll the student at Level 1.
     */
    public static function ensureDomainClassAndEnroll(PDO $pdo, int $internId, string $domain): array
    {
        $normalized = self::normalizeDomain($domain);

        // Check for existing active class in this domain with 100 levels
        $clsStmt = $pdo->prepare("
            SELECT c.*
            FROM classes c
            WHERE LOWER(c.category) = LOWER(:cat)
              AND c.is_active = 1
              AND (SELECT COUNT(*) FROM class_levels cl WHERE cl.class_id = c.id) >= 100
            ORDER BY c.id DESC
            LIMIT 1
        ");
        $clsStmt->execute([':cat' => $normalized]);
        $cls = $clsStmt->fetch();

        if (!$cls) {
            $slug = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '', $normalized));
            $slug = substr($slug ?: 'DOM', 0, 6);
            $nextNum = (int) $pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM classes')->fetchColumn();
            $classCode = sprintf('DOM-%s-%02d', $slug, $nextNum);

            $insCls = $pdo->prepare("
                INSERT INTO classes
                    (class_code, title, category, instructor_name, batch, total_levels, reward_title, reward_type, reward_value, company_name, description, is_active)
                VALUES
                    (:code, :title, :category, :instructor, :batch, 100, :rtitle, 'PPO Offer', :rval, 'EscapeOps Tech Pvt Ltd', :desc, 1)
            ");
            $insCls->execute([
                ':code' => $classCode,
                ':title' => sprintf('%s Escape Mastery (100 Levels)', $normalized),
                ':category' => $normalized,
                ':instructor' => 'Admin Curriculum Lead',
                ':batch' => 'Domain-2026',
                ':rtitle' => sprintf('%s Completion Bonus + Verified PPO Certificate', $normalized),
                ':rval' => '₹30,000 + Domain Certificate',
                ':desc' => sprintf('Auto-provisioned 100-level Coding Escape Room challenges dedicated to %s.', $normalized),
            ]);
            $classId = (int) $pdo->lastInsertId();
            self::generateLevelsForClass($pdo, $classId, $normalized, 100);

            $clsFetch = $pdo->prepare('SELECT * FROM classes WHERE id = :id');
            $clsFetch->execute([':id' => $classId]);
            $cls = $clsFetch->fetch();
        } else {
            $classId = (int) $cls['id'];
        }

        // Check existing enrollment for this student in this domain class
        $enrStmt = $pdo->prepare('SELECT * FROM student_class_enrollments WHERE intern_id = :iid AND class_id = :cid LIMIT 1');
        $enrStmt->execute([':iid' => $internId, ':cid' => $classId]);
        $existingEnr = $enrStmt->fetch();

        if ($existingEnr) {
            $enrollmentId = (int) $existingEnr['id'];
        } else {
            $insEnr = $pdo->prepare("
                INSERT INTO student_class_enrollments (intern_id, class_id, current_level, completed_levels, total_score, status)
                VALUES (:iid, :cid, 1, 0, 0, 'In Progress')
            ");
            $insEnr->execute([':iid' => $internId, ':cid' => $classId]);
            $enrollmentId = (int) $pdo->lastInsertId();

            // Unlock Level 1 assignment immediately so the student can start playing right away
            $lvlStmt = $pdo->prepare('SELECT * FROM class_levels WHERE class_id = :cid AND level_number = 1 LIMIT 1');
            $lvlStmt->execute([':cid' => $classId]);
            $lvl1 = $lvlStmt->fetch();
            if ($lvl1) {
                $pdo->prepare("
                    INSERT IGNORE INTO student_level_assignments
                        (enrollment_id, class_id, level_id, level_number, task_title, task_type, task_prompt, code_snippet, hint_text, expected_answer, points, assigned_by, status)
                    VALUES
                        (:eid, :cid, :lid, 1, :ttitle, :ttype, :tprompt, :code, :hint, :ans, :pts, 'Admin', 'Assigned')
                ")->execute([
                    ':eid' => $enrollmentId,
                    ':cid' => $classId,
                    ':lid' => (int) $lvl1['id'],
                    ':ttitle' => $lvl1['title'],
                    ':ttype' => $lvl1['challenge_type'],
                    ':tprompt' => $lvl1['prompt'],
                    ':code' => $lvl1['code_snippet'],
                    ':hint' => $lvl1['hint_text'],
                    ':ans' => $lvl1['expected_answer'],
                    ':pts' => (int) $lvl1['points'],
                ]);
            }
        }

        $finalEnr = $pdo->prepare('SELECT * FROM student_class_enrollments WHERE id = :id');
        $finalEnr->execute([':id' => $enrollmentId]);

        return [
            'class' => $cls,
            'enrollment' => $finalEnr->fetch(),
        ];
    }

    public static function regenerateDomainForClass(PDO $pdo, int $classId, string $domain): void
    {
        $normalized = self::normalizeDomain($domain);
        $domainTemplates = self::getDomainTemplates();
        $templates = $domainTemplates[$normalized] ?? self::getTemplates();

        $totalStmt = $pdo->prepare('SELECT total_levels FROM classes WHERE id = :id');
        $totalStmt->execute([':id' => $classId]);
        $totalLevels = max(1, min(100, (int) ($totalStmt->fetchColumn() ?: 100)));

        $updLevel = $pdo->prepare("
            INSERT INTO class_levels
                (class_id, level_number, tier_name, title, challenge_type, prompt, code_snippet, hint_text, expected_answer, points)
            VALUES
                (:cid, :lnum, :tier, :title, :ctype, :prompt, :code, :hint, :ans, :pts)
            ON DUPLICATE KEY UPDATE
                tier_name = VALUES(tier_name),
                title = VALUES(title),
                challenge_type = VALUES(challenge_type),
                prompt = VALUES(prompt),
                code_snippet = VALUES(code_snippet),
                hint_text = VALUES(hint_text),
                expected_answer = VALUES(expected_answer),
                points = VALUES(points)
        ");

        for ($lvl = 1; $lvl <= $totalLevels; $lvl++) {
            $tier = $lvl <= 25 ? 1 : ($lvl <= 50 ? 2 : ($lvl <= 75 ? 3 : 4));
            $pool = $templates[$tier];
            $tpl = ($lvl === 100 && $tier === 4) ? $pool[count($pool) - 1] : $pool[($lvl - 1) % count($pool)];
            $points = 50 + ($tier - 1) * 25;
            if ($lvl === 100) {
                $points = 500;
            }

            $updLevel->execute([
                ':cid' => $classId,
                ':lnum' => $lvl,
                ':tier' => self::tierNameForLevel($lvl),
                ':title' => sprintf('Level %d: %s', $lvl, $tpl['title']),
                ':ctype' => $tpl['type'],
                ':prompt' => sprintf('[%s · L%d/%d] %s', $normalized, $lvl, $totalLevels, $tpl['prompt']),
                ':code' => $tpl['code'],
                ':hint' => $tpl['hint'],
                ':ans' => $tpl['answer'],
                ':pts' => $points,
            ]);
        }

        // Keep student assignments and completed answers synced with the updated domain questions
        $pdo->prepare("
            UPDATE student_level_assignments sla
            INNER JOIN class_levels cl ON cl.class_id = sla.class_id AND cl.level_number = sla.level_number
            SET
                sla.level_id = cl.id,
                sla.task_title = cl.title,
                sla.task_type = cl.challenge_type,
                sla.task_prompt = cl.prompt,
                sla.code_snippet = cl.code_snippet,
                sla.hint_text = cl.hint_text,
                sla.expected_answer = cl.expected_answer,
                sla.points = cl.points
            WHERE sla.class_id = :cid
        ")->execute([':cid' => $classId]);

        $pdo->prepare("
            UPDATE student_level_progress slp
            INNER JOIN class_levels cl ON cl.id = slp.level_id
            SET slp.submitted_answer = cl.expected_answer
            WHERE cl.class_id = :cid
        ")->execute([':cid' => $classId]);
    }

    public static function regenerateDomainForPack(PDO $pdo, int $packId, string $domain): void
    {
        $normalized = self::normalizeDomain($domain);
        $pdo->prepare('DELETE FROM level_pack_items WHERE pack_id = :pid')->execute([':pid' => $packId]);
        self::generateLevelsForPack($pdo, $packId, $normalized, 100);
    }

    public static function seedDefaultLevelPacksIfEmpty(PDO $pdo): void
    {
        $packCount = (int) $pdo->query('SELECT COUNT(*) FROM level_packs')->fetchColumn();
        if ($packCount > 0) {
            return;
        }

        $ins = $pdo->prepare("
            INSERT INTO level_packs (pack_code, title, category, total_levels, description)
            VALUES (:code, :title, :category, :total_levels, :description)
        ");

        $ins->execute([
            ':code' => 'PACK-JAVA-100',
            ':title' => 'Java 100 Coding Levels',
            ':category' => 'Java',
            ':total_levels' => 100,
            ':description' => '100 sequential Java challenges covering Core Java (1-25), OOP & Collections (26-50), Streams & Spring REST (51-75), and JVM Architecture Bosses (76-100).',
        ]);
        $pack1Id = (int) $pdo->lastInsertId();
        self::generateLevelsForPack($pdo, $pack1Id, 'Java', 100);

        $ins->execute([
            ':code' => 'PACK-PY-100',
            ':title' => 'Python 100 Coding Levels',
            ':category' => 'Python',
            ':total_levels' => 100,
            ':description' => '100 Python debugging, generators, decorators, asyncio, and FastAPI escape engineering levels.',
        ]);
        $pack2Id = (int) $pdo->lastInsertId();
        self::generateLevelsForPack($pdo, $pack2Id, 'Python', 100);

        // Link existing seeded classes to matching starter packs when unset
        $pdo->prepare('UPDATE classes SET level_pack_id = :pid WHERE level_pack_id IS NULL AND category = :cat')
            ->execute([':pid' => $pack1Id, ':cat' => 'Java']);
        $pdo->prepare('UPDATE classes SET level_pack_id = :pid WHERE level_pack_id IS NULL AND category = :cat')
            ->execute([':pid' => $pack2Id, ':cat' => 'Python']);
    }

    public static function seedDefaultClassesIfEmpty(PDO $pdo): void
    {
        $classCount = (int) $pdo->query('SELECT COUNT(*) FROM classes')->fetchColumn();
        if ($classCount > 0) {
            return;
        }

        $internRows = $pdo->query('SELECT id, full_name FROM interns ORDER BY id ASC LIMIT 8')->fetchAll();
        if (count($internRows) === 0) {
            return;
        }

        $pdo->beginTransaction();
        try {
            $insertClass = $pdo->prepare("
                INSERT INTO classes
                    (class_code, title, category, instructor_name, batch, total_levels, reward_title, reward_type, reward_value, company_name, description, is_active)
                VALUES
                    (:code, :title, :category, :instructor, :batch, 100, :reward_title, :reward_type, :reward_value, :company_name, :description, 1)
            ");

            // Class 1
            $insertClass->execute([
                ':code' => 'CLS-JAVA-100',
                ':title' => 'Java Enterprise Engineering (100 Levels)',
                ':category' => 'Java',
                ':instructor' => 'Arjun Mehta',
                ':batch' => 'Winter-2026-A',
                ':reward_title' => 'Full-Time PPO Offer + ₹50,000 Bonus & MacBook Kit',
                ':reward_type' => 'PPO Offer',
                ':reward_value' => '₹50,000 + PPO Offer',
                ':company_name' => 'EscapeOps Tech Pvt Ltd',
                ':description' => 'Progressive 100-level Java coding curriculum from JVM basics to Collections, Spring Boot REST, and concurrency. Complete all 100 levels sequentially to unlock Company PPO & Bonus Rewards.',
            ]);
            $class1Id = (int) $pdo->lastInsertId();
            self::generateLevelsForClass($pdo, $class1Id, 'Java', 100);

            // Class 2
            $insertClass->execute([
                ':code' => 'CLS-PY-100',
                ':title' => 'Python Engineering & Automation (100 Levels)',
                ':category' => 'Python',
                ':instructor' => 'Priya Nair',
                ':batch' => 'Winter-2026-B',
                ':reward_title' => '₹25,000 Performance Bonus + Gold Tech Swag Kit',
                ':reward_type' => 'Cash Bonus',
                ':reward_value' => '₹25,000 Cash + Swag',
                ':company_name' => 'EscapeOps Tech Pvt Ltd',
                ':description' => '100 sequential Python debugging, generators, async workflows, and FastAPI challenges. Finish Level 100 to claim your company cash bonus and verified completion badge.',
            ]);
            $class2Id = (int) $pdo->lastInsertId();
            self::generateLevelsForClass($pdo, $class2Id, 'Python', 100);

            // Helper to enroll and backfill completed levels
            $enrollStudent = function (int $internId, int $classId, int $completedCount, string $rewardStatus = '') use ($pdo): void {
                $isCompleted = $completedCount >= 100;
                $currentLevel = $isCompleted ? 100 : ($completedCount + 1);
                $status = $isCompleted ? 'Completed' : 'In Progress';

                $levelRows = $pdo->prepare('SELECT * FROM class_levels WHERE class_id = :cid AND level_number <= :max_lvl ORDER BY level_number ASC');
                $levelRows->execute([':cid' => $classId, ':max_lvl' => $currentLevel]);
                $assignRows = $levelRows->fetchAll();

                $completedRows = array_filter($assignRows, static fn($r) => (int) $r['level_number'] <= $completedCount);

                $totalScore = 0;
                foreach ($completedRows as $r) {
                    $totalScore += (int) $r['points'];
                }

                $insEnroll = $pdo->prepare("
                    INSERT INTO student_class_enrollments (intern_id, class_id, current_level, completed_levels, total_score, status, completed_at)
                    VALUES (:iid, :cid, :curr, :comp, :score, :status, IF(:is_comp = 1, NOW(), NULL))
                ");
                $insEnroll->execute([
                    ':iid' => $internId,
                    ':cid' => $classId,
                    ':curr' => $currentLevel,
                    ':comp' => $completedCount,
                    ':score' => $totalScore,
                    ':status' => $status,
                    ':is_comp' => $isCompleted ? 1 : 0,
                ]);
                $enrollmentId = (int) $pdo->lastInsertId();

                if ($assignRows !== []) {
                    $insAssign = $pdo->prepare("
                        INSERT INTO student_level_assignments
                            (enrollment_id, class_id, level_id, level_number, task_title, task_type, task_prompt, code_snippet, hint_text, expected_answer, points, assigned_by, status, completed_at)
                        VALUES
                            (:eid, :cid, :lid, :lnum, :ttitle, :ttype, :tprompt, :code, :hint, :ans, :pts, 'Admin', :astatus, IF(:is_done = 1, NOW(), NULL))
                    ");
                    foreach ($assignRows as $r) {
                        $lnum = (int) $r['level_number'];
                        $doneRow = $lnum <= $completedCount;
                        $insAssign->execute([
                            ':eid' => $enrollmentId,
                            ':cid' => $classId,
                            ':lid' => (int) $r['id'],
                            ':lnum' => $lnum,
                            ':ttitle' => $r['title'],
                            ':ttype' => $r['challenge_type'],
                            ':tprompt' => $r['prompt'],
                            ':code' => $r['code_snippet'],
                            ':hint' => $r['hint_text'],
                            ':ans' => $r['expected_answer'],
                            ':pts' => (int) $r['points'],
                            ':astatus' => $doneRow ? 'Completed' : 'Assigned',
                            ':is_done' => $doneRow ? 1 : 0,
                        ]);
                    }
                }

                if ($completedRows !== []) {
                    $insProg = $pdo->prepare("
                        INSERT INTO student_level_progress (enrollment_id, level_id, level_number, submitted_answer, points_earned, verified_by)
                        VALUES (:eid, :lid, :lnum, :ans, :pts, 'Student')
                    ");
                    foreach ($completedRows as $r) {
                        $insProg->execute([
                            ':eid' => $enrollmentId,
                            ':lid' => (int) $r['id'],
                            ':lnum' => (int) $r['level_number'],
                            ':ans' => $r['expected_answer'],
                            ':pts' => (int) $r['points'],
                        ]);
                    }
                }

                if ($isCompleted) {
                    $clsStmt = $pdo->prepare('SELECT company_name, reward_title, reward_type, reward_value FROM classes WHERE id = :cid');
                    $clsStmt->execute([':cid' => $classId]);
                    $cls = $clsStmt->fetch();

                    $finalStatus = $rewardStatus !== '' ? $rewardStatus : 'Unlocked - Pending Approval';
                    $isIssued = in_array($finalStatus, ['Approved', 'Dispatched'], true);

                    $insReward = $pdo->prepare("
                        INSERT INTO company_rewards
                            (reward_code, enrollment_id, intern_id, class_id, company_name, reward_title, reward_type, reward_value, status, company_notes, approved_by, issued_at)
                        VALUES
                            (:rcode, :eid, :iid, :cid, :cname, :rtitle, :rtype, :rval, :status, :notes, :approved_by, IF(:is_issued = 1, NOW(), NULL))
                    ");
                    $insReward->execute([
                        ':rcode' => sprintf('RWD-2026-%04d', $enrollmentId),
                        ':eid' => $enrollmentId,
                        ':iid' => $internId,
                        ':cid' => $classId,
                        ':cname' => $cls['company_name'],
                        ':rtitle' => $cls['reward_title'],
                        ':rtype' => $cls['reward_type'],
                        ':rval' => $cls['reward_value'],
                        ':status' => $finalStatus,
                        ':notes' => $isIssued
                            ? 'Successfully cleared all 100/100 sequential levels. Company HR verified and dispatched reward.'
                            : 'Completed 100/100 levels! Ready for Company HR reward approval.',
                        ':approved_by' => $isIssued ? 'HR & Engineering Lead' : null,
                        ':is_issued' => $isIssued ? 1 : 0,
                    ]);
                }
            };

            // Seed varied progress across interns
            $ids = array_map(static fn($r) => (int) $r['id'], $internRows);
            if (isset($ids[0])) {
                $enrollStudent($ids[0], $class1Id, 100, 'Dispatched'); // 100/100 + Dispatched Reward
            }
            if (isset($ids[1])) {
                $enrollStudent($ids[1], $class1Id, 99); // At Level 100! 1 level away from Company Reward!
            }
            if (isset($ids[2])) {
                $enrollStudent($ids[2], $class1Id, 41); // At Level 42
            }
            if (isset($ids[4])) {
                $enrollStudent($ids[4], $class1Id, 0);  // At Level 1 (fresh)
            }
            if (isset($ids[3])) {
                $enrollStudent($ids[3], $class2Id, 100, 'Unlocked - Pending Approval'); // 100/100 awaiting Company approval
            }
            if (isset($ids[5])) {
                $enrollStudent($ids[5], $class2Id, 14); // At Level 15
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
