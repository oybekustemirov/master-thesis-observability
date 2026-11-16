import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Rectangle

plt.rcParams.update({"font.family": "DejaVu Serif", "font.size": 10, "axes.spines.top": False, "axes.spines.right": False})
C = {"A1": "#d9622b", "A2": "#2a78d6", "A3": "#1b9a6e", "HY": "#8a5cd6"}
MODES = ["A1 trigger+AQ", "A2 outbox", "A3 CDC", "HYBRID"]
COL = [C["A1"], C["A2"], C["A3"], C["HY"]]
DPI = 200

def save(name):
    plt.tight_layout(); plt.savefig(f"figures/{name}.png", dpi=DPI); plt.close()

def box(ax, x, y, w, h, text, color="black", lw=1.2, fs=8.5, fill=None, ls="-"):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.08", fc=fill or "white", ec=color, lw=lw, ls=ls))
    ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=fs)

def arrow(ax, x1, y1, x2, y2, label=None, color="black", ls="-"):
    ax.add_patch(FancyArrowPatch((x1, y1), (x2, y2), arrowstyle="-|>", mutation_scale=10, color=color, lw=1.2, ls=ls))
    if label:
        ax.text((x1 + x2) / 2, y1 + 0.16, label, ha="center", fontsize=7.5)

# Fig 2.1 transaction boundary --------------------------------------------------
fig, ax = plt.subplots(figsize=(9.8, 5.4)); ax.set_xlim(0, 12.6); ax.set_ylim(0, 6.2); ax.axis("off")
ax.text(3.9, 5.95, "Inside the business transaction", ha="center", fontweight="bold")
ax.text(9.7, 5.95, "After commit (asynchronous)", ha="center", fontweight="bold")
ax.plot([6.9, 6.9], [0.1, 5.7], ls=":", color="gray")
rows = [
    ("A1 trigger + AQ", C["A1"], "Trigger -> AQ enqueue\n(ON_COMMIT)", "fires", "Bridge: batch\ndequeue", "dequeue"),
    ("A2 outbox", C["A2"], "Outbox row\n(same transaction)", "app writes\n2nd row", "Relay polls table\nevery 200 ms", "poll"),
    ("A3 CDC", C["A3"], None, None, "Debezium / LogMiner", "reads\nredo log"),
    ("HYBRID", C["HY"], "Outbox row\n(same transaction)", "app writes\n2nd row", "Debezium\nEventRouter", "reads\nredo log"),
]
for i, (name, col, mid, l1, post, l2) in enumerate(rows):
    y = 4.55 - i * 1.4
    ax.text(0.05, y + 0.45, name, color=col, fontweight="bold", fontsize=9)
    box(ax, 1.9, y, 1.6, 0.9, "TXN_A1 write\n(commit)", col)
    if mid:
        arrow(ax, 3.5, y + 0.45, 4.7, y + 0.45, l1, col)
        risk = i == 0
        box(ax, 4.7, y, 2.0, 0.9, mid, "#a3302b" if risk else col, lw=2.4 if risk else 1.2)
        if risk: ax.text(5.7, y - 0.2, "F8: 40% of payments failed", ha="center", fontsize=7.5, color="#a3302b", fontweight="bold")
    else:
        box(ax, 4.7, y, 2.0, 0.9, "- nothing added -", "gray", ls="--", fs=8.5)
    arrow(ax, 6.7, y + 0.45, 7.9, y + 0.45, l2, col, ls=":" if "redo" in l2 else "-")
    box(ax, 7.9, y, 2.0, 0.9, post, col)
    arrow(ax, 9.9, y + 0.45, 10.9, y + 0.45, "publish", col)
    box(ax, 10.9, y + 0.1, 1.5, 0.7, "Kafka", col, fill="#f1f1f1")
save("fig-2-1-transaction-boundary")

