# Information theory lesson copy

<!-- Keep the ## step ids stable. Edit the Markdown below freely. -->

## max-entropy
### instruction
Set the coin bias **p** right to **0.50** (a fair 50/50 coin) and observe where Shannon entropy **H(p)** sits on the curve.

### hint
Drag the red point to the very top peak of the arch at **p = 0.50** so **H** reaches **1.00 bit**.

### insight
A fair coin is maximally unpredictable: before you look, you have zero advantage guessing Heads or Tails, so learning the outcome delivers exactly **1 full bit** of information — the highest possible entropy for any binary event.

## low-entropy
### instruction
Bias the coin strongly toward certainty by sliding **p** near **0.95** (or **0.05**) and watch **H(p)** collapse toward zero.

### hint
Drag **p** out toward the far right (**p ≥ 0.9**) or far left (**p ≤ 0.1**) of the curve.

### insight
If a coin lands Heads 95% of the time, you already expect Heads before it flips — seeing Heads carries almost no surprise. Low-entropy data is **redundant and highly compressible**: ZIP, PNG, and video codecs work by squeezing out predictable patterns until every remaining bit carries real surprise.

## explore-curve
### instruction
Sweep **p** smoothly across the entire interval from **0** to **1** and notice the perfect symmetry **H(p) = H(1 − p)**.

### hint
Slide **p** from one side of **0.5** to the other and verify that a 90%-Heads coin has the exact same entropy as a 90%-Tails coin.

### insight
Shannon's entropy **H = −Σ pᵢ log₂ pᵢ** depends only on the *probabilities*, never on the labels "Heads" or "Tails". It defines the **fundamental speed limit of data compression** (no lossless compressor can average fewer than **H** bits per symbol) and anchors modern cross-entropy loss in machine learning.
