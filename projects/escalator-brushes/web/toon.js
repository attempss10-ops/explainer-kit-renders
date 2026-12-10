export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN = [
    0.96,
    0.86,
    0.84
];
const SH_CLOTH = [
    0.64,
    0.66,
    0.74
];
const SH_FELT = [
    0.62,
    0.62,
    0.7
];
const rad = (d)=>d * Math.PI / 180;
const clamp = (x, a, b)=>Math.max(a, Math.min(b, x));
export const mul = (c, m)=>{
    const n = parseInt(c.slice(1), 16);
    const ch = (v, k)=>Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
    return `#${ch(n >> 16 & 255, m[0])}${ch(n >> 8 & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c, k)=>mul(c, [
        k,
        k,
        k
    ]);
export const mix = (a, b, t)=>{
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    const ch = (s)=>Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t).toString(16).padStart(2, "0");
    return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed, k)=>{
    const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
};
const rotPts = (pts, a, cx, cy)=>pts.map(([x, y])=>[
            cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
            cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)
        ]);
const rotAbout = (q, a, c)=>rotPts([
        q
    ], a, c[0], c[1])[0];
const lerp2 = (a, b, t)=>[
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t
    ];
const curve = (a, k, b, n = 10)=>{
    const c = [
        2 * k[0] - (a[0] + b[0]) / 2,
        2 * k[1] - (a[1] + b[1]) / 2
    ], out = [];
    for(let i = 0; i <= n; i++){
        const t = i / n, s = 1 - t;
        out.push([
            s * s * a[0] + 2 * s * t * c[0] + t * t * b[0],
            s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]
        ]);
    }
    return out;
};
export const RIFLEMAN = {
    jacket: "#357650",
    pants: "#3d4440",
    boots: INK,
    hat: "shako",
    belt: "#f1efe6",
    buttons: "#d9dde0",
    rifle: true
};
export const OFFICER = {
    ...RIFLEMAN,
    hat: "shako_tall",
    buttons: "#e8c45a",
    sash: "#c0353a",
    sword: true,
    moustache: "#4a3020",
    rifle: false,
    belt: null,
    build: "stout"
};
export const KID = {
    jacket: "#f08a2c",
    pants: "#3b5b9a",
    boots: "#f4f1ea",
    hat: "cap",
    cap: "#e2453c",
    build: "kid"
};
export const PARENT = {
    jacket: "#7b5ac9",
    pants: "#3b3f52",
    boots: "#5a3b2a",
    hat: "hair",
    hair: "#5a3b2a"
};
export const SKINS = [
    SKIN,
    "#f5c9a0",
    "#ecd0b6",
    "#c99067"
];
export const soldier = (v = 0, extra = {})=>{
    const o = {
        ...RIFLEMAN,
        skin: SKINS[v % 4]
    };
    if (v % 4 === 1) o.moustache = "#4a3426";
    if (v % 4 === 3) o.moustache = "#2a201a";
    return {
        ...o,
        ...extra
    };
};
export const townsfolk = (v = 0)=>{
    const coats = [
        "#3f6fb5",
        "#8c3b4a",
        "#5d7a3a",
        "#b5653f",
        "#2f5f6a",
        "#7b5ac9"
    ];
    const o = {
        jacket: coats[v % 6],
        pants: "#3b3f52",
        boots: "#4a3426",
        skin: SKINS[v % 4]
    };
    return v % 2 ? {
        ...o,
        hat: "bonnet",
        dress: [
            "#d9a441",
            "#c25a7a",
            "#5a8fc2"
        ][v % 3]
    } : {
        ...o,
        hat: "tophat"
    };
};
export class Pen {
    g;
    ol = 12;
    rot = null;
    constructor(g){
        this.g = g;
    }
    P(x, y) {
        if (!this.rot) return [
            x,
            y
        ];
        const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
        return [
            cx + (x - cx) * c - (y - cy) * s + dx,
            cy + (x - cx) * s + (y - cy) * c + dy
        ];
    }
    path(pts, close) {
        const g = this.g;
        g.beginPath();
        pts.forEach((p, i)=>{
            const [x, y] = this.P(p[0], p[1]);
            if (i) g.lineTo(x, y);
            else g.moveTo(x, y);
        });
        if (close) g.closePath();
    }
    poly(pts, fill, ol) {
        const g = this.g, w = ol ?? this.ol;
        this.path(pts, true);
        if (fill) {
            g.fillStyle = fill;
            g.fill();
        }
        if (w) {
            g.lineWidth = w;
            g.strokeStyle = INK;
            g.lineJoin = "round";
            g.stroke();
        }
    }
    ell(cx, cy, rx, ry, fill, ol, a0 = 0, a1 = 360, rot = 0) {
        this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
    }
    line(pts, fill, w, ink = true) {
        const g = this.g;
        g.lineCap = "round";
        g.lineJoin = "round";
        if (ink) {
            this.path(pts, false);
            g.strokeStyle = INK;
            g.lineWidth = w + 2 * this.ol * 0.9;
            g.stroke();
        }
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
    }
    stroke(pts, w, fill = INK) {
        const g = this.g;
        g.lineCap = "round";
        g.lineJoin = "round";
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
    }
    arc(cx, cy, rx, ry, a0, a1, w, fill = INK) {
        const pts = [];
        for(let i = 0; i <= 24; i++)pts.push([
            cx + rx * Math.cos(rad(a0 + (a1 - a0) * i / 24)),
            cy + ry * Math.sin(rad(a0 + (a1 - a0) * i / 24))
        ]);
        this.stroke(pts, w, fill);
    }
    dot(cx, cy, r, fill = INK) {
        const [x, y] = this.P(cx, cy);
        this.g.beginPath();
        this.g.arc(x, y, r, 0, Math.PI * 2);
        this.g.fillStyle = fill;
        this.g.fill();
    }
    clip(pts, fn) {
        const g = this.g;
        g.save();
        this.path(pts, true);
        g.clip();
        fn();
        g.restore();
    }
    shadedFill(pts, base, shadow, light, R, shift = 0.45, r0 = 1.05, r1 = 1.25) {
        const g = this.g, n = pts.length;
        let cx = 0, cy = 0;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
        }
        const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
        const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
        gr.addColorStop(0, base);
        gr.addColorStop(r0 / r1, base);
        gr.addColorStop(1, shadow);
        this.path(pts, true);
        g.fillStyle = gr;
        g.fill();
    }
    gradFill(pts, base, shadow, light, flat = 0.22) {
        const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
        let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
            const d = x * dx + y * dy;
            lo = Math.min(lo, d);
            hi = Math.max(hi, d);
        }
        const dc = cx * dx + cy * dy;
        const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
        const gr = g.createLinearGradient(ax, ay, bx, by);
        gr.addColorStop(0, base);
        gr.addColorStop(flat, base);
        gr.addColorStop(1, shadow);
        this.path(pts, true);
        g.fillStyle = gr;
        g.fill();
    }
    inkRing(pts, w0, thick, k = 0.45, col = INK) {
        const n = pts.length;
        let cx = 0, cy = 0;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
        }
        const out = [], inn = [];
        pts.forEach((q, i)=>{
            const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
            let nx = b[1] - a[1], ny = a[0] - b[0];
            const l = Math.hypot(nx, ny) || 1;
            nx /= l;
            ny /= l;
            const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
            out.push([
                q[0] + nx * h,
                q[1] + ny * h
            ]);
            inn.push([
                q[0] - nx * h,
                q[1] - ny * h
            ]);
        });
        const g = this.g;
        const trace = (r)=>{
            r.forEach(([x0, y0], i)=>{
                const [x, y] = this.P(x0, y0);
                if (i) g.lineTo(x, y);
                else g.moveTo(x, y);
            });
            g.closePath();
        };
        g.beginPath();
        trace(out);
        trace(inn.reverse());
        g.fillStyle = col;
        g.fill("evenodd");
    }
    band(pts, fill, w, rim, cap = "butt") {
        const g = this.g;
        g.lineCap = cap;
        g.lineJoin = "round";
        this.path(pts, false);
        g.strokeStyle = INK;
        g.lineWidth = w + 2 * rim;
        g.stroke();
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
        g.lineCap = "round";
    }
}
const ellPts = (cx, cy, rx, ry, a0 = 0, a1 = 360, rot = 0, n = 48)=>{
    const r = rad(rot), pts = [];
    for(let i = 0; i <= n; i++){
        const a = rad(a0 + (a1 - a0) * i / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
        pts.push([
            cx + x * Math.cos(r) - y * Math.sin(r),
            cy + x * Math.sin(r) + y * Math.cos(r)
        ]);
    }
    return pts;
};
const rrect = (x0, y0, x1, y1, r, n = 8)=>{
    const pts = [];
    for (const [cx, cy, a] of [
        [
            x1 - r,
            y0 + r,
            -90
        ],
        [
            x1 - r,
            y1 - r,
            0
        ],
        [
            x0 + r,
            y1 - r,
            90
        ],
        [
            x0 + r,
            y0 + r,
            180
        ]
    ])for(let i = 0; i <= n; i++)pts.push([
        cx + r * Math.cos(rad(a + 90 * i / n)),
        cy + r * Math.sin(rad(a + 90 * i / n))
    ]);
    return pts;
};
const taper = (p, a, b, wa, wb, col = INK)=>{
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    p.poly([
        [
            a[0] + nx * wa / 2,
            a[1] + ny * wa / 2
        ],
        [
            b[0] + nx * wb / 2,
            b[1] + ny * wb / 2
        ],
        [
            b[0] - nx * wb / 2,
            b[1] - ny * wb / 2
        ],
        [
            a[0] - nx * wa / 2,
            a[1] - ny * wa / 2
        ]
    ], col, 0);
    p.dot(a[0], a[1], wa / 2, col);
    p.dot(b[0], b[1], wb / 2, col);
};
export const blobPts = (cx, cy, B, n = 72)=>{
    const ph = [
        rnd(B.seed, 11),
        rnd(B.seed, 12),
        rnd(B.seed, 13)
    ].map((v)=>v * Math.PI * 2);
    const pts = [];
    for(let i = 0; i < n; i++){
        const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
        let X = Math.sign(c) * Math.abs(c) ** e;
        const Y = Math.sign(s) * Math.abs(s) ** e;
        X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
        const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
        const x = B.a * X * r, y = B.b * Y * r;
        pts.push([
            cx + x * Math.cos(B.rot) - y * Math.sin(B.rot),
            cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)
        ]);
    }
    return pts;
};
export const headBlob = (seed, a = 118, facing = 0)=>({
        a,
        b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
        nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5),
        nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
        egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
        asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
        rot: rad(8 * (rnd(seed, 7) - 0.5)),
        noise: 0.008,
        seed
    });
export const thickAngle = (light)=>Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);
const FACE = {
    neutral: {
        eye: [
            "lid",
            "lid"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "dash"
    },
    stern: {
        eye: [
            "lid",
            "lid"
        ],
        brow: [
            3,
            -2
        ],
        mouth: "frown"
    },
    grin: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -3,
            -3
        ],
        mouth: "grin"
    },
    laugh: {
        eye: [
            "squeeze",
            "squeeze"
        ],
        brow: [
            -4,
            -4
        ],
        mouth: "laugh"
    },
    whistle: {
        eye: [
            "dash",
            "dash"
        ],
        brow: [
            -2,
            -4
        ],
        mouth: "o"
    },
    nervous: {
        eye: [
            "small",
            "small"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "wave"
    },
    shock: {
        eye: [
            "shock",
            "shock"
        ],
        brow: [
            -7,
            -6
        ],
        mouth: "O"
    },
    relief: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -2,
            1
        ],
        mouth: "smileWide"
    },
    relief_open: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -2,
            1
        ],
        mouth: "grin"
    },
    dazed: {
        eye: [
            "spiral",
            "spiral"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "wave"
    },
    pained: {
        eye: [
            "squeeze",
            "lid"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "teeth"
    },
    smile: {
        eye: [
            "dot",
            "dot"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "smirk"
    },
    smile_closed: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "smile"
    },
    lick: {
        eye: [
            "dot",
            "dot"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "lick"
    }
};
const halfLid = (k)=>k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k;
const eyeKind = (k, lid)=>lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b)=>b === true ? 1 : Number(b) || 0;
const eye = (p, kind, x, ey, u, side, look, skin)=>{
    const lx = x + look * 3 * u, lw = 3.8 * u;
    switch(kind){
        case "dot":
            p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0);
            break;
        case "small":
            p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0);
            break;
        case "lid":
            p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180);
            p.stroke([
                [
                    x - 9 * u,
                    ey - u
                ],
                [
                    x + 9 * u,
                    ey - u
                ]
            ], lw);
            break;
        case "slit":
            p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180);
            p.stroke([
                [
                    x - 9 * u,
                    ey
                ],
                [
                    x + 9 * u,
                    ey
                ]
            ], lw);
            break;
        case "happy":
            p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw);
            break;
        case "dash":
            p.stroke([
                [
                    x - 8.5 * u,
                    ey
                ],
                [
                    x + 8.5 * u,
                    ey
                ]
            ], lw);
            break;
        case "squeeze":
            p.stroke([
                [
                    x + 6 * u * side,
                    ey - 5 * u
                ],
                [
                    x - 6 * u * side,
                    ey
                ],
                [
                    x + 6 * u * side,
                    ey + 5 * u
                ]
            ], lw);
            break;
        case "shock":
        case "shockHalf":
            p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u);
            p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
            if (kind === "shockHalf") {
                p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360);
                p.stroke([
                    [
                        x - 11 * u,
                        ey
                    ],
                    [
                        x + 11 * u,
                        ey
                    ]
                ], 2.6 * u);
            }
            break;
        default:
            {
                const s = [];
                for(let t = 1; t < 15; t++)s.push([
                    x + Math.cos(t * 0.9) * t * 0.55 * u,
                    ey + Math.sin(t * 0.9) * t * 0.55 * u
                ]);
                p.stroke(s, 2.4 * u);
            }
    }
};
const dmouth = (p, mx, y, rx, ry, u, tongue = false)=>{
    p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
    p.clip([
        [
            mx - rx,
            y
        ],
        [
            mx + rx,
            y
        ],
        [
            mx + rx,
            y + 3 * u
        ],
        [
            mx - rx,
            y + 3 * u
        ]
    ], ()=>p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
    if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
    p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};
const mouth = (p, kind, mx, my, u, k = 1)=>{
    const mw = 4 * u;
    switch(kind){
        case "dash":
            p.stroke([
                [
                    mx - 5.5 * u * k,
                    my
                ],
                [
                    mx + 5.5 * u * k,
                    my - 0.8 * u
                ]
            ], mw);
            break;
        case "frown":
            p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw);
            break;
        case "smirk":
            p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw);
            break;
        case "smile":
            p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
            break;
        case "smileWide":
            p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw);
            break;
        case "grin":
            dmouth(p, mx, my - u, 12 * u * k, 8 * u, u);
            break;
        case "laugh":
            dmouth(p, mx, my, 16 * u * k, 11 * u, u, true);
            break;
        case "o":
            p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u);
            break;
        case "O":
            p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u);
            break;
        case "wave":
            {
                const s = [];
                for(let i = 0; i <= 12; i++)s.push([
                    mx - 9 * u * k + i * 1.5 * u * k,
                    my + 1.5 * u * Math.sin(i * 1.3)
                ]);
                p.stroke(s, 3 * u);
                break;
            }
        case "teeth":
            p.poly([
                [
                    mx - 12 * u * k,
                    my - 4 * u
                ],
                [
                    mx + 12 * u * k,
                    my - 4 * u
                ],
                [
                    mx + 11 * u * k,
                    my + 4 * u
                ],
                [
                    mx - 11 * u * k,
                    my + 4 * u
                ]
            ], WHITE, 3 * u);
            for (const j of [
                -1,
                0,
                1
            ])p.stroke([
                [
                    mx + j * 6 * u * k,
                    my - 4 * u
                ],
                [
                    mx + j * 6 * u * k,
                    my + 4 * u
                ]
            ], 1.5 * u);
            break;
        case "lick":
            p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
            p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u);
            break;
    }
};
const faceFront = (p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout = false)=>{
    const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
    const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
    for (const side of [
        -1,
        1
    ]){
        const x = fx + side * ex;
        const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
        eye(p, kind, x, ey, u, side, look, skin);
        const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
        if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
        else taper(p, [
            x - side * 8.5 * u,
            by + dI * u
        ], [
            x + side * 8.5 * u,
            by + dO * u
        ], 5 * u, 2.5 * u);
    }
    const mx = cx + 8 * u * facing, my = cy + 20 * u;
    mouth(p, F.mouth, mx, my, u);
    if (moustache) for (const s of [
        -1,
        1
    ])taper(p, [
        mx + s * 1.5 * u,
        cy + 12.5 * u
    ], [
        mx + s * (stout ? 19 : 15) * u,
        cy + (stout ? 10.5 : 15) * u
    ], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
    if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
const faceSide = (p, hx, hy, W, expr, lid, brim, skin, moustache, stout = false)=>{
    const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
    const kind = eyeKind(F.eye[1], lid);
    eye(p, kind, ex, ey, u, 1, 0.6, skin);
    const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
    if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [
        ex + 8 * u,
        by + dI * u
    ], [
        ex - 7 * u,
        by - u + dO * u
    ], 5 * u, 2.5 * u);
    p.stroke([
        [
            hx + 44 * u,
            hy + 4 * u
        ],
        [
            hx + 47.5 * u,
            hy + 9 * u
        ],
        [
            hx + 43 * u,
            hy + 10 * u
        ]
    ], 3 * u);
    mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
    if (moustache) taper(p, [
        hx + 41 * u,
        hy + 13.5 * u
    ], [
        hx + 25 * u,
        hy + (stout ? 11.5 : 16) * u
    ], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
    if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
const hatBehind = (p, o, H, cx, hc, light, thick, ow, side)=>{
    if (o.hat !== "bonnet") return;
    const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, {
        ...H,
        a: H.a * 1.17,
        b: H.b * 1.13,
        asym: 0,
        egg: 0.04,
        seed: H.seed + 3
    });
    p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
    p.inkRing(bb, ow * 0.85, thick);
};
const hatOn = (p, o, hp, H, cx, hc, light, seed, facing, side)=>{
    const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
    const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
    const R = (pts)=>rotPts(pts, a, cx, hc);
    const sag = (yb, wb)=>{
        const base = [];
        for(let i = 0; i <= 12; i++){
            const t = i / 12;
            base.push([
                cx + wb * (2 * t - 1),
                yb + 3 * u * (1 - (2 * t - 1) ** 2)
            ]);
        }
        return base;
    };
    if (o.hat === "shako" || o.hat === "shako_tall") {
        const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
        const body = R([
            ...sag(yb, wb).reverse(),
            [
                cx - wt,
                yb - ht
            ],
            [
                cx + wt,
                yb - ht
            ]
        ]);
        p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
        if (tall) p.clip(body, ()=>p.band(R([
                [
                    cx - wt - 5 * u,
                    yb - ht + 0.07 * HH
                ],
                [
                    cx + wt + 5 * u,
                    yb - ht + 0.07 * HH
                ]
            ]), "#e8c45a", 0.06 * HH, 1.5 * u));
        p.poly(body, null, ow);
        const deg = a * 180 / Math.PI;
        if (side) {
            p.poly(R([
                [
                    cx + 36 * u,
                    yb - 1 * u
                ],
                [
                    cx + 60 * u,
                    yb + 8 * u
                ],
                [
                    cx + 34 * u,
                    yb + 6 * u
                ]
            ]), "#16171b", 2.5 * u);
            const [tx, ty] = R([
                [
                    cx + 24 * u,
                    yb - ht - 6 * u
                ]
            ])[0];
            p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
        } else {
            const [px, py] = R([
                [
                    cx + 3 * u * facing,
                    yb + 3 * u
                ]
            ])[0];
            p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg);
            const [bx, by] = R([
                [
                    cx,
                    yb - 0.45 * ht
                ]
            ])[0];
            p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg);
            p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
            const [tx, ty] = R([
                [
                    cx,
                    yb - ht - 6 * u
                ]
            ])[0];
            p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
        }
    } else if (o.hat === "cap" || o.hat === "hair") {
        const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
        const keep = (x, y)=>y < cut || side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b;
        const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i)=>keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
        const arc = [
            ...hp.slice(startIdx),
            ...hp.slice(0, startIdx)
        ].filter(([x, y])=>keep(x, y)).map(([x, y])=>[
                cx + (x - cx) * 1.03,
                hc + (y - hc) * 1.03
            ]);
        if (arc.length < 3) return;
        if (o.hat === "hair") {
            const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
            for(let i = 1; i < 6; i++)arc.push([
                x0 + (x1 - x0) * i / 6,
                y0 + (y1 - y0) * i / 6 + (i % 2 ? 4 * u : 0)
            ]);
        }
        const col = o.hat === "cap" ? o.cap : o.hair;
        p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
        p.poly(arc, null, ow);
        if (o.hat === "hair") {
            const s = side ? -1 : facing || 1;
            p.stroke([
                [
                    cx + s * 10 * u,
                    cut - 30 * u
                ],
                [
                    cx + s * 2 * u,
                    cut - 12 * u
                ]
            ], 1.2 * u);
        }
        if (o.hat === "cap") {
            const deg = a * 180 / Math.PI;
            if (side) p.poly(R([
                [
                    cx + 40 * u,
                    cut - 2 * u
                ],
                [
                    cx + 74 * u,
                    cut + 4 * u
                ],
                [
                    cx + 40 * u,
                    cut + 6 * u
                ]
            ]), shade(col, 0.8), ow);
            else {
                const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([
                    [
                        cx + s * 4 * u,
                        cut + 1.5 * u
                    ]
                ])[0];
                p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
            }
        }
    } else if (o.hat === "tophat") {
        const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
        const body = R([
            ...sag(yb, wb).reverse(),
            [
                cx - wt,
                yb - ht
            ],
            [
                cx + wt,
                yb - ht
            ]
        ]);
        p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
        p.clip(body, ()=>p.band(R([
                [
                    cx - wt - 4 * u,
                    yb - 0.13 * HH
                ],
                [
                    cx + wt + 4 * u,
                    yb - 0.13 * HH
                ]
            ]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
        p.poly(body, null, ow);
        const [bx, by] = R([
            [
                cx,
                yb + 1 * u
            ]
        ])[0];
        p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, a * 180 / Math.PI);
    } else if (o.hat === "bonnet") {
        const [bx, by] = R([
            [
                cx + (side ? 6 * u : 0),
                crown + 0.16 * HH
            ]
        ])[0];
        p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
        p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
        const cy = hc + H.b * 0.98;
        p.stroke([
            [
                cx - 14 * u,
                cy - 4 * u
            ],
            [
                cx,
                cy + 2 * u
            ],
            [
                cx + 14 * u,
                cy - 4 * u
            ]
        ], 2 * u, BONNET_BRIM);
    }
};
const BUILD = {
    adult: {
        a: 118,
        torso: 1.1,
        legs: 1.4,
        tw: 0.8
    },
    stout: {
        a: 118,
        torso: 1.15,
        legs: 1.32,
        tw: 0.92
    },
    kid: {
        a: 112,
        torso: 0.85,
        legs: 1.0,
        tw: 0.72
    }
};
const footStroke = (p, a, b, w, col)=>{
    if (col !== INK) p.stroke([
        a,
        b
    ], w + 3, INK);
    p.stroke([
        a,
        b
    ], w, col);
};
export const bodyFront = (p, o, opts)=>{
    const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave, light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
    const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
    const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
    const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
    const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
    const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
    const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
    const thick = thickAngle(light), ow = 5 * u;
    const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
    const legW = 5.8 * u, footW = 7.5 * u;
    p.rot = null;
    if (mode === "sit") {
        for (const side of [
            -1,
            1
        ]){
            const h = [
                300 + side * 15 * u,
                hipY
            ], k = [
                300 + side * 36 * u,
                hipY + 0.2 * HH
            ], f = [
                300 + side * 44 * u,
                sole - 8 * u
            ];
            p.stroke(curve(h, k, f), legW, legCol);
            footStroke(p, [
                f[0] - side * 2 * u,
                f[1]
            ], [
                f[0] + side * 12 * u,
                f[1] - 5 * u
            ], footW, footCol);
        }
    } else if (mode === "fall") {
        const legs = [
            [
                [
                    300 - 15 * u,
                    hipY
                ],
                [
                    300 - 46 * u,
                    hipY + 0.5 * HH
                ],
                [
                    300 - 70 * u,
                    hipY + 0.72 * HH
                ]
            ],
            [
                [
                    300 + 15 * u,
                    hipY
                ],
                [
                    300 + 50 * u,
                    hipY + 0.45 * HH
                ],
                [
                    300 + 76 * u,
                    hipY + 0.22 * HH
                ]
            ]
        ];
        legs.forEach(([h, k, f], i)=>{
            p.stroke(curve(h, k, f), legW, legCol);
            footStroke(p, f, [
                f[0] + (i ? 14 : -14) * u,
                f[1] + (i ? -6 : 4) * u
            ], footW, footCol);
        });
    } else if (o.dress) {
        for (const side of [
            -1,
            1
        ]){
            const fx = 300 + side * 12 * u, fy = sole - 4 * u;
            p.stroke([
                [
                    fx,
                    sole - 0.4 * HH
                ],
                [
                    fx + side * u,
                    fy
                ]
            ], legW, legCol);
            footStroke(p, [
                fx - side * 3 * u,
                fy
            ], [
                fx + side * 12 * u,
                fy + u
            ], footW, footCol);
        }
    } else {
        const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
        for (const [side, ph] of [
            [
                -1,
                0
            ],
            [
                1,
                0.5
            ]
        ]){
            const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
            const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
            const k = [
                (hx + fx) / 2 + side * (1.5 * u + up * 0.16),
                (hipY + fy) / 2 - up * 0.08
            ];
            p.stroke(curve([
                hx,
                hipY
            ], k, [
                fx,
                fy
            ]), legW, legCol);
            footStroke(p, [
                fx - side * 3 * u,
                fy
            ], [
                fx + side * 13 * u,
                fy + 0.5 * u
            ], footW, footCol);
        }
    }
    const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
    const A = tilt + sway;
    p.rot = A ? [
        rad(A),
        300,
        hipY
    ] : null;
    const dress = !!o.dress && mode !== "sit" && mode !== "fall";
    const T = {
        a: Bd.tw / 2 * W / 1.06,
        b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
        nTop: 2.2,
        nBot: 2.6,
        egg: o.build === "stout" ? 0.17 : 0.12,
        asym: 0.04 * facing,
        rot: 0,
        noise: 0.006,
        seed: seed + 7
    };
    const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
    const sh = (side)=>[
            tcx + side * 0.85 * T.a,
            chin + 0.12 * HH
        ];
    const hang = (side, fwd)=>{
        const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
        const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
        return [
            S,
            [
                ex,
                S[1] + 0.48 * HH
            ],
            [
                hx,
                chin + 1.04 * HH - Math.abs(fwd) * 9 * u
            ]
        ];
    };
    const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
    const R0 = [
        300 + 47 * u,
        torsoBot + 0.12 * HH
    ], R1 = [
        300 + 64 * u,
        crown - 0.32 * HH
    ];
    const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
    const arms = [];
    if (mode === "sit") for (const side of [
        -1,
        1
    ])arms.push({
        pts: [
            sh(side),
            [
                tcx + side * (1.1 * T.a + 6 * u),
                sh(side)[1] + 0.4 * HH
            ],
            [
                tcx + side * (1.2 * T.a + 10 * u),
                torsoBot + 0.04 * HH
            ]
        ],
        front: false
    });
    else if (mode === "fall") for (const side of [
        -1,
        1
    ])arms.push({
        pts: [
            sh(side),
            [
                tcx + side * (1.15 * T.a + 12 * u),
                sh(side)[1] - 0.25 * HH
            ],
            [
                tcx + side * (1.3 * T.a + 24 * u),
                sh(side)[1] - 0.68 * HH
            ]
        ],
        front: false
    });
    else {
        arms.push({
            pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw),
            front: false
        });
        if (rifle) {
            const G = lerp2(R0, R1, 0.1);
            arms.push({
                pts: [
                    sh(1),
                    [
                        tcx + 1.12 * T.a + 5 * u,
                        sh(1)[1] + 0.45 * HH
                    ],
                    G
                ],
                front: false
            });
        } else if (wave !== undefined) {
            const S = sh(1);
            arms.push({
                pts: [
                    S,
                    [
                        tcx + 1.1 * T.a + 10 * u + 3 * u * wave,
                        S[1] - 0.22 * HH
                    ],
                    [
                        tcx + 1.18 * T.a + 16 * u + 12 * u * wave,
                        S[1] - 0.6 * HH
                    ]
                ],
                front: false
            });
        } else if (prop === "icecream") {
            const S = sh(1);
            arms.push({
                pts: [
                    S,
                    [
                        tcx + 1.05 * T.a + 4 * u,
                        S[1] + 0.45 * HH
                    ],
                    [
                        tcx + 0.5 * T.a,
                        S[1] + 0.4 * HH
                    ]
                ],
                front: true
            });
        } else if (Array.isArray(prop)) {
            const S = sh(1), k = clamp(prop[1], 0, 1);
            const E = lerp2([
                tcx + 1.1 * T.a + 10 * u,
                S[1] - 0.15 * HH
            ], [
                tcx + 1.2 * T.a + 10 * u,
                S[1] + 0.3 * HH
            ], k);
            const Hd = lerp2([
                tcx + 1.15 * T.a + 14 * u,
                S[1] - 0.55 * HH
            ], [
                tcx + 1.45 * T.a + 22 * u,
                S[1] + 0.35 * HH
            ], k);
            arms.push({
                pts: [
                    S,
                    E,
                    Hd
                ],
                front: true
            });
        } else arms.push({
            pts: hang(1, sw),
            front: false
        });
    }
    const drawArm = (a)=>{
        p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
        p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
    };
    if (rifle) {
        p.band([
            R0,
            R1
        ], "#7a4b2a", 5 * u, 1.5 * u, "round");
        p.band([
            lerp2(R0, R1, 0.6),
            R1
        ], "#8d949c", 2.4 * u, 1.2 * u, "round");
    }
    if (o.sword && mode !== "sit") {
        const s0 = [
            tcx - 0.75 * T.a,
            torsoBot - 0.2 * HH
        ];
        p.band([
            s0,
            [
                s0[0] - Math.sin(rad(25)) * 0.8 * HH,
                s0[1] + Math.cos(rad(25)) * 0.8 * HH
            ]
        ], "#c9ccd2", 3 * u, 1.2 * u, "round");
    }
    for (const a of arms)if (!a.front) drawArm(a);
    if (dress) {
        const D = {
            a: 0.5 * W * 0.98,
            b: 0.5 * (sole - 0.35 * HH - (chin - 0.2 * HH)),
            nTop: 2.0,
            nBot: 3.0,
            egg: 0.35,
            asym: 0.03 * facing,
            rot: 0,
            noise: 0.006,
            seed: seed + 9
        };
        const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
        p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light);
        p.inkRing(dp, ow, thick);
        const Sw = {
            a: 0.37 * W,
            b: 0.3 * HH,
            nTop: 2.2,
            nBot: 2.4,
            egg: 0.1,
            asym: 0,
            rot: 0,
            noise: 0.006,
            seed: seed + 8
        };
        const sp = blobPts(300, chin + 0.12 * HH, Sw);
        p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
        p.inkRing(sp, ow * 0.9, thick);
    } else {
        p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
        p.clip(tp, ()=>{
            if (o.belt) {
                for (const s of [
                    -1,
                    1
                ])p.band([
                    [
                        tcx - s * 0.75 * T.a,
                        chin - 0.05 * HH
                    ],
                    [
                        tcx + s * 0.8 * T.a,
                        torsoBot - 0.1 * HH
                    ]
                ], o.belt, 5.5 * u, 1.8 * u);
                const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
                p.poly([
                    [
                        xc - 3.5 * u,
                        yc - 3.5 * u
                    ],
                    [
                        xc + 3.5 * u,
                        yc - 3.5 * u
                    ],
                    [
                        xc + 3.5 * u,
                        yc + 3.5 * u
                    ],
                    [
                        xc - 3.5 * u,
                        yc + 3.5 * u
                    ]
                ], "#d9dde0", 1.5 * u);
            }
            if (o.sash) p.band([
                [
                    tcx - 1.3 * T.a,
                    torsoBot - 0.32 * HH
                ],
                [
                    tcx + 1.3 * T.a,
                    torsoBot - 0.32 * HH
                ]
            ], o.sash, 0.13 * HH, 1.8 * u);
            for(let i = 0; i < 4; i++){
                const y = chin + 0.12 * HH + i * 0.2 * HH;
                if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
                p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK);
                p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
            }
        });
        if (o.sash) {
            const s = facing || 1;
            p.poly([
                [
                    tcx + s * 0.55 * T.a,
                    torsoBot - 0.3 * HH
                ],
                [
                    tcx + s * 0.75 * T.a,
                    torsoBot + 0.05 * HH
                ],
                [
                    tcx + s * 0.45 * T.a,
                    torsoBot + 0.02 * HH
                ]
            ], o.sash, 1.6 * u);
        }
        p.inkRing(tp, ow, thick);
    }
    for (const a of arms)if (a.front) {
        drawArm(a);
        const [hx, hy] = a.pts[2];
        if (prop === "icecream") {
            p.poly([
                [
                    hx - 8 * u,
                    hy - 12 * u
                ],
                [
                    hx + 8 * u,
                    hy - 12 * u
                ],
                [
                    hx,
                    hy + 7 * u
                ]
            ], "#e0a35a", 1.8 * u);
            p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
            p.dot(hx, hy, 5.5 * u);
        } else if (Array.isArray(prop)) {
            const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
            const Rh = (pts)=>rotPts(pts, ang, hx, hy);
            p.band(Rh([
                [
                    hx,
                    hy + 12 * u
                ],
                [
                    hx,
                    hy - 44 * u
                ]
            ]), "#8a5a34", 5 * u, 1.5 * u, "round");
            p.poly(Rh([
                [
                    hx - 12 * u,
                    hy - 58 * u
                ],
                [
                    hx + 20 * u,
                    hy - 58 * u
                ],
                [
                    hx + 20 * u,
                    hy - 42 * u
                ],
                [
                    hx - 12 * u,
                    hy - 42 * u
                ]
            ]), "#7d848c", 2.2 * u);
            p.dot(hx, hy, 5.5 * u);
        }
    }
    if (prop === "shako") {
        const [hx, hy] = arms[0].pts[2];
        p.poly([
            [
                hx - 14 * u,
                hy + 3 * u
            ],
            [
                hx + 14 * u,
                hy + 3 * u
            ],
            [
                hx + 16 * u,
                hy + 30 * u
            ],
            [
                hx - 16 * u,
                hy + 30 * u
            ]
        ], "#3a3d47", 2.2 * u);
        p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
        p.dot(hx, hy, 5.5 * u);
    }
    const Ah = A + headTilt, [cpx, cpy] = rotAbout([
        300,
        chin
    ], rad(A), [
        300,
        hipY
    ]);
    p.rot = Ah ? [
        rad(Ah),
        300,
        chin,
        cpx - 300,
        cpy - chin
    ] : null;
    hatBehind(p, o, H, 300, hc, light, thick, ow, false);
    const hp = blobPts(300, hc, H);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
    const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
    faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
    p.rot = null;
};
const ik = (hip, ank, l1, l2)=>{
    const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
    const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
    return [
        hip[0] + l1 * Math.cos(k),
        hip[1] + l1 * Math.sin(k)
    ];
};
const SWING_HIP = 733;
export const bodySide = (p, o, opts)=>{
    const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
    const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
    const H = {
        ...headBlob(seed, Bd.a, 1),
        asym: 0.12,
        rot: rad(3 + 3 * (rnd(seed, 7) - 0.5))
    };
    const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
    const thick = thickAngle(light), ow = 5 * u;
    const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
    const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
    const legs = [];
    let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
    if (mode === "march") {
        const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
        const st = (ph)=>{
            const c = ((phase + ph) % 1 + 1) % 1;
            if (c < 0.5) {
                const s = c / 0.5;
                return {
                    x: S / 2 - S * s,
                    h: 0,
                    stance: true,
                    s
                };
            }
            const s = (c - 0.5) / 0.5;
            return {
                x: -S / 2 + S * s - S / Math.PI * Math.sin(2 * Math.PI * s),
                h: liftH * Math.sin(Math.PI * s),
                stance: false,
                s
            };
        };
        const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
        const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
        hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
        for (const [L, near] of [
            [
                fL,
                false
            ],
            [
                nL,
                true
            ]
        ])legs.push({
            ank: [
                300 + L.x,
                ankY - L.h
            ],
            pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)),
            near
        });
        lean = 4 + 3 * Math.cos(2 * two * phase);
        nearFwd = nL.x / (S / 2);
    } else if (mode === "push") {
        hipY = ankY - 0.87 * legLen;
        legs.push({
            ank: [
                300 - 0.5 * legLen,
                ankY
            ],
            pitch: rad(-8),
            near: false
        }, {
            ank: [
                300 + 0.32 * legLen,
                ankY
            ],
            pitch: 0,
            near: true
        });
        lean = 14 * pose;
    } else if (mode === "swing") {
        hipY = SWING_HIP;
        const a = rad(60 * pose);
        for (const [dx, near] of [
            [
                -6,
                false
            ],
            [
                0,
                true
            ]
        ]){
            const knee = [
                300 + l1 * 0.98 + dx * u,
                hipY + 6 * u
            ];
            legs.push({
                ank: [
                    knee[0] + l2 * Math.sin(a),
                    knee[1] + l2 * Math.cos(a)
                ],
                pitch: -a * 0.5,
                near
            });
        }
    } else {
        legs.push({
            ank: [
                300 - 4 * u,
                ankY
            ],
            pitch: 0,
            near: false
        }, {
            ank: [
                300 + 4 * u,
                ankY
            ],
            pitch: 0,
            near: true
        });
    }
    const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip = [
        300,
        hipY
    ];
    p.rot = null;
    for (const L of legs){
        const knee = mode === "swing" ? [
            300 + l1 * 0.98 + (L.near ? 0 : -6 * u),
            hipY + 6 * u
        ] : ik(hip, L.ank, l1, l2);
        const hp0 = [
            300 + (L.near ? 0 : -5 * u),
            hipY
        ];
        p.stroke([
            hp0,
            knee,
            L.ank
        ], 5.8 * u, L.near ? nearCol : farCol);
        const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
        footStroke(p, [
            L.ank[0] - 3 * u * c,
            L.ank[1] - 3 * u * s
        ], [
            L.ank[0] + 13 * u * c,
            L.ank[1] + 13 * u * s + 0.5 * u
        ], 7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
    }
    p.rot = lean ? [
        rad(lean),
        300,
        hipY
    ] : null;
    const T = {
        a: (o.build === "stout" ? 0.36 : 0.31) * W,
        b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
        nTop: 2.2,
        nBot: 2.5,
        egg: 0.1,
        asym: 0.06,
        rot: 0,
        noise: 0.006,
        seed: seed + 7
    };
    const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
    const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
    const S = [
        tcx + 0.05 * T.a,
        chin + 0.14 * HH
    ], aLen = 0.95 * HH;
    const swingArm = (ang)=>{
        const e = [
            S[0] + Math.sin(ang) * aLen * 0.5,
            S[1] + Math.cos(ang) * aLen * 0.5
        ], a2 = ang + rad(16) * Math.sign(ang || 1);
        return [
            S,
            e,
            [
                e[0] + Math.sin(a2) * aLen * 0.5,
                e[1] + Math.cos(a2) * aLen * 0.5
            ]
        ];
    };
    const rifle = !!o.rifle && (mode === "march" || mode === "stand");
    const B0 = [
        tcx + 0.72 * T.a,
        chin + 0.58 * HH
    ], B1 = [
        tcx - 0.95 * T.a - 22 * u,
        crown - 0.4 * HH
    ];
    let near, far;
    if (mode === "swing") {
        near = [
            S,
            [
                S[0] + 12 * u,
                S[1] - 0.16 * HH
            ],
            [
                300 + 6 * u,
                chin - 0.3 * HH
            ]
        ];
        far = [
            S,
            [
                S[0] + 8 * u,
                S[1] - 0.18 * HH
            ],
            [
                300 + 2 * u,
                chin - 0.36 * HH
            ]
        ];
    } else if (mode === "push") {
        const reach = 0.55 * HH + 0.45 * HH * pose;
        let hN = [
            S[0] + reach,
            S[1] + 0.06 * HH
        ];
        if (opts.hand) {
            const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
            const tg = [
                300 + dx * Math.cos(th) - dy * Math.sin(th),
                hipY + dx * Math.sin(th) + dy * Math.cos(th)
            ];
            hN = [
                hN[0] + (tg[0] - hN[0]) * pose,
                hN[1] + (tg[1] - hN[1]) * pose
            ];
        }
        near = [
            S,
            [
                (S[0] + hN[0]) / 2,
                (S[1] + hN[1]) / 2 + 0.06 * HH
            ],
            hN
        ];
        far = [
            S,
            [
                (S[0] + hN[0]) / 2 - 4 * u,
                (S[1] + hN[1]) / 2 - 0.02 * HH
            ],
            [
                hN[0] - 6 * u,
                hN[1] - 0.08 * HH
            ]
        ];
    } else if (rifle) {
        near = [
            S,
            [
                S[0] - 4 * u,
                S[1] + 0.42 * HH
            ],
            B0
        ];
        far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
    } else {
        near = swingArm(rad(-30) * nearFwd);
        far = mode === "march" ? swingArm(rad(30) * nearFwd) : null;
    }
    if (far) {
        p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm);
        p.dot(far[2][0], far[2][1], 5.5 * u);
    }
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, ()=>{
        if (o.belt) p.band([
            [
                tcx - 0.65 * T.a,
                chin - 0.05 * HH
            ],
            [
                tcx + 0.75 * T.a,
                torsoBot - 0.1 * HH
            ]
        ], o.belt, 5.5 * u, 1.8 * u);
        if (o.sash) p.band([
            [
                tcx - 1.3 * T.a,
                torsoBot - 0.32 * HH
            ],
            [
                tcx + 1.3 * T.a,
                torsoBot - 0.32 * HH
            ]
        ], o.sash, 0.13 * HH, 1.8 * u);
        if (!o.dress) for(let i = 0; i < 3; i++){
            const y = chin + 0.16 * HH + i * 0.24 * HH;
            p.dot(tcx + 0.8 * T.a, y, 3 * u, INK);
            p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
        }
    });
    p.inkRing(tp, ow, thick);
    if (rifle) {
        p.band([
            B0,
            B1
        ], "#7a4b2a", 5 * u, 1.5 * u, "round");
        p.band([
            lerp2(B0, B1, 0.6),
            B1
        ], "#8d949c", 2.4 * u, 1.2 * u, "round");
    }
    p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
    p.dot(near[2][0], near[2][1], 5.5 * u);
    const hx = 300 + 4 * u;
    hatBehind(p, o, H, hx, hc, light, thick, ow, true);
    const hp = blobPts(hx, hc, H);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
    const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
    faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
    p.rot = null;
};
export const swingKid = (p, o, kick, expr, light = DEF_LIGHT, blink = 0)=>{
    const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
    const seat = rope + 18, x0 = 150, x1 = 550;
    p.line([
        [
            350,
            20
        ],
        [
            x0 + 16,
            seat + 4
        ]
    ], "#a07a4c", 10);
    p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
    const g = p.g;
    g.save();
    g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
    g.scale(k, k);
    bodySide(new Pen(g), o, {
        expr,
        mode: "swing",
        pose: kick,
        light,
        seed: 5,
        blink
    });
    g.restore();
    p.line([
        [
            350,
            20
        ],
        [
            x1 - 16,
            seat + 4
        ]
    ], "#a07a4c", 10);
};
export const fxNote = (p, kind, col = "#1f2a44")=>{
    p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
    p.stroke([
        [
            110,
            190
        ],
        [
            110,
            40
        ]
    ], 14);
    if (kind === 0) p.poly([
        [
            110,
            40
        ],
        [
            170,
            70
        ],
        [
            170,
            110
        ],
        [
            110,
            82
        ]
    ], col, 8);
    else {
        p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
        p.stroke([
            [
                186,
                160
            ],
            [
                186,
                20
            ]
        ], 14);
        p.poly([
            [
                110,
                40
            ],
            [
                186,
                20
            ],
            [
                186,
                50
            ],
            [
                110,
                70
            ]
        ], col, 8);
    }
};
export const fxBurst = (p, t, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230)=>{
    const c = 250, e = 1 - (1 - t) ** 3;
    for(let i = 0; i < rays; i++){
        const a = rad(i * 360 / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
        p.poly([
            [
                c + r0 * 0.5 * Math.cos(a + 0.18),
                c + r0 * 0.5 * Math.sin(a + 0.18)
            ],
            [
                c + ra * Math.cos(a),
                c + ra * Math.sin(a)
            ],
            [
                c + r0 * 0.5 * Math.cos(a - 0.18),
                c + r0 * 0.5 * Math.sin(a - 0.18)
            ]
        ], col, Math.max(3, 8 * (1 - t)));
    }
    if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};
export const fxSplash = (p, t)=>{
    const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
    const blue = "#bfe8ff", deep = "#6cc0f0";
    if (rise > 0.02) {
        const pts = [];
        for(let i = 0; i < 19; i++){
            const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
            pts.push([
                c - 330 + 660 * i / 18,
                size - 120 - h
            ]);
        }
        p.poly([
            ...pts,
            [
                c + 330,
                size - 90
            ],
            [
                c - 330,
                size - 90
            ]
        ], blue, 10);
        p.ell(c, size - 100, 360, 46, deep, 10);
    }
    for(let i = 0; i < 8; i++){
        const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
        if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
    }
};
export const fxPuff = (p, t)=>{
    for(let i = 0; i < 5; i++){
        const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
        p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
    }
};
export const fxStars = (p, t)=>{
    for(let i = 0; i < 4; i++){
        const a = t * Math.PI * 2 + i * Math.PI / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts = [];
        for(let k = 0; k < 10; k++){
            const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90);
            pts.push([
                x + r * Math.cos(b),
                y + r * Math.sin(b)
            ]);
        }
        p.poly(pts, "#ffd84a", 6);
    }
};
export const fxCreak = (p, t)=>{
    const j = 6 * Math.sin(t * 40);
    for (const a of [
        -30,
        0,
        30
    ]){
        const b = rad(a - 90);
        p.stroke([
            [
                150 + 70 * Math.cos(b) + j,
                230 + 70 * Math.sin(b)
            ],
            [
                150 + 100 * Math.cos(b) + 10 + j,
                230 + 100 * Math.sin(b)
            ],
            [
                150 + 130 * Math.cos(b) + j,
                230 + 130 * Math.sin(b)
            ]
        ], 10);
    }
};
export const fxRing = (p, t)=>{
    const g = p.g;
    for(let k = 0; k < 3; k++){
        const u = t - k * 0.22;
        if (u <= 0 || u >= 1) continue;
        g.beginPath();
        g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
        g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa";
        g.lineWidth = 9 * (1 - u) + 3;
        g.stroke();
    }
};
export const fxSign = (p)=>{
    const g = p.g, RED = "#d42f2f";
    p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
    p.poly(rrect(14, 14, 686, 506, 40), null, 14);
    p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
    g.beginPath();
    g.moveTo(112, 470);
    g.quadraticCurveTo(350, 300, 588, 470);
    g.strokeStyle = INK;
    g.lineWidth = 16;
    g.lineCap = "round";
    g.stroke();
    for (const x of [
        88,
        612
    ])p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
    for (const x of [
        150,
        278,
        406,
        534
    ]){
        p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);
        p.stroke([
            [
                x - 8,
                210
            ],
            [
                x + 34,
                262
            ],
            [
                x + 46,
                338
            ]
        ], 15, INK);
        p.stroke([
            [
                x + 6,
                210
            ],
            [
                x - 12,
                274
            ],
            [
                x - 36,
                336
            ]
        ], 15, INK);
        p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);
        p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
    }
    for (const [a, b] of [
        [
            [
                96,
                70
            ],
            [
                604,
                452
            ]
        ],
        [
            [
                604,
                70
            ],
            [
                96,
                452
            ]
        ]
    ]){
        p.stroke([
            a,
            b
        ], 58, "#ffffff");
        p.stroke([
            a,
            b
        ], 42, RED);
    }
};
export const fxCloud = (p, seed)=>{
    const blobs = [
        [
            150,
            190,
            80
        ],
        [
            250,
            150,
            105
        ],
        [
            360,
            160,
            95
        ],
        [
            450,
            195,
            70
        ],
        [
            300,
            210,
            90
        ]
    ];
    for (const [x, y, r] of blobs)p.ell(x + seed * 37 % 20 - 10, y, r, r * 0.8, "#ffffff", 0);
    p.ell(300, 235, 230, 40, "#ffffff", 0);
};
export const fxShadow = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 256);
    g.save();
    g.filter = "blur(9px)";
    const lg = g.createLinearGradient(0, 205, 0, 22);
    lg.addColorStop(0, mix(col, WHITE, 0.08));
    lg.addColorStop(0.55, mix(col, WHITE, 0.3));
    lg.addColorStop(1, mix(col, WHITE, 0.85));
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(40, 205);
    g.bezierCurveTo(36, 120, 46, 50, 64, 30);
    g.bezierCurveTo(82, 50, 92, 120, 88, 205);
    g.closePath();
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
};
export const fxContact = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, k] of [
        [
            0,
            0
        ],
        [
            0.32,
            0.02
        ],
        [
            0.5,
            0.22
        ],
        [
            0.66,
            0.58
        ],
        [
            0.82,
            0.88
        ],
        [
            1,
            1
        ]
    ])gr.addColorStop(r, mix(col, WHITE, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
};
export const fxPlank = (p)=>{
    p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
    p.line([
        [
            40,
            46
        ],
        [
            150,
            44
        ],
        [
            270,
            50
        ]
    ], "#7d5234", 4);
    p.line([
        [
            60,
            62
        ],
        [
            200,
            64
        ],
        [
            284,
            60
        ]
    ], "#7d5234", 4);
    p.dot(36, 54, 5, INK);
    p.dot(284, 54, 5, INK);
};
export const fxDrum = (p)=>{
    p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
    p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
    p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
    p.line([
        [
            52,
            88
        ],
        [
            82,
            172
        ],
        [
            112,
            88
        ],
        [
            142,
            172
        ],
        [
            172,
            88
        ],
        [
            202,
            172
        ]
    ], INK, 6);
    p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};
export const fxBlob = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, k] of [
        [
            0,
            0
        ],
        [
            0.5,
            0.04
        ],
        [
            0.64,
            0.18
        ],
        [
            0.76,
            0.42
        ],
        [
            0.87,
            0.72
        ],
        [
            0.95,
            0.92
        ],
        [
            1,
            1
        ]
    ])gr.addColorStop(r, mix(col, WHITE, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
};
FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };

// ---------------- Roman-era cast (our own designs), built on the Pen / blob / face helpers above ----------------
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";
export const OUTFITS = {
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },
};

/** galea: iron bowl, brass brow band, cheek guards, transverse red crest */
const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  // crest (behind the bowl top)
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  // bowl: upper head cap
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};
const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};
const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

/** front-facing Roman-era character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, nohelmet, light */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = O.spear ? "spear" : "hang", tilt = 0, headTilt = 0,
    bob = 0, nohelmet = false, light = rad(-120), web = false, step = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";
  p.rot = null;
  // ---- cape behind everything ----
  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }
  // ---- legs ----
  const dress = !!O.dress;
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    const sandal = O.helmet ? LEATHER : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, sandal);
    if (O.helmet) for (let k = 1; k <= 3; k++) p.stroke([[fx - 4 * u, fy - k * 0.07 * HH], [fx + 4 * u, fy - k * 0.07 * HH - 2 * u]], 2 * u, LEATHER);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(6), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(4), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // spear behind
  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  // skirt / pteruges below the torso
  if (!dress) {
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + 0.3 * HH], [tcx - 1.0 * T.a, torsoBot + 0.3 * HH]];
    p.gradFill(sk, O.tunic, mul(O.tunic, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.apron ? "#5a3b2a" : "#e2c27a", 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    }
  });
  p.inkRing(tp, ow, thick);
  if (O.armor) for (const s of [-1, 1]) { // shoulder plates
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  if (O.moss) {/* reserved */}
  for (const a of arms) if (a.front) drawArm(a);
  // shield in front, held by the left hand
  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, "#c0302c", "#7d1d22", light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);
  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.helmet && nohelmet) { // bald old head with white side tufts
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }
  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, helmet, skin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.beard) { // re-draw the mouth over the beard for open mouths
    if (expr === "shock" || expr === "snore") p.ell(cx + 8 * u * facing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }
  p.rot = null;
  if (arms.some((a) => a.swirl)) { // cuckoo swirl next to the temple
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

/** loose helmet prop card (lifted off the old soldier) */
export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  // dark inside visible from below
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

/** ZZZ for the sleeping guard */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** falling leaf */
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };
// ======================================================================================
// rig1.js — NATIVE-ARM 3D PUPPET for the 2D cards: math, body dimensions, IK, pose solver.
// Concatenated after toonbase.js + roman.js (setup.sh: cat toonbase.js roman.js rig1.js rig2.js rig3.js > toon.js),
// so it shares their module scope (rad, clamp, mix, mul, blobPts, headBlob, Pen ...). Names here are prefixed to avoid clashes.
//
// WHY: a card is a flat billboard, so its drawn arms used to be canvas strokes that could not reach anything in the 3D world,
// and people bolted fat 3D "tube arms" onto the head to fake reaching. Here every card character owns a real skeleton
// in METRES (1.75 m tall, upper arm 0.30, forearm 0.26): arms are solved with two-bone IK to any 3D target, legs follow gaits
// or sit on real chairs, and the result is projected onto the card and drawn in depth order. Arms NEVER stretch.
//
// Char-local axes: [r, y, f] = right, up, forward (metres). 'R' side = +r, 'L' side = -r.
// ======================================================================================
export const PXM = 1000 / 2.25;                 // design px per metre (card: 600x1000 design px = 1.35 m x 2.25 m)
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const rotR = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };   // pitch about r (+ = lean forward)
const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };   // yaw about up (+ = turn right)
const rotF = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; };   // roll about forward (+ = lean right)
const trunkRot = (v, t) => rotY(rotR(rotF(v, t.roll || 0), t.pitch || 0), t.yaw || 0);
const SIDE = { L: -1, R: 1 };

/** Body dimensions in metres. Matches the card art: 1.75 m tall, 0.50 m head, hip joint 0.76 m, shoulders 0.43 m above the hip. */
export const BODY = {
  adult: { ankle: 0.04, thigh: 0.36, shin: 0.36, hipW: 0.085, torso: 0.43, chin: 0.49, shW: 0.17, headH: 0.50, U: 0.30, F: 0.26, hand: 0.09, tHalf: 0.20, tDepth: 0.13, legW: 0.05, armW: 0.046 },
};
BODY.stout = { ...BODY.adult, shW: 0.20, tHalf: 0.235, tDepth: 0.16, hipW: 0.10, armW: 0.05 };
BODY.slim = { ...BODY.adult, shW: 0.16, tHalf: 0.185, tDepth: 0.12 };
BODY.kid = { ankle: 0.03, thigh: 0.26, shin: 0.26, hipW: 0.065, torso: 0.33, chin: 0.38, shW: 0.13, headH: 0.46, U: 0.22, F: 0.19, hand: 0.07, tHalf: 0.16, tDepth: 0.11, legW: 0.042, armW: 0.04 };

/** Two-bone IK in 3D. Bone lengths are CONSTANTS: the target is clamped to 0.97 of full extension, never stretched.
 *  pole = direction the middle joint (elbow / knee) is pushed toward. Returns the middle joint, the end joint and the reach ratio. */
export const ik2 = (S, T, l1, l2, pole, maxK = 0.97) => {
  const d = V.sub(T, S), L = V.len(d) || 1e-6;
  const maxR = maxK * (l1 + l2), minR = Math.abs(l1 - l2) + 0.10 * (l1 + l2);
  const r = clamp(L, minR, maxR), dir = V.mul(d, 1 / L);
  const cosA = clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1), ang = Math.acos(cosA);
  let pv = V.sub(pole, V.mul(dir, V.dot(pole, dir)));
  if (V.len(pv) < 1e-4) pv = V.sub([0, -1, 0], V.mul(dir, dir[1] * -1));
  pv = V.norm(pv);
  const mid = V.add(S, V.add(V.mul(dir, l1 * Math.cos(ang)), V.mul(pv, l1 * Math.sin(ang))));
  const end = V.add(S, V.mul(dir, r));
  return { mid, end, reach: L / (l1 + l2), clamped: L > maxR, gap: Math.max(0, L - maxR) };
};

/** FK arm for rest / swing: pitch (fwd +), abd (out +), elbow flex (fwd/up +), all radians. */
const fkArm = (S, side, U, F, pitch, abd, elbow) => {
  const dirOf = (p, a) => V.norm([side * Math.sin(a), -Math.cos(a) * Math.cos(p), Math.sin(p) * Math.cos(a)]);
  const d1 = dirOf(pitch, abd), d2 = dirOf(pitch + elbow, abd * 0.6);
  const mid = V.add(S, V.mul(d1, U)), end = V.add(mid, V.mul(d2, F));
  return { mid, end, reach: V.len(V.sub(end, S)) / (U + F), clamped: false, gap: 0, fk: true };
};

/** Default pose container. hip = pelvis joint relative to the ground point under the character. */
export const newPose = (B = BODY.adult) => ({
  hip: [0, B.ankle + B.thigh + B.shin, 0],
  trunk: { pitch: 0.02, roll: 0, yaw: 0 }, head: { yaw: 0, pitch: 0, roll: 0 },
  feet: { L: { p: [-B.hipW - 0.03, B.ankle, 0.02], pitch: 0, yaw: -0.08 }, R: { p: [B.hipW + 0.03, B.ankle, 0.02], pitch: 0, yaw: 0.08 } },
  arms: { L: { k: 'fk', pitch: 0.06, abd: 0.12, elbow: 0.2 }, R: { k: 'fk', pitch: 0.06, abd: 0.12, elbow: 0.2 } },
  pelvis: { yaw: 0, roll: 0 },
});

const defaultPole = (side, S, T) => { const up = clamp((T[1] - S[1]) / 0.5, 0, 1); return V.norm([side * (0.35 + 0.5 * up), -1 + 1.0 * up, -0.28]); };

/** Solve every joint in char-local metres from a pose. Includes the reach assist: if an IK target is too far for the arm the
 *  trunk leans (pitch + yaw, up to maxLean) BEFORE the arm is allowed to run out; whatever is still out of reach is reported
 *  in J.gap (metres) so the story can step, stand, slide the object or move it closer. */
export const solveJoints = (C, pose, maxLean = 0.5) => {
  const B = C.B, P = pose.hip;
  const pel = pose.pelvis || { yaw: 0, roll: 0 };
  const tr = { pitch: pose.trunk.pitch, roll: pose.trunk.roll, yaw: pose.trunk.yaw };
  const J = { hip: P, B };
  const armTargets = {};
  for (const s of ['L', 'R']) { const a = pose.arms[s]; if (a && a.k === 'ik') armTargets[s] = a.tf ? null : a.to; }
  const frame = (v, t) => V.add(P, trunkRot(v, t));
  let assisted = 0;
  const solveArms = (t) => {
    const out = {}, shoulders = { L: frame([-B.shW, B.torso, 0], t), R: frame([B.shW, B.torso, 0], t) };
    for (const s of ['L', 'R']) {
      const a = pose.arms[s] || { k: 'fk', pitch: 0.06, abd: 0.12, elbow: 0.2 }, S = shoulders[s], sd = SIDE[s];
      if (a.k === 'fk') { out[s] = fkArm(S, sd, B.U, B.F, a.pitch || 0, a.abd ?? 0.12, a.elbow ?? 0.2); out[s].S = S; out[s].T = out[s].end; out[s].assist = false; continue; }
      const T = a.tf ? frame(a.tf, t) : a.to;               // 'tf' follows the trunk lean, 'to' is char-local absolute
      const r = ik2(S, T, B.U, B.F, a.pole ? V.norm(a.pole) : defaultPole(sd, S, T));
      out[s] = { ...r, S, T, assist: a.assist !== false && !a.tf };
    }
    return out;
  };
  let arms = solveArms(tr);
  // reach assist: lean toward the farthest out-of-comfort target (never stretch)
  for (let it = 0; it < 10; it++) {
    let worst = null;
    for (const s of ['L', 'R']) if (arms[s].assist && arms[s].reach > 0.9 && (!worst || arms[s].reach > worst.reach)) worst = { ...arms[s], s };
    if (!worst || Math.abs(tr.pitch) >= maxLean) break;
    const toT = V.sub(worst.T, P), fwd = toT[2], lat = toT[0];
    tr.pitch = clamp(tr.pitch + 0.045 * Math.sign(fwd || 1), -maxLean, maxLean);
    tr.yaw = clamp(tr.yaw + 0.03 * Math.sign(lat - (worst.S[0] - P[0])) * (Math.abs(lat) > 0.12 ? 1 : 0), -0.6, 0.6);
    arms = solveArms(tr); assisted++;
  }
  J.trunk = tr; J.assisted = assisted;
  J.sh = { L: arms.L.S, R: arms.R.S };
  J.el = { L: arms.L.mid, R: arms.R.mid }; J.wr = { L: arms.L.end, R: arms.R.end };
  J.fk = { L: !!arms.L.fk, R: !!arms.R.fk };
  J.reach = { L: arms.L.reach, R: arms.R.reach }; J.gap = { L: arms.L.gap, R: arms.R.gap }; J.clamped = { L: arms.L.clamped, R: arms.R.clamped };
  J.hd = {}; J.hdir = {};
  for (const s of ['L', 'R']) {
    const a = pose.arms[s] || {}, fd = V.norm(V.sub(arms[s].end, arms[s].mid));
    const hdir = a.hdir ? V.norm(trunkRot(a.hdir, tr)) : fd;
    J.hdir[s] = hdir; J.hd[s] = V.add(arms[s].end, V.mul(hdir, B.hand * 0.55));
  }
  // spine / head
  J.pelvisTop = frame([0, -0.06, 0], tr); J.neck = frame([0, B.torso, 0], tr); J.chin = frame([0, B.chin, 0], tr);
  const hr = { pitch: (tr.pitch) + (pose.head.pitch || 0), roll: (tr.roll) + (pose.head.roll || 0), yaw: (tr.yaw) + (pose.head.yaw || 0) };
  const hUp = V.add([0, 0, 0], trunkRot([0, 1, 0], hr)), hFwd = trunkRot([0, 0, 1], hr);
  J.headC = V.add(J.chin, V.mul(hUp, B.headH / 2)); J.headUp = hUp; J.headFwd = hFwd;
  J.torsoFwd = trunkRot([0, 0, 1], tr);
  // legs (attach at the pelvis; pelvis yaw/roll tilt the hip line)
  const pr = { pitch: 0, roll: pel.roll || 0, yaw: pel.yaw || 0 };
  J.hp = {}; J.kn = {}; J.an = {}; J.heel = {}; J.toe = {};
  for (const s of ['L', 'R']) {
    const sd = SIDE[s], H = V.add(P, trunkRot([sd * B.hipW, 0, 0], pr)), F = pose.feet[s];
    const r = ik2(H, F.p, B.thigh, B.shin, V.norm([sd * 0.12, 0.05, 1]), 0.995);
    J.hp[s] = H; J.kn[s] = r.mid; J.an[s] = r.end;
    const fy = (F.yaw || 0) + (pel.yaw || 0), fp = F.pitch || 0;
    const rel = (v) => V.add(r.end, rotY(rotR(v, -fp), fy));
    J.heel[s] = rel([0, -B.ankle, -0.06]); J.toe[s] = rel([0, -B.ankle, 0.17]);
  }
  return J;
};

/** world <-> char-local */
export const charAxes = (heading) => ({ F: [Math.sin(heading), 0, Math.cos(heading)], Rt: [-Math.cos(heading), 0, Math.sin(heading)] });
export const toWorld = (root, heading, loc) => { const { F, Rt } = charAxes(heading); return [root[0] + Rt[0] * loc[0] + F[0] * loc[2], root[1] + loc[1], root[2] + Rt[2] * loc[0] + F[2] * loc[2]]; };
export const toLocal = (root, heading, w) => { const { F, Rt } = charAxes(heading), d = [w[0] - root[0], w[1] - root[1], w[2] - root[2]]; return [d[0] * Rt[0] + d[2] * Rt[2], d[1], d[0] * F[0] + d[2] * F[2]]; };
/** card frame: the card is a vertical billboard facing the camera. Projects world points to design px + depth (m, + = toward camera). */
export const cardFrame = (pos, cam, s = 1) => {
  const dx = cam[0] - pos[0], dz = cam[2] - pos[2], d = Math.hypot(dx, dz) || 1, n = [dx / d, 0, dz / d], cx = [n[2], 0, -n[0]];
  return { pos, n, cx, s, project: (P) => { const rel = V.sub(P, pos); return { x: 300 + V.dot(rel, cx) * PXM / s, y: 975 - rel[1] * PXM / s, d: V.dot(rel, n) / s }; } };
};
export const unprojectCard = (fr, x, y, d = 0) => V.add(fr.pos, V.add(V.add(V.mul(fr.cx, (x - 300) * fr.s / PXM), [0, (975 - y) * fr.s / PXM, 0]), V.mul(fr.n, d * fr.s)));
// ======================================================================================
// rig2.js — outfits (modern cast), pose generators (stand / sit / gaits), arm presets, figure assembler.
// ======================================================================================
const SK = ["#f6cfa6", "#eab890", "#d49a6c", "#b27650", "#80502f"];
/** Modern cast. kind drives torso details in rig3. hat: hair | cap | helmet | hardhat | beret | none. */
export const OUT = {
  suit:      { kind: "suit", jacket: "#2e4a6e", pants: "#272c37", boots: "#17171a", shirt: "#eef0f2", tie: "#a4262c", hat: "hair", hair: "#1a1511", sleeves: "long" },
  suit_p:    { kind: "suit", jacket: "#4b3280", pants: "#2a2a36", boots: "#17171a", shirt: "#e9e6f2", tie: "#d8b230", hat: "hair", hair: "#16120f", sleeves: "long" },
  casual:    { kind: "tee", jacket: "#d96a3b", pants: "#3a4a68", boots: "#e8e8e8", hat: "hair", hair: "#3a2416", sleeves: "short" },
  hoodie:    { kind: "hoodie", jacket: "#5d7f6a", pants: "#2d3340", boots: "#f0f0f0", hat: "cap", cap: "#222831", hair: "#1c1c1c", sleeves: "long" },
  dress:     { kind: "dress", jacket: "#b83a5a", pants: "#b83a5a", boots: "#2a2024", hat: "hair", hair: "#5a2e1a", sleeves: "short", skirt: true },
  elder:     { kind: "cardigan", jacket: "#7a6a58", pants: "#4a463f", boots: "#2b2622", shirt: "#e8e0d0", hat: "hair", hair: "#cfcfcf", sleeves: "long" },
  worker:    { kind: "vest", jacket: "#e8872a", pants: "#3c4352", boots: "#4a3a2a", shirt: "#8fa6b8", hat: "hardhat", cap: "#f2c230", hair: "#2a1d14", sleeves: "long" },
  police:    { kind: "uniform", jacket: "#243a5e", pants: "#1d2638", boots: "#101216", shirt: "#8ea4c4", hat: "cap", cap: "#1c2a46", hair: "#222", sleeves: "long" },
  doctor:    { kind: "coat", jacket: "#f1f3f4", pants: "#4d6e8a", boots: "#d8d8d8", hat: "hair", hair: "#2a2018", sleeves: "long" },
  soldier:   { kind: "combat", jacket: "#5d6a48", pants: "#566240", boots: "#2c2a22", vest: "#3f4a31", hat: "helmet", cap: "#4d5a3a", hair: "#2b2118", sleeves: "long" },
  soldier_d: { kind: "combat", jacket: "#b8a272", pants: "#aa9666", boots: "#5a4a32", vest: "#8f7d55", hat: "helmet", cap: "#a89464", hair: "#2b2118", sleeves: "long" },
  soldier_w: { kind: "combat", jacket: "#e6e8ea", pants: "#d5d8dc", boots: "#6b7078", vest: "#aab0b8", hat: "helmet", cap: "#cfd4d9", hair: "#2b2118", sleeves: "long" },
  officer:   { kind: "uniform", jacket: "#4a5238", pants: "#3a4030", boots: "#17140f", shirt: "#cfc9a8", hat: "beret", cap: "#8a1f2b", hair: "#201810", sleeves: "long" },
  rebel:     { kind: "tee", jacket: "#6b4f3a", pants: "#4a4a3a", boots: "#2a2418", hat: "beret", cap: "#2a2a2a", hair: "#1a1410", sleeves: "short" },
};
export const CROWD_MIX = ["suit", "casual", "hoodie", "dress", "elder", "worker", "casual", "suit_p"];
export const makeChar = (outfit = "suit", seed = 1, build = "adult", over = {}) => {
  const o = { ...(typeof outfit === "string" ? OUT[outfit] : outfit), ...over };
  if (!o.skin) o.skin = SK[Math.abs(Math.floor(seed * 7.13)) % SK.length];
  const H = headBlob(seed, 118, 0);
  return { o, seed, build, B: BODY[build] || BODY.adult, H, W: 2 * H.a, HH: 2 * H.b, u: (2 * H.a) / 100 };
};

// ---------------------------------------------------------------- pose generators
const sm = (t) => t * t * (3 - 2 * t);
export const SIT_STYLES = {                                     // trunk pitch (fwd +), head pitch, ankle forward distance from the hip
  upright:  { pitch: 0.05, head: 0.0, feet: 0.40, spread: 0.03 },
  lean_fwd: { pitch: 0.34, head: -0.18, feet: 0.34, spread: 0.03 },      // elbows on the table
  relaxed:  { pitch: -0.14, head: 0.05, feet: 0.46, spread: 0.07 },      // leaning back
  slouch:   { pitch: -0.10, head: 0.26, feet: 0.52, spread: 0.08 },
  perched:  { pitch: 0.14, head: -0.04, feet: 0.22, spread: 0.02 },      // nervous, on the edge, feet tucked
  tense:    { pitch: 0.20, head: -0.08, feet: 0.30, spread: 0.02 },
};
export const poseStand = (C, o = {}) => {
  const B = C.B, P = newPose(B), t = o.t || 0, sd = o.seed ?? C.seed, w = o.weight ?? 0.5;
  const sway = Math.sin(t * 1.3 + sd) * 0.012, br = Math.sin(t * 2.3 + sd * 2) * 0.004;
  P.hip[0] = sway + (w - 0.5) * 0.05; P.hip[1] += br - (Math.abs(w - 0.5) * 0.02);
  P.trunk.roll = -sway * 2.2 + (w - 0.5) * 0.06; P.trunk.pitch = 0.02 + (o.lean || 0);
  P.head.yaw = Math.sin(t * 0.7 + sd) * 0.05; P.head.pitch = Math.sin(t * 0.9 + sd * 3) * 0.02;
  P.feet.L.p[0] -= (w - 0.5) * 0.04; P.feet.R.p[0] += (0.5 - w) * 0.04; P.feet.R.p[2] += Math.max(0, w - 0.5) * 0.12; P.feet.L.p[2] += Math.max(0, 0.5 - w) * 0.12;
  return P;
};
/** Sit ON a chair: pelvis on the seat plane, thighs forward, shins down, feet flat. Heading must point at the table (see rig_seat in worlds). */
export const poseSit = (C, o = {}) => {
  const B = C.B, P = newPose(B), t = o.t || 0, sd = o.seed ?? C.seed, st = SIT_STYLES[o.style || "upright"], seatH = o.seatH ?? 0.42;
  P.hip = [Math.sin(t * 0.4 + sd) * 0.006, seatH + 0.065 + Math.sin(t * 2.1 + sd) * 0.003, o.back ?? -0.03];
  P.trunk.pitch = st.pitch + (o.lean || 0) + Math.sin(t * 0.6 + sd) * 0.012; P.trunk.roll = Math.sin(t * 0.5 + sd * 1.7) * 0.02;
  P.head.pitch = st.head; P.head.yaw = Math.sin(t * 0.6 + sd) * 0.04;
  const fx = P.hip[2] + st.feet;
  P.feet.L = { p: [-B.hipW - st.spread, B.ankle, fx], pitch: 0, yaw: -0.1 }; P.feet.R = { p: [B.hipW + st.spread, B.ankle, fx], pitch: 0, yaw: 0.1 };
  if (o.crossed) { P.feet.R = { p: [-B.hipW + 0.04, B.ankle + 0.1, fx + 0.14], pitch: 0.2, yaw: -0.15 }; }
  if (o.tucked) { P.feet.L.p[2] = P.hip[2] + 0.12; P.feet.R.p[2] = P.hip[2] + 0.12; }
  P.arms.L = { k: "ik", to: [-0.13, seatH + 0.17, 0.2], assist: false, grip: "relaxed", palm: "down" };
  P.arms.R = { k: "ik", to: [0.13, seatH + 0.17, 0.2], assist: false, grip: "relaxed", palm: "down" };
  return P;
};

/** Gaits. step = step length (m); ds = stance fraction; lift = foot lift; armAmp = shoulder swing (rad); elbow = base elbow flex (rad). */
export const GAIT = {
  stroll: { step: 0.46, ds: 0.64, lift: 0.07, armAmp: 0.26, elbow: 0.18, lean: 0.02, yaw: 0.07 },
  walk:   { step: 0.58, ds: 0.62, lift: 0.09, armAmp: 0.40, elbow: 0.26, lean: 0.04, yaw: 0.10 },
  brisk:  { step: 0.70, ds: 0.58, lift: 0.12, armAmp: 0.55, elbow: 0.50, lean: 0.09, yaw: 0.13 },
  march:  { step: 0.62, ds: 0.60, lift: 0.14, armAmp: 0.52, elbow: 0.10, lean: 0.00, yaw: 0.05, stiff: true },
  jog:    { step: 0.85, ds: 0.45, lift: 0.14, armAmp: 0.65, elbow: 1.15, lean: 0.16, yaw: 0.18 },
  run:    { step: 1.00, ds: 0.38, lift: 0.19, armAmp: 0.80, elbow: 1.40, lean: 0.26, yaw: 0.22 },
  sprint: { step: 1.30, ds: 0.32, lift: 0.23, armAmp: 0.95, elbow: 1.55, lean: 0.40, yaw: 0.26 },
  crouch: { step: 0.42, ds: 0.66, lift: 0.06, armAmp: 0.10, elbow: 0.50, lean: 0.46, yaw: 0.05, drop: 0.20 },
  tired:  { step: 0.36, ds: 0.70, lift: 0.035, armAmp: 0.10, elbow: 0.12, lean: 0.12, yaw: 0.03 },
};
export const MOOD = {                                           // multipliers on a gait: cadence is the caller's, these shape the pose
  neutral:   { step: 1, arm: 1, lift: 1, lean: 0, head: 0, bob: 1 },
  confident: { step: 1.08, arm: 1.2, lift: 1.05, lean: -0.02, head: -0.04, bob: 1 },
  scared:    { step: 0.8, arm: 0.5, lift: 0.9, lean: 0.06, head: 0.0, bob: 0.8 },
  sad:       { step: 0.78, arm: 0.4, lift: 0.5, lean: 0.14, head: 0.32, bob: 0.6 },
  angry:     { step: 1.0, arm: 0.7, lift: 1.1, lean: 0.08, head: 0.12, bob: 1.15 },
  excited:   { step: 1.0, arm: 1.3, lift: 1.3, lean: -0.02, head: -0.05, bob: 1.5 },
  sneak:     { step: 0.6, arm: 0.3, lift: 1.0, lean: 0.18, head: 0.05, bob: 0.5 },
};
/** phase: 0..1 per full stride (two steps); left foot strikes at phase 0, right at 0.5. Planted feet hold when root speed = step / (0.5 * strideTime). */
export const poseGait = (C, o = {}) => {
  const B = C.B, g = GAIT[o.gait || "walk"], md = MOOD[o.mood || "neutral"], ph = (((o.phase ?? 0) % 1) + 1) % 1;
  const P = newPose(B), step = g.step * (o.stepMul ?? 1) * md.step, ds = g.ds, D = 2 * ds * step;
  const Lm = (B.thigh + B.shin) * 0.985, drop = g.drop || 0;
  const foot = (c) => {                                          // c = cycle position of this foot
    let x, y = B.ankle, pitch = 0, st;
    if (c < ds) { st = true; x = D / 2 - D * (c / ds); const k = c / ds; pitch = k < 0.18 ? 0.28 * (1 - k / 0.18) : (k > 0.78 ? -0.55 * ((k - 0.78) / 0.22) : 0); }
    else { st = false; const s = (c - ds) / (1 - ds), e = sm(s); x = -D / 2 + D * e; y = B.ankle + g.lift * md.lift * Math.pow(Math.sin(Math.PI * s), 0.85); pitch = s < 0.3 ? -0.55 * (1 - s / 0.3) : (s > 0.75 ? 0.3 * ((s - 0.75) / 0.25) : 0); }
    return { x, y, pitch, st };
  };
  const fl = foot(ph), fr = foot((ph + 0.5) % 1);
  const lat = g.stiff ? B.hipW + 0.04 : B.hipW + (o.gait === "run" || o.gait === "sprint" ? 0.025 : 0.04);
  P.feet.L = { p: [-lat, fl.y, fl.x], pitch: fl.pitch, yaw: -0.08 }; P.feet.R = { p: [lat, fr.y, fr.x], pitch: fr.pitch, yaw: 0.08 };
  const hBase = B.ankle + Math.sqrt(Lm * Lm - (D / 2) * (D / 2));
  let h;
  if (fl.st || fr.st) { const xs = Math.min(fl.st ? Math.abs(fl.x) : 9, fr.st ? Math.abs(fr.x) : 9); h = B.ankle + Math.sqrt(Math.max(0.05, Lm * Lm - xs * xs)); h = hBase + (h - hBase) * md.bob; }
  else { const pm = ph % 0.5, tf = (pm - ds) / (0.5 - ds); h = hBase + 0.07 * Math.sin(Math.PI * clamp(tf, 0, 1)) * md.bob; }
  P.hip = [Math.sin(2 * Math.PI * ph) * 0.014, h - drop, 0];
  P.trunk.pitch = g.lean + md.lean + (o.lean || 0); P.trunk.yaw = -g.yaw * Math.cos(2 * Math.PI * ph); P.trunk.roll = Math.sin(2 * Math.PI * ph) * 0.03;
  P.pelvis = { yaw: g.yaw * 0.55 * Math.cos(2 * Math.PI * ph), roll: -Math.sin(2 * Math.PI * ph) * 0.04 };
  P.head.pitch = -P.trunk.pitch * 0.8 + md.head; P.head.yaw = -P.trunk.yaw * 0.7;
  // arms swing contra-laterally: right arm forward when the left foot strikes
  const A = g.armAmp * md.arm * (o.armMul ?? 1), c = Math.cos(2 * Math.PI * ph);
  const run = (o.gait === "run" || o.gait === "sprint" || o.gait === "jog");
  const armFor = (sd, sign) => { const sw = sign * c, front = Math.max(0, sw); return { k: "fk", pitch: A * sw + (run ? 0.15 : 0.03), abd: run ? 0.10 : 0.10, elbow: g.elbow + (run ? 0.25 * sw : 0.35 * front), grip: run ? "fist" : "relaxed" }; };
  P.arms.R = armFor("R", 1); P.arms.L = armFor("L", -1);
  P.stride = { D, step, ph };
  return P;
};

// ---------------------------------------------------------------- arm presets (torso frame 'tf': origin = pelvis, follows the trunk; shoulders at (+-0.17, 0.43, 0))
const SH = (s) => [s * 0.17, 0.43, 0];
const ptDir = (s, d, len = 0.54) => { const n = V.norm(d); return V.add(SH(s), V.mul(n, len)); };
export const ARM = {
  rest:     (s) => ({ k: "fk", pitch: 0.06, abd: 0.12, elbow: 0.2, grip: "relaxed" }),
  hips:     (s) => ({ k: "ik", tf: [s * 0.25, 0.17, 0.04], pole: [s, -0.15, -0.5], grip: "fist", palm: "in" }),
  crossed:  (s) => ({ k: "ik", tf: [-s * 0.10, 0.31, 0.17], pole: [s * 0.1, -1, 0], grip: "relaxed", palm: "in" }),
  chin:     (s) => ({ k: "ik", tf: [s * 0.045, 0.52, 0.19], pole: [s * 0.4, -1, -0.2], grip: "relaxed", palm: "in" }),
  cheek:    (s) => ({ k: "ik", tf: [s * 0.15, 0.62, 0.17], pole: [s * 0.8, -1, -0.2], grip: "relaxed", palm: "in" }),
  headScratch: (s) => ({ k: "ik", tf: [s * 0.13, 0.86, 0.06], pole: [s, -0.3, -0.3], grip: "relaxed", palm: "in" }),
  forehead: (s) => ({ k: "ik", tf: [s * 0.04, 0.84, 0.2], pole: [s * 0.6, -0.5, -0.3], grip: "flat", palm: "in" }),
  mouth:    (s) => ({ k: "ik", tf: [s * 0.04, 0.55, 0.22], pole: [s * 0.5, -1, -0.2], grip: "relaxed", palm: "in" }),
  cup:      (s) => ({ k: "ik", tf: [s * 0.08, 0.56, 0.2], pole: [s, -0.35, -0.2], grip: "open", palm: "in" }),      // cup hands at the mouth (yell)
  up:       (s) => ({ k: "ik", tf: [s * 0.26, 0.9, 0.06], pole: [s, -0.25, -0.1], grip: "open", palm: "front" }),   // hands up / surrender
  cheer:    (s) => ({ k: "ik", tf: [s * 0.2, 1.0, 0.12], pole: [s, -0.3, -0.1], grip: "fist", palm: "in" }),
  wave:     (s, ctx) => ({ k: "ik", tf: [s * 0.3 + Math.sin((ctx.t || 0) * 9) * 0.07, 0.8, 0.1], pole: [s, -0.8, -0.1], grip: "open", palm: "front" }),
  salute:   (s) => ({ k: "ik", tf: [s * 0.09, 0.84, 0.26], pole: [s, -0.6, -0.1], grip: "flat", palm: "down" }),
  phone:    (s) => ({ k: "ik", tf: [s * 0.2, 0.72, 0.07], pole: [s * 0.6, -1, -0.2], grip: "wrap", palm: "in" }),
  clap:     (s, ctx) => ({ k: "ik", tf: [s * (0.03 + 0.05 * Math.max(0, Math.sin((ctx.t || 0) * 12))), 0.4, 0.3], pole: [s, -0.6, 0], grip: "flat", palm: "in" }),
  shrug:    (s) => ({ k: "ik", tf: [s * 0.36, 0.32, 0.2], pole: [s, -0.4, -0.2], grip: "open", palm: "up" }),
  boxCarry: (s) => ({ k: "ik", tf: [s * 0.2, 0.28, 0.35], pole: [s, -1, -0.2], grip: "flat", palm: "in" }),
  strap:    (s) => ({ k: "ik", tf: [s * 0.17, 0.38, 0.09], pole: [s, -0.6, -0.3], grip: "wrap", palm: "in" }),
  pocket:   (s) => ({ k: "ik", tf: [s * 0.2, 0.14, 0.12], pole: [s, -0.3, -0.5], grip: "fist", palm: "in" }),
  swing:    (s, ctx) => ({ k: "fk", pitch: (ctx.swing || 0) * s, abd: 0.1, elbow: 0.25, grip: "relaxed", keep: true }),
  point:    (s, ctx) => ({ k: "ik", tf: ptDir(s, ctx.dir || [0, 0, 1]), pole: [s, -1, -0.2], grip: "point", palm: "in", hdir: ctx.dir }),
  // ---- carried weapons / objects (two hands define the object's axis; rig3 draws the 2D object from the grip points)
  rifle_low:   (s) => s > 0 ? { k: "ik", tf: [0.15, 0.28, 0.22], pole: [1, -0.6, -0.4], grip: "wrap", palm: "in" } : { k: "ik", tf: [-0.03, 0.23, 0.46], pole: [-1, -0.7, 0], grip: "wrap", palm: "up" },
  rifle_port:  (s) => s > 0 ? { k: "ik", tf: [0.10, 0.30, 0.17], pole: [1, -0.7, -0.3], grip: "wrap", palm: "in" } : { k: "ik", tf: [-0.12, 0.41, 0.40], pole: [-1, -0.5, 0], grip: "wrap", palm: "up" },
  rifle_aim:   (s) => s > 0 ? { k: "ik", tf: [0.14, 0.44, 0.20], pole: [1, -0.9, -0.2], grip: "wrap", palm: "in" } : { k: "ik", tf: [0.02, 0.46, 0.52], pole: [-0.5, -1, 0], grip: "wrap", palm: "up" },
  rifle_slung: (s) => s > 0 ? { k: "ik", tf: [0.17, 0.30, 0.13], pole: [1, -1, -0.2], grip: "wrap", palm: "in" } : ARM.swing(s, { swing: 0 }),
  rifle_shoulder: (s) => s > 0 ? { k: "ik", tf: [0.23, 0.46, 0.17], pole: [1, -0.5, -0.3], grip: "wrap", palm: "in" } : ARM.swing(s, { swing: 0 }),
  rifle_back:  (s) => ARM.rest(s),
  pistol_aim:  (s) => s > 0 ? { k: "ik", tf: [0.07, 0.50, 0.50], pole: [1, -1, 0], grip: "wrap", palm: "in", hdir: [0, 0.05, 1] } : { k: "ik", tf: [-0.03, 0.46, 0.46], pole: [-1, -1, 0], grip: "wrap", palm: "in", hdir: [0, 0.05, 1] },
  pistol_low:  (s) => s > 0 ? { k: "ik", tf: [0.17, 0.25, 0.22], pole: [1, -0.8, -0.2], grip: "wrap", palm: "in", hdir: [0, -0.2, 1] } : ARM.rest(s),
  sword_ready: (s) => s > 0 ? { k: "ik", tf: [0.27, 0.40, 0.24], pole: [1, -1, -0.2], grip: "wrap", palm: "in", hdir: [0, 0.4, 1] } : ARM.rest(s),
  sword_raised:(s) => s > 0 ? { k: "ik", tf: [0.22, 0.95, 0.14], pole: [1, -0.2, 0], grip: "wrap", palm: "in", hdir: [0, 1, 0.3] } : ARM.up(s),
  spear_carry: (s) => s > 0 ? { k: "ik", tf: [0.25, 0.46, 0.16], pole: [1, -1, -0.2], grip: "wrap", palm: "in", hdir: [0, 1, 0] } : ARM.swing(s, { swing: 0 }),
  shield_hold: (s) => s < 0 ? { k: "ik", tf: [-0.26, 0.38, 0.24], pole: [-1, -1, -0.1], grip: "wrap", palm: "in", hdir: [0, 0.2, 1] } : ARM.swing(s, { swing: 0 }),
  flag_hold:   (s) => s > 0 ? { k: "ik", tf: [0.24, 0.50, 0.16], pole: [1, -1, -0.2], grip: "wrap", palm: "in", hdir: [0, 1, 0] } : ARM.rest(s),
  bag_hand:    (s) => ({ k: "fk", pitch: 0.02, abd: 0.08, elbow: 0.08, grip: "wrap" }),
  bag_shoulder:(s) => s > 0 ? { k: "ik", tf: [0.2, 0.55, 0.06], pole: [1, -1, -0.5], grip: "wrap", palm: "in" } : ARM.swing(s, { swing: 0 }),
  holdCup:     (s) => ({ k: "ik", tf: [s * 0.19, 0.24, 0.28], pole: [s, -1, -0.2], grip: "wrap", palm: "in", holdSteady: true }),
  holdPhone:   (s) => ({ k: "ik", tf: [s * 0.14, 0.34, 0.30], pole: [s, -1, -0.2], grip: "pinch", palm: "up", holdSteady: true }),
  holdTray:    (s) => ({ k: "ik", tf: [s * 0.18, 0.26, 0.32], pole: [s, -1, -0.2], grip: "flat", palm: "up", holdSteady: true }),
  pushFlat:    (s) => ({ k: "ik", tf: [s * 0.18, 0.38, 0.42], pole: [s, -0.6, -0.2], grip: "flat", palm: "front" }),
  pullWrap:    (s) => ({ k: "ik", tf: [s * 0.16, 0.34, 0.30], pole: [s, -0.8, -0.3], grip: "wrap", palm: "in" }),
};
/** Carried objects. Each lists the arm preset for the hand(s) that hold it; S.carry may be one key or an array (e.g. ['sword','shield']). */
export const CARRY = {
  rifle_low: { L: "rifle_low", R: "rifle_low", draw: "rifle" }, rifle_port: { L: "rifle_port", R: "rifle_port", draw: "rifle" },
  rifle_aim: { L: "rifle_aim", R: "rifle_aim", draw: "rifle" }, rifle_slung: { R: "rifle_slung", draw: "rifle_slung" },
  rifle_shoulder: { R: "rifle_shoulder", draw: "rifle_shoulder" },
  pistol_aim: { L: "pistol_aim", R: "pistol_aim", draw: "pistol" }, pistol_low: { R: "pistol_low", draw: "pistol" },
  sword: { R: "sword_ready", draw: "sword" }, sword_raised: { R: "sword_raised", draw: "sword" },
  spear: { R: "spear_carry", draw: "spear" }, shield: { L: "shield_hold", draw: "shield" },
  flag: { R: "flag_hold", draw: "flag" }, backpack: { L: "strap", R: "strap", draw: "backpack" },
  briefcase: { R: "bag_hand", draw: "briefcase" }, bag_shoulder: { R: "bag_shoulder", draw: "bag" },
  box: { L: "boxCarry", R: "boxCarry", draw: "box" },
};

// ---------------------------------------------------------------- figure assembler
/** S = { pos:[x,y,z], heading, s, gen:{kind:'stand'|'sit'|'gait', ...}, arms:{L,R} (preset name | spec | {wld:[x,y,z], grip}), carry:'rifle_low'|..., carryHand:'R',
 *        look:[x,y,z]|null, lookAmt, expr, blink, t, tilt }   ctx = { cam:[x,y,z] } */
export const figure = (C, S, ctx) => {
  const B = C.B, s = S.s || 1, root = S.pos, h = S.heading || 0;
  const g = S.gen || { kind: "stand" };
  const genPose = (q) => q.kind === "sit" ? poseSit(C, { ...q, t: S.t }) : (q.kind === "gait" ? poseGait(C, q) : poseStand(C, { ...q, t: S.t }));
  let P;
  if (g.kind === "transition") {                       // sit-down / stand-up: blend + "nose over toes" lean that peaks mid-move, hips travel back over the seat
    const e = sm(clamp(g.t, 0, 1)); P = blendPose(genPose(g.from), genPose(g.to), e);
    P.trunk.pitch += (g.lean ?? 0.34) * Math.sin(Math.PI * e); P.head.pitch -= (g.lean ?? 0.34) * 0.6 * Math.sin(Math.PI * e); P.hip[2] -= 0.06 * Math.sin(Math.PI * e);
  } else P = genPose(g);
  const carries = [].concat(S.carry || []).map((k) => ({ key: k, ...CARRY[k] })).filter((c) => c.draw), swingBase = { L: P.arms.L, R: P.arms.R };
  const resolve = (side, a) => {
    const sd = SIDE[side];
    if (!a) return null;
    if (typeof a === "string") return (ARM[a] || ARM.rest)(sd, { t: S.t || 0, swing: 0, dir: S.pointDir });
    if (a.wld) return { k: "ik", to: toLocal(root, h, a.wld), grip: a.grip || "relaxed", palm: a.palm || "down", pole: a.pole, assist: a.assist !== false, hdir: a.hdir };
    return a;
  };
  const bobOffset = (g.kind === "gait") ? (P.hip[1] - (B.ankle + B.thigh + B.shin)) : 0;
  for (const side of ["L", "R"]) {
    let a = S.arms && S.arms[side];
    if (!a) for (const c of carries) if (c[side]) { a = c[side]; break; }
    const r = resolve(side, a);
    if (r) {
      let armSpec = (r.keep && g.kind === "gait") ? swingBase[side] : r;
      if (armSpec.holdSteady && g.kind === "gait" && armSpec.tf) {
        armSpec = { ...armSpec, tf: [armSpec.tf[0], armSpec.tf[1] - bobOffset * 0.7, armSpec.tf[2]] };
      }
      P.arms[side] = armSpec;
    }
  }
  if (S.trunk) Object.assign(P.trunk, S.trunk);
  if (S.headRel) Object.assign(P.head, S.headRel);
  // head look-at (world target)
  if (S.look) {
    const loc = toLocal(root, h, S.look), headY = P.hip[1] + B.chin + B.headH / 2, rel = [loc[0], loc[1] - headY, loc[2]];
    const yaw = clamp(Math.atan2(rel[0], rel[2]) - P.trunk.yaw, -1.2, 1.2), pit = clamp(-Math.atan2(rel[1], Math.hypot(rel[0], rel[2])) - P.trunk.pitch, -0.45, 0.5);
    const a = S.lookAmt ?? 1; P.head.yaw = P.head.yaw * (1 - a) + yaw * a; P.head.pitch = P.head.pitch * (1 - a) + pit * a;
  }
  if (S.tilt) P.head.roll = S.tilt;
  let J = solveJoints(C, P);
  const fix = {}; for (const side of ["L", "R"]) { const a = S.arms && S.arms[side]; if (a && a.wld && a.hold !== false && P.arms[side].k === "ik") fix[side] = P.arms[side].to.slice(); }
  if (Object.keys(fix).length) { for (const side in fix) P.arms[side].to = V.add(P.arms[side].to, V.sub(fix[side], J.hd[side])); J = solveJoints(C, P); }
  // world + card projection
  const fr = cardFrame(root, ctx.cam, s), W = {}, Q = {};
  const put = (k, loc) => { const w = toWorld(root, h, V.mul(loc, s)); W[k] = w; Q[k] = fr.project(w); };
  for (const sd of ["L", "R"]) { put("sh" + sd, J.sh[sd]); put("el" + sd, J.el[sd]); put("wr" + sd, J.wr[sd]); put("hd" + sd, J.hd[sd]); put("hp" + sd, J.hp[sd]); put("kn" + sd, J.kn[sd]); put("an" + sd, J.an[sd]); put("heel" + sd, J.heel[sd]); put("toe" + sd, J.toe[sd]); }
  put("pelvis", J.hip); put("pelvisTop", J.pelvisTop); put("neck", J.neck); put("chin", J.chin); put("headC", J.headC);
  const { F: Fv, Rt } = charAxes(h), dirW = (loc) => V.add(V.mul(Rt, loc[0]), V.add([0, loc[1], 0], V.mul(Fv, loc[2])));
  const fxz = (loc) => { const d = dirW(loc); return { fx: V.dot(d, fr.cx), fz: V.dot(d, fr.n) }; };
  const view = { head: fxz(J.headFwd), torso: fxz(J.torsoFwd) };
  const segDist = (A, B0, P0) => { const ab = V.sub(B0, A), l2 = V.dot(ab, ab) || 1e-6, tt = clamp(V.dot(V.sub(P0, A), ab) / l2, 0, 1); return V.len(V.sub(P0, V.add(A, V.mul(ab, tt)))); };
  const faceZone = V.add(J.headC, V.mul(J.headFwd, 0.10));
  const hands = {};
  for (const sd of ["L", "R"]) {
    const aSpec = (S.arms && S.arms[sd]) || {};
    const facePreset = typeof aSpec === "string" && /^(chin|cheek|headScratch|forehead|mouth|cup|phone|salute)$/.test(aSpec);
    const allowFace = !!aSpec.allowFace || facePreset;
    const dFace = Math.min(segDist(J.sh[sd], J.el[sd], faceZone), segDist(J.el[sd], J.wr[sd], faceZone), segDist(J.wr[sd], J.hd[sd], faceZone));
    const faceClear = allowFace || dFace >= 0.12;
    hands[sd] = { pos: W["hd" + sd], wrist: W["wr" + sd], dir: dirW(J.hdir[sd]), reach: J.reach[sd], gap: J.gap[sd], clamped: J.clamped[sd], fk: J.fk[sd], grip: P.arms[sd].grip || "relaxed", faceClear };
  }
  return { C, S, P, J, fr, W, Q, view, hands, s, root, heading: h, dirW, expr: S.expr || "neutral", blink: S.blink || 0, look: S.look, carry: carries.length ? carries.map((c) => ({ kind: c.draw, key: c.key, hands: ["L", "R"].filter((h) => c[h]) })) : null, prop: S.prop };
};

/** foot phase (0..1 per two steps) from DISTANCE TRAVELLED: feet stay planted because the phase follows the ground, not the clock. */
export const gaitPhase = (gait, dist, mood = "neutral", stepMul = 1) => dist / (2 * GAIT[gait].step * ((MOOD[mood] || MOOD.neutral).step) * stepMul);

// ---------------------------------------------------------------- transitions (stand <-> sit <-> crouch ...): blend two generated poses
const lerpA = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lerpN = (a, b, t) => a + (b - a) * t;
/** blendPose(A, B, t): per-field interpolation; arm specs switch at t = 0.5 unless both are FK (then the angles blend). */
export const blendPose = (A, B, t) => {
  const P = newPose();
  P.hip = lerpA(A.hip, B.hip, t);
  for (const k of ["pitch", "roll", "yaw"]) P.trunk[k] = lerpN(A.trunk[k] || 0, B.trunk[k] || 0, t);
  for (const k of ["yaw", "pitch", "roll"]) P.head[k] = lerpN(A.head[k] || 0, B.head[k] || 0, t);
  for (const s of ["L", "R"]) P.feet[s] = { p: lerpA(A.feet[s].p, B.feet[s].p, t), pitch: lerpN(A.feet[s].pitch || 0, B.feet[s].pitch || 0, t), yaw: lerpN(A.feet[s].yaw || 0, B.feet[s].yaw || 0, t) };
  P.pelvis = { yaw: lerpN((A.pelvis || {}).yaw || 0, (B.pelvis || {}).yaw || 0, t), roll: lerpN((A.pelvis || {}).roll || 0, (B.pelvis || {}).roll || 0, t) };
  for (const s of ["L", "R"]) { const a = A.arms[s], b = B.arms[s]; P.arms[s] = (a.k === "fk" && b.k === "fk") ? { ...b, pitch: lerpN(a.pitch, b.pitch, t), abd: lerpN(a.abd, b.abd, t), elbow: lerpN(a.elbow, b.elbow, t) } : (t < 0.5 ? a : b); }
  return P;
};

// ---------------------------------------------------------------- minimum-jerk, curved reach arcs, bodyMood (§7.7), handAction (§11.7-11.9)
export const mj = (t) => { t = clamp(t, 0, 1); return t * t * t * (10 - 15 * t + 6 * t * t); };

/** Curved 3D reach arc using minimum-jerk velocity profile. Prevents straight-line clipping through tables or torsos. */
export const reachArc = (fromWld, toWld, u, opts = {}) => {
  const e = mj(u), arcH = opts.arcH ?? 0.08, arcOut = opts.arcOut ?? 0.05;
  const p = lerpA(fromWld, toWld, e);
  const bell = Math.sin(Math.PI * clamp(u, 0, 1));
  p[1] += arcH * bell;
  if (opts.outDir) { p[0] += opts.outDir[0] * arcOut * bell; p[2] += opts.outDir[2] * arcOut * bell; }
  return p;
};

const MOOD_TABLE = {
  curiosity:     { expr: "curious",    trunk: { pitch: 0.12, roll: 0 },   headRel: { roll: 0.12, pitch: -0.04 }, arm: "chin",       gaitMood: "neutral" },
  doubt:         { expr: "sly",        trunk: { pitch: -0.06, roll: 0 },  headRel: { roll: -0.08, pitch: 0.05 }, arm: "crossed",    gaitMood: "neutral" },
  surprise:      { expr: "shock",      trunk: { pitch: -0.18, roll: 0 },  headRel: { pitch: -0.08 },             arm: "up",         gaitMood: "scared" },
  realisation:   { expr: "curious",    trunk: { pitch: 0.04, roll: 0 },   headRel: { pitch: -0.10 },             arm: "forehead",   gaitMood: "confident" },
  fear:          { expr: "scared",     trunk: { pitch: 0.22, roll: 0 },   headRel: { pitch: 0.12 },              arm: "mouth",      gaitMood: "scared" },
  relief:        { expr: "relief",     trunk: { pitch: -0.08, roll: 0 },  headRel: { pitch: 0.10 },              arm: "rest",       gaitMood: "neutral" },
  smug:          { expr: "smirk",      trunk: { pitch: -0.10, roll: 0 },  headRel: { pitch: -0.08 },             arm: "hips",       gaitMood: "confident" },
  confusion:     { expr: "curious",    trunk: { pitch: 0.02, roll: 0.04 },headRel: { roll: 0.16 },              arm: "headScratch",gaitMood: "neutral" },
  excitement:    { expr: "happy",      trunk: { pitch: 0.08, roll: 0 },   headRel: { pitch: -0.06 },             arm: "cheer",      gaitMood: "excited" },
  effort:        { expr: "determined", trunk: { pitch: 0.28, roll: 0 },   headRel: { pitch: 0.10 },              arm: "pushFlat",   gaitMood: "angry" },
  exhaustion:    { expr: "tired",      trunk: { pitch: 0.18, roll: 0 },   headRel: { pitch: 0.26 },              arm: "rest",       gaitMood: "sad" },
  anger:         { expr: "angry",      trunk: { pitch: 0.14, roll: 0 },   headRel: { pitch: 0.10 },              arm: "hips",       gaitMood: "angry" },
  awe:           { expr: "shock",      trunk: { pitch: -0.08, roll: 0 },  headRel: { pitch: -0.22 },             arm: "open",       gaitMood: "neutral" },
  panic:         { expr: "scared",     trunk: { pitch: 0.24, roll: 0 },   headRel: { pitch: -0.05 },             arm: "up",         gaitMood: "scared" },
  concentration: { expr: "focus",      trunk: { pitch: 0.16, roll: 0 },   headRel: { pitch: 0.08 },              arm: "chin",       gaitMood: "neutral" },
  authority:     { expr: "determined", trunk: { pitch: -0.04, roll: 0 },  headRel: { pitch: -0.02 },             arm: "hips",       gaitMood: "confident" },
  sneak:         { expr: "focus",      trunk: { pitch: 0.30, roll: 0 },   headRel: { pitch: 0.04 },              arm: "mouth",      gaitMood: "sneak" },
};
/** Map §7.7 situation name + intensity (0..3) to full-body acting overrides { expr, trunk, headRel, armPreset, gaitMood }. */
export const bodyMood = (situation, intensity = 1) => {
  const m = MOOD_TABLE[situation] || MOOD_TABLE.concentration;
  const k = clamp(intensity, 0, 3) / 1.5;
  return {
    expr: intensity <= 0.1 ? "neutral" : m.expr,
    trunk: { pitch: (m.trunk.pitch || 0) * k, roll: (m.trunk.roll || 0) * k },
    headRel: { pitch: (m.headRel.pitch || 0) * k, roll: (m.headRel.roll || 0) * k },
    armPreset: m.arm,
    gaitMood: m.gaitMood,
  };
};

/**
 * Reusable native-arm hand-action generator (§11.7-11.9).
 * Supports: 'spin', 'push', 'pull', 'putIn', 'takeOut', 'pickUp', 'putDown', 'press', 'knock', 'wipe', 'pour'
 * Returns { handWld, grip, palm, trunk, propPos, propSpin, propVisible, look, side, camAzimuth }
 */
export const handAction = (kind, opts = {}) => {
  const u = clamp(opts.u ?? 0, 0, 1), side = opts.side || "R", sd = side === "R" ? 1 : -1;
  const rest = opts.restWld || [0, 0.85, 0], target = opts.targetWld || [0, 0.85, 0.4];
  const fwd = opts.fwd || [0, 0, 1], right = [-fwd[2], 0, fwd[0]];
  const outDir = [right[0] * sd * 0.6, 0, right[2] * sd * 0.6];
  if (kind === "spin") {
    // mode: 'flick' | 'palmSweep' | 'crank' | 'twist'
    const mode = opts.mode || "palmSweep", r = opts.radius ?? 0.14;
    const hitU = 0.35;
    if (mode === "flick" || mode === "palmSweep") {
      const a0 = opts.startAng ?? -0.6 * sd, a1 = opts.endAng ?? 0.5 * sd;
      const contactPt = [target[0] + Math.sin(a0) * r, target[1] + 0.02, target[2] + Math.cos(a0) * r];
      let handWld, grip = mode === "flick" ? "pinch" : "flat";
      if (u < 0.25) handWld = reachArc(rest, contactPt, u / 0.25, { arcH: 0.07, outDir });
      else if (u < hitU) { const s = mj((u - 0.25) / (hitU - 0.25)); const ang = lerpN(a0, a1, s); handWld = [target[0] + Math.sin(ang) * r, target[1] + 0.02, target[2] + Math.cos(ang) * r]; }
      else { const liftPt = [target[0] + Math.sin(a1) * (r + 0.08), target[1] + 0.06, target[2] + Math.cos(a1) * (r + 0.08)]; handWld = reachArc(liftPt, rest, (u - hitU) / (1 - hitU), { arcH: 0.05, outDir }); grip = "relaxed"; }
      const dt = Math.max(0, (u - 0.25) * (opts.durSec ?? 1.8)), tau = opts.tau ?? 1.1, w0 = opts.omega0 ?? 14;
      const propSpin = (opts.spin0 ?? 0) + w0 * tau * (1 - Math.exp(-dt / tau));
      return { handWld, grip, palm: mode === "flick" ? "in" : "down", trunk: { pitch: u < hitU ? 0.14 * Math.sin(Math.PI * u / hitU) : 0 }, propSpin, look: target, side, camAzimuth: 55 };
    }
    // crank / wheel continuous orbit
    const rev = (opts.turns ?? 1.5) * 2 * Math.PI * mj(u);
    const handWld = [target[0] + Math.cos(rev) * r, target[1] + Math.sin(rev) * r, target[2]];
    return { handWld, grip: "wrap", palm: "in", trunk: { pitch: 0.1 + 0.04 * Math.sin(rev) }, propSpin: rev, look: target, side, camAzimuth: 45 };
  }
  if (kind === "push") {
    const end = opts.endWld || [target[0] + fwd[0] * 0.35, target[1], target[2] + fwd[2] * 0.35];
    if (u < 0.2) return { handWld: reachArc(rest, target, u / 0.2, { arcH: 0.05, outDir }), grip: "flat", palm: "front", trunk: { pitch: 0.12 * mj(u / 0.2) }, propPos: target, look: target, side };
    if (u < 0.38) { const st = (u - 0.2) / 0.18; return { handWld: target, grip: "flat", palm: "front", trunk: { pitch: 0.12 + 0.16 * st }, propPos: target, look: end, side }; } // stiction
    if (u < 0.82) { const s = mj((u - 0.38) / 0.44); const p = lerpA(target, end, s); return { handWld: p, grip: "flat", palm: "front", trunk: { pitch: 0.28 - 0.10 * s }, propPos: p, look: end, side }; }
    const s = (u - 0.82) / 0.18; return { handWld: reachArc(end, rest, s, { arcH: 0.04, outDir }), grip: "relaxed", palm: "down", trunk: { pitch: 0.18 * (1 - s) }, propPos: end, look: end, side };
  }
  if (kind === "pull") {
    const end = opts.endWld || [target[0] - fwd[0] * 0.30, target[1], target[2] - fwd[2] * 0.30];
    if (u < 0.22) return { handWld: reachArc(rest, target, u / 0.22, { arcH: 0.05, outDir }), grip: "wrap", palm: "in", trunk: { pitch: 0.14 * mj(u / 0.22) }, propPos: target, look: target, side };
    if (u < 0.38) { const st = (u - 0.22) / 0.16; return { handWld: target, grip: "wrap", palm: "in", trunk: { pitch: 0.14 - 0.24 * st }, propPos: target, look: target, side }; }
    if (u < 0.82) { const s = mj((u - 0.38) / 0.44); const p = lerpA(target, end, s); return { handWld: p, grip: "wrap", palm: "in", trunk: { pitch: -0.10 - 0.10 * s }, propPos: p, look: end, side }; }
    const s = (u - 0.82) / 0.18; return { handWld: reachArc(end, rest, s, { arcH: 0.04, outDir }), grip: "relaxed", palm: "down", trunk: { pitch: -0.20 * (1 - s) }, propPos: end, look: end, side };
  }
  if (kind === "putIn" || kind === "takeOut") {
    const rim = opts.rimWld || [target[0], target[1] + 0.14, target[2]], isPut = kind === "putIn";
    if (u < 0.35) { const p = reachArc(rest, rim, u / 0.35, { arcH: 0.09, outDir }); return { handWld: p, grip: isPut ? "pinch" : "open", palm: "down", trunk: { pitch: 0.12 * mj(u / 0.35) }, propPos: isPut ? p : target, propVisible: isPut, look: rim, side }; }
    if (u < 0.62) { const s = mj((u - 0.35) / 0.27); const p = lerpA(rim, target, isPut ? s : 1 - s); return { handWld: p, grip: "pinch", palm: "down", trunk: { pitch: 0.12 }, propPos: p, propVisible: isPut ? (u < 0.55) : (u > 0.45), look: target, side }; }
    const s = (u - 0.62) / 0.38; const p = reachArc(rim, rest, s, { arcH: 0.06, outDir }); return { handWld: p, grip: isPut ? "relaxed" : "pinch", palm: "in", trunk: { pitch: 0.12 * (1 - s) }, propPos: isPut ? target : p, propVisible: !isPut, look: isPut ? rim : p, side };
  }
  if (kind === "pickUp" || kind === "putDown") {
    const isPick = kind === "pickUp", carry = opts.carryWld || [rest[0], rest[1] + 0.12, rest[2] + 0.18];
    if (u < 0.35) { const s = u / 0.35; const p = reachArc(isPick ? rest : carry, target, s, { arcH: 0.05, outDir }); return { handWld: p, grip: isPick ? "open" : "wrap", palm: "in", trunk: { pitch: 0.22 * mj(s) }, propPos: isPick ? target : p, look: target, side }; }
    if (u < 0.45) return { handWld: target, grip: isPick ? "wrap" : "open", palm: "in", trunk: { pitch: 0.22 }, propPos: target, look: target, side };
    const s = (u - 0.45) / 0.55; const p = reachArc(target, isPick ? carry : rest, s, { arcH: 0.06, outDir });
    return { handWld: p, grip: isPick ? "wrap" : "relaxed", palm: "in", trunk: { pitch: 0.22 * (1 - mj(s)) }, propPos: isPick ? p : target, look: isPick ? carry : target, side };
  }
  // default: press / knock / tap
  const hover = [target[0] - fwd[0] * 0.06, target[1] + 0.04, target[2] - fwd[2] * 0.06];
  if (u < 0.4) return { handWld: reachArc(rest, hover, u / 0.4, { arcH: 0.06, outDir }), grip: "point", palm: "down", trunk: { pitch: 0.08 * mj(u / 0.4) }, look: target, side };
  if (u < 0.6) { const s = Math.sin(Math.PI * (u - 0.4) / 0.2); return { handWld: lerpA(hover, target, s), grip: "point", palm: "down", trunk: { pitch: 0.08 }, look: target, side }; }
  return { handWld: reachArc(hover, rest, (u - 0.6) / 0.4, { arcH: 0.04, outDir }), grip: "relaxed", palm: "down", trunk: { pitch: 0.08 * (1 - (u - 0.6) / 0.4) }, look: target, side };
};
// ======================================================================================
// rig3.js — DRAW the solved figure onto a card (painter's algorithm by depth): legs, torso, native arms + mitt hands, head in any view.
// ======================================================================================
FACE.smirk = { eye: ["lid", "dot"], brow: [2, -3], mouth: "smirk" };
FACE.sly = { eye: ["slit", "dot"], brow: [1, -3], mouth: "smirk" };
FACE.worried = { eye: ["small", "small"], brow: [-4, 2], mouth: "wave" };
FACE.angry = { eye: ["lid", "lid"], brow: [5, -3], mouth: "teeth" };
FACE.sad = { eye: ["small", "small"], brow: [-4, 1], mouth: "frown" };
FACE.focus = { eye: ["slit", "slit"], brow: [2, -1], mouth: "dash" };
FACE.yell = { eye: ["squeeze", "squeeze"], brow: [3, -3], mouth: "O" };
FACE.curious = { eye: ["dot", "dot"], brow: [-3, -4], mouth: "o" };
FACE.tired = { eye: ["dash", "dash"], brow: [-1, 0], mouth: "frown" };
FACE.scared = { eye: ["shock", "shock"], brow: [-6, 3], mouth: "wave" };
FACE.determined = { eye: ["lid", "lid"], brow: [3, -2], mouth: "dash" };
FACE.happy = { eye: ["happy", "happy"], brow: [-2, -3], mouth: "smileWide" };
const DEFL = rad(-120);
const n2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const m2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------------------------------------------------------------- hands: mitt = palm + finger block + thumb nub (reads grip, never a bare tube end)
const THUMB = (palm, sd) => ({ in: [0, 0, 1], out: [0, 0, -1], down: [-sd, 0, 0], up: [sd, 0, 0], front: [sd, 0, 0.3], back: [-sd, 0, -0.3] }[palm || "in"] || [0, 0, 1]);
const drawMitt = (p, G, d, kind, tv, skin, m, ol) => {
  const pn = [-d[1], d[0]], t = tv || pn, rot = Math.atan2(d[1], d[0]) * 180 / Math.PI - 90;
  const rx = 0.040 * m, ry = 0.050 * m, sk = skin;
  const nub = (off, along, r) => p.ell(G[0] + t[0] * off + d[0] * along, G[1] + t[1] * off + d[1] * along, r, r * 1.2, sk, ol * 0.8, 0, 360, rot);
  switch (kind) {
    case "open": p.ell(G[0] + d[0] * ry * 0.85, G[1] + d[1] * ry * 0.85, rx * 0.92, ry * 0.95, sk, ol * 0.8, 0, 360, rot); p.ell(G[0], G[1], rx, ry * 0.8, sk, ol, 0, 360, rot); nub(rx * 1.15, ry * 0.15, 0.017 * m); break;
    case "flat": p.ell(G[0] + d[0] * ry * 0.35, G[1] + d[1] * ry * 0.35, rx * 0.95, ry * 1.5, sk, ol, 0, 360, rot); nub(rx * 0.75, -ry * 0.3, 0.015 * m); break;
    case "wrap": p.ell(G[0], G[1], 0.046 * m, 0.046 * m, sk, ol, 0, 360, 0); nub(0.004 * m, -0.006 * m, 0.02 * m);
      p.arc(G[0] + d[0] * 0.012 * m, G[1] + d[1] * 0.012 * m, 0.03 * m, 0.012 * m, 0, 180, ol * 0.35, shade(sk, 0.7)); break;
    case "fist": p.ell(G[0], G[1], 0.048 * m, 0.046 * m, sk, ol, 0, 360, rot); nub(0.005 * m, 0.012 * m, 0.02 * m); break;
    case "point": p.ell(G[0], G[1], 0.04 * m, 0.04 * m, sk, ol, 0, 360, 0); p.line([[G[0] + d[0] * 0.02 * m, G[1] + d[1] * 0.02 * m], [G[0] + d[0] * 0.115 * m, G[1] + d[1] * 0.115 * m]], sk, 0.022 * m, true); nub(0.02 * m, 0.0, 0.015 * m); break;
    case "pinch": p.ell(G[0], G[1], 0.036 * m, 0.04 * m, sk, ol, 0, 360, rot); nub(0.026 * m, 0.04 * m, 0.012 * m); p.ell(G[0] + d[0] * 0.05 * m, G[1] + d[1] * 0.05 * m, 0.011 * m, 0.014 * m, sk, ol * 0.7, 0, 360, rot); break;
    default: p.ell(G[0], G[1], rx, ry, sk, ol, 0, 360, rot); nub(rx * 0.95, -ry * 0.1, 0.017 * m); break;
  }
};

// ---------------------------------------------------------------- modern hats (helmet / hardhat / beret); cap + hair come from hatOn
const hatModern = (p, o, H, cx, hc, light, ow, view) => {
  const col = o.cap || "#4d5a3a", dk = shade(col, 0.7), top = hc - H.b;
  if (o.hat === "beret") {
    p.ell(cx + (view === "side" ? -0.12 : 0.1) * H.a, top + 0.03 * H.b, H.a * 0.98, H.b * 0.34, col, ow, 0, 360, view === "side" ? -6 : 8);
    p.ell(cx + 0.15 * H.a, top - 0.28 * H.b, 0.04 * H.a, 0.05 * H.b, dk, ow * 0.5); return;
  }
  const dome = (ry, y0) => { const pts = ellPts(cx, y0, H.a * 1.07, ry, 180, 360); pts.push([cx + H.a * 1.07, y0], [cx - H.a * 1.07, y0]); return pts; };
  const y0 = top + 0.50 * H.b, pts = dome(H.b * 0.72, y0);
  p.shadedFill(pts, col, dk, light, H.a, 0.35); p.poly(pts, null, ow);
  p.line([[cx - H.a * 1.08, y0], [cx + H.a * 1.08, y0]], dk, 0.07 * H.b, true);
  if (o.hat === "hardhat") { p.line([[cx, top + 0.02 * H.b], [cx, y0]], shade(col, 0.8), 0.07 * H.b, true); p.ell(cx + (view === "side" ? 0.55 * H.a : 0), y0 + 0.02 * H.b, H.a * 0.78, H.b * 0.09, shade(col, 0.9), ow * 0.8); }
  else {                                                                        // combat helmet: net + strap
    for (let i = 0; i < 5; i++) p.dot(cx + (i - 2) * 0.32 * H.a, y0 - 0.34 * H.b - ((i % 2) ? 0 : 0.14 * H.b), 0.05 * H.a, shade(col, 0.6));
    p.line([[cx - H.a * 0.98, y0 + 0.02 * H.b], [cx - H.a * 0.9, hc + 0.55 * H.b]], "#2a2a22", 0.045 * H.b, false);
    p.line([[cx + H.a * 0.98, y0 + 0.02 * H.b], [cx + H.a * 0.9, hc + 0.55 * H.b]], "#2a2a22", 0.045 * H.b, false);
  }
};
const modernHat = (o) => o.hat === "helmet" || o.hat === "hardhat" || o.hat === "beret";

const drawHead = (p, F, light, thick, k) => {
  const { C, Q, view } = F, { o } = C, g = p.g;
  const Hs = { ...C.H, a: C.H.a * k, b: C.H.b * k }, Wd = 2 * Hs.a, u = Wd / 100, ow = 5 * u, skin = o.skin, lid = lidOf(F.blink);
  const hx = Q.headC.x, hy = Q.headC.y, up = n2(Q.headC.x - Q.chin.x, Q.headC.y - Q.chin.y), tilt = Math.atan2(up[0], -up[1]);
  const fx = view.head.fx, fz = view.head.fz, mode = fz > 0.34 ? "front" : (fz < -0.34 ? "back" : "side");
  const brim = modernHat(o) || (!!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap");
  const seed = C.seed, stout = C.build === "stout", expr = FACE[F.expr] ? F.expr : "neutral", look = (F.S.eyeLook || 0);
  p.rot = null; g.save(); g.translate(hx, hy); g.rotate(tilt);
  if (mode === "front") {
    const face = fx >= 0 ? 1 : -1, hb = headBlob(seed, Hs.a, face), hp = blobPts(0, 0, hb);
    hatBehind(p, o, hb, 0, 0, light, thick, ow, false);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, hb.a); p.inkRing(hp, ow, thick);
    if (modernHat(o)) hatModern(p, o, hb, 0, 0, light, ow, "front"); else hatOn(p, o, hp, hb, 0, 0, light, seed, face, false);
    const sx = Math.max(0.56, fz), shift = fx * 0.30 * Wd;                       // 3/4 turn: slide + foreshorten the feature cluster
    g.save(); g.translate(shift, 0); g.scale(sx, 1); faceFront(p, 0, 0, Wd, expr, 0, look, lid, brim, skin, o.moustache, stout); g.restore();
  } else if (mode === "side") {
    const flip = fx < 0; if (flip) g.scale(-1, 1);
    const hb = headBlob(seed, Hs.a, 1), hp = blobPts(0, 0, hb);
    hatBehind(p, o, hb, 0, 0, light, thick, ow, true);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, hb.a); p.inkRing(hp, ow, thick);
    if (modernHat(o)) hatModern(p, o, hb, 0, 0, light, ow, "side"); else hatOn(p, o, hp, hb, 0, 0, light, seed, 1, true);
    faceSide(p, 0, 0, Wd, expr, lid, brim, skin, o.moustache, stout);
  } else {                                                                        // back of the head: hair covers everything
    const hb = headBlob(seed, Hs.a, 1), hp = blobPts(0, 0, hb), hair = o.hair || "#222";
    hatBehind(p, o, hb, 0, 0, light, thick, ow, false);
    p.shadedFill(hp, hair, shade(hair, 0.7), light, hb.a); p.inkRing(hp, ow, thick);
    if (modernHat(o)) hatModern(p, o, hb, 0, 0, light, ow, "back");
    else if (o.hat === "cap") { const arc = hp.filter(([x, y]) => y < 0.05 * hb.b); p.shadedFill(arc, o.cap, shade(o.cap, 0.7), light, hb.a, 0.35); p.poly(arc, null, ow * 0.8); }
    if (o.skin) p.ell(0, hb.b * 0.62, hb.a * 0.55, hb.b * 0.16, shade(skin, 0.95), ow * 0.5);   // neck nape
  }
  g.restore();
};

// ---------------------------------------------------------------- torso + outfit details
const drawTorso = (p, F, light, thick, k) => {
  const { C, Q, view } = F, { o, B } = C, u = (2 * C.H.a * k) / 100, ow = 5 * u, m = PXM * k;
  const bot = [Q.pelvisTop.x, Q.pelvisTop.y], top = [Q.chin.x, Q.chin.y], mid = m2(bot, top, 0.5);
  const dx = top[0] - bot[0], dy = top[1] - bot[1], half = Math.hypot(dx, dy) / 2, rot = Math.atan2(dx, -dy);
  const fz = view.torso.fz, aw = (B.tDepth + (B.tHalf - B.tDepth) * Math.abs(fz)) * m, front = fz > 0.25, back = fz < -0.25;
  const T = { a: aw, b: half * 1.02, nTop: 2.2, nBot: 2.7, egg: 0.10, asym: 0, rot, noise: 0.006, seed: C.seed + 3 };
  const jac = o.jacket, kind = o.kind || "suit";
  const T2 = (x, y) => { const X = x * aw, Y = y * T.b * 1.0, c = Math.cos(rot), s = Math.sin(rot); return [mid[0] + X * c - Y * s, mid[1] + X * s + Y * c]; };
  const tp = blobPts(mid[0], mid[1], T);
  if (kind === "hoodie" && !front) { p.ell(...T2(0, -0.82), aw * 0.6, aw * 0.28, shade(jac, 0.8), ow * 0.8, 0, 360, rot * 180 / Math.PI); }
  if (kind === "dress") {                                                         // skirt flares below the waist
    const w0 = aw * 0.95, w1 = aw * 1.35, y1 = 0.92;
    const sk = [T2(-w0 / aw, 0.35), T2(w0 / aw, 0.35), T2(w1 / aw * 1.0, y1 + 0.55), T2(-w1 / aw, y1 + 0.55)];
    p.shadedFill(sk, jac, shade(jac, 0.72), light, aw); p.poly(sk, null, ow * 0.9);
  }
  if (kind === "coat") { const lw = [T2(-1.02, 0.1), T2(1.02, 0.1), T2(1.12, 0.85), T2(-1.12, 0.85)]; p.shadedFill(lw, jac, shade(jac, 0.8), light, aw); p.poly(lw, null, ow * 0.8); }
  p.gradFill(tp, jac, shade(jac, 0.68), light, 0.22); p.inkRing(tp, ow * 0.95, thick);
  const line = (pts, col, w) => p.line(pts, col, w, false);
  if (front) {
    if (kind === "suit" || kind === "uniform") {
      const vs = [T2(-0.22, -0.95), T2(0.22, -0.95), T2(0, -0.45)]; p.poly(vs, o.shirt || "#eee", ow * 0.5);
      if (kind === "suit" && o.tie) { const tie = [T2(-0.06, -0.78), T2(0.06, -0.78), T2(0.09, -0.15), T2(0, -0.05), T2(-0.09, -0.15)]; p.poly(tie, o.tie, ow * 0.5); }
      line([T2(-0.22, -0.95), T2(-0.07, -0.1)], shade(jac, 0.5), ow * 0.5); line([T2(0.22, -0.95), T2(0.07, -0.1)], shade(jac, 0.5), ow * 0.5);
      p.dot(...T2(0.13, 0.12), 0.02 * m, shade(jac, 0.45)); p.dot(...T2(0.13, 0.4), 0.02 * m, shade(jac, 0.45));
      if (kind === "uniform") { p.ell(...T2(-0.45, -0.3), 0.03 * m, 0.04 * m, "#d8b84a", ow * 0.4); line([T2(-1, 0.58), T2(1, 0.58)], "#1a1a1a", ow); }
    } else if (kind === "tee" || kind === "dress") { p.arc(...T2(0, -0.97), aw * 0.26, aw * 0.16, 0, 180, ow * 0.6, shade(jac, 0.55)); }
    else if (kind === "hoodie") { p.arc(...T2(0, -0.93), aw * 0.42, aw * 0.2, 0, 180, ow * 0.7, shade(jac, 0.6)); line([T2(-0.1, -0.85), T2(-0.12, -0.35)], "#e6e6e6", ow * 0.45); line([T2(0.1, -0.85), T2(0.12, -0.35)], "#e6e6e6", ow * 0.45);
      p.poly([T2(-0.55, 0.2), T2(0.55, 0.2), T2(0.62, 0.62), T2(-0.62, 0.62)], shade(jac, 0.85), ow * 0.6); }
    else if (kind === "cardigan") { line([T2(0, -0.95), T2(0, 0.9)], shade(jac, 0.5), ow * 0.5); for (let i = 0; i < 4; i++) p.dot(...T2(0.08, -0.55 + i * 0.4), 0.016 * m, "#3a2a1a"); p.poly([T2(-0.2, -0.95), T2(0.2, -0.95), T2(0, -0.5)], o.shirt || "#eee", ow * 0.4); }
    else if (kind === "vest") { for (const sx of [-0.42, 0.42]) { const st = [T2(sx - 0.07, -0.9), T2(sx + 0.07, -0.9), T2(sx + 0.07, 0.95), T2(sx - 0.07, 0.95)]; p.poly(st, "#e9e9d6", ow * 0.3); }
      line([T2(-1, 0.3), T2(1, 0.3)], "#e9e9d6", ow * 0.7); }
    else if (kind === "coat") { line([T2(0, -0.9), T2(0, 0.95)], shade(jac, 0.6), ow * 0.5); p.poly([T2(-0.25, -0.95), T2(0, -0.55), T2(-0.05, -0.95)], "#fff", ow * 0.4); p.poly([T2(0.25, -0.95), T2(0, -0.55), T2(0.05, -0.95)], "#fff", ow * 0.4); p.poly([T2(0.35, 0.15), T2(0.7, 0.15), T2(0.7, 0.5), T2(0.35, 0.5)], shade(jac, 0.9), ow * 0.4); }
    else if (kind === "combat") {
      const vp = [T2(-0.78, -0.82), T2(0.78, -0.82), T2(0.7, 0.55), T2(-0.7, 0.55)]; p.shadedFill(vp, o.vest, shade(o.vest, 0.7), light, aw); p.poly(vp, null, ow * 0.7);
      for (const sx of [-0.4, 0, 0.4]) { const pc = [T2(sx - 0.15, 0.05), T2(sx + 0.15, 0.05), T2(sx + 0.15, 0.45), T2(sx - 0.15, 0.45)]; p.poly(pc, shade(o.vest, 0.82), ow * 0.45); }
      p.poly([T2(-0.3, -0.55), T2(0.3, -0.55), T2(0.3, -0.12), T2(-0.3, -0.12)], shade(o.vest, 1.12), ow * 0.45);
      line([T2(-1, 0.72), T2(1, 0.72)], "#2a2418", ow * 1.1);
    }
  } else if (back) {
    if (kind === "combat") { const vp = [T2(-0.78, -0.82), T2(0.78, -0.82), T2(0.7, 0.55), T2(-0.7, 0.55)]; p.poly(vp, o.vest, ow * 0.6); }
    if (kind === "hoodie") p.poly([T2(-0.5, -0.9), T2(0.5, -0.9), T2(0.35, -0.2), T2(-0.35, -0.2)], shade(jac, 0.85), ow * 0.5);
    line([T2(-1, 0.7), T2(1, 0.7)], shade(o.pants, 0.7), ow * 0.8);
  } else {                                                                         // profile: belt line + vest panel
    if (kind === "combat") p.poly([T2(-0.6, -0.8), T2(0.6, -0.8), T2(0.55, 0.5), T2(-0.55, 0.5)], o.vest, ow * 0.5);
    line([T2(-1, 0.72), T2(1, 0.72)], shade(o.pants, 0.6), ow * 0.8);
  }
};

// ---------------------------------------------------------------- the whole figure
export const drawFigure = (p, F, opts = {}) => {
  const { C, Q, view, J, P } = F, k = 1, { o, B } = C, light = opts.light ?? DEFL, thick = thickAngle(light);
  const u = (2 * C.H.a * k) / 100, ow = 5 * u, m = PXM * k, skin = o.skin;
  const legCol = mix(o.pants, INK, 0.38), shirtSleeve = o.kind === "vest" || o.kind === "uniform" && o.shirt ? mix(o.shirt || o.jacket, INK, 0.12) : mix(o.jacket, INK, 0.16);
  const items = []; const add = (d, fn) => items.push({ d, fn });
  const q = (key) => [Q[key].x, Q[key].y];
  p.rot = null;
  // legs
  for (const s of ["L", "R"]) {
    const pts = [q("hp" + s), q("kn" + s), q("an" + s)], dep = (Q["hp" + s].d + Q["kn" + s].d + Q["an" + s].d) / 3;
    add(Math.abs(dep) > 0.07 ? dep : dep - 0.06, () => {
      p.band(pts, legCol, B.legW * m, ow * 0.5, "round");
      const heel = q("heel" + s), toe = q("toe" + s), a = q("an" + s), L = Math.hypot(toe[0] - heel[0], toe[1] - heel[1]);
      if (L > 0.09 * m) p.band([[a[0] + (heel[0] - a[0]) * 0.8, a[1] + (heel[1] - a[1]) * 0.8 + 0.01 * m], toe], o.boots, 0.062 * m, ow * 0.5, "round");
      else p.ell(a[0], a[1] + 0.03 * m, 0.045 * m, 0.04 * m, o.boots, ow * 0.5);
    });
  }
  add(0, () => drawTorso(p, F, light, thick, k));
  // arms + hand props
  const gripping = new Set(), propDs = {};
  for (const c of F.carry || []) { for (const h of c.hands) gripping.add(h); propDs[c.key] = Math.max(...c.hands.map((h) => Q["hd" + h].d)) + 0.012; }
  const handProp = (h) => (F.carry || []).find((c) => c.hands.includes(h));
  for (const s of ["L", "R"]) {
    const sh = q("sh" + s), el = q("el" + s), wr = q("wr" + s), hd = q("hd" + s);
    const dArm = (Q["sh" + s].d + Q["el" + s].d + Q["wr" + s].d) / 3, back = dArm < -0.03;
    const dv = n2(hd[0] - wr[0], hd[1] - wr[1]), sd = SIDE[s];
    const th = THUMB(P.arms[s].palm, sd), tw = F.dirW(th), t2 = [V.dot(tw, F.fr.cx), -tw[1]], tdot = t2[0] * dv[0] + t2[1] * dv[1];
    const tvec = (Math.hypot(t2[0] - dv[0] * tdot, t2[1] - dv[1] * tdot) > 0.25) ? n2(t2[0] - dv[0] * tdot, t2[1] - dv[1] * tdot) : null;
    const hp = handProp(s), armD = (hp ? Math.min(dArm + 0.03, propDs[hp.key] - 0.02) : dArm + 0.035);
    add(armD, () => {
      const col = back ? mix(shirtSleeve, INK, 0.3) : shirtSleeve, w = B.armW * m;
      p.band([sh, el, wr], col, w, ow * 0.5, "round");
      if (o.sleeves === "short") p.band([m2(sh, el, 0.6), el, wr], mix(skin, INK, back ? 0.2 : 0), w * 0.9, ow * 0.5, "round");
      else if (o.kind === "vest" || o.kind === "coat") { /* long sleeves in shirt colour already */ }
      p.dot(sh[0], sh[1], w * 0.62, col);
    });
    add((hp ? propDs[hp.key] : dArm + 0.035) + 0.02, () => drawMitt(p, hd, dv, P.arms[s].grip || "relaxed", tvec, back ? mix(skin, INK, 0.2) : skin, m, ow * 0.55));
  }
  for (const c of F.carry || []) add(propDepth(F, c, propDs[c.key]), () => drawProp(p, F, c, light, thick, m, ow));
  add(0.02, () => drawHead(p, F, light, thick, k));
  items.sort((a, b) => a.d - b.d);
  for (const it of items) it.fn();
  p.rot = null;
};
// ======================================================================================
// rig4.js — carried objects drawn from the HANDS' world positions (so they stay in the native hands in every view).
// A rifle's axis is the line between the two grips; one-handed items follow the hand direction. Everything is projected through the
// same card frame as the body, so foreshortening is correct from front / 3-4 / side / back.
// ======================================================================================
const PROP_BEHIND = { rifle_slung: 1, backpack: 1, bag_shoulder: 1 };
const propDepth = (F, c, handDepth) => PROP_BEHIND[c.key] ? (F.view.torso.fz > 0 ? -0.16 : 0.16) : handDepth;

const drawProp = (p, F, c0, light, thick, m, ow) => {
  const kind = c0.kind, W = F.W, s = F.s, V3 = V;
  const pj = (w) => { const r = F.fr.project(w); return [r.x, r.y]; };
  const off = (w, dir, t) => V3.add(w, V3.mul(dir, t * s));
  const band = (a, b, col, wm, rk = 0.5) => p.band([a, b], col, wm * m, ow * rk, "round");
  const hR = W.hdR, hL = W.hdL, up = [0, 1, 0], right = F.dirW([1, 0, 0]), fwd = F.dirW([0, 0, 1]);
  const dirR = F.hands.R.dir, dirL = F.hands.L.dir;
  const WOOD = "#7a5230", STEEL = "#5b6168", DARK = "#2e3236", SILVER = "#cfd6dc";
  const quad = (c, a, b, col, rk = 0.7) => {                                    // box face in the plane spanned by world vectors a (half-width), b (half-height)
    const P4 = [V3.add(V3.add(c, V3.mul(a, -1)), V3.mul(b, -1)), V3.add(V3.add(c, a), V3.mul(b, -1)), V3.add(V3.add(c, a), b), V3.add(V3.add(c, V3.mul(a, -1)), b)].map(pj);
    p.shadedFill(P4, col, shade(col, 0.7), light, 90 * s, 0.3); p.poly(P4, null, ow * rk); return P4;
  };
  switch (kind) {
    case "rifle": case "rifle_slung": case "rifle_shoulder": {
      let A, g;                                                                   // A = unit axis (rear → muzzle), origin = rear grip
      let o0 = hR;
      if (kind === "rifle") { const d = V3.sub(hL, hR); g = V3.len(d) / s; A = g > 0.05 ? V3.norm(d) : fwd; }
      else if (kind === "rifle_shoulder") { A = V3.norm(V3.add(V3.add(V3.mul(up, 0.95), V3.mul(fwd, -0.25)), V3.mul(right, -0.1))); g = 0.0; o0 = off(hR, A, -0.0); }
      else { const base = F.dirW([-0.1, 0, -0.12]); o0 = V3.add(F.W.pelvis, V3.mul(F.dirW([-0.14, 0.12, -0.16]), s)); const tip = V3.add(F.W.pelvis, V3.mul(F.dirW([0.15, 0.84, -0.14]), s)); A = V3.norm(V3.sub(tip, o0)); g = 0.55; }
      const T = (t) => pj(off(o0, A, t)), dn = V3.mul([0, -1, 0], 1);
      const rear = kind === "rifle" ? -0.26 : (kind === "rifle_shoulder" ? -0.32 : -0.1), mz = kind === "rifle" ? g + 0.42 : (kind === "rifle_shoulder" ? 0.55 : 0.82);
      band(T(rear), T(0.03), WOOD, 0.058);                                        // stock
      band(T(-0.04), T(kind === "rifle" ? g - 0.04 : 0.34), DARK, 0.05);          // receiver
      band(T(kind === "rifle" ? g - 0.1 : 0.3), T(kind === "rifle" ? g + 0.12 : 0.5), WOOD, 0.05);   // handguard
      band(T(kind === "rifle" ? g + 0.1 : 0.48), T(mz), STEEL, 0.026, 0.4);       // barrel
      const mg0 = off(o0, A, kind === "rifle" ? g * 0.42 : 0.2), mg1 = V3.add(off(mg0, A, 0.04), V3.mul(dn, 0.115 * s));
      band(pj(mg0), pj(mg1), "#2a2c30", 0.042);                                   // magazine
      p.dot(...T(mz), 0.016 * m, DARK);
      if (kind === "rifle") p.line([T(rear + 0.04), pj(V3.add(off(o0, A, g * 0.5), V3.mul(dn, 0.07 * s))), T(g + 0.02)], "#2a241c", 0.008 * m, false);   // sling
      break;
    }
    case "pistol": {
      const d = dirR, grip = pj(hR), tip = pj(off(hR, d, 0.18)), back = pj(off(hR, d, -0.03));
      band(back, tip, STEEL, 0.048); band(pj(off(hR, d, 0.0)), pj(V3.add(off(hR, d, 0.0), V3.mul(up, -0.11 * s))), "#2a2018", 0.04); p.dot(tip[0], tip[1], 0.012 * m, DARK); break;
    }
    case "sword": {
      const d = dirR, a = pj(off(hR, d, -0.07)), b = pj(off(hR, d, 0.06)), tip = pj(off(hR, d, 0.95));
      band(a, b, "#4a3320", 0.036); p.dot(a[0], a[1], 0.026 * m, "#c9a24a");
      const bd = n2(tip[0] - b[0], tip[1] - b[1]), pn = [-bd[1], bd[0]];
      p.line([[b[0] - pn[0] * 0.09 * m, b[1] - pn[1] * 0.09 * m], [b[0] + pn[0] * 0.09 * m, b[1] + pn[1] * 0.09 * m]], "#c9a24a", 0.03 * m, true);
      band(b, tip, SILVER, 0.04, 0.45); p.line([m2(b, tip, 0.08), m2(b, tip, 0.9)], "#ffffff", 0.008 * m, false); break;
    }
    case "spear": {
      const d = dirR, a = pj(off(hR, d, -0.8)), b = pj(off(hR, d, 1.25)), t = pj(off(hR, d, 1.5));
      band(a, b, WOOD, 0.03, 0.5);
      const bd = n2(t[0] - b[0], t[1] - b[1]), pn = [-bd[1], bd[0]], hw = 0.04 * m;
      p.poly([[b[0] + pn[0] * hw, b[1] + pn[1] * hw], t, [b[0] - pn[0] * hw, b[1] - pn[1] * hw]], SILVER, ow * 0.6); break;
    }
    case "shield": {
      const c = pj(V3.add(off(hL, fwd, 0.1), V3.mul(up, 0.04 * s))), r = 0.30 * m, fx = 0.28 + 0.72 * Math.abs(F.view.torso.fz), col = F.S.shieldColor || "#8a2b2b";
      p.ell(c[0], c[1], r * fx, r, col, ow * 0.9); p.ell(c[0], c[1], r * fx * 0.82, r * 0.82, shade(col, 1.15), ow * 0.5); p.ell(c[0], c[1], r * fx * 0.2, r * 0.2, "#d9c27a", ow * 0.6); break;
    }
    case "flag": {
      const d = V3.norm(V3.add(V3.mul(up, 0.98), V3.mul(dirR, 0.02))), a = pj(off(hR, d, -0.45)), b = pj(off(hR, d, 0.95));
      band(a, b, "#6b5a44", 0.03);
      const back = V3.mul(fwd, -1), t = F.S.t || 0, w0 = off(hR, d, 0.92), w1 = off(hR, d, 0.58);
      const pts = []; for (let i = 0; i <= 6; i++) { const f = i / 6, wob = Math.sin(t * 6 + f * 4) * 0.05 * f; pts.push(pj(V3.add(V3.add(off(w0, back, 0.62 * f), V3.mul(up, wob * s)), V3.mul(right, 0)))); }
      for (let i = 6; i >= 0; i--) { const f = i / 6, wob = Math.sin(t * 6 + f * 4) * 0.05 * f; pts.push(pj(V3.add(V3.add(off(w1, back, 0.62 * f), V3.mul(up, wob * s)), V3.mul(right, 0)))); }
      p.shadedFill(pts, F.S.flagColor || "#b5302a", shade(F.S.flagColor || "#b5302a", 0.7), light, 100 * s, 0.3); p.poly(pts, null, ow * 0.6); break;
    }
    case "backpack": {
      const c = V3.add(F.W.pelvis, V3.mul(F.dirW([0, 0.28, -0.17]), s)), col = F.S.packColor || "#2d5d8a";
      quad(c, V3.mul(F.fr.cx, 0.17 * s), V3.mul(up, 0.24 * s), col);
      if (F.view.torso.fz > 0.25) for (const sd of [-1, 1]) { const sh = F.Q[sd < 0 ? "shL" : "shR"], a = [sh.x, sh.y], b = pj(V3.add(F.W[sd < 0 ? "shL" : "shR"], V3.mul(up, -0.30 * s))); p.line([a, b], shade(col, 0.8), 0.035 * m, true); }
      break;
    }
    case "briefcase": {
      const c = off(hR, up, -0.27), a = V3.mul(F.fr.cx, 0.19 * s), b = V3.mul(up, 0.14 * s);
      quad(c, a, b, "#5b3a24"); p.arc(...pj(V3.add(c, V3.mul(up, 0.15 * s))), 0.07 * m, 0.04 * m, 180, 360, 0.016 * m, "#2a1c10"); break;
    }
    case "bag": {
      const c = V3.add(F.W.pelvis, V3.mul(F.dirW([0.3, 0.2, 0.02]), s));
      quad(c, V3.mul(F.fr.cx, 0.14 * s), V3.mul(up, 0.12 * s), F.S.bagColor || "#6a5a3a");
      p.line([[F.Q.shR.x, F.Q.shR.y], pj(c)], "#3a3022", 0.02 * m, false); break;
    }
    case "box": {
      const c = V3.mul(V3.add(hL, hR), 0.5), w = Math.max(0.36, V3.len(V3.sub(hR, hL)) / s + 0.08);
      const P4 = quad(V3.add(c, V3.mul(fwd, 0.1 * s)), V3.mul(F.fr.cx, (w / 2) * s), V3.mul(up, 0.15 * s), "#b98d56");
      p.line([m2(P4[0], P4[3], 0.5), m2(P4[1], P4[2], 0.5)], "#e8d8b8", 0.02 * m, false); break;
    }
  }
};

/** Build a HERO card actor from a skeleton. The NATIVE arms reach real 3D targets (S.arms.R = {wld:[x,y,z], grip:'wrap'}), props sit in the hands.
 *  Returns the actor for actorsAt() plus .F (hands, reach, gap, world joints) so the story can place 3D props: holdAt('wineGlass', a.F.hands.R.pos). */
export const actorOf = (C, S, ctx, extra = {}) => {
  const F = figure(C, S, ctx), keys = Object.keys(F.Q);
  const key = C.o.jacket + C.seed + "|" + keys.map((n) => Math.round(F.Q[n].x * 2) + "," + Math.round(F.Q[n].y * 2)).join(";") + "|" + F.expr + F.blink + (S.carry ? [].concat(S.carry).join("+") : "") + (F.view.head.fx > 0 ? "r" : "l") + Math.round(F.view.head.fz * 8);
  return { key, draw: (p) => drawFigure(p, F, extra.drawOpts), x: S.pos[0], y: S.pos[1], z: S.pos[2], s: S.s || 1, F, ...extra };
};
