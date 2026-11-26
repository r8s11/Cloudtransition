// \0rolldown/runtime.js
var e = Object.defineProperty, t = (t, n) => {
	let r = Object.setPrototypeOf({}, null);
	for (var i in t) e(r, i, {
		get: t[i],
		enumerable: !0
	});
	return n & 1 || e(r, Symbol.toStringTag, { value: "Module" }), n & 2 ? r : Object.preventExtensions(r);
}, n = "0.12.12", r = Symbol(`typegpu:${n}:$internal`), i = Symbol(`typegpu:${n}:$soul`), a = Symbol(`typegpu:${n}:$gpuValueOf`), o = Symbol(`typegpu:${n}:$getNameForward`), s = Symbol(`typegpu:${n}:$providing`), c = Symbol(`typegpu:${n}:$ownSnippet`), l = Symbol(`typegpu:${n}:$comptimeValueOf`), u = Symbol(`typegpu:${n}:$resolve`), d = Symbol(`typegpu:${n}:$cast`), f = Symbol(`typegpu:${n}:$gpuCallable`), p = Symbol(`typegpu:${n}:$gpuCallableStrictSignature`), ee = Symbol(`typegpu:${n}:$repr`);
Symbol(`typegpu:${n}:$gpuRepr`), Symbol(`typegpu:${n}:$reprPartial`), Symbol(`typegpu:${n}:$reprPatch`), Symbol(`typegpu:${n}:$inRepr`), Symbol(`typegpu:${n}:$memIdent`), Symbol(`typegpu:${n}:$invalidStorageSchema`), Symbol(`typegpu:${n}:$validUniformSchema`), Symbol(`typegpu:${n}:$validVertexSchema`), Symbol(`typegpu:${n}:$invalidSchemaReason`);
function m(e) {
	return !!e?.[r];
}
// node_modules/tsover-runtime/dist/index.js
function te(e) {
	Symbol[e] === void 0 && Object.defineProperty(Symbol, e, {
		value: Symbol.for(`Symbol.${e}`),
		writable: !1,
		enumerable: !1,
		configurable: !1
	});
}
function ne(e, t) {
	return typeof e?.[t] == "function";
}
function re(e, t, n, r) {
	let i = ge.deferOperation;
	return ne(e, n) && (i = e[n](e, t)), i === ge.deferOperation && ne(t, n) && (i = t[n](e, t)), i === ge.deferOperation ? r(e, t) : i;
}
var ie = (e, t) => e + t;
function ae(e, t) {
	return (typeof e == "number" || typeof e == "string") && (typeof t == "number" || typeof t == "string") ? e + t : re(e, t, ge.plus, ie);
}
var oe = (e, t) => e - t;
function se(e, t) {
	return typeof e == "number" && typeof t == "number" ? e - t : re(e, t, ge.minus, oe);
}
var ce = (e, t) => e * t;
function le(e, t) {
	return typeof e == "number" && typeof t == "number" ? e * t : re(e, t, ge.star, ce);
}
var ue = (e, t) => e / t;
function de(e, t) {
	return typeof e == "number" && typeof t == "number" ? e / t : re(e, t, ge.slash, ue);
}
var fe = (e, t) => e ** t;
function pe(e, t) {
	return typeof e == "number" && typeof t == "number" ? e ** t : re(e, t, ge.starStar, fe);
}
var me = (e, t) => e % t;
function he(e, t) {
	return typeof e == "number" && typeof t == "number" ? e % t : re(e, t, ge.percent, me);
}
var ge = (te("deferOperation"), te("operatorPlus"), te("operatorMinus"), te("operatorStar"), te("operatorSlash"), te("operatorStarStar"), te("operatorPercent"), te("operatorEqEq"), te("operatorPrePlusPlus"), te("operatorPreMinusMinus"), te("operatorPostPlusPlus"), te("operatorPostMinusMinus"), te("operatorPreMinus"), globalThis.__tsover_add = ae, globalThis.__tsover_sub = se, globalThis.__tsover_mul = le, globalThis.__tsover_div = de, globalThis.__tsover_pow = pe, globalThis.__tsover_mod = he, {
	deferOperation: Symbol.deferOperation,
	plus: Symbol.operatorPlus,
	minus: Symbol.operatorMinus,
	star: Symbol.operatorStar,
	slash: Symbol.operatorSlash,
	starStar: Symbol.operatorStarStar,
	percent: Symbol.operatorPercent,
	eqEq: Symbol.operatorEqEq,
	prePlusPlus: Symbol.operatorPrePlusPlus,
	preMinusMinus: Symbol.operatorPreMinusMinus,
	postPlusPlus: Symbol.operatorPostPlusPlus,
	postMinusMinus: Symbol.operatorPostMinusMinus,
	preMinus: Symbol.operatorPreMinus
}), _e = {
	[r]: {},
	type: "void",
	toString() {
		return "void";
	}
}, ve = /* @__PURE__ */ "bool.f32.f16.i32.u32.u16.vec2f.vec2h.vec2i.vec2u.vec2<bool>.vec3f.vec3h.vec3i.vec3u.vec3<bool>.vec4f.vec4h.vec4i.vec4u.vec4<bool>.mat2x2f.mat3x3f.mat4x4f.struct.array.ptr.atomic.decorated.abstractInt.abstractFloat.void.texture_1d.texture_storage_1d.texture_2d.texture_storage_2d.texture_multisampled_2d.texture_depth_2d.texture_depth_multisampled_2d.texture_2d_array.texture_storage_2d_array.texture_depth_2d_array.texture_cube.texture_depth_cube.texture_cube_array.texture_depth_cube_array.texture_3d.texture_storage_3d.texture_external.sampler.sampler_comparison".split(".");
function ye(e) {
	let t = e;
	return typeof t?.kind == "string" && t.kind.startsWith("vec") && m(t);
}
function be(e) {
	let t = e;
	return typeof t?.type == "string" && t.type.startsWith("vec2") && m(t);
}
function xe(e) {
	let t = e;
	return typeof t?.type == "string" && t.type.startsWith("vec3") && m(t);
}
function Se(e) {
	let t = e;
	return typeof t?.type == "string" && t.type.startsWith("vec4") && m(t);
}
function h(e) {
	return be(e) || xe(e) || Se(e);
}
function Ce(e) {
	return h(e) && e.type.includes("b");
}
function we(e) {
	let t = e;
	return typeof t?.kind?.startsWith == "function" && t.kind.startsWith("mat") && m(t);
}
function Te(e) {
	return e?.type === "mat2x2f" && m(e);
}
function Ee(e) {
	return e?.type === "mat3x3f" && m(e);
}
function De(e) {
	return e?.type === "mat4x4f" && m(e);
}
function Oe(e) {
	return Te(e) || Ee(e) || De(e);
}
function ke(e) {
	return [
		"abstractInt",
		"i32",
		"u32"
	].includes(e?.type) && m(e);
}
function Ae(e) {
	return h(e) && ke(e.primitive);
}
function je(e) {
	return ye(e) && [
		"vec2f",
		"vec3f",
		"vec4f"
	].includes(e.kind);
}
function Me(e) {
	return ye(e) && /[iu]$/.test(e.kind);
}
function Ne(e) {
	return ye(e) && /[u]$/.test(e.kind);
}
function Pe(e) {
	return m(e) && ve.includes(e?.type);
}
function Fe(e) {
	return e?.type === "array" && m(e);
}
function g(e) {
	return e?.type === "struct" && m(e);
}
function Ie(e) {
	return e?.type === "ptr" && m(e);
}
function Le(e) {
	return e?.type === "atomic" && m(e);
}
function Re(e) {
	return e?.type === "@align" && m(e);
}
function ze(e) {
	return e?.type === "@size" && m(e);
}
function Be(e) {
	return e?.type === "@location" && m(e);
}
function Ve(e) {
	return e?.type === "@interpolate" && m(e);
}
function He(e) {
	return e?.type === "@builtin" && m(e);
}
function Ue(e) {
	return e?.type === "decorated" && m(e);
}
function We(e) {
	return e?.type === "void" && m(e);
}
function Ge(e) {
	return e?.type === "bool" && m(e);
}
function Ke(e) {
	let t = e?.type;
	return (t === "abstractInt" || t === "abstractFloat" || t === "f32" || t === "f16" || t === "i32" || t === "u32") && m(e);
}
function qe(e) {
	let t = e?.type;
	return (t === "f16" || t === "vec2h" || t === "vec3h" || t === "vec4h") && m(e);
}
var Je = [
	"abstractInt",
	"abstractFloat",
	"f32",
	"f16",
	"i32",
	"u32",
	"bool"
];
function Ye(e) {
	return !m(e) || Je.includes(e?.type);
}
function Xe(e) {
	return e.schema;
}
// node_modules/typegpu/tgpuLogger.js
var Ze = [
	"deprecated",
	"suspicious",
	"fallback",
	"precision-loss",
	"implicit-conversion",
	"webgpu-feature-missing",
	"webgpu-limits-exceeded",
	"log-limit-exceeded",
	"external-omitted",
	"uniform-schema-misaligned"
], Qe = new class {
	#e;
	#t;
	#n = /* @__PURE__ */ new WeakMap();
	constructor(e) {
		this.#e = e ? [
			"webgpu-feature-missing",
			"webgpu-limits-exceeded",
			"log-limit-exceeded",
			"external-omitted"
		] : Ze, this.#t = new Set(this.#e);
	}
	disable(e) {
		this.#t.delete(e);
	}
	reset() {
		this.#t = new Set(this.#e);
	}
	isEnabled(e) {
		return this.#t.has(e);
	}
	warn(e, ...t) {
		this.#t.has(e) && console.warn(`⚠️ [${e}] `, ...t);
	}
	warnOnce(e, t, n, ...r) {
		if (!this.#t.has(e)) return;
		let i = this.#n.get(t);
		i || (i = /* @__PURE__ */ new Set(), this.#n.set(t, i));
		let a = `${e}:${n}`;
		i.has(a) || (i.add(a), this.warn(e, ...r));
	}
}(!0);
// node_modules/typegpu/shared/stringify.js
function $e(e) {
	if (Array.isArray(e)) return `[${e.map($e).join(", ")}]`;
	let t = String(e);
	if (t !== "[object Object]") return t;
	try {
		return JSON.stringify(e);
	} catch {
		return "<invalid json>";
	}
}
function et(e) {
	return ye(e) || we(e) ? e.toString() : Array.isArray(e) ? `[${e.map(et).join(", ")}]` : e && typeof e == "object" ? `{ ${Object.entries(e).map(([e, t]) => `${e}: ${et(t)}`).join(", ")} }` : String(e);
}
// node_modules/typegpu/shared/normalizeMetadata.js
function tt(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) Object.defineProperty(t, n, {
		get: r,
		enumerable: !0
	});
	return t;
}
function nt(e) {
	if (e.v === 1) {
		let t = e.externals, n = typeof t == "function" ? t : () => t;
		return {
			...e,
			externals: n
		};
	}
	if (e.v === 2) {
		let t = tt(e?.externals);
		return {
			...e,
			externals: () => t
		};
	}
	throw Error(`Unrecognized TypeGPU metadata format: ${$e(e)}`);
}
// node_modules/typegpu/shared/meta.js
var rt = "0.12.12", it = globalThis;
it.__TYPEGPU_VERSION__ !== void 0 && console.warn(`Found duplicate TypeGPU version. First was ${it.__TYPEGPU_VERSION__}, this one is ${rt}. This may cause unexpected behavior.`), it.__TYPEGPU_VERSION__ = rt, it.__TYPEGPU_AUTONAME__ = (e, t) => ot(e) && m(e) && !_(e) ? e.$name(t) : e;
var at = /* @__PURE__ */ new WeakMap();
function ot(e) {
	return !!e?.$name;
}
function st(e) {
	return !!e?.[o];
}
function ct(e) {
	return e?.[i];
}
function _(e) {
	return st(e) ? _(e[o]) : at.get(e) ?? ct(e)?.label ?? it.__TYPEGPU_META__?.get(e)?.name;
}
function v(e, t) {
	if (st(e)) {
		v(e[o], t);
		return;
	}
	at.set(e, t);
	let n = ct(e);
	n && (n.label = t);
}
var lt = /* @__PURE__ */ new WeakMap();
function ut(e) {
	let t = it.__TYPEGPU_META__?.get(e);
	if (t) {
		it.__TYPEGPU_META__?.delete(e);
		let n = nt(t);
		lt.set(e, n), t.name && at.get(e) === void 0 && at.set(e, t.name);
	}
	return lt.get(e);
}
function dt(e) {
	return typeof e == "function" && !!ut(e);
}
var ft = void 0, pt = /* @__PURE__ */ "uint8.uint8x2.uint8x4.sint8.sint8x2.sint8x4.unorm8.unorm8x2.unorm8x4.snorm8.snorm8x2.snorm8x4.uint16.uint16x2.uint16x4.sint16.sint16x2.sint16x4.unorm16.unorm16x2.unorm16x4.snorm16.snorm16x2.snorm16x4.float16.float16x2.float16x4.float32.float32x2.float32x3.float32x4.uint32.uint32x2.uint32x3.uint32x4.sint32.sint32x2.sint32x3.sint32x4.unorm10-10-10-2.unorm8x4-bgra".split(".");
// node_modules/typegpu/data/dataTypes.js
function mt(e) {
	return Ue(e) || bt(e) ? e.inner : e;
}
function ht(e) {
	return Ie(e) ? e.inner : e;
}
var gt = [
	"unstruct",
	"disarray",
	"loose-decorated",
	...pt
];
function _t(e) {
	return m(e) && gt.includes(e?.type);
}
function vt(e) {
	return e?.type === "disarray" && m(e);
}
function yt(e) {
	return e?.type === "unstruct" && m(e);
}
function bt(e) {
	return e?.type === "loose-decorated" && m(e);
}
function xt(e) {
	return e.attribs?.find(Re)?.params[0];
}
function St(e) {
	return e.attribs?.find(ze)?.params[0];
}
function Ct(e) {
	return e.attribs?.find(Be)?.params[0];
}
function wt(e) {
	return Pe(e) || _t(e);
}
var y = Symbol("UNKNOWN");
// node_modules/typegpu/data/snippet.js
function Tt(e) {
	return e === "runtime" || e === "constant" ? e : "runtime";
}
function Et(e) {
	return e.origin !== "runtime" && e.origin !== "constant";
}
var Dt = {
	uniform: {
		space: "uniform",
		access: "read"
	},
	immediate: {
		space: "immediate",
		access: "read"
	},
	readonly: {
		space: "storage",
		access: "read"
	},
	mutable: {
		space: "storage",
		access: "read-write"
	},
	workgroup: {
		space: "workgroup",
		access: "read-write"
	},
	private: {
		space: "private",
		access: "read-write"
	},
	function: {
		space: "function",
		access: "read-write"
	},
	"local-def": {
		space: "function",
		access: "read-write"
	}
};
function Ot(e) {
	return e in Dt;
}
function kt(e) {
	return Ot(e) && Dt[e].access === "read-write";
}
var At = class {
	value;
	dataType;
	origin;
	possibleSideEffects;
	constructor(e, t, n, r) {
		this.value = e, this.dataType = t, this.origin = n, this.possibleSideEffects = r;
	}
};
function jt(e) {
	return e instanceof At;
}
function Mt(e) {
	return Ke(e.dataType);
}
function b(e, t, n, r = !0) {
	return new At(e, mt(t), n, r);
}
function Nt(e, t) {
	return new At(t.value, e, t.origin, t.possibleSideEffects);
}
function Pt(e, t) {
	return new At(e, t.dataType, t.origin, t.possibleSideEffects);
}
function Ft(e, t) {
	return new At(t.value, t.dataType, t.origin, e);
}
function It(e) {
	return Ft(!1, e);
}
// node_modules/typegpu/getGPUValue.js
function Lt(e) {
	return e?.[a];
}
// node_modules/typegpu/core/slot/slotTypes.js
function Rt(e) {
	return e?.resourceType === "slot";
}
function zt(e) {
	return e?.resourceType === "lazy";
}
function Bt(e) {
	return e?.[s] !== void 0;
}
function Vt(e) {
	return e?.resourceType === "accessor";
}
function Ht(e) {
	return e?.resourceType === "mutable-accessor";
}
// node_modules/typegpu/types.js
var Ut = class {
	type = "normal";
}, Wt = class {
	type = "codegen";
};
function Gt(e) {
	return !!e?.[u];
}
function Kt(e) {
	return e?.[c];
}
function qt() {
	return { comptime: !1 };
}
function Jt(e) {
	return !!e?.[f];
}
function Yt(e) {
	return !!e?.[d];
}
function x(e) {
	let { value: t } = e;
	if (typeof t == "string" && e.dataType !== y) return;
	let n = t?.[l];
	if (!n) return e;
	let r = n.call(t);
	return r.comptime ? Pt(r.value, e) : void 0;
}
function Xt(e) {
	return x(e) !== void 0 || e.origin === "constant" || e.origin === "constant-immutable-def";
}
function Zt(e) {
	return typeof e == "number" || typeof e == "boolean" || Gt(e) || Pe(e) || Rt(e) || zt(e) || Bt(e);
}
function Qt(e) {
	return !!e && typeof e == "object" && "getMappedRange" in e && "mapAsync" in e;
}
function $t(e) {
	return e.resourceType === "buffer";
}
function en(e) {
	return !!e.usableAsUniform;
}
function tn(e) {
	return !!e?.usableAsStorage;
}
// node_modules/typegpu/execMode.js
var nn = !1;
function rn(e) {
	if (nn) return e();
	try {
		return nn = !0, e();
	} finally {
		nn = !1;
	}
}
function an() {
	return nn;
}
var on;
function sn(e, t) {
	if (on === e) return t();
	let n = on;
	on = e;
	try {
		return t();
	} finally {
		on = n;
	}
}
function cn() {
	return on;
}
var ln = new Ut();
function un() {
	return on?.mode ?? ln;
}
function dn() {
	return on?.mode.type === "codegen";
}
// node_modules/typegpu/core/resolve/stitch.js
function fn(e, t) {
	return jt(t) ? e.resolveSnippet(t).value : t;
}
function S(e, ...t) {
	let n = cn(), r = "";
	for (let i = 0; i < e.length; ++i) {
		r += e[i];
		let a = t[i];
		if (Array.isArray(a)) {
			let e = !0;
			for (let t of a) t !== void 0 && (r += (e ? "" : ", ") + fn(n, t), e = !1);
		} else a && (r += fn(n, a));
	}
	return r;
}
// node_modules/typegpu/data/matrixColumnsAccess.js
var pn = class {
	matrix;
	constructor(e) {
		this.matrix = e;
	}
	[l]() {
		let e = x(this.matrix);
		return e ? {
			comptime: !0,
			value: e.value.columns
		} : { comptime: !1 };
	}
};
// node_modules/typegpu/data/schemaCallWrapper.js
function mn(e, t) {
	let n = e;
	return Yt(n) ? n[d](t) : typeof n == "function" ? t === void 0 ? n() : n(t) : t;
}
function hn(e, t, n) {
	if (!Jt(t)) return n;
	let r = t;
	return n === void 0 || n.value === void 0 ? r[f](e, []) : r[f](e, [n]);
}
// node_modules/tinyest/nodes.js
var gn = {
	block: 0,
	binaryExpr: 1,
	assignmentExpr: 2,
	logicalExpr: 3,
	unaryExpr: 4,
	numericLiteral: 5,
	call: 6,
	memberAccess: 7,
	indexAccess: 8,
	identifier: 9,
	return: 10,
	if: 11,
	let: 12,
	const: 13,
	for: 14,
	while: 15,
	continue: 16,
	break: 17,
	forOf: 18,
	switch: 19,
	arrayExpr: 100,
	preUpdate: 101,
	postUpdate: 102,
	stringLiteral: 103,
	objectExpr: 104,
	conditionalExpr: 105,
	nullLiteral: 106,
	booleanLiteral: 107
}, _n = {
	identifier: "i",
	destructuredObject: "d"
}, vn = -1;
function yn(e, t, n) {
	return [
		vn,
		t,
		n,
		e
	];
}
function bn(e, t) {
	function n(e) {
		let r;
		if (r = Array.isArray(e) ? e.map((e) => n(e)) : e && typeof e == "object" ? Object.fromEntries(Object.entries(e).map(([e, t]) => [e, n(t)])) : e, Array.isArray(r) && Array.isArray(e)) {
			let n = t.get(e);
			if (n) return yn(r, ...n);
		}
		return r;
	}
	return n(e);
}
function xn(e) {
	let t = /* @__PURE__ */ new Map();
	function n(e) {
		if (typeof e != "object") return e;
		if (Array.isArray(e) && e[0] === vn) {
			let [, r, i, a] = e, o = n(a);
			return Array.isArray(o) && t.set(o, [r, i]), o;
		}
		return Array.isArray(e) ? e.map(n) : e && Object.fromEntries(Object.entries(e).map(([e, t]) => [e, n(t)]));
	}
	return [n(e), t];
}
// node_modules/tinyest/index.js
var Sn = /* @__PURE__ */ t({
	FuncParameterType: () => _n,
	NodeTypeCatalog: () => gn,
	embedSourceMap: () => bn,
	stripSourceMap: () => xn
}), { NodeTypeCatalog: C } = Sn;
function w(e) {
	return On(e) ? T(e) : Cn(e, "");
}
function Cn(e, t, n = !1) {
	let r = n ? "" : t;
	if (On(e)) return `${r}${T(e)};`;
	if (e[0] === C.block) return `${r}{\n${e[1].map((e) => Cn(e, t + "  ")).join("\n")}\n${t}}`;
	if (e[0] === C.return) return `${r}return${e[1] === void 0 ? "" : ` ${T(e[1])}`};`;
	if (e[0] === C.if) {
		let n = `${r}if (${T(e[1])}) ${Cn(e[2], t, !0)}`;
		return e[3] === void 0 ? n : `${n} else ${Cn(e[3], t, !0)}`;
	}
	if (e[0] === C.let) {
		let t = `${r}let ${T(e[1])}`;
		return e[2] === void 0 ? `${t};` : `${t} = ${T(e[2])};`;
	}
	if (e[0] === C.const) {
		let t = `${r}const ${T(e[1])}`;
		return e[2] === void 0 ? `${t};` : `${t} = ${T(e[2])};`;
	}
	if (e[0] === C.for) {
		let n = e[1] === null ? ";" : Cn(e[1], ""), i = e[2] === null ? "" : T(e[2]), a = e[3] === null ? "" : Cn(e[3], ""), o = Cn(e[4], t, !0);
		return `${r}for (${n} ${i}; ${a.slice(0, -1)}) ${o}`;
	}
	if (e[0] === C.while) return `${r}while (${T(e[1])}) ${Cn(e[2], t, !0)}`;
	if (e[0] === C.continue) return `${r}continue;`;
	if (e[0] === C.break) return `${r}break;`;
	if (e[0] === C.forOf) return `${r}for (${e[1][0] === C.const ? "const" : "let"} ${T(e[1][1])} of ${T(e[2])}) ${Cn(e[3], t, !0)}`;
	if (e[0] === C.switch) return `${r}switch (${T(e[1])}) {\n${e[2].map((e) => {
		let n = e[0] === null ? "default" : `case ${T(e[0])}`;
		return e[1].length === 0 ? `${n}:` : `${n}:\n${e[1].map((e) => Cn(e, t + "    ")).join("\n")}`;
	}).map((e) => `${t + "  "}${e}`).join("\n")}\n${t}}`;
	Dn(e);
}
var wn = /^[$_\p{ID_Start}][$_\u{200c}\u{200d}\p{ID_Continue}]*$/u;
function Tn(e) {
	return wn.test(e) ? e : JSON.stringify(e);
}
function En([e, t, n]) {
	return `${n ? `[${T(e)}]` : Tn(e)}: ${T(t)}`;
}
function T(e) {
	if (typeof e == "string") return e;
	if (typeof e == "boolean") return `${e}`;
	if (e[0] === C.identifier) return e[1];
	if (e[0] === C.booleanLiteral) return `${e[1]}`;
	if (e[0] === C.numericLiteral) return e[1];
	if (e[0] === C.stringLiteral) return JSON.stringify(e[1]);
	if (e[0] === C.arrayExpr) return `[${e[1].map((e) => T(e)).join(", ")}]`;
	if (e[0] === C.binaryExpr) return `${An(e[1])} ${e[2]} ${An(e[3])}`;
	if (e[0] === C.assignmentExpr) return `${T(e[1])} ${e[2]} ${T(e[3])}`;
	if (e[0] === C.logicalExpr) return `${An(e[1])} ${e[2]} ${An(e[3])}`;
	if (e[0] === C.unaryExpr) {
		let t = e[1].length > 1 ? " " : "";
		return `${e[1]}${t}${An(e[2])}`;
	}
	if (e[0] === C.call) return `${An(e[1])}(${e[2].map((e) => T(e)).join(", ")})`;
	if (e[0] === C.memberAccess) return Array.isArray(e[1]) && e[1][0] === C.numericLiteral ? `(${T(e[1])}).${T(e[2])}` : `${An(e[1])}.${T(e[2])}`;
	if (e[0] === C.indexAccess) return `${An(e[1])}[${T(e[2])}]`;
	if (e[0] === C.preUpdate) return `${e[1]}${An(e[2])}`;
	if (e[0] === C.postUpdate) return `${An(e[2])}${e[1]}`;
	if (e[0] === C.objectExpr) return Array.isArray(e[1]) ? `{ ${e[1].map(En).join(", ")} }` : `{ ${Object.entries(e[1]).map(([e, t]) => `${Tn(e)}: ${T(t)}`).join(", ")} }`;
	if (e[0] === C.conditionalExpr) return `${An(e[1])} ? ${An(e[2])} : ${An(e[3])}`;
	if (e[0] === C.nullLiteral) return "null";
	Dn(e);
}
function Dn(e) {
	throw Error(`'${JSON.stringify(e)}' was not handled by the stringify function.`);
}
function On(e) {
	return typeof e == "string" || typeof e == "boolean" || e[0] === C.identifier || e[0] === C.booleanLiteral || e[0] === C.numericLiteral || e[0] === C.stringLiteral || e[0] === C.arrayExpr || e[0] === C.binaryExpr || e[0] === C.assignmentExpr || e[0] === C.logicalExpr || e[0] === C.unaryExpr || e[0] === C.call || e[0] === C.memberAccess || e[0] === C.indexAccess || e[0] === C.preUpdate || e[0] === C.postUpdate || e[0] === C.objectExpr || e[0] === C.conditionalExpr || e[0] === C.nullLiteral;
}
var kn = [
	C.memberAccess,
	C.indexAccess,
	C.call,
	C.arrayExpr,
	C.stringLiteral,
	C.numericLiteral,
	C.identifier,
	C.booleanLiteral
];
function An(e) {
	let t = T(e);
	return typeof e == "string" || typeof e == "boolean" || kn.includes(e[0]) ? t : `(${t})`;
}
// node_modules/typegpu/errors.js
var jn = "Invariant failed";
function E(e, t) {
	if (!e) throw Error(jn);
}
var Mn = class e extends Error {
	cause;
	trace;
	constructor(t, n) {
		let r = n.map((e) => `- ${dt(e) ? `fn*:${_(e)}` : e}`);
		r.length > 20 && (r = [
			...r.slice(0, 11),
			"...",
			...r.slice(-10)
		]), super(`Resolution of the following tree failed:\n${r.join("\n")}: ${t && typeof t == "object" && "message" in t ? t.message : t}`), this.cause = t, this.trace = n, Object.setPrototypeOf(this, e.prototype);
	}
	appendToTrace(t) {
		let n = [t, ...this.trace];
		return new e(this.cause, n);
	}
}, Nn = class e extends Error {
	cause;
	trace;
	constructor(t, n) {
		let r = n.map((e) => `- ${e}`);
		r.length > 20 && (r = [
			...r.slice(0, 11),
			"...",
			...r.slice(-10)
		]), super(`Execution of the following tree failed:\n${r.join("\n")}: ${t && typeof t == "object" && "message" in t ? t.message : t}`), this.cause = t, this.trace = n, Object.setPrototypeOf(this, e.prototype);
	}
	appendToTrace(t) {
		let n = [t, ...this.trace];
		return new e(this.cause, n);
	}
}, Pn = class e extends Error {
	slot;
	constructor(t) {
		super(`Missing value for '${t}'`), this.slot = t, Object.setPrototypeOf(this, e.prototype);
	}
}, Fn = class e extends Error {
	constructor(t) {
		super(`Buffer '${_(t) ?? "<unnamed>"}' is not bindable as a uniform. Use .$usage('uniform') to allow it.`), Object.setPrototypeOf(this, e.prototype);
	}
}, In = class e extends Error {
	constructor(t) {
		super(`Missing bind groups for layouts: '${[...t].map((e) => _(e) ?? "<unnamed>").join(", ")}'. Please provide it using pipeline.with(bindGroup).(...)`), Object.setPrototypeOf(this, e.prototype);
	}
}, Ln = class e extends Error {
	constructor(t) {
		super(`Missing vertex buffers for layouts: '${[...t].map((e) => _(e) ?? "<unnamed>").join(", ")}'. Please provide it using pipeline.with(layout, buffer).(...)`), Object.setPrototypeOf(this, e.prototype);
	}
}, Rn = class e extends Error {
	constructor(t) {
		super(`Missing value for immediate variable '${t ?? "<unnamed>"}'. Please provide it using pipeline.with(immediate, value), pass.setImmediates(immediate, value), or give the variable a default value`), Object.setPrototypeOf(this, e.prototype);
	}
}, zn = class e extends Error {
	constructor(t) {
		super(t), Object.setPrototypeOf(this, e.prototype);
	}
}, Bn = class e extends Error {
	constructor(t) {
		super(t), Object.setPrototypeOf(this, e.prototype);
	}
}, D = class e extends Error {
	constructor(t) {
		super(t), Object.setPrototypeOf(this, e.prototype);
	}
}, Vn = class e extends Error {
	constructor(t) {
		super(`Expression statements like '${w(t)};' are forbidden in WGSL. Remove the statement, or use the result in code (for example, assign it to a variable).`), Object.setPrototypeOf(this, e.prototype);
	}
}, Hn = class e extends Error {
	constructor(t, n) {
		super(`Unsupported data types: ${t.map((e) => e.type).join(", ")}. Supported types are: ${n.map((e) => e.type).join(", ")}.`), Object.setPrototypeOf(this, e.prototype);
	}
}, Un = class e extends Error {
	constructor(t, n) {
		super(`Cannot convert value '${t}' to type ${n.type} because of the Finite Math Assumption (see: https://www.w3.org/TR/WGSL/#finite-math-assumption)`), Object.setPrototypeOf(this, e.prototype);
	}
};
// node_modules/typegpu/shared/utilityTypes.js
function Wn(e, t) {
	throw Error(`Failed to handle ${e} at ${t}`);
}
// node_modules/typegpu/tgsl/accessStructProp.js
function Gn(e, t) {
	E(g(e.dataType) || yt(e.dataType), "Expected snippet type to be struct/unstruct.");
	let n = e.dataType.propTypes[t];
	if (n) return n = mt(n), b(S`${e}.${t}`, n, e.origin, e.possibleSideEffects);
}
// node_modules/typegpu/tgsl/stringifySnippet.js
var Kn = /* @__PURE__ */ new WeakMap();
function qn(e, t) {
	return Kn.has(e) || Kn.set(e, t), e;
}
function Jn(e) {
	return Kn.get(e);
}
function O(e) {
	let t = Jn(e);
	return t === void 0 ? String(e.value) : w(t);
}
// node_modules/typegpu/tgsl/conversion.js
var Yn = {
	rank: 1e400,
	action: "none"
};
function Xn(e, t) {
	let n = mt(e), r = mt(t);
	if (n.type === r.type) return n.type === "struct" && n !== r ? {
		rank: 1,
		action: "cast",
		targetType: t
	} : {
		rank: 0,
		action: "none"
	};
	if (n.type === "abstractFloat") {
		if (r.type === "f32") return {
			rank: 1,
			action: "none"
		};
		if (r.type === "f16") return {
			rank: 2,
			action: "none"
		};
	}
	if (n.type === "abstractInt") {
		if (r.type === "i32") return {
			rank: 3,
			action: "abstract-cast",
			targetType: t
		};
		if (r.type === "u32") return {
			rank: 4,
			action: "abstract-cast",
			targetType: t
		};
		if (r.type === "abstractFloat") return {
			rank: 5,
			action: "none"
		};
		if (r.type === "f32") return {
			rank: 6,
			action: "none"
		};
		if (r.type === "f16") return {
			rank: 7,
			action: "none"
		};
	}
	return h(n) && h(r) && n.type[3] === r.type[3] ? Xn(n.primitive, r.primitive) : Oe(n) && Oe(r) && n.type[3] === r.type[3] ? {
		rank: 0,
		action: "none"
	} : Yn;
}
function Zn(e, t) {
	let n = mt(e), r = mt(t);
	if (Ie(n) && n.implicit && Xn(n.inner, r).rank < 1e400) return {
		rank: 0,
		action: "deref"
	};
	if (Ie(r) && Xn(n, r.inner).rank < 1e400) return {
		rank: 1,
		action: "ref"
	};
	let i = {
		f32: 0,
		f16: 1,
		i32: 2,
		u32: 3,
		bool: 4
	};
	if (n.type in i && r.type in i) {
		let e = n.type, t = r.type;
		if (e !== t) {
			let n = i[e];
			return {
				rank: i[t] < n ? 10 : 20,
				action: "cast",
				targetType: r
			};
		}
	}
	if ((n.type === "u32" || n.type === "i32") && r.type === "abstractFloat") return {
		rank: 1,
		action: "cast",
		targetType: r.concretized
	};
	if (n.type === "abstractFloat") {
		if (r.type === "i32") return {
			rank: 2,
			action: "cast",
			targetType: r
		};
		if (r.type === "u32") return {
			rank: 3,
			action: "cast",
			targetType: r
		};
	}
	return Yn;
}
var Qn = /* @__PURE__ */ new WeakMap(), $n = /* @__PURE__ */ new WeakMap();
function er(e, t, n) {
	let r = n ? $n : Qn, i = r.get(e);
	i || (i = /* @__PURE__ */ new WeakMap(), r.set(e, i));
	let a = i.get(t);
	return a || (a = tr(e, t, n), i.set(t, a)), a;
}
function tr(e, t, n) {
	let r = Xn(e, t);
	return r.rank < 1e400 ? r : n ? Zn(e, t) : Yn;
}
function nr(e, t, n) {
	let r;
	for (let i of t) {
		let t = i, a = [], o = 0;
		for (let r of e) {
			let e = er(r, i, n);
			if (o += e.rank, e.rank === 1e400) break;
			a.push(e), (e.action === "cast" || e.action === "abstract-cast") && (t = e.targetType);
		}
		o < (r?.sum ?? 1e400) && (r = {
			type: t,
			details: a,
			sum: o
		});
	}
	if (!r) return;
	let i = r.details.map((e, t) => ({
		sourceIndex: t,
		action: e.action,
		...(e.action === "cast" || e.action === "abstract-cast") && { targetType: e.targetType }
	}));
	return {
		targetType: r.type,
		actions: i,
		hasImplicitConversions: i.some((e) => e.action === "cast")
	};
}
function rr(e, t) {
	if (e.length === 0) return;
	let n = [...new Set((t || e).map(mt))], r = nr(e, n, !1);
	if (r) return r;
	let i = nr(e, n, !0);
	if (i) return i;
}
function ir(e, t, n, r, i) {
	if (n.action === "none") return r === t.dataType ? t : Nt(r, t);
	switch (n.action) {
		case "ref": return b(new Rr(t, r), r, t.origin, t.possibleSideEffects);
		case "deref": return zr(t);
		case "abstract-cast": return hn(e, r, t);
		case "cast":
			if (g(t.dataType) && g(r)) {
				let n = _(t.dataType) ?? "<unnamed>", i = _(r) ?? "<unnamed>";
				if (t.possibleSideEffects) throw Error(`Cannot resolve struct cast from '${n}' to '${i}'. Store the value to a variable first, then cast it.`);
				let a = Object.entries(r.propTypes).map(([r, a]) => {
					let o = Gn(t, r);
					if (!o) throw Error(`Cannot auto-convert struct '${n}' to '${i}' because the property '${r}' is missing.`);
					let s = sr(e, [o], [a]);
					if (!s || !s[0]) throw Error(`Cannot auto-convert struct '${n}' to '${i}' because type '${_(o.dataType) ?? "<unnamed>"}' is not convertible to '${_(mt(a)) ?? "<unnamed>"}'.`);
					return s[0];
				});
				return b(`${e.resolve(r).value}(${a.map((e) => e.value).join(", ")})`, r, "runtime", !1);
			}
			return hn(e, r, t);
		default: Wn(n.action, "applyActionToSnippet");
	}
}
function ar(e, t) {
	if (e.some((e) => e === y)) return;
	let n = rr(e, t);
	if (n) return e.map((e) => h(e) || Oe(e) ? e : n.targetType);
}
function or(e, t) {
	if (e.some((e) => e === y)) return;
	let n = nr(e, [...new Set((t || e).map(mt))], !1);
	if (n) return e.map((e) => h(e) || Oe(e) ? e : n.targetType);
}
function sr(e, t, n, r = !0) {
	let i = t.map((e) => e.dataType);
	if (i.some((e) => e === y)) return;
	E(!(Array.isArray(n) && n.length === 0), "Internal error, expected 'restrictTo' to not be an empty array.");
	let a = rr(i, n);
	if (a) return t.map((t, n) => {
		let i = a.actions[n];
		return E(i, "Action should not be undefined"), ir(e, t, i, a.targetType, r);
	});
}
function cr(e, t, n, r = !0) {
	let i = Array.isArray(n) ? n : [n], { value: a, dataType: o, origin: s, possibleSideEffects: c } = t;
	if (i.length === 1) {
		let t = i[0];
		if (t === o) return b(a, t, s, c);
		if (o === y) return e.resolveSnippet(b(a, t, s, c));
	}
	let l = sr(e, [t], i, r);
	if (l) return l[0];
	throw new D(`Cannot convert '${O(t)}' of type '${String(o)}' to any of the target types: [${i.map((e) => e.type).join(", ")}]`);
}
function lr(e, t, n) {
	return Object.entries(t.propTypes).map(([t, r]) => {
		let i = n[t];
		if (!i) throw Error(`Missing property ${t}`);
		return sr(e, [i], [r])?.[0] ?? i;
	});
}
// node_modules/typegpu/core/function/createCallableSchema.js
function ur(e) {
	let t = ((...t) => e.normalImpl(...t));
	return v(t, e.name), t.toString = () => e.name, t[f] = (t, n) => {
		let r = e.argTypes(...n.map((e) => Ie(e.dataType) && e.dataType.implicit ? e.dataType.inner : e.dataType)), i = n.map((e, n) => {
			let i = r[n];
			if (!i) throw Error("Function called with invalid arguments");
			return cr(t, e, i, !1);
		}), a, o = i.map((e) => x(e));
		if (o.every((e) => e !== void 0)) {
			t.pushMode(new Ut());
			try {
				a = b(e.normalImpl(...o.map((e) => e.value)), e.schema(), "constant");
			} finally {
				t.popMode("normal");
			}
		} else a = e.codegenImpl(t, i);
		return n.some((e) => e.possibleSideEffects) ? a : It(a);
	}, t;
}
// node_modules/typegpu/data/numeric.js
var dr = ur({
	name: "bool",
	schema: () => k,
	argTypes: (e) => e ? [e] : [],
	normalImpl(e = !1) {
		if (typeof e == "boolean") return e;
		if (typeof e == "number") {
			if (!Number.isFinite(e)) throw new Un(e, k);
			return !!e;
		}
		throw Error(`Invalid argument type for 'd.bool'. Got '${typeof e}', expected number or boolean`);
	},
	codegenImpl: (e, [t]) => {
		if (t === void 0) return e.gen.typeInstantiation(k, []);
		if (Ge(t.dataType) || Mt(t)) return e.gen.typeInstantiation(k, [t]);
		throw t.dataType === y ? new D("Unknown argument type for 'd.bool'.") : new Hn([t.dataType], [
			k,
			A,
			j,
			M,
			Sr
		]);
	}
}), k = Object.assign(dr, {
	[r]: {},
	type: "bool"
}), fr = ur({
	name: "u32",
	schema: () => A,
	argTypes: (e) => e ? [e] : [],
	normalImpl(e) {
		if (e === void 0) return 0;
		if (typeof e == "boolean") return +!!e;
		if (!Number.isFinite(e)) throw new Un(e, A);
		if (!Number.isInteger(e)) {
			let t = Math.trunc(e);
			return t < 0 ? 0 : t > 0xffffffff ? 0xffffffff : t;
		}
		return e >>> 0;
	},
	codegenImpl: (e, [t]) => e.gen.typeInstantiation(A, t ? [t] : [])
}), A = Object.assign(fr, {
	[r]: {},
	type: "u32"
}), pr = ur({
	name: "i32",
	schema: () => j,
	argTypes: (e) => e ? [e] : [],
	normalImpl(e) {
		if (e === void 0) return 0;
		if (typeof e == "boolean") return +!!e;
		if (!Number.isFinite(e)) throw new Un(e, j);
		return e | 0;
	},
	codegenImpl: (e, [t]) => e.gen.typeInstantiation(j, t ? [t] : [])
}), j = Object.assign(pr, {
	[r]: {},
	type: "i32"
}), mr = ur({
	name: "f32",
	schema: () => M,
	argTypes: (e) => e ? [e] : [],
	normalImpl(e) {
		if (e === void 0) return 0;
		if (typeof e == "boolean") return +!!e;
		if (!Number.isFinite(e)) throw new Un(e, M);
		return Math.fround(e);
	},
	codegenImpl: (e, [t]) => e.gen.typeInstantiation(M, t ? [t] : [])
}), M = Object.assign(mr, {
	[r]: {},
	type: "f32"
}), hr = /* @__PURE__ */ new ArrayBuffer(4), gr = new Float32Array(hr), _r = new Uint32Array(hr);
function vr(e) {
	gr[0] = e;
	let t = _r[0], n = t >>> 31 & 1, r = t >>> 23 & 255, i = t & 8388607;
	if (r === 255) return n << 15 | 31744 | (i ? 512 : 0);
	if (r = r - 127 + 15, r <= 0) {
		if (r < -10) return n << 15;
		let e = i | 8388608, t = 14 - r, a = e >>> t - 1 & 1, o = e & (1 << t - 1) - 1 ? 1 : 0, s = e >>> t;
		return a & (o | s & 1) && (s += 1), n << 15 | s;
	}
	if (r >= 31) return n << 15 | 31744;
	let a = i >>> 12 & 1, o = i & 4095 ? 1 : 0, s = i >>> 13;
	return a & (o | s & 1) && (s += 1), s === 1024 && (s = 0, ++r, r >= 31) ? n << 15 | 31744 : n << 15 | r << 10 | s;
}
function yr(e) {
	let t = e & 32768 ? -1 : 1, n = e >> 10 & 31, r = e & 1023;
	return n === 0 ? r ? t * r * 2 ** -24 : t * 0 : n === 31 ? r ? NaN : t === 1 ? 1e400 : -1e400 : t * (1 + r / 1024) * 2 ** (n - 15);
}
function br(e) {
	return yr(vr(e));
}
var xr = ur({
	name: "f16",
	schema: () => Sr,
	argTypes: (e) => e ? [e] : [],
	normalImpl(e) {
		if (e === void 0) return 0;
		if (typeof e == "boolean") return +!!e;
		if (!Number.isFinite(e)) throw new Un(e, Sr);
		return br(e);
	},
	codegenImpl: (e, [t]) => e.gen.typeInstantiation(Sr, t ? [t] : [])
}), Sr = Object.assign(xr, {
	[r]: {},
	type: "f16"
}), Cr = {
	[r]: {},
	type: "abstractInt",
	toString() {
		return "abstractInt";
	},
	concretized: j
}, wr = {
	[r]: {},
	type: "abstractFloat",
	toString() {
		return "abstractFloat";
	},
	concretized: M
};
// node_modules/typegpu/tgsl/generationHelpers.js
function Tr(e) {
	return e >= 2 ** 63 || e < -(2 ** 63) ? b(e, wr, "constant", !1) : Number.isInteger(e) ? b(e, Cr, "constant", !1) : b(e, wr, "constant", !1);
}
function Er(e) {
	return e.type === "abstractFloat" ? M : e.type === "abstractInt" ? j : e;
}
function Dr(e) {
	return Nt(Er(e.dataType), e);
}
function Or(e) {
	if (jt(e)) return e;
	if (Ir(e)) throw Error("Cannot use refs (d.ref(...)) from the outer scope.");
	return Kt(e) || (ye(e) || we(e) ? b(e, Xe(e), "constant", !1) : typeof e == "number" ? Tr(e) : typeof e == "boolean" ? b(e, k, "constant", !1) : b(e, y, "constant", !1));
}
var kr = class {
	[r] = !0;
	type;
	elements;
	constructor(e, t) {
		this.type = e, this.elements = t;
	}
	toString() {
		return "ArrayExpression";
	}
	[l]() {
		let e = [];
		for (let t of this.elements) {
			let n = x(t);
			if (!n) return { comptime: !1 };
			e.push(n.value);
		}
		return {
			comptime: !0,
			value: e
		};
	}
	[u](e) {
		for (let t of this.elements) if (Et(t) && !Ye(t.dataType)) {
			let n = O(t), r = e.resolve(Er(t.dataType)).value;
			throw new D(`'${n}' reference cannot be used in an array constructor.\n-----\nTry '${r}(${n})' or 'arrayOf(${r}, count)([...])' to copy the value instead.\n-----`);
		}
		return e.gen.typeInstantiation(this.type, this.elements);
	}
};
// node_modules/typegpu/data/ptr.js
function Ar(e) {
	return jr("function", e, "read-write");
}
function jr(e, t, n, i = !1) {
	return {
		[r]: {},
		type: "ptr",
		addressSpace: e,
		inner: t,
		access: n,
		implicit: i,
		toString: () => `ptr<${e}, ${t}, ${n}>`
	};
}
function Mr(e, t) {
	let n = Dt[e];
	if (n) return jr(n.space, t, n.access);
}
function Nr(e) {
	return jr(e.addressSpace, e.inner, e.access, !0);
}
function Pr(e) {
	return jr(e.addressSpace, e.inner, e.access, !1);
}
// node_modules/typegpu/data/ref.js
var Fr = (() => {
	let e = ((e) => Lr(e));
	return v(e, "ref"), e.toString = () => "ref", e[r] = !0, e[f] = (e, [t]) => {
		if (t.origin === "argument") throw new D(`d.ref(${O(t)}) is illegal, cannot take a reference of an argument. Copy the value first, and take a reference of the copy.`);
		if (t.origin === "constant-immutable-def" || t.origin === "runtime-immutable-def") {
			let n = e.resolve(t.dataType).value;
			throw new D(`d.ref(${O(t)}) is illegal, cannot take a reference to a constant.
-----
- Try 'd.ref(${n}(${O(t)}));' instead to create a new referencable value.
-----`);
		}
		if (Et(t) && Ye(t.dataType)) {
			let n = e.resolve(t.dataType).value;
			throw new D(`d.ref(${O(t)}) is illegal, cannot take a reference to a scalar value.
-----
- Try 'd.ref(${n}(${O(t)}));' instead to create a new referencable scalar.
-----`);
		}
		if (Ie(t.dataType)) return Nt(Pr(t.dataType), t);
		if (t.dataType === y || We(t.dataType)) throw new D(`d.ref(${O(t)}) is illegal, cannot determine the WGSL type of '${O(t)}'.`);
		let n = Mr(t.origin, t.dataType) ?? Ar(Er(t.dataType));
		return b(new Rr(t, n), n, "runtime", t.possibleSideEffects);
	}, e;
})();
function Ir(e) {
	return e?.[r]?.type === "ref";
}
function Lr(e) {
	let t = {
		[r]: { type: "ref" },
		get $() {
			return e;
		},
		set $(t) {
			if (t && typeof t == "object") for (let n of Object.keys(t)) e[n] = t[n];
			else e = t;
		}
	};
	if (e == null) throw Error("Cannot create a ref from undefined or null");
	return typeof e == "object" ? new Proxy(t, {
		get(t, n) {
			return n in t ? t[n] : e[n];
		},
		set(n, i, a) {
			return i !== r && Reflect.set(i === "$" ? t : e, i, a);
		}
	}) : t;
}
var Rr = class {
	[r];
	snippet;
	ptrType;
	constructor(e, t) {
		this[r] = !0, this.snippet = e, this.ptrType = t;
	}
	get addressable() {
		return Ot(this.snippet.origin);
	}
	get [c]() {
		return b(this, this.ptrType, this.snippet.origin, this.snippet.possibleSideEffects);
	}
	toString() {
		return `d.ref(${O(this.snippet)})`;
	}
	[l]() {
		return { comptime: !1 };
	}
	[u]() {
		if (!this.addressable) {
			let e = O(this.snippet);
			throw new D(`d.ref(${e}) has to be stored in a variable before use, since '${e}' is not an existing value that can be referenced.
-----
- Try 'const ref = d.ref(${e});', and use 'ref' instead.
-----`);
		}
		return b(S`(&${this.snippet})`, this.ptrType, this.snippet.origin, this.snippet.possibleSideEffects);
	}
};
function zr(e) {
	if (!Ie(e.dataType)) return e;
	let t = e.dataType.inner;
	if (e.value instanceof Rr) {
		let n = e.value.snippet;
		return b(S`${n}`, t, n.origin, e.possibleSideEffects);
	}
	return b(S`(*${e})`, t, e.origin, e.possibleSideEffects);
}
// node_modules/typegpu/data/vectorImpl.js
var Br = [
	"x",
	"y",
	"z",
	"w"
], Vr = [
	"r",
	"g",
	"b",
	"a"
], Hr = class e extends Array {
	static {
		for (let t = 0; t < 4; t++) for (let n = 0; n < 4; n++) for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
			let a = `${Br[t]}${Br[n]}${Br[r]}${Br[i]}`, o = `${Vr[t]}${Vr[n]}${Vr[r]}${Vr[i]}`, s = {
				get() {
					return new this._Vec4(this[t], this[n], this[r], this[i]);
				},
				...(/* @__PURE__ */ new Set([
					t,
					n,
					r,
					i
				])).size === 4 ? { set(e) {
					let [a, o, s, c] = e;
					this[t] = a, this[n] = o, this[r] = s, this[i] = c;
				} } : {}
			};
			Object.defineProperty(e.prototype, a, s), Object.defineProperty(e.prototype, o, s);
		}
		for (let t = 0; t < 4; t++) for (let n = 0; n < 4; n++) for (let r = 0; r < 4; r++) {
			let i = `${Br[t]}${Br[n]}${Br[r]}`, a = `${Vr[t]}${Vr[n]}${Vr[r]}`, o = {
				get() {
					return new this._Vec3(this[t], this[n], this[r]);
				},
				...(/* @__PURE__ */ new Set([
					t,
					n,
					r
				])).size === 3 ? { set(e) {
					let [i, a, o] = e;
					this[t] = i, this[n] = a, this[r] = o;
				} } : {}
			};
			Object.defineProperty(e.prototype, i, o), Object.defineProperty(e.prototype, a, o);
		}
		for (let t = 0; t < 4; t++) for (let n = 0; n < 4; n++) {
			let r = `${Br[t]}${Br[n]}`, i = `${Vr[t]}${Vr[n]}`, a = {
				get() {
					return new this._Vec2(this[t], this[n]);
				},
				...(/* @__PURE__ */ new Set([t, n])).size === 2 ? { set(e) {
					let [r, i] = e;
					this[t] = r, this[n] = i;
				} } : {}
			};
			Object.defineProperty(e.prototype, r, a), Object.defineProperty(e.prototype, i, a);
		}
	}
	castElement() {
		return this[r].elementSchema;
	}
	[u](e) {
		let t = Xe(this);
		return this.every((e) => !e) ? e.gen.typeInstantiation(t, []) : this.every((e) => this[0] === e) ? e.gen.typeInstantiation(t, [Tr(this[0])]) : e.gen.typeInstantiation(t, this.map((e) => Tr(e)));
	}
	toString() {
		return `${this.kind}(${this.join(", ")})`;
	}
}, Ur = class extends Hr {
	e0;
	e1;
	constructor(e, t) {
		super(2), this.e0 = this.castElement()(e), this.e1 = this.castElement()(t ?? e);
	}
	get 0() {
		return this.e0;
	}
	get 1() {
		return this.e1;
	}
	set 0(e) {
		this.e0 = this.castElement()(e);
	}
	set 1(e) {
		this.e1 = this.castElement()(e);
	}
	get x() {
		return this[0];
	}
	get y() {
		return this[1];
	}
	set x(e) {
		this[0] = this.castElement()(e);
	}
	set y(e) {
		this[1] = this.castElement()(e);
	}
	get r() {
		return this[0];
	}
	get g() {
		return this[1];
	}
	set r(e) {
		this[0] = this.castElement()(e);
	}
	set g(e) {
		this[1] = this.castElement()(e);
	}
}, Wr = class extends Hr {
	e0;
	e1;
	e2;
	constructor(e, t, n) {
		super(3), this.e0 = this.castElement()(e), this.e1 = this.castElement()(t ?? e), this.e2 = this.castElement()(n ?? e);
	}
	get 0() {
		return this.e0;
	}
	get 1() {
		return this.e1;
	}
	get 2() {
		return this.e2;
	}
	set 0(e) {
		this.e0 = this.castElement()(e);
	}
	set 1(e) {
		this.e1 = this.castElement()(e);
	}
	set 2(e) {
		this.e2 = this.castElement()(e);
	}
	get x() {
		return this[0];
	}
	get y() {
		return this[1];
	}
	get z() {
		return this[2];
	}
	set x(e) {
		this[0] = this.castElement()(e);
	}
	set y(e) {
		this[1] = this.castElement()(e);
	}
	set z(e) {
		this[2] = this.castElement()(e);
	}
	get r() {
		return this[0];
	}
	get g() {
		return this[1];
	}
	get b() {
		return this[2];
	}
	set r(e) {
		this[0] = this.castElement()(e);
	}
	set g(e) {
		this[1] = this.castElement()(e);
	}
	set b(e) {
		this[2] = this.castElement()(e);
	}
}, Gr = class extends Hr {
	e0;
	e1;
	e2;
	e3;
	constructor(e, t, n, r) {
		super(4), this.e0 = this.castElement()(e), this.e1 = this.castElement()(t ?? e), this.e2 = this.castElement()(n ?? e), this.e3 = this.castElement()(r ?? e);
	}
	get 0() {
		return this.e0;
	}
	get 1() {
		return this.e1;
	}
	get 2() {
		return this.e2;
	}
	get 3() {
		return this.e3;
	}
	set 0(e) {
		this.e0 = this.castElement()(e);
	}
	set 1(e) {
		this.e1 = this.castElement()(e);
	}
	set 2(e) {
		this.e2 = this.castElement()(e);
	}
	set 3(e) {
		this.e3 = this.castElement()(e);
	}
	get x() {
		return this[0];
	}
	get y() {
		return this[1];
	}
	get z() {
		return this[2];
	}
	get w() {
		return this[3];
	}
	set x(e) {
		this[0] = e;
	}
	set y(e) {
		this[1] = e;
	}
	set z(e) {
		this[2] = e;
	}
	set w(e) {
		this[3] = e;
	}
	get r() {
		return this[0];
	}
	get g() {
		return this[1];
	}
	get b() {
		return this[2];
	}
	get a() {
		return this[3];
	}
	set r(e) {
		this[0] = e;
	}
	set g(e) {
		this[1] = e;
	}
	set b(e) {
		this[2] = e;
	}
	set a(e) {
		this[3] = e;
	}
}, Kr = class e extends Ur {
	get [r]() {
		return { elementSchema: M };
	}
	get kind() {
		return "vec2f";
	}
	get _Vec2() {
		return e;
	}
	get _Vec3() {
		return Zr;
	}
	get _Vec4() {
		return ni;
	}
}, qr = class e extends Ur {
	get [r]() {
		return { elementSchema: Sr };
	}
	get kind() {
		return "vec2h";
	}
	get _Vec2() {
		return e;
	}
	get _Vec3() {
		return Qr;
	}
	get _Vec4() {
		return ri;
	}
}, Jr = class e extends Ur {
	get [r]() {
		return { elementSchema: j };
	}
	get kind() {
		return "vec2i";
	}
	get _Vec2() {
		return e;
	}
	get _Vec3() {
		return $r;
	}
	get _Vec4() {
		return ii;
	}
}, Yr = class e extends Ur {
	get [r]() {
		return { elementSchema: A };
	}
	get kind() {
		return "vec2u";
	}
	get _Vec2() {
		return e;
	}
	get _Vec3() {
		return ei;
	}
	get _Vec4() {
		return ai;
	}
}, Xr = class e extends Ur {
	get [r]() {
		return { elementSchema: k };
	}
	get kind() {
		return "vec2<bool>";
	}
	get _Vec2() {
		return e;
	}
	get _Vec3() {
		return ti;
	}
	get _Vec4() {
		return oi;
	}
}, Zr = class e extends Wr {
	get [r]() {
		return { elementSchema: M };
	}
	get kind() {
		return "vec3f";
	}
	get _Vec2() {
		return Kr;
	}
	get _Vec3() {
		return e;
	}
	get _Vec4() {
		return ni;
	}
}, Qr = class e extends Wr {
	get [r]() {
		return { elementSchema: Sr };
	}
	get kind() {
		return "vec3h";
	}
	get _Vec2() {
		return qr;
	}
	get _Vec3() {
		return e;
	}
	get _Vec4() {
		return ri;
	}
}, $r = class e extends Wr {
	get [r]() {
		return { elementSchema: j };
	}
	get kind() {
		return "vec3i";
	}
	get _Vec2() {
		return Jr;
	}
	get _Vec3() {
		return e;
	}
	get _Vec4() {
		return ii;
	}
}, ei = class e extends Wr {
	get [r]() {
		return { elementSchema: A };
	}
	get kind() {
		return "vec3u";
	}
	get _Vec2() {
		return Yr;
	}
	get _Vec3() {
		return e;
	}
	get _Vec4() {
		return ai;
	}
}, ti = class e extends Wr {
	get [r]() {
		return { elementSchema: k };
	}
	get kind() {
		return "vec3<bool>";
	}
	get _Vec2() {
		return Xr;
	}
	get _Vec3() {
		return e;
	}
	get _Vec4() {
		return oi;
	}
}, ni = class e extends Gr {
	get [r]() {
		return { elementSchema: M };
	}
	get kind() {
		return "vec4f";
	}
	get _Vec2() {
		return Kr;
	}
	get _Vec3() {
		return Zr;
	}
	get _Vec4() {
		return e;
	}
}, ri = class e extends Gr {
	get [r]() {
		return { elementSchema: Sr };
	}
	get kind() {
		return "vec4h";
	}
	get _Vec2() {
		return qr;
	}
	get _Vec3() {
		return Qr;
	}
	get _Vec4() {
		return e;
	}
}, ii = class e extends Gr {
	get [r]() {
		return { elementSchema: j };
	}
	get kind() {
		return "vec4i";
	}
	get _Vec2() {
		return Jr;
	}
	get _Vec3() {
		return $r;
	}
	get _Vec4() {
		return e;
	}
}, ai = class e extends Gr {
	get [r]() {
		return { elementSchema: A };
	}
	get kind() {
		return "vec4u";
	}
	get _Vec2() {
		return Yr;
	}
	get _Vec3() {
		return ei;
	}
	get _Vec4() {
		return e;
	}
}, oi = class e extends Gr {
	get [r]() {
		return { elementSchema: k };
	}
	get kind() {
		return "vec4<bool>";
	}
	get _Vec2() {
		return Xr;
	}
	get _Vec3() {
		return ti;
	}
	get _Vec4() {
		return e;
	}
}, N = mi(Kr, M), si = mi(qr, Sr), P = mi(Jr, j), F = mi(Yr, A), ci = mi(Xr, k), I = mi(Zr, M), li = mi(Qr, Sr), L = mi($r, j), R = mi(ei, A), ui = mi(ti, k), z = mi(ni, M), di = mi(ri, Sr), B = mi(ii, j), V = mi(ai, A), fi = mi(oi, k), pi = {
	vec2f: N,
	vec2h: si,
	vec2i: P,
	vec2u: F,
	"vec2<bool>": ci,
	vec3f: I,
	vec3h: li,
	vec3i: L,
	vec3u: R,
	"vec3<bool>": ui,
	vec4f: z,
	vec4h: di,
	vec4i: B,
	vec4u: V,
	"vec4<bool>": fi
};
function mi(e, t) {
	let { kind: n, length: i } = new e(), a = i, o = ur({
		name: n,
		schema: () => s,
		argTypes: (...e) => e.map((e) => h(e) ? e : t),
		normalImpl: (...t) => {
			let r = Array.from({ length: t.length }), i = 0;
			for (let e of t) if (typeof e == "number" || typeof e == "boolean") r[i++] = e;
			else for (let t = 0; t < e.length; ++t) r[i++] = e[t];
			if (r.length <= 1 || r.length === a) return new e(...r);
			throw Error(`'${n}' constructor called with invalid number of arguments.`);
		},
		codegenImpl: (e, t) => e.gen.typeInstantiation(s, t)
	}), s = Object.assign(o, {
		[r]: {},
		type: n,
		primitive: t,
		componentCount: a,
		[ee]: void 0
	});
	return e.prototype.schema = s, s;
}
// node_modules/typegpu/core/function/comptime.js
function hi(e) {
	let t = ((...t) => e(...t));
	return Object.setPrototypeOf(t, gi), t[o] = e, Object.defineProperty(t, r, { value: {
		isComptime: !0,
		func: e
	} }), t;
}
var gi = {
	toString() {
		return "comptime";
	},
	$name(e) {
		return v(this[r].func, e), this;
	},
	[f](e, t) {
		let n = t.map((e) => x(e));
		if (!n.every((e) => e !== void 0)) throw new D(`Called comptime function with runtime-known values: ${t.filter((e, t) => n[t] === void 0).map((e) => `'${O(e)}'`).join(", ")}`);
		e.pushMode(new Ut());
		try {
			return Or(this[r].func.apply(void 0, n.map((e) => e.value)));
		} finally {
			e.popMode();
		}
	}
};
Object.setPrototypeOf(gi, Function.prototype);
// node_modules/typegpu/data/vertexFormatData.js
var H = class e {
	type;
	static {
		e.prototype[r] = {};
	}
	constructor(e) {
		this.type = e;
	}
	[f](e, [t]) {
		return hn(e, _i[this.type], t);
	}
	[d](e) {
		return mn(_i[this.type], e);
	}
}, _i = {
	uint8: A,
	uint8x2: F,
	uint8x4: V,
	sint8: j,
	sint8x2: P,
	sint8x4: B,
	unorm8: M,
	unorm8x2: N,
	unorm8x4: z,
	snorm8: M,
	snorm8x2: N,
	snorm8x4: z,
	uint16: A,
	uint16x2: F,
	uint16x4: V,
	sint16: j,
	sint16x2: P,
	sint16x4: B,
	unorm16: M,
	unorm16x2: N,
	unorm16x4: z,
	snorm16: M,
	snorm16x2: N,
	snorm16x4: z,
	float16: M,
	float16x2: N,
	float16x4: z,
	float32: M,
	float32x2: N,
	float32x3: I,
	float32x4: z,
	uint32: A,
	uint32x2: F,
	uint32x3: R,
	uint32x4: V,
	sint32: j,
	sint32x2: P,
	sint32x3: L,
	sint32x4: B,
	"unorm10-10-10-2": z,
	"unorm8x4-bgra": z
}, vi = new Set(Object.keys(_i));
new H("uint8"), new H("uint8x2"), new H("uint8x4"), new H("sint8"), new H("sint8x2"), new H("sint8x4"), new H("unorm8"), new H("unorm8x2"), new H("unorm8x4"), new H("snorm8"), new H("snorm8x2"), new H("snorm8x4"), new H("uint16"), new H("uint16x2"), new H("uint16x4"), new H("sint16"), new H("sint16x2"), new H("sint16x4"), new H("unorm16"), new H("unorm16x2"), new H("unorm16x4"), new H("snorm16"), new H("snorm16x2"), new H("snorm16x4"), new H("float16"), new H("float16x2"), new H("float16x4"), new H("float32"), new H("float32x2"), new H("float32x3"), new H("float32x4"), new H("uint32"), new H("uint32x2"), new H("uint32x3"), new H("uint32x4"), new H("sint32"), new H("sint32x2"), new H("sint32x3"), new H("sint32x4"), new H("unorm10-10-10-2"), new H("unorm8x4-bgra");
function yi(e) {
	return vi.has(e?.type) && m(e);
}
// node_modules/typegpu/data/alignmentOf.js
var bi = {
	f32: 4,
	f16: 2,
	i32: 4,
	u32: 4,
	bool: 4,
	u16: 2,
	vec2f: 8,
	vec2h: 4,
	vec2i: 8,
	vec2u: 8,
	"vec2<bool>": 8,
	vec3f: 16,
	vec3h: 8,
	vec3i: 16,
	vec3u: 16,
	"vec3<bool>": 16,
	vec4f: 16,
	vec4h: 8,
	vec4i: 16,
	vec4u: 16,
	"vec4<bool>": 16,
	mat2x2f: 8,
	mat3x3f: 16,
	mat4x4f: 16,
	atomic: 4
};
function xi(e) {
	let t = e?.type, n = bi[t];
	if (n !== void 0) return n;
	if (g(e)) return Object.values(e.propTypes).map(Ti).reduce((e, t) => e > t ? e : t);
	if (Fe(e)) return Ti(e.elementType);
	if (yt(e) || vt(e)) return Ei(e);
	if (Ue(e) || bt(e)) return xt(e) ?? Ti(e.inner);
	if (vi.has(t)) return 1;
	throw Error(`Cannot determine alignment of data: ${$e(e)}`);
}
function Si(e) {
	if (yt(e) || g(e)) {
		let t = Object.values(e.propTypes)[0];
		return t ? Ei(t) : 1;
	}
	return vt(e) ? Ei(e.elementType) : bt(e) ? xt(e) ?? Ei(e.inner) : xt(e) ?? 1;
}
var Ci = /* @__PURE__ */ new WeakMap(), wi = /* @__PURE__ */ new WeakMap();
function Ti(e) {
	let t = Ci.get(e);
	return t === void 0 && (t = xi(e), Ci.set(e, t)), t;
}
function Ei(e) {
	let t = wi.get(e);
	return t === void 0 && (t = Si(e), wi.set(e, t)), t;
}
hi((e) => Ti(e));
// node_modules/typegpu/mathUtils.js
var Di = (e, t) => {
	let n = t - 1, r = ~n;
	return (e & n) === 0 ? e : (e & r) + t;
}, Oi = {
	bool: 4,
	f32: 4,
	f16: 2,
	i32: 4,
	u32: 4,
	u16: 2,
	vec2f: 8,
	vec2h: 4,
	vec2i: 8,
	vec2u: 8,
	"vec2<bool>": 8,
	vec3f: 12,
	vec3h: 6,
	vec3i: 12,
	vec3u: 12,
	"vec3<bool>": 12,
	vec4f: 16,
	vec4h: 8,
	vec4i: 16,
	vec4u: 16,
	"vec4<bool>": 16,
	mat2x2f: 16,
	mat3x3f: 48,
	mat4x4f: 64,
	uint8: 1,
	uint8x2: 2,
	uint8x4: 4,
	sint8: 1,
	sint8x2: 2,
	sint8x4: 4,
	unorm8: 1,
	unorm8x2: 2,
	unorm8x4: 4,
	snorm8: 1,
	snorm8x2: 2,
	snorm8x4: 4,
	uint16: 2,
	uint16x2: 4,
	uint16x4: 8,
	sint16: 2,
	sint16x2: 4,
	sint16x4: 8,
	unorm16: 2,
	unorm16x2: 4,
	unorm16x4: 8,
	snorm16: 2,
	snorm16x2: 4,
	snorm16x4: 8,
	float16: 2,
	float16x2: 4,
	float16x4: 8,
	float32: 4,
	float32x2: 8,
	float32x3: 12,
	float32x4: 16,
	uint32: 4,
	uint32x2: 8,
	uint32x3: 12,
	uint32x4: 16,
	sint32: 4,
	sint32x2: 8,
	sint32x3: 12,
	sint32x4: 16,
	"unorm10-10-10-2": 4,
	"unorm8x4-bgra": 4,
	atomic: 4
};
function ki(e) {
	let t = 0, n = 0, r = !0, i = !1;
	for (let a of Object.values(e.propTypes)) {
		if (Number.isNaN(t)) throw Error("Only the last property of a struct can be unbounded");
		let e = t;
		t = Di(t, Ti(a));
		let o = e !== t, s = Ni(a);
		if (t += s.size, Number.isNaN(t) && a.type !== "array") throw Error("Cannot nest unbounded struct within another struct");
		i || (!o && s.isContiguous ? n += s.size : (i = !0, r = !1, o || (n += s.longestContiguousPrefix)));
	}
	let a = Di(t, Ti(e));
	return {
		isContiguous: t === a && r,
		size: a,
		longestContiguousPrefix: n
	};
}
function Ai(e) {
	let t = 0, n = 0, r = !0, i = !1;
	for (let a of Object.values(e.propTypes)) {
		let e = Ei(a), o = t;
		t = Di(t, e);
		let s = o !== t;
		s && (r = !1);
		let c = Ni(a);
		t += c.size, i || (!s && c.isContiguous ? n += c.size : (i = !0, r = !1, s || (n += c.longestContiguousPrefix)));
	}
	return {
		isContiguous: r,
		size: t,
		longestContiguousPrefix: n
	};
}
function ji(e) {
	let t = Ni(e.elementType), n = t.size, r = Ii(e), i = !(r > n) && t.isContiguous, a = e.elementCount === 0 ? NaN : e.elementCount * r, o;
	return o = i ? a : t.longestContiguousPrefix, {
		size: a,
		isContiguous: i,
		longestContiguousPrefix: o
	};
}
function Mi(e) {
	let t = Ni(e.elementType), n = t.size, r = Ii(e), i = !(r > n) && t.isContiguous, a = e.elementCount * r, o;
	return o = i ? a : t.longestContiguousPrefix, {
		size: a,
		isContiguous: i,
		longestContiguousPrefix: o
	};
}
function Ni(e) {
	let t = Fi.get(e);
	return t === void 0 && (t = Pi(e), Fi.set(e, t)), t;
}
function Pi(e) {
	let t = Oi[e.type];
	if (t !== void 0) return {
		isContiguous: e.type !== "mat3x3f",
		size: t,
		longestContiguousPrefix: e.type === "mat3x3f" ? 12 : t
	};
	if (g(e)) return ki(e);
	if (yt(e)) return Ai(e);
	if (Fe(e)) return ji(e);
	if (vt(e)) return Mi(e);
	if (Ue(e) || bt(e)) {
		let t = St(e), n = Ni(mt(e));
		return t ? {
			isContiguous: t === n.size && n.isContiguous,
			size: t,
			longestContiguousPrefix: n.longestContiguousPrefix
		} : Ni(e.inner);
	}
	throw Error(`Cannot determine memory layout of data: ${e}`);
}
var Fi = /* @__PURE__ */ new WeakMap();
function Ii(e) {
	return Di(Ni(e.elementType).size, Ti(e));
}
function Li(e, t) {
	return Ni(e)[t];
}
// node_modules/typegpu/data/sizeOf.js
function U(e) {
	return Li(e, "size");
}
hi((e) => U(e));
// node_modules/typegpu/data/attributes.js
function Ri(e, t) {
	return [t, ...e.filter((e) => e.type !== t.type)];
}
function zi(e, t) {
	return Ue(e) ? new Gi(e.inner, Ri(e.attribs, t)) : bt(e) ? new Ki(e.inner, Ri(e.attribs, t)) : _t(e) ? new Ki(e, [t]) : new Gi(e, [t]);
}
function Bi(e, t) {
	return zi(t, {
		[r]: !0,
		type: "@location",
		params: [e]
	});
}
function Vi(e, t) {
	return zi(t, {
		[r]: !0,
		type: "@interpolate",
		params: [e]
	});
}
function Hi(e) {
	return (Ue(e) || bt(e)) && e.attribs.find(He) !== void 0;
}
function Ui(e) {
	return !Ue(e) && !bt(e) ? "" : e.attribs.map((e) => e.params.length === 0 ? `${e.type} ` : `${e.type}(${e.params.join(", ")}) `).join("");
}
var Wi = class {
	[r] = {};
	inner;
	attribs;
	constructor(e, t) {
		this.inner = e, this.attribs = t;
		let n = t.find(Re)?.params[0], r = t.find(ze)?.params[0];
		if (n !== void 0) {
			if (n <= 0) throw Error(`Custom data alignment must be a positive number, got: ${n}.`);
			if (Math.log2(n) % 1 != 0) throw Error(`Alignment has to be a power of 2, got: ${n}.`);
			if (Pe(this.inner) && n % Ti(this.inner) !== 0) throw Error(`Custom alignment has to be a multiple of the standard data alignment. Got: ${n}, expected multiple of: ${Ti(this.inner)}.`);
		}
		if (r !== void 0) {
			if (r < U(this.inner)) throw Error(`Custom data size cannot be smaller then the standard data size. Got: ${r}, expected at least: ${U(this.inner)}.`);
			if (r <= 0) throw Error(`Custom data size must be a positive number. Got: ${r}.`);
		}
	}
}, Gi = class extends Wi {
	[r] = {};
	type = "decorated";
}, Ki = class extends Wi {
	[r] = {};
	type = "loose-decorated";
}, qi = /* @__PURE__ */ new Set(/* @__PURE__ */ "alias.break.case.const.const_assert.continue.continuing.default.diagnostic.discard.else.enable.false.fn.for.if.let.loop.override.requires.return.struct.switch.true.var.while.NULL.Self.abstract.active.alignas.alignof.as.asm.asm_fragment.async.attribute.auto.await.become.cast.catch.class.co_await.co_return.co_yield.coherent.column_major.common.compile.compile_fragment.concept.const_cast.consteval.constexpr.constinit.crate.debugger.decltype.delete.demote.demote_to_helper.do.dynamic_cast.enum.explicit.export.extends.extern.external.fallthrough.filter.final.finally.friend.from.fxgroup.get.goto.groupshared.highp.impl.implements.import.inline.instanceof.interface.layout.lowp.macro.macro_rules.match.mediump.meta.mod.module.move.mut.mutable.namespace.new.nil.noexcept.noinline.nointerpolation.non_coherent.noncoherent.noperspective.null.nullptr.of.operator.package.packoffset.partition.pass.patch.pixelfragment.precise.precision.premerge.priv.protected.pub.public.readonly.ref.regardless.register.reinterpret_cast.require.resource.restrict.self.set.shared.sizeof.smooth.snorm.static.static_assert.static_cast.std.subroutine.super.target.template.this.thread_local.throw.trait.try.type.typedef.typeid.typename.typeof.union.unless.unorm.unsafe.unsized.use.using.varying.virtual.volatile.wgsl.where.with.writeonly.yield.sampler.uniform.storage".split(".")), Ji = /* @__PURE__ */ new Set(/* @__PURE__ */ "function.private.workgroup.uniform.storage.immediate.read.write.read_write.rgba8unorm.rgba8snorm.rgba8uint.rgba8sint.rgba16unorm.rgba16snorm.rgba16uint.rgba16sint.rgba16float.rg8unorm.rg8snorm.rg8uint.rg8sint.rg16unorm.rg16snorm.rg16uint.rg16sint.rg16float.r8unorm.r8snorm.r8uint.r8sint.r16unorm.r16snorm.r16uint.r16sint.r16float.r32uint.r32sint.r32float.rg32uint.rg32sint.rg32float.rgba32uint.rgba32sint.rgba32float.bgra8unorm.rgb10a2unorm.rgb10a2uint.rg11b10ufloat".split(".")), Yi = /* @__PURE__ */ new Set(/* @__PURE__ */ "array.bool.f16.f32.i32.u32.mat2x2.mat2x3.mat2x4.mat3x2.mat3x3.mat3x4.mat4x2.mat4x3.mat4x4.vec2.vec3.vec4.vec2f.vec3f.vec4f.vec2i.vec3i.vec4i.vec2u.vec3u.vec4u.vec2h.vec3h.vec4h.mat2x2f.mat2x3f.mat2x4f.mat3x2f.mat3x3f.mat3x4f.mat4x2f.mat4x3f.mat4x4f.mat2x2h.mat2x3h.mat2x4h.mat3x2h.mat3x3h.mat3x4h.mat4x2h.mat4x3h.mat4x4h.atomic.ptr.sampler_comparison.texture_1d.texture_2d.texture_2d_array.texture_3d.texture_cube.texture_cube_array.texture_multisampled_2d.texture_depth_2d.texture_depth_2d_array.texture_depth_cube.texture_depth_cube_array.texture_depth_multisampled_2d.texture_external.texture_storage_1d.texture_storage_2d.texture_storage_2d_array.texture_storage_3d.bitcast.all.any.select.arrayLength.abs.acos.acosh.asin.asinh.atan.atanh.atan2.ceil.clamp.cos.cosh.countLeadingZeros.countOneBits.countTrailingZeros.cross.degrees.determinant.distance.dot.dot4U8Packed.dot4I8Packed.exp.exp2.extractBits.faceForward.firstLeadingBit.firstTrailingBit.floor.fma.fract.frexp.insertBits.inverseSqrt.ldexp.length.log.log2.max.min.mix.modf.normalize.pow.quantizeToF16.radians.reflect.refract.reverseBits.round.saturate.sign.sin.sinh.smoothstep.sqrt.step.tan.tanh.transpose.trunc.dpdx.dpdxCoarse.dpdxFine.dpdy.dpdyCoarse.dpdyFine.fwidth.fwidthCoarse.fwidthFine.textureDimensions.textureGather.textureGatherCompare.textureLoad.textureNumLayers.textureNumLevels.textureNumSamples.textureSample.textureSampleBias.textureSampleCompare.textureSampleCompareLevel.textureSampleGrad.textureSampleLevel.textureSampleBaseClampToEdge.textureStore.atomicLoad.atomicStore.atomicAdd.atomicSub.atomicMax.atomicMin.atomicAnd.atomicOr.atomicXor.atomicExchange.atomicCompareExchangeWeak.pack4x8snorm.pack4x8unorm.pack4xI8.pack4xU8.pack4xI8Clamp.pack4xU8Clamp.pack2x16snorm.pack2x16unorm.pack2x16float.unpack4x8snorm.unpack4x8unorm.unpack4xI8.unpack4xU8.unpack2x16snorm.unpack2x16unorm.unpack2x16float.storageBarrier.textureBarrier.workgroupBarrier.workgroupUniformLoad.subgroupAdd.subgroupExclusiveAdd.subgroupInclusiveAdd.subgroupAll.subgroupAnd.subgroupAny.subgroupBallot.subgroupBroadcast.subgroupBroadcastFirst.subgroupElect.subgroupMax.subgroupMin.subgroupMul.subgroupExclusiveMul.subgroupInclusiveMul.subgroupOr.subgroupShuffle.subgroupShuffleDown.subgroupShuffleUp.subgroupShuffleXor.subgroupXor.quadBroadcast.quadSwapDiagonal.quadSwapX.quadSwapY".split("."));
/*#__NO_SIDE_EFFECTS__*/
function Xi(e) {
	if (e) {
		let t = e.replaceAll(/\s/g, "_").replaceAll(/[^\w]/g, "");
		return (/* @__PURE__ */ Zi(t)).success ? t : "item";
	}
	return "item";
}
/*#__NO_SIDE_EFFECTS__*/
function Zi(e) {
	return e === "_" || e === "" ? {
		success: !1,
		error: "Identifiers cannot be equal to '' or '_'"
	} : /\s/.test(e) ? {
		success: !1,
		error: "Identifiers cannot contain whitespace."
	} : e.startsWith("__") ? {
		success: !1,
		error: "Identifiers cannot start with double underscores."
	} : /^(([_\p{XID_Start}][\p{XID_Continue}]+)|([\p{XID_Start}]))$/u.test(e) ? { success: !0 } : {
		success: !1,
		error: "Not compliant with WGSL guidelines."
	};
}
/*#__NO_SIDE_EFFECTS__*/
function Qi(e) {
	let t = /* @__PURE__ */ Zi(e);
	return t.success ? qi.has(e) ? {
		success: !1,
		error: "Identifiers cannot start with reserved keywords."
	} : { success: !0 } : t;
}
// node_modules/typegpu/data/struct.js
/*#__NO_SIDE_EFFECTS__*/
function $i(e) {
	if (Object.keys(e).length === 0) throw Error("Cannot create struct schema with no properties.");
	return ea(e, !1);
}
function ea(e, t) {
	Object.keys(e).forEach((e) => {
		let t = /* @__PURE__ */ Qi(e);
		if (!t.success) throw Error(`Invalid property key '${e}'${t.error ? `: ${t.error}` : ""}`);
	});
	let n = (t) => Object.fromEntries(Object.entries(e).map(([e, n]) => [e, mn(n, t?.[e])]));
	return Object.setPrototypeOf(n, ta), n.propTypes = e, Object.defineProperty(n, r, { value: { isAbstruct: t } }), n;
}
var ta = {
	type: "struct",
	$name(e) {
		return v(this, e), this;
	},
	toString() {
		return `struct:${_(this) ?? "<unnamed>"}`;
	},
	get [p]() {
		return {
			argTypes: [this],
			returnType: this
		};
	},
	[f](e, t) {
		if (t.length > 1) throw new D("Struct schemas should always be called with at most 1 argument");
		if (!t[0]) return e.gen.typeInstantiation(this, []);
		let n = cr(e, t[0], this);
		return b(e.resolveSnippet(n).value, this, Tt(n.origin), n.possibleSideEffects);
	}
};
Object.setPrototypeOf(ta, Function.prototype);
// node_modules/typegpu/core/function/ioSchema.js
function na(e, t = {}, n = !1) {
	let r = 0, i = /* @__PURE__ */ new Set([...Object.values(t), ...Object.values(e ?? {}).map(Ct).filter((e) => e !== void 0)]), a = Object.entries(e ?? {}).map(([e, t]) => [e, n ? sa(t) : t]).map(([e, n]) => {
		if (Hi(n) || Ct(n) !== void 0) return [e, n];
		if (t[e] !== void 0) return [e, Bi(t[e], n)];
		for (; i.has(r);) r++;
		return [e, Bi(r++, n)];
	}), o = /* @__PURE__ */ new Map();
	return a.forEach(([e, t]) => {
		let n = Ct(t);
		if (n !== void 0) {
			if (o.has(n)) throw Error(`Location '${n}' is used by multiple keys: '${o.get(n)}', '${e}'.`);
			o.set(n, e);
		}
	}), Object.fromEntries(a);
}
function ra(e, t = {}) {
	let n = [], r = {};
	for (let [t, i] of Object.entries(e)) Hi(i) ? n.push({
		schemaKey: t,
		type: i
	}) : r[t] = i;
	return {
		dataSchema: Object.keys(r).length > 0 ? ea(na(r, t), !1) : void 0,
		positionalArgs: n
	};
}
function ia(e) {
	let t = na(e);
	return {
		dataSchema: void 0,
		positionalArgs: Object.entries(t).map(([e, t]) => ({
			schemaKey: e,
			type: t
		}))
	};
}
function aa(e, t = {}, n = !1) {
	return wt(e) ? We(e) || Hi(e) ? e : Ct(e) === void 0 ? Bi(0, e) : e : ea(na(e, t, n), !1);
}
function oa(e) {
	if (Hi(e) || Ue(e) && e.attribs.some(Ve)) return !1;
	let t = Ue(e) ? e.inner : e;
	return ke(t) || Ae(t);
}
function sa(e) {
	return oa(e) ? Vi("flat", e) : e;
}
function ca(e, t) {
	if (!(e === void 0 || wt(e))) {
		for (let [n, r] of Object.entries(e)) if (oa(r)) throw Error(`Integer value "${n}" in ${t} requires flat interpolation. Wrap its schema in d.interpolate('flat', ...) or d.interpolate('flat, either', ...).`);
	}
}
// node_modules/typegpu/data/autoStruct.js
var la = class e {
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	#o;
	static {
		e.prototype[r] = {}, e.prototype.type = "auto-struct";
	}
	constructor(e, t, n, r = !1) {
		this.#e = e, this.#a = t, this.#t = {}, this.#r = n, this.#o = r, this.#n = /* @__PURE__ */ new Set();
	}
	accessProp(e) {
		let t = this.#e[e] ?? this.#a;
		if (t) return this.provideProp(e, t);
	}
	provideProp(e, t) {
		let n = this.#t[e];
		if (!n) {
			let r = e.replaceAll("$", "");
			if (this.#n.has(r)) throw Error(`Property name '${r}' causes naming clashes. Choose a different name.`);
			let i = /* @__PURE__ */ Qi(r);
			if (!i.success) throw Error(`Invalid property key '${e}'${i.error ? `: ${i.error}` : ""}`);
			this.#n.add(r), n = {
				prop: r,
				type: t
			}, this.#t[e] = n;
		}
		return n;
	}
	get completeStruct() {
		if (!this.#i) {
			this.#i = aa(Object.fromEntries(Object.values(this.#t).map((e) => [e.prop, e.type])), this.#r, this.#o);
			let e = _(this);
			e && v(this.#i, e);
		}
		return this.#i;
	}
	[u](e) {
		return e.resolve(this.completeStruct);
	}
	toString() {
		return `auto-struct:${_(this) ?? "<unnamed>"}`;
	}
}, ua = class {
	[r] = {};
	type = "entry-input-router";
	structArg;
	positionalArgsMap;
	constructor(e, t) {
		this.structArg = e, this.positionalArgsMap = new Map(t.map((e) => [e.schemaKey, e.arg]));
	}
	toString() {
		return "entry-input-router";
	}
	accessProp(e) {
		let t = this.positionalArgsMap.get(e);
		if (t) return t();
		let n = this.structArg?.();
		if (n && g(n.dataType)) return {
			target: n,
			prop: e
		};
	}
}, da = class {
	[r] = !0;
	base;
	components;
	dataType;
	origin;
	constructor(e, t) {
		this.base = e, this.components = fa(t), this.dataType = ma(e, this.components.length), this.origin = this.components.length === 1 ? e.origin : e.origin === "constant" || e.origin === "constant-immutable-def" ? "constant" : "runtime";
	}
	toString() {
		return "swizzle";
	}
	[l]() {
		let e = x(this.base);
		return e ? {
			comptime: !0,
			value: e.value[this.components]
		} : { comptime: !1 };
	}
	[u](e) {
		let t = this[l]();
		return t.comptime ? e.resolveSnippet(b(t.value, this.dataType, this.origin, this.base.possibleSideEffects)) : e.resolveSnippet(b(S`${this.base}.${this.components}`, this.dataType, this.origin, this.base.possibleSideEffects));
	}
};
function fa(e) {
	if (typeof e == "string") {
		if (!ha(e)) throw Error(`The swizzle '${e}' is invalid.`);
		return e;
	}
	{
		let t = "xyzw"[e];
		if (!t) throw Error(`Cannot index vector with '${e}'.`);
		return t;
	}
}
var pa = {
	f: {
		1: M,
		2: N,
		3: I,
		4: z
	},
	h: {
		1: Sr,
		2: si,
		3: li,
		4: di
	},
	i: {
		1: j,
		2: P,
		3: L,
		4: B
	},
	u: {
		1: A,
		2: F,
		3: R,
		4: V
	},
	b: {
		1: k,
		2: ci,
		3: ui,
		4: fi
	}
};
function ma(e, t) {
	let n = e.dataType;
	return E(h(n)), pa[n.type.includes("bool") ? "b" : n.type[4]][t];
}
function ha(e) {
	return e.length >= 1 && e.length <= 4 && /^[xyzw]+$|^[rgba]+$/.test(e);
}
// node_modules/typegpu/core/function/dualImpl.js
var ga = class extends Error {
	constructor(e) {
		super(e), this.name = this.constructor.name;
	}
};
/*#__NO_SIDE_EFFECTS__*/
function W(e) {
	let t = ((...t) => {
		if (typeof e.normalImpl == "string") throw new ga(e.normalImpl);
		return e.normalImpl(...t);
	});
	return e.name && v(t, e.name), t.toString = () => e.name ?? "<unknown>", Object.defineProperty(t, p, { get() {
		return typeof e.signature == "function" ? void 0 : e.signature;
	} }), t[f] = (t, n) => {
		let { argTypes: r, returnType: i } = typeof e.signature == "function" ? e.signature(...n.map((e) => Ie(e.dataType) && e.dataType.implicit ? e.dataType.inner : e.dataType)) : e.signature, a = n.map((n, i) => {
			let a = r[i];
			if (!a) throw Error("Function called with invalid arguments");
			return cr(t, n, a, !e.ignoreImplicitCastWarning);
		});
		if (!e.noComptime && typeof e.normalImpl == "function") {
			let n = a.map((e) => x(e));
			if (n.every((e) => e !== void 0)) {
				t.pushMode(new Ut());
				try {
					return b(e.normalImpl(...n.map((e) => e.value)), i, "constant", e.sideEffects);
				} catch (e) {
					if (!(e instanceof ga)) throw e;
				} finally {
					t.popMode("normal");
				}
			}
		}
		let o = e.sideEffects || n.some((e) => e.possibleSideEffects), s = Er(i);
		return b(e.codegenImpl(t, a, s), s, "runtime", o);
	}, t;
}
// node_modules/typegpu/data/matrix.js
var _a = class {};
function va(e) {
	let t = ur({
		name: e.type,
		schema: () => n,
		normalImpl: (...t) => {
			let n = [];
			for (let e of t) if (we(e)) for (let t of e.columns) for (let e of t) n.push(e);
			else if (typeof e == "number") n.push(e);
			else for (let t = 0; t < e.length; ++t) n.push(e[t]);
			if (n.length !== 0 && n.length !== e.columns * e.rows) throw Error(`'${e.type}' constructor called with invalid number of arguments.`);
			for (let t = n.length; t < e.columns * e.rows; ++t) n.push(0);
			return new e.MatImpl(...n);
		},
		argTypes: (...e) => e.map((e) => h(e) || Oe(e) ? e : M),
		codegenImpl: (e, t) => e.gen.typeInstantiation(n, t)
	}), n = Object.assign(t, {
		[r]: {},
		type: e.type,
		primitive: M,
		identity: Oa[e.columns],
		translation: e.columns === 4 ? ka : void 0,
		scaling: e.columns === 4 ? Aa : void 0,
		rotationX: e.columns === 4 ? ja : void 0,
		rotationY: e.columns === 4 ? Ma : void 0,
		rotationZ: e.columns === 4 ? Na : void 0
	});
	return e.MatImpl.prototype.schema = n, n;
}
var ya = [
	0,
	1,
	2,
	3
], ba = class extends _a {
	[r] = !0;
	columns;
	length = 4;
	constructor(...e) {
		super(), this.columns = [this.makeColumn(e[0], e[1]), this.makeColumn(e[2], e[3])];
	}
	get 0() {
		return this.columns[0].x;
	}
	get 1() {
		return this.columns[0].y;
	}
	get 2() {
		return this.columns[1].x;
	}
	get 3() {
		return this.columns[1].y;
	}
	set 0(e) {
		this.columns[0].x = e;
	}
	set 1(e) {
		this.columns[0].y = e;
	}
	set 2(e) {
		this.columns[1].x = e;
	}
	set 3(e) {
		this.columns[1].y = e;
	}
	*[Symbol.iterator]() {
		yield this[0], yield this[1], yield this[2], yield this[3];
	}
	[u](e) {
		return e.gen.typeInstantiation(Pa, ya.map((e) => Tr(this[e])));
	}
	toString() {
		return `${this.kind}(${ya.map((e) => this[e]).join(", ")})`;
	}
}, xa = class extends ba {
	kind = "mat2x2f";
	makeColumn(e, t) {
		return N(e, t);
	}
}, Sa = [
	0,
	1,
	2,
	4,
	5,
	6,
	8,
	9,
	10
], Ca = class extends _a {
	[r] = !0;
	columns;
	length = 12;
	constructor(...e) {
		super(), this.columns = [
			this.makeColumn(e[0], e[1], e[2]),
			this.makeColumn(e[3], e[4], e[5]),
			this.makeColumn(e[6], e[7], e[8])
		];
	}
	get 0() {
		return this.columns[0].x;
	}
	get 1() {
		return this.columns[0].y;
	}
	get 2() {
		return this.columns[0].z;
	}
	get 3() {
		return 0;
	}
	get 4() {
		return this.columns[1].x;
	}
	get 5() {
		return this.columns[1].y;
	}
	get 6() {
		return this.columns[1].z;
	}
	get 7() {
		return 0;
	}
	get 8() {
		return this.columns[2].x;
	}
	get 9() {
		return this.columns[2].y;
	}
	get 10() {
		return this.columns[2].z;
	}
	get 11() {
		return 0;
	}
	set 0(e) {
		this.columns[0].x = e;
	}
	set 1(e) {
		this.columns[0].y = e;
	}
	set 2(e) {
		this.columns[0].z = e;
	}
	set 3(e) {}
	set 4(e) {
		this.columns[1].x = e;
	}
	set 5(e) {
		this.columns[1].y = e;
	}
	set 6(e) {
		this.columns[1].z = e;
	}
	set 7(e) {}
	set 8(e) {
		this.columns[2].x = e;
	}
	set 9(e) {
		this.columns[2].y = e;
	}
	set 10(e) {
		this.columns[2].z = e;
	}
	set 11(e) {}
	*[Symbol.iterator]() {
		for (let e = 0; e < 12; e++) yield this[e];
	}
	[u](e) {
		return e.gen.typeInstantiation(Fa, Sa.map((e) => Tr(this[e])));
	}
	toString() {
		return `${this.kind}(${Sa.map((e) => this[e]).join(", ")})`;
	}
}, wa = class extends Ca {
	kind = "mat3x3f";
	makeColumn(e, t, n) {
		return I(e, t, n);
	}
}, Ta = Array.from({ length: 16 }, (e, t) => t), Ea = class extends _a {
	[r] = !0;
	columns;
	constructor(...e) {
		super(), this.columns = [
			this.makeColumn(e[0], e[1], e[2], e[3]),
			this.makeColumn(e[4], e[5], e[6], e[7]),
			this.makeColumn(e[8], e[9], e[10], e[11]),
			this.makeColumn(e[12], e[13], e[14], e[15])
		];
	}
	length = 16;
	get 0() {
		return this.columns[0].x;
	}
	get 1() {
		return this.columns[0].y;
	}
	get 2() {
		return this.columns[0].z;
	}
	get 3() {
		return this.columns[0].w;
	}
	get 4() {
		return this.columns[1].x;
	}
	get 5() {
		return this.columns[1].y;
	}
	get 6() {
		return this.columns[1].z;
	}
	get 7() {
		return this.columns[1].w;
	}
	get 8() {
		return this.columns[2].x;
	}
	get 9() {
		return this.columns[2].y;
	}
	get 10() {
		return this.columns[2].z;
	}
	get 11() {
		return this.columns[2].w;
	}
	get 12() {
		return this.columns[3].x;
	}
	get 13() {
		return this.columns[3].y;
	}
	get 14() {
		return this.columns[3].z;
	}
	get 15() {
		return this.columns[3].w;
	}
	set 0(e) {
		this.columns[0].x = e;
	}
	set 1(e) {
		this.columns[0].y = e;
	}
	set 2(e) {
		this.columns[0].z = e;
	}
	set 3(e) {
		this.columns[0].w = e;
	}
	set 4(e) {
		this.columns[1].x = e;
	}
	set 5(e) {
		this.columns[1].y = e;
	}
	set 6(e) {
		this.columns[1].z = e;
	}
	set 7(e) {
		this.columns[1].w = e;
	}
	set 8(e) {
		this.columns[2].x = e;
	}
	set 9(e) {
		this.columns[2].y = e;
	}
	set 10(e) {
		this.columns[2].z = e;
	}
	set 11(e) {
		this.columns[2].w = e;
	}
	set 12(e) {
		this.columns[3].x = e;
	}
	set 13(e) {
		this.columns[3].y = e;
	}
	set 14(e) {
		this.columns[3].z = e;
	}
	set 15(e) {
		this.columns[3].w = e;
	}
	*[Symbol.iterator]() {
		for (let e = 0; e < 16; e++) yield this[e];
	}
	[u](e) {
		return e.gen.typeInstantiation(Ia, Ta.map((e) => Tr(this[e])));
	}
	toString() {
		return `${this.kind}(${Ta.map((e) => this[e]).join(", ")})`;
	}
}, Da = class extends Ea {
	kind = "mat4x4f";
	makeColumn(e, t, n, r) {
		return z(e, t, n, r);
	}
}, Oa = {
	2: hi(() => Pa(1, 0, 0, 1)).$name("identity2"),
	3: hi(() => Fa(1, 0, 0, 0, 1, 0, 0, 0, 1)).$name("identity3"),
	4: hi(() => Ia(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)).$name("identity4")
}, ka = /* @__PURE__ */ W({
	name: "translation4",
	normalImpl: (e) => Ia(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, e.x, e.y, e.z, 1),
	get signature() {
		return {
			argTypes: [I],
			returnType: Ia
		};
	},
	codegenImpl: (e, [t]) => S`mat4x4f(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ${t}.x, ${t}.y, ${t}.z, 1)`,
	sideEffects: !1
}), Aa = /* @__PURE__ */ W({
	name: "scaling4",
	normalImpl: (e) => Ia(e.x, 0, 0, 0, 0, e.y, 0, 0, 0, 0, e.z, 0, 0, 0, 0, 1),
	get signature() {
		return {
			argTypes: [I],
			returnType: Ia
		};
	},
	codegenImpl: (e, [t]) => S`mat4x4f(${t}.x, 0, 0, 0, 0, ${t}.y, 0, 0, 0, 0, ${t}.z, 0, 0, 0, 0, 1)`,
	sideEffects: !1
}), ja = /* @__PURE__ */ W({
	name: "rotationX4",
	normalImpl: (e) => Ia(1, 0, 0, 0, 0, Math.cos(e), Math.sin(e), 0, 0, -Math.sin(e), Math.cos(e), 0, 0, 0, 0, 1),
	get signature() {
		return {
			argTypes: [M],
			returnType: Ia
		};
	},
	codegenImpl: (e, [t]) => S`mat4x4f(1, 0, 0, 0, 0, cos(${t}), sin(${t}), 0, 0, -sin(${t}), cos(${t}), 0, 0, 0, 0, 1)`,
	sideEffects: !1
}), Ma = /* @__PURE__ */ W({
	name: "rotationY4",
	normalImpl: (e) => Ia(Math.cos(e), 0, -Math.sin(e), 0, 0, 1, 0, 0, Math.sin(e), 0, Math.cos(e), 0, 0, 0, 0, 1),
	get signature() {
		return {
			argTypes: [M],
			returnType: Ia
		};
	},
	codegenImpl: (e, [t]) => S`mat4x4f(cos(${t}), 0, -sin(${t}), 0, 0, 1, 0, 0, sin(${t}), 0, cos(${t}), 0, 0, 0, 0, 1)`,
	sideEffects: !1
}), Na = /* @__PURE__ */ W({
	name: "rotationZ4",
	normalImpl: (e) => Ia(Math.cos(e), Math.sin(e), 0, 0, -Math.sin(e), Math.cos(e), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1),
	get signature() {
		return {
			argTypes: [M],
			returnType: Ia
		};
	},
	codegenImpl: (e, [t]) => S`mat4x4f(cos(${t}), sin(${t}), 0, 0, -sin(${t}), cos(${t}), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)`,
	sideEffects: !1
}), Pa = va({
	type: "mat2x2f",
	rows: 2,
	columns: 2,
	MatImpl: xa
}), Fa = va({
	type: "mat3x3f",
	rows: 3,
	columns: 3,
	MatImpl: wa
}), Ia = va({
	type: "mat4x4f",
	rows: 4,
	columns: 4,
	MatImpl: Da
}), La = (e, t, n) => {
	if (e === t) return 0;
	let r = Ra((n - e) / (t - e), 0, 1);
	return r * r * (3 - 2 * r);
}, Ra = (e, t, n) => Math.min(Math.max(t, e), n), za = /* @__PURE__ */ new ArrayBuffer(4), Ba = new Float32Array(za), Va = new Uint32Array(za), Ha = new Int32Array(za);
function Ua(e) {
	return Va[0] = e, Ba[0];
}
function Wa(e) {
	return Va[0] = e, Ha[0];
}
function Ga(e) {
	return Ba[0] = e, Va[0];
}
// node_modules/typegpu/data/vectorOps.js
var Ka = (e) => Math.sqrt(e.x ** 2 + e.y ** 2), qa = (e) => Math.sqrt(e.x ** 2 + e.y ** 2 + e.z ** 2), Ja = (e) => Math.sqrt(e.x ** 2 + e.y ** 2 + e.z ** 2 + e.w ** 2), Ya = (e, t) => e.x * t.x + e.y * t.y, Xa = (e, t) => e.x * t.x + e.y * t.y + e.z * t.z, Za = (e, t) => e.x * t.x + e.y * t.y + e.z * t.z + e.w * t.w, Qa = (e) => (t, n) => F(e(t.x, n.x), e(t.y, n.y)), $a = (e) => (t, n) => R(e(t.x, n.x), e(t.y, n.y), e(t.z, n.z)), eo = (e) => (t, n) => V(e(t.x, n.x), e(t.y, n.y), e(t.z, n.z), e(t.w, n.w)), to = (e) => (t, n) => P(e(t.x, n.x), e(t.y, n.y)), no = (e) => (t, n) => L(e(t.x, n.x), e(t.y, n.y), e(t.z, n.z)), ro = (e) => (t, n) => B(e(t.x, n.x), e(t.y, n.y), e(t.z, n.z), e(t.w, n.w)), io = {
	all: {
		"vec2<bool>": (e) => e.x && e.y,
		"vec3<bool>": (e) => e.x && e.y && e.z,
		"vec4<bool>": (e) => e.x && e.y && e.z && e.w
	},
	length: {
		vec2f: Ka,
		vec2h: Ka,
		vec3f: qa,
		vec3h: qa,
		vec4f: Ja,
		vec4h: Ja
	},
	mulMxM: {
		mat2x2f: (e, t) => {
			let n = e.columns, r = t.columns;
			return Pa(n[0].x * r[0].x + n[1].x * r[0].y, n[0].y * r[0].x + n[1].y * r[0].y, n[0].x * r[1].x + n[1].x * r[1].y, n[0].y * r[1].x + n[1].y * r[1].y);
		},
		mat3x3f: (e, t) => {
			let n = e.columns, r = t.columns;
			return Fa(n[0].x * r[0].x + n[1].x * r[0].y + n[2].x * r[0].z, n[0].y * r[0].x + n[1].y * r[0].y + n[2].y * r[0].z, n[0].z * r[0].x + n[1].z * r[0].y + n[2].z * r[0].z, n[0].x * r[1].x + n[1].x * r[1].y + n[2].x * r[1].z, n[0].y * r[1].x + n[1].y * r[1].y + n[2].y * r[1].z, n[0].z * r[1].x + n[1].z * r[1].y + n[2].z * r[1].z, n[0].x * r[2].x + n[1].x * r[2].y + n[2].x * r[2].z, n[0].y * r[2].x + n[1].y * r[2].y + n[2].y * r[2].z, n[0].z * r[2].x + n[1].z * r[2].y + n[2].z * r[2].z);
		},
		mat4x4f: (e, t) => {
			let n = e.columns, r = t.columns;
			return Ia(n[0].x * r[0].x + n[1].x * r[0].y + n[2].x * r[0].z + n[3].x * r[0].w, n[0].y * r[0].x + n[1].y * r[0].y + n[2].y * r[0].z + n[3].y * r[0].w, n[0].z * r[0].x + n[1].z * r[0].y + n[2].z * r[0].z + n[3].z * r[0].w, n[0].w * r[0].x + n[1].w * r[0].y + n[2].w * r[0].z + n[3].w * r[0].w, n[0].x * r[1].x + n[1].x * r[1].y + n[2].x * r[1].z + n[3].x * r[1].w, n[0].y * r[1].x + n[1].y * r[1].y + n[2].y * r[1].z + n[3].y * r[1].w, n[0].z * r[1].x + n[1].z * r[1].y + n[2].z * r[1].z + n[3].z * r[1].w, n[0].w * r[1].x + n[1].w * r[1].y + n[2].w * r[1].z + n[3].w * r[1].w, n[0].x * r[2].x + n[1].x * r[2].y + n[2].x * r[2].z + n[3].x * r[2].w, n[0].y * r[2].x + n[1].y * r[2].y + n[2].y * r[2].z + n[3].y * r[2].w, n[0].z * r[2].x + n[1].z * r[2].y + n[2].z * r[2].z + n[3].z * r[2].w, n[0].w * r[2].x + n[1].w * r[2].y + n[2].w * r[2].z + n[3].w * r[2].w, n[0].x * r[3].x + n[1].x * r[3].y + n[2].x * r[3].z + n[3].x * r[3].w, n[0].y * r[3].x + n[1].y * r[3].y + n[2].y * r[3].z + n[3].y * r[3].w, n[0].z * r[3].x + n[1].z * r[3].y + n[2].z * r[3].z + n[3].z * r[3].w, n[0].w * r[3].x + n[1].w * r[3].y + n[2].w * r[3].z + n[3].w * r[3].w);
		}
	},
	mulMxV: {
		mat2x2f: (e, t) => {
			let n = e.columns;
			return N(n[0].x * t.x + n[1].x * t.y, n[0].y * t.x + n[1].y * t.y);
		},
		mat3x3f: (e, t) => {
			let n = e.columns;
			return I(n[0].x * t.x + n[1].x * t.y + n[2].x * t.z, n[0].y * t.x + n[1].y * t.y + n[2].y * t.z, n[0].z * t.x + n[1].z * t.y + n[2].z * t.z);
		},
		mat4x4f: (e, t) => {
			let n = e.columns;
			return z(n[0].x * t.x + n[1].x * t.y + n[2].x * t.z + n[3].x * t.w, n[0].y * t.x + n[1].y * t.y + n[2].y * t.z + n[3].y * t.w, n[0].z * t.x + n[1].z * t.y + n[2].z * t.z + n[3].z * t.w, n[0].w * t.x + n[1].w * t.y + n[2].w * t.z + n[3].w * t.w);
		}
	},
	mulVxM: {
		mat2x2f: (e, t) => {
			let n = t.columns;
			return N(e.x * n[0].x + e.y * n[0].y, e.x * n[1].x + e.y * n[1].y);
		},
		mat3x3f: (e, t) => {
			let n = t.columns;
			return I(e.x * n[0].x + e.y * n[0].y + e.z * n[0].z, e.x * n[1].x + e.y * n[1].y + e.z * n[1].z, e.x * n[2].x + e.y * n[2].y + e.z * n[2].z);
		},
		mat4x4f: (e, t) => {
			let n = t.columns;
			return z(e.x * n[0].x + e.y * n[0].y + e.z * n[0].z + e.w * n[0].w, e.x * n[1].x + e.y * n[1].y + e.z * n[1].z + e.w * n[1].w, e.x * n[2].x + e.y * n[2].y + e.z * n[2].z + e.w * n[2].w, e.x * n[3].x + e.y * n[3].y + e.z * n[3].z + e.w * n[3].w);
		}
	},
	dot: {
		vec2f: Ya,
		vec2h: Ya,
		vec2i: Ya,
		vec2u: Ya,
		vec3f: Xa,
		vec3h: Xa,
		vec3i: Xa,
		vec3u: Xa,
		vec4f: Za,
		vec4h: Za,
		vec4i: Za,
		vec4u: Za
	},
	cross: {
		vec3f: (e, t) => I(e.y * t.z - e.z * t.y, e.z * t.x - e.x * t.z, e.x * t.y - e.y * t.x),
		vec3h: (e, t) => li(e.y * t.z - e.z * t.y, e.z * t.x - e.x * t.z, e.x * t.y - e.y * t.x)
	},
	bitShiftLeft: {
		vec2i: to((e, t) => e << t),
		vec2u: Qa((e, t) => e << t),
		vec3i: no((e, t) => e << t),
		vec3u: $a((e, t) => e << t),
		vec4i: ro((e, t) => e << t),
		vec4u: eo((e, t) => e << t)
	},
	bitShiftRight: {
		vec2i: to((e, t) => e >> t),
		vec2u: Qa((e, t) => e >>> t),
		vec3i: no((e, t) => e >> t),
		vec3u: $a((e, t) => e >>> t),
		vec4i: ro((e, t) => e >> t),
		vec4u: eo((e, t) => e >>> t)
	},
	bitcastU32toF32: {
		vec2u: (e) => N(Ua(e.x), Ua(e.y)),
		vec3u: (e) => I(Ua(e.x), Ua(e.y), Ua(e.z)),
		vec4u: (e) => z(Ua(e.x), Ua(e.y), Ua(e.z), Ua(e.w))
	},
	bitcastU32toI32: {
		vec2u: (e) => P(Wa(e.x), Wa(e.y)),
		vec3u: (e) => L(Wa(e.x), Wa(e.y), Wa(e.z)),
		vec4u: (e) => B(Wa(e.x), Wa(e.y), Wa(e.z), Wa(e.w))
	},
	bitcastF32toU32: {
		vec2f: (e) => F(Ga(e.x), Ga(e.y)),
		vec3f: (e) => R(Ga(e.x), Ga(e.y), Ga(e.z)),
		vec4f: (e) => V(Ga(e.x), Ga(e.y), Ga(e.z), Ga(e.w))
	}
}, ao = {
	vec2f: ci,
	vec2h: ci,
	vec2i: ci,
	vec2u: ci,
	"vec2<bool>": ci,
	vec3f: ui,
	vec3h: ui,
	vec3i: ui,
	vec3u: ui,
	"vec3<bool>": ui,
	vec4f: fi,
	vec4h: fi,
	vec4i: fi,
	vec4u: fi,
	"vec4<bool>": fi
}, oo = {
	...pi,
	mat2x2f: Pa,
	mat3x3f: Fa,
	mat4x4f: Ia
};
function so(e, t) {
	let n = e === "boolean" ? ao : oo;
	if (t in n) return n[t];
	throw Error(`No corresponding vector/matrix type for '${t}' kind in '${e}' mode.`);
}
function co(e) {
	return e.kind.startsWith("vec") ? e : e.columns.flat();
}
function lo(e, t, n) {
	let r = t.map(fo);
	if (r.every((e) => e === "boolean" || e === "number")) return e(...t);
	let i = r[0];
	E(i, "Expected kind of the first argument to be present.");
	let a = so(n, i), o = t.map(co), s = o[0]?.length;
	return E(s !== void 0, "Expected constructor to have at least one argument."), a(...Array.from({ length: s }, (t, n) => e(...o.map((e) => e[n]))));
}
function G(e, t) {
	return lo(e, t, "first");
}
function uo(e, t) {
	return lo(e, t, "boolean");
}
function fo(e) {
	return typeof e == "number" ? "number" : typeof e == "boolean" ? "boolean" : e.kind;
}
var po = /* @__PURE__ */ new Set([
	"number",
	"vec2i",
	"vec3i",
	"vec4i"
]), mo = /* @__PURE__ */ new Set([
	"number",
	"vec2u",
	"vec3u",
	"vec4u"
]), ho = /* @__PURE__ */ new Set([
	"number",
	"vec2f",
	"vec3f",
	"vec4f"
]), go = /* @__PURE__ */ new Set([
	"number",
	"vec2h",
	"vec3h",
	"vec4h"
]), _o = /* @__PURE__ */ new Set([
	"mat2x2f",
	"mat3x3f",
	"mat4x4f"
]), vo = /* @__PURE__ */ new Set([
	"boolean",
	"vec2<bool>",
	"vec3<bool>",
	"vec4<bool>"
]), K = /* @__PURE__ */ new Set([...ho, ...go]), yo = /* @__PURE__ */ new Set([
	...po,
	...ho,
	...go
]), bo = /* @__PURE__ */ new Set([...yo, ...mo]), xo = /* @__PURE__ */ new Set([...bo, ...vo]), So = /* @__PURE__ */ new Set([...bo, ..._o]);
function q(e, t, n = !1) {
	if (!ye(e) && Array.isArray(e)) {
		e.forEach((e) => q(e, t, n));
		return;
	}
	let r = fo(e);
	if (!t.has(r)) throw new D(`Unsupported signature. Expected one of '${[...t].join(", ")}', got '${r}'.`);
	if (n && (r === "number" || r === "boolean")) throw new D(`Unsupported signature. Expected kind to not be scalar, got '${r}'.`);
}
function Co(...e) {
	let t = new Set(e.map(fo));
	if (t.size !== 1) throw new D(`Unsupported signature. Expected the following kinds to be equal: '${[...t].join(", ")}'.`);
}
function wo(e) {
	let [t, n] = e;
	return typeof t == "number" && ye(n) ? [(0, oo[n.kind])(t), n] : ye(t) && typeof n == "number" ? [t, (0, oo[t.kind])(n)] : [t, n];
}
// node_modules/typegpu/std/operators.js
var To = (e) => "primitive" in e ? e.primitive : e, Eo = (e) => (t, n) => {
	let { restrict: r } = e ?? {}, i = (e) => {
		throw r ? new Hn([t, n], r) : Error(`Cannot apply operator to ${t.type} and ${n.type}: ${e}`);
	};
	if (e?.noMat && (Oe(t) || Oe(n))) return i("matrices not supported");
	let a = h(t) || Oe(t), o = h(n) || Oe(n);
	if (!a && !o) {
		let e = ar([t, n], r);
		return e ? {
			argTypes: e,
			returnType: e[0]
		} : i("incompatible scalar types");
	}
	if (a && o) return e?.matVecProduct && h(t) !== h(n) ? {
		argTypes: [t, n],
		returnType: h(t) ? t : n
	} : t.type === n.type ? {
		argTypes: [t, n],
		returnType: t
	} : i("operands must have the same type");
	let [s, c] = a ? [n, t] : [t, n], l = ar([s], [To(c)]);
	return l ? {
		argTypes: a ? [t, l[0]] : [l[0], n],
		returnType: c
	} : i(`scalar not convertible to ${To(c).type}`);
}, Do = Eo(), Oo = Eo({ matVecProduct: !0 }), ko = Eo({
	noMat: !0,
	restrict: [
		M,
		Sr,
		wr
	]
});
function Ao(e, t) {
	if (q([e, t], So), we(e) !== we(t)) throw new D("There is no matrix/non-matrix addition or subtraction in WGSL.");
	return typeof e == "number" == (typeof t == "number") && Co(e, t), G((e, t) => e + t, wo([e, t]));
}
var jo = /* @__PURE__ */ W({
	name: "add",
	signature: Do,
	normalImpl: Ao,
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "+", n),
	sideEffects: !1
});
function Mo(e, t) {
	return Ao(e, Po(-1, t));
}
var No = /* @__PURE__ */ W({
	name: "sub",
	signature: Do,
	normalImpl: Mo,
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "-", n),
	sideEffects: !1
});
function Po(e, t) {
	if (q([e, t], So), typeof e == "number" && typeof t == "number") return e * t;
	if (typeof e == "number" && (ye(t) || we(t))) return G((t) => e * t, [t]);
	if ((ye(e) || we(e)) && typeof t == "number") return G((e) => e * t, [e]);
	if (ye(e) && ye(t)) return Co(e, t), G((e, t) => e * t, [e, t]);
	if (je(e) && we(t)) {
		if (e.length !== t.columns.length) throw new D(`Unsupported signature. Kind '${fo(e)}' cannot be multiplied by '${fo(t)}'.`);
		return io.mulVxM[t.kind](e, t);
	}
	if (we(e) && je(t)) {
		if (e.columns.length !== t.length) throw new D(`Unsupported signature. Kind '${fo(e)}' cannot be multiplied by '${fo(t)}'.`);
		return io.mulMxV[e.kind](e, t);
	}
	if (we(e) && we(t)) return Co(e, t), io.mulMxM[e.kind](e, t);
	throw new D(`Unsupported signature. Kind '${fo(e)}' cannot be multiplied by '${fo(t)}'.`);
}
var Fo = /* @__PURE__ */ W({
	name: "mul",
	signature: Oo,
	normalImpl: Po,
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "*", n),
	sideEffects: !1
});
function Io(e, t) {
	q([e, t], bo);
	let n = wo([e, t]);
	return Co(...n), G((e, t) => e / t, n);
}
var Lo = /* @__PURE__ */ W({
	name: "div",
	signature: ko,
	normalImpl: Io,
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "/", n),
	ignoreImplicitCastWarning: !0,
	sideEffects: !1
}), Ro = /* @__PURE__ */ W({
	name: "mod",
	signature: ko,
	normalImpl: ((e, t) => {
		q([e, t], bo);
		let n = wo([e, t]);
		return Co(...n), G((e, t) => e % t, n);
	}),
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "%", n),
	sideEffects: !1
});
function zo(e) {
	return q(e, yo), G((e) => -e, [e]);
}
var Bo = /* @__PURE__ */ W({
	name: "neg",
	signature: (e) => {
		if (To(e) === A) throw new D(`Unsupported signature. Unary operator - cannot be applied to argument of kind '${e.type}'.`);
		return {
			argTypes: [e],
			returnType: e
		};
	},
	normalImpl: zo,
	codegenImpl: (e, [t]) => S`-(${t})`,
	sideEffects: !1
}), Vo = {
	vec2i: F,
	vec2u: F,
	vec3i: R,
	vec3u: R,
	vec4i: V,
	vec4u: V
}, Ho = (e, t) => {
	let n = ar([e], [
		P,
		L,
		B,
		F,
		R,
		V
	])?.[0];
	if (!n || !h(n)) throw new Hn([e], [
		P,
		L,
		B,
		F,
		R,
		V
	]);
	let r = n.componentCount, i = r === 2 ? F : r === 3 ? R : V, a = ar([t], [A, i])?.[0];
	if (!a) throw new Hn([t], [A, i]);
	return {
		argTypes: [n, a],
		returnType: n
	};
};
function Uo(e, t) {
	if (Me(e) && Ne(t) && e.length == t.length) return io.bitShiftLeft[e.kind](e, t);
	if (Me(e) && typeof t == "number") {
		let n = Vo[e.kind](t);
		return io.bitShiftLeft[e.kind](e, n);
	}
	throw Error("'bitShiftLeft' called with invalid arguments, expected: left-hand side to be an integer vector, right-hand side to be a number or unsigned integer vector of the same arity as the left-hand side.");
}
var Wo = /* @__PURE__ */ W({
	name: "bitShiftLeft",
	signature: Ho,
	normalImpl: Uo,
	codegenImpl: (e, [t, n]) => {
		if (h(t.dataType) && !h(n.dataType)) {
			let r = t.dataType.componentCount, i = r === 2 ? F : r === 3 ? R : V;
			return e.gen.emitBinaryOp(t, "<<", e.gen.typeInstantiation(i, [n]));
		}
		return e.gen.emitBinaryOp(t, "<<", n);
	},
	sideEffects: !1
});
function Go(e, t) {
	if (Me(e) && Ne(t) && e.length == t.length) return io.bitShiftRight[e.kind](e, t);
	if (Me(e) && typeof t == "number") {
		let n = Vo[e.kind](t);
		return io.bitShiftRight[e.kind](e, n);
	}
	throw Error("'bitShiftRight' called with invalid arguments, expected: left-hand side to be an integer vector, right-hand side to be a number or unsigned integer vector of the same arity as the left-hand side.");
}
// node_modules/typegpu/tgsl/infixDispatch.js
var Ko = {
	add: jo,
	sub: No,
	mul: Fo,
	div: Lo,
	mod: Ro,
	bitShiftLeft: Wo,
	bitShiftRight: /* @__PURE__ */ W({
		name: "bitShiftRight",
		signature: Ho,
		normalImpl: Go,
		codegenImpl: (e, [t, n]) => {
			if (h(t.dataType) && !h(n.dataType)) {
				let r = t.dataType.componentCount, i = r === 2 ? F : r === 3 ? R : V;
				return e.gen.emitBinaryOp(t, ">>", e.gen.typeInstantiation(i, [n]));
			}
			return e.gen.emitBinaryOp(t, ">>", n);
		},
		sideEffects: !1
	})
}, qo = class {
	lhs;
	operator;
	constructor(e, t) {
		this.lhs = e, this.operator = t;
	}
	[l]() {
		let e = jt(this.lhs) ? x(this.lhs) : { value: this.lhs };
		if (!e) return { comptime: !1 };
		let t = e.value, n = this.operator;
		return {
			comptime: !0,
			value: (e) => n(t, e)
		};
	}
};
function Jo(e) {
	return e instanceof qo;
}
function Yo(e, t, n) {
	let r = Ko[t];
	Object.defineProperty(e.prototype, n, { value: r });
	function i(e) {
		return r(this, e);
	}
	Object.defineProperty(e.prototype, t, { get() {
		return dn() ? new qo(this, r) : i;
	} });
}
// node_modules/typegpu/tgsl/accessProp.js
var Xo = [
	"vec2f",
	"vec3f",
	"vec4f",
	"vec2h",
	"vec3h",
	"vec4h",
	"vec2i",
	"vec3i",
	"vec4i",
	"vec2u",
	"vec3u",
	"vec4u",
	"mat2x2f",
	"mat3x3f",
	"mat4x4f"
];
function Zo(e, t) {
	if (Xo.includes(e.dataType.type) && t in Ko) return b(new qo(e, Ko[t]), y, e.origin, e.possibleSideEffects);
	if (Fe(e.dataType) && t === "length") return e.dataType.elementCount === 0 ? b(S`arrayLength(&${e})`, A, "runtime", e.possibleSideEffects) : Tr(e.dataType.elementCount);
	if (Oe(e.dataType) && t === "columns") return b(new pn(e), y, e.origin, e.possibleSideEffects);
	if (g(e.dataType) || yt(e.dataType)) return Gn(e, t);
	if (e.dataType instanceof la) {
		let n = e.dataType.accessProp(t);
		return n ? b(S`${e}.${n.prop}`, n.type, "argument", e.possibleSideEffects) : void 0;
	}
	if (e.dataType instanceof ua) {
		let n = e.dataType.accessProp(t);
		return jt(n) ? n : n ? Zo(n.target, n.prop) : void 0;
	}
	if (Ie(e.dataType)) {
		let n = zr(e);
		return t === "$" ? n : Zo(n, t);
	}
	if (h(e.dataType) && t === "kind") return b(e.dataType.type, y, "constant", !1);
	if (h(e.dataType) && ha(t)) {
		let n = new da(e, t);
		return b(n, n.dataType, n.origin, e.possibleSideEffects);
	}
	let n = x(e);
	if (n) {
		let e = n.value[t];
		return ot(e) && _(e) === void 0 && v(e, t), Or(e);
	}
}
// node_modules/typegpu/tgsl/accessIndex.js
var Qo = {
	mat2x2f: N,
	mat3x3f: I,
	mat4x4f: z
};
function $o(e, t) {
	return e === "constant-immutable-def" ? t === "constant" || t === "constant-immutable-def" ? "constant-immutable-def" : "runtime-immutable-def" : e === "constant" ? t === "constant" || t === "constant-immutable-def" ? "constant" : "runtime" : e;
}
function es(e, t) {
	let n = typeof t == "number" ? Or(t) : t, r = x(n), i = e.possibleSideEffects || n.possibleSideEffects;
	if (Fe(e.dataType) || vt(e.dataType)) {
		let t = e.dataType.elementType;
		if (e.value instanceof kr && r) return e.value.elements[r.value];
		let a = $o(e.origin, n.origin), o = r && x(e);
		return b(o && r ? o.value[r.value] : S`${e}[${n}]`, t, a, i);
	}
	if (h(e.dataType)) {
		let t = r?.value;
		if (typeof t == "number" || typeof t == "string") {
			let n = new da(e, t);
			return b(n, n.dataType, n.origin, i);
		}
		return b(S`${e}[${n}]`, e.dataType.primitive, $o(e.origin, n.origin), i);
	}
	if (Ie(e.dataType)) return es(zr(e), n);
	if (e.value instanceof pn) {
		let t = Qo[e.value.matrix.dataType.type];
		return b(S`${e.value.matrix}[${n}]`, t, $o(e.origin, n.origin), i);
	}
	if (e.dataType.type in Qo) throw Error("The only way of accessing matrix elements in TypeGPU functions is through the 'columns' property.");
	let a = r && x(e);
	if (a && r) return Or(a.value[r.value]);
	if (typeof r?.value == "string") return Zo(e, r.value);
}
// node_modules/typegpu/core/valueProxyUtils.js
var ts = { get(e, t) {
	if (t in e) return Reflect.get(e, t);
	if (t === "toString" || t === Symbol.toStringTag || t === Symbol.toPrimitive) return () => e.toString();
	if (typeof t == "symbol") return;
	let n = Kt(e), i = Number(t);
	if (!Number.isNaN(i)) {
		let a = es(n, i);
		return a ? new Proxy({
			[r]: !0,
			[u]: (e) => e.resolveSnippet(a),
			[c]: a,
			[l]: qt,
			toString: () => `${String(e)}[${t}]`
		}, ts) : void 0;
	}
	let a = Zo(n, String(t));
	if (a) return new Proxy({
		[r]: !0,
		[u]: (e) => e.resolveSnippet(a),
		[c]: a,
		[l]: qt,
		toString: () => `${String(e)}.${t}`
	}, ts);
} };
function ns(e) {
	let t = e;
	for (;;) {
		let e = Lt(t);
		if (!e) break;
		t = e;
	}
	return t;
}
// node_modules/typegpu/tgsl/makeDereferenceable.js
function rs(e, t) {
	return Object.defineProperty(e, a, { get() {
		if ("get" in t.codegenMode) return t.codegenMode.get.apply(this);
		let e = this;
		return new Proxy({
			[r]: !0,
			get [c]() {
				if (!("getBaseSnippet" in t.codegenMode)) throw Error("Expected 'getBaseSnippet' to be defined.");
				return t.codegenMode.getBaseSnippet.apply(e, [this]);
			},
			[l]: qt,
			[u]: (t) => t.resolve(e),
			toString: () => `${e.toString()}.$`
		}, ts);
	} }), Object.defineProperty(e, "$", {
		get() {
			let e = un();
			return e.type === "codegen" ? this[a] : e.type === "simulate" ? t.simulateMode?.get ? t.simulateMode.get.apply(this, [e]) : t.normalMode.get.apply(this) : e.type === "normal" ? t.normalMode.get.apply(this) : Wn(e, "makeDereferenceable.ts#$ (get)");
		},
		set(e) {
			let n = un();
			if (n.type === "normal") {
				if (!t.normalMode.set) throw Error(`'${this.toString()}' cannot be set in normal mode`);
				t.normalMode.set.apply(this, [e]);
			} else if (n.type === "simulate") {
				if (t.simulateMode?.set) t.simulateMode.set.apply(this, [n, e]);
				else if (t.normalMode.set) t.normalMode.set.apply(this, [e]);
				else throw Error(`'${this.toString()}' cannot be set in simulate mode`);
			} else {
				if (n.type === "codegen") throw Error("Unreachable makeDerefenceable.ts#$ (set)");
				return Wn(n, "makeDereferenceable.ts#$ (set)");
			}
		}
	}), e;
}
// node_modules/typegpu/tgsl/makeResolvable.js
function is(e, t) {
	return m(e) || Object.defineProperty(e, r, {
		value: !0,
		writable: !0
	}), Object.defineProperty(e, "toString", { value() {
		return t.asString.apply(this);
	} }), Object.defineProperty(e, u, { value(e) {
		return t.resolve.apply(this, [e]);
	} }), e;
}
// node_modules/typegpu/core/constant/tgpuConstant.js
function as(e, t) {
	if (!wt(e)) {
		if (!Array.isArray(t)) throw Error(`Expected an array value for a partially-applied array schema, but received: ${typeof t}.`);
		return new ss(e(t.length), t);
	}
	return new ss(e, t);
}
function os(e) {
	let t = Reflect.ownKeys(e);
	for (let n of t) {
		let t = e[n];
		(t && typeof t == "object" || typeof t == "function") && os(t);
	}
	return Object.freeze(e);
}
var ss = class e {
	[i];
	static {
		e.prototype[r] = {}, e.prototype.resourceType = "const", rs(is(e.prototype, {
			asString() {
				return `const:${_(this) ?? "<unnamed>"}`;
			},
			resolve(e) {
				let t = e.makeUniqueIdentifier(_(this), "global");
				return e.gen.declareGlobalConst({
					id: t,
					dataType: this.dataType,
					init: b(this[i].value, this.dataType, "constant")
				});
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, this.dataType, "constant-immutable-def", !1);
			} },
			normalMode: { get() {
				return this[i].value;
			} }
		});
	}
	constructor(e, t) {
		this[i] = {
			type: "const",
			dataType: e,
			value: t && typeof t == "object" ? os(t) : t,
			label: void 0
		};
	}
	get dataType() {
		return this[i].dataType;
	}
	$name(e) {
		return v(this, e), this;
	}
};
// node_modules/typegpu/data/texture.js
function cs(e) {
	if ("multisampled" in e) {
		if (e.multisampled) {
			if (e.dimension === "2d") return gs(e.sampleType);
			throw Error(`Multisampled textures only support '2d' dimension, got '${e.dimension}'`);
		}
		switch (e.dimension) {
			case "1d": return ms(e.sampleType);
			case "2d": return hs(e.sampleType);
			case "2d-array": return _s(e.sampleType);
			case "3d": return bs(e.sampleType);
			case "cube": return vs(e.sampleType);
			case "cube-array": return ys(e.sampleType);
			default: throw Error(`Unsupported texture dimension: '${e.dimension}'`);
		}
	}
	if (!("access" in e)) throw Error("Descriptor is neither a sampled nor a storage texture");
	switch (e.dimension) {
		case "1d": return xs(e.format, e.access);
		case "2d": return Ss(e.format, e.access);
		case "2d-array": return Cs(e.format, e.access);
		case "3d": return ws(e.format, e.access);
		default: throw Error(`Unsupported storage texture dimension: '${e.dimension}'`);
	}
}
function ls(e, t) {
	let n = e.startsWith("texture_depth") ? [
		"depth",
		"float",
		"unfilterable-float"
	] : t.sampleType.type === "i32" ? ["sint"] : t.sampleType.type === "u32" ? ["uint"] : ["float", "unfilterable-float"];
	return {
		[r]: {},
		[ee]: void 0,
		type: e,
		bindingSampleType: n,
		...t
	};
}
function us(e, t) {
	return {
		[r]: {},
		[ee]: void 0,
		type: e,
		...t
	};
}
var ds = /* @__PURE__ */ new Map(), fs = {
	"write-only": "write",
	"read-only": "read",
	"read-write": "read_write"
};
function ps(e, t) {
	let n = ds.get(e);
	return n || (n = t(), ds.set(e, n)), n;
}
function ms(e) {
	let t = e || M;
	return ps(`texture_1d<${t.type}>`, () => ls("texture_1d", {
		dimension: "1d",
		sampleType: t,
		multisampled: !1
	}));
}
function hs(e) {
	let t = e || M;
	return ps(`texture_2d<${t.type}>`, () => ls("texture_2d", {
		dimension: "2d",
		sampleType: t,
		multisampled: !1
	}));
}
function gs(e) {
	let t = e || M;
	return ps(`texture_multisampled_2d<${t.type}>`, () => ls("texture_multisampled_2d", {
		dimension: "2d",
		sampleType: t,
		multisampled: !0
	}));
}
function _s(e) {
	let t = e || M;
	return ps(`texture_2d_array<${t.type}>`, () => ls("texture_2d_array", {
		dimension: "2d-array",
		sampleType: t,
		multisampled: !1
	}));
}
function vs(e) {
	let t = e || M;
	return ps(`texture_cube<${t.type}>`, () => ls("texture_cube", {
		dimension: "cube",
		sampleType: t,
		multisampled: !1
	}));
}
function ys(e) {
	let t = e || M;
	return ps(`texture_cube_array<${t.type}>`, () => ls("texture_cube_array", {
		dimension: "cube-array",
		sampleType: t,
		multisampled: !1
	}));
}
function bs(e) {
	let t = e || M;
	return ps(`texture_3d<${t.type}>`, () => ls("texture_3d", {
		dimension: "3d",
		sampleType: t,
		multisampled: !1
	}));
}
function xs(e, t) {
	let n = t || "write-only";
	return ps(`texture_storage_1d<${e}, ${fs[n]}>`, () => us("texture_storage_1d", {
		dimension: "1d",
		format: e,
		access: n
	}));
}
function Ss(e, t) {
	let n = t || "write-only";
	return ps(`texture_storage_2d<${e}, ${fs[n]}>`, () => us("texture_storage_2d", {
		dimension: "2d",
		format: e,
		access: n
	}));
}
function Cs(e, t) {
	let n = t || "write-only";
	return ps(`texture_storage_2d_array<${e}, ${fs[n]}>`, () => us("texture_storage_2d_array", {
		dimension: "2d-array",
		format: e,
		access: n
	}));
}
function ws(e, t) {
	let n = t || "write-only";
	return ps(`texture_storage_3d<${e}, ${fs[n]}>`, () => us("texture_storage_3d", {
		dimension: "3d",
		format: e,
		access: n
	}));
}
function Ts() {
	return ps("texture_external", () => ({
		[r]: {},
		[ee]: void 0,
		type: "texture_external",
		dimension: "2d"
	}));
}
function Es(e) {
	return !!e[r] && typeof e.multisampled == "boolean";
}
function Ds(e) {
	return !!e[r] && typeof e.format == "string" && typeof e.access == "string";
}
function Os(e) {
	return !!e[r] && e.type === "texture_external";
}
hi((e, t) => As(e, t, !0)).$name("schemasEqualStructurally");
var ks = hi((e, t) => As(e, t, !1)).$name("schemasEqualNominally");
function As(e, t, n) {
	if (e === t) return !0;
	if (e.type !== t.type) return !1;
	if (g(e) && g(t) || yt(e) && yt(t)) {
		if (!n) return !1;
		let r = e.propTypes, i = t.propTypes, a = Object.keys(r), o = Object.keys(i);
		if (a.length !== o.length) return !1;
		for (let e = 0; e < a.length; e++) {
			let t = a[e], s = o[e];
			if (t !== s || !t || !s || !As(r[t], i[s], n)) return !1;
		}
		return !0;
	}
	if (Fe(e) && Fe(t) || vt(e) && vt(t)) return e.elementCount === t.elementCount && As(e.elementType, t.elementType, n);
	if (Ie(e) && Ie(t)) return e.addressSpace === t.addressSpace && e.access === t.access && e.implicit === t.implicit && As(e.inner, t.inner, n);
	if (Le(e) && Le(t)) return As(e.inner, t.inner, n);
	if (Es(e) && Es(t)) return As(e.sampleType, t.sampleType, n);
	if (Ds(e) && Ds(t)) return e.format === t.format && e.access === t.access;
	if (Ue(e) && Ue(t) || bt(e) && bt(t)) {
		if (!As(e.inner, t.inner, n)) return !1;
		let r = e.attribs, i = t.attribs;
		if (r.length !== i.length) return !1;
		for (let e of r) {
			let t = i.find((t) => t.type === e.type);
			if (!t) return !1;
			let n = e.params ?? [], r = t.params ?? [];
			if (n.length !== r.length || n.some((e, t) => e !== r[t])) return !1;
		}
		return !0;
	}
	return !0;
}
// node_modules/typegpu/core/resolve/externals.js
function js(e) {
	return Zt(e) || _t(e) || dt(e);
}
function Ms(e) {
	let t = e.pluginProvided ?? e.userProvided ?? {};
	if (e.args === void 0 && e.out === void 0) return t;
	let n = Object.defineProperties({}, Object.getOwnPropertyDescriptors(t));
	for (let t of [e.args, e.out].filter((e) => e !== void 0)) for (let [e, r] of Object.entries(t)) {
		if (e in n && n[e] !== r) throw Error(`Key '${e}' appears in externals despite already being used for argument/return type. Please rename this external.`);
		n[e] = r;
	}
	return n;
}
function Ns(e, t, n) {
	let r = [...e.matchAll(/:\s*(?<arg>.*?)\s*[,)]/g)].map((e) => e?.[1]), i = Object.fromEntries(t.flatMap((e, t) => {
		let n = r?.[t];
		return g(e) && n !== void 0 ? [[n, e]] : [];
	}));
	n.setExternals("args", i);
}
function Ps(e, t, n) {
	let r = e.match(/->\s(?<output>[\w\d_]+)\s{/), i = r ? r[1]?.trim() : void 0;
	g(t) && i && !/\s/g.test(i) && n.setExternals("out", { [i]: t });
}
var Fs = /([$_\p{XID_Start}][$\p{XID_Continue}]*)/u, Is = RegExp(`(${Fs.source})(\\.${Fs.source})*`, "ug"), Ls = RegExp(`(?<![\\p{XID_Continue}\\$.])${Is.source}(?![\\p{XID_Continue}\\$])`, "ug");
function Rs(e, t, n) {
	let r = Object.keys(t);
	if (r.length === 0) return n;
	let i = r.find((e) => e.includes("."));
	if (i) throw Error(`External key '${i}' contains invalid character '.'`);
	return n.replaceAll(Ls, (n) => {
		let r = n.split(".");
		if (!Object.hasOwn(t, r.at(0))) return n;
		let i = t, a = "";
		for (let [e, t] of r.entries()) {
			if (i = i[t], js(i) || typeof i == "string") {
				a = r.slice(e + 1).map((e) => `.${e}`).join(""), ot(i) && _(i) === void 0 && v(i, r.slice(0, e + 1).join("_"));
				break;
			}
			if (typeof i != "object" || !i || e === r.length - 1) return Qe.warn("external-omitted", `During resolution, the external '${r.slice(0, e + 1).join(".")}' has been omitted. Only TGPU resources, 'use gpu' functions, primitives, and plain JS objects can be used as externals.`), n;
		}
		return e.resolve(i).value + a;
	});
}
// node_modules/typegpu/core/resolve/resolvableString.js
var zs = class {
	[r] = !0;
	#e;
	constructor(e) {
		this.#e = e;
	}
	[u]() {
		return b(this.#e, y, "runtime", !0);
	}
}, Bs = /* @__PURE__ */ new Set([
	"\n",
	"\v",
	"\f",
	"\r",
	"",
	"\u2028",
	"\u2029"
]), Vs = /* @__PURE__ */ new Set([
	...Bs,
	" ",
	"	",
	"‎",
	"‏"
]);
// node_modules/typegpu/core/function/extractArgs.js
function Hs(e) {
	let { strippedCode: t, argRange: n } = Us(e), r = new Ws(t);
	r.consume("(");
	let i = [];
	for (; !r.isAt(")");) {
		let e = [];
		for (; r.isAt("@");) r.parseUntil(Gs, Ys), r.consume(")"), e.push(r.lastParsed);
		r.parseUntil(Ks);
		let t = r.lastParsed, n;
		r.isAt(":") && (r.consume(":"), r.parseUntil(qs, Xs), n = r.lastParsed), i.push({
			identifier: t,
			attributes: e,
			type: n
		}), r.isAt(",") && r.consume(",");
	}
	r.consume(")");
	let a;
	if (r.isAt("->")) {
		r.consume("->");
		let e = [];
		for (; r.isAt("@");) r.parseUntil(Gs, Ys), r.consume(")"), e.push(r.lastParsed);
		a = {
			type: r.str.slice(r.pos),
			attributes: e
		};
	}
	return {
		args: i,
		ret: a,
		range: {
			begin: n[0],
			end: n[1]
		}
	};
}
function Us(e) {
	let t = new Ws(e), n = "", r;
	for (; !t.isFinished();) if (t.isAt(Vs)) t.advanceBy(1);
	else if (t.isAt("//")) t.consume("//"), t.parseUntil(Bs), t.advanceBy(1);
	else if (t.isAt("/*")) t.parseUntil(Js, Zs), t.consume("*/");
	else {
		if (t.isAt("{")) return {
			strippedCode: n,
			argRange: [r, t.pos]
		};
		t.isAt("(") && r === void 0 && (r = t.pos), r !== void 0 && (n += t.str[t.pos]), t.advanceBy(1);
	}
	throw Error("Invalid wgsl code!");
}
var Ws = class {
	str;
	#e;
	#t;
	constructor(e) {
		this.str = e, this.#t = 0;
	}
	get pos() {
		return this.#t;
	}
	get lastParsed() {
		if (this.#e === void 0) throw Error("Parse was not called yet!");
		return this.str.slice(this.#e, this.pos);
	}
	isFinished() {
		return this.#t >= this.str.length;
	}
	isAt(e) {
		if (typeof e == "string") {
			for (let t = 0; t < e.length; t++) if (this.str[this.#t + t] !== e[t]) return !1;
			return !0;
		}
		for (let t of e) if (this.isAt(t)) return !0;
		return !1;
	}
	parseUntil(e, t) {
		this.#e = this.#t;
		let n = 0;
		for (; this.#t < this.str.length;) {
			if (t && this.isAt(t[0]) && (n += 1), t && this.isAt(t[1]) && --n, n === 0 && this.isAt(e)) return this.#t;
			this.#t += 1;
		}
		throw Error("Reached the end of the string without finding a match!");
	}
	advanceBy(e) {
		this.#t += e;
	}
	consume(e) {
		if (!this.isAt(e)) throw Error(`Expected '${e}' at position ${this.#t}, but found '${this.str.slice(this.#t, this.#t + e.length)}'`);
		this.advanceBy(e.length);
	}
}, Gs = /* @__PURE__ */ new Set([")"]), Ks = /* @__PURE__ */ new Set([
	":",
	",",
	")"
]), qs = /* @__PURE__ */ new Set([",", ")"]), Js = /* @__PURE__ */ new Set(["*/"]), Ys = ["(", ")"], Xs = ["<", ">"], Zs = ["/*", "*/"];
// node_modules/typegpu/core/function/fnCore.js
function Qs(e, t, n) {
	let r = {};
	return {
		[o]: typeof e == "function" ? e : void 0,
		setExternals(e, t) {
			if (e === "userProvided" && "userProvided" in r) throw Error("Cannot call '$uses' multiple times. If you wish to override dependencies, use slots or accessors instead.");
			if (r[e] = t, r.userProvided && r.pluginProvided) throw Error("Cannot call '$uses' on functions whose metadata was provided by unplugin-typegpu.");
		},
		resolve(i, a, o, s) {
			let c = "";
			t === "compute" ? c = `@compute @workgroup_size(${n?.join(", ")}) ` : t === "vertex" ? c = "@vertex " : t === "fragment" && (c = "@fragment ");
			let l = i.makeUniqueIdentifier(_(this), "global");
			if (typeof e == "string") {
				if (!o) throw Error("Explicit return type is required for string implementation");
				if (s) {
					for (let e of s.positionalArgs) {
						let t = /* @__PURE__ */ Zi(e.schemaKey);
						if (!t.success) throw Error(`Invalid argument name "${e.schemaKey}"${t.error ? `: ${t.error}` : ""}`);
						if (i.isIdentifierBanned(e.schemaKey)) throw Error(`Invalid argument name "${e.schemaKey}", the identifier is a reserved keyword.`);
					}
					this.setExternals("args", { in: Object.fromEntries(s.positionalArgs.map((e) => [e.schemaKey, new zs(e.schemaKey)])) });
				}
				let n = Rs(i, Ms(r), e), u = "", d = "";
				if (t !== "normal" && s) {
					let { dataSchema: e, positionalArgs: t } = s, r = [];
					e && $s("in", n) && r.push(`in: ${i.resolve(e).value}`);
					for (let e of t) {
						let t = e.schemaKey;
						$s(t, n) && r.push(`${Ui(e.type)}${t}: ${i.resolve(e.type).value}`);
					}
					let a = `(${r.join(", ")})`, c = Pe(o) ? Ui(o) : "";
					u = `${a}${o === _e ? " " : g(o) ? ` -> ${i.resolve(o).value} ` : ` -> ${c === "" ? "@location(0)" : c} ${i.resolve(o).value} `}`, d = n;
				} else {
					let e = Hs(n);
					if (e.args.length !== a.length) throw Error(`WGSL implementation has ${e.args.length} arguments, while the shell has ${a.length} arguments.`);
					u = `(${e.args.map((e, t) => `${e.identifier}: ${ec(i, `parameter ${e.identifier}`, e.type, a[t])}`).join(", ")})${o === _e ? " " : ` -> ${ec(i, "return type", e.ret?.type, o)} `}`, d = n.slice(e.range.end);
				}
				return i.addDeclaration(`${c}fn ${l}${u}${d}`, l), b(l, o, "runtime");
			}
			let u = ut(e), d = u?.externals();
			d && this.setExternals("pluginProvided", d);
			let f = u?.ast;
			if (!f) throw Error("Missing metadata for tgpu.fn function body (either missing 'use gpu' directive, or misconfigured `unplugin-typegpu`)");
			let [p, ee] = xn(f.body), m = f.params[1];
			m && m.type === "i" && t !== "normal" && this.setExternals("out", { [m.name]: mt(o) });
			let { code: te, returnType: ne } = i.resolveFunction({
				functionType: t,
				name: l,
				workgroupSize: n,
				argTypes: a,
				entryInput: s,
				params: f.params,
				returnType: o,
				body: p,
				externalMap: Ms(r)
			});
			return i.addDeclaration(te, l), b(l, ne, "runtime");
		}
	};
}
function $s(e, t) {
	return RegExp(`\\b${e}\\b`).test(t);
}
function ec(e, t, n, r) {
	let i = e.resolve(r).value.replace(/\s/g, "");
	if (!n) return i;
	let a = n.replace(/\s/g, "");
	if (a !== i) throw Error(`Type mismatch between TGPU shell and WGSL code string: ${t}, JS type "${i}", WGSL type "${a}".`);
	return n;
}
// node_modules/typegpu/core/function/templateUtils.js
function tc(e, ...t) {
	return nc(e) ? rc(e, ...t) : e;
}
function nc(e) {
	return Array.isArray(e) && "raw" in e && Array.isArray(e.raw) && e.raw.every((e) => typeof e == "string");
}
function rc(e, ...t) {
	return e.slice(1).reduce((e, n, r) => `${e}${t[r]}${n}`, e[0]);
}
// node_modules/typegpu/core/root/configurableImpl.js
var ic = class e {
	bindings;
	constructor(e) {
		this.bindings = e;
	}
	with(t, n) {
		return new e([...this.bindings, [Vt(t) || Ht(t) ? t.slot : t, n]]);
	}
	pipe(e) {
		return e(this);
	}
};
// node_modules/typegpu/core/function/tgpuFn.js
function J(e, t) {
	if (typeof e == "function") return dc(e, []);
	let n = e, i = {
		[r]: !0,
		argTypes: n,
		returnType: t ?? _e
	};
	return Object.assign((e, ...t) => lc(i, tc(e, ...t)), i);
}
function ac(e) {
	return e?.resourceType === "function" && m(e);
}
function oc(e) {
	return e?.resourceType === "generic-function" && m(e);
}
function sc([e, t]) {
	return `${_(e) ?? "<unnamed>"}=${t}`;
}
function cc(e) {
	return e(new ic([])).bindings;
}
function lc(e, t) {
	if (ac(t)) {
		let n = t.shell;
		if (!ks(n.returnType, e.returnType) || n.argTypes.length !== e.argTypes.length || !e.argTypes.every((e, t) => ks(e, n.argTypes[t]))) throw Error("Cannot wrap a shelled function with a different signature");
		return t;
	}
	let n = [], i;
	oc(t) ? (n = t[s]?.pairs ?? [], i = t[r].inner) : i = t;
	let a = Qs(i, "normal"), c = {
		shell: e,
		resourceType: "function",
		[r]: { implementation: i },
		$uses(e) {
			return a.setExternals("userProvided", e), this;
		},
		[o]: a,
		$name(e) {
			return v(this, e), this;
		},
		with: hi((e, t) => {
			let n = Vt(e) || Ht(e) ? e.slot : e;
			return uc(d, [[n, t]]);
		}),
		pipe: hi((e) => uc(d, cc(e))),
		[u](t) {
			return typeof i == "string" && (Ns(i, e.argTypes, a), Ps(i, e.returnType, a)), a.resolve(t, e.argTypes, e.returnType);
		}
	}, l = /* @__PURE__ */ W({
		name: void 0,
		noComptime: !0,
		signature: {
			argTypes: e.argTypes,
			returnType: e.returnType
		},
		normalImpl: (...t) => rn(() => {
			try {
				if (typeof i == "string") throw Error("Cannot execute on the CPU functions constructed with raw WGSL");
				let n = t.map((t, n) => mn(e.argTypes[n], t)), r = i(...n);
				return mn(e.returnType, r);
			} catch (e) {
				throw e instanceof Nn ? e.appendToTrace(d) : new Nn(e, [d]);
			}
		}),
		codegenImpl: (e, t) => e.withResetIndentLevel(() => S`${e.resolve(d).value}(${t})`),
		sideEffects: !0
	}), d = Object.assign(l, c);
	return Object.defineProperty(d, "toString", { value() {
		return `fn:${_(a) ?? "<unnamed>"}`;
	} }), n.length > 0 ? uc(d, n) : d;
}
function uc(e, t) {
	let n = {
		resourceType: "function",
		shell: e.shell,
		[r]: { implementation: e[r].implementation },
		[s]: {
			inner: e,
			pairs: t
		},
		$uses(t) {
			return e.$uses(t), this;
		},
		$name(e) {
			return v(this, e), this;
		},
		with: hi((n, r) => {
			let i = Vt(n) || Ht(n) ? n.slot : n;
			return uc(e, [...t, [i, r]]);
		}),
		pipe: hi((n) => uc(e, [...t, ...cc(n)]))
	}, i = /* @__PURE__ */ W({
		name: void 0,
		noComptime: !0,
		signature: {
			argTypes: e.shell.argTypes,
			returnType: e.shell.returnType
		},
		normalImpl: e,
		codegenImpl: (e, t) => e.withResetIndentLevel(() => S`${e.resolve(a).value}(${t})`),
		sideEffects: !0
	}), a = Object.assign(i, n);
	Object.defineProperty(a, "toString", { value() {
		return `fn:${_(this) ?? "<unnamed>"}[${t.map(sc).join(", ")}]`;
	} });
	let o = _(e);
	return o && v(a, o), a;
}
function dc(e, t) {
	let n = {
		[r]: { inner: e },
		resourceType: "generic-function",
		[s]: t.length > 0 ? {
			inner: e,
			pairs: t
		} : void 0,
		$name(t) {
			return v(this, t), _(e) || v(e, t), this;
		},
		[u](t) {
			return t.resolve(e);
		},
		with: hi((n, r) => {
			let i = Vt(n) || Ht(n) ? n.slot : n;
			return dc(e, [...t, [i, r]]);
		}),
		pipe: hi((n) => dc(e, [...t, ...cc(n)]))
	}, i = Object.assign((...t) => e(...t), n), a = _(e);
	return a && v(i, a), Object.defineProperty(i, "toString", { value() {
		let e = _(i) ?? "<unnamed>";
		return t.length > 0 ? `fn*:${e}[${t.map(sc).join(", ")}]` : `fn*:${e}`;
	} }), i;
}
// node_modules/typegpu/data/array.js
var fc = hi(((e, t) => {
	if (Ue(e) && !e.attribs.every(Be)) throw Error("Arrays cannot hold decorated types other than @location. Wrap it in a struct instead, e.g. d.arrayOf(d.struct({ value: d.align(16, d.u32) }), n).");
	return t === void 0 ? hi((t) => pc(e, t)) : pc(e, t);
})).$name("arrayOf");
function pc(e, t) {
	let n = (n) => {
		if (n && n.length !== t) throw Error(`Array schema of ${t} elements of type ${e.type} called with ${n.length} argument(s).`);
		return Array.from({ length: t }, (t, r) => mn(e, n?.[r]));
	};
	if (Object.setPrototypeOf(n, mc), Number.isNaN(U(e))) throw Error("Cannot nest runtime sized arrays.");
	if (n.elementType = e, !Number.isInteger(t) || t < 0) throw Error(`Cannot create array schema with invalid element count: ${t}.`);
	return n.elementCount = t, n;
}
var mc = {
	[r]: {},
	type: "array",
	toString() {
		return `arrayOf(${String(this.elementType)}, ${this.elementCount})`;
	},
	get [p]() {
		return {
			argTypes: [this],
			returnType: this
		};
	},
	[f](e, t) {
		if (t.length > 1) throw new D("Array schemas should always be called with at most 1 argument");
		if (!t[0]) return e.gen.typeInstantiation(this, []);
		let n = cr(e, t[0], this);
		return n.value instanceof kr ? e.gen.typeInstantiation(this, n.value.elements) : b(e.resolveSnippet(n).value, this, Tt(n.origin), n.possibleSideEffects);
	}
};
Object.setPrototypeOf(mc, Function.prototype);
// node_modules/typegpu/std/numeric.js
var hc = (e) => ({
	argTypes: [e],
	returnType: e
}), gc = (...e) => {
	let t = ar(e) ?? e;
	return {
		argTypes: t,
		returnType: t[0]
	};
};
/*#__NO_SIDE_EFFECTS__*/
function Y(e) {
	return (...t) => {
		let n = ar(t, e);
		if (!n) throw new Hn(t, e);
		return {
			argTypes: n,
			returnType: n[0]
		};
	};
}
function _c(e) {
	return (t, ...n) => {
		let r = t;
		for (let t of n) r = e(r, t);
		return r;
	};
}
function vc(e) {
	return (t, [n, ...r]) => {
		let i = S`${n}`;
		for (let t of r) i = S`${e}(${i}, ${t})`;
		return i;
	};
}
var yc = [
	M,
	Sr,
	wr
], bc = [
	N,
	I,
	z,
	si,
	li,
	di
], X = [...yc, ...bc], xc = [j, A], Sc = [
	P,
	L,
	B,
	F,
	R,
	V
], Cc = [...xc, ...Sc];
function wc(e) {
	return q(e, bo), G(Math.abs, [e]);
}
var Tc = /* @__PURE__ */ W({
	name: "abs",
	signature: hc,
	normalImpl: wc,
	codegenImpl: (e, [t]) => S`abs(${t})`,
	sideEffects: !1
});
function Ec(e) {
	return q(e, K), G(Math.acos, [e]);
}
var Dc = /* @__PURE__ */ W({
	name: "acos",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Ec,
	codegenImpl: (e, [t]) => S`acos(${t})`,
	sideEffects: !1
});
function Oc(e) {
	return q(e, K), G(Math.acosh, [e]);
}
var kc = /* @__PURE__ */ W({
	name: "acosh",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Oc,
	codegenImpl: (e, [t]) => S`acosh(${t})`,
	sideEffects: !1
});
function Ac(e) {
	return q(e, K), G(Math.asin, [e]);
}
var jc = /* @__PURE__ */ W({
	name: "asin",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Ac,
	codegenImpl: (e, [t]) => S`asin(${t})`,
	sideEffects: !1
});
function Mc(e) {
	return q(e, K), G(Math.asinh, [e]);
}
var Nc = /* @__PURE__ */ W({
	name: "asinh",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Mc,
	codegenImpl: (e, [t]) => S`asinh(${t})`,
	sideEffects: !1
});
function Pc(e) {
	return q(e, K), G(Math.atan, [e]);
}
var Fc = /* @__PURE__ */ W({
	name: "atan",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Pc,
	codegenImpl: (e, [t]) => S`atan(${t})`,
	sideEffects: !1
});
function Ic(e) {
	return q(e, K), G(Math.atanh, [e]);
}
var Lc = /* @__PURE__ */ W({
	name: "atanh",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Ic,
	codegenImpl: (e, [t]) => S`atanh(${t})`,
	sideEffects: !1
});
function Rc(e, t) {
	return q([e, t], K), Co(e, t), G(Math.atan2, [e, t]);
}
var zc = /* @__PURE__ */ W({
	name: "atan2",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Rc,
	codegenImpl: (e, [t, n]) => S`atan2(${t}, ${n})`,
	sideEffects: !1
});
function Bc(e) {
	return q(e, K), G(Math.ceil, [e]);
}
var Vc = /* @__PURE__ */ W({
	name: "ceil",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Bc,
	codegenImpl: (e, [t]) => S`ceil(${t})`,
	sideEffects: !1
});
function Hc(e) {
	return q(e, K), G(Math.cos, [e]);
}
var Uc = /* @__PURE__ */ W({
	name: "cos",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Hc,
	codegenImpl: (e, [t]) => S`cos(${t})`,
	sideEffects: !1
});
function Wc(e) {
	return q(e, K), G(Math.cosh, [e]);
}
var Gc = /* @__PURE__ */ W({
	name: "cosh",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Wc,
	codegenImpl: (e, [t]) => S`cosh(${t})`,
	sideEffects: !1
}), Kc = /* @__PURE__ */ W({
	name: "countLeadingZeros",
	signature: /* @__PURE__ */ Y(Cc),
	normalImpl: "CPU implementation for countLeadingZeros not implemented yet. Please submit an issue at https://github.com/software-mansion/TypeGPU/issues",
	codegenImpl: (e, [t]) => S`countLeadingZeros(${t})`,
	sideEffects: !1
});
function qc(e) {
	return q(e, K), G(Math.exp, [e]);
}
var Jc = /* @__PURE__ */ W({
	name: "exp",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: qc,
	codegenImpl: (e, [t]) => S`exp(${t})`,
	sideEffects: !1
});
function Yc(e) {
	return q(e, K), G(Math.floor, [e]);
}
var Xc = /* @__PURE__ */ W({
	name: "floor",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Yc,
	codegenImpl: (e, [t]) => S`floor(${t})`,
	sideEffects: !1
});
function Zc(e) {
	return q(e, K), G((e) => e - Math.floor(e), [e]);
}
var Qc = /* @__PURE__ */ W({
	name: "fract",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Zc,
	codegenImpl: (e, [t]) => S`fract(${t})`,
	sideEffects: !1
});
function $c(e) {
	return q(e, K), typeof e == "number" ? Math.abs(e) : io.length[e.kind](e);
}
var el = /* @__PURE__ */ W({
	name: "length",
	signature: (e) => {
		let t = ar([e], X);
		if (!t) throw new Hn([e], X);
		return {
			argTypes: t,
			returnType: qe(t[0]) ? Sr : M
		};
	},
	normalImpl: $c,
	codegenImpl: (e, [t]) => S`length(${t})`,
	sideEffects: !1
});
function tl(e) {
	return q(e, K), G(Math.log, [e]);
}
var nl = /* @__PURE__ */ W({
	name: "log",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: tl,
	codegenImpl: (e, [t]) => S`log(${t})`,
	sideEffects: !1
});
function rl(e) {
	return q(e, K), G(Math.log2, [e]);
}
var il = /* @__PURE__ */ W({
	name: "log2",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: rl,
	codegenImpl: (e, [t]) => S`log2(${t})`,
	sideEffects: !1
});
function al(e, t) {
	return q([e, t], bo), Co(e, t), G(Math.max, [e, t]);
}
var ol = /* @__PURE__ */ W({
	name: "max",
	signature: gc,
	normalImpl: _c(al),
	codegenImpl: vc("max"),
	sideEffects: !1
});
function sl(e, t) {
	return q([e, t], bo), Co(e, t), G(Math.min, [e, t]);
}
var cl = /* @__PURE__ */ W({
	name: "min",
	signature: gc,
	normalImpl: _c(sl),
	codegenImpl: vc("min"),
	sideEffects: !1
});
function ll(e, t) {
	return q([e, t], K), Co(e, t), G((e, t) => e ** t, [e, t]);
}
var ul = /* @__PURE__ */ W({
	name: "pow",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: ll,
	codegenImpl: (e, [t, n]) => S`pow(${t}, ${n})`,
	sideEffects: !1
}), dl = /* @__PURE__ */ W({
	name: "pow",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: ll,
	codegenImpl: (e, [t, n], r) => {
		let i = (t, ...n) => b(e.gen.emitCall(t, [], n), r, "runtime", n.some((e) => e.possibleSideEffects)), a = x(n)?.value ?? NaN, o = ye(a) && a.every((e) => e === a[0]) ? a[0] : a;
		if (typeof o != "number" || !Number.isInteger(o)) return e.gen.emitCall("pow", [], [t, n]);
		if (t.possibleSideEffects) return e.gen.emitCall("pow", [], [o % 2 == 0 ? i("abs", t) : t, n]);
		if (o === 0) return e.resolveSnippet(Pt(G(() => 1, [a]), n)).value;
		if (o === 1) return e.resolveSnippet(t).value;
		if (o === 2) return e.gen.emitBinaryOp(t, "*", t);
		let s = i("pow", i("abs", t), n);
		return o % 2 == 0 ? s.value : e.gen.emitBinaryOp(i("sign", t), "*", s);
	},
	sideEffects: !1
});
function fl(e) {
	return q(e, yo), G(Math.sign, [e]);
}
var pl = /* @__PURE__ */ W({
	name: "sign",
	signature: (e) => {
		let t = [
			...X,
			j,
			P,
			L,
			B
		], n = ar([e], t)?.[0];
		if (!n) throw new Hn([e], t);
		return {
			argTypes: [n],
			returnType: n
		};
	},
	normalImpl: fl,
	codegenImpl: (e, [t]) => S`sign(${t})`,
	sideEffects: !1
});
function ml(e) {
	return q(e, K), G(Math.sin, [e]);
}
var hl = /* @__PURE__ */ W({
	name: "sin",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: ml,
	codegenImpl: (e, [t]) => S`sin(${t})`,
	sideEffects: !1
});
function gl(e) {
	return q(e, K), G(Math.sinh, [e]);
}
var _l = /* @__PURE__ */ W({
	name: "sinh",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: gl,
	codegenImpl: (e, [t]) => S`sinh(${t})`,
	sideEffects: !1
});
function vl(e, t, n) {
	return q([
		e,
		t,
		n
	], K), Co(e, t, n), G(La, [
		e,
		t,
		n
	]);
}
var yl = /* @__PURE__ */ W({
	name: "smoothstep",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: vl,
	codegenImpl: (e, [t, n, r]) => S`smoothstep(${t}, ${n}, ${r})`,
	sideEffects: !1
});
function bl(e) {
	return q(e, K), G(Math.sqrt, [e]);
}
var xl = /* @__PURE__ */ W({
	name: "sqrt",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: bl,
	codegenImpl: (e, [t]) => S`sqrt(${t})`,
	sideEffects: !1
});
function Sl(e) {
	if (q(e, K), typeof e == "number") return Math.tan(e);
	throw new ga("CPU implementation for tan on vectors not implemented yet. Please submit an issue at https://github.com/software-mansion/TypeGPU/issues");
}
var Cl = /* @__PURE__ */ W({
	name: "tan",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: Sl,
	codegenImpl: (e, [t]) => S`tan(${t})`,
	sideEffects: !1
});
function wl(e) {
	return q(e, K), G(Math.tanh, [e]);
}
var Tl = /* @__PURE__ */ W({
	name: "tanh",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: wl,
	codegenImpl: (e, [t]) => S`tanh(${t})`,
	sideEffects: !1
}), El = /* @__PURE__ */ W({
	name: "trunc",
	signature: /* @__PURE__ */ Y(X),
	normalImpl: "CPU implementation for trunc not implemented yet. Please submit an issue at https://github.com/software-mansion/TypeGPU/issues",
	codegenImpl: (e, [t]) => S`trunc(${t})`,
	sideEffects: !1
});
// node_modules/typegpu/std/boolean.js
function Dl(e) {
	return e.type.includes("2") ? ci : e.type.includes("3") ? ui : fi;
}
var Ol = /* @__PURE__ */ W({
	name: "allEq",
	signature: (...e) => ({
		argTypes: e,
		returnType: k
	}),
	normalImpl: (e, t) => Vl(kl(e, t)),
	codegenImpl: (e, [t, n]) => S`all(${e.gen.emitBinaryOp(t, "==", n)})`,
	sideEffects: !1
}), kl = (e, t) => (q([e, t], xo), Co(e, t), uo((e, t) => e === t, [e, t])), Al = /* @__PURE__ */ W({
	name: "eq",
	signature: (...e) => ({
		argTypes: e,
		returnType: Dl(e[0])
	}),
	normalImpl: kl,
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "==", n),
	sideEffects: !1
}), jl = /* @__PURE__ */ W({
	name: "ne",
	signature: (...e) => ({
		argTypes: e,
		returnType: Dl(e[0])
	}),
	normalImpl: (e, t) => Ll(kl(e, t)),
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "!=", n),
	sideEffects: !1
}), Ml = (e, t) => (q([e, t], bo), Co(e, t), uo((e, t) => e < t, [e, t])), Nl = /* @__PURE__ */ W({
	name: "lt",
	signature: (...e) => ({
		argTypes: e,
		returnType: Dl(e[0])
	}),
	normalImpl: Ml,
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "<", n),
	sideEffects: !1
}), Pl = /* @__PURE__ */ W({
	name: "le",
	signature: (...e) => ({
		argTypes: e,
		returnType: Dl(e[0])
	}),
	normalImpl: (e, t) => zl(Ml(e, t), kl(e, t)),
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, "<=", n),
	sideEffects: !1
}), Fl = /* @__PURE__ */ W({
	name: "gt",
	signature: (...e) => ({
		argTypes: e,
		returnType: Dl(e[0])
	}),
	normalImpl: (e, t) => Bl(Ll(Ml(e, t)), Ll(kl(e, t))),
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, ">", n),
	sideEffects: !1
}), Il = /* @__PURE__ */ W({
	name: "ge",
	signature: (...e) => ({
		argTypes: e,
		returnType: Dl(e[0])
	}),
	normalImpl: (e, t) => Ll(Ml(e, t)),
	codegenImpl: (e, [t, n]) => e.gen.emitBinaryOp(t, ">=", n),
	sideEffects: !1
});
function Ll(e) {
	return q(e, vo), uo((e) => !e, [e]);
}
var Rl = /* @__PURE__ */ W({
	name: "not",
	signature: (e) => {
		if (!Ge(e) && !Ce(e)) throw new Hn([e], [
			k,
			ci,
			ui,
			fi
		]);
		return {
			argTypes: [e],
			returnType: e
		};
	},
	normalImpl: Ll,
	codegenImpl: (e, [t]) => S`!(${t})`,
	sideEffects: !1
}), zl = (e, t) => (q([e, t], vo), Co(e, t), uo((e, t) => e || t, [e, t])), Bl = (e, t) => Ll(zl(Ll(e), Ll(t))), Vl = (e) => (q(e, vo), typeof e == "boolean" ? e : io.all[e.kind](e)), Hl = [
	M,
	Sr,
	j,
	A,
	k,
	N,
	I,
	z,
	si,
	li,
	di,
	P,
	L,
	B,
	F,
	R,
	V,
	ci,
	ui,
	fi
];
// node_modules/typegpu/data/sampler.js
function Ul() {
	return {
		[r]: {},
		type: "sampler",
		[ee]: void 0
	};
}
function Wl() {
	return {
		[r]: {},
		type: "sampler_comparison",
		[ee]: void 0
	};
}
function Gl(e) {
	return !!e[r] && e.type === "sampler";
}
function Kl(e) {
	return !!e[r] && e.type === "sampler_comparison";
}
// node_modules/typegpu/core/vertexLayout/connectAttributesToShader.js
function ql(e) {
	return typeof e?.format == "string";
}
function Jl(e, t) {
	let n = [];
	if (wt(e)) {
		if (!ql(t)) throw Error("Shader expected a single attribute, not a record of attributes to be passed in.");
		return n.push(t._layout), {
			usedVertexLayouts: n,
			bufferDefinitions: [{
				arrayStride: t._layout.stride,
				stepMode: t._layout.stepMode,
				attributes: [{
					format: t.format,
					offset: t.offset,
					shaderLocation: Ct(e) ?? 0
				}]
			}]
		};
	}
	let r = [], i = /* @__PURE__ */ new WeakMap(), a = 0;
	for (let [o, s] of Object.entries(e)) {
		if (Hi(s)) continue;
		let e = t[o];
		if (!e) throw Error(`An attribute by the name of '${o}' was not provided to the shader.`);
		let c = e._layout, l = i.get(c);
		l || (n.push(c), l = [], r.push({
			arrayStride: c.stride,
			stepMode: c.stepMode,
			attributes: l
		}), i.set(c, l)), a = Ct(s) ?? a, l.push({
			format: e.format,
			offset: e.offset,
			shaderLocation: a++
		});
	}
	return {
		usedVertexLayouts: n,
		bufferDefinitions: r
	};
}
// node_modules/typegpu/core/resolve/resolveData.js
var Yl = [
	"bool",
	"f32",
	"f16",
	"i32",
	"u32",
	"vec2f",
	"vec3f",
	"vec4f",
	"vec2h",
	"vec3h",
	"vec4h",
	"vec2i",
	"vec3i",
	"vec4i",
	"vec2u",
	"vec3u",
	"vec4u",
	"vec2<bool>",
	"vec3<bool>",
	"vec4<bool>",
	"mat2x2f",
	"mat3x3f",
	"mat4x4f",
	"texture_external"
];
function Xl(e) {
	return Yl.includes(e.type);
}
function Zl(e, [t, n]) {
	return `  ${Ui(n)}${t}: ${e.resolve(n).value},\n`;
}
function Ql(e, t) {
	if (t[r].isAbstruct) throw Error("Cannot resolve abstract struct types to WGSL.");
	let n = e.makeUniqueIdentifier(_(t), "global");
	return e.addDeclaration(`\
struct ${n} {
${Object.entries(t.propTypes).map((t) => Zl(e, t)).join("")}\
}`, n), n;
}
function $l(e, t) {
	let n = e.makeUniqueIdentifier(_(t), "global");
	return e.addDeclaration(`\
struct ${n} {
${Object.entries(t.propTypes).map((t) => ql(t[1]) ? Zl(e, [t[0], _i[t[1].format]]) : Zl(e, t)).join("")}
}`, n), n;
}
function eu(e, t) {
	let n = e.resolve(t.elementType).value;
	return t.elementCount === 0 ? `array<${n}>` : `array<${n}, ${t.elementCount}>`;
}
function tu(e, t) {
	let n = e.resolve(ql(t.elementType) ? _i[t.elementType.format] : t.elementType).value;
	return t.elementCount === 0 ? `array<${n}>` : `array<${n}, ${t.elementCount}>`;
}
function nu(e, t) {
	if (_t(t)) return t.type === "unstruct" ? $l(e, t) : t.type === "disarray" ? tu(e, t) : t.type === "loose-decorated" ? e.resolve(ql(t.inner) ? _i[t.inner.format] : t.inner).value : e.resolve(_i[t.type]).value;
	if (Xl(t)) return t.type;
	if (t.type === "struct") return Ql(e, t);
	if (t.type === "array") return eu(e, t);
	if (t.type === "atomic") return `atomic<${nu(e, t.inner)}>`;
	if (t.type === "decorated") return e.resolve(t.inner).value;
	if (t.type === "ptr") return t.addressSpace === "storage" ? `ptr<storage, ${e.resolve(t.inner).value}, ${t.access === "read-write" ? "read_write" : t.access}>` : `ptr<${t.addressSpace}, ${e.resolve(t.inner).value}>`;
	if (t.type === "abstractInt" || t.type === "abstractFloat" || t.type === "void" || t.type === "u16") throw Error(`${t.type} has no representation in WGSL`);
	if (Ds(t)) return `${t.type}<${t.format}, ${fs[t.access]}>`;
	if (Es(t)) return t.type.startsWith("texture_depth") ? t.type : `${t.type}<${t.sampleType.type}>`;
	if (Kl(t) || Gl(t)) return t.type;
	Wn(t, "resolveData");
}
// node_modules/typegpu/core/unroll/tgpuUnroll.js
var ru = class {
	[r] = !0;
	snippet;
	constructor(e) {
		this.snippet = e;
	}
	[l]() {
		let e = x(this.snippet);
		return e ? {
			comptime: !0,
			value: e.value
		} : { comptime: !1 };
	}
	[u](e) {
		return e.resolveSnippet(this.snippet);
	}
}, iu = (() => {
	function e(e) {
		return e;
	}
	let t = e;
	return v(t, "unroll"), t.toString = () => "unroll", t[r] = !0, t[f] = (e, [t]) => Pt(new ru(t), t), t;
})(), au = /* @__PURE__ */ new Map([
	[Math.abs, Tc],
	[Math.acos, Dc],
	[Math.acosh, kc],
	[Math.asin, jc],
	[Math.asinh, Nc],
	[Math.atan, Fc],
	[Math.atan2, zc],
	[Math.atanh, Lc],
	[Math.ceil, Vc],
	[Math.cos, Uc],
	[Math.cosh, Gc],
	[Math.exp, Jc],
	[Math.floor, Xc],
	[Math.fround, M],
	[Math.clz32, Kc],
	[Math.trunc, El],
	[Math.log, nl],
	[Math.log2, il],
	[Math.pow, ul],
	[Math.sign, pl],
	[Math.sin, hl],
	[Math.sinh, _l],
	[Math.sqrt, xl],
	[Math.tan, Cl],
	[Math.tanh, Tl],
	[Math.max, ol],
	[Math.min, cl]
]), ou = () => [
	console.log,
	console.debug,
	console.info,
	console.warn,
	console.error,
	console.clear
], su = (e) => Ie(e) && Fe(e.inner) ? e.inner.elementCount : 0, cu = /* @__PURE__ */ W({
	name: "arrayLength",
	signature: (e) => {
		let t = Ie(e) ? e : Ar(e);
		return {
			argTypes: [t],
			returnType: su(t) > 0 ? Cr : A
		};
	},
	normalImpl: (e) => Ir(e) ? e.$.length : e.length,
	codegenImpl(e, [t]) {
		let n = su(t.dataType);
		return n > 0 ? `${n}` : e.gen.emitCall("arrayLength", [], [t]);
	},
	sideEffects: !1
});
hi((e, t, n = 1) => {
	if (t === void 0 && (t = e, e = 0), !Number.isInteger(e)) throw Error(`'start' must be an integer, got ${e}`);
	if (!Number.isInteger(t)) throw Error(`'end' must be an integer, got ${t}`);
	if (!Number.isInteger(n) || n === 0) throw Error(`'step' must be a non-zero integer, got ${n}`);
	let r = [];
	if (r.start = e, r.end = t, r.step = n, Math.sign(n) !== Math.sign(t - e)) return r;
	if (n > 0) for (let i = e; i < t; i += n) r.push(i);
	if (n < 0) for (let i = e; i > t; i += n) r.push(i);
	return r;
});
function lu(e) {
	return Array.isArray(e) && "start" in e && "end" in e && "step" in e;
}
// node_modules/typegpu/tgsl/forOfUtils.js
function uu(e) {
	return e.origin === "constant-immutable-def" ? "const" : "let";
}
function du(e, t) {
	let n = es(e, t);
	if (!n) throw new D("`for ... of ...` loops only support array or vector iterables");
	return n;
}
function fu(e, t) {
	let n = e.dataType;
	if (n === y) throw new D(`The elements in iterable '${O(t)}' are of unknown type`);
	if (Ye(e.dataType) || !Ot(e.origin)) return n;
	if (!Ie(n)) {
		let t = Mr(e.origin, Er(n));
		E(t !== void 0, `Creating pointer type from origin ${e.origin}`), n = t;
	}
	return Nr(n);
}
function pu(e, t, n = !1) {
	let { value: r, dataType: i } = t;
	if (lu(r)) {
		let { start: e, end: t, step: n } = r, i = [
			e,
			t,
			n
		].every((e) => e >= 0) ? A : j;
		return {
			start: b(e, i, "constant", !1),
			end: b(t, i, "constant", !1),
			step: b(n, i, "constant", !1),
			comparison: n < 0 ? ">" : "<"
		};
	}
	if (t.possibleSideEffects) throw Error("`for ... of ...` loops do not support iterables with possible side effects. Store the iterable in a variable first.");
	if (!n && !Et(t)) throw Error("`for ... of ...` loops only support std.range or iterables stored in variables.\n-----\nYou can wrap iterable with `tgpu.unroll(...)`. If iterable is known at comptime, the loop will be unrolled.\n-----");
	let a = {
		start: b(0, A, "constant", !1),
		step: b(1, A, "constant", !1),
		comparison: "<"
	};
	if (Fe(i)) return {
		...a,
		end: i.elementCount > 0 ? b(i.elementCount, A, "constant", !1) : cu[f](e, [t])
	};
	if (h(i)) return {
		...a,
		end: b(i.componentCount, A, "constant", !1)
	};
	if (n) {
		if (Array.isArray(r)) return {
			...a,
			end: b(r.length, A, "constant", !1)
		};
		if (r instanceof kr) return {
			...a,
			end: b(r.elements.length, A, "constant", !1)
		};
	}
	throw new D("`for ... of ...` loops only support array or vector iterables");
}
// node_modules/typegpu/core/declare/tgpuDeclare.js
var mu = class e {
	#e;
	#t;
	constructor(e) {
		this.#t = e;
	}
	static {
		e.prototype[r] = !0, rs(is(e.prototype, {
			asString() {
				return `declare: ${this.#t}`;
			},
			resolve(e) {
				let t = Rs(e, this.#e ?? {}, this.#t);
				return e.addDeclaration(t), b("", _e, "constant");
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, _e, "constant", !1);
			} },
			normalMode: { get() {} }
		});
	}
	$uses(e) {
		if (this.#e !== void 0) throw Error("Cannot call '$uses' multiple times. If you wish to override dependencies, use slots or accessors instead.");
		return this.#e = e, this;
	}
}, { NodeTypeCatalog: Z } = Sn, hu = [
	"==",
	"!=",
	"===",
	"!==",
	"<",
	"<=",
	">",
	">=",
	"<<",
	">>",
	">>>",
	"+",
	"-",
	"*",
	"/",
	"%",
	"|",
	"^",
	"&"
], gu = [
	"&&",
	"||",
	"==",
	"!=",
	"===",
	"!==",
	"<",
	"<=",
	">",
	">="
], _u = {
	"===": Al.toString(),
	"!==": jl.toString(),
	"<": Nl.toString(),
	"<=": Pl.toString(),
	">": Fl.toString(),
	">=": Il.toString()
}, vu = [
	"<<",
	">>",
	"<<=",
	">>=",
	">>>",
	">>>="
], yu = {
	"===": "==",
	"!==": "!=",
	">>>": ">>",
	get in() {
		throw Error("The `in` operator is unsupported in TypeGPU functions.");
	},
	get instanceof() {
		throw Error("The `instanceof` operator is unsupported in TypeGPU functions.");
	},
	get "|>"() {
		throw Error("The `|>` operator is unsupported in TypeGPU functions.");
	},
	get "??"() {
		throw Error("The `??` operator is unsupported in TypeGPU functions.");
	},
	">>>=": ">>=",
	get "**="() {
		throw Error("The `**=` operator is unsupported in TypeGPU functions.");
	},
	get "??="() {
		throw Error("The `??=` operator is unsupported in TypeGPU functions.");
	},
	get "&&="() {
		throw Error("The `&&=` operator is unsupported in TypeGPU functions.");
	},
	get "||="() {
		throw Error("The `||=` operator is unsupported in TypeGPU functions.");
	}
};
function bu(e, t, n) {
	return n ? gu.includes(t) ? k : t === "=" ? n : e : t === "!" ? k : e;
}
var xu = {
	"-": Bo[f].bind(Bo),
	void: () => b(void 0, _e, "constant", !1),
	"!": (e, [t]) => {
		if (t === void 0) throw Error("The unary operator `!` expects 1 argument, but 0 were provided.");
		let n = x(t);
		if (n) return b(!n.value, k, "constant", !1);
		let r = e.resolveSnippet(t).value;
		if (!Ge(t.dataType)) throw new D(`Unary operator ! requires boolean operand. Got '${O(t)}' of type ${String(t.dataType)}.${Ce(t.dataType) ? ` For component-wise negation, use 'std.${Rl.toString()}'.` : ""}`);
		return b(`!(${r})`, k, "runtime", t.possibleSideEffects);
	}
}, Su = {
	"+": jo[f].bind(jo),
	"-": No[f].bind(No),
	"*": Fo[f].bind(Fo),
	"/": Lo[f].bind(Lo),
	"**": dl[f].bind(dl)
}, Cu = {
	private: "private",
	workgroup: "workgroup",
	uniform: "uniform",
	mutable: "storage, read_write",
	readonly: "storage, read",
	immediate: "immediate"
}, wu = 2, Tu = b("default", y, "constant");
function Eu(e, t, n) {
	return n == null || typeof n == "string" ? "" : `
-----
- Try using or defining a schema that matches your desired value the most, and wrap the value with it: '${e} = Schema(${t})'
-----`;
}
function Du(e) {
	return Es(e) || Ds(e) || Os(e) || Gl(e) || Kl(e);
}
var Ou = class e {
	#e = void 0;
	#t = [];
	static {
		e.prototype.languageKey = "wgsl";
	}
	initGenerator(e) {
		if (this.#e !== void 0) throw Error("Cannot initialize shader generators twice. Create one generator per resolution.");
		this.#e = e;
	}
	get ctx() {
		if (!this.#e) throw Error("WGSL Generator has not yet been initialized. Please call initialize(ctx) before using the generator.");
		return this.#e;
	}
	_block([e, t], n, r) {
		this.ctx.pushBlockScope();
		try {
			if (r) {
				let e = Object.fromEntries(Object.entries(r).map(([e, t]) => [e, Or(t)]));
				this.ctx.setBlockExternals(e);
			}
			let e = "", i = !1, a;
			this.ctx.indent();
			for (let n of t) {
				let t = this._statement(n);
				if (t.code.length > 0 && (e += `${t.code}\n`), i ||= t.definesInNearestScope ?? !1, t.endsWithControlFlow !== void 0) {
					a = t.endsWithControlFlow;
					break;
				}
			}
			this.ctx.dedent();
			let o = n && !i;
			return this.ctx.blockDepth === wu && (e = e.replace(/[ ]*return\s*;\s*$/u, "")), e === "" ? {
				code: "",
				endsWithControlFlow: a,
				definesInNearestScope: !1
			} : o ? {
				code: this.ctx.getDedented(e.trim()),
				endsWithControlFlow: a,
				definesInNearestScope: i
			} : {
				code: `{\n${e}${this.ctx.pre}}`,
				endsWithControlFlow: a,
				definesInNearestScope: !1
			};
		} finally {
			this.ctx.popBlockScope();
		}
	}
	_blockStatement(e, t) {
		let { code: n, ...r } = this._block(e, !0, t);
		return n === "" ? {
			...r,
			code: ""
		} : {
			...r,
			code: `${this.ctx.pre}${n}`
		};
	}
	refVariable(e, t) {
		let n = this.ctx.makeUniqueIdentifier(e, "block"), r = Ar(t), i = b(new Rr(b(n, t, "function", !1), r), r, "function", !1);
		return this.ctx.defineVariable(e, i), n;
	}
	_emitVarDecl(e, t, n, r) {
		return `${this.ctx.pre}${e} ${t} = ${r};`;
	}
	_identifier(e) {
		if (!e) throw Error("Cannot resolve an empty identifier");
		if (e === "undefined") return b(void 0, _e, "constant", !1);
		let t = this.ctx.getById(e);
		if (!t) throw Error(`Identifier ${e} not found`);
		return t;
	}
	_emitSwitchStatement(e, t) {
		let n = t.map(([e, t]) => {
			let n = t.at(-1);
			return n && /^\s*break\s*;\s*$/.test(n.code) && n.endsWithControlFlow === "break" && t.pop(), {
				tests: e,
				resolvedConsequent: t.map((e) => e.code).join("\n")
			};
		});
		n.flatMap(({ tests: e }) => e).every((e) => e !== Tu) && n.push({
			tests: [Tu],
			resolvedConsequent: ""
		});
		let r = n.length === 1 ? n.at(0) : void 0;
		if (x(e) !== void 0 && r && r.tests.length === 1 && r.tests.at(0) === Tu) {
			let { resolvedConsequent: e } = r;
			if (!/\bbreak\b/.test(e)) return `${this.ctx.pre}{\n${this.ctx.getDedented(e)}\n${this.ctx.pre}}`;
		}
		this.ctx.indent();
		let i = n.map(({ tests: e, resolvedConsequent: t }) => {
			let n = e.map((e) => e.value === "default" ? "default" : this.ctx.resolveSnippet(e).value).join(", ");
			return `${this.ctx.pre}case ${n}: {\n${t}\n${this.ctx.pre}}`;
		});
		this.ctx.dedent();
		let a = i.join("\n");
		return S`${this.ctx.pre}switch ${e} {\n${a}\n${this.ctx.pre}}`;
	}
	_generateLog(e, t) {
		return this.ctx.generateLog(e, t);
	}
	_callShellless(e, t) {
		let n = oc(e), i = n ? e[s]?.pairs ?? [] : [], a = n ? e[r].inner : e;
		return this.ctx.withRenamed(a, _(e), () => this.ctx.withSlots(i, () => {
			let e = this.ctx.shelllessRepo.get(a, t);
			if (!e) return;
			let n = t.map((t, n) => {
				let r = e.argTypes[n];
				return cr(this.ctx, t, r, !1);
			});
			return this.ctx.withResetIndentLevel(() => {
				let t = this.ctx.resolve(e);
				return b(S`${t.value}(${n})`, t.dataType, "runtime");
			});
		}));
	}
	_expressionWithTypeSuggestion(e, t) {
		let n = this.ctx.expectedType;
		this.ctx.expectedType = t;
		try {
			return this._expression(e);
		} finally {
			this.ctx.expectedType = n;
		}
	}
	_expressionWithTypeConversion(e, t) {
		let n = this._expressionWithTypeSuggestion(e, t);
		return t instanceof la ? n : qn(cr(this.ctx, n, t), e);
	}
	call(e, t, n) {
		let r = au.get(e) ?? e;
		if (ou().includes(r)) return this._generateLog(r, t);
		if (r === as) throw Error("Constants cannot be defined within TypeGPU function scope. To address this, move the constant definition outside the function scope.");
		if (Jo(r)) {
			if (!t[0]) throw new D(`An infix operator '${_(r.operator)}' was called without any arguments`);
			let e = Or(r.lhs), n = t[0];
			return r.operator[f](this.ctx, [e, n]);
		}
		if (Jt(r)) {
			let e = r[p], n;
			n = e ? t.map((t, n) => {
				let r = e.argTypes[n];
				if (!r) return t;
				let i = cr(this.ctx, t, r), a = Jn(t);
				return a === void 0 ? i : qn(i, a);
			}) : t;
			try {
				return r[f](this.ctx, n);
			} catch (e) {
				throw e instanceof Mn ? e : new Mn(e, [{ toString: () => `fn:${_(r)}` }]);
			}
		}
		if (!m(r) || oc(r)) {
			let e = this._callShellless(r, t);
			if (e) return e;
		}
		let i = Object.getOwnPropertyNames(Math).find((e) => Math[e] === r);
		if (i) throw Error(`Unsupported Math functionality 'Math.${i}()'. Use an std alternative, or implement the function manually.`);
		let a = Object.getOwnPropertyNames(console).find((e) => console[e] === r);
		throw Error(a ? `Unsupported console functionality 'console.${a}()'.` : `Function '${_(r) ?? (n ? O(n) : String(r))}' is not marked with the 'use gpu' directive and cannot be used in a shader`);
	}
	_expression(e) {
		return qn(this._expressionImpl(e), e);
	}
	_expressionImpl(e) {
		if (Fu(e)) return this._identifier(Iu(e));
		if (Lu(e)) return b(Ru(e), k, "constant", !1);
		if (e[0] === Z.logicalExpr) {
			let [t, n, r, i] = e, a = this._expression(n), o = x(a);
			if (o) {
				let e = Ge(this.ctx.expectedType);
				if (!(r === "&&" ? o.value : !o.value)) return e ? b(r === "||", k, "constant", !1) : Or(o.value);
				let t = this._expression(i), n = x(t);
				if (n) {
					let t = Or(n.value);
					return e ? cr(this.ctx, t, k, !1) : t;
				}
				if (t.dataType === y) throw new D(`Right-hand side '${O(t)}' of '${r}' is of unknown type.`);
				return e ? cr(this.ctx, t, k, !1) : t;
			}
			let s = this._expression(i);
			if (a.dataType === y) throw new D(`Left-hand side '${O(a)}' of '${r}' is of unknown type.`);
			if (!x(s) && s.dataType === y) throw new D(`Right-hand side '${O(s)}' of '${r}' is of unknown type.`);
			if (!Ge(a.dataType) || !Ge(s.dataType)) throw new D(`Logical expression '${w(e)}' requires boolean operands. Got '${String(a.dataType)}' and '${String(s.dataType)}'.`);
			return b(`(${this.ctx.resolveSnippet(a).value} ${r} ${this.ctx.resolveSnippet(s).value})`, k, "runtime", a.possibleSideEffects || s.possibleSideEffects);
		}
		if (e[0] === Z.binaryExpr) return this._binaryOrAssignmentExpression(e);
		if (e[0] === Z.assignmentExpr) throw Error(`'${w(e)}' is invalid because assignment is only allowed as a standalone statement.`);
		if (e[0] === Z.postUpdate) throw Error(`'${w(e)}' is invalid because update is only allowed as a statement.`);
		if (e[0] === Z.unaryExpr) {
			let [t, n, r] = e, i = this._expression(r), a = xu[n];
			if (a) return a(this.ctx, [i]);
			let o = this.ctx.resolveSnippet(i).value, s = bu(i.dataType, n);
			return b(`${n}${o}`, s, "runtime", i.possibleSideEffects);
		}
		if (e[0] === Z.memberAccess) {
			let [t, n, r] = e, i = this._expression(n), a = Iu(r), o = Zo(i, a);
			if (!o) throw Error(`Property '${a}' not found on '${w(n)}'`);
			return o;
		}
		if (e[0] === Z.indexAccess) {
			let [t, n, r] = e, i = this._expression(n), a = this._expression(r), o = es(i, sr(this.ctx, [a], [A, j], !1)?.[0] ?? a);
			if (!o) throw Error(`Index access '${w(e)}' is invalid. If the value is an array, to address this, consider one of the following approaches: (1) declare the array using 'tgpu.const', (2) store the array in a buffer, or (3) define the array within the GPU function scope.`);
			return o;
		}
		if (e[0] === Z.numericLiteral) {
			let t = typeof e[1] == "string" ? Tr(Mu(e[1])) : Tr(e[1]);
			return E(t, () => `Expected ${w(e)} to be valid numeric literal`), t;
		}
		if (e[0] === Z.call) {
			let [t, n, r] = e, i = this._expression(n), a = au.get(i.value) ?? i.value;
			(a === Fr || a === iu) && r[0] && this.tryMarkModified(r[0]);
			let o;
			if (Jt(a) && a[p]) {
				let t = a[p];
				o = r.map((n, r) => {
					let i = t.argTypes[r];
					if (!i) {
						let n = t.argTypes.length;
						throw new D(`Call '${w(e)}' is invalid, the function expected at most ${n} argument${n === 1 ? "" : "s"}`);
					}
					return this._expressionWithTypeSuggestion(n, i);
				});
			} else o = r.map((e) => this._expression(e));
			return this.call(a, o, i);
		}
		if (e[0] === Z.objectExpr) {
			let t = Array.isArray(e[1]) ? e[1] : Object.entries(e[1]).map(([e, t]) => [
				e,
				t,
				!1
			]), n = /* @__PURE__ */ new Map(), r = (e) => {
				let t = this._resolveObjectPropertyKey(e), r = n.get(t);
				if (r) throw new D(`Duplicate object property key found: '${En(r)}' and '${En(e)}'.`);
				return n.set(t, e), t;
			}, i = this.ctx.expectedType;
			if (i instanceof la) {
				let e = t.map((e) => {
					let t = r(e), n = e[1], a = i.accessProp(t), o;
					if (a) o = this._expressionWithTypeConversion(n, a.type);
					else {
						if (o = this._expression(n), o.dataType === y) throw new D(`Value '${O(o)}' of property '${t}' in object literal is of unknown type.`);
						a = i.provideProp(t, ht(Er(o.dataType)));
					}
					return [a.prop, o];
				}), n = Object.fromEntries(e), a = i.completeStruct, o = lr(this.ctx, a, n);
				return b(S`${this.ctx.resolve(i).value}(${o})`, a, "runtime");
			}
			if (g(i)) {
				let e = {}, n = [];
				for (let a of t) {
					let t = r(a), o = a[1], s = i.propTypes[t];
					if (s === void 0) {
						this._expression(o);
						continue;
					}
					let c = this._expressionWithTypeConversion(o, s);
					e[t] = c, c.possibleSideEffects && n.push(t);
				}
				for (let t of Object.keys(i.propTypes)) if (e[t] === void 0) throw new D(`Missing property ${t} in object literal for struct ${i}`);
				let a = Object.keys(i.propTypes).filter((t) => e[t].possibleSideEffects);
				n.some((e, t) => e !== a[t]);
				let o = lr(this.ctx, i, e);
				return b(S`${this.ctx.resolve(i).value}(${o})`, i, "runtime", o.some((e) => e.possibleSideEffects));
			}
			throw new D(`No target type could be inferred for object '${w(e)}', please wrap the object in the corresponding schema.`);
		}
		if (e[0] === Z.arrayExpr) {
			let [t, n] = e, r = this.ctx.expectedType, i, a;
			if (Fe(r)) {
				if (i = r.elementType, a = n.map((e) => this._expressionWithTypeConversion(e, i)), a.length !== r.elementCount) throw new D(`Cannot create value of type '${r}' from an array of length: ${a.length}`);
			} else {
				let t = n.map((e) => this._expression(e));
				if (t.length === 0) throw new D("Cannot infer the type of an empty array literal.");
				let r = sr(this.ctx, t);
				if (!r) throw new D(`Values '${w(e)}' cannot be automatically converted to a common type. Consider wrapping the array in an appropriate schema`);
				a = r, i = Er(a[0]?.dataType);
			}
			let o = fc(i, a.length), s = a.every((e) => e.origin === "constant");
			return b(new kr(o, a), o, s ? "constant" : "runtime", a.some((e) => e.possibleSideEffects));
		}
		if (e[0] === Z.conditionalExpr) {
			let [t, n, r, i] = e, a = this._expression(n), o = x(a);
			if (o) return o.value ? this._expression(r) : this._expression(i);
			{
				let t = cr(this.ctx, a, k, !1), n = this._expression(r), o = this._expression(i), [s, c] = sr(this.ctx, [n, o], Hl) ?? [];
				if (!s || !c || n.possibleSideEffects || o.possibleSideEffects || Et(n) && !Ye(n.dataType) || Et(o) && !Ye(o.dataType)) throw Error(`Ternary operator '${w(e)}' is invalid. For more complex branching, please use 'std.select' or if/else statements.`);
				return b(S`select(${c}, ${s}, ${t})`, s.dataType, "runtime", a.possibleSideEffects);
			}
		}
		if (e[0] === Z.stringLiteral) return b(e[1], y, "constant", !1);
		if (e[0] === Z.preUpdate) throw Error("Cannot use pre-updates in TypeGPU functions.");
		if (e[0] === Z.nullLiteral) return b(null, y, "constant", !1);
		ju(e);
	}
	declareGlobalConst(e) {
		let t = this.ctx.resolve(e.dataType).value, n = this.ctx.resolveSnippet(e.init).value;
		return this.ctx.addDeclaration(`const ${e.id}: ${t} = ${n};`, e.id), b(e.id, e.dataType, "constant-immutable-def");
	}
	declareGlobalVar(e) {
		let t = "";
		return e.group !== void 0 && (t += `@group(${e.group}) `), e.binding !== void 0 && (t += `@binding(${e.binding}) `), e.scope in Cu ? t += `var<${Cu[e.scope]}> ` : t += "var ", t += `${e.id}: ${this.ctx.resolve(e.dataType).value}`, this.ctx.addDeclaration(e.init ? `${t} = ${this.ctx.resolveSnippet(e.init).value};` : `${t};`, e.id), b(e.id, e.dataType, e.scope);
	}
	functionDefinition(e) {
		E(this.ctx.blockDepth === 1, "Expecting exactly 1 block(s) before going into the first function block scope");
		let t = this._block(e.body, !1), n = this.ctx.topFunctionScope;
		if (E(n, "Expected function scope to be present"), n.placeholderForVariable.size > 0) {
			let e = /* @__PURE__ */ new Map();
			for (let [t, r] of n.placeholderForVariable) e.set(r, n.modifiedVariables.has(t) ? "var" : "let");
			t.code = t.code.replace(/#VAR_\d+#/g, (t) => e.get(t) ?? "#ERR");
		}
		let r = e.determineReturnType(), i = e.args.filter((t) => t.used || e.functionType === "normal").map((e) => `${Ui(e.decoratedType)}${e.name}: ${this.ctx.resolve(e.decoratedType).value}`).join(", "), a = r.type === "void" ? `(${i}) ` : `(${i}) -> ${Ui(r)}${this.ctx.resolve(r).value} `, o = "";
		if (e.functionType === "compute") {
			if (!e.workgroupSize) throw Error("Compute shaders must have a workgroup size");
			o = `@compute @workgroup_size(${e.workgroupSize.join(", ")}) `;
		} else e.functionType === "vertex" ? o = "@vertex " : e.functionType === "fragment" && (o = "@fragment ");
		return `${o}fn ${e.name}${a}${t.code || "{}"}`;
	}
	emitTypeAnnotation(e) {
		return nu(this.ctx, e);
	}
	typeInstantiation(e, t) {
		return t.length === 1 && t[0]?.dataType === e ? b(S`${t[0]}`, e, Tt(t[0].origin), t[0].possibleSideEffects) : b(S`${this.ctx.resolve(e).value}(${t})`, e, t.every((e) => e.origin === "constant") ? "constant" : "runtime", t.some((e) => e.possibleSideEffects));
	}
	numericLiteral(e, t) {
		if (!Number.isFinite(e)) throw Error(`Value '${e}' (${t.type}) cannot be resolved due to WGSL's Finite Math Assumption (see: https://www.w3.org/TR/WGSL/#finite-math-assumption). This value might be a result of a comptime-evaluated operation.`);
		if (t.type === "abstractInt") return b(`${e}`, t, "constant", !1);
		if (t.type === "u32") return b(`${e}u`, t, "constant", !1);
		if (t.type === "i32") return b(`${e}i`, t, "constant", !1);
		let n = e.toExponential(), r = t.type === "abstractFloat" && Number.isInteger(e) ? `${e}.` : `${e}`, i = n.length < r.length ? n : r;
		return t.type === "f32" ? b(`${i}f`, t, "constant", !1) : t.type === "f16" ? b(`${i}h`, t, "constant", !1) : b(i, t, "constant", !1);
	}
	emitCall(e, t, n) {
		let r = t.map((e) => this.ctx.resolveSnippet(e).value).join(", "), i = n.map((e) => this.ctx.resolveSnippet(e).value).join(", ");
		return r.length > 0 ? `${e}<${r}>(${i})` : `${e}(${i})`;
	}
	_binaryOrAssignmentExpression(e) {
		let [t, n, r, i] = e, a = this._expression(n), o = this._expression(i);
		if (o.value instanceof Rr) throw new D(`Cannot assign a ref to an existing variable '${w(n)}', define a new variable instead.`);
		if (r === "==") throw Error("Please use the === operator instead of ==");
		if (r === "!=") throw Error("Please use the !== operator instead of !=");
		let s = _u[r], c = s && x(a), l = c && x(o);
		if (s && c && l) {
			let t = c.value, n = l.value;
			switch (r) {
				case "===": return b(t === n, k, "constant", !1);
				case "!==": return b(t !== n, k, "constant", !1);
			}
			if (typeof t != "number" || typeof n != "number") {
				let t = h(a.dataType) && h(o.dataType);
				throw new D(`Comparison '${w(e)}' requires numeric operands.${t ? ` For component-wise comparison, use 'std.${s}'.` : ""}`);
			}
			switch (r) {
				case "<": return b(t < n, k, "constant", !1);
				case "<=": return b(t <= n, k, "constant", !1);
				case ">": return b(t > n, k, "constant", !1);
				case ">=": return b(t >= n, k, "constant", !1);
			}
		}
		if (a.dataType === y) throw new D(`Left-hand side '${O(a)}' of '${r}' is of unknown type.`);
		if (o.dataType === y) throw new D(`Right-hand side '${O(o)}' of '${r}' is of unknown type.`);
		let u = Su[r];
		if (u) return u(this.ctx, [a, o]);
		let d, f;
		if (vu.includes(r)) {
			let t = a.dataType;
			if (!ke(t) && !Ae(t)) throw new D(`Expression: ${w(e)}\nLeft-hand side of '${r}' must be an integer or vector of integers.\nGot ${this.ctx.resolve(t).value}.`);
			let n = h(t) ? t.primitive : t;
			if ([">>>", ">>>="].includes(r) && n.type !== "u32") throw new D(`Expression: ${w(e)}\nLeft-hand side of '${r}' must be an unsigned integer or vector of unsigned integers.\nGot ${this.ctx.resolve(t).value}.\nUse ${r.slice(1)} instead.`);
			let i;
			if (h(t)) {
				let e = t.componentCount;
				i = e === 2 ? F : e === 3 ? R : V;
			} else i = A;
			f = cr(this.ctx, o, i, !1), d = a;
		} else {
			let e = t === Z.assignmentExpr ? [a.dataType] : void 0;
			[d, f] = sr(this.ctx, [a, o], e) ?? [a, o];
		}
		let p = bu(d.dataType, r, f.dataType);
		if (t === Z.assignmentExpr && (this.validateSnippetMutation(d, e), this.tryMarkModified(n), r === "=" && Et(o) && !Ye(o.dataType))) throw new D(`'${w(e)}' is invalid, because references cannot be assigned.\n-----\nTry '${w(n)} = ${this.ctx.resolve(ht(o.dataType)).value}(${w(i)})' to copy the value instead.\n-----`);
		if (s) {
			let t = ["===", "!=="].includes(r);
			if (!(Ke(d.dataType) && Ke(f.dataType) || t && Ge(d.dataType) && Ge(f.dataType))) {
				let n = h(d.dataType) && h(f.dataType);
				throw new D(`Comparison '${w(e)}' requires numeric${t ? " or boolean" : ""} operands. Got '${String(d.dataType)}' and '${String(f.dataType)}'.${n ? ` For component-wise comparison, use 'std.${s}'.` : ""}`);
			}
		}
		return b(this.emitBinaryOp(d, yu[r] ?? r, f), p, "runtime", t === Z.assignmentExpr || a.possibleSideEffects || o.possibleSideEffects);
	}
	emitBinaryOp(e, t, n) {
		let r = this.ctx.resolveSnippet(e).value, i = this.ctx.resolveSnippet(n).value;
		return hu.includes(t) ? `(${r} ${t} ${i})` : `${r} ${t} ${i}`;
	}
	_return(e) {
		let t = e[1];
		if (t !== void 0) {
			let n = this.ctx.topFunctionReturnType, r = n ? this._expressionWithTypeConversion(t, n) : this._expression(t);
			if (r.value === void 0 && We(r.dataType)) return this.ctx.reportReturnType(_e), `${this.ctx.pre}return;`;
			if (r.value instanceof Rr) throw new D(`Cannot return '${w(t)}' because it is a d.ref`);
			if (r.origin === "argument" && !Ye(r.dataType) && this.ctx.topFunctionScope?.functionType === "normal") throw new D(`'${w(e)}' is invalid, cannot return references to arguments. Copy the argument before returning it.`);
			if (!n && Et(r) && !Ye(r.dataType) && r.origin !== "local-def") {
				let e = w(t);
				throw new D(`'return ${e};' is invalid, cannot return references.
-----
Try 'return ${this.ctx.resolve(ht(r.dataType)).value}(${e});' instead.
-----`);
			}
			return r = cr(this.ctx, r, ht(r.dataType), !1), E(r.dataType !== y, "Return type should be known"), this.ctx.reportReturnType(r.dataType), S`${this.ctx.pre}return ${r};`;
		}
		return this.ctx.reportReturnType(_e), `${this.ctx.pre}return;`;
	}
	_letStatement(e) {
		let [t, n, r] = e, i = Iu(n);
		if (r === void 0) throw Error(`'${w(e)}' is invalid because all variables need initializers.`);
		let a = this._expression(r);
		if (a.value instanceof Rr) {
			let e = w(r);
			throw new D(`'let ${i} = ${e}' is invalid, cannot initialize 'let' variables with d.ref()
-----
- Try 'const ${i} = ${e}'.
-----`);
		}
		let o = a.dataType;
		if (o === y || We(o)) {
			let e = w(r), t = `let ${i}`;
			throw new D(`'${t} = ${e}' is invalid, cannot determine WGSL type of '${e}'${Eu(t, e, a.value)}`);
		}
		if (Du(o)) {
			let e = w(r);
			throw new D(`'let ${i} = ${e}' is invalid, because textures and samplers cannot be assigned to 'let' variable declarations.
-----
- Try 'const ${i} = ${e}' instead.
-----`);
		}
		if (Et(a) && !Ye(a.dataType)) {
			let e = w(r);
			throw new D(`'let ${i} = ${e}' is invalid, because references cannot be assigned to 'let' variable declarations.
-----
- Try 'let ${i} = ${this.ctx.resolve(ht(a.dataType)).value}(${e})' if you need to reassign '${i}' later
- Try 'const ${i} = ${e}' if you won't reassign '${i}' later.
-----`);
		}
		let s = Er(o), c = b(this.ctx.makeUniqueIdentifier(i, "block"), s, "local-def", !1);
		this.ctx.defineVariable(i, c);
		let l = cr(this.ctx, a, o, !1), u = this.ctx.resolveSnippet(l).value, d = this.ctx.topFunctionScope;
		E(d, `Expected function scope to be present for ${i}`);
		let f = `#VAR_${d.placeholderForVariable.size}#`;
		return d.placeholderForVariable.set(c, f), {
			code: this._emitVarDecl(f, c.value, s, u),
			definesInNearestScope: !0
		};
	}
	_constStatement(e) {
		let [t, n, r] = e, i = Iu(n);
		if (r === void 0) throw Error(`'${w(e)}' is invalid because all variables need initializers.`);
		let a = this._expression(r);
		if (a.value instanceof Rr) {
			if (a.value.addressable) {
				let e = w(r);
				throw new D(`'const ${i} = ${e}' is invalid, cannot store ${e} in a variable if it references another value. Copy the value passed into d.ref() instead, or inline ${e}.`);
			}
			let e = a.value.snippet, t = this.refVariable(i, Er(e.dataType));
			return {
				code: S`${this.ctx.pre}var ${t} = ${cr(this.ctx, e, e.dataType, !1)};`,
				definesInNearestScope: !0
			};
		}
		let o = Ye(a.dataType), s = "local-def", c = "<deferred>", l = a.dataType;
		if (l === y || We(l)) {
			let e = w(r), t = `const ${i}`;
			throw new D(`'${t} = ${e}' is invalid, cannot determine WGSL type of '${e}'${Eu(t, e, a.value)}`);
		}
		if (Du(l)) return this._aliasHandleStatement(i, a);
		if (a.origin === "argument") c = "let", s = o ? "local-def" : "argument";
		else if (a.origin === "constant-immutable-def") c = "const", s = "constant-immutable-def";
		else if (a.origin === "runtime-immutable-def") c = "let", s = "runtime-immutable-def";
		else if (o) c = a.origin === "constant" ? "const" : "let", s = "local-def";
		else if (!Et(a)) c = "<deferred>", s = "local-def";
		else return this._aliasConstStatement(i, r, a);
		let u = Er(l), d = b(this.ctx.makeUniqueIdentifier(i, "block"), u, s, !1);
		this.ctx.defineVariable(i, d);
		let f = cr(this.ctx, a, l, !1), p = this.ctx.resolveSnippet(f).value, ee;
		if (c === "<deferred>") {
			let e = this.ctx.topFunctionScope;
			E(e, `Expected function scope to be present for ${i}`), ee = `#VAR_${e.placeholderForVariable.size}#`, e.placeholderForVariable.set(d, ee);
		} else ee = c;
		return {
			code: this._emitVarDecl(ee, d.value, u, p),
			definesInNearestScope: !0
		};
	}
	_aliasHandleStatement(e, t) {
		return this.ctx.defineVariable(e, t), {
			code: "",
			definesInNearestScope: !1
		};
	}
	_aliasConstStatement(e, t, n) {
		let r = n.dataType;
		if (!Ie(r)) {
			let e = Mr(n.origin, Er(r));
			E(e !== void 0, `Creating pointer type from origin ${n.origin}`), r = e;
		}
		r = Nr(r), this.tryMarkModified(t);
		let i = Er(r), a = b(this.ctx.makeUniqueIdentifier(e, "block"), i, n.origin, !1);
		this.ctx.defineVariable(e, a);
		let o = cr(this.ctx, n, r, !1), s = this.ctx.resolveSnippet(o).value;
		return {
			code: this._emitVarDecl("let", a.value, i, s),
			definesInNearestScope: !0
		};
	}
	_statement(e) {
		if (Fu(e)) {
			let t = this.ctx.getById(Iu(e));
			if (t?.value instanceof mu) return this.ctx.resolveSnippet(t), {
				code: "",
				definesInNearestScope: !1
			};
		}
		if (Fu(e) || Lu(e)) throw new Vn(e);
		if (e[0] === Z.return) return {
			code: this._return(e),
			endsWithControlFlow: "return",
			definesInNearestScope: !1
		};
		if (e[0] === Z.if) {
			let [t, n, r, i] = e, a = this._expressionWithTypeConversion(n, k), o = x(a);
			if (typeof o?.value == "boolean") {
				let e = o.value ? r : i;
				return e === void 0 ? {
					code: "",
					definesInNearestScope: !1
				} : (Array.isArray(e) || (e = Nu(e)), e[0] === Z.block && e[1].length === 1 && e[1][0][0] === Z.if ? this._statement(e[1][0]) : e[0] === Z.if ? this._statement(e) : this._blockStatement(Nu(e)));
			}
			let s = this._block(Nu(r), !1), c = i ? this._block(Nu(i), !1).code : void 0;
			return c ? {
				code: S`\
${this.ctx.pre}if (${a}) ${s.code || "{}"}
${this.ctx.pre}else ${c}`,
				definesInNearestScope: !1
			} : {
				code: S`${this.ctx.pre}if (${a}) ${s.code || "{}"}`,
				definesInNearestScope: !1
			};
		}
		if (e[0] === Z.let) return this._letStatement(e);
		if (e[0] === Z.const) return this._constStatement(e);
		if (e[0] === Z.block) return this._blockStatement(e);
		if (e[0] === Z.for) {
			let [t, n, r, i, a] = e, o = this.#t;
			this.#t = [];
			try {
				this.ctx.pushBlockScope();
				let [e, t, o] = this.ctx.withResetIndentLevel(() => [
					n === null ? void 0 : this._statement(n).code,
					r === null ? void 0 : this._expressionWithTypeConversion(r, k),
					i === null ? void 0 : this._statement(i).code
				]), s = e ? e.slice(0, -1) : "", c = o ? o.slice(0, -1) : "", l = this._block(Nu(a), !1).code;
				return {
					code: S`${this.ctx.pre}for (${s}; ${t}; ${c}) ${l || "{}"}`,
					definesInNearestScope: !1
				};
			} finally {
				this.#t = o, this.ctx.popBlockScope();
			}
		}
		if (e[0] === Z.while) {
			let t = this.#t;
			this.#t = [];
			try {
				let [t, n, r] = e, i = this._expressionWithTypeConversion(n, k), a = this.ctx.resolveSnippet(i).value, o = this._block(Nu(r), !1).code;
				return {
					code: `${this.ctx.pre}while (${a}) ${o || "{}"}`,
					definesInNearestScope: !1
				};
			} finally {
				this.#t = t;
			}
		}
		if (e[0] === Z.forOf) {
			let [t, n, r, i] = e;
			if (n[0] !== Z.const) throw new D("Only `for (const ... of ... )` loops are supported");
			this.tryMarkModified(r);
			let a = !1, o = this.#t;
			try {
				this.ctx.pushBlockScope();
				let e = this._expression(r), t = e.value instanceof ru, s = t ? e.value.snippet : e, c = pu(this.ctx, s, t), l = Iu(n[1]), u = Nu(i);
				if (t) {
					let e = x(c.end);
					if (!e) throw Error("Cannot unroll loop. Length of iterable is unknown at comptime.");
					let { value: t } = s, n = lu(t) ? t.map((e) => Or(e)) : t instanceof kr ? t.elements : Array.from({ length: e.value }, (e, t) => du(s, b(t, A, "constant", !1)));
					if (n.length === 0) return {
						code: "",
						definesInNearestScope: !1
					};
					if (n.some((e) => !Et(e) && x(e) === void 0 && !Ye(e.dataType))) throw new D(`Cannot unroll '${w(r)}'. The elements of iterable are constructed in place but are not value types.`);
					let i = "", a, d = !1;
					for (let e = 0; e < n.length; e++) {
						let t = n[e];
						this.#t = [...o, e];
						let r = this._blockStatement(u, { [l]: t });
						if (d ||= r.definesInNearestScope, i += `${this.ctx.pre}// unrolled iteration ${this.#t.map((e) => `#${e}`).join(" / ")}\n${r.code}\n`, r.endsWithControlFlow !== void 0) {
							a = r.endsWithControlFlow;
							break;
						}
					}
					return {
						code: `${i}${this.ctx.pre}// ---`,
						endsWithControlFlow: a,
						definesInNearestScope: d
					};
				}
				this.#t = [];
				let d = this.ctx.makeUniqueIdentifier("i", "block"), f = S`${this.ctx.pre}for (var ${d} = ${c.start}; ${d} ${c.comparison} ${c.end}; ${d} += ${c.step})`, p = "";
				if (lu(s.value)) p = this._block(u, !1, { [l]: b(d, c.start.dataType, "runtime", !1) }).code;
				else {
					this.ctx.indent(), a = !0;
					let e = this.ctx.makeUniqueIdentifier(l, "block"), t = du(s, b(d, A, "runtime")), n = uu(t), r = fu(t, s);
					p = `{\n${S`${this.ctx.pre}${n} ${e} = ${cr(this.ctx, t, r, !1)};`}\n${this._blockStatement(u, { [l]: b(e, r, t.origin, !1) }).code}\n`, this.ctx.dedent(), p += `${this.ctx.pre}}`, a = !1;
				}
				return {
					code: S`${f} ${p.trim() || "{}"}`,
					definesInNearestScope: !1
				};
			} finally {
				a && this.ctx.dedent(), this.#t = o, this.ctx.popBlockScope();
			}
		}
		if (e[0] === Z.switch) {
			let [t, n, r] = e, i = this._expression(n), a = r.map(([e, t]) => [e === null ? Tu : this._expression(e), t]), o = !1, s = x(i), c = s && a.map(([e]) => x(e));
			if (s && c?.every((e) => e !== void 0)) {
				let e = c.findIndex((e) => e !== Tu && e?.value === s.value);
				if (e === -1 && (e = a.findIndex(([e]) => e === Tu)), e === -1) return {
					code: "",
					definesInNearestScope: !1
				};
				let t = a.slice(e).find(([, e]) => e.length !== 0)?.[1];
				if (t === void 0) return {
					code: "",
					definesInNearestScope: !1
				};
				t !== a.at(-1)?.[1] && (o = !0), i = b(0, A, "constant", !1), a = [[Tu, t]];
			}
			i = cr(this.ctx, i, [j, A]);
			let l = i.dataType;
			E(l !== y), a = a.map(([e, t]) => {
				if (e !== Tu && e.dataType === y) throw Error(`Failed to convert one of the switch tests to '${l.type}'`);
				return [e === Tu ? e : cr(this.ctx, e, [l]), t];
			});
			let u = a.map(([e, t]) => {
				this.ctx.pushBlockScope(), this.ctx.indent(), this.ctx.indent();
				try {
					return [e, t.map((e) => this._statement(e))];
				} finally {
					this.ctx.dedent(), this.ctx.dedent(), this.ctx.popBlockScope();
				}
			}), d = [], f = [];
			for (let [e, [t, n]] of u.entries()) f.push(t), (n.length > 0 || e === a.length - 1) && (d.push([f, n]), f = []);
			return a.forEach(([t], n) => {
				if (!Xt(t)) {
					let t = r[n]?.[0];
					throw E(t, "Expected node to be not nullish."), Error(`All of switch tests must be constant.
Test '${w(t)}' is not constant, making the following switch statement invalid.
This error may be caused by an implicit conversion.
${w(e)}`);
				}
			}), u.slice(0, o ? void 0 : -1).forEach(([t, n]) => {
				let r = n.at(-1);
				if (r && !r.endsWithControlFlow) throw Error(`Switch statement cannot have non-trivial fallthrough.
The following switch statement is invalid:
${w(e)}`);
			}), {
				code: this._emitSwitchStatement(i, d),
				definesInNearestScope: !1
			};
		}
		if (e[0] === Z.assignmentExpr) {
			let t = qn(this._binaryOrAssignmentExpression(e), e), n = this.ctx.resolveSnippet(t).value;
			return {
				code: `${this.ctx.pre}${n};`,
				definesInNearestScope: !1
			};
		}
		if (e[0] === Z.postUpdate) {
			let [t, n, r] = e, i = this._expression(r), a = this.ctx.resolveSnippet(i).value;
			return this.validateSnippetMutation(i, e), this.tryMarkModified(r), {
				code: `${this.ctx.pre}${a}${n};`,
				definesInNearestScope: !1
			};
		}
		if (e[0] === Z.continue) {
			if (this.#t.length > 0) throw new D("Cannot unroll loop containing `continue`");
			return {
				code: `${this.ctx.pre}continue;`,
				endsWithControlFlow: "continue",
				definesInNearestScope: !1
			};
		}
		if (e[0] === Z.break) {
			if (this.#t.length > 0) throw new D("Cannot unroll loop containing `break`");
			return {
				code: `${this.ctx.pre}break;`,
				endsWithControlFlow: "break",
				definesInNearestScope: !1
			};
		}
		if (e[0] === Z.numericLiteral || e[0] === Z.binaryExpr || e[0] === Z.unaryExpr || e[0] === Z.logicalExpr || e[0] === Z.arrayExpr || e[0] === Z.objectExpr || e[0] === Z.nullLiteral) throw new Vn(e);
		let t = this._expression(e), n = t.value !== void 0 && t.value !== null ? this.ctx.resolveSnippet(t).value : "";
		return {
			code: n ? `${this.ctx.pre}${n};` : "",
			definesInNearestScope: !1
		};
	}
	_resolveObjectPropertyKey(e) {
		if (!e[2]) return e[0];
		let t = x(this._expression(e[0]));
		if (!t) throw new D(`Computed object property key '${En(e)}' must be known at comptime.`);
		if (typeof t.value != "string") throw new D("Object property keys must be strings in TypeGPU functions.");
		return t.value;
	}
	tryMarkModified(e) {
		if (!e) return;
		let t = Pu(e);
		if (t !== void 0) {
			let e = this.ctx.getById(t), n = this.ctx.topFunctionScope;
			e && n && n.placeholderForVariable.has(e) && n.modifiedVariables.add(e);
		}
	}
	validateSnippetMutation(e, t) {
		if (e.value instanceof da) {
			if (e.value.base.value instanceof da) throw Error(`'${w(t)}' is invalid. Nested swizzle mutation is disallowed for JS consistency.`);
			Au(e.value.base.origin, t, x(e.value.base) !== void 0);
		} else Au(e.origin, t, x(e) !== void 0);
	}
}, ku = {
	constant: "the left side is a constant",
	"constant-immutable-def": "the left side is a constant",
	"runtime-immutable-def": "the left side is immutable",
	uniform: "uniform buffers cannot be mutated",
	readonly: "readonly buffers cannot be mutated",
	immediate: "immediate variables cannot be mutated",
	argument: "non-pointer arguments cannot be mutated",
	handle: "textures and samplers cannot be mutated"
};
function Au(e, t, n) {
	if (kt(e)) return;
	let r = n ? "the left side is immutable during shader execution. Try using tgpu.privateVar or buffers" : ku[e] ?? "the left side is not a reference to an existing value";
	throw new D(`'${w(t)}' is invalid, because ${r}.`);
}
function ju(e) {
	throw Error(`'${$e(e)}' was not handled by the WGSL generator.`);
}
function Mu(e) {
	return /^0x[0-9a-f]+$/i.test(e) ? Number.parseInt(e) : /^0b[01]+$/i.test(e) ? Number.parseInt(e.slice(2), 2) : Number.parseFloat(e);
}
function Nu(e) {
	return typeof e != "object" || e[0] !== Z.block ? [Z.block, [e]] : e;
}
function Pu(e) {
	let t = e;
	for (; Array.isArray(t) && (t[0] === Z.memberAccess || t[0] === Z.indexAccess);) t = t[1];
	if (Fu(t)) return Iu(t);
}
function Fu(e) {
	return typeof e == "string" || Array.isArray(e) && e[0] === Z.identifier;
}
function Iu(e) {
	return typeof e == "string" ? e : e[1];
}
function Lu(e) {
	return typeof e == "boolean" || Array.isArray(e) && e[0] === Z.booleanLiteral;
}
function Ru(e) {
	return typeof e == "boolean" ? e : e[1];
}
// node_modules/typed-binary/dist/io/measurer.js
var zu = class e {
	size = 0;
	isUnbounded = !1;
	get unbounded() {
		return this.size = NaN, this.isUnbounded = !0, this;
	}
	add(e) {
		return this.size += e, this;
	}
	fork() {
		let t = new e();
		return t.size = this.size, t.isUnbounded = this.isUnbounded, t;
	}
};
// node_modules/typed-binary/dist/util.js
// @__NO_SIDE_EFFECTS__
function Bu() {
	let e = /* @__PURE__ */ new Uint8Array(4), t = new Uint32Array(e.buffer);
	return t[0] = 1, e[0] === 0;
}
// @__NO_SIDE_EFFECTS__
function Vu() {
	return /* @__PURE__ */ Bu() ? "big" : "little";
}
// node_modules/typed-binary/dist/io/unwrapBuffer.js
// @__NO_SIDE_EFFECTS__
function Hu(e) {
	let t = 0, n = e;
	return n && "buffer" in n && "byteOffset" in n && (t += n.byteOffset, n = n.buffer), {
		buffer: n,
		byteOffset: t,
		byteLength: e.byteLength
	};
}
// node_modules/typed-binary/dist/io/bufferIOBase.js
var Uu = class {
	dataView;
	littleEndian;
	needsByteSwap;
	byteOffset = 0;
	endianness;
	constructor(e, t) {
		let { byteOffset: n = 0, endianness: r = "system" } = t ?? {};
		this.byteOffset = n;
		let i = /* @__PURE__ */ Vu();
		this.endianness = r === "system" ? i : r, this.littleEndian = this.endianness === "little", this.needsByteSwap = this.endianness !== i;
		let a = /* @__PURE__ */ Hu(e);
		this.byteOffset += a.byteOffset, this.dataView = new DataView(a.buffer);
	}
	get currentByteOffset() {
		return this.byteOffset;
	}
	seekTo(e) {
		this.byteOffset = e;
	}
	skipBytes(e) {
		this.byteOffset += e;
	}
}, Wu = class extends Uu {
	_cachedTextDecoder;
	get _textDecoder() {
		return this._cachedTextDecoder ||= new TextDecoder(void 0, { fatal: !0 }), this._cachedTextDecoder;
	}
	readBool() {
		return this.dataView.getUint8(this.byteOffset++) !== 0;
	}
	readByte() {
		return this.dataView.getUint8(this.byteOffset++);
	}
	readInt8() {
		return this.dataView.getInt8(this.byteOffset++);
	}
	readUint8() {
		return this.dataView.getUint8(this.byteOffset++);
	}
	readInt16() {
		let e = this.dataView.getInt16(this.byteOffset, this.littleEndian);
		return this.byteOffset += 2, e;
	}
	readUint16() {
		let e = this.dataView.getUint16(this.byteOffset, this.littleEndian);
		return this.byteOffset += 2, e;
	}
	readInt32() {
		let e = this.dataView.getInt32(this.byteOffset, this.littleEndian);
		return this.byteOffset += 4, e;
	}
	readUint32() {
		let e = this.dataView.getUint32(this.byteOffset, this.littleEndian);
		return this.byteOffset += 4, e;
	}
	readFloat16() {
		let e = this.dataView.getFloat16(this.byteOffset, this.littleEndian);
		return this.byteOffset += 2, e;
	}
	readFloat32() {
		let e = this.dataView.getFloat32(this.byteOffset, this.littleEndian);
		return this.byteOffset += 4, e;
	}
	readString() {
		let e = 0;
		for (; this.byteOffset + e < this.dataView.byteLength && this.dataView.getUint8(this.byteOffset + e++) !== 0;);
		let t = this._textDecoder.decode(new Uint8Array(this.dataView.buffer, this.byteOffset, e - 1));
		return this.byteOffset += e, t;
	}
	readSlice(e, t, n) {
		let r = /* @__PURE__ */ Hu(e), i = new Uint8Array(r.buffer, r.byteOffset + t), a = e.BYTES_PER_ELEMENT;
		if (this.needsByteSwap && a > 1) for (let e = 0; e < n; e += a) for (let t = a - 1; t >= 0; t--) i[e + t] = this.dataView.getUint8(this.byteOffset++);
		else i.set(new Uint8Array(this.dataView.buffer, this.byteOffset, n)), this.byteOffset += n;
	}
}, Gu = class extends Uu {
	_cachedTextEncoder;
	get _textEncoder() {
		return this._cachedTextEncoder ||= new TextEncoder(), this._cachedTextEncoder;
	}
	writeBool(e) {
		this.dataView.setUint8(this.byteOffset++, +!!e);
	}
	writeByte(e) {
		this.dataView.setUint8(this.byteOffset++, e);
	}
	writeInt8(e) {
		this.dataView.setInt8(this.byteOffset++, e);
	}
	writeUint8(e) {
		this.dataView.setUint8(this.byteOffset++, e);
	}
	writeInt16(e) {
		this.dataView.setInt16(this.byteOffset, e, this.littleEndian), this.byteOffset += 2;
	}
	writeUint16(e) {
		this.dataView.setUint16(this.byteOffset, e, this.littleEndian), this.byteOffset += 2;
	}
	writeInt32(e) {
		this.dataView.setInt32(this.byteOffset, e, this.littleEndian), this.byteOffset += 4;
	}
	writeUint32(e) {
		this.dataView.setUint32(this.byteOffset, e, this.littleEndian), this.byteOffset += 4;
	}
	writeFloat16(e) {
		this.dataView.setFloat16(this.byteOffset, e, this.littleEndian), this.byteOffset += 2;
	}
	writeFloat32(e) {
		this.dataView.setFloat32(this.byteOffset, e, this.littleEndian), this.byteOffset += 4;
	}
	writeString(e) {
		let t = this._textEncoder.encodeInto(e, new Uint8Array(this.dataView.buffer, this.byteOffset));
		this.byteOffset += t.written, this.dataView.setUint8(this.byteOffset++, 0);
	}
	writeSlice(e) {
		let t = /* @__PURE__ */ Hu(e), n = new Uint8Array(t.buffer, t.byteOffset, t.byteLength), r = e.BYTES_PER_ELEMENT;
		if (this.needsByteSwap && r > 1) for (let e = 0; e < n.length; e += r) for (let t = r - 1; t >= 0; t--) this.dataView.setUint8(this.byteOffset++, n[e + t]);
		else new Uint8Array(this.dataView.buffer, this.byteOffset).set(n), this.byteOffset += n.length;
	}
};
// node_modules/typegpu/data/alignIO.js
function Ku(e, t) {
	let n = "size" in e ? e.size : e.currentByteOffset, r = t - 1, i = n & r;
	"skipBytes" in e ? e.skipBytes(t - i & r) : e.add(t - i & r);
}
// node_modules/typegpu/data/offsets.js
var qu = /* @__PURE__ */ new WeakMap();
function Ju(e) {
	let t = qu.get(e);
	if (t) return t;
	let n = new zu(), r = {}, i;
	for (let t in e.propTypes) {
		let a = e.propTypes[t];
		if (a === void 0) throw Error(`Property ${t} is undefined in struct`);
		let o = n.size;
		Ku(n, yt(e) ? Ei(a) : Ti(a)), i && (i.padding = n.size - o);
		let s = U(a);
		r[t] = {
			offset: n.size,
			size: s
		}, i = r[t], n.add(s);
	}
	return i && (i.padding = U(e) - n.size), qu.set(e, r), r;
}
// node_modules/typegpu/data/isContiguous.js
function Yu(e) {
	return Li(e, "isContiguous");
}
// node_modules/typegpu/data/getLongestContiguousPrefix.js
function Xu(e) {
	return Li(e, "longestContiguousPrefix");
}
// node_modules/typegpu/data/offsetUtils.js
var Zu = Symbol("indirectOffset"), Qu = Symbol("indirectContiguous");
function $u(e, t) {
	return Number.isNaN(e) ? t : Math.min(e, t);
}
function ed(e) {
	return typeof e == "object" && !!e && Zu in e && Qu in e;
}
function td(e, t) {
	return {
		[Zu]: e,
		[Qu]: t
	};
}
function nd(e, t) {
	if (t === Zu) return e[Zu];
	if (t === Qu) return e[Qu];
}
function rd(e, t, n) {
	let r = mt(e);
	return h(r) ? od(r, td(t, n)) : Oe(r) ? cd(r, td(t, n)) : g(r) || yt(r) ? ud(r, td(t, n)) : Fe(r) || vt(r) ? ld(r, td(t, n)) : yi(r) ? sd(r, td(t, n)) : td(t, n);
}
function id(e, t = 0) {
	return rd(e, t, U(mt(e)));
}
var ad = {
	x: 0,
	y: 1,
	z: 2,
	w: 3,
	r: 0,
	g: 1,
	b: 2,
	a: 3,
	0: 0,
	1: 1,
	2: 2,
	3: 3
};
function od(e, t) {
	let n = t[Zu], r = e.componentCount, i = U(e.primitive);
	return new Proxy(t, { get(e, t) {
		let a = nd(e, t);
		if (a !== void 0) return a;
		if (typeof t != "string") return;
		let o = ad[t] ?? -1;
		if (o < 0 || o >= r) return;
		let s = o * i, c = Math.max(0, e[Qu] - s);
		return td(n + s, c);
	} });
}
function sd(e, t) {
	return new Proxy(t, { get(t, n) {
		let r = nd(t, n);
		if (r !== void 0) return r;
		if (typeof n == "string" && ad[n] !== void 0) throw Error(`memoryLayoutOf: accessing components of packed vertex format '${e.type}' is not supported.`);
	} });
}
function cd(e, t) {
	let [n, r] = e.type === "mat2x2f" ? [2, N] : e.type === "mat3x3f" ? [3, I] : [4, z], i = n * 4, a = n === 2 ? 8 : 16, o = n === 3, s = t[Qu], c = o ? td(t[Zu], $u(s, i)) : t, l = new Proxy(c, { get(e, c) {
		let l = nd(e, c);
		if (l !== void 0) return l;
		if (typeof c != "string") return;
		if (c === "length") return n;
		let u = Number(c);
		if (!Number.isInteger(u) || u < 0 || u >= n) return;
		let d = u * a, f = o ? i : Math.max(0, s - d);
		return od(r, td(t[Zu] + d, f));
	} });
	return new Proxy(c, { get(e, t) {
		let r = nd(e, t);
		if (r !== void 0) return r;
		if (typeof t != "string") return;
		if (t === "columns") return l;
		let c = Number(t);
		if (!Number.isInteger(c) || c < 0 || c * 4 >= n * a) return;
		let u = 4 * c;
		if (u % a === i) return;
		let d = Math.max(0, s - u), f = Math.floor(u / a) * a + i - u;
		return td(e[Zu] + u, o ? f : d);
	} });
}
function ld(e, t) {
	let n = e.elementType, r = U(mt(n)), i = Ii(e), a = i > r, o = Xu(n), s = t[Qu], c = Yu(e) ? t : td(t[Zu], $u(s, Xu(e)));
	return new Proxy(c, { get(t, c) {
		let l = nd(t, c);
		if (l !== void 0) return l;
		if (typeof c != "string") return;
		if (c === "length") return e.elementCount;
		let u = Number(c);
		if (!Number.isInteger(u) || u < 0 || u >= e.elementCount) return;
		let d = u * i, f = Math.max(0, s - d), p;
		return p = a ? $u(f, r) : !Yu(n) && u < e.elementCount - 1 ? r + o : f, rd(n, t[Zu] + d, p);
	} });
}
function ud(e, t) {
	let n = Ju(e), r = e.propTypes, i = Object.entries(r), a = U(e), o = t[Qu], s = Yu(e) ? t : td(t[Zu], $u(o, Xu(e))), c = /* @__PURE__ */ new Map(), l = 0, u = !1;
	for (let e = i.length - 1; e >= 0; e--) {
		let [t, r] = i[e], a = n[t], o = U(mt(r)), s = (a.padding ?? 0) === 0 && U(r) === o, d = 0, f = !1;
		if (s) {
			if (e === i.length - 1) f = !0;
			else {
				let [, t] = i[e + 1];
				Yu(t) ? (d = U(t) + l, f = u) : d = Xu(t);
			}
		}
		c.set(t, {
			offset: a.offset,
			localRemaining: o + d,
			runReachesEnd: f
		}), l = d, u = f;
	}
	return new Proxy(s, { get(e, t) {
		let n = nd(e, t);
		if (n !== void 0) return n;
		if (typeof t != "string") return;
		let i = c.get(t), s = r[t];
		if (!i || !s) return;
		let l = i.runReachesEnd ? i.localRemaining + Math.max(0, o - a) : i.localRemaining;
		return rd(s, e[Zu] + i.offset, l);
	} });
}
function dd(e, t) {
	if (!t) return {
		offset: 0,
		contiguous: Xu(e)
	};
	let n = t(id(e));
	if (ed(n)) return {
		offset: n[Zu],
		contiguous: n[Qu]
	};
	throw Error("memoryLayoutOf: accessor did not return a schema element. Make sure the accessor navigates to a field or element of the schema (e.g. `(s) => s.position.x`).");
}
// node_modules/typegpu/core/pipeline/pipelineUtils.js
function fd(e, t, n) {
	return e.flatMap((e, r) => {
		let i = t && r === t[0] ? t[1] : n?.get(e);
		return i ? [[e, i]] : [];
	});
}
function pd(e, t) {
	return e.flatMap((e) => {
		let n = t?.get(e);
		return n ? [[e, n]] : [];
	});
}
function md(e, t, n, r) {
	if (t + n > e) throw Error(`Buffer too small for ${r}. Required: ${n} bytes at offset ${t}, but buffer is only ${e} bytes.`);
	if (t % 4 != 0) throw Error(`Indirect buffer offset must be a multiple of 4. Got: ${t}`);
}
function hd(e, t, n, r) {
	if (Qt(e)) {
		let i = typeof t == "number" ? t : t?.offset ?? 0;
		return md(e.size, i, n, r), i;
	}
	let { offset: i, contiguous: a } = t ? typeof t == "number" ? {
		offset: t,
		contiguous: n
	} : t : dd(e.dataType);
	return md(U(e.dataType), i, n, r), i;
}
// node_modules/typegpu/data/compiledIO.js
var gd = "auto", _d;
function vd() {
	if (_d === void 0) try {
		Function("return true"), _d = !0;
	} catch {
		_d = !1;
	}
	return _d;
}
var yd = /* @__PURE__ */ new WeakMap(), bd = {
	u32: "u32",
	vec2u: "u32",
	vec3u: "u32",
	vec4u: "u32",
	u16: "u16",
	i32: "i32",
	vec2i: "i32",
	vec3i: "i32",
	vec4i: "i32",
	f32: "f32",
	vec2f: "f32",
	vec3f: "f32",
	vec4f: "f32",
	f16: "f16",
	vec2h: "f16",
	vec3h: "f16",
	vec4h: "f16",
	mat2x2f: "f32",
	mat3x3f: "f32",
	mat4x4f: "f32"
}, xd = {
	uint8: "u8",
	uint8x2: "u8",
	uint8x4: "u8",
	sint8: "i8",
	sint8x2: "i8",
	sint8x4: "i8",
	unorm8: "u8",
	unorm8x2: "u8",
	unorm8x4: "u8",
	snorm8: "i8",
	snorm8x2: "i8",
	snorm8x4: "i8",
	uint16: "u16",
	uint16x2: "u16",
	uint16x4: "u16",
	sint16: "i16",
	sint16x2: "i16",
	sint16x4: "i16",
	unorm16: "u16",
	unorm16x2: "u16",
	unorm16x4: "u16",
	snorm16: "i16",
	snorm16x2: "i16",
	snorm16x4: "i16",
	float16: "f16",
	float16x2: "f16",
	float16x4: "f16",
	float32: "f32",
	float32x2: "f32",
	float32x3: "f32",
	float32x4: "f32",
	uint32: "u32",
	uint32x2: "u32",
	uint32x3: "u32",
	uint32x4: "u32",
	sint32: "i32",
	sint32x2: "i32",
	sint32x3: "i32",
	sint32x4: "i32"
}, Sd = {
	u32: "setUint32",
	i32: "setInt32",
	f32: "setFloat32",
	u16: "setUint16",
	i16: "setInt16",
	f16: "setFloat16",
	u8: "setUint8",
	i8: "setInt8"
}, Cd = {
	unorm8: (e) => `Math.round(${e} * 255)`,
	unorm8x2: (e) => `Math.round(${e} * 255)`,
	unorm8x4: (e) => `Math.round(${e} * 255)`,
	snorm8: (e) => `Math.round(${e} * 127)`,
	snorm8x2: (e) => `Math.round(${e} * 127)`,
	snorm8x4: (e) => `Math.round(${e} * 127)`,
	unorm16: (e) => `Math.round(${e} * 65535)`,
	unorm16x2: (e) => `Math.round(${e} * 65535)`,
	unorm16x4: (e) => `Math.round(${e} * 65535)`,
	snorm16: (e) => `Math.round(${e} * 32767)`,
	snorm16x2: (e) => `Math.round(${e} * 32767)`,
	snorm16x4: (e) => `Math.round(${e} * 32767)`
}, wd = {
	"unorm10-10-10-2": {
		writeFunction: "setUint32",
		generator: (e, t) => `output.setUint32(${e}, ((Math.round(${t}.x*1023)&0x3FF)<<22)|((Math.round(${t}.y*1023)&0x3FF)<<12)|((Math.round(${t}.z*1023)&0x3FF)<<2)|(Math.round(${t}.w*3)&3), littleEndian);\n`
	},
	"unorm8x4-bgra": {
		writeFunction: "setUint8",
		generator: (e, t) => [
			"z",
			"y",
			"x",
			"w"
		].map((n, r) => `output.setUint8((${e} + ${r}), Math.round(${t}.${n} * 255), littleEndian);\n`).join("")
	}
};
function Td(e, t, n, r = 0, i = !1) {
	let a = (e, t, n) => i ? `if (${t} < endOffset) { output.${e}(${t}, ${n}, littleEndian); }\n` : `output.${e}(${t}, ${n}, littleEndian);\n`, o = (e, t) => i ? `if (${e} < endOffset) {\n${t}}\n` : t;
	function s(e, t, n, r) {
		let c = [
			"i",
			"j",
			"k"
		][r] || `i${r}`;
		if (Le(e) || Ue(e) || bt(e)) return s(e.inner, t, n, r);
		if (g(e) || yt(e)) return Object.entries(Ju(e)).map(([i, a]) => {
			let o = e.propTypes[i];
			return o ? s(o, `(${t} + ${a.offset})`, `${n}.${i}`, r) : "";
		}).join("");
		if (Fe(e) || vt(e)) {
			if (e.elementCount === 0) throw Error("Cannot write using a runtime-sized schema.");
			let a = Ii(e), o = e.elementCount * a, l = i ? `Math.min(${n}.byteLength, Math.max(0, endOffset - (${t})))` : `Math.min(${n}.byteLength, ${o})`, u = `if (ArrayBuffer.isView(${n})) {\n`;
			return u += `  new Uint8Array(output.buffer).set(new Uint8Array(${n}.buffer, ${n}.byteOffset, ${l}), output.byteOffset + (${t}));\n`, u += "} else {\n", u += `for (let ${c} = 0; ${c} < ${e.elementCount}; ${c}++) {\n`, i && (u += `if ((${t} + ${c} * ${a}) >= endOffset) return;\n`), u += s(e.elementType, `(${t} + ${c} * ${a})`, `${n}[${c}]`, r + 1), u += "}\n", u += "}\n", u;
		}
		if (h(e)) {
			if (Ce(e)) throw Error("Compiled writers do not support boolean vectors");
			let r = bd[e.type], i = U(e.primitive), o = Sd[r];
			return Array.from({ length: e.componentCount }, (e, r) => a(o, `(${t} + ${r * i})`, `${n}[${r}]`)).join("");
		}
		if (Oe(e)) {
			let r = Sd[bd[e.type]], i = Te(e) ? 2 : Ee(e) ? 3 : 4, o = [
				"x",
				"y",
				"z",
				"w"
			], s = Di(i, 2);
			return Array.from({ length: i * s }, (e, c) => {
				let l = Math.floor(c / s), u = c % s, d = `(${t} + ${c * 4})`;
				if (u >= i) return a(r, d, "0");
				let f = l * i + u;
				return a(r, d, `ArrayBuffer.isView(${n}) ? ${n}[${c}] : Array.isArray(${n}) ? ${n}[${f}] : ${n}.columns[${l}].${o[u]}`);
			}).join("");
		}
		if (yi(e)) {
			let r = e.type;
			if (r in wd) {
				let e = wd[r];
				return o(`(${t})`, e.generator(t, n));
			}
			let i = xd[r], s = Sd[i], c = _i[r], l = h(c) ? c.componentCount : 1, u = i === "u8" || i === "i8" ? 1 : i === "u16" || i === "i16" || i === "f16" ? 2 : 4, d = [
				"x",
				"y",
				"z",
				"w"
			], f = Cd[r];
			return Array.from({ length: l }, (e, r) => {
				let i = l === 1 ? n : `${n}.${d[r]}`, o = f ? f(i) : i;
				return a(s, `(${t} + ${r * u})`, o);
			}).join("");
		}
		if (!Object.hasOwn(bd, e.type)) throw Error(`Primitive ${e.type} is unsupported by compiled writer`);
		let l = bd[e.type];
		return a(Sd[l], t, n);
	}
	return s(e, t, n, r);
}
function Ed(e) {
	if (gd === "disabled" || !vd()) return;
	let t = yd.get(e);
	if (t) return t;
	try {
		let t = Td(e, "offset", "value", 0, !1), n = `if (offset > 0 || endOffset < output.byteLength) {\n${Td(e, "offset", "value", 0, !0)}} else {\n${t}}\n`, r = Function("output", "offset", "value", "littleEndian=true", "endOffset=output.byteLength", n);
		return yd.set(e, r), r;
	} catch {}
}
// node_modules/typegpu/data/float16Conversion.js
function Dd(e, t) {
	e.writeUint16(vr(t));
}
function Od(e) {
	return yr(e.readUint16());
}
// node_modules/typegpu/data/dataIO.js
function kd(e, t, n) {
	let r = e.currentByteOffset;
	for (let [i, { offset: a }] of Object.entries(Ju(t))) {
		let o = t.propTypes[i];
		e.seekTo(r + a), Pd(e, o, n[i]);
	}
	e.seekTo(r + U(t));
}
function Ad(e, t, n) {
	if (t.elementCount === 0) throw Error("Cannot write using a runtime-sized schema.");
	let r = e.currentByteOffset, i = Ii(t);
	for (let a = 0; a < Math.min(t.elementCount, n.length); a++) e.seekTo(r + a * i), Pd(e, t.elementType, n[a]);
	e.seekTo(r + U(t));
}
function jd(e, t) {
	let n = e.currentByteOffset, r = {};
	for (let [i, { offset: a }] of Object.entries(Ju(t))) e.seekTo(n + a), r[i] = Id(e, t.propTypes[i]);
	return e.seekTo(n + U(t)), r;
}
function Md(e, t) {
	if (t.elementCount === 0) throw Error("Cannot read using a runtime-sized schema.");
	let n = e.currentByteOffset, r = Ii(t), i = [];
	for (let a = 0; a < t.elementCount; a++) {
		e.seekTo(n + a * r);
		let o = Id(e, t.elementType);
		i.push(o);
	}
	return e.seekTo(n + U(t)), i;
}
var Nd = {
	bool() {
		throw Error("Booleans are not host-shareable");
	},
	f32(e, t, n) {
		e.writeFloat32(n);
	},
	f16(e, t, n) {
		Dd(e, n);
	},
	i32(e, t, n) {
		e.writeInt32(n);
	},
	u32(e, t, n) {
		e.writeUint32(n);
	},
	u16(e, t, n) {
		e.writeUint16(n);
	},
	vec2f(e, t, n) {
		e.writeFloat32(n[0]), e.writeFloat32(n[1]);
	},
	vec2h(e, t, n) {
		Dd(e, n[0]), Dd(e, n[1]);
	},
	vec2i(e, t, n) {
		e.writeInt32(n[0]), e.writeInt32(n[1]);
	},
	vec2u(e, t, n) {
		e.writeUint32(n[0]), e.writeUint32(n[1]);
	},
	"vec2<bool>"() {
		throw Error("Booleans are not host-shareable");
	},
	vec3f(e, t, n) {
		e.writeFloat32(n[0]), e.writeFloat32(n[1]), e.writeFloat32(n[2]);
	},
	vec3h(e, t, n) {
		Dd(e, n[0]), Dd(e, n[1]), Dd(e, n[2]);
	},
	vec3i(e, t, n) {
		e.writeInt32(n[0]), e.writeInt32(n[1]), e.writeInt32(n[2]);
	},
	vec3u(e, t, n) {
		e.writeUint32(n[0]), e.writeUint32(n[1]), e.writeUint32(n[2]);
	},
	"vec3<bool>"() {
		throw Error("Booleans are not host-shareable");
	},
	vec4f(e, t, n) {
		e.writeFloat32(n[0]), e.writeFloat32(n[1]), e.writeFloat32(n[2]), e.writeFloat32(n[3]);
	},
	vec4h(e, t, n) {
		Dd(e, n[0]), Dd(e, n[1]), Dd(e, n[2]), Dd(e, n[3]);
	},
	vec4i(e, t, n) {
		e.writeInt32(n[0]), e.writeInt32(n[1]), e.writeInt32(n[2]), e.writeInt32(n[3]);
	},
	vec4u(e, t, n) {
		e.writeUint32(n[0]), e.writeUint32(n[1]), e.writeUint32(n[2]), e.writeUint32(n[3]);
	},
	"vec4<bool>"() {
		throw Error("Booleans are not host-shareable");
	},
	mat2x2f(e, t, n) {
		for (let t = 0; t < n.length; ++t) e.writeFloat32(n[t]);
	},
	mat3x3f(e, t, n) {
		if (n instanceof Float32Array || we(n)) for (let t = 0; t < n.length; ++t) e.writeFloat32(n[t]);
		else for (let t = 0; t < 3; ++t) {
			for (let r = 0; r < 3; ++r) e.writeFloat32(n[3 * t + r]);
			e.writeFloat32(0);
		}
	},
	mat4x4f(e, t, n) {
		for (let t = 0; t < n.length; ++t) e.writeFloat32(n[t]);
	},
	struct: kd,
	array: Ad,
	ptr() {
		throw Error("Pointers are not host-shareable");
	},
	atomic(e, t, n) {
		Nd[t.inner.type]?.(e, t, n);
	},
	decorated(e, t, n) {
		let r = e.currentByteOffset;
		Nd[t.inner?.type]?.(e, t.inner, n), e.seekTo(r + U(t));
	},
	uint8(e, t, n) {
		e.writeUint8(n);
	},
	uint8x2(e, t, n) {
		e.writeUint8(n.x), e.writeUint8(n.y);
	},
	uint8x4(e, t, n) {
		e.writeUint8(n.x), e.writeUint8(n.y), e.writeUint8(n.z), e.writeUint8(n.w);
	},
	sint8(e, t, n) {
		e.writeInt8(n);
	},
	sint8x2(e, t, n) {
		e.writeInt8(n.x), e.writeInt8(n.y);
	},
	sint8x4(e, t, n) {
		e.writeInt8(n.x), e.writeInt8(n.y), e.writeInt8(n.z), e.writeInt8(n.w);
	},
	unorm8(e, t, n) {
		e.writeUint8(Math.round(n * 255));
	},
	unorm8x2(e, t, n) {
		e.writeUint8(Math.round(n.x * 255)), e.writeUint8(Math.round(n.y * 255));
	},
	unorm8x4(e, t, n) {
		e.writeUint8(Math.round(n.x * 255)), e.writeUint8(Math.round(n.y * 255)), e.writeUint8(Math.round(n.z * 255)), e.writeUint8(Math.round(n.w * 255));
	},
	snorm8(e, t, n) {
		e.writeInt8(Math.round(n * 127));
	},
	snorm8x2(e, t, n) {
		e.writeInt8(Math.round(n.x * 127)), e.writeInt8(Math.round(n.y * 127));
	},
	snorm8x4(e, t, n) {
		e.writeInt8(Math.round(n.x * 127)), e.writeInt8(Math.round(n.y * 127)), e.writeInt8(Math.round(n.z * 127)), e.writeInt8(Math.round(n.w * 127));
	},
	uint16(e, t, n) {
		e.writeUint16(n);
	},
	uint16x2(e, t, n) {
		e.writeUint16(n.x), e.writeUint16(n.y);
	},
	uint16x4(e, t, n) {
		e.writeUint16(n.x), e.writeUint16(n.y), e.writeUint16(n.z), e.writeUint16(n.w);
	},
	sint16(e, t, n) {
		e.writeInt16(n);
	},
	sint16x2(e, t, n) {
		e.writeInt16(n.x), e.writeInt16(n.y);
	},
	sint16x4(e, t, n) {
		e.writeInt16(n.x), e.writeInt16(n.y), e.writeInt16(n.z), e.writeInt16(n.w);
	},
	unorm16(e, t, n) {
		e.writeUint16(Math.round(n * 65535));
	},
	unorm16x2(e, t, n) {
		e.writeUint16(Math.round(n.x * 65535)), e.writeUint16(Math.round(n.y * 65535));
	},
	unorm16x4(e, t, n) {
		e.writeUint16(Math.round(n.x * 65535)), e.writeUint16(Math.round(n.y * 65535)), e.writeUint16(Math.round(n.z * 65535)), e.writeUint16(Math.round(n.w * 65535));
	},
	snorm16(e, t, n) {
		e.writeInt16(Math.round(n * 32767));
	},
	snorm16x2(e, t, n) {
		e.writeInt16(Math.round(n.x * 32767)), e.writeInt16(Math.round(n.y * 32767));
	},
	snorm16x4(e, t, n) {
		e.writeInt16(Math.round(n.x * 32767)), e.writeInt16(Math.round(n.y * 32767)), e.writeInt16(Math.round(n.z * 32767)), e.writeInt16(Math.round(n.w * 32767));
	},
	float16(e, t, n) {
		Dd(e, n);
	},
	float16x2(e, t, n) {
		Dd(e, n.x), Dd(e, n.y);
	},
	float16x4(e, t, n) {
		Dd(e, n.x), Dd(e, n.y), Dd(e, n.z), Dd(e, n.w);
	},
	float32(e, t, n) {
		e.writeFloat32(n);
	},
	float32x2(e, t, n) {
		e.writeFloat32(n.x), e.writeFloat32(n.y);
	},
	float32x3(e, t, n) {
		e.writeFloat32(n.x), e.writeFloat32(n.y), e.writeFloat32(n.z);
	},
	float32x4(e, t, n) {
		e.writeFloat32(n.x), e.writeFloat32(n.y), e.writeFloat32(n.z), e.writeFloat32(n.w);
	},
	uint32(e, t, n) {
		e.writeUint32(n);
	},
	uint32x2(e, t, n) {
		e.writeUint32(n.x), e.writeUint32(n.y);
	},
	uint32x3(e, t, n) {
		e.writeUint32(n.x), e.writeUint32(n.y), e.writeUint32(n.z);
	},
	uint32x4(e, t, n) {
		e.writeUint32(n.x), e.writeUint32(n.y), e.writeUint32(n.z), e.writeUint32(n.w);
	},
	sint32(e, t, n) {
		e.writeInt32(n);
	},
	sint32x2(e, t, n) {
		e.writeInt32(n.x), e.writeInt32(n.y);
	},
	sint32x3(e, t, n) {
		e.writeInt32(n.x), e.writeInt32(n.y), e.writeInt32(n.z);
	},
	sint32x4(e, t, n) {
		e.writeInt32(n.x), e.writeInt32(n.y), e.writeInt32(n.z), e.writeInt32(n.w);
	},
	"unorm10-10-10-2"(e, t, n) {
		let r = 0;
		r |= (Math.round(n.x * 1023) & 1023) << 22, r |= (Math.round(n.y * 1023) & 1023) << 12, r |= (Math.round(n.z * 1023) & 1023) << 2, r |= Math.round(n.w * 3) & 3, e.writeUint32(r);
	},
	"unorm8x4-bgra"(e, t, n) {
		e.writeUint8(Math.round(n.z * 255)), e.writeUint8(Math.round(n.y * 255)), e.writeUint8(Math.round(n.x * 255)), e.writeUint8(Math.round(n.w * 255));
	},
	disarray: Ad,
	unstruct: kd,
	"loose-decorated"(e, t, n) {
		let r = e.currentByteOffset;
		return (0, Nd[t.inner?.type])?.(e, t.inner, n), e.seekTo(r + U(t)), n;
	}
};
function Pd(e, t, n) {
	if (ArrayBuffer.isView(n)) {
		let r = n, i = U(t), a = e.currentByteOffset;
		e.writeSlice(new Uint8Array(r.buffer, r.byteOffset, Math.min(r.byteLength, i))), e.seekTo(a + i);
		return;
	}
	let r = Nd[t.type];
	if (!r) throw Error(`Cannot write data of type '${t.type}'.`);
	r(e, t, n);
}
var Fd = {
	bool() {
		throw Error("Booleans are not host-shareable");
	},
	f32(e) {
		return e.readFloat32();
	},
	f16(e) {
		return Od(e);
	},
	i32(e) {
		return e.readInt32();
	},
	u32(e) {
		return e.readUint32();
	},
	u16(e) {
		return e.readUint16();
	},
	vec2f(e) {
		return N(e.readFloat32(), e.readFloat32());
	},
	vec3f(e) {
		return I(e.readFloat32(), e.readFloat32(), e.readFloat32());
	},
	vec4f(e) {
		return z(e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32());
	},
	vec2h(e) {
		return si(Od(e), Od(e));
	},
	vec3h(e) {
		return li(Od(e), Od(e), Od(e));
	},
	vec4h(e) {
		return di(Od(e), Od(e), Od(e), Od(e));
	},
	vec2i(e) {
		return P(e.readInt32(), e.readInt32());
	},
	vec3i(e) {
		return L(e.readInt32(), e.readInt32(), e.readInt32());
	},
	vec4i(e) {
		return B(e.readInt32(), e.readInt32(), e.readInt32(), e.readInt32());
	},
	vec2u(e) {
		return F(e.readUint32(), e.readUint32());
	},
	vec3u(e) {
		return R(e.readUint32(), e.readUint32(), e.readUint32());
	},
	vec4u(e) {
		return V(e.readUint32(), e.readUint32(), e.readUint32(), e.readUint32());
	},
	"vec2<bool>"() {
		throw Error("Booleans are not host-shareable");
	},
	"vec3<bool>"() {
		throw Error("Booleans are not host-shareable");
	},
	"vec4<bool>"() {
		throw Error("Booleans are not host-shareable");
	},
	mat2x2f(e) {
		return Pa(e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32());
	},
	mat3x3f(e) {
		let t = () => {
			let t = e.readFloat32();
			return e.readFloat32(), t;
		};
		return Fa(e.readFloat32(), e.readFloat32(), t(), e.readFloat32(), e.readFloat32(), t(), e.readFloat32(), e.readFloat32(), t());
	},
	mat4x4f(e) {
		return Ia(e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32());
	},
	struct: jd,
	array: Md,
	ptr() {
		throw Error("Pointers are not host-shareable");
	},
	atomic(e, t) {
		return Id(e, t.inner);
	},
	decorated(e, t) {
		let n = e.currentByteOffset, r = Id(e, t.inner);
		return e.seekTo(n + U(t)), r;
	},
	uint8: (e) => e.readUint8(),
	uint8x2: (e) => F(e.readUint8(), e.readUint8()),
	uint8x4: (e) => V(e.readUint8(), e.readUint8(), e.readUint8(), e.readUint8()),
	sint8: (e) => e.readInt8(),
	sint8x2: (e) => P(e.readInt8(), e.readInt8()),
	sint8x4: (e) => B(e.readInt8(), e.readInt8(), e.readInt8(), e.readInt8()),
	unorm8: (e) => e.readUint8() / 255,
	unorm8x2: (e) => N(e.readUint8() / 255, e.readUint8() / 255),
	unorm8x4: (e) => z(e.readUint8() / 255, e.readUint8() / 255, e.readUint8() / 255, e.readUint8() / 255),
	snorm8: (e) => e.readInt8() / 127,
	snorm8x2: (e) => N(e.readInt8() / 127, e.readInt8() / 127),
	snorm8x4: (e) => z(e.readInt8() / 127, e.readInt8() / 127, e.readInt8() / 127, e.readInt8() / 127),
	uint16: (e) => e.readUint16(),
	uint16x2: (e) => F(e.readUint16(), e.readUint16()),
	uint16x4: (e) => V(e.readUint16(), e.readUint16(), e.readUint16(), e.readUint16()),
	sint16: (e) => e.readInt16(),
	sint16x2: (e) => P(e.readInt16(), e.readInt16()),
	sint16x4: (e) => B(e.readInt16(), e.readInt16(), e.readInt16(), e.readInt16()),
	unorm16: (e) => e.readUint16() / 65535,
	unorm16x2: (e) => N(e.readUint16() / 65535, e.readUint16() / 65535),
	unorm16x4: (e) => z(e.readUint16() / 65535, e.readUint16() / 65535, e.readUint16() / 65535, e.readUint16() / 65535),
	snorm16: (e) => e.readInt16() / 32767,
	snorm16x2: (e) => N(e.readInt16() / 32767, e.readInt16() / 32767),
	snorm16x4: (e) => z(e.readInt16() / 32767, e.readInt16() / 32767, e.readInt16() / 32767, e.readInt16() / 32767),
	float16(e) {
		return Od(e);
	},
	float16x2: (e) => N(Od(e), Od(e)),
	float16x4: (e) => z(Od(e), Od(e), Od(e), Od(e)),
	float32: (e) => e.readFloat32(),
	float32x2: (e) => N(e.readFloat32(), e.readFloat32()),
	float32x3: (e) => I(e.readFloat32(), e.readFloat32(), e.readFloat32()),
	float32x4: (e) => z(e.readFloat32(), e.readFloat32(), e.readFloat32(), e.readFloat32()),
	uint32: (e) => e.readUint32(),
	uint32x2: (e) => F(e.readUint32(), e.readUint32()),
	uint32x3: (e) => R(e.readUint32(), e.readUint32(), e.readUint32()),
	uint32x4: (e) => V(e.readUint32(), e.readUint32(), e.readUint32(), e.readUint32()),
	sint32: (e) => e.readInt32(),
	sint32x2: (e) => P(e.readInt32(), e.readInt32()),
	sint32x3: (e) => L(e.readInt32(), e.readInt32(), e.readInt32()),
	sint32x4: (e) => B(e.readInt32(), e.readInt32(), e.readInt32(), e.readInt32()),
	"unorm10-10-10-2"(e) {
		let t = e.readUint32();
		return z((t >>> 22) / 1023, (t >> 12 & 1023) / 1023, (t >> 2 & 1023) / 1023, (t & 3) / 3);
	},
	"unorm8x4-bgra"(e) {
		let t = e.readByte() / 255, n = e.readByte() / 255;
		return z(e.readByte() / 255, n, t, e.readByte() / 255);
	},
	unstruct: jd,
	disarray: Md,
	"loose-decorated"(e, t) {
		let n = e.currentByteOffset, r = Id(e, t.inner);
		return e.seekTo(n + U(t)), r;
	}
};
function Id(e, t) {
	let n = Fd[t.type];
	if (!n) throw Error(`Cannot read data of type '${t.type}'.`);
	return n(e, t);
}
var Ld = /* @__PURE__ */ Vu();
function Rd(e, t, n) {
	let r = U(t), i = e?.startOffset ?? 0, a;
	Fe(t) && Array.isArray(n) ? a = n.length * Ii(t) : (ArrayBuffer.isView(n) || n instanceof ArrayBuffer) && (a = n.byteLength);
	let o = a === void 0 ? void 0 : Math.min(i + a, r);
	return {
		startOffset: i,
		endOffset: e?.endOffset ?? o ?? r
	};
}
function zd(e, t, n, r) {
	let { startOffset: i, endOffset: a } = Rd(r, t, n);
	if (n instanceof ArrayBuffer || ArrayBuffer.isView(n)) {
		let t = n instanceof ArrayBuffer ? new Uint8Array(n) : new Uint8Array(n.buffer, n.byteOffset, n.byteLength), r = a - i, o = Math.min(t.byteLength, r);
		new Uint8Array(e).set(t.subarray(0, o), i);
		return;
	}
	let o = new DataView(e), s = Ld === "little", c = Ed(t);
	if (c) try {
		c(o, i, n, s, a);
		return;
	} catch {}
	let l = new Gu(e);
	l.seekTo(i), Pd(l, t, n);
}
function Bd(e, t) {
	return Id(new Wu(e), t);
}
// node_modules/typegpu/data/partialIO.js
function Vd(e, t) {
	if (t == null) return t;
	if (g(e) || yt(e)) {
		let n = {}, r = t;
		for (let t of Object.keys(e.propTypes)) {
			let i = e.propTypes[t], a = r[t];
			a !== void 0 && i && (n[t] = Vd(i, a));
		}
		return n;
	}
	if (Fe(e) || vt(e)) {
		let n = e, r = {};
		for (let { idx: e, value: i } of t) r[e] = Vd(n.elementType, i);
		return r;
	}
	return t;
}
var Hd = /* @__PURE__ */ Vu() === "little";
function Ud(e, t, n, r) {
	let i = U(e);
	if (i === 0 || t == null) return [];
	let a = n ?? new ArrayBuffer(i), o = new Gu(a), s = new DataView(a), c = [], l = [];
	function u(e, t, n, r) {
		if (t == null) return;
		if (g(e) || yt(e)) {
			let i = Ju(e);
			for (let [a, o] of Object.entries(i)) {
				let i = t[a], s = e.propTypes[a];
				i !== void 0 && s && u(s, i, n + o.offset, o.padding ?? r);
			}
			return;
		}
		if (Fe(e) || vt(e)) {
			let i = e, o = Ii(i), s = o - U(i.elementType);
			if (ArrayBuffer.isView(t)) {
				let e = Math.min(t.byteLength, i.elementCount * o);
				l.push(() => {
					new Uint8Array(a, n, e).set(new Uint8Array(t.buffer, t.byteOffset, e));
				}), c.push({
					start: n,
					end: n + e,
					padding: r
				});
				return;
			}
			if (Array.isArray(t)) {
				for (let e = 0; e < Math.min(i.elementCount, t.length); e++) u(i.elementType, t[e], n + e * o, s);
				return;
			}
			let d = Fe(e) && i.elementCount === 0 ? Math.max(0, Math.floor((a.byteLength - n - U(i.elementType)) / o) + 1) : i.elementCount, f = t;
			for (let e of Object.keys(f)) {
				let t = Number(e);
				if (Number.isNaN(t) || String(t) !== e) throw Error(`'${e}' is not a valid array index.`);
				if (!Number.isInteger(t) || t < 0 || t >= d) throw Error(`Index ${e} is out of bounds for an array of ${d} elements.`);
				u(i.elementType, f[e], n + t * o, s);
			}
			return;
		}
		let i = U(e), d = Ed(e);
		l.push(() => {
			d ? d(s, n, t, Hd, n + i) : (o.seekTo(n), Pd(o, e, t));
		}), c.push({
			start: n,
			end: n + i,
			padding: r
		});
	}
	u(e, t, 0);
	let d = [], f = null;
	for (let e of c) f && e.start === f.end + (f.padding ?? 0) ? f = {
		start: f.start,
		end: e.end,
		padding: e.padding
	} : (f && d.push(f), f = e);
	f && d.push(f);
	let p = d.map(({ start: e, end: t }) => ({
		start: e,
		end: t,
		uploadSize: r?.(e, t) ?? t - e
	}));
	for (let e of l) e();
	return p.map(({ start: e, end: t, uploadSize: n }) => ({
		gpuOffset: e,
		data: new Uint8Array(a, e, t - e).slice(),
		uploadSize: n
	}));
}
function Wd(e, t, n) {
	let r = Ud(t, n, e), i = new Uint8Array(e);
	for (let { data: e, gpuOffset: t } of r) i.set(e, t);
}
// node_modules/typegpu/extension.js
var Gd = class e extends Error {
	constructor(t) {
		super(`Resource '${_(t) ?? "<unnamed>"}' cannot be bound as 'storage'. Use .$usage('storage') to allow it.`), Object.setPrototypeOf(this, e.prototype);
	}
};
// node_modules/typegpu/core/buffer/bufferBinding.js
function Kd(e) {
	return e instanceof Xd;
}
function qd(e) {
	return Kd(e) && e.resourceType === "uniform";
}
function Jd(e) {
	return Kd(e) && e.resourceType === "mutable";
}
function Yd(e) {
	return Kd(e) && e.resourceType === "readonly";
}
var Xd = class e {
	[i];
	[o];
	resourceType;
	static {
		e.prototype[r] = !0, rs(is(e.prototype, {
			asString() {
				return `${this.resourceType}BufferBinding:${_(this) ?? "<unnamed>"}`;
			},
			resolve(e) {
				let t = this.buffer.dataType, n = e.makeUniqueIdentifier(_(this), "global"), { group: r, binding: i } = e.allocateFixedEntry(this.resourceType === "uniform" ? { uniform: t } : {
					storage: t,
					access: this.resourceType
				}, this.buffer);
				return e.gen.declareGlobalVar({
					group: r,
					binding: i,
					scope: this.resourceType,
					id: n,
					dataType: t,
					init: void 0
				});
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, this.buffer.dataType, this.resourceType, !1);
			} },
			simulateMode: {
				get(e) {
					return e.buffers.has(this.buffer) || e.buffers.set(this.buffer, mn(this.buffer.dataType, this.buffer.initial)), e.buffers.get(this.buffer);
				},
				set(e, t) {
					e.buffers.set(this.buffer, t);
				}
			},
			normalMode: {
				get() {
					throw new Bn(an() ? `Cannot access ${String(this.buffer)}. TypeGPU functions that depends on GPU resources need to be part of a compute dispatch, draw call or simulation` : ".$ is inaccessible during normal JS execution. Try `.read()`");
				},
				set() {
					throw new Bn(an() ? `Cannot access ${String(this.buffer)}. TypeGPU functions that depends on GPU resources need to be part of a compute dispatch, draw call or simulation` : ".$ is inaccessible during normal JS execution. Try `.write()`");
				}
			}
		});
	}
	constructor(e, t) {
		this.resourceType = e, this[o] = t, this[i] = {
			type: e,
			buffer: t,
			label: void 0
		};
	}
	get buffer() {
		return this[i].buffer;
	}
	$name(e) {
		return v(this, e), this;
	}
	write(e, t) {
		this.buffer.write(e, t);
	}
	writePartial(e) {
		this.buffer.writePartial(e);
	}
	patch(e) {
		this.buffer.patch(e);
	}
	read() {
		return this.buffer.read();
	}
}, Zd = /* @__PURE__ */ new WeakMap();
function Qd(e) {
	if (!tn(e)) throw Error(`Cannot call as('mutable') on ${e}, as it is not allowed to be used as storage. To allow it, call .$usage('storage') when creating the buffer.`);
	let t = Zd.get(e);
	return t || (t = new Xd("mutable", e), Zd.set(e, t)), t;
}
var $d = /* @__PURE__ */ new WeakMap();
function ef(e) {
	if (!tn(e)) throw Error(`Cannot call as('readonly') on ${e}, as it is not allowed to be used as storage. To allow it, call .$usage('storage') when creating the buffer.`);
	let t = $d.get(e);
	return t || (t = new Xd("readonly", e), $d.set(e, t)), t;
}
var tf = /* @__PURE__ */ new WeakMap();
function nf(e) {
	if (!en(e)) throw Error(`Cannot call as('uniform') on ${e}, as it is not allowed to be used as a uniform. To allow it, call .$usage('uniform') when creating the buffer.`);
	let t = tf.get(e);
	return t || (t = new Xd("uniform", e), tf.set(e, t)), t;
}
// node_modules/typegpu/core/sampler/sampler.js
function rf(e, t) {
	return new lf(Ul(), e, t);
}
function af(e, t) {
	return new lf(Wl(), e, t);
}
function of(e) {
	let t = e;
	return t?.resourceType === "sampler" && !!t[r];
}
function sf(e) {
	let t = e;
	return t?.resourceType === "sampler-comparison" && !!t[r];
}
var cf = class e {
	[r] = { materialize: void 0 };
	resourceType;
	schema;
	#e;
	static {
		rs(is(e.prototype, {
			asString() {
				return `${this.resourceType}:${_(this) ?? "<unnamed>"}`;
			},
			resolve(e) {
				let t = e.makeUniqueIdentifier(_(this), "global"), n = e.allocateLayoutEntry(this.#e.layout);
				return e.gen.declareGlobalVar({
					group: n,
					binding: this.#e.idx,
					scope: "handle",
					id: t,
					dataType: this.schema,
					init: void 0
				});
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, this.schema, "handle", !1);
			} },
			normalMode: { get() {
				throw Error("Direct access to sampler values is possible only as part of a compute dispatch or draw call.");
			} }
		});
	}
	constructor(e, t) {
		this.schema = e, this.#e = t, this.resourceType = e.type === "sampler_comparison" ? "sampler-comparison" : "sampler", v(this, t.key);
	}
}, lf = class e {
	[r];
	[i];
	resourceType;
	schema;
	#e;
	static {
		rs(is(e.prototype, {
			asString() {
				return `${this.resourceType}:${_(this) ?? "<unnamed>"}`;
			},
			resolve(e) {
				let t = e.makeUniqueIdentifier(_(this), "global"), { group: n, binding: r } = e.allocateFixedEntry(this.schema.type === "sampler_comparison" ? { sampler: "comparison" } : { sampler: this.#e ? "filtering" : "non-filtering" }, this);
				return e.gen.declareGlobalVar({
					group: n,
					binding: r,
					scope: "handle",
					id: t,
					dataType: this.schema,
					init: void 0
				});
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, this.schema, "handle", !1);
			} },
			normalMode: { get() {
				throw Error("Direct access to sampler values is possible only as part of a compute dispatch or draw call.");
			} }
		});
	}
	constructor(e, t, n) {
		this.schema = e, this.resourceType = e.type === "sampler_comparison" ? "sampler-comparison" : "sampler", this[i] = {
			type: this.resourceType,
			device: n.device,
			props: t,
			raw: void 0,
			label: void 0
		}, this[r] = {
			root: n,
			materialize: () => {
				let e = this[i];
				return e.raw ||= e.device.createSampler({
					...e.props,
					label: _(this) ?? "<unnamed>"
				}), e.raw;
			}
		}, this.#e = t.minFilter === "linear" || t.magFilter === "linear" || t.mipmapFilter === "linear";
	}
	$name(e) {
		return v(this, e), this;
	}
}, uf = class {
	resourceType = "external-texture";
	[r] = !0;
	schema;
	#e;
	constructor(e, t) {
		this.schema = e, this.#e = t, v(this, t.key);
	}
	[u](e) {
		let t = e.makeUniqueIdentifier(_(this), "global"), n = e.allocateLayoutEntry(this.#e.layout);
		return e.addDeclaration(`@group(${n}) @binding(${this.#e.idx}) var ${t}: ${e.resolve(this.schema).value};`, t), b(t, Ts(), "handle");
	}
	get [a]() {
		let e = this.schema;
		return new Proxy({
			[r]: !0,
			get [c]() {
				return b(this, e, "handle", !1);
			},
			[l]: qt,
			[u]: (e) => e.resolve(this),
			toString: () => `textureExternal:${_(this) ?? "<unnamed>"}.$`
		}, ts);
	}
	get $() {
		if (dn()) return this[a];
		throw Error("Direct access to texture views values is possible only as part of a compute dispatch or draw call. Try .read() or .write() instead");
	}
	toString() {
		return `textureExternal:${_(this) ?? "<unnamed>"}`;
	}
}, df = {
	channelType: M,
	vectorType: z,
	sampleTypes: ["depth", "unfilterable-float"],
	texelBlockSize: "non-copyable"
}, ff = {
	channelType: M,
	vectorType: z,
	sampleTypes: ["depth", "unfilterable-float"],
	texelBlockSize: 2
}, pf = {
	channelType: M,
	vectorType: z,
	sampleTypes: ["depth", "unfilterable-float"],
	texelBlockSize: 4
}, mf = {
	channelType: A,
	vectorType: V,
	sampleTypes: ["uint"],
	texelBlockSize: 1
}, hf = /* @__PURE__ */ new Map();
function gf(e) {
	let t = hf.get(e);
	return t === void 0 && (t = _f(e), hf.set(e, t)), t;
}
function _f(e) {
	let t = bf(e), n = vf(e), r = e.includes("stencil");
	return {
		channelType: t,
		vectorType: t === A ? V : t === j ? B : z,
		texelBlockSize: xf(e),
		blockDimensions: Sf(e),
		sampleTypes: Cf(e),
		canRenderAttachment: yf(e),
		...n && { depthAspect: n },
		...r && { stencilAspect: mf }
	};
}
function vf(e) {
	if (e === "depth16unorm") return ff;
	if (e === "depth32float" || e === "depth32float-stencil8") return pf;
	if (e === "depth24plus" || e === "depth24plus-stencil8") return df;
}
function yf(e) {
	return !(e.startsWith("bc") || e.startsWith("etc2") || e.startsWith("eac") || e.startsWith("astc") || e === "rgb9e5ufloat");
}
function bf(e) {
	return e === "stencil8" || e.includes("uint") ? A : e.includes("sint") ? j : M;
}
function xf(e) {
	let [, t, n] = e.match(/^(rgba|bgra|rg|r)(8|16|32)/) ?? [];
	return t && n ? t.length * Number(n) / 8 : e === "stencil8" ? 1 : e === "depth16unorm" ? 2 : e === "depth32float" ? 4 : e === "depth32float-stencil8" ? 5 : e === "depth24plus" || e === "depth24plus-stencil8" ? "non-copyable" : /^(bc[14]-|etc2-rgb8|eac-r11)/.test(e) ? 8 : /^(bc|astc-|etc2-rgba|eac-rg)/.test(e) ? 16 : 4;
}
function Sf(e) {
	let t = /^astc-(\d+)x(\d+)-/.exec(e);
	return t ? [Number(t[1]), Number(t[2])] : e.startsWith("bc") || e.startsWith("etc2-") || e.startsWith("eac-") ? [4, 4] : [1, 1];
}
function Cf(e) {
	return e === "stencil8" || e.includes("uint") ? ["uint"] : e.includes("sint") ? ["sint"] : e.includes("depth") ? ["depth", "unfilterable-float"] : /^(r|rg|rgba)16(u|s)norm$/.test(e) ? ["unfilterable-float"] : ["float", "unfilterable-float"];
}
var wf = /* @__PURE__ */ new Set([
	"r32float",
	"rg32float",
	"rgba32float"
]);
function Tf(e, t) {
	return wf.has(t) && !e.features.has("float32-filterable") ? ["unfilterable-float"] : gf(t).sampleTypes;
}
// node_modules/typegpu/core/texture/textureWrite.js
function Ef([e = 0, t = 0, n = 0] = []) {
	return {
		x: e,
		y: t,
		z: n
	};
}
function Df({ size: e, dimension: t }, n) {
	let r = (e = 1) => Math.max(1, e >> n);
	return [
		r(e[0]),
		r(e[1]),
		t === "3d" ? r(e[2]) : e[2] ?? 1
	];
}
function Of([e, t, n], { blockDimensions: [r, i], texelBlockSize: a }) {
	let o = Math.ceil(e / r), s = Math.ceil(t / i), c = [
		o * r,
		s * i,
		n
	];
	if (a === "non-copyable") return {
		extent: c,
		dataLayout: void 0
	};
	let l = o * a;
	return {
		extent: c,
		dataLayout: {
			bytesPerRow: l,
			rowsPerImage: s,
			byteSize: l * s * n
		}
	};
}
function kf(e, t) {
	let [n, r] = Df(e, t.mipLevel ?? 0), [i = 0, a = 0] = t.origin ?? [], [o = n - i, s = r - a] = t.size ?? [];
	return [o, s];
}
function Af(e) {
	let { videoWidth: t, videoHeight: n } = e;
	if (t && n) return [t, n];
	let { naturalWidth: r, naturalHeight: i } = e;
	if (r && i) return [r, i];
	let { codedWidth: a, codedHeight: o } = e;
	if (a && o) return [a, o];
	let { width: s, height: c } = e;
	if (s && c) return [s, c];
	throw Error("Cannot determine dimensions of the provided image source.");
}
function jf(e, t) {
	return e[0] === t[0] && e[1] === t[1];
}
function Mf(e, t, n, r = n.origin?.[2] ?? 0) {
	let [i = 0, a = 0] = n.origin ?? [], [o = 0, s = 0] = n.sourceOrigin ?? [], [c, l] = Af(t), [u = c - o, d = l - s] = n.sourceSize ?? [], f = [u, d], p = kf(e, n);
	if (n.fit === "clip") f = p = [Math.min(f[0], p[0]), Math.min(f[1], p[1])];
	else if (n.fit !== "stretch" && !jf(f, p)) throw Error(`Texture write source size ${f.join("x")} does not match target size ${p.join("x")}. Pass fit: 'stretch' to scale the source or fit: 'clip' to copy the overlapping region.`);
	return {
		source: t,
		sourceOrigin: {
			x: o,
			y: s
		},
		sourceSize: f,
		origin: {
			x: i,
			y: a,
			z: r
		},
		size: p,
		mipLevel: n.mipLevel ?? 0,
		options: n
	};
}
// node_modules/typegpu/core/texture/textureUtils.js
var Nf = "\nstruct VertexOutput {\n  @builtin(position) pos: vec4f,\n  @location(0) uv: vec2f,\n}\n\n@vertex\nfn vs_main(@builtin(vertex_index) i: u32) -> VertexOutput {\n  const pos = array(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3));\n  const uv = array(vec2f(0, 1), vec2f(2, 1), vec2f(0, -1));\n  return VertexOutput(vec4f(pos[i], 0, 1), uv[i]);\n}", Pf = (e) => `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  return textureSample(src, samp, uv)${e ? `.${e.repeat(4)}` : ""};
}`, Ff = "\n@group(0) @binding(0) var src: texture_2d<f32>;\n@group(0) @binding(1) var samp: sampler;\n\n@fragment\nfn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\n  let r = textureGather(0, src, samp, uv);\n  let g = textureGather(1, src, samp, uv);\n  let b = textureGather(2, src, samp, uv);\n  let a = textureGather(3, src, samp, uv);\n  return vec4f(dot(r, vec4f(0.25)), dot(g, vec4f(0.25)), dot(b, vec4f(0.25)), dot(a, vec4f(0.25)));\n}", If = {
	r: 1,
	g: 2,
	b: 4,
	a: 8
}, Lf = /* @__PURE__ */ new WeakMap();
function Rf(e, t, n) {
	let r = Lf.get(e);
	return r || (r = /* @__PURE__ */ new Map(), Lf.set(e, r)), r.has(t) || r.set(t, n()), r.get(t);
}
function zf(e) {
	Lf.delete(e);
}
function Bf(e, t, { format: n, filterable: r, filter: i = "linear", channel: a }, o, s, c) {
	let l = r ? "float" : "unfilterable-float", u = Rf(e, `layout:${l}`, () => e.createBindGroupLayout({ entries: [{
		binding: 0,
		visibility: GPUShaderStage.FRAGMENT,
		texture: { sampleType: l }
	}, {
		binding: 1,
		visibility: GPUShaderStage.FRAGMENT,
		sampler: { type: r ? "filtering" : "non-filtering" }
	}] })), d = Rf(e, `pipeline:${n}:${l}:${a ? `${a.from}${a.to}` : ""}`, () => e.createRenderPipeline({
		layout: Rf(e, `pipelineLayout:${l}`, () => e.createPipelineLayout({ bindGroupLayouts: [u] })),
		vertex: { module: Rf(e, "vertex", () => e.createShaderModule({ code: Nf })) },
		fragment: {
			module: Rf(e, `fragment:${l}:${a?.from ?? ""}`, () => e.createShaderModule({ code: r ? Pf(a?.from) : Ff })),
			targets: [a ? {
				format: n,
				writeMask: If[a.to]
			} : { format: n }]
		}
	})), f = Rf(e, `sampler:${r && i}`, () => e.createSampler(r ? {
		magFilter: i,
		minFilter: i
	} : {})), p = e.createBindGroup({
		layout: u,
		entries: [{
			binding: 0,
			resource: o
		}, {
			binding: 1,
			resource: f
		}]
	}), ee = t.beginRenderPass({ colorAttachments: [s] });
	c && (ee.setViewport(...c, 0, 1), ee.setScissorRect(...c)), ee.setPipeline(d), ee.setBindGroup(0, p), ee.draw(3), ee.end();
}
function Vf(e, t, n) {
	let r = e.dimension === "3d";
	return e.createView({
		dimension: r ? "3d" : "2d",
		baseMipLevel: t,
		mipLevelCount: 1,
		baseArrayLayer: r ? 0 : n,
		arrayLayerCount: 1
	});
}
function Hf(e, t, n, r) {
	return {
		view: Vf(e, t, n),
		...e.dimension === "3d" && { depthSlice: n },
		loadOp: r,
		storeOp: "store"
	};
}
function Uf(e, t, n = 0, r) {
	if (t.dimension !== "2d") throw Error("Mipmap generation only supports 2D textures.");
	let { format: i } = t, a = Tf(e, i), o = a.includes("float");
	if (!o && !a.includes("unfilterable-float")) throw Error(`Cannot generate mipmaps for format '${i}': only float formats are supported.`);
	if (!gf(i).canRenderAttachment) throw Error(`Cannot generate mipmaps for format '${i}': format does not support render attachments.`);
	let s = r ?? t.mipLevelCount - n, c = e.createCommandEncoder();
	for (let r = 0; r < t.depthOrArrayLayers; r++) for (let a = n; a < n + s - 1; a++) Bf(e, c, {
		format: i,
		filterable: o
	}, Vf(t, a, r), Hf(t, a + 1, r, "clear"));
	e.queue.submit([c.finish()]);
}
function Wf(e, t, n, r) {
	let i = e.createCommandEncoder();
	for (let e of r) {
		let r = t.dimension === "3d" ? Math.max(1, t.depthOrArrayLayers >> e) : t.depthOrArrayLayers;
		for (let a = 0; a < r; a++) i.beginRenderPass({ colorAttachments: [{
			...Hf(t, e, a, "clear"),
			clearValue: [...n]
		}] }).end();
	}
	e.queue.submit([i.finish()]);
}
function Gf(e, t, n, r) {
	let { flipY: i = !1, premultipliedAlpha: a = !1, colorSpace: o = "srgb" } = t.options;
	e.queue.copyExternalImageToTexture({
		source: t.source,
		origin: t.sourceOrigin,
		flipY: i
	}, {
		...n,
		premultipliedAlpha: a,
		colorSpace: o
	}, r);
}
function Kf(e, t, n) {
	let r = e.createTexture({
		size: t.sourceSize,
		format: n,
		usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
	});
	return Gf(e, t, { texture: r }, t.sourceSize), r;
}
function qf(e) {
	return e.endsWith("-srgb") ? e : e.endsWith("8unorm") ? "rgba8unorm" : "rgba16float";
}
function Jf(e, t, n) {
	let r = (e) => !e.channel && jf(e.sourceSize, e.size), i = /* @__PURE__ */ new Map();
	for (let a of n) r(a) && t.dimension === "2d" ? Gf(e, a, {
		texture: t,
		mipLevel: a.mipLevel,
		origin: a.origin
	}, a.size) : i.set(a.source, [...i.get(a.source) ?? [], a]);
	for (let n of i.values()) {
		let i = e.createCommandEncoder(), a;
		for (let o of n) r(o) ? (a ??= Kf(e, o, t.format), i.copyTextureToTexture({ texture: a }, {
			texture: t,
			mipLevel: o.mipLevel,
			origin: o.origin
		}, [...o.size, 1])) : (a ??= Kf(e, o, qf(t.format)), Bf(e, i, {
			format: t.format,
			filterable: !0,
			filter: o.options.filter,
			channel: o.channel
		}, a.createView(), Hf(t, o.mipLevel, o.origin.z, "load"), [
			o.origin.x,
			o.origin.y,
			...o.size
		]));
		e.queue.submit([i.finish()]), a?.destroy();
	}
}
// node_modules/typegpu/core/texture/texture.js
function Yf(e) {
	return {
		dimension: e.dimension ?? "2d",
		sampleType: gf(e.format).channelType,
		multisampled: (e.sampleCount ?? 1) !== 1
	};
}
function Xf(e, t, n) {
	return new ep(e, t, n);
}
function Zf(e) {
	return e?.resourceType === "texture" && !!e[r];
}
function Qf(e) {
	return e?.resourceType === "texture-view" && !!e[r];
}
function $f(e, t) {
	let n = e, r = n[i];
	r.flags = t, r.flagsOverridden = !0, n.usableAsSampled = !0, n.usableAsStorage = !0, n.usableAsRender = !0;
}
var ep = class {
	[r];
	[i];
	resourceType = "texture";
	usableAsSampled = !1;
	usableAsStorage = !1;
	usableAsRender = !1;
	#e;
	#t = !1;
	#n;
	constructor(e, t, n) {
		this.#n = n === void 0, this[i] = {
			type: "texture",
			device: t.device,
			props: e,
			flags: GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
			flagsOverridden: !1,
			usages: [],
			raw: n,
			label: void 0
		}, this.#e = gf(e.format), this[r] = {
			root: t,
			materialize: () => {
				if (this.#t) throw Error("This texture has been destroyed");
				let e = this[i];
				if (!e.raw) {
					let t = e.props;
					e.raw = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(e.device.createTexture({
						label: _(this) ?? "<unnamed>",
						format: t.format,
						size: t.size,
						usage: e.flags,
						dimension: t.dimension ?? "2d",
						viewFormats: t.viewFormats ?? [],
						mipLevelCount: t.mipLevelCount ?? 1,
						sampleCount: t.sampleCount ?? 1
					}), "raw");
				}
				return e.raw;
			}
		};
	}
	get props() {
		return this[i].props;
	}
	$name(e) {
		return v(this, e), this;
	}
	$usage(...e) {
		let t = this[i];
		if (t.flagsOverridden) throw Error("Cannot call $usage() after $overrideFlags().");
		let n = e.includes("storage"), r = e.includes("sampled"), a = e.includes("render"), o = e.includes("transient"), s = (r ? GPUTextureUsage.TEXTURE_BINDING : 0) | (n ? GPUTextureUsage.STORAGE_BINDING : 0), c = GPUTextureUsage.TRANSIENT_ATTACHMENT | GPUTextureUsage.RENDER_ATTACHMENT, l = t.flags | s | (a ? GPUTextureUsage.RENDER_ATTACHMENT : 0), u = o || !!(t.flags & GPUTextureUsage.TRANSIENT_ATTACHMENT), d = !!(l & (GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING));
		if (u && d) throw Error("Transient texture usage cannot be combined with 'sampled' or 'storage'.");
		t.flags = o ? c : l, this.usableAsStorage ||= n, this.usableAsSampled ||= r, this.usableAsRender ||= a || o;
		for (let n of e) t.usages.includes(n) || t.usages.push(n);
		return this;
	}
	$overrideFlags(e) {
		if (!this.#n) throw Error("Cannot override flags of a texture that is not managed by TypeGPU.");
		return $f(this, e), this;
	}
	createView(e, t) {
		let n = t, r = {
			type: "texture-view",
			texture: this,
			descriptor: n
		};
		return e === "render" ? new rp({
			...r,
			schema: e
		}) : new tp({
			...r,
			schema: e ?? cs(Yf(this.props))
		});
	}
	#r(e = 0) {
		let { extent: t, dataLayout: n } = Of(Df(this.props, e), this.#e);
		if (!n) throw Error(`Cannot clear texture with format '${this.props.format}': this format has no defined byte layout.`);
		let { bytesPerRow: a, rowsPerImage: o, byteSize: s } = n;
		this[i].device.queue.writeTexture({
			texture: this[r].materialize(),
			mipLevel: e
		}, new Uint8Array(s), {
			bytesPerRow: a,
			rowsPerImage: o
		}, t);
	}
	clear(e = "all", t = "all") {
		let n = (e) => e === "all" ? [...Array(this.props.mipLevelCount ?? 1).keys()] : [e];
		if (typeof e != "object") for (let t of n(e)) this.#r(t);
		else {
			if (!this.usableAsRender) throw Error("texture.clear(color) requires 'render' usage. Add it via the $usage('render') method.");
			Wf(this[i].device, this[r].materialize(), e, n(t));
		}
	}
	generateMipmaps(e = 0, t) {
		if (!this.usableAsRender) throw Error("generateMipmaps called without specifying 'render' usage. Add it via the $usage('render') method.");
		let n = t ?? (this.props.mipLevelCount ?? 1) - e;
		if (!(n <= 1)) {
			if (e >= (this.props.mipLevelCount ?? 1)) throw Error(`Base mip level ${e} is out of range. Texture has ${this.props.mipLevelCount ?? 1} mip levels.`);
			Uf(this[i].device, this[r].materialize(), e, n);
		}
	}
	write(e, t = {}) {
		if (e instanceof ArrayBuffer || ArrayBuffer.isView(e)) {
			this.#i(e, typeof t == "number" ? { mipLevel: t } : t);
			return;
		}
		if (!this.usableAsRender) throw Error("texture.write(...) with image sources requires 'render' usage. Add it via the $usage('render') method.");
		let n = t, a = Array.isArray(e) ? e : [e], o = n.origin?.[2] ?? 0, s = Df(this.props, n.mipLevel ?? 0)[2];
		Jf(this[i].device, this[r].materialize(), a.slice(0, s - o).map((e, t) => Mf(this.props, e, n, o + t)));
	}
	async writeAsync(e, t = {}) {
		let [n, r] = kf(this.props, t), i = await createImageBitmap(e, t.fit === "stretch" ? {
			resizeWidth: n,
			resizeHeight: r,
			resizeQuality: t.filter === "nearest" ? "pixelated" : "high"
		} : void 0);
		try {
			this.write(i, t);
		} finally {
			i.close();
		}
	}
	#i(e, t) {
		let n = t.mipLevel ?? 0, [a, o, s] = Df(this.props, n), c = Ef(t.origin), l = t.size?.[0] ?? a - c.x, u = t.size?.[1] ?? o - c.y, d = t.size?.[2] ?? s - c.z, { extent: f, dataLayout: p } = Of([
			l,
			u,
			d
		], this.#e);
		if (!p) throw Error(`Cannot write raw data to texture with format '${this.props.format}': this format has no defined byte layout.`);
		let [ee, m] = this.#e.blockDimensions;
		if (t.size?.[0] !== void 0 && l % ee !== 0 || t.size?.[1] !== void 0 && u % m !== 0) throw Error(`Write size ${l}x${u} is not a multiple of the ${ee}x${m} block size of format '${this.props.format}'.`);
		let { bytesPerRow: te, rowsPerImage: ne, byteSize: re } = p;
		if (e.byteLength !== re) throw Error(`Buffer size mismatch. Expected ${re} bytes for mip level ${n}, got ${e.byteLength} bytes.`);
		this[i].device.queue.writeTexture({
			texture: this[r].materialize(),
			mipLevel: n,
			origin: c
		}, e, {
			bytesPerRow: te,
			rowsPerImage: ne
		}, [
			t.size?.[0] ?? f[0],
			t.size?.[1] ?? f[1],
			d
		]);
	}
	copyFrom(e, t) {
		if (e.props.format !== this.props.format) throw Error(`Texture format mismatch. Source texture has format ${e.props.format}, target texture has format ${this.props.format}`);
		if (!t && (e.props.size[0] !== this.props.size[0] || (e.props.size[1] ?? 1) !== (this.props.size[1] ?? 1) || (e.props.size[2] ?? 1) !== (this.props.size[2] ?? 1))) throw Error(`Texture size mismatch. Source texture has size ${e.props.size.join("x")}, target texture has size ${this.props.size.join("x")}. Pass copy options to copy a region.`);
		let n = t?.sourceMipLevel ?? 0, a = Ef(t?.sourceOrigin), { extent: o } = Of(Df(e.props, n), this.#e), s = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(this[i].device.createCommandEncoder(), "commandEncoder");
		s.copyTextureToTexture({
			texture: e[r].materialize(),
			mipLevel: n,
			origin: a
		}, {
			texture: this[r].materialize(),
			mipLevel: t?.mipLevel ?? 0,
			origin: Ef(t?.origin)
		}, [
			t?.size?.[0] ?? o[0] - a.x,
			t?.size?.[1] ?? o[1] - a.y,
			t?.size?.[2] ?? o[2] - a.z
		]), this[i].device.queue.submit([s.finish()]);
	}
	toString() {
		return `${this.resourceType}:${_(this) ?? "<unnamed>"}`;
	}
	get destroyed() {
		return this.#t;
	}
	destroy() {
		this.#t || (this.#t = !0, this.#n && this[i].raw?.destroy());
	}
}, tp = class {
	[r];
	[i];
	resourceType = "texture-view";
	constructor(e) {
		this[i] = { ...e };
		let { texture: t, schema: n, descriptor: a } = e;
		this[r] = {
			unwrap: () => {
				let e = this[i];
				if (!e.raw) {
					let t = e.schema, n = Ds(t) ? t.format : e.texture.props.format;
					e.raw = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(e.texture[r].materialize().createView({
						...e.descriptor,
						label: _(this) ?? "<unnamed>",
						format: e.descriptor?.format ?? n,
						dimension: t.dimension
					}), "raw");
				}
				return e.raw;
			},
			format: a?.format ?? (Ds(n) ? n.format : t.props.format),
			aspect: a?.aspect
		};
	}
	get schema() {
		return this[i].schema;
	}
	$name(e) {
		return v(this, e), this[i].raw && (this[i].raw.label = e), this;
	}
	#e;
	get [a]() {
		if (this.#e) return this.#e;
		let e = this.schema;
		return this.#e = new Proxy({
			[r]: !0,
			get [c]() {
				return b(this, e, "handle", !1);
			},
			[l]: qt,
			[u]: (e) => e.resolve(this),
			toString: () => `${this.toString()}.$`
		}, ts), this.#e;
	}
	get $() {
		if (dn()) return this[a];
		throw Error("Direct access to texture view values is possible only as part of a compute dispatch or draw call. Try .read() or .write() instead");
	}
	get size() {
		return this[i].texture.props.size;
	}
	toString() {
		return `textureView:${_(this) ?? "<unnamed>"}`;
	}
	[u](e) {
		let t = e.makeUniqueIdentifier(_(this), "global"), { group: n, binding: r } = e.allocateFixedEntry(Ds(this.schema) ? { storageTexture: this.schema } : {
			texture: this.schema,
			sampleType: this[i].descriptor?.sampleType ?? this.schema.bindingSampleType[0]
		}, this);
		return e.gen.declareGlobalVar({
			group: n,
			binding: r,
			id: t,
			dataType: this.schema,
			scope: "handle",
			init: void 0
		});
	}
}, np = class {
	[r] = { unwrap: void 0 };
	resourceType = "texture-view";
	#e;
	schema;
	constructor(e, t) {
		this.schema = e, this.#e = t, v(this, t.key);
	}
	toString() {
		return `textureView:${_(this) ?? "<unnamed>"}`;
	}
	[u](e) {
		let t = e.makeUniqueIdentifier(_(this), "global"), n = e.allocateLayoutEntry(this.#e.layout);
		return e.gen.declareGlobalVar({
			group: n,
			binding: this.#e.idx,
			id: t,
			dataType: this.schema,
			scope: "handle",
			init: void 0
		});
	}
	#t;
	get [a]() {
		if (this.#t) return this.#t;
		let e = this.schema;
		return this.#t = new Proxy({
			[r]: !0,
			get [c]() {
				return b(this, e, "handle", !1);
			},
			[l]: qt,
			[u]: (e) => e.resolve(this),
			toString: () => `${this.toString()}.$`
		}, ts), this.#t;
	}
	get $() {
		if (dn()) return this[a];
		throw Error(`Accessed view '${_(this) ?? "<unnamed>"}' outside of codegen mode. Direct access to texture views values is possible only as part of a compute dispatch or draw call. Try .read() or .write() instead`);
	}
	$name(e) {
		return v(this, e), this;
	}
}, rp = class {
	[r];
	[i];
	resourceType = "texture-view";
	constructor(e) {
		this[i] = { ...e };
		let { texture: t, descriptor: n } = e;
		this[r] = {
			unwrap: () => {
				let e = this[i];
				return e.raw ||= /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(e.texture[r].materialize().createView({
					label: _(this) ?? "<unnamed>",
					...e.descriptor
				}), "raw"), e.raw;
			},
			format: n?.format ?? t.props.format,
			aspect: n?.aspect
		};
	}
	get descriptor() {
		return this[i].descriptor ?? {};
	}
};
// node_modules/typegpu/core/texture/usageExtension.js
function ip(e) {
	return !!e?.usableAsSampled;
}
var ap = class e extends Error {
	constructor(t) {
		super(`Resource '${_(t) ?? "<unnamed>"}' cannot be bound as 'sampled'. Use .$usage('sampled') to allow it.`), Object.setPrototypeOf(this, e.prototype);
	}
}, op = class e {
	[r];
	usage;
	dataType;
	#e;
	static {
		e.prototype.resourceType = "laid-out-buffer", rs(is(e.prototype, {
			asString() {
				return `${this.usage}:${_(this) ?? "<unnamed>"}`;
			},
			resolve(e) {
				let t = e.makeUniqueIdentifier(_(this), "global"), n = e.allocateLayoutEntry(this.#e.layout);
				return e.gen.declareGlobalVar({
					group: n,
					binding: this.#e.idx,
					scope: this.usage,
					id: t,
					dataType: this.dataType,
					init: void 0
				});
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, this.dataType, this.usage, !1);
			} },
			normalMode: { get() {
				throw Error("Direct access to buffer values is possible only as part of a compute dispatch or draw call. Try .read() or .write() instead");
			} }
		});
	}
	constructor(e, t, n) {
		this[r] = { dataType: t }, this.usage = e, this.dataType = t, this.#e = n, v(this, n.key);
	}
};
// node_modules/typegpu/tgpuBindGroupLayout.js
function sp(e) {
	return new mp({ ...e });
}
function cp(e) {
	return !!e && e.resourceType === "bind-group-layout";
}
function lp(e) {
	return !!e && e.resourceType === "bind-group";
}
var up = class e extends Error {
	constructor(t, n) {
		super(`Bind group '${t ?? "<unnamed>"}' is missing a required binding '${n}'`), Object.setPrototypeOf(this, e.prototype);
	}
}, dp = ["compute", "fragment"], fp = [
	"compute",
	"vertex",
	"fragment"
];
function pp(e) {
	return e.visibility ? e.visibility : "storage" in e && e.access === "mutable" || "storageTexture" in e && e.storageTexture.access !== "read-only" ? dp : fp;
}
var mp = class {
	[r];
	[i];
	resourceType = "bind-group-layout";
	$ = {};
	entries;
	get [a]() {
		return this.$;
	}
	constructor(e) {
		this.entries = e, this[r] = [];
		let t = {};
		this[i] = {
			type: "bind-group-layout",
			entries: t,
			index: void 0,
			label: void 0
		};
		let n = 0;
		for (let [i, a] of Object.entries(e)) {
			if (a === null) {
				t[i] = null, n++;
				continue;
			}
			let e = {
				layout: this,
				key: i,
				idx: n
			}, o;
			if (t[i] = a, "uniform" in a && (o = new op("uniform", a.uniform, e)), "storage" in a) {
				let n = "type" in a.storage ? a.storage : a.storage(0);
				o = new op(a.access ?? "readonly", n, e), t[i] = {
					...a,
					storage: n
				};
			}
			"texture" in a && (o = new np(a.texture, e)), "storageTexture" in a && (o = new np(a.storageTexture, e)), "externalTexture" in a && (o = new uf(a.externalTexture, e)), "sampler" in a && (o = new cf(a.sampler === "comparison" ? Wl() : Ul(), e)), E(o !== void 0, "Internal error, expected item to be defined"), Object.defineProperty(this.$, i, { get: () => o.$ }), this[r].push(o), n++;
		}
	}
	toString() {
		return `bindGroupLayout:${_(this) ?? "<unnamed>"}`;
	}
	get index() {
		return this[i].index;
	}
	$name(e) {
		return v(this, e), this;
	}
	$idx(e) {
		return this[i].index = e, this;
	}
	unwrap(e) {
		return e.device.createBindGroupLayout({
			label: _(this) ?? "<unnamed>",
			entries: Object.values(this.entries).map((e, t) => {
				if (e === null) return null;
				let n = pp(e), r = {
					binding: t,
					visibility: 0
				};
				if ("uniform" in e) r.buffer = { type: "uniform" };
				else if ("storage" in e) r.buffer = { type: e.access === "mutable" ? "storage" : "read-only-storage" };
				else if ("sampler" in e) r.sampler = { type: e.sampler };
				else if ("texture" in e) {
					let { multisampled: t, dimension: n, bindingSampleType: i } = e.texture;
					r.texture = {
						sampleType: e.sampleType ?? i[0],
						viewDimension: n,
						multisampled: t
					};
				} else if ("storageTexture" in e) {
					let { dimension: t, access: n, format: i } = e.storageTexture;
					r.storageTexture = {
						access: n,
						format: i,
						viewDimension: t
					};
				} else "externalTexture" in e && (r.externalTexture = {});
				return n.includes("compute") && (r.visibility |= GPUShaderStage.COMPUTE), n.includes("vertex") && (r.visibility |= GPUShaderStage.VERTEX), n.includes("fragment") && (r.visibility |= GPUShaderStage.FRAGMENT), r;
			}).filter((e) => e !== null)
		});
	}
}, hp = class {
	[r];
	[i];
	resourceType = "bind-group";
	#e;
	constructor(e, t, n, a) {
		if (this.#e = n, this[i] = {
			type: "bind-group",
			device: e?.device,
			layout: t,
			raw: a,
			label: void 0
		}, this[r] = { materialize: () => {
			let t = this[i];
			return t.raw ||= (E(e, "Cannot unwrap a bind group created outside of a root."), e.unwrap(this)), t.raw;
		} }, !a) {
			for (let e of Object.keys(t.entries)) if (t.entries[e] !== null && !(e in n)) throw new up(_(t), e);
		}
	}
	get layout() {
		return this[i].layout;
	}
	get entries() {
		return this.#e;
	}
	unwrap(e) {
		return this[i].raw || e.device.createBindGroup({
			label: _(this.layout) ?? "<unnamed>",
			layout: e.unwrap(this.layout),
			entries: Object.entries(this.layout.entries).map(([t, n], r) => {
				if (n === null) return null;
				let i = this.entries[t];
				if (i === void 0) throw Error(`'${t}' is a resource required to populate bind group layout '${_(this.layout) ?? "<unnamed>"}'.`);
				if ("uniform" in n) {
					let t;
					if ($t(i)) {
						if (!en(i)) throw new Fn(i);
						t = { buffer: e.unwrap(i) };
					} else t = qd(i) ? { buffer: e.unwrap(i) } : { buffer: i };
					return {
						binding: r,
						resource: t
					};
				}
				if ("storage" in n) {
					let t;
					if ($t(i)) {
						if (!tn(i)) throw new Gd(i);
						t = { buffer: e.unwrap(i) };
					} else Jd(i) || Yd(i) ? (E(n.access === "mutable" == (i.resourceType === "mutable"), "Invalid buffer access mode."), t = { buffer: e.unwrap(i) }) : t = { buffer: i };
					return {
						binding: r,
						resource: t
					};
				}
				if ("texture" in n) {
					let t;
					if (Zf(i)) {
						if (!ip(i)) throw new ap(i);
						t = e.unwrap(i.createView(n.texture));
					} else t = Qf(i) ? e.unwrap(i) : i;
					return {
						binding: r,
						resource: t
					};
				}
				if ("storageTexture" in n) {
					let t;
					if (Zf(i)) {
						if (!tn(i)) throw new Gd(i);
						t = e.unwrap(i.createView(n.storageTexture));
					} else t = Qf(i) ? e.unwrap(i) : i;
					return {
						binding: r,
						resource: t
					};
				}
				if ("sampler" in n) return sf(i) || of(i) ? {
					binding: r,
					resource: e.unwrap(i)
				} : {
					binding: r,
					resource: i
				};
				if ("externalTexture" in n) {
					let t;
					if (Zf(i)) {
						if (!ip(i)) throw new ap(i);
						t = e.unwrap(i.createView(hs(), { mipLevelCount: 1 }));
					} else t = Qf(i) ? e.unwrap(i) : i;
					return {
						binding: r,
						resource: t
					};
				}
				throw Error(`Malformed bind group entry: ${$e(i)}`);
			}).filter((e) => e !== null)
		});
	}
}, gp = [
	"compute",
	"vertex",
	"fragment"
];
function _p(e, t) {
	let n = Object.values(e).flatMap((e) => Object.values(e.entries)).filter((e) => e !== null), r = (e) => gp.map((t) => ({
		stage: t,
		count: n.filter((n) => e in n && pp(n).includes(t)).length
	})).reduce((e, t) => t.count > e.count ? t : e), i = r("uniform"), a = r("storage");
	i.count > t.maxUniformBuffersPerShaderStage && Qe.warn("webgpu-limits-exceeded", `Number of uniform buffers visible to the ${i.stage} stage (${i.count}) exceeds maxUniformBuffersPerShaderStage (${t.maxUniformBuffersPerShaderStage}). Consider:
1. Grouping some of the uniforms into one using 'd.struct',
2. Increasing the limit when requesting a device or creating a root.`), a.count > t.maxStorageBuffersPerShaderStage && Qe.warn("webgpu-limits-exceeded", `Number of storage buffers visible to the ${a.stage} stage (${a.count}) exceeds maxStorageBuffersPerShaderStage (${t.maxStorageBuffersPerShaderStage}).`);
}
// node_modules/typegpu/core/buffer/buffer.js
var vp = {
	uniform: nf,
	mutable: Qd,
	readonly: ef
};
function yp(e) {
	return Di(U(e), 4);
}
function bp(e, t, n) {
	return Pe(t) ? new xp(e, t, n) : new xp(e, t, n, ["storage", "uniform"]);
}
var xp = class {
	[r];
	[i];
	resourceType = "buffer";
	#e;
	#t = !1;
	#n;
	get #r() {
		return this.#n ??= new ArrayBuffer(yp(this.dataType));
	}
	#i;
	#a;
	#o;
	initial;
	usableAsUniform = !1;
	usableAsStorage = !1;
	usableAsVertex = !1;
	usableAsIndex = !1;
	usableAsIndirect = !1;
	constructor(e, t, n, a) {
		this[i] = {
			type: "buffer",
			device: e.device,
			dataType: t,
			flags: GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
			usages: [],
			raw: void 0,
			label: void 0
		}, this.#o = a, Qt(n) ? (this.#e = !1, this[i].raw = n) : (this.#e = !0, typeof n == "function" ? this.#a = n : this.initial = n), this[r] = {
			root: e,
			materialize: () => {
				if (this.#t) throw Error("This buffer has been destroyed");
				let e = this[i];
				return e.raw || (e.raw = e.device.createBuffer({
					size: yp(e.dataType),
					usage: e.flags,
					mappedAtCreation: !!this.initial || !!this.#a,
					label: _(this) ?? "<unnamed>"
				}), (this.initial || this.#a) && (this.#a ? this.#a(this) : this.initial && zd(this.#s(), this.dataType, this.initial), this.#c())), e.raw;
			}
		};
	}
	get dataType() {
		return this[i].dataType;
	}
	get flags() {
		return this[i].flags;
	}
	set flags(e) {
		this[i].flags = e;
	}
	get buffer() {
		return this[r].materialize();
	}
	get destroyed() {
		return this.#t;
	}
	get arrayBuffer() {
		return this.buffer.mapState === "mapped" ? this.#s() : this.#r;
	}
	#s() {
		let e = this[i].raw;
		if (!e || e.mapState !== "mapped") throw Error("Buffer is not mapped.");
		return this.#i ??= e.getMappedRange(), this.#i;
	}
	#c() {
		let e = this[i].raw;
		e && e.mapState === "mapped" && (this.#i = void 0, e.unmap());
	}
	$name(e) {
		v(this, e);
		let t = this[i].raw;
		return t && (t.label = e), this;
	}
	$usage(...e) {
		for (let t of e) {
			if (this.#o?.includes(t)) throw Error(`Buffer of type ${this.dataType.type} cannot be used as ${t}`);
			t === "uniform" && this.dataType, this.flags |= t === "uniform" ? GPUBufferUsage.UNIFORM : 0, this.flags |= t === "storage" ? GPUBufferUsage.STORAGE : 0, this.flags |= t === "vertex" ? GPUBufferUsage.VERTEX : 0, this.flags |= t === "index" ? GPUBufferUsage.INDEX : 0, this.flags |= t === "indirect" ? GPUBufferUsage.INDIRECT : 0, this.usableAsUniform = this.usableAsUniform || t === "uniform", this.usableAsStorage = this.usableAsStorage || t === "storage", this.usableAsVertex = this.usableAsVertex || t === "vertex", this.usableAsIndex = this.usableAsIndex || t === "index", this.usableAsIndirect = this.usableAsIndirect || t === "indirect", this[i].usages.includes(t) || this[i].usages.push(t);
		}
		return this;
	}
	$addFlags(e) {
		if (!this.#e) throw Error("Cannot add flags to a buffer that is not managed by TypeGPU.");
		return e & GPUBufferUsage.MAP_READ ? (this.flags = GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ, this) : e & GPUBufferUsage.MAP_WRITE ? (this.flags = GPUBufferUsage.COPY_SRC | GPUBufferUsage.MAP_WRITE, this) : (this.flags |= e, this);
	}
	compileWriter() {
		Ed(this.dataType);
	}
	write(e, t) {
		let n = this.buffer;
		if (n.mapState === "mapped") {
			let n = this.#s();
			if (e instanceof ArrayBuffer && e === n) return;
			zd(n, this.dataType, e, t);
			return;
		}
		let { startOffset: r, endOffset: a } = Rd(t, this.dataType, e), o = this.#l(r, a);
		e instanceof ArrayBuffer && e === this.#r || zd(this.#r, this.dataType, e, t), this[i].device.queue.writeBuffer(n, r, this.#r, r, o);
	}
	#l(e, t) {
		let n = (t === U(this.dataType) ? yp(this.dataType) : t) - e;
		if (e % 4 != 0 || n % 4 != 0) throw Error(`Cannot write to bytes ${e}-${t} of buffer '${_(this) ?? "<unnamed>"}'. WebGPU requires writes to start and end at a multiple of 4 bytes. Align the range to 4 bytes, write the whole buffer, or use 4-byte elements (e.g. d.u32 instead of d.u16).`);
		return n;
	}
	writePartial(e) {
		this.patch(Vd(this.dataType, e));
	}
	patch(e) {
		let t = this.buffer;
		if (t.mapState === "mapped") Wd(this.#s(), this.dataType, e);
		else {
			let n = Ud(this.dataType, e, this.#r, (e, t) => this.#l(e, t));
			for (let { data: e, gpuOffset: r, uploadSize: a } of n) if (a === e.byteLength) this[i].device.queue.writeBuffer(t, r, e);
			else {
				let n = new Uint8Array(a);
				n.set(e), this[i].device.queue.writeBuffer(t, r, n);
			}
		}
	}
	clear(e) {
		let t = this.buffer;
		if (e) {
			e[r].rawEncoder.clearBuffer(t);
			return;
		}
		if (t.mapState === "mapped") {
			new Uint8Array(this.#s()).fill(0);
			return;
		}
		let n = this[i].device.createCommandEncoder();
		n.clearBuffer(t), this[i].device.queue.submit([n.finish()]);
	}
	copyFrom(e, t) {
		if (this.buffer.mapState === "mapped") throw Error("Cannot copy to a mapped buffer.");
		let n = yp(this.dataType);
		if (t) {
			t[r].rawEncoder.copyBufferToBuffer(e.buffer, 0, this.buffer, 0, n);
			return;
		}
		let a = this[i].device.createCommandEncoder();
		a.copyBufferToBuffer(e.buffer, 0, this.buffer, 0, n), this[i].device.queue.submit([a.finish()]);
	}
	async read() {
		let e = this.buffer;
		if (e.mapState === "mapped") return Bd(this.#s(), this.dataType);
		if (e.usage & GPUBufferUsage.MAP_READ) {
			await e.mapAsync(GPUMapMode.READ);
			let t = Bd(this.#s(), this.dataType);
			return this.#c(), t;
		}
		let t = yp(this.dataType), n = this[i].device.createBuffer({
			size: t,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		}), r = this[i].device.createCommandEncoder();
		r.copyBufferToBuffer(e, 0, n, 0, t), this[i].device.queue.submit([r.finish()]), await n.mapAsync(GPUMapMode.READ, 0, t);
		let a = Bd(n.getMappedRange(), this.dataType);
		return n.unmap(), n.destroy(), a;
	}
	as(e) {
		return vp[e](this);
	}
	destroy() {
		this.#t || (this.#t = !0, this.#i = void 0, this.#e && this[i].raw?.destroy());
	}
	toString() {
		return `buffer:${_(this) ?? "<unnamed>"}`;
	}
};
// node_modules/typegpu/core/immediate/immediateVar.js
function Sp(e) {
	return e?.resourceType === "immediate-var" && m(e);
}
function Cp(e, t) {
	if (!t.enabledWgslLanguageFeatures.has("immediate_address_space")) throw Error(`Immediate variable '${_(e) ?? "<unnamed>"}' cannot be used, because the 'immediate_address_space' WGSL language extension is not supported in this environment. Check support with root.enabledWgslLanguageFeatures and fall back to a uniform buffer (e.g. via tgpu.accessor) when unavailable.`);
	return U(e.dataType);
}
var wp = /* @__PURE__ */ new WeakMap();
function Tp(e, t) {
	let n = new Uint8Array(U(e.dataType));
	return zd(n.buffer, e.dataType, t), n;
}
var Ep = class {
	#e = /* @__PURE__ */ new Map();
	#t;
	set(e, t) {
		this.#e.set(e, Tp(e, t));
	}
	invalidate() {
		this.#t = void 0;
	}
	write(e, t, n, r) {
		let i = this.#e.get(t) ?? n?.get(t) ?? wp.get(t);
		if (i === void 0) throw new Rn(_(t));
		r && this.#t === i || (e.setImmediates(0, i.buffer), this.#t = i);
	}
};
(class e {
	[i];
	static {
		let t = e.prototype;
		t.resourceType = "immediate-var", rs(is(t, {
			asString() {
				return `immediateVar:${_(this) ?? "<unnamed>"}`;
			},
			resolve(e) {
				e.registerImmediate(this);
				let t = e.makeUniqueIdentifier(_(this), "global");
				return e.gen.declareGlobalVar({
					scope: "immediate",
					id: t,
					dataType: this[i].dataType,
					init: void 0
				});
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, this[i].dataType, "immediate", !1);
			} },
			normalMode: { get() {
				throw new zn(an() ? `Cannot access immediate variable '${_(this) ?? "<unnamed>"}'. TypeGPU functions that depend on GPU resources need to be part of a compute dispatch or draw call` : "Immediate variables are inaccessible during normal JS execution");
			} }
		});
	}
	constructor(e, t) {
		this[i] = {
			type: "immediate-var",
			dataType: e,
			defaultValue: t,
			label: void 0
		}, t !== void 0 && wp.set(this, Tp(this, t));
	}
	get dataType() {
		return this[i].dataType;
	}
	get defaultValue() {
		return this[i].defaultValue;
	}
	$name(e) {
		return v(this, e), this;
	}
});
// node_modules/typegpu/core/resolve/probe.js
var Dp = class {}, Op = /* @__PURE__ */ new Set(), kp = class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Map();
	get(e) {
		return this.#e.get(e) ?? Op;
	}
	entries() {
		return this.#e.entries();
	}
	get isEmpty() {
		return this.#e.size === 0;
	}
	report(e, t) {
		let n = (this.#t.get(e) ?? []).reduceRight((e, t) => t(e), t), r = this.#e.get(e) ?? /* @__PURE__ */ new Set();
		this.#e.set(e, r.add(n));
	}
	withTransform(e, t, n) {
		let r = this.#t.get(e) ?? [];
		this.#t.set(e, [...r, t]);
		try {
			return n();
		} finally {
			this.#t.set(e, r);
		}
	}
}, Ap = new Dp();
function jp(e, t) {
	let n = t.filter((t) => t.binding === e).map((e) => e.entryStage);
	return n.length === 0 || n.includes("none") ? e.layoutEntry : {
		...e.layoutEntry,
		visibility: gp.filter((e) => n.includes(e))
	};
}
// node_modules/typegpu/core/slot/slot.js
function Mp(e) {
	return new Np(e);
}
var Np = class {
	[r] = !0;
	[i];
	resourceType = "slot";
	constructor(e = void 0) {
		this[i] = {
			type: "slot",
			defaultValue: e,
			label: void 0
		};
	}
	get defaultValue() {
		return this[i].defaultValue;
	}
	$name(e) {
		return v(this, e), this;
	}
	areEqual(e, t) {
		return Object.is(e, t);
	}
	toString() {
		return `slot:${_(this) ?? "<unnamed>"}`;
	}
	get [a]() {
		let e = cn();
		if (!e) throw Error("Cannot access tgpu.slot's value outside of resolution.");
		return ns(e.unwrap(this));
	}
	get $() {
		return this[a];
	}
}, Pp = Mp(null);
// node_modules/typegpu/shared/generators.js
function* Fp(e) {
	let t = 0;
	for (;;) e.has(t) || (yield t), t++;
}
// node_modules/typegpu/data/atomic.js
function Ip(e) {
	return new Lp(e);
}
var Lp = class {
	[r] = {};
	type = "atomic";
	inner;
	constructor(e) {
		this.inner = e;
	}
};
// node_modules/typegpu/core/variable/tgpuVariable.js
function Rp(e, t) {
	return new zp("private", e, t);
}
var zp = class e {
	[i];
	static {
		let t = e.prototype;
		t.resourceType = "var", t[r] = {}, rs(is(t, {
			asString() {
				return `var:${_(this) ?? "<unnamed>"}`;
			},
			resolve(e) {
				let t = e.makeUniqueIdentifier(_(this), "global"), n = this[i].initialValue ? b(this[i].initialValue, this[i].dataType, "constant") : void 0;
				return e.gen.declareGlobalVar({
					scope: this[i].scope,
					id: t,
					dataType: this[i].dataType,
					init: n
				});
			}
		}), {
			codegenMode: { getBaseSnippet(e) {
				return b(e, this[i].dataType, this[i].scope, !1);
			} },
			simulateMode: {
				get(e) {
					return e.vars[this[i].scope].has(this) || e.vars[this[i].scope].set(this, this[i].initialValue), e.vars[this[i].scope].get(this);
				},
				set(e, t) {
					e.vars[this[i].scope].set(this, t);
				}
			},
			normalMode: {
				get() {
					throw new zn(an() ? `Cannot access variable '${_(this) ?? "<unnamed>"}'. TypeGPU functions that depends on GPU resources need to be part of a compute dispatch, draw call or simulation` : "TypeGPU variables are inaccessible during normal JS execution. If you wanted to simulate GPU behavior, try `tgpu.simulate()`");
				},
				set(e) {
					throw new zn(an() ? `Cannot access variable ${_(this) ?? "<unnamed>"}. TypeGPU functions that depends on GPU resources need to be part of a compute dispatch, draw call or simulation` : "TypeGPU variables are inaccessible during normal JS execution. If you wanted to simulate GPU behavior, try `tgpu.simulate()`");
				}
			}
		});
	}
	constructor(e, t, n) {
		this[i] = {
			type: "var",
			scope: e,
			dataType: t,
			initialValue: n,
			label: void 0
		};
	}
	$name(e) {
		return v(this, e), this;
	}
};
// node_modules/typegpu/tgsl/consoleLog/serializers.js
function Bp() {
	let e = Rp(A, 0).$name("dataBlockIndex"), t = Rp(A, 0).$name("dataByteIndex"), n = Mp().$name("dataBuffer"), r = J([], A)`() {
  let i = dataByteIndex;
  dataByteIndex = dataByteIndex + 1u;
  return i;
}`.$uses({ dataByteIndex: t }).$name("nextByteIndex"), i = "dataBuffer[dataBlockIndex].serializedData[nextByteIndex()]", a = {
		f32: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([M])`(n) {
  ${i} = bitcast<u32>(n);
}`, "f32"),
		f16: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([Sr])`(n) {
  ${i} = pack2x16float(vec2f(f32(n), 0.0));
}`, "f16"),
		i32: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([j])`(n) {
  ${i} = bitcast<u32>(n);
}`, "i32"),
		u32: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([A])`(n) {
  ${i} = n;
}`, "u32"),
		bool: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([k])`(b) {
  ${i} = u32(b);
}`, "bool"),
		vec2f: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([N])`(v) {
  ${i} = bitcast<u32>(v.x);
  ${i} = bitcast<u32>(v.y);
}`, "vec2f"),
		vec3f: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([I])`(v) {
  ${i} = bitcast<u32>(v.x);
  ${i} = bitcast<u32>(v.y);
  ${i} = bitcast<u32>(v.z);
}`, "vec3f"),
		vec4f: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([z])`(v) {
  ${i} = bitcast<u32>(v.x);
  ${i} = bitcast<u32>(v.y);
  ${i} = bitcast<u32>(v.z);
  ${i} = bitcast<u32>(v.w);
}`, "vec4f"),
		vec2h: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([si])`(v) {
  ${i} = pack2x16float(vec2f(f32(v.x), f32(v.y)));
}`, "vec2h"),
		vec3h: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([li])`(v) {
  ${i} = pack2x16float(vec2f(f32(v.x), f32(v.y)));
  ${i} = pack2x16float(vec2f(f32(v.z), 0.0));
}`, "vec3h"),
		vec4h: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([di])`(v) {
  ${i} = pack2x16float(vec2f(f32(v.x), f32(v.y)));
  ${i} = pack2x16float(vec2f(f32(v.z), f32(v.w)));
}`, "vec4h"),
		vec2i: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([P])`(v) {
  ${i} = bitcast<u32>(v.x);
  ${i} = bitcast<u32>(v.y);
}`, "vec2i"),
		vec3i: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([L])`(v) {
  ${i} = bitcast<u32>(v.x);
  ${i} = bitcast<u32>(v.y);
  ${i} = bitcast<u32>(v.z);
}`, "vec3i"),
		vec4i: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([B])`(v) {
  ${i} = bitcast<u32>(v.x);
  ${i} = bitcast<u32>(v.y);
  ${i} = bitcast<u32>(v.z);
  ${i} = bitcast<u32>(v.w);
}`, "vec4i"),
		vec2u: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([F])`(v) {
  ${i} = v.x;
  ${i} = v.y;
}`, "vec2u"),
		vec3u: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([R])`(v) {
  ${i} = v.x;
  ${i} = v.y;
  ${i} = v.z;
}`, "vec3u"),
		vec4u: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([V])`(v) {
  ${i} = v.x;
  ${i} = v.y;
  ${i} = v.z;
  ${i} = v.w;
}`, "vec4u"),
		"vec2<bool>": J([ci])`(v) {
  ${i} = u32(v.x);
  ${i} = u32(v.y);
}`,
		"vec3<bool>": J([ui])`(v) {
  ${i} = u32(v.x);
  ${i} = u32(v.y);
  ${i} = u32(v.z);
}`,
		"vec4<bool>": J([fi])`(v) {
  ${i} = u32(v.x);
  ${i} = u32(v.y);
  ${i} = u32(v.z);
  ${i} = u32(v.w);
}`,
		mat2x2f: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([Pa])`(m) {
  ${i} = bitcast<u32>(m[0][0]);
  ${i} = bitcast<u32>(m[0][1]);
  ${i} = bitcast<u32>(m[1][0]);
  ${i} = bitcast<u32>(m[1][1]);
}`, "mat2x2f"),
		mat3x3f: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([Fa])`(m) {
  ${i} = bitcast<u32>(m[0][0]);
  ${i} = bitcast<u32>(m[0][1]);
  ${i} = bitcast<u32>(m[0][2]);
  ${i} = 0u;
  ${i} = bitcast<u32>(m[1][0]);
  ${i} = bitcast<u32>(m[1][1]);
  ${i} = bitcast<u32>(m[1][2]);
  ${i} = 0u;
  ${i} = bitcast<u32>(m[2][0]);
  ${i} = bitcast<u32>(m[2][1]);
  ${i} = bitcast<u32>(m[2][2]);
  ${i} = 0u;
}`, "mat3x3f"),
		mat4x4f: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J([Ia])`(m) {
  ${i} = bitcast<u32>(m[0][0]);
  ${i} = bitcast<u32>(m[0][1]);
  ${i} = bitcast<u32>(m[0][2]);
  ${i} = bitcast<u32>(m[0][3]);
  ${i} = bitcast<u32>(m[1][0]);
  ${i} = bitcast<u32>(m[1][1]);
  ${i} = bitcast<u32>(m[1][2]);
  ${i} = bitcast<u32>(m[1][3]);
  ${i} = bitcast<u32>(m[2][0]);
  ${i} = bitcast<u32>(m[2][1]);
  ${i} = bitcast<u32>(m[2][2]);
  ${i} = bitcast<u32>(m[2][3]);
  ${i} = bitcast<u32>(m[3][0]);
  ${i} = bitcast<u32>(m[3][1]);
  ${i} = bitcast<u32>(m[3][2]);
  ${i} = bitcast<u32>(m[3][3]);
}`, "mat4x4f")
	};
	for (let [t, i] of Object.entries(a)) i.$name(`serialize${t[0].toLocaleUpperCase()}${t.slice(1)}`).$uses({
		dataBlockIndex: e,
		nextByteIndex: r,
		dataBuffer: n
	});
	return {
		dataBlockIndex: e,
		dataByteIndex: t,
		dataBufferSlot: n,
		serializerMap: a
	};
}
var Vp;
function Hp() {
	return Vp ||= Bp(), Vp;
}
function Up(e) {
	return `(${e.map((e, t) => `_arg_${t}`).join(", ")})`;
}
function Wp(e, t) {
	let { serializerMap: n, dataBufferSlot: r } = Hp(), i = n[e.type];
	if (i) return i.with(r, t);
	if (g(e)) {
		let n = Object.keys(e.propTypes), r = Gp(Object.values(e.propTypes), t);
		return J([e])`(arg) {\n  propsSerializer(${n.map((e) => `arg.${e}`).join(", ")});\n}`.$uses({ propsSerializer: r }).$name(`${_(e) ?? "struct"}Serializer`);
	}
	if (Fe(e)) {
		let n = e.elementType, r = e.elementCount, i = Wp(n, t);
		return J([e])`(arg) {\n${Array.from({ length: r }, (e, t) => `  elementSerializer(arg[${t}]);`).join("\n")}\n}`.$uses({ elementSerializer: i }).$name("arraySerializer");
	}
	throw Error(`Cannot serialize data of type ${e.type}`);
}
function Gp(e, t) {
	let n = {};
	return (/* @__PURE__ */ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(J(e), "shell"))`${Up(e)} {\n${e.map((e, r) => (n[`serializer${r}`] = Wp(e, t), `  serializer${r}(_arg_${r});`)).join("\n")}\n}`.$uses(n).$name("compoundSerializer");
}
function Kp(e, t, n, r, i) {
	let a = t.map(U).reduce((e, t) => e + t, 0);
	if (a > i.logSizeLimit) throw Error(`Logged data needs to fit in ${i.logSizeLimit} bytes (one of the logs requires ${a} bytes). Consider increasing the limit by passing appropriate options to tgpu.init().`);
	let { dataBlockIndex: o, dataByteIndex: s } = Hp(), c = Gp(t, n).$name(`log${e}serializer`), l = Up(t);
	return J(t)`${l} {
  dataBlockIndex = atomicAdd(&indexBuffer, 1);
  if (dataBlockIndex >= ${i.logCountLimit}) {
    return;
  }
  dataBuffer[dataBlockIndex].id = ${e};
  dataByteIndex = 0;

  compoundSerializer${l};
}`.$uses({
		indexBuffer: r,
		dataBuffer: n,
		dataBlockIndex: o,
		dataByteIndex: s,
		compoundSerializer: c
	}).$name(`log${e}`);
}
// node_modules/typegpu/tgsl/consoleLog/logGenerator.js
var qp = {
	logCountLimit: 64,
	logSizeLimit: 252,
	messagePrefix: " GPU "
}, Jp = b("/* console.log() */", _e, "runtime"), Yp = class {
	get logResources() {}
	generateLog() {
		return Jp;
	}
}, Xp = class {
	#e;
	#t;
	#n = 1;
	#r;
	#i;
	constructor(e) {
		this.#r = e, this.#e = {
			...qp,
			...e[r].logOptions
		}, this.#t = /* @__PURE__ */ new Map();
	}
	#a() {
		if (!this.#i) {
			let e = (/* @__PURE__ */ $i({
				id: A,
				serializedData: fc(A, Math.ceil(this.#e.logSizeLimit / 4))
			})).$name("SerializedLogData");
			this.#i = {
				dataBuffer: this.#r.createMutable(fc(e, this.#e.logCountLimit)).$name("dataBuffer"),
				indexBuffer: this.#r.createMutable(Ip(A)).$name("indexBuffer")
			};
		}
		return this.#i;
	}
	generateLog(e, t, n) {
		if (Pp.$ === "vertex") return Jp;
		let r = this.#n++, i = n.map((t) => {
			if (t.dataType === y) return t;
			let n = sr(e, [t], [ht(t.dataType)])?.[0];
			return E(n, `Internal error. Expected type ${t.dataType} to be convertible to ${ht(t.dataType)}`), n;
		}).map(Dr), a = i.filter((e) => e.dataType !== y), { dataBuffer: o, indexBuffer: s } = this.#a(), c = Kp(r, a.map((e) => e.dataType), o, s, this.#e), l = b(S`${e.resolve(c).value}(${a})`, _e, "runtime");
		return this.#t.set(r, {
			op: t,
			argTypes: i.map((e) => e?.dataType === y ? e?.value : e?.dataType)
		}), l;
	}
	get logResources() {
		return this.#n === 1 ? void 0 : {
			...this.#a(),
			options: this.#e,
			logIdToMeta: this.#t
		};
	}
};
// node_modules/typegpu/core/function/shelllessImpl.js
function Zp(e) {
	return e?.resourceType === "shellless-impl";
}
function Qp(e, t) {
	let n = Qs(t, "normal");
	return {
		[r]: !0,
		[o]: n,
		resourceType: "shellless-impl",
		argTypes: e,
		[u](t) {
			return n.resolve(t, e, void 0);
		},
		toString() {
			return `fn*:${_(n) ?? "<unnamed>"}(${e.map((e) => e.toString()).join(", ")})`;
		}
	};
}
// node_modules/typegpu/minify.js
var $p = RegExp(`[${[...Vs].join("")}]+`, "ug"), em = /[.\p{XID_Continue}]/u;
function tm(e) {
	let t = rm(e).split($p).filter((e) => e !== ""), n = "";
	for (let e = 0; e < t.length; e++) {
		let r = t[e], i = t[e + 1];
		E(r), n += r, nm(r, i) && (n += " ");
	}
	return n;
}
function nm(e, t) {
	if (t === void 0) return !1;
	let n = e.at(-1), r = t.at(0);
	return E(n?.length === 1 && r?.length === 1, "Expected tokens during minification to not be empty."), !!(em.test(n) && em.test(r) || [
		"//",
		"/*",
		"*/"
	].includes(`${n}${r}`));
}
function rm(e) {
	let t = "", n = 0, r = 0;
	for (; r < e.length;) if (e.startsWith("//", r)) {
		for (t += `${e.slice(n, r)} `, r += 2; r < e.length && !Bs.has(e.charAt(r));) r += 1;
		n = r;
	} else if (e.startsWith("/*", r)) {
		t += `${e.slice(n, r)} `;
		let i = 1;
		for (r += 2; r < e.length && i > 0;) e.startsWith("/*", r) ? (i += 1, r += 2) : e.startsWith("*/", r) ? (--i, r += 2) : r += 1;
		if (i > 0) throw SyntaxError("Block comment opening without corresponding closing found during minification.");
		n = r;
	} else {
		if (e.startsWith("*/", r)) throw SyntaxError("Block comment closing without corresponding opening found during minification.");
		r += 1;
	}
	return t + e.slice(n);
}
// node_modules/typegpu/resolutionCtx.js
var im = "#CATCHALL#", am = class {
	_stack = [];
	_itemDepth = 0;
	get itemDepth() {
		return this._itemDepth;
	}
	get topItem() {
		let e = this._stack[this._stack.length - 1];
		if (!e || e.type !== "item") throw Error("Internal error, expected item layer to be on top.");
		return e;
	}
	get topFunctionScope() {
		return this._stack.findLast((e) => e.type === "functionScope");
	}
	get topBlockScope() {
		return this._stack.findLast((e) => e.type === "blockScope");
	}
	get blockDepth() {
		let e = 0;
		for (let t = this._stack.length - 1; t >= 0; --t) {
			let n = this._stack[t];
			if (n?.type === "functionScope") break;
			n?.type === "blockScope" && e++;
		}
		return e;
	}
	pushItem() {
		this._itemDepth++, this._stack.push({
			type: "item",
			usedSlots: /* @__PURE__ */ new Set()
		});
	}
	pushSlotBindings(e) {
		this._stack.push({
			type: "slotBinding",
			bindingMap: new WeakMap(e)
		});
	}
	pushFunctionScope(e, t, n, r) {
		let i = {
			type: "functionScope",
			functionType: e,
			argAccess: t,
			returnType: n,
			externalMap: r,
			externalSnippets: /* @__PURE__ */ new Map(),
			reportedReturnTypes: /* @__PURE__ */ new Set(),
			placeholderForVariable: /* @__PURE__ */ new Map(),
			modifiedVariables: /* @__PURE__ */ new Set()
		};
		return this._stack.push(i), i;
	}
	pushBlockScope() {
		this._stack.push({
			type: "blockScope",
			takenLocalIdentifiers: /* @__PURE__ */ new Set(),
			declarations: /* @__PURE__ */ new Map(),
			externals: /* @__PURE__ */ new Map()
		});
	}
	pop(e) {
		let t = this._stack[this._stack.length - 1];
		if (!t || e && t.type !== e) throw Error(`Internal error, expected a ${e} layer to be on top.`);
		let n = this._stack.pop();
		return e === "item" && this._itemDepth--, n;
	}
	readSlot(e) {
		for (let t = this._stack.length - 1; t >= 0; --t) {
			let n = this._stack[t];
			if (n?.type === "item") n.usedSlots.add(e);
			else if (n?.type === "slotBinding") {
				let t = n.bindingMap.get(e);
				if (t !== void 0) return t;
			} else if (n?.type !== "functionScope" && n?.type !== "blockScope") throw Error("Unknown layer type.");
		}
		return e.defaultValue;
	}
	getSnippetById(e) {
		for (let t = this._stack.length - 1; t >= 0; --t) {
			let n = this._stack[t];
			if (n?.type === "functionScope") {
				let t = n.argAccess[e];
				if (t) return t();
				let r = n.externalSnippets.get(e);
				if (r) return r;
				if (Object.hasOwn(n.externalMap, e)) {
					let t = n.externalMap[e];
					ot(t) && _(t) === void 0 && v(t, e.replaceAll(".", "_"));
					let r = Or(t);
					return n.externalSnippets.set(e, r), r;
				}
				return;
			}
			if (n?.type === "blockScope") {
				let t = n.declarations.get(e) ?? n.externals.get(e);
				if (t !== void 0) return t;
			}
		}
	}
	isIdentifierTakenLocally(e) {
		for (let t = this._stack.length - 1; t >= 0; --t) {
			let n = this._stack[t];
			if (n?.type === "functionScope") return !1;
			if (n?.type === "blockScope" && n.takenLocalIdentifiers.has(e)) return !0;
		}
		return !1;
	}
	isIdentifierTakenInCallStack(e) {
		for (let t = this._stack.length - 1; t >= 0; --t) {
			let n = this._stack[t];
			if (n?.type === "blockScope" && n.takenLocalIdentifiers.has(e)) return !0;
		}
		return !1;
	}
	defineBlockVariable(e, t) {
		if (t.dataType === y) throw Error(`Tried to define variable '${e}' of unknown type`);
		for (let n = this._stack.length - 1; n >= 0; --n) {
			let r = this._stack[n];
			if (r?.type === "blockScope") {
				r.declarations.set(e, t);
				return;
			}
		}
		throw Error("No block scope found to define a variable in.");
	}
	setBlockExternals(e) {
		for (let t = this._stack.length - 1; t >= 0; --t) {
			let n = this._stack[t];
			if (n?.type === "blockScope") {
				Object.entries(e).forEach(([e, t]) => {
					n.externals.set(e, t);
				});
				return;
			}
		}
		throw Error("No block scope found to set externals in.");
	}
	clearBlockExternals() {
		for (let e = this._stack.length - 1; e >= 0; --e) {
			let t = this._stack[e];
			if (t?.type === "blockScope") {
				t.externals.clear();
				return;
			}
		}
		throw Error("No block scope found to clear externals in.");
	}
}, om = [
	"",
	"  ",
	"    ",
	"      ",
	"        ",
	"          ",
	"            ",
	"              ",
	"                "
], sm = om.length - 1, cm = class {
	identLevel = 0;
	get pre() {
		return om[this.identLevel] ?? om[sm].repeat(this.identLevel / sm) + om[this.identLevel % sm];
	}
	indent() {
		let e = this.pre;
		return this.identLevel++, e;
	}
	dedent() {
		return this.identLevel--, this.pre;
	}
	withResetLevel(e) {
		let t = this.identLevel;
		this.identLevel = 0;
		try {
			return e();
		} finally {
			this.identLevel = t;
		}
	}
};
function lm(e, t, n = "argument") {
	let r = !1;
	return {
		name: e,
		access: () => (r = !0, b(e, t, n, !1)),
		decoratedType: t,
		get used() {
			return r;
		}
	};
}
function um(e, t) {
	return () => {
		let n = e();
		if (n) return Zo(n, t);
	};
}
var dm = class {
	#e;
	_indentController = new cm();
	_itemStateStack = new am();
	#t = [];
	_declarations = [];
	_varyingLocations;
	#n = /* @__PURE__ */ new WeakSet();
	#r;
	gen;
	get varyingLocations() {
		return this._varyingLocations;
	}
	[r] = { itemStateStack: this._itemStateStack };
	bindGroupLayoutsToPlaceholderMap = /* @__PURE__ */ new Map();
	_nextFreeLayoutPlaceholderIdx = 0;
	fixedBindings = [];
	#i = new kp();
	enableExtensions;
	expectedType;
	#a;
	#o = 0;
	constructor(e) {
		this.enableExtensions = e.enableExtensions, this.#r = e.root ? new Xp(e.root) : new Yp(), this.#e = e.namespace[r], this.gen = e.shaderGenerator ?? new Ou(), this.gen.initGenerator(this);
	}
	registerImmediate(e) {
		if (this.#a !== void 0 && this.#a !== e) throw Error(`Cannot use both immediate variables '${_(this.#a) ?? "<unnamed>"}' and '${_(e) ?? "<unnamed>"}' in a single shader. At most one immediate variable is allowed per resolution.`);
		this.#a = e;
	}
	get usedImmediate() {
		return this.#a;
	}
	isIdentifierBanned(e) {
		return qi.has(e);
	}
	isIdentifierTaken(e, t) {
		return qi.has(e) || Yi.has(e) || Ji.has(e) || this.#e.takenGlobalIdentifiers.has(e) || (t === "block" ? this._itemStateStack.isIdentifierTakenLocally(e) : this._itemStateStack.isIdentifierTakenInCallStack(e));
	}
	makeUniqueIdentifier(e = "item", t) {
		if (t === "block" && (/* @__PURE__ */ Zi(e)).success && !this.isIdentifierTaken(e, t)) return this.reserveIdentifier(e, "block"), e;
		let n = /* @__PURE__ */ Xi(e), r = 0, i = this.#e.strategy === "random", a = i ? `${n}_${this.#o++}` : n;
		for (; this.isIdentifierTaken(a, t);) a = i ? `${n}_${this.#o++}` : `${n}_${++r}`;
		return this.reserveIdentifier(a, t), a;
	}
	reserveIdentifier(e, t) {
		if (t === "block") {
			let t = this._itemStateStack.topBlockScope;
			if (t) {
				t.takenLocalIdentifiers.add(e);
				return;
			}
		}
		this.#e.takenGlobalIdentifiers.add(e);
	}
	get pre() {
		return this._indentController.pre;
	}
	get topFunctionScope() {
		return this._itemStateStack.topFunctionScope;
	}
	get topFunctionReturnType() {
		let e = this._itemStateStack.topFunctionScope;
		return E(e, "Internal error, expected function scope to be present."), e.returnType;
	}
	get shelllessRepo() {
		return this.#e.shelllessRepo;
	}
	get blockDepth() {
		return this._itemStateStack.blockDepth;
	}
	indent() {
		return this._indentController.indent();
	}
	dedent() {
		return this._indentController.dedent();
	}
	getDedented(e) {
		return e.replaceAll(`\n${om[1]}`, "\n").replaceAll(RegExp(`^${om[1]}`, "g"), "");
	}
	withResetIndentLevel(e) {
		return this._indentController.withResetLevel(e);
	}
	getById(e) {
		let t = this._itemStateStack.getSnippetById(e);
		return t === void 0 ? null : t;
	}
	defineVariable(e, t) {
		this._itemStateStack.defineBlockVariable(e, t);
	}
	reportReturnType(e) {
		let t = this._itemStateStack.topFunctionScope;
		E(t, "Internal error, expected function scope to be present."), t.reportedReturnTypes.add(e);
	}
	pushBlockScope() {
		this._itemStateStack.pushBlockScope();
	}
	popBlockScope() {
		this._itemStateStack.pop("blockScope");
	}
	setBlockExternals(e) {
		this._itemStateStack.setBlockExternals(e);
	}
	clearBlockExternals() {
		this._itemStateStack.clearBlockExternals();
	}
	generateLog(e, t) {
		return this.#r.generateLog(this, e, t);
	}
	get logResources() {
		return this.#r.logResources;
	}
	resolveFunction(e) {
		try {
			let t = this._itemStateStack.pushFunctionScope(e.functionType, {}, e.returnType, e.externalMap);
			this._itemStateStack.pushBlockScope();
			let n = [];
			if (e.entryInput) {
				let { dataSchema: r, positionalArgs: i } = e.entryInput, a = e.params[0], o = r ? lm(this.makeUniqueIdentifier("_arg_0", "block"), r) : void 0;
				if (o && n.push(o), a?.type === _n.destructuredObject) for (let { name: e, alias: r } of a.props) {
					let a = i.find((t) => t.schemaKey === e);
					if (a) {
						let e = lm(this.makeUniqueIdentifier(r, "block"), a.type);
						n.push(e), t.argAccess[r] = e.access;
					} else o && (t.argAccess[r] = um(o.access, e));
				}
				else if (a?.type === _n.identifier) {
					let e = [];
					for (let t of i) {
						let r = lm(this.makeUniqueIdentifier(t.schemaKey, "block"), t.type);
						n.push(r), e.push({
							schemaKey: t.schemaKey,
							arg: r.access
						});
					}
					let r = new ua(o?.access, e);
					t.argAccess[a.name] = () => b("N/A", r, "argument");
				} else for (let e of i) {
					let r = this.makeUniqueIdentifier(`_arg_${e.schemaKey}`, "block"), i = lm(r, e.type);
					n.push(i), t.argAccess[r] = i.access;
				}
			} else for (let [r, i] of e.argTypes.entries()) {
				let a = e.params[r], o = Ie(i) ? i.addressSpace === "storage" ? i.access === "read" ? "readonly" : "mutable" : i.addressSpace : "argument";
				switch (a?.type) {
					case _n.identifier: {
						let e = lm(this.makeUniqueIdentifier(a.name, "block"), i, o);
						n.push(e), t.argAccess[a.name] = e.access;
						break;
					}
					case _n.destructuredObject: {
						let e = lm(this.makeUniqueIdentifier(`_arg_${r}`, "block"), i, o);
						n.push(e);
						for (let { name: n, alias: r } of a.props) t.argAccess[r] = um(e.access, n);
						break;
					}
					case void 0: i instanceof la || n.push({
						name: this.makeUniqueIdentifier(`_arg_${r}`, "block"),
						access: () => {
							throw Error("Unreachable: Accessing an argument that wasn't named in the function signature");
						},
						decoratedType: i,
						used: !1
					});
				}
			}
			let r, i = this.gen.functionDefinition({
				functionType: e.functionType,
				name: e.name,
				workgroupSize: e.workgroupSize,
				args: n,
				body: e.body,
				determineReturnType: () => {
					if (r) return r;
					if (r = e.returnType, r instanceof la && (r = g(t.reportedReturnTypes.values().next().value) ? r.completeStruct : void 0), !r) {
						let n = [...t.reportedReturnTypes];
						if (n.length === 0) r = _e;
						else {
							let e = rr(n);
							e && !e.hasImplicitConversions && (r = e.targetType);
						}
						if (!r) throw Error(`Expected function to have a single return type, got [${n.join(", ")}]. Cast explicitly to the desired type.`);
						r = Er(r), (e.functionType === "vertex" || e.functionType === "fragment") && (r = aa(r));
					}
					return r;
				}
			});
			if (!r) throw Error("Failed to determine return type");
			return {
				code: i,
				returnType: r
			};
		} finally {
			this._itemStateStack.pop("blockScope"), this._itemStateStack.pop("functionScope");
		}
	}
	addDeclaration(e, t) {
		this._declarations.push({
			name: t,
			code: e
		});
	}
	get declarations() {
		return this._declarations;
	}
	allocateLayoutEntry(e) {
		let t = this.bindGroupLayoutsToPlaceholderMap, n = t.get(e);
		return n || (n = `#BIND_GROUP_LAYOUT_${this._nextFreeLayoutPlaceholderIdx++}#`, t.set(e, n)), n;
	}
	allocateFixedEntry(e, t) {
		let n = this.fixedBindings.length, r = {
			layoutEntry: e,
			resource: t
		};
		return this.fixedBindings.push(r), this.report(Ap, {
			binding: r,
			entryStage: "none"
		}), {
			group: im,
			binding: n
		};
	}
	get rootProbes() {
		return this.#i;
	}
	report(e, t) {
		this.#i.report(e, t);
	}
	withProbeTransform(e, t, n) {
		return this.#i.withTransform(e, t, n);
	}
	withShaderStage(e, t) {
		let n = (t) => t.entryStage === "none" ? {
			...t,
			entryStage: e
		} : t;
		return this.withSlots([[Pp, e]], () => this.withProbeTransform(Ap, n, t));
	}
	#s(e) {
		for (let [t, n] of e.entries()) for (let e of n) this.report(t, e);
	}
	readSlot(e) {
		let t = this._itemStateStack.readSlot(e);
		if (t === void 0) throw new Pn(e);
		return t;
	}
	withSlots(e, t) {
		if (e.length === 0) return t();
		this._itemStateStack.pushSlotBindings(e);
		try {
			return t();
		} finally {
			this._itemStateStack.pop("slotBinding");
		}
	}
	withVaryingLocations(e, t) {
		this._varyingLocations = e;
		try {
			return t();
		} finally {
			this._varyingLocations = void 0;
		}
	}
	withRenamed(e, t, n) {
		if (!t) return n();
		let r = _(e);
		try {
			return v(e, t), n();
		} finally {
			r && v(e, r);
		}
	}
	unwrap(e) {
		if (Bt(e)) return this.withRenamed(e[s].inner, _(e), () => this.withSlots(e[s].pairs, () => this.unwrap(e[s].inner)));
		let t = e;
		for (;;) if (Rt(t)) t = this.readSlot(t);
		else if (zt(t)) t = this._getOrCompute(t);
		else break;
		return t;
	}
	#c(e) {
		for (let [t, n] of e) if (!t.areEqual(this._itemStateStack.readSlot(t), n)) return !1;
		return !0;
	}
	_getOrCompute(e) {
		let t = this.#e.memoizedLazy.get(e) ?? [];
		this._itemStateStack.pushItem();
		try {
			for (let e of t) if (this.#c(e.slotToValueMap)) return e.result;
			this.pushMode(new Ut());
			let n;
			try {
				n = e[r].compute();
			} finally {
				this.popMode("normal");
			}
			let i = /* @__PURE__ */ new Map();
			for (let e of this._itemStateStack.topItem.usedSlots) i.set(e, this._itemStateStack.readSlot(e));
			return t.push({
				slotToValueMap: i,
				result: n
			}), this.#e.memoizedLazy.set(e, t), n;
		} catch (t) {
			throw t instanceof Mn ? t.appendToTrace(e) : new Mn(t, [e]);
		} finally {
			this._itemStateStack.pop("item");
		}
	}
	_getOrInstantiate(e) {
		let t = this.#e.memoizedResolves.get(e) ?? [];
		this._itemStateStack.pushItem();
		try {
			for (let e of t) if (this.#c(e.slotToValueMap)) return e.probes && this.#s(e.probes), e.result;
			let n = new kp(), r = this.#i;
			this.#i = n;
			let i;
			try {
				if (wt(e)) i = b(this.gen.emitTypeAnnotation(e), _e, "runtime");
				else if (zt(e) || Rt(e)) i = this.resolve(this.unwrap(e));
				else if (Gt(e)) i = e[u](this);
				else if (dt(e)) {
					let t = this.#e.shelllessRepo.get(e, void 0);
					if (!t) throw Error(`Couldn't resolve ${e.name}. Make sure it's a function that accepts no arguments, or call it from another TypeGPU function.`);
					return this.withResetIndentLevel(() => this.resolve(t));
				} else throw TypeError(`Unresolvable internal value: ${$e(e)}`);
			} finally {
				this.#i = r, this.#s(n);
			}
			let a = /* @__PURE__ */ new Map();
			for (let e of this._itemStateStack.topItem.usedSlots) a.set(e, this._itemStateStack.readSlot(e));
			return t.push({
				slotToValueMap: a,
				result: i,
				probes: n.isEmpty ? void 0 : n
			}), this.#e.memoizedResolves.set(e, t), i;
		} catch (t) {
			throw t instanceof Mn ? t.appendToTrace(e) : new Mn(t, [e]);
		} finally {
			this._itemStateStack.pop("item");
		}
	}
	resolve(e, t) {
		if (typeof e == "string") {
			if (!t || t === y) throw Error(`Strings cannot be injected into WGSL directly (tried to inject '${e}'). Look for TypeGPU APIs that cover your use-case, or resort to using tgpu['~unstable'].rawCodeSnippet for raw code injection.`);
			return b(e, t, "runtime");
		}
		if ((ac(e) || Zp(e)) && !Bt(e)) {
			if (this.#n.has(e) && !this.#e.memoizedResolves.has(e)) throw Error(`Recursive function ${e} detected. Recursion is not allowed on the GPU.`);
			this.#n.add(e);
		}
		if (Bt(e)) return this.withRenamed(e[s].inner, _(e), () => this.withSlots(e[s].pairs, () => this.resolve(e[s].inner, t)));
		if (m(e) || dt(e)) {
			if (this._itemStateStack.itemDepth === 0) try {
				this.pushMode(new Wt());
				let t = sn(this, () => this._getOrInstantiate(e));
				return b(`${this._declarations.map((e) => e.code).join("\n\n")}${t.value}`, _e, "runtime");
			} finally {
				this.popMode("codegen");
			}
			return this._getOrInstantiate(e);
		}
		if (typeof e == "number") {
			let n = t ?? Tr(e).dataType;
			return E(n !== y, "Schema has to be known for resolving numbers"), this.gen.numericLiteral(e, n);
		}
		if (typeof e == "boolean") return b(e ? "true" : "false", k, "constant", !1);
		if (t && Fe(t)) {
			if (!Array.isArray(e)) throw new D(`Cannot coerce ${e} into value of type '${t}'`);
			if (t.elementCount !== e.length) throw new D(`Cannot create value of type '${t}' from an array of length: ${e.length}`);
			return this.gen.typeInstantiation(t, e.map((e) => b(e, t.elementType, "runtime")));
		}
		if (t && g(t)) return this.gen.typeInstantiation(t, Object.entries(t.propTypes).map(([t, n]) => b(e[t], n, "runtime")));
		throw e === null ? new D("'null' is not resolvable. 'null' is only allowed in comptime checks.") : new D(`Value ${$e(e)} is not resolvable${t && t !== y ? ` to type ${$e(t)}` : ""}`);
	}
	resolveSnippet(e) {
		return Pt(this.resolve(e.value, e.dataType).value, e);
	}
	pushMode(e) {
		this.#t.push(e);
	}
	popMode(e) {
		let t = this.#t.pop();
		e !== void 0 && E(t?.type === e, "Unexpected mode");
	}
	get mode() {
		return this.#t[this.#t.length - 1] ?? ln;
	}
};
function fm(e, t) {
	let n = new dm(t), r = (t.config ? n.withSlots(t.config(new ic([])).bindings, () => n.resolve(e)) : n.resolve(e)).value, i = n.bindGroupLayoutsToPlaceholderMap, a = [], o = Fp(new Set([...i.keys()].map((e) => e.index).filter((e) => e !== void 0))), s = [...n.rootProbes.get(Ap)], c = n.fixedBindings.map((e, t) => [String(t), jp(e, s)]), l = [], u = c.length > 0 ? (() => {
		let e = o.next().value, i = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(sp(Object.fromEntries(c)), "catchallLayout");
		return a[e] = i, r = r.replaceAll(im, String(e)), l.push([im, String(e)]), [e, new hp(t.root, i, Object.fromEntries(n.fixedBindings.map((e, t) => [String(t), e.resource])))];
	})() : void 0;
	for (let [e, t] of i.entries()) {
		let n = e.index ?? o.next().value;
		a[n] = e, r = r.replaceAll(t, String(n)), l.push([t, String(n)]);
	}
	t.enableExtensions && t.enableExtensions.length > 0 && (r = `${t.enableExtensions.map((e) => `enable ${e};`).join("\n")}\n\n${r}`);
	let d = n.declarations.map(({ name: e, code: t }) => ({
		name: e,
		code: l.reduce((e, [t, n]) => e.replaceAll(t, n), t)
	}));
	return t.minify && (r = tm(r), d = d.map((e) => ({
		...e,
		code: tm(e.code)
	}))), {
		code: r,
		declarations: d,
		usedBindGroupLayouts: a,
		catchall: u,
		logResources: n.logResources,
		usedImmediate: n.usedImmediate
	};
}
// node_modules/typegpu/std/bitcast.js
var pm = /* @__PURE__ */ new ArrayBuffer(16), mm = {
	f32: new Float32Array(pm),
	u32: new Uint32Array(pm),
	i32: new Int32Array(pm),
	u16: new Uint16Array(pm)
};
function hm(e, t) {
	if (typeof e == "number") t[0] = e;
	else for (let n = 0; n < e.length; n++) t[n] = e[n];
}
function gm(e, t) {
	if (typeof e == "number") t[0] = vr(e);
	else for (let n = 0; n < e.length; n++) t[n] = vr(e[n]);
}
function _m(e, t) {
	let n = "componentCount" in t ? t.componentCount : 1, r = [];
	for (let t = 0; t < n; t++) r.push(e[t]);
	return t(...r);
}
function vm(e, t) {
	let n = "componentCount" in t ? t.componentCount : 1, r = [];
	for (let t = 0; t < n; t++) r.push(yr(e[t]));
	return t(...r);
}
var ym = (e, t) => {
	let n = "primitive" in e ? e.primitive : e, r = "primitive" in t ? t.primitive : t;
	return (e) => (n.type === "f16" ? gm(e, mm.u16) : hm(e, mm[n.type]), r.type === "f16" ? vm(mm.u16, t) : _m(mm[r.type], t));
};
function Q(e, t) {
	return /* @__PURE__ */ W({
		name: "bitcast",
		normalImpl: ym(e, t),
		codegenImpl: (e, [n]) => e.gen.emitCall("bitcast", [Or(t)], [n]),
		signature: (n) => {
			let r = or([n], [e]);
			if (!r) throw new Hn([n], [e]);
			return {
				argTypes: r,
				returnType: t
			};
		},
		sideEffects: !1
	});
}
var bm = {
	f16: { f16: Q(Sr, Sr) },
	f32: {
		f32: Q(M, M),
		i32: Q(M, j),
		u32: Q(M, A),
		vec2h: Q(M, si)
	},
	i32: {
		f32: Q(j, M),
		i32: Q(j, j),
		u32: Q(j, A),
		vec2h: Q(j, si)
	},
	u32: {
		f32: Q(A, M),
		i32: Q(A, j),
		u32: Q(A, A),
		vec2h: Q(A, si)
	},
	vec2h: {
		f32: Q(si, M),
		i32: Q(si, j),
		u32: Q(si, A),
		vec2h: Q(si, si)
	},
	vec3h: { vec3h: Q(li, li) },
	vec2f: {
		vec2f: Q(N, N),
		vec2i: Q(N, P),
		vec2u: Q(N, F),
		vec4h: Q(N, di)
	},
	vec2i: {
		vec2f: Q(P, N),
		vec2i: Q(P, P),
		vec2u: Q(P, F),
		vec4h: Q(P, di)
	},
	vec2u: {
		vec2f: Q(F, N),
		vec2i: Q(F, P),
		vec2u: Q(F, F),
		vec4h: Q(F, di)
	},
	vec4h: {
		vec2f: Q(di, N),
		vec2i: Q(di, P),
		vec2u: Q(di, F),
		vec4h: Q(di, di)
	},
	vec3f: {
		vec3f: Q(I, I),
		vec3i: Q(I, L),
		vec3u: Q(I, R)
	},
	vec3i: {
		vec3f: Q(L, I),
		vec3i: Q(L, L),
		vec3u: Q(L, R)
	},
	vec3u: {
		vec3f: Q(R, I),
		vec3i: Q(R, L),
		vec3u: Q(R, R)
	},
	vec4f: {
		vec4f: Q(z, z),
		vec4i: Q(z, B),
		vec4u: Q(z, V)
	},
	vec4i: {
		vec4f: Q(B, z),
		vec4i: Q(B, B),
		vec4u: Q(B, V)
	},
	vec4u: {
		vec4f: Q(V, z),
		vec4i: Q(V, B),
		vec4u: Q(V, V)
	}
};
function xm(e, t) {
	if ("type" in e && e.type in bm) {
		let n = bm[e.type];
		if ("type" in t && t.type in n) return n[t.type];
	}
	throw Error(`Incorrect bitcast from ${_(e)} to ${_(t)}.`);
}
var Sm = hi(xm), Cm = { endianness: "little" }, wm = /* @__PURE__ */ new ArrayBuffer(4), Tm = new Gu(wm, Cm), Em = new Wu(wm, Cm);
function Dm(e) {
	return Tm.seekTo(0), Tm.writeUint32(e), Em.seekTo(0), Em;
}
var Om = /* @__PURE__ */ W({
	name: "unpack2x16float",
	normalImpl: (e) => {
		let t = Dm(e);
		return N(Od(t), Od(t));
	},
	signature: {
		argTypes: [A],
		returnType: N
	},
	codegenImpl: (e, [t]) => S`unpack2x16float(${t})`,
	sideEffects: !1
}), $ = (e) => Sm(A, M)(e ?? 0), km = (e) => Sm(A, j)(e ?? 0), Am = (e) => Om(e ?? 0), jm = {
	f32: (e) => $(e[0]),
	f16: (e) => Am(e[0]).x,
	i32: (e) => km(e[0]),
	u32: (e) => e[0] ?? 0,
	bool: (e) => !!e[0],
	vec2f: (e) => N($(e[0]), $(e[1])),
	vec3f: (e) => I($(e[0]), $(e[1]), $(e[2])),
	vec4f: (e) => z($(e[0]), $(e[1]), $(e[2]), $(e[3])),
	vec2h(e) {
		let t = Am(e[0]);
		return si(t.x, t.y);
	},
	vec3h(e) {
		let t = Am(e[0]), n = Am(e[1]);
		return li(t.x, t.y, n.x);
	},
	vec4h(e) {
		let t = Am(e[0]), n = Am(e[1]);
		return di(t.x, t.y, n.x, n.y);
	},
	vec2i: (e) => P(km(e[0]), km(e[1])),
	vec3i: (e) => L(km(e[0]), km(e[1]), km(e[2])),
	vec4i: (e) => B(km(e[0]), km(e[1]), km(e[2]), km(e[3])),
	vec2u: (e) => F(e[0] ?? 0, e[1] ?? 0),
	vec3u: (e) => R(e[0] ?? 0, e[1] ?? 0, e[2] ?? 0),
	vec4u: (e) => V(e[0] ?? 0, e[1] ?? 0, e[2] ?? 0, e[3] ?? 0),
	"vec2<bool>": (e) => ci(!!e[0], !!e[1]),
	"vec3<bool>": (e) => ui(!!e[0], !!e[1], !!e[2]),
	"vec4<bool>": (e) => fi(!!e[0], !!e[1], !!e[2], !!e[3]),
	mat2x2f: (e) => Pa($(e[0]), $(e[1]), $(e[2]), $(e[3])),
	mat3x3f: (e) => Fa($(e[0]), $(e[1]), $(e[2]), $(e[4]), $(e[5]), $(e[6]), $(e[8]), $(e[9]), $(e[10])),
	mat4x4f: (e) => Ia($(e[0]), $(e[1]), $(e[2]), $(e[3]), $(e[4]), $(e[5]), $(e[6]), $(e[7]), $(e[8]), $(e[9]), $(e[10]), $(e[11]), $(e[12]), $(e[13]), $(e[14]), $(e[15]))
};
function Mm(e, t) {
	let n = jm[t.type];
	if (n) return n(e);
	if (g(t)) {
		let n = Object.keys(t.propTypes), r = Nm(e, Object.values(t.propTypes));
		return Object.fromEntries(n.map((e, t) => [e, r[t]]));
	}
	if (Fe(t)) {
		let n = t.elementType, r = t.elementCount;
		return Nm(e, Array.from({ length: r }, () => n));
	}
	throw Error(`Cannot deserialize data of type ${t.type}`);
}
function Nm(e, t) {
	let n = 0;
	return t.map((t) => {
		if (!Pe(t)) return t;
		let r = Math.ceil(U(t) / 4), i = Mm(e.subarray(n, n + r), t);
		return n += r, i;
	});
}
function Pm(e, t) {
	return Nm(e, t).map(et);
}
function Fm(e) {
	let { indexBuffer: t, dataBuffer: n, logIdToMeta: r, options: i } = e;
	n.read().then((e) => {
		e.filter((e) => e.id).forEach(({ id: e, serializedData: t }) => {
			let { argTypes: n, op: a } = r.get(e), o = Pm(new Uint32Array(t), n);
			o.length === 0 && o.push(""), a.bind(console)(`%c${i.messagePrefix}%c ${o[0]}`, "background: #936ff5; color: white;", "color: inherit; background: none", ...o.slice(1));
		});
	}), t.read().then((e) => {
		e > i.logCountLimit && Qe.warn("log-limit-exceeded", `Log count limit per dispatch (${i.logCountLimit}) exceeded by ${e - i.logCountLimit} calls. Consider increasing the limit by passing appropriate options to tgpu.init().`);
	}), n.buffer.clear(), t.buffer.clear();
}
// node_modules/typegpu/core/querySet/querySet.js
function Im(e, t, n, r) {
	return new Rm(e, t, n, r);
}
function Lm(e) {
	let t = e;
	return t?.resourceType === "query-set" && !!t[r];
}
var Rm = class {
	resourceType = "query-set";
	#e;
	#t = !1;
	#n = !0;
	#r = void 0;
	#i = void 0;
	[i];
	[r];
	constructor(e, t, n, a) {
		this.#e = !a, this[i] = {
			type: "query-set",
			device: e.device,
			queryType: t,
			count: n,
			raw: a,
			label: void 0
		};
		let o = this;
		this[r] = {
			get readBuffer() {
				return o.#r ||= o[i].device.createBuffer({
					size: o.count * BigUint64Array.BYTES_PER_ELEMENT,
					usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
				}), o.#r;
			},
			get resolveBuffer() {
				return o.#i ||= o[i].device.createBuffer({
					size: o.count * BigUint64Array.BYTES_PER_ELEMENT,
					usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC
				}), o.#i;
			},
			materialize: () => {
				if (this.#t) throw Error("This QuerySet has been destroyed.");
				let e = this[i];
				return e.raw ||= e.device.createQuerySet({
					type: e.queryType,
					count: e.count
				}), e.raw;
			}
		};
	}
	get type() {
		return this[i].queryType;
	}
	get count() {
		return this[i].count;
	}
	get querySet() {
		return this[r].materialize();
	}
	get destroyed() {
		return this.#t;
	}
	get available() {
		return this.#n;
	}
	$name(e) {
		v(this, e);
		let t = this[i].raw;
		return t && (t.label = e), this;
	}
	resolve() {
		if (this.#t) throw Error("This QuerySet has been destroyed.");
		if (!this.#n) throw Error("This QuerySet is busy resolving or reading.");
		let e = this[i].device.createCommandEncoder();
		e.resolveQuerySet(this.querySet, 0, this.count, this[r].resolveBuffer, 0), this[i].device.queue.submit([e.finish()]);
	}
	async read() {
		if (!this.#i) throw Error("QuerySet must be resolved before reading.");
		this.#n = !1;
		try {
			let e = this[i].device.createCommandEncoder();
			e.copyBufferToBuffer(this[r].resolveBuffer, 0, this[r].readBuffer, 0, this.count * BigUint64Array.BYTES_PER_ELEMENT), this[i].device.queue.submit([e.finish()]);
			let t = this[r].readBuffer;
			await t.mapAsync(GPUMapMode.READ);
			let n = new BigUint64Array(t.getMappedRange().slice());
			return t.unmap(), Array.from(n);
		} finally {
			this.#n = !0;
		}
	}
	destroy() {
		this.#t || (this.#t = !0, this[i].raw && this.#e && this[i].raw.destroy(), this.#r?.destroy(), this.#i?.destroy(), this.#r = this.#i = void 0);
	}
};
// node_modules/typegpu/core/pipeline/timeable.js
function zm(e, t, n) {
	return e.timestampWrites ? {
		...e,
		performanceCallback: t
	} : {
		...e,
		performanceCallback: t,
		timestampWrites: {
			querySet: n,
			beginningOfPassWriteIndex: 0,
			endOfPassWriteIndex: 1
		}
	};
}
function Bm(e, t, n) {
	if (!n.enabledFeatures.has("timestamp-query")) throw Error("Timestamp writes require the \"timestamp-query\" feature to be enabled on GPU device.");
	let r = { querySet: t.querySet };
	return t.beginningOfPassWriteIndex !== void 0 && (r.beginningOfPassWriteIndex = t.beginningOfPassWriteIndex), t.endOfPassWriteIndex !== void 0 && (r.endOfPassWriteIndex = t.endOfPassWriteIndex), {
		...e,
		timestampWrites: r
	};
}
var Vm = /* @__PURE__ */ new WeakMap();
async function Hm(e, t) {
	if (!e.available) return;
	let n;
	try {
		n = await e.read();
	} catch {
		return;
	}
	for (let { priors: e, callback: r } of t) {
		let t = n[e.timestampWrites?.beginningOfPassWriteIndex ?? 0], i = n[e.timestampWrites?.endOfPassWriteIndex ?? 1];
		if (t === void 0 || i === void 0) throw Error("QuerySet did not return valid timestamps.");
		try {
			await r(t, i);
		} catch (e) {
			console.error("An error was thrown from a performance callback (withPerformanceCallback). Errors thrown here cannot be caught by the caller, so handle them within the callback itself.", e);
		}
	}
}
function Um(e, t) {
	let n = t.timestampWrites?.querySet, i = t.performanceCallback;
	if (!n) throw Error("Cannot dispatch workgroups with performance callback without a query set.");
	if (!Lm(n)) throw Error("Performance callback with raw GPUQuerySet is not supported. Use TgpuQuerySet instead.");
	let a = e[r];
	if (a.adopted) return !1;
	let { root: o } = a;
	a.beforeFinish.set(n, (e) => {
		e.resolveQuerySet(o.unwrap(n), 0, n.count, n[r].resolveBuffer, 0);
	});
	let s = Vm.get(e);
	s || (s = /* @__PURE__ */ new Map(), Vm.set(e, s));
	let c = s.get(n);
	if (!c) {
		let e = [];
		c = e, s.set(n, e), a.afterSubmit.set(n, () => {
			s.delete(n), Hm(n, e);
		});
	}
	return c.some((e) => e.priors === t) || c.push({
		priors: t,
		callback: i
	}), !0;
}
// node_modules/typegpu/core/pipeline/drawState.js
var Wm = class {
	bindGroups = /* @__PURE__ */ new Map();
	vertexBuffers = /* @__PURE__ */ new Map();
	immediates = new Ep();
	currentPipeline;
	indexBuffer;
	stencilReference;
	appliedStencilReference = 0;
	version = 0;
	rawAccessed = !1;
}, Gm = class {
	bindGroups = /* @__PURE__ */ new Map();
	immediates = new Ep();
	currentPipeline;
	version = 0;
	rawAccessed = !1;
};
function Km(e, t, n) {
	lp(t) ? e.bindGroups.set(t.layout, t) : e.bindGroups.set(t, n), e.version++;
}
function qm(e, t) {
	e.currentPipeline !== t && (e.currentPipeline = t, e.version++);
}
function Jm(e, t, n) {
	let { buffer: r, indexFormat: i, offsetBytes: a, sizeBytes: o } = n;
	$t(r) ? e.setIndexBuffer(t.unwrap(r), i, a, o) : e.setIndexBuffer(r, i, a, o);
}
function Ym(e, t, n, r, i) {
	let a = new Set(n);
	if (n.forEach((n, o) => {
		if (r && o === r[0]) e.setBindGroup(o, t.unwrap(r[1])), a.delete(n);
		else {
			let r = i(n);
			r !== void 0 && (a.delete(n), lp(r) ? e.setBindGroup(o, t.unwrap(r)) : e.setBindGroup(o, r));
		}
	}), a.size > 0) throw new In(a);
}
function Xm(e, t, n, r) {
	let i = /* @__PURE__ */ new Set();
	if (n.forEach((n, a) => {
		let o = r(n);
		!o || !o.buffer ? i.add(n) : $t(o.buffer) ? e.setVertexBuffer(a, t.unwrap(o.buffer), o.offset, o.size) : e.setVertexBuffer(a, o.buffer, o.offset, o.size);
	}), i.size > 0) throw new Ln(i);
}
function Zm(e, t, n, i) {
	let { core: a, priors: o } = n[r], s = a.unwrap();
	e.setPipeline(s.pipeline), Ym(e, t, s.usedBindGroupLayouts, s.catchall, (e) => i.bindGroups.get(e) ?? o.bindGroupLayoutMap?.get(e)), Xm(e, t, s.usedVertexLayouts, (e) => {
		let t = i.vertexBuffers.get(e);
		if (t !== void 0) return t;
		let n = o.vertexLayoutMap?.get(e);
		return n === void 0 ? void 0 : { buffer: n };
	});
	let c = i.indexBuffer ?? o.indexBuffer;
	if (c !== void 0 && Jm(e, t, c), typeof e.setStencilReference == "function") {
		let t = i.stencilReference ?? o.stencilReference ?? 0;
		(i.rawAccessed || t !== i.appliedStencilReference) && (e.setStencilReference(t), i.appliedStencilReference = t);
	}
}
function Qm(e, t, n, i) {
	let { core: a, priors: o } = n[r], s = a.unwrap();
	e.setPipeline(s.pipeline), Ym(e, t, s.usedBindGroupLayouts, s.catchall, (e) => i.bindGroups.get(e) ?? o.bindGroupLayoutMap?.get(e));
}
function $m(e) {
	if (!e) throw Error("No index buffer is set. Call pipeline.withIndexBuffer or pass.setIndexBuffer before drawing indexed geometry.");
}
function eh(e, t) {
	return !e || e[r].adopted ? !1 : (e[r].afterSubmit.set(t, () => Fm(t)), !0);
}
function th(e, t, n, r) {
	n && eh(e, n), r.performanceCallback && Um(e, r), r.encoder === void 0 && e.submit();
}
var nh = {
	render: {
		into: "drawing into a render pass",
		intoRaw: "drawing into a render pass of a raw or wrapped GPUCommandEncoder",
		begin: "beginRenderPass"
	},
	compute: {
		into: "dispatching into a compute pass",
		intoRaw: "dispatching into a compute pass of a raw or wrapped GPUCommandEncoder",
		begin: "beginComputePass"
	}
};
function rh(e, t, n, r, i, a = !1) {
	nh[i], r && eh(t, r);
}
function ih(e, t, n, i, a, o = !1) {
	let { state: s, rawPass: c } = t, { core: l, priors: u } = n[r];
	qm(s, n), i && $m(s.indexBuffer ?? u.indexBuffer);
	let d = l.unwrap();
	o || rh(l, t.owner, !!u.timestampWrites, d.logResources, "render", !!u.colorAttachment || !!u.depthStencilAttachment), (s.rawAccessed || t.appliedVersion !== s.version) && (Zm(c, e, n, s), t.appliedVersion = s.version), d.usedImmediate !== void 0 && s.immediates.write(c, d.usedImmediate, u.immediatesMap, !s.rawAccessed), a(c);
}
function ah(e, t, n, i, a = !1) {
	let { state: o, rawPass: s } = t, { core: c, priors: l } = n[r];
	qm(o, n);
	let u = c.unwrap();
	a || rh(c, t.owner, !!l.timestampWrites, u.logResources, "compute"), (o.rawAccessed || t.appliedVersion !== o.version) && (Qm(s, e, n, o), t.appliedVersion = o.version), u.usedImmediate !== void 0 && o.immediates.write(s, u.usedImmediate, l.immediatesMap, !o.rawAccessed), i(s);
}
// node_modules/typegpu/memo.js
var oh = class {
	#e = /* @__PURE__ */ new WeakMap();
	#t;
	constructor(e) {
		this.#t = e;
	}
	getOrMake(e, ...t) {
		if (this.#e.has(e)) return this.#e.get(e);
		let n = this.#t(e, ...t);
		return this.#e.set(e, n), n;
	}
};
// node_modules/typegpu/core/pipeline/typeGuards.js
function sh(e) {
	let t = e;
	return t?.resourceType === "command-encoder" && m(t);
}
function ch(e) {
	let t = e;
	return (t?.resourceType === "render-pass" || t?.resourceType === "render-bundle-encoder") && m(t);
}
function lh(e) {
	let t = e;
	return t?.resourceType === "compute-pass" && m(t);
}
function uh(e) {
	return typeof e?.getCurrentTexture == "function";
}
function dh(e) {
	let t = e;
	return !m(t) && typeof t?.beginRenderPass == "function" && typeof t?.beginComputePass == "function";
}
function fh(e) {
	let t = e;
	return !m(t) && typeof t?.dispatchWorkgroups == "function" && t?.beginRenderPass === void 0;
}
function ph(e) {
	let t = e;
	return !m(t) && typeof t?.executeBundles == "function" && typeof t?.draw == "function";
}
function mh(e) {
	let t = e;
	return !m(t) && typeof t?.draw == "function" && typeof t?.finish == "function" && t?.executeBundles === void 0 && t?.beginRenderPass === void 0 && t?.dispatchWorkgroups === void 0;
}
// node_modules/typegpu/core/commandEncoder/attachments.js
var hh = new oh((e) => e.createView());
function gh(e, t) {
	return Zf(t) ? hh.getOrMake(e.unwrap(t)) : Qf(t) ? e.unwrap(t) : uh(t) ? hh.getOrMake(t.getCurrentTexture()) : t;
}
function _h(e, t) {
	let { querySet: n, beginningOfPassWriteIndex: r, endOfPassWriteIndex: i } = t, a = { querySet: Lm(n) ? e.unwrap(n) : n };
	return r !== void 0 && (a.beginningOfPassWriteIndex = r), i !== void 0 && (a.endOfPassWriteIndex = i), a;
}
// node_modules/typegpu/core/commandEncoder/computePass.js
function vh(e, t) {
	let { rawEncoder: n, root: i } = e[r], a = {};
	return t?.label !== void 0 && (a.label = t.label), t?.timestampWrites !== void 0 && (a.timestampWrites = _h(i, t.timestampWrites)), new bh(i, n.beginComputePass(a), e);
}
function yh(e, t) {
	let n = new bh(e, t, void 0);
	return n[r].state.rawAccessed = !0, n;
}
var bh = class {
	[r];
	resourceType = "compute-pass";
	#e;
	constructor(e, t, n) {
		this.#e = e, this[r] = {
			rawPass: t,
			state: new Gm(),
			owner: n,
			appliedVersion: void 0
		};
	}
	#t(e) {
		let t = this[r], n = t.state.currentPipeline;
		if (!n) throw Error("Cannot dispatch without a call to pass.setPipeline");
		ah(this.#e, t, n, e);
	}
	setPipeline(e) {
		qm(this[r].state, e);
	}
	setBindGroup(e, t) {
		Km(this[r].state, e, t);
	}
	setImmediates(e, t) {
		this[r].state.immediates.set(e, t);
	}
	dispatchWorkgroups(e, t, n) {
		this.#t((r) => r.dispatchWorkgroups(e, t, n));
	}
	dispatchWorkgroupsIndirect(e, t) {
		let n = Qt(e) ? e : e.buffer, r = hd(e, t, 12, "dispatchWorkgroupsIndirect");
		this.#t((e) => e.dispatchWorkgroupsIndirect(n, r));
	}
	end() {
		this[r].rawPass.end();
	}
	$name(e) {
		return v(this, e), this[r].rawPass.label = e, this;
	}
};
// node_modules/typegpu/core/commandEncoder/renderPass.js
function xh(e) {
	let t, n = "all";
	if (Zf(e) ? t = e.props.format : Qf(e) && (t = e[r].format, n = e[r].aspect ?? "all"), t !== void 0) return {
		hasDepth: t.includes("depth") && n !== "stencil-only",
		hasStencil: t.includes("stencil") && n !== "depth-only"
	};
}
function Sh(e, t) {
	let n = {
		...e,
		view: t
	}, r = xh(e.view);
	if (r === void 0 && (e.depthLoadOp !== void 0 || e.depthStoreOp !== void 0 || e.stencilLoadOp !== void 0 || e.stencilStoreOp !== void 0)) return n;
	let { hasDepth: i, hasStencil: a } = r ?? {
		hasDepth: !0,
		hasStencil: !1
	};
	return i && !e.depthReadOnly && (n.depthLoadOp ??= "clear", n.depthStoreOp ??= "store", n.depthClearValue ??= 1), a && !e.stencilReadOnly && (n.stencilLoadOp ??= "clear", n.stencilStoreOp ??= "store"), n;
}
function Ch(e, t) {
	let { rawEncoder: n, root: i } = e[r], a = { colorAttachments: (t.colorAttachments === void 0 ? [] : Array.isArray(t.colorAttachments) ? t.colorAttachments : [t.colorAttachments]).map((e) => {
		if (e === null) return null;
		let t = {
			...e,
			loadOp: e.loadOp ?? "clear",
			storeOp: e.storeOp ?? "store",
			view: gh(i, e.view)
		};
		return e.resolveTarget !== void 0 && (t.resolveTarget = gh(i, e.resolveTarget)), t;
	}) };
	return t.label !== void 0 && (a.label = t.label), t.depthStencilAttachment !== void 0 && (a.depthStencilAttachment = Sh(t.depthStencilAttachment, gh(i, t.depthStencilAttachment.view))), t.occlusionQuerySet !== void 0 && (a.occlusionQuerySet = Lm(t.occlusionQuerySet) ? i.unwrap(t.occlusionQuerySet) : t.occlusionQuerySet), t.timestampWrites !== void 0 && (a.timestampWrites = _h(i, t.timestampWrites)), t.maxDrawCount !== void 0 && (a.maxDrawCount = t.maxDrawCount), new Oh(i, n.beginRenderPass(a), e);
}
function wh(e, t) {
	return new Dh(e, e.device.createRenderBundleEncoder(t), void 0);
}
function Th(e, t) {
	let n = typeof t.executeBundles == "function" ? new Oh(e, t, void 0) : new Eh(e, t, void 0);
	return n[r].state.rawAccessed = !0, n;
}
var Eh = class {
	[r];
	resourceType = "render-bundle-encoder";
	#e;
	constructor(e, t, n) {
		this.#e = e, this[r] = {
			rawPass: t,
			state: new Wm(),
			owner: n,
			appliedVersion: void 0
		};
	}
	#t(e, t) {
		let n = this[r], i = n.state.currentPipeline;
		if (!i) throw Error("Cannot draw without a call to pass.setPipeline");
		ih(this.#e, n, i, e, t);
	}
	setPipeline(e) {
		qm(this[r].state, e);
	}
	setBindGroup(e, t) {
		Km(this[r].state, e, t);
	}
	setVertexBuffer(e, t, n, i) {
		let { state: a } = this[r];
		a.vertexBuffers.set(e, {
			buffer: t,
			offset: n,
			size: i
		}), a.version++;
	}
	setIndexBuffer(e, t, n, i) {
		let { state: a } = this[r];
		a.indexBuffer = {
			buffer: e,
			indexFormat: t,
			offsetBytes: n,
			sizeBytes: i
		}, a.version++;
	}
	setImmediates(e, t) {
		this[r].state.immediates.set(e, t);
	}
	draw(e, t, n, r) {
		this.#t(!1, (i) => i.draw(e, t, n, r));
	}
	drawIndexed(e, t, n, r, i) {
		this.#t(!0, (a) => a.drawIndexed(e, t, n, r, i));
	}
	drawIndirect(e, t) {
		let n = Qt(e) ? e : e.buffer, r = hd(e, t, 16, "drawIndirect");
		this.#t(!1, (e) => e.drawIndirect(n, r));
	}
	drawIndexedIndirect(e, t) {
		let n = Qt(e) ? e : e.buffer, r = hd(e, t, 20, "drawIndexedIndirect");
		this.#t(!0, (e) => e.drawIndexedIndirect(n, r));
	}
	$name(e) {
		return v(this, e), this[r].rawPass.label = e, this;
	}
}, Dh = class extends Eh {
	resourceType = "render-bundle-encoder";
	finish(e) {
		return this[r].rawPass.finish(e);
	}
}, Oh = class extends Eh {
	resourceType = "render-pass";
	setViewport(e, t, n, i, a, o) {
		this[r].rawPass.setViewport(e, t, n, i, a, o);
	}
	setScissorRect(e, t, n, i) {
		this[r].rawPass.setScissorRect(e, t, n, i);
	}
	setBlendConstant(e) {
		this[r].rawPass.setBlendConstant(e);
	}
	setStencilReference(e) {
		let { state: t } = this[r];
		t.stencilReference = e, t.version++;
	}
	beginOcclusionQuery(e) {
		this[r].rawPass.beginOcclusionQuery(e);
	}
	endOcclusionQuery() {
		this[r].rawPass.endOcclusionQuery();
	}
	executeBundles(e) {
		let t = this[r];
		t.rawPass.executeBundles(e), t.appliedVersion = void 0, t.state.immediates.invalidate();
	}
	end() {
		this[r].rawPass.end();
	}
};
// node_modules/typegpu/core/commandEncoder/commandEncoder.js
function kh(e, t) {
	return new jh(e, e.device.createCommandEncoder(t), !1);
}
function Ah(e, t) {
	return new jh(e, t, !0);
}
var jh = class {
	[r];
	resourceType = "command-encoder";
	constructor(e, t, n) {
		this[r] = {
			rawEncoder: t,
			root: e,
			adopted: n,
			beforeFinish: /* @__PURE__ */ new Map(),
			afterSubmit: /* @__PURE__ */ new Map()
		};
	}
	beginRenderPass(e) {
		return Ch(this, e);
	}
	beginComputePass(e) {
		return vh(this, e);
	}
	#e() {
		let { rawEncoder: e, beforeFinish: t } = this[r];
		for (let n of t.values()) n(e);
		t.clear();
	}
	submit() {
		let { rawEncoder: e, root: t, afterSubmit: n } = this[r];
		this.#e(), t.device.queue.submit([e.finish()]);
		for (let e of n.values()) e();
		n.clear();
	}
	finish(e) {
		let { rawEncoder: t, root: n, afterSubmit: i } = this[r];
		return this.#e(), t.finish(e);
	}
	$name(e) {
		return v(this, e), this[r].rawEncoder.label = e, this;
	}
}, Mh = [
	"f16",
	"clip_distances",
	"dual_source_blending",
	"subgroups",
	"primitive_index"
], Nh = {
	f16: "shader-f16",
	clip_distances: "clip-distances",
	dual_source_blending: "dual-source-blending",
	subgroups: "subgroups",
	primitive_index: "primitive-index"
}, Ph = class {
	cache = /* @__PURE__ */ new Map();
	get(e, t) {
		let n = ut(e);
		if (!n) return;
		if (!t && n.ast.params.length > 0) throw Error(`Cannot resolve '${_(e)}' directly, because it expects arguments. Either call it from another function, or wrap it in a shell`);
		let r = (t ?? []).map((t, n) => {
			if (t.dataType === y) {
				let r = O(t), i = String(t.value), a = r === i ? `'${r}'` : `'${r}' (${i})`;
				throw Error(`Passed illegal value ${a} as the #${n} argument to ${_(e) ?? "<unnamed>"}(...)\nShellless functions can only accept arguments representing WGSL resources: constructible WGSL types, d.refs, samplers or texture views.\nRemember, that arguments such as samplers, texture views, accessors, slots etc. should be dereferenced via '.$' first.`);
			}
			let r = Er(t.dataType);
			return Ie(r) && r.implicit && (r = r.inner), r;
		}), i = this.cache.get(e);
		if (i) {
			let e = i.find((e) => e.argTypes.length === r.length && e.argTypes.every((e, t) => ks(e, r[t])));
			if (e) return e;
		} else i = [], this.cache.set(e, i);
		let a = Qp(r, e);
		return i.push(a), a;
	}
}, Fh = class {
	[r];
	constructor(e) {
		this[r] = {
			strategy: e,
			takenGlobalIdentifiers: /* @__PURE__ */ new Set(),
			shelllessRepo: new Ph(),
			memoizedResolves: /* @__PURE__ */ new WeakMap(),
			memoizedLazy: /* @__PURE__ */ new WeakMap()
		};
	}
};
function Ih(e) {
	let { names: t = "strict" } = e ?? {};
	return new Fh(t);
}
// node_modules/typegpu/core/pipeline/priors.js
var Lh = /* @__PURE__ */ new Set([
	"bindGroupLayoutMap",
	"immediatesMap",
	"vertexLayoutMap",
	"indexBuffer",
	"stencilReference",
	"timestampWrites",
	"performanceCallback"
]);
function Rh(e) {
	return Object.keys(e).filter((t) => !Lh.has(t) && e[t] !== void 0);
}
// node_modules/typegpu/core/pipeline/performanceTracker.js
var zh = class {
	#e;
	#t;
	measureResolve(e) {
		let t = performance.mark("typegpu:resolution:start"), n = e();
		return this.#e = performance.measure("typegpu:resolution", { start: t.name }), this.#t = n.code.length, n;
	}
	measureCompile(e) {
		(async () => {
			let t = performance.mark("typegpu:compile-start");
			await e.queue.onSubmittedWorkDone();
			let n = performance.measure("typegpu:compiled", { start: t.name });
			ft?.record("resolution", {
				resolveDuration: this.#e?.duration,
				compileDuration: n.duration,
				wgslSize: this.#t
			});
		})();
	}
}, Bh = class {
	measureResolve(e) {
		return e();
	}
	measureCompile() {}
};
// node_modules/typegpu/core/pipeline/computePipeline.js
function Vh(e, t, n) {
	return new Hh(new Uh(e, t, n), {});
}
var Hh = class e {
	[r];
	#e;
	[i];
	resourceType = "compute-pipeline";
	[o];
	constructor(e, t) {
		this[i] = {
			type: "compute-pipeline",
			device: e.root.device,
			raw: void 0,
			label: void 0
		}, this[r] = {
			core: e,
			priors: t,
			root: e.root,
			materialize: () => {
				let n = this[i];
				if (!n.raw) {
					let r = e.unwrap();
					n.raw = r.pipeline, n.usedBindGroupLayouts = r.usedBindGroupLayouts, n.bindGroups = fd(r.usedBindGroupLayouts, r.catchall, t.bindGroupLayoutMap), n.usedImmediate = r.usedImmediate, n.immediates = [...t.immediatesMap ?? []], n.timestampWrites = t.timestampWrites, n.performanceCallback = t.performanceCallback, n.nonTransferablePriors = Rh(t);
				}
				return n.raw;
			}
		}, this[o] = e;
	}
	[u](e) {
		return e.resolve(this[r].core);
	}
	toString() {
		return `computePipeline:${_(this) ?? "<unnamed>"}`;
	}
	#t(t) {
		let { core: n, priors: i } = this[r];
		return new e(n, {
			...i,
			...t
		});
	}
	with(e, t) {
		let n = this[r];
		if (lh(e)) {
			let t = this.#t({
				pass: e,
				encoder: void 0
			});
			return t.#e = this.#e ?? this, t;
		}
		if (sh(e)) return this.#t({
			pass: void 0,
			encoder: e
		});
		if (fh(e)) return this.#t({
			pass: yh(n.root, e),
			encoder: void 0
		});
		if (dh(e)) return this.#t({
			pass: void 0,
			encoder: Ah(n.root, e)
		});
		if (Sp(e)) return this.#t({ immediatesMap: new Map(n.priors.immediatesMap).set(e, Tp(e, t)) });
		if (lp(e) || cp(e)) {
			let [r, i] = lp(e) ? [e.layout, e] : [e, t];
			return this.#t({ bindGroupLayoutMap: new Map([...n.priors.bindGroupLayoutMap ?? [], [r, i]]) });
		}
		throw Error("Unsupported value passed into .with()");
	}
	pipe(e) {
		return e(this);
	}
	withPerformanceCallback(e) {
		let t = this[r];
		if (t.priors.timestampWrites) return this.#t({ performanceCallback: e });
		let n = t.core.performanceCallbackQuerySet;
		return n ? this.#t(zm(t.priors, e, n)) : (Qe.warn("webgpu-feature-missing", "Performance callback cannot be used because the timestamp-query feature is not enabled on the root."), this);
	}
	withTimestampWrites(e) {
		let t = this[r];
		return this.#t(Bm(t.priors, e, t.root));
	}
	dispatchWorkgroups(e, t, n) {
		this.#n((r) => r.dispatchWorkgroups(e, t, n));
	}
	dispatchWorkgroupsIndirect(e, t) {
		let n = Qt(e) ? e : e.buffer, r = hd(e, t, 12, "dispatchWorkgroupsIndirect");
		this.#n((e) => e.dispatchWorkgroupsIndirect(n, r));
	}
	initAsync() {
		return this[r].core.initAsync();
	}
	initSync() {
		this[r].core.initSync();
	}
	#n(e) {
		let { core: t, priors: n, root: i } = this[r];
		if (n.pass) {
			ah(i, n.pass[r], this.#e ?? this, e);
			return;
		}
		let a = n.encoder ?? kh(i), o = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(a.beginComputePass({
			label: _(t) ?? "<unnamed>",
			timestampWrites: n.timestampWrites
		}), "pass");
		ah(i, o[r], this, e, !0), o.end(), th(a, t, t.unwrap().logResources, n);
	}
	$name(e) {
		return v(this, e), this;
	}
}, Uh = class e {
	[r] = !0;
	root;
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	constructor(e, t, n) {
		this.root = e, this.#r = t, this.#i = n, this.#e = ft?.enabled ? new zh() : new Bh();
	}
	static precompiled(t, n) {
		let r = new e(t, [], void 0);
		return r.#n = n, r;
	}
	[u](e) {
		let t = this.#i;
		return t ? e.withSlots(this.#r, () => (e.resolve(t.compute), b("", _e, "runtime"))) : b("", _e, "runtime");
	}
	toString() {
		return "computePipelineCore";
	}
	get performanceCallbackQuerySet() {
		if (this.root.enabledFeatures.has("timestamp-query")) return this.#a ??= /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(this.root.createQuerySet("timestamp", 2), "performanceCallbackQuerySet");
	}
	initAsync() {
		if (this.#n !== void 0) return Promise.resolve();
		if (this.#t === void 0) {
			let e = this.root.device, { resolutionResult: t, module: n, immediateSize: r } = this.resolveAndCreateShaderModule(), { usedBindGroupLayouts: i, catchall: a, logResources: o, usedImmediate: s } = t;
			this.#t = e.createComputePipelineAsync({
				label: _(this) ?? "<unnamed>",
				layout: e.createPipelineLayout({
					label: `${_(this) ?? "<unnamed>"} - Pipeline Layout`,
					bindGroupLayouts: i.map((e) => this.root.unwrap(e)),
					immediateSize: r
				}),
				compute: { module: n }
			}).then((t) => {
				this.#n = {
					pipeline: t,
					usedBindGroupLayouts: i,
					catchall: a,
					logResources: o,
					usedImmediate: s
				}, this.#e.measureCompile(e);
			}).finally(() => {
				this.#t = void 0;
			});
		}
		return this.#t;
	}
	initSync() {
		if (this.#n !== void 0) return;
		if (this.#t !== void 0) throw Error("'pipeline.initAsync()' was called and is not yet resolved.");
		let e = this.root.device, { resolutionResult: t, module: n, immediateSize: r } = this.resolveAndCreateShaderModule(), { usedBindGroupLayouts: i, catchall: a, logResources: o, usedImmediate: s } = t;
		this.#n = {
			pipeline: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(e.createComputePipeline({
				label: _(this) ?? "<unnamed>",
				layout: e.createPipelineLayout({
					label: `${_(this) ?? "<unnamed>"} - Pipeline Layout`,
					bindGroupLayouts: i.map((e) => this.root.unwrap(e)),
					immediateSize: r
				}),
				compute: { module: n }
			}), "pipeline"),
			usedBindGroupLayouts: i,
			catchall: a,
			logResources: o,
			usedImmediate: s
		}, this.#e.measureCompile(e);
	}
	unwrap() {
		return this.initSync(), this.#n;
	}
	resolveAndCreateShaderModule() {
		let e = this.root.device, t = Mh.filter((e) => this.root.enabledFeatures.has(Nh[e])), n = Ih({ names: this.root.nameRegistrySetting }), r = this.#e.measureResolve(() => fm(this, {
			namespace: n,
			minify: this.root.minify,
			enableExtensions: t,
			shaderGenerator: this.root.shaderGeneratorClass ? new this.root.shaderGeneratorClass() : void 0,
			root: this.root
		})), { code: i, usedBindGroupLayouts: a, catchall: o, usedImmediate: s } = r;
		o !== void 0 && a[o[0]]?.$name(`${_(this) ?? "<unnamed>"} - Automatic Bind Group & Layout`), _p(a, e.limits);
		let c = s ? Cp(s, this.root) : 0;
		return {
			resolutionResult: r,
			module: e.createShaderModule({
				label: `${_(this) ?? "<unnamed>"} - Shader`,
				code: i
			}),
			immediateSize: c
		};
	}
};
// node_modules/typegpu/builtin.js
function Wh(e, t) {
	return zi(e, {
		[r]: !0,
		type: "@builtin",
		params: [t]
	});
}
var Gh = {
	vertexIndex: Wh(A, "vertex_index"),
	instanceIndex: Wh(A, "instance_index"),
	clipDistances: Wh(fc(M, 8), "clip_distances"),
	position: Wh(z, "position"),
	frontFacing: Wh(k, "front_facing"),
	fragDepth: Wh(M, "frag_depth"),
	primitiveIndex: Wh(A, "primitive_index"),
	sampleIndex: Wh(A, "sample_index"),
	sampleMask: Wh(A, "sample_mask"),
	localInvocationId: Wh(R, "local_invocation_id"),
	localInvocationIndex: Wh(A, "local_invocation_index"),
	globalInvocationId: Wh(R, "global_invocation_id"),
	globalInvocationIndex: Wh(A, "global_invocation_index"),
	workgroupId: Wh(R, "workgroup_id"),
	workgroupIndex: Wh(A, "workgroup_index"),
	numWorkgroups: Wh(R, "num_workgroups"),
	subgroupInvocationId: Wh(A, "subgroup_invocation_id"),
	subgroupSize: Wh(A, "subgroup_size"),
	subgroupId: Wh(A, "subgroup_id"),
	numSubgroups: Wh(A, "num_subgroups")
}, Kh = {
	$vertexIndex: Gh.vertexIndex,
	$instanceIndex: Gh.instanceIndex
}, qh = {
	$clipDistances: Gh.clipDistances,
	$position: Gh.position
}, Jh = {
	$position: Gh.position,
	$frontFacing: Gh.frontFacing,
	$primitiveIndex: Gh.primitiveIndex,
	$sampleIndex: Gh.sampleIndex,
	$sampleMask: Gh.sampleMask,
	$subgroupInvocationId: Gh.subgroupInvocationId,
	$subgroupSize: Gh.subgroupSize
}, Yh = {
	$fragDepth: Gh.fragDepth,
	$sampleMask: Gh.sampleMask
}, Xh = class {
	#e;
	autoIn;
	autoOut;
	constructor(e, t, n) {
		_(e) || v(e, "fragmentFn"), this.#e = Qs(e, "fragment"), this.autoIn = new la({
			...Jh,
			...t
		}, void 0, n, !0), v(this.autoIn, "FragmentIn"), this.autoOut = new la(Yh, z), v(this.autoOut, "FragmentOut");
	}
	toString() {
		return "autoFragmentFn";
	}
	[u](e) {
		return e.withShaderStage("fragment", () => this.#e.resolve(e, [this.autoIn], this.autoOut));
	}
};
Xh.prototype[r] = !0, Xh.prototype.resourceType = "auto-fragment-fn";
var Zh = class {
	#e;
	autoIn;
	autoOut;
	constructor(e, t, n) {
		_(e) || v(e, "vertexFn"), this.#e = Qs(e, "vertex"), this.autoIn = new la({
			...Kh,
			...t
		}, void 0), v(this.autoIn, "VertexIn"), this.autoOut = new la(qh, void 0, n, !0), v(this.autoOut, "VertexOut");
	}
	toString() {
		return "autoVertexFn";
	}
	[u](e) {
		return e.withShaderStage("vertex", () => this.#e.resolve(e, [this.autoIn], this.autoOut));
	}
};
Zh.prototype[r] = !0, Zh.prototype.resourceType = "auto-vertex-fn";
// node_modules/typegpu/core/vertexLayout/vertexLayout.js
function Qh(e) {
	return e?.resourceType === "vertex-layout";
}
// node_modules/typegpu/core/pipeline/connectAttachmentToShader.js
function $h(e) {
	return !!e?.view;
}
function eg(e, t) {
	return e ? e.map((e) => {
		if (!e) return null;
		if (e.key === void 0) {
			if (!$h(t)) throw Error("Expected a single color attachment, not a record.");
			return t;
		}
		let n = t[e.key];
		if (!n) throw Error(`A color attachment by the name of '${e.key}' was not provided to the shader.`);
		return n;
	}) : [];
}
// node_modules/typegpu/core/pipeline/connectTargetsToShader.js
function tg(e, t) {
	if (We(e) || Hi(e)) return [];
	let n = [];
	function r(e, t, r) {
		for (; e > n.length;) n.push(null);
		n[e] = {
			key: t,
			target: r
		};
	}
	if (g(e)) {
		let n = Object.entries(e.propTypes).filter(([, e]) => !Hi(e));
		for (let [e, i] of n) {
			let n = t?.[e], a = Ct(i);
			E(a !== void 0, "'withLocations' failed or was not called."), r(a, e, {
				...n,
				format: n?.format ?? navigator.gpu.getPreferredCanvasFormat()
			});
		}
	} else {
		let n = t;
		r(Ct(e) ?? 0, void 0, {
			...n,
			format: n?.format ?? navigator.gpu.getPreferredCanvasFormat()
		});
	}
	return n;
}
// node_modules/typegpu/core/pipeline/renderPipeline.js
function ng(e) {
	return new rg(new ig(e), {});
}
var rg = class e {
	[r];
	#e;
	[i];
	resourceType = "render-pipeline";
	[o];
	constructor(e, t) {
		this[i] = {
			type: "render-pipeline",
			device: e.options.root.device,
			raw: void 0,
			label: void 0
		}, this[r] = {
			core: e,
			priors: t,
			root: e.options.root,
			materialize: () => {
				let n = this[i];
				if (!n.raw) {
					let r = e.unwrap();
					n.raw = r.pipeline, n.usedBindGroupLayouts = r.usedBindGroupLayouts, n.usedVertexLayouts = r.usedVertexLayouts, n.connectedTargets = r.connectedTargets, n.bindGroups = fd(r.usedBindGroupLayouts, r.catchall, t.bindGroupLayoutMap), n.usedImmediate = r.usedImmediate, n.immediates = [...t.immediatesMap ?? []], n.vertexBuffers = pd(r.usedVertexLayouts, t.vertexLayoutMap), n.indexBuffer = t.indexBuffer, n.stencilReference = t.stencilReference, n.timestampWrites = t.timestampWrites, n.performanceCallback = t.performanceCallback, n.nonTransferablePriors = Rh(t);
				}
				return n.raw;
			}
		}, this[o] = e;
	}
	[u](e) {
		return e.resolve(this[r].core);
	}
	toString() {
		return `renderPipeline:${_(this) ?? "<unnamed>"}`;
	}
	$name(e) {
		return v(this, e), this;
	}
	#t(t) {
		let { core: n, priors: i } = this[r];
		return new e(n, {
			...i,
			...t
		});
	}
	with(e, t) {
		let n = this[r];
		if (ch(e)) {
			let t = this.#t({
				pass: e,
				encoder: void 0
			});
			return t.#e = this.#e ?? this, t;
		}
		if (sh(e)) return this.#t({
			pass: void 0,
			encoder: e
		});
		if (ph(e) || mh(e)) return this.#t({
			pass: Th(n.root, e),
			encoder: void 0
		});
		if (dh(e)) return this.#t({
			pass: void 0,
			encoder: Ah(n.root, e)
		});
		if (lp(e) || cp(e)) {
			let [r, i] = lp(e) ? [e.layout, e] : [e, t];
			return this.#t({ bindGroupLayoutMap: new Map([...n.priors.bindGroupLayoutMap ?? [], [r, i]]) });
		}
		if (Qh(e)) return this.#t({ vertexLayoutMap: new Map([...n.priors.vertexLayoutMap ?? [], [e, t]]) });
		if (Sp(e)) return this.#t({ immediatesMap: new Map(n.priors.immediatesMap).set(e, Tp(e, t)) });
		throw Error("Unsupported value passed into .with()");
	}
	pipe(e) {
		return e(this);
	}
	withPerformanceCallback(e) {
		let t = this[r];
		if (t.priors.timestampWrites) return this.#t({ performanceCallback: e });
		let n = t.core.performanceCallbackQuerySet;
		return n ? this.#t(zm(t.priors, e, n)) : (Qe.warn("webgpu-feature-missing", "Performance callback cannot be used because the timestamp-query feature is not enabled on the root."), this);
	}
	withTimestampWrites(e) {
		let t = this[r];
		return this.#t(Bm(t.priors, e, t.root));
	}
	withColorAttachment(e) {
		return this.#t({ colorAttachment: e });
	}
	withDepthStencilAttachment(e) {
		return this.#t({ depthStencilAttachment: e });
	}
	withStencilReference(e) {
		return this.#t({ stencilReference: e });
	}
	withIndexBuffer(e, t, n, r) {
		if (Qt(e)) {
			if (typeof t != "string") throw Error("If a GPUBuffer is passed, indexFormat must be provided.");
			return this.#t({ indexBuffer: {
				buffer: e,
				indexFormat: t,
				offsetBytes: n,
				sizeBytes: r
			} });
		}
		let i = {
			u32: "uint32",
			u16: "uint16"
		}, a = e.dataType.elementType;
		return this.#t({ indexBuffer: {
			buffer: e,
			indexFormat: i[a.type],
			offsetBytes: t === void 0 ? void 0 : t * U(a),
			sizeBytes: n === void 0 ? void 0 : n * U(a)
		} });
	}
	initAsync() {
		return this[r].core.initAsync();
	}
	initSync() {
		this[r].core.initSync();
	}
	get hasIndexBuffer() {
		return this[r].priors.indexBuffer !== void 0;
	}
	#n() {
		let { core: e, priors: t } = this[r], { connectedTargets: n } = e.unwrap();
		return {
			label: _(e) ?? "<unnamed>",
			colorAttachments: eg(n, t.colorAttachment ?? {}),
			depthStencilAttachment: t.depthStencilAttachment,
			timestampWrites: t.timestampWrites
		};
	}
	#r(e, t) {
		let { core: n, priors: i, root: a } = this[r];
		if (i.pass) {
			ih(a, i.pass[r], this.#e ?? this, e, t);
			return;
		}
		e && $m(i.indexBuffer);
		let o = i.encoder ?? kh(a), s = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(o.beginRenderPass(this.#n()), "pass");
		ih(a, s[r], this, e, t, !0), s.end(), th(o, n, n.unwrap().logResources, i);
	}
	draw(e, t, n, r) {
		this.#r(!1, (i) => i.draw(e, t, n, r));
	}
	drawIndexed(e, t, n, r, i) {
		this.#r(!0, (a) => a.drawIndexed(e, t, n, r, i));
	}
	drawIndirect(e, t) {
		let n = Qt(e) ? e : e.buffer, r = hd(e, t, 16, "drawIndirect");
		this.#r(!1, (e) => e.drawIndirect(n, r));
	}
	drawIndexedIndirect(e, t) {
		let n = Qt(e) ? e : e.buffer, r = hd(e, t, 20, "drawIndexedIndirect");
		this.#r(!0, (e) => e.drawIndexedIndirect(n, r));
	}
}, ig = class e {
	[r] = !0;
	options;
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	constructor(e) {
		this.options = e, this.#e = ft?.enabled ? new zh() : new Bh();
	}
	static precompiled(t, n) {
		let r = new e({
			root: t,
			slotBindings: [],
			descriptor: void 0
		});
		return r.#n = n, r;
	}
	[u](e) {
		let { slotBindings: t } = this.options, { vertex: n, fragment: r, attribs: i = {} } = this.options.descriptor ?? {};
		if (!n) return b("", _e, "runtime");
		this.#r = void 0, this.#i = void 0;
		let a = ag(n?.shell?.out, r?.shell?.in, _(n) ?? "<unnamed>", _(r) ?? "<unnamed>");
		return e.withVaryingLocations(a, () => e.withSlots(t, () => {
			let t;
			if (typeof n == "function") {
				let r = Object.fromEntries(Object.entries(i).map(([e, t]) => [e, _i[t.format]])), o = new Zh(n, r, a);
				e.resolve(o), this.#r = o.autoIn.completeStruct.propTypes, t = o.autoOut.completeStruct;
			} else t = e.resolve(n).dataType;
			if (r) {
				if (typeof r == "function") {
					let n = Object.fromEntries(Object.entries(t.propTypes).filter(([, e]) => !Hi(e))), i = e.resolve(new Xh(r, n, a));
					this.#i = i.dataType;
				} else e.resolve(r);
			}
			return b("", _e, "runtime");
		}));
	}
	toString() {
		return "renderPipelineCore";
	}
	get performanceCallbackQuerySet() {
		if (this.options.root.enabledFeatures.has("timestamp-query")) return this.#a ??= /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(this.options.root.createQuerySet("timestamp", 2), "performanceCallbackQuerySet");
	}
	initAsync() {
		if (this.#n !== void 0) return Promise.resolve();
		if (this.#t === void 0) {
			let e = this.options.root.device, { resolutionResult: t, descriptor: n, connectedTargets: r, connectedAttribs: i } = this.resolveAndCreateShaderModule(), { usedBindGroupLayouts: a, catchall: o, logResources: s } = t;
			this.#t = e.createRenderPipelineAsync(n).then((n) => {
				this.#n = {
					pipeline: n,
					usedBindGroupLayouts: a,
					catchall: o,
					logResources: s,
					usedVertexLayouts: i.usedVertexLayouts,
					connectedTargets: r,
					usedImmediate: t.usedImmediate
				}, this.#e.measureCompile(e);
			}).finally(() => {
				this.#t = void 0;
			});
		}
		return this.#t;
	}
	initSync() {
		if (this.#n !== void 0) return;
		if (this.#t !== void 0) throw Error("'pipeline.initAsync()' was called and is not yet resolved.");
		let e = this.options.root.device, { resolutionResult: t, descriptor: n, connectedTargets: r, connectedAttribs: i } = this.resolveAndCreateShaderModule(), { usedBindGroupLayouts: a, catchall: o, logResources: s } = t;
		this.#n = {
			pipeline: /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(e.createRenderPipeline(n), "pipeline"),
			usedBindGroupLayouts: a,
			catchall: o,
			logResources: s,
			usedVertexLayouts: i.usedVertexLayouts,
			connectedTargets: r,
			usedImmediate: t.usedImmediate
		}, this.#e.measureCompile(e);
	}
	unwrap() {
		return this.initSync(), this.#n;
	}
	resolveAndCreateShaderModule() {
		let { root: e, descriptor: t } = this.options;
		if (!t) throw Error("Precompiled pipelines are never resolved again.");
		let n = e.device, r = Mh.filter((t) => e.enabledFeatures.has(Nh[t])), i = Ih({ names: e.nameRegistrySetting }), a = this.#e.measureResolve(() => fm(this, {
			namespace: i,
			minify: e.minify,
			enableExtensions: r,
			shaderGenerator: e.shaderGeneratorClass ? new e.shaderGeneratorClass() : void 0,
			root: e
		})), { code: o, usedBindGroupLayouts: s, catchall: c, usedImmediate: l } = a;
		c !== void 0 && s[c[0]]?.$name(`${_(this) ?? "<unnamed>"} - Automatic Bind Group & Layout`), _p(s, n.limits);
		let u = l ? Cp(l, e) : 0, d = n.createShaderModule({
			label: `${_(this) ?? "<unnamed>"} - Shader`,
			code: o
		}), { vertex: f, fragment: p, attribs: ee = {}, targets: m } = t, te = Jl(f?.shell?.in ?? this.#r ?? {}, ee), ne = p?.shell?.returnType ?? this.#i, re = ne ? tg(ne, m) : [], ie = {
			layout: n.createPipelineLayout({
				label: `${_(this) ?? "<unnamed>"} - Pipeline Layout`,
				bindGroupLayouts: s.map((t) => e.unwrap(t)),
				immediateSize: u
			}),
			vertex: {
				module: d,
				buffers: te.bufferDefinitions
			}
		}, ae = _(this);
		return ae !== void 0 && (ie.label = ae), t.fragment && (ie.fragment = {
			module: d,
			targets: re.map((e) => e ? e.target : null)
		}), t.primitive && (ie.primitive = Pe(t.primitive.stripIndexFormat) ? {
			...t.primitive,
			stripIndexFormat: {
				u32: "uint32",
				u16: "uint16"
			}[t.primitive.stripIndexFormat.type]
		} : t.primitive), t.depthStencil && (ie.depthStencil = t.depthStencil), t.multisample && (ie.multisample = t.multisample), {
			resolutionResult: a,
			descriptor: ie,
			connectedTargets: re,
			connectedAttribs: te
		};
	}
};
function ag(e = {}, t = {}, n, r) {
	let i = {}, a = /* @__PURE__ */ new Set();
	function o(e, t) {
		i[e] = t, a.add(t);
	}
	for (let [t, n] of Object.entries(e)) {
		let e = Ct(n);
		e !== void 0 && o(t, e);
	}
	for (let [e, a] of Object.entries(t)) {
		let t = Ct(a);
		if (t !== void 0) {
			if (i[e] === void 0) o(e, t);
			else if (i[e] !== t) throw Error(`Mismatched location between vertexFn (${n}) output (${i[e]}) and fragmentFn (${r}) input (${t}) for the key "${e}".`);
		}
	}
	let s = 0;
	for (let [n, r] of [...Object.entries(e), ...Object.entries(t)]) if (!(Hi(r) || i[n] !== void 0)) {
		for (; a.has(s);) s++;
		o(n, s);
	}
	return i;
}
// node_modules/typegpu/core/function/tgpuComputeFn.js
function og(e) {
	let t = {
		argTypes: Object.values(e.in ?? {}),
		returnType: _e,
		workgroupSize: e.workgroupSize,
		entryPoint: "compute"
	}, n = ra(e.in ?? {});
	return Object.assign((r, ...i) => sg(t, e.workgroupSize, tc(r, ...i), n), t);
}
function sg(e, t, n, i) {
	let a = Qs(n, "compute", t);
	return {
		shell: e,
		$uses(e) {
			return a.setExternals("userProvided", e), this;
		},
		[r]: !0,
		[o]: a,
		$name(e) {
			return v(this, e), this;
		},
		[u](t) {
			return t.withShaderStage("compute", () => a.resolve(t, [], e.returnType, i));
		},
		toString() {
			return `computeFn:${_(a) ?? "<unnamed>"}`;
		}
	};
}
// node_modules/typegpu/core/root/init.js
function cg(e) {
	if (e.includes(0)) throw Error("Size and workgroupSize cannot contain zeroes.");
	return R(e[0] ?? 1, e[1] ?? 1, e[2] ?? 1);
}
var lg = [
	R(1, 1, 1),
	R(256, 1, 1),
	R(16, 16, 1),
	R(8, 8, 4)
], ug = class e {
	resourceType = "guarded-compute-pipeline";
	[i];
	#e;
	constructor(e, t, n, r) {
		this.#e = e, this[i] = {
			type: "guarded-compute-pipeline",
			device: e.device,
			pipeline: t,
			size: n,
			workgroupSize: r,
			label: void 0
		};
	}
	with(t) {
		if (!lp(t)) throw Error("Guarded pipelines only accept bind groups in .with(). To record into passes or encoders, use a regular compute pipeline.");
		return new e(this.#e, this[i].pipeline.with(t), this[i].size, this[i].workgroupSize);
	}
	withPerformanceCallback(t) {
		return new e(this.#e, this[i].pipeline.withPerformanceCallback(t), this[i].size, this[i].workgroupSize);
	}
	withTimestampWrites(t) {
		return new e(this.#e, this[i].pipeline.withTimestampWrites(t), this[i].size, this[i].workgroupSize);
	}
	dispatchThreads(...e) {
		let t = cg(e), n = Vc(I(t).div(I(this[i].workgroupSize))), { size: r } = this[i];
		Ol(t, r.lastValue) || (r.lastValue = t, r.uniform.write(t)), this[i].pipeline.dispatchWorkgroups(n.x, n.y, n.z);
	}
	initAsync() {
		return this[i].pipeline.initAsync();
	}
	initSync() {
		this[i].pipeline.initSync();
	}
	get pipeline() {
		return this[i].pipeline;
	}
	get sizeUniform() {
		return this[i].size.uniform;
	}
	[r] = !0;
	get [o]() {
		return this[i].pipeline;
	}
	$name(e) {
		return v(this, e), this;
	}
}, dg = class e {
	#e;
	#t;
	constructor(e, t) {
		this.#e = e, this.#t = t;
	}
	with(t, n) {
		return new e(this.#e, [...this.#t, [Vt(t) || Ht(t) ? t.slot : t, n]]);
	}
	createComputePipeline(e) {
		return Vh(this.#e(), this.#t, e);
	}
	createRenderPipeline(e) {
		return ng({
			root: this.#e(),
			slotBindings: this.#t,
			descriptor: e
		});
	}
	createGuardedComputePipeline(e) {
		let t = this.#e();
		if (e.length >= 4) throw Error("Guarded compute callback only supports up to three dimensions.");
		let n = lg[e.length], r = J([
			A,
			A,
			A
		])(e);
		_(r) === void 0 && r.$name("wrappedCallback");
		let i = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(t.createUniform(R), "sizeUniform"), a = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(og({
			workgroupSize: n,
			in: { id: Gh.globalInvocationId }
		})`{
  if (any(in.id >= sizeUniform)) {
    return;
  }
  wrappedCallback(in.id.x, in.id.y, in.id.z);
}`.$uses({
			sizeUniform: i,
			wrappedCallback: r
		}), "mainCompute");
		return new ug(t, this.createComputePipeline({ compute: a }), {
			uniform: i,
			lastValue: R()
		}, n);
	}
	pipe(t) {
		let n = t(new ic([]));
		return new e(this.#e, [...this.#t, ...n.bindings]);
	}
}, fg = class extends dg {
	"~unstable";
	resourceType = "root";
	[i];
	device;
	nameRegistrySetting;
	shaderGeneratorClass;
	#e = new oh((e) => e.unwrap(this));
	#t = new oh((e) => e.unwrap(this));
	#n;
	[r];
	constructor(e, t, n, a, o, s) {
		super(() => this, []), this.device = e, this.nameRegistrySetting = t, this.#n = a, this.shaderGeneratorClass = s, this["~unstable"] = this, this[i] = {
			type: "root",
			device: e,
			nameRegistrySetting: t,
			logOptions: o,
			minify: n,
			nonTransferablePriors: s ? ["shaderGeneratorClass"] : void 0,
			label: void 0
		}, this[r] = { logOptions: o };
	}
	configureContext(e) {
		let t = e.canvas.getContext("webgpu");
		if (!t) throw Error("Unable to initialize 'webgpu' context on the provided canvas.");
		return t.configure({
			...e,
			device: this.device,
			format: e.format ?? navigator.gpu.getPreferredCanvasFormat()
		}), t;
	}
	get enabledFeatures() {
		return new Set(this.device.features);
	}
	get minify() {
		return this[i].minify;
	}
	get enabledWgslLanguageFeatures() {
		return navigator.gpu?.wgslLanguageFeatures ?? /* @__PURE__ */ new Set();
	}
	createBuffer(e, t) {
		return bp(this, e, t);
	}
	createUniform(e, t) {
		return new Xd("uniform", bp(this, e, t).$usage("uniform"));
	}
	createMutable(e, t) {
		return new Xd("mutable", bp(this, e, t).$usage("storage"));
	}
	createReadonly(e, t) {
		return new Xd("readonly", bp(this, e, t).$usage("storage"));
	}
	createQuerySet(e, t, n) {
		return Im(this, e, t, n);
	}
	createBindGroup(e, t) {
		return new hp(this, e, t);
	}
	destroy() {
		zf(this.device), this.#n && this.device.destroy();
	}
	createTexture(e, t) {
		return Xf(e, this, t);
	}
	createSampler(e) {
		return rf(e, this);
	}
	createComparisonSampler(e) {
		return af(e, this);
	}
	unwrap(e) {
		if (sh(e)) return e[r].rawEncoder;
		if (ch(e) || lh(e)) return e[r].state.rawAccessed = !0, e[r].rawPass;
		if (cp(e)) return this.#e.getOrMake(e);
		if (lp(e)) return this.#t.getOrMake(e);
		if (Kd(e)) return e.buffer.buffer;
		if (Qf(e)) {
			if (!e[r].unwrap) throw Error("Cannot unwrap laid-out texture view as it has no underlying resource.");
			return e[r].unwrap();
		}
		if (Qh(e)) return e.vertexLayout;
		let t = e[r];
		if (t?.materialize) return t.materialize();
		throw of(e) || sf(e) ? Error("Cannot unwrap laid-out sampler.") : Error(`Unknown resource type: ${$e(e)}`);
	}
	createCommandEncoder(e) {
		return dh(e) ? Ah(this, e) : kh(this, e);
	}
	createRenderBundleEncoder(e) {
		return wh(this, e);
	}
};
async function pg(e) {
	let { adapter: t, device: n, unstable_names: r = "strict", unstable_minify: i = !1, unstable_logOptions: a, unstable_shaderGeneratorClass: o } = e ?? {}, { optionalFeatures: s, ...c } = n ?? {};
	if (!navigator.gpu) throw Error("WebGPU is not supported by this browser.");
	let l = await navigator.gpu.requestAdapter(t);
	if (!l) throw Error("Could not find a compatible GPU");
	let u = [];
	for (let e of c.requiredFeatures ?? []) {
		if (!l.features.has(e)) throw Error(`Requested feature "${e}" is not supported by the adapter.`);
		u.push(e);
	}
	for (let e of s ?? []) l.features.has(e) ? u.push(e) : Qe.warn("webgpu-feature-missing", `Optional feature "${e}" is not supported by the adapter.`);
	return new fg(await l.requestDevice({
		...c,
		requiredFeatures: u
	}), r, i, !0, a ?? {}, o);
}
// node_modules/typegpu/data/assignInfixOperators.js
var mg = !1;
function hg() {
	mg || (mg = !0, Yo(Hr, "add", ge.plus), Yo(_a, "add", ge.plus), Yo(Hr, "sub", ge.minus), Yo(_a, "sub", ge.minus), Yo(Hr, "mul", ge.star), Yo(_a, "mul", ge.star), Yo(Hr, "div", ge.slash), Yo(Hr, "mod", ge.percent), Yo(Hr, "bitShiftLeft", Symbol()), Yo(Hr, "bitShiftRight", Symbol()));
}
hg();
var gg = (hg(), N);
hg(), hg(), hg(), hg();
var _g = (hg(), I);
hg(), hg(), hg(), hg();
var vg = (hg(), z);
hg(), hg(), hg(), hg(), hg(), hg();
// node_modules/typegpu/core/function/tgpuFragmentFn.js
function yg(e) {
	let t = {
		in: e.in,
		out: e.out,
		returnType: aa(e.out),
		entryPoint: "fragment"
	};
	return Object.assign((e, ...n) => bg(t, tc(e, ...n)), t);
}
function bg(e, t) {
	let n = Qs(t, "fragment"), i = e.returnType;
	return typeof t == "string" && Ps(t, i, n), {
		shell: e,
		outputType: i,
		$uses(e) {
			return n.setExternals("userProvided", e), this;
		},
		[r]: !0,
		[o]: n,
		$name(e) {
			return v(this, e), ot(i) && i.$name(`${e}_Output`), this;
		},
		[u](r) {
			ca(e.in, `fragmentFn (${_(this) ?? "<unnamed>"}) input`);
			let a = ra(e.in ?? {}, r.varyingLocations ?? {});
			return a.dataSchema && ot(a.dataSchema) && a.dataSchema.$name(`${_(this) ?? ""}_Input`), typeof t == "string" && n.setExternals("out", { Out: i }), r.withShaderStage("fragment", () => n.resolve(r, [], e.returnType, a));
		},
		toString() {
			return `fragmentFn:${_(n) ?? "<unnamed>"}`;
		}
	};
}
// node_modules/typegpu/core/function/tgpuVertexFn.js
function xg(e) {
	if (Object.keys(e.out).length === 0) throw Error("A vertexFn output cannot be empty since it must include the 'position' builtin.");
	let t = {
		in: e.in,
		out: e.out,
		argTypes: e.in && Object.keys(e.in).length !== 0 ? [aa(e.in)] : [],
		entryPoint: "vertex"
	};
	return Object.assign((e, ...n) => Sg(t, tc(e, ...n)), t);
}
function Sg(e, t) {
	let n = Qs(t, "vertex"), i = ia(e.in ?? {});
	return {
		shell: e,
		$uses(e) {
			return n.setExternals("userProvided", e), this;
		},
		[r]: !0,
		[o]: n,
		$name(e) {
			return v(this, e), this;
		},
		[u](r) {
			ca(e.out, `vertexFn (${_(this) ?? "<unnamed>"}) output`);
			let a = aa(e.out, r.varyingLocations).$name(`${_(this) ?? ""}_Output`);
			return typeof t == "string" && n.setExternals("out", { Out: a }), r.withShaderStage("vertex", () => n.resolve(r, [], a, i));
		},
		toString() {
			return `vertexFn:${_(n) ?? "<unnamed>"}`;
		}
	};
}
// node_modules/typegpu/std/discard.js
var Cg = /* @__PURE__ */ W({
	name: "discard",
	normalImpl: "`discard` relies on GPU resources and cannot be executed outside of a draw call",
	signature: {
		argTypes: [],
		returnType: _e
	},
	codegenImpl: () => "discard;",
	sideEffects: !0
}), wg = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(xg({
	in: { vertexIndex: Gh.vertexIndex },
	out: {
		pos: Gh.position,
		uv: N
	}
})`{
  const pos = array<vec2f, 3>(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3));
  const uv = array<vec2f, 3>(vec2f(0, 1), vec2f(2, 1), vec2f(0, -1));

  return Out(vec4f(pos[in.vertexIndex], 0, 1), uv[in.vertexIndex]);
}`, "fullScreenTriangle");
// node_modules/typegpu/common/attachAutoResizer.js
function Tg(e) {
	let t = e.devicePixelContentBoxSize?.[0];
	if (t) return [t.inlineSize, t.blockSize];
	let n = window.devicePixelRatio || 1, r = e.contentBoxSize, i = Array.isArray(r) ? r[0] : r;
	return i ? [i.inlineSize * n, i.blockSize * n] : [e.contentRect.width * n, e.contentRect.height * n];
}
function Eg(e) {
	try {
		return e.device.limits.maxTextureDimension2D;
	} catch {
		return 8192;
	}
}
function Dg({ root: e, canvas: t, onResize: n }) {
	let r = Eg(e), i = new ResizeObserver((e) => {
		for (let t of e) {
			let [e, i] = Tg(t), a = t.target;
			a.width = Math.max(1, Math.min(Math.round(e), r)), a.height = Math.max(1, Math.min(Math.round(i), r)), n?.();
		}
	});
	try {
		i.observe(t, { box: "device-pixel-content-box" });
	} catch {
		try {
			i.observe(t, { box: "content-box" });
		} catch {
			i.observe(t);
		}
	}
	return { detach: () => {
		i.disconnect();
	} };
}
// src/atmosphere.ts
var Og = -.35, kg = 4.3, Ag = 42, jg = 6.2, Mg = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(/* @__PURE__ */ $i({
	t: M,
	spd: M,
	cmd: M,
	gain: M,
	burst: M,
	aspect: M,
	scale: M,
	_pad: M,
	structCol: _g,
	sigCol: _g
}), "Params");
function Ng(e) {
	return e < 1 ? jg * Math.min(1.8, 1 / e) : jg;
}
function Pg(e, t) {
	let n = Math.max(1e-6, e / Math.max(1, t)), r = Ng(n) - Og;
	return {
		aspect: n,
		scale: Math.tan(Ag * Math.PI / 180 / 2) * r / (kg / 2)
	};
}
function Fg(e) {
	let t = /^#([0-9a-f]{6})$/i.exec(e.trim());
	if (!t) return null;
	let n = Number.parseInt(t[1], 16);
	return [
		(n >> 16 & 255) / 255,
		(n >> 8 & 255) / 255,
		(n & 255) / 255
	];
}
function Ig(e, t) {
	return {
		struct: Fg(e) ?? [
			.416,
			.663,
			1
		],
		sig: Fg(t) ?? [
			1,
			.478,
			.102
		]
	};
}
async function Lg(e, t) {
	let n = await pg({ adapter: { powerPreference: "high-performance" } }), r = document.createElement("canvas");
	r.className = "tgpu-atmosphere", r.setAttribute("aria-hidden", "true"), e.prepend(r);
	let i = n.configureContext({
		canvas: r,
		alphaMode: "premultiplied"
	}), a = Pg(e.clientWidth || 1, e.clientHeight || 1), o = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(n.createUniform(Mg, {
		t: 0,
		spd: .95,
		cmd: .45,
		gain: 1.45,
		burst: 0,
		aspect: a.aspect,
		scale: a.scale,
		_pad: 0,
		structCol: _g(...t.struct),
		sigCol: _g(...t.sig)
	}), "params"), s = {
		t: 0,
		spd: .95,
		cmd: .45,
		gain: 1.45,
		burst: 0
	}, c = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(yg({
		in: { uv: gg },
		out: vg
	})(/*#__PURE__*/ ((e) => (globalThis.__TYPEGPU_META__ ??= /* @__PURE__ */ new WeakMap()).set(e.f = (({ uv: e }) => {
		"use gpu";
		let t = __tsover_sub(__tsover_mul(e, 2), 1), n = __tsover_mul(gg(__tsover_mul(t.x, o.$.aspect), t.y), o.$.scale), r = el(n);
		r > 1 && Cg();
		let i = Jc(__tsover_mul(-6, r)), a = Qc(__tsover_mul(__tsover_mul(o.$.t, o.$.spd), .21)), s = __tsover_mul(__tsover_mul(Jc(__tsover_mul(-90, Tc(__tsover_sub(r, a)))), __tsover_sub(1, a)), o.$.cmd), c = __tsover_mul(Jc(__tsover_mul(-40, Tc(__tsover_sub(r, __tsover_sub(1, o.$.burst))))), o.$.burst), l = Jc(__tsover_sub(__tsover_mul(-Tc(n.y), 115), __tsover_mul(Tc(n.x), 5))), u = __tsover_mul(__tsover_mul(o.$.sigCol, __tsover_add(__tsover_add(__tsover_add(__tsover_mul(i, .82), __tsover_mul(l, .62)), __tsover_mul(s, .15)), __tsover_mul(c, .48))), o.$.gain);
		return vg(__tsover_mul(__tsover_add(u, __tsover_mul(__tsover_mul(o.$.structCol, i), .08)), __tsover_sub(1, yl(.76, 1, r))), 1);
	}), {
		v: 2,
		name: void 0,
		ast: {
			params: [{
				type: "d",
				props: [{
					name: "uv",
					alias: "uv"
				}]
			}],
			body: [0, [
				[
					13,
					"p",
					[
						1,
						[
							1,
							"uv",
							"*",
							[5, "2"]
						],
						"-",
						[5, "1"]
					]
				],
				[
					13,
					"q",
					[
						1,
						[
							6,
							"d.vec2f",
							[[
								1,
								[
									7,
									"p",
									"x"
								],
								"*",
								[
									7,
									[
										7,
										"params",
										"$"
									],
									"aspect"
								]
							], [
								7,
								"p",
								"y"
							]]
						],
						"*",
						[
							7,
							[
								7,
								"params",
								"$"
							],
							"scale"
						]
					]
				],
				[
					13,
					"r",
					[
						6,
						"std.length",
						["q"]
					]
				],
				[
					11,
					[
						1,
						"r",
						">",
						[5, "1"]
					],
					[0, [[
						6,
						"std.discard",
						[]
					]]]
				],
				[
					13,
					"halo",
					[
						6,
						"std.exp",
						[[
							1,
							[
								4,
								"-",
								[5, "6"]
							],
							"*",
							"r"
						]]
					]
				],
				[
					13,
					"wave",
					[
						6,
						"std.fract",
						[[
							1,
							[
								1,
								[
									7,
									[
										7,
										"params",
										"$"
									],
									"t"
								],
								"*",
								[
									7,
									[
										7,
										"params",
										"$"
									],
									"spd"
								]
							],
							"*",
							[5, "0.21"]
						]]
					]
				],
				[
					13,
					"ripple",
					[
						1,
						[
							1,
							[
								6,
								"std.exp",
								[[
									1,
									[
										4,
										"-",
										[5, "90"]
									],
									"*",
									[
										6,
										"std.abs",
										[[
											1,
											"r",
											"-",
											"wave"
										]]
									]
								]]
							],
							"*",
							[
								1,
								[5, "1"],
								"-",
								"wave"
							]
						],
						"*",
						[
							7,
							[
								7,
								"params",
								"$"
							],
							"cmd"
						]
					]
				],
				[
					13,
					"burst",
					[
						1,
						[
							6,
							"std.exp",
							[[
								1,
								[
									4,
									"-",
									[5, "40"]
								],
								"*",
								[
									6,
									"std.abs",
									[[
										1,
										"r",
										"-",
										[
											1,
											[5, "1"],
											"-",
											[
												7,
												[
													7,
													"params",
													"$"
												],
												"burst"
											]
										]
									]]
								]
							]]
						],
						"*",
						[
							7,
							[
								7,
								"params",
								"$"
							],
							"burst"
						]
					]
				],
				[
					13,
					"flare",
					[
						6,
						"std.exp",
						[[
							1,
							[
								1,
								[
									4,
									"-",
									[
										6,
										"std.abs",
										[[
											7,
											"q",
											"y"
										]]
									]
								],
								"*",
								[5, "115"]
							],
							"-",
							[
								1,
								[
									6,
									"std.abs",
									[[
										7,
										"q",
										"x"
									]]
								],
								"*",
								[5, "5"]
							]
						]]
					]
				],
				[
					13,
					"col",
					[
						1,
						[
							1,
							[
								7,
								[
									7,
									"params",
									"$"
								],
								"sigCol"
							],
							"*",
							[
								1,
								[
									1,
									[
										1,
										[
											1,
											"halo",
											"*",
											[5, "0.82"]
										],
										"+",
										[
											1,
											"flare",
											"*",
											[5, "0.62"]
										]
									],
									"+",
									[
										1,
										"ripple",
										"*",
										[5, "0.15"]
									]
								],
								"+",
								[
									1,
									"burst",
									"*",
									[5, "0.48"]
								]
							]
						],
						"*",
						[
							7,
							[
								7,
								"params",
								"$"
							],
							"gain"
						]
					]
				],
				[
					13,
					"rgb",
					[
						1,
						[
							1,
							"col",
							"+",
							[
								1,
								[
									1,
									[
										7,
										[
											7,
											"params",
											"$"
										],
										"structCol"
									],
									"*",
									"halo"
								],
								"*",
								[5, "0.08"]
							]
						],
						"*",
						[
							1,
							[5, "1"],
							"-",
							[
								6,
								"std.smoothstep",
								[
									[5, "0.76"],
									[5, "1"],
									"r"
								]
							]
						]
					]
				],
				[10, [
					6,
					"d.vec4f",
					["rgb", [5, "1"]]
				]]
			]]
		},
		externals: {
			"d.vec2f": () => gg,
			params: () => o,
			"std.length": () => el,
			"std.discard": () => Cg,
			"std.exp": () => Jc,
			"std.fract": () => Qc,
			"std.abs": () => Tc,
			"std.smoothstep": () => yl,
			"d.vec4f": () => vg
		}
	}) && e.f)({})), "shade"), l = /*#__PURE__*/ (globalThis.__TYPEGPU_AUTONAME__ ?? ((e) => e))(n.createRenderPipeline({
		vertex: wg,
		fragment: c
	}), "pipeline");
	function u() {
		l.withColorAttachment({
			view: i,
			clearValue: [
				0,
				0,
				0,
				0
			]
		}).draw(3);
	}
	let d = Dg({
		root: n,
		canvas: r,
		onResize() {
			let e = Pg(r.clientWidth || 1, r.clientHeight || 1);
			o.write({
				t: s.t,
				spd: s.spd,
				cmd: s.cmd,
				gain: s.gain,
				burst: s.burst,
				aspect: e.aspect,
				scale: e.scale,
				_pad: 0,
				structCol: _g(...t.struct),
				sigCol: _g(...t.sig)
			}), u();
		}
	});
	function f() {
		let n = Pg(r.clientWidth || e.clientWidth || 1, r.clientHeight || e.clientHeight || 1);
		o.write({
			t: s.t,
			spd: s.spd,
			cmd: s.cmd,
			gain: s.gain,
			burst: s.burst,
			aspect: n.aspect,
			scale: n.scale,
			_pad: 0,
			structCol: _g(...t.struct),
			sigCol: _g(...t.sig)
		}), u();
	}
	return f(), {
		canvas: r,
		write(e) {
			e.t !== void 0 && (s.t = e.t), e.spd !== void 0 && (s.spd = e.spd), e.cmd !== void 0 && (s.cmd = e.cmd), e.gain !== void 0 && (s.gain = e.gain), e.burst !== void 0 && (s.burst = e.burst), f();
		},
		resize(e, t) {
			f();
		},
		dispose() {
			d.detach(), r.remove(), n.destroy();
		}
	};
}
export { Ig as colorsFromCss, Lg as createAtmosphere, Pg as polarFit };
