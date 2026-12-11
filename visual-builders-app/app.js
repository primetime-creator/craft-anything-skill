"use strict";

const $ = (s) => document.querySelector(s);
const state = { files: {}, blueprint: null, current: "html" };
const STEPS = ["scan", "blueprint", "rebuild", "done"];

function step(name, mode) {
  const li = document.querySelector(`[data-step="${name}"]`);
  if (li) li.className = mode;
}

function setStep(active) {
  STEPS.forEach((s, i) => {
    if (i < STEPS.indexOf(active)) step(s, "ok");
    else if (s === active) step(s, "on");
    else step(s, "");
  });
}

function showPane() {
  const t = state.current;
  const text =
    t === "blueprint" ? JSON.stringify(state.blueprint, null, 2) : state.files[t] || "";
  $("#pane").textContent = text || "(empty)";
  const name = t === "blueprint" ? "blueprint.json" : t === "css" ? "styles.css" : "index.html";
  const dl = $("#dl");
  dl.textContent = "Download " + name;
  dl.setAttribute("download", name);
  dl.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
}

document.querySelectorAll(".tab").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("on"));
    btn.classList.add("on");
    state.current = btn.dataset.t;
    showPane();
  })
);

$("#copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("#pane").textContent);
  $("#copy").textContent = "Copied ✓";
  setTimeout(() => ($("#copy").textContent = "Copy current file"), 1500);
});

$("#go").addEventListener("click", async () => {
  const url = $("#url").value.trim();
  const key = $("#key").value.trim();
  const model = $("#model").value;

  if (!$("#own").checked) return alert("Only rebuild sites you own or have permission to rebuild.");
  if (!/^https?:\/\//.test(url)) return alert("Enter a full URL starting with https://");
  if (!key) return alert("Paste your Mistral API key (console.mistral.ai → API Keys).");

  const go = $("#go");
  go.disabled = true;
  go.textContent = "Working…";
  $("#progress").hidden = false;
  $("#out").hidden = true;

  try {
    setStep("scan");
    const scan = await fetch("/api/scan?url=" + encodeURIComponent(url)).then(async (r) => {
      if (!r.ok) throw new Error("Scan failed: " + (await r.text()));
      return r.json();
    });

    setStep("blueprint");
    const built = await fetch("/api/build", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": key },
      body: JSON.stringify({ ...scan, model }),
    }).then(async (r) => {
      if (!r.ok) throw new Error("Build failed: " + (await r.text()));
      return r.json();
    });

    state.blueprint = built.blueprint;
    state.files = built.files || {};
    setStep("done");
    $("#out").hidden = false;
    showPane();
  } catch (err) {
    alert(String(err.message || err));
    STEPS.forEach((s) => step(s, ""));
  } finally {
    go.disabled = false;
    go.textContent = "Rebuild it";
  }
});
