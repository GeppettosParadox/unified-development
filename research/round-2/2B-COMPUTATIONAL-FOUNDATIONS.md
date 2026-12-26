# 2B — Computational foundations and platform boundaries

D/I/H; no claim of exhaustive specification review. Sources are selected sections or overviews.

## Layer model
| Layer | Responsibilities | Example reference | Do not assume |
|---|---|---|---|
| Hardware/OS | computation, memory, scheduling, I/O, process isolation | Linux driver binding [R2-056](https://docs.kernel.org/6.10/driver-api/driver-model/binding.html) | A package can eliminate hardware/OS cost |
| Language semantics | values, evaluation, typing, errors, modules | ECMAScript [R2-016](https://tc39.es/ecma262/multipage/), Go [R2-024](https://go.dev/ref/spec) | JS spec includes DOM or filesystem |
| Runtime/host | execution and platform services | Node event loop [R2-044](https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick), JVM [R2-031](https://docs.oracle.com/en/java/javase/26/docs/specs/jvms/jvms-1.html), CLR [R2-032](https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process) | Node and browser have identical APIs |
| Compiler/IR | parse, analyze, lower, optimize, emit | TypeScript [R2-002](https://github.com/microsoft/TypeScript-wiki/blob/main/TypeScript-Design-Goals.md), LLVM [R2-033](https://www.llvm.org/docs/LangRef.html) | All languages can share identical type semantics |
| Portable execution | sandboxed computation and host interfaces | Wasm [R2-017](https://webassembly.org//docs/high-level-goals/)/[R2-021](https://www.w3.org/TR/wasm-core/), WIT [R2-055](https://component-model.bytecodealliance.org/design/wit.html) | Wasm gives database/browser APIs or automatic isolation from all threats |
| Platform APIs | document, events, fetch, graphics | DOM [R2-043](https://dom.spec.whatwg.org//), Fetch [R2-018](https://fetch.spec.whatwg.org/), HTML [R2-007](https://html.spec.whatwg.org/multipage/custom-elements.html)/[R2-042](https://html.spec.whatwg.org/multipage/canvas.html) | Native API provides full application policy |
| Libraries and application | domain requirements, UI updates, caching, transport, persistence | 2C analysis | Shared syntax implies shared responsibility |

### Language/runtime contrasts (design implications, not comparative performance)
| Environment | Static checks | Memory/execution model | Contract risks |
|---|---|---|---|
| ECMAScript/TypeScript | JS dynamic; TS erased checks | host JS engine, GC; event loop/host scheduling separate | undefined vs null, floating-point Number, BigInt serialization, unchecked external data |
| Python | optional type annotations (PEP 484 [R2-025](https://peps.python.org/pep-0484/)) | interpreter/runtime dependent; don't equate spec with CPython internals | arbitrary-sized ints vs JS Number; coercion/validation depends on libraries |
| Go | language-level static types ([R2-024](https://go.dev/ref/spec)) | GC, goroutines, compiled common implementations | zero values, missing-vs-zero, integer widths, context cancellation |
| Rust | static types and ownership ([R2-020](https://doc.rust-lang.org/stable/book/ch04-01-what-is-ownership.html)) | ownership and explicit unsafe boundaries | borrowed vs owned values, Option, trait/format semantic mapping, FFI |
| Java/JVM | language-level checks; bytecode runtime | JVM spec [R2-031](https://docs.oracle.com/en/java/javase/26/docs/specs/jvms/jvms-1.html) | nominal types, nullability and long/decimal representation |
| .NET | language-level checks; managed execution | CIL and runtime services [R2-032](https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process) | nullable semantics, decimal/date encoding, platform-specific features |
| Wasm | validated low-level instruction format | host imports/exports, portable execution design [R2-017](https://webassembly.org//docs/high-level-goals/)/[R2-021](https://www.w3.org/TR/wasm-core/) | ABI, memory copies, host permissions, trap translation |

The common abstraction should describe data *semantics* (e.g. nullable vs absent, bounded integers, decimal representation, timestamp/time zone, byte arrays, discriminated unions, explicit error model). Language-specific projection must reject unsupported semantics rather than silently coerce. A logical type is not necessarily a wire type or physical storage type.

## Browser primitives
- DOM standard [R2-043](https://dom.spec.whatwg.org//): tree operations, event model and abort signals. Browser document changes are native, but state-to-view consistency and lifecycle cleanup are still application responsibilities.
- Custom elements [R2-007](https://html.spec.whatwg.org/multipage/custom-elements.html): platform-level author-extensible element lifecycle; useful for UI interoperability, not a state manager. Test event retargeting, shadow styles, SSR, focus and accessibility.
- Fetch [R2-018](https://fetch.spec.whatwg.org/) explicitly unifies request/response concerns across web APIs, including cross-origin and redirects. It does not by itself supply server-state cache invalidation, retries, authorization decisions, or application schema validation.
- ECMAScript [R2-016](https://tc39.es/ecma262/multipage/) is a living draft at source date; do not use draft features as supported baseline without runtime compatibility testing. Signals proposal [R2-060](https://github.com/tc39/proposal-signals) is not an adopted assumption.

## Graphics: most direct capability is not always most useful
| Primitive | Model | Good candidates | Residual complexity |
|---|---|---|---|
| DOM/CSS | document/layout/styling | forms, ordinary semantic UI | browser layout cost, responsive behavior |
| SVG ([R2-041](https://www.w3.org/TR/2018/CR-SVG2-20180807/)) | vector scene represented by XML/DOM | icons, diagramming, scalable visuals | element count and event/layout costs need testing |
| Canvas 2D ([R2-042](https://html.spec.whatwg.org/multipage/canvas.html)) | imperative drawing surface | dense 2D visualizations | redraw, hit testing, accessible alternatives |
| WebGL 2 ([R2-039](https://registry.khronos.org/webgl/specs/latest/2.0/)) | shader-based graphics context following GL-style model | accelerated 3D/graphics | shader compilation, resources/context loss, GPU compatibility |
| WebGPU ([R2-006](https://www.w3.org/TR/webgpu/)/[R2-009](https://www.w3.org/2025/01/gpuweb-charter.html)) | explicit modern GPU graphics/compute API | compute and rendering workloads | feature negotiation, pipeline creation, buffers, fallback |
| Vulkan ([R2-040](https://github.khronos.org/Vulkan-Site/guide/latest/what_is_vulkan.html)) | native cross-platform GPU API | native high-control rendering/compute | explicit resources/synchronization, driver/platform constraints |

WebGPU is not merely WebGL with additional calls; the WG charter explains its different scope, including general compute. Standards documents are not proof of availability on every target. Avoid mandatory graphics dependencies for ordinary applications. Profile capability requirements separately: graphics.render2d, graphics.render3d, graphics.compute, each with portability and fallback policy. WebGPU/Wasm integration is optional experimental research, not baseline A.

## Implications for Project B
Shared schema IR + multi-target projection may remove repeated definitions, but cannot eliminate runtime guards for untrusted inputs or database-specific transactional semantics. Compile ahead where profitable; compare against established validators and generated code. Explicitly account for parsing, conversion, lifetime, allocation, network, copies and error handling. Do not port to native/Wasm solely because it sounds faster.

## Unresolved
C/C++ memory model, Java/C# language specs, Python VM, CSS specs, POSIX, concurrency semantics across hosts, shader compilation and GPU limits require further reading. No core language recommendation beyond first candidate TS/static profiles. Pin specifications and test versions when implementing.