# Fig 2.2 topology --------------------------------------------------------------
fig, ax = plt.subplots(figsize=(9.8, 5.4)); ax.set_xlim(0, 12.4); ax.set_ylim(0, 6.4); ax.axis("off")
ax.add_patch(Rectangle((0.1, 0.1), 12.2, 6.1, fc="none", ec="gray", ls="--", lw=1)); ax.text(0.3, 5.95, "Host (WSL2, 28 vCPU)", fontsize=8, color="gray")
box(ax, 0.5, 4.3, 1.9, 0.8, "k6 load\ngenerator"); box(ax, 0.5, 2.6, 1.9, 1.1, "Spring Boot\nservice :8095\n(outside compose)")
ax.add_patch(Rectangle((3.0, 0.5), 9.2, 5.1, fc="#f7f7f7", ec="gray", lw=1)); ax.text(3.2, 5.3, "docker compose network obsv-net", fontsize=8, color="gray")
box(ax, 3.4, 2.7, 2.8, 1.3, "Oracle AI Database\n26ai Free (CDB + PDB)\nARCHIVELOG,\nFORCE LOGGING", fs=7.8)
box(ax, 7.6, 4.1, 2.0, 0.8, "Kafka Connect\n+ Debezium 3.5.2", fs=8); box(ax, 7.6, 1.7, 2.0, 1.3, "Kafka (KRaft)\n3 brokers\nRF=3, min ISR=2", fs=8)
for k, t in enumerate(["Apicurio Registry", "Prometheus", "Grafana", "Kafka UI"]): box(ax, 10.2, 4.4 - k * 0.95, 1.8, 0.7, t, fs=8)
arrow(ax, 1.45, 4.3, 1.45, 3.7); ax.text(1.55, 3.95, "HTTP", fontsize=7.5)
arrow(ax, 2.4, 3.2, 3.4, 3.2, "JDBC")
arrow(ax, 6.2, 3.8, 7.6, 4.4, "LogMiner (A3, HYBRID)"); ax.texts[-1].set_position((5.7, 4.5))
arrow(ax, 6.2, 3.1, 7.6, 2.5, "AQ bridge (A1)"); ax.texts[-1].set_position((6.35, 2.2))
arrow(ax, 8.6, 4.1, 8.6, 3.0); ax.text(8.75, 3.5, "publish", fontsize=7.5)
ax.plot([1.45, 1.45, 8.0], [2.6, 1.1, 1.1], color="black", lw=1.2); arrow(ax, 8.0, 1.1, 8.0, 1.7)
ax.text(4.0, 1.2, "producer: outbox relay, naive variants B1/B2", fontsize=7.5)
save("fig-2-2-topology")

# Fig 3.1 latency ---------------------------------------------------------------
import numpy as np
fig, ax = plt.subplots(figsize=(8, 4.2)); w = 0.2; xs = np.arange(3)
data = {"A1 trigger+AQ": [6, 13, 1017], "A2 outbox": [128, 231, 1279], "A3 CDC": [3362, 6751, 8177], "HYBRID": [3186, 5804, 7539]}
for k, (m, v) in enumerate(data.items()):
    b = ax.bar(xs + (k - 1.5) * w, v, w, label=m, color=COL[k])
    for xi, vi in zip(xs + (k - 1.5) * w, v): ax.text(xi, vi * 1.12, f"{vi:,}", ha="center", fontsize=6.5, rotation=90)
ax.set_yscale("log"); ax.set_ylim(3, 40000); ax.set_xticks(xs); ax.set_xticklabels(["p50", "p95", "p99"]); ax.set_ylabel("End-to-end latency, ms (log scale)"); ax.legend(frameon=False, fontsize=8)
save("fig-3-1-latency")

# Fig 3.2 redo ------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(6.5, 3.6)); v = [171.4, 110.4, 0.7, 84.0]
ax.bar(MODES, v, color=COL)
for i, vi in enumerate(v): ax.text(i, vi + 3, f"+{vi}%" + (" (n.s.)" if i == 2 else ""), ha="center", fontsize=8)
ax.set_ylabel("Redo amplification vs control, %"); ax.set_ylim(0, 195)
save("fig-3-2-redo")

