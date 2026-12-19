# Fourier transform lesson copy

<!-- Keep the ## step ids stable. Edit the Markdown below freely. -->

## fundamental
### instruction
Drag the first spectrum bar **a₁** (the fundamental frequency **1f**) up and down and watch the composite signal at the top mirror its amplitude.

### hint
Grab the blue knob on the **1f** bar in the Spectrum chart on the right, or move slider **a₁** below.

### insight
A single sine wave is the purest possible tone — one sharp spike in the frequency spectrum. Fourier's radical discovery is that **every** repeating waveform, no matter how jagged, can be built as a weighted recipe of simple sine waves like this one.

## add-harmonics
### instruction
Now dial in the higher harmonics **a₂**, **a₃**, and **a₄** and watch the smooth top waveform sculpt itself into new shapes.

### hint
Drag the green (**2f**), amber (**3f**), or red (**4f**) spectrum knobs upward and watch each individual harmonic wave add into the top Composite Signal.

### insight
The exact same note played on a flute, violin, and trumpet shares the same fundamental frequency **1f** — what makes each instrument instantly recognizable is its **harmonic recipe** (**a₂, a₃, a₄…**), called **timbre**.

## square-wave
### instruction
Build a sharp **square-like wave** using odd harmonics: keep **a₁ ≈ 1.0**, drop **a₂** toward **0**, and raise **a₃ ≈ 0.33**.

### hint
Set **a₁ = 1.0**, **a₂ = 0**, and **a₃ ≈ 0.33** (or try the Square Wave preset in Explore) and watch the top curve flatten its crests and steepen its edges.

### insight
Odd harmonics (**sin(t) + ⅓ sin(3t) + ⅕ sin(5t) + …**) cancel out the rounded peaks and reinforce the flat plateaus to synthesize a square wave out of pure smooth curves. This exact frequency-domain decomposition powers MP3/AAC audio, JPEG compression, MRI scanners, and 5G/Wi-Fi radios.
