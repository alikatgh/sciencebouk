# Navier-Stokes fluid lesson copy

<!-- Keep the ## step ids stable. Edit the Markdown below freely. -->

## watch-flow
### instruction
Drag the obstacle inside the fluid stream (or increase **flowSpeed**) and watch how velocity arrows and particles bend cleanly around it.

### hint
Adjust **flowSpeed** on the slider or drag the stream arrows horizontally across the tunnel.

### insight
In smooth **laminar flow**, neighboring layers of fluid glide past one another in predictable streamlines without mixing. Even when you move the obstacle, the fluid smoothly parts ahead of it and rejoins behind it.

## change-viscosity
### instruction
Change the fluid's **viscosity (ν)** — compare thick honey (high viscosity) against watery air (low viscosity) — and watch the Reynolds number (**Re**) respond.

### hint
Move the **viscosity** slider down toward low values and then up toward high values while watching the **Re** indicator.

### insight
The **Reynolds number (Re = UL/ν)** measures a tug-of-war between **inertia** (fluid wanting to keep rushing forward) and **viscosity** (internal friction damping out disturbances). High viscosity kills swirls before they can grow.

## turbulence
### instruction
Push the flow into **turbulence** by cranking **flowSpeed** high and dropping **viscosity** low until **Re** climbs past the turbulent threshold.

### hint
Raise **flowSpeed** high and lower **viscosity** toward its minimum so inertia completely overwhelms friction.

### insight
At high Reynolds numbers, tiny perturbations amplify into swirling eddies and chaotic wakes — **turbulence**. Navier–Stokes governs weather forecasting, jet wings, and blood flow, yet proving whether its 3D equations always stay smooth without blowing up remains a **$1,000,000 Millennium Prize Problem**.
