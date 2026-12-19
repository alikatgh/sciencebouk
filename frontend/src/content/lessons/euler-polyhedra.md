# Euler's polyhedra lesson copy

<!-- Keep the ## step ids stable. Edit the Markdown below freely. -->

## cube
### instruction
Click **Cube** in the top solid bar (switch to another solid first if Cube is already active) and rotate the 3D wireframe by dragging anywhere on the canvas.

### hint
Tap **Tetrahedron** then **Cube** at the top of the visualization, and count its 8 corners (**V**), 12 edges (**E**), and 6 square faces (**F**).

### insight
For a cube, **V − E + F = 8 − 12 + 6 = 2**. Even if you stretched the cube like clay or bent its edges, as long as you don't tear a hole through it, this alternating sum cannot change.

## try-others
### instruction
Try switching to **Tetrahedron**, **Octahedron**, or **Dodecahedron** and inspect how **V**, **E**, and **F** trade off inside the bottom-left readout.

### hint
Click any other Platonic solid pill in the top bar — watch every individual count jump while **V − E + F** stays pinned to **2**.

### insight
Adding a new edge either splits an existing face in two (**+1 E, +1 F**, net change 0) or reaches a new vertex (**+1 V, +1 E**, net change 0). Because every valid construction step cancels out in **V − E + F**, the **Euler characteristic χ = 2** is a topological invariant of every sphere-like 3D shape.

## icosahedron
### instruction
Now select **Icosahedron** (20 triangular faces, **V = 12**) and verify whether Euler's invariant still survives at high complexity.

### hint
Click **Icosahedron** at the top right of the solid bar so **V** reaches **12** (with **E = 30**, **F = 20**).

### insight
**12 − 30 + 20 = 2** — still exact! This single invariant launched the entire field of **topology**, and today it governs everything from 3D game mesh validation to carbon buckyballs (C₆₀) and viral capsid geometry.
