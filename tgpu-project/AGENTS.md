<!-- BEGIN:typegpu-agent-rules -->

# TypeGPU

This project uses TypeGPU. Its API is newer than most models' training data.
Before writing or fixing TypeGPU code, read node_modules/typegpu/skills/typegpu/SKILL.md
and the references it names. They match the installed version, and the .d.ts files in
node_modules/typegpu are the exact API.

In 'use gpu' functions:

- Vectors, matrices, structs and arrays are references. Copy them (d.vec3f(v)) before
  assigning to a let, or use const.
- Write d.f32(1) where a float is needed. Scalar a / b divides as floats; use
  std.intdiv for integers. Shift u32 right with >>>.
- Use `std.*` math, not `Math.*`.
- Write GPU methods as properties (step: () => { 'use gpu'; ... }), not shorthand methods.
- Values captured from the outer scope are baked in as constants. Use uniforms for
  anything that changes.

After editing, run `npm run types` and `npm run check`.

<!-- END:typegpu-agent-rules -->