# Fig 3.3 loss F11 and F8 -------------------------------------------------------
fig, axs = plt.subplots(1, 2, figsize=(9, 3.6))
axs[0].bar(MODES, [0, 69.0, 0, 69.0], color=COL); axs[0].set_title("F11: writer bypasses the application", fontsize=9)
for i, vi in enumerate([0, 69.0, 0, 69.0]): axs[0].text(i, vi + 2, f"{vi}%", ha="center", fontsize=8)
axs[0].set_ylabel("Events lost, %"); axs[0].set_ylim(0, 85); axs[0].tick_params(axis="x", labelsize=7)
axs[1].bar(MODES, [40.0, 0, 0, 0], color=COL); axs[1].set_title("F8: capture path broken", fontsize=9)
for i, vi in enumerate([40.0, 0, 0, 0]): axs[1].text(i, vi + 1.5, f"{vi}%", ha="center", fontsize=8)
axs[1].set_ylabel("Business requests failed, %"); axs[1].set_ylim(0, 50); axs[1].tick_params(axis="x", labelsize=7)
save("fig-3-3-faults")

# Fig 3.4 C2 --------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(6.5, 3.8)); x = np.array([0, 0.364, 0.728, 1.469]); y = np.array([4.5, 11.2, 13.4, 24.3])
ax.scatter(x, y, color=C["A3"], zorder=3, label="measured"); xl = np.linspace(0, 1.55, 20); ax.plot(xl, 5.02 + 13.01 * xl, color="black", lw=1, label="fit: 5.02 + 13.01 x")
ax.set_xlabel("Discarded redo, GB"); ax.set_ylabel("Mining cost, CPU-seconds"); ax.legend(frameon=False)
save("fig-3-4-c2")

# Fig 4.1 holders ---------------------------------------------------------------
fig, ax = plt.subplots(figsize=(8, 3.6))
names = ["Bank queue", "Customer", "External party", "Committee calendar", "Bank staff working", "Automated"]; sh = [35.5, 25.4, 23.4, 13.2, 1.9, 0.5]
colors = ["#eb6834", "#2a78d6", "#1baf7a", "#eda100", "#101317", "#9aa1a9"]
ax.barh(names[::-1], sh[::-1], color=colors[::-1])
for i, s in enumerate(sh[::-1]): ax.text(s + 0.5, i, f"{s}%", va="center", fontsize=8)
ax.set_xlabel("Share of elapsed calendar time, % (synthetic model)"); ax.set_xlim(0, 42)
save("fig-4-1-holders")

# Fig 4.2 traced case -----------------------------------------------------------
steps = [("Entry", 1.3, "#eb6834"), ("Documents", 20.9, "#2a78d6"), ("Checks", 0.1, "#9aa1a9"), ("Valuation", 100.2, "#1baf7a"), ("Underwriting", 147.2, "#eb6834"),
         ("Committee wait", 22.5, "#eda100"), ("Decision", 0.4, "#101317"), ("Rework", 43.4, "#eb6834"), ("Committee wait 2", 4.2, "#eda100"), ("Decision 2", 0.6, "#101317"),
         ("Insurance+notary", 20.1, "#1baf7a"), ("Signing", 22.4, "#2a78d6"), ("Disbursement", 49.4, "#eb6834")]
fig, ax = plt.subplots(figsize=(9, 3.3)); t = 0
for n, h, c in steps:
    ax.barh(0, h, left=t, color=c, edgecolor="white", lw=0.5)
    if h > 40: ax.text(t + h / 2, 0, f"{n}\n{h:.0f} h", ha="center", va="center", fontsize=6.8, color="white")
    t += h
ax.set_yticks([]); ax.set_xlabel("Elapsed hours (total 432.8 h = 18.0 days)"); ax.set_xlim(0, t)
handles = [Rectangle((0, 0), 1, 1, color=c) for c in ["#eb6834", "#2a78d6", "#1baf7a", "#eda100", "#9aa1a9"]]
ax.legend(handles, ["Bank-staff stages (queue + work; work is 5.3 h of 432.8 h)", "Customer", "External", "Committee", "Automated"], ncol=2, fontsize=7, frameon=False, loc="upper center", bbox_to_anchor=(0.5, 1.42))
save("fig-4-2-traced-case")
print("ok")
