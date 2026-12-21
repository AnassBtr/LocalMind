"use strict";
const $ = (id) => document.getElementById(id);
const chats = [[]];
let current = 0,
  pending = false;
function draw() {
  const log = $("log");
  log.replaceChildren();
  $("list").replaceChildren();
  chats.forEach((chat, i) => {
    const b = document.createElement("button");
    b.textContent = chat[0]?.content || "New conversation";
    b.className = i === current ? "active" : "";
    b.onclick = () => {
      current = i;
      draw();
    };
    $("list").append(b);
  });
  if (!chats[current].length)
    log.innerHTML =
      '<div class="welcome"><b>✳</b><h1>What’s on your mind?</h1><p>Conversations stay in memory until this tab closes.</p></div>';
  for (const { role, content } of chats[current]) {
    const el = document.createElement("article");
    el.className = role;
    el.textContent = content;
    log.append(el);
  }
  log.scrollTop = log.scrollHeight;
  $("send").disabled = pending || !$("model").value;
  $("export").disabled = !chats[current].length;
}
$("refresh").onclick = async () => {
  $("model").replaceChildren();
  draw();
  try {
    const r = await fetch("/models");
    if (!r.ok) throw Error();
    for (const model of await r.json()) $("model").add(new Option(model, model));
    $("status").textContent = $("model").value
      ? "Local server connected"
      : "Install a local model in Ollama.";
  } catch {
    $("status").textContent = "Start Ollama and the Node server, then refresh.";
  }
  draw();
};
$("new").onclick = () => {
  chats.push([]);
  current = chats.length - 1;
  draw();
};
$("ask").onsubmit = async (e) => {
  e.preventDefault();
  const content = $("prompt").value.trim(),
    chat = chats[current];
  if (!content || pending || !$("model").value) return;
  chat.push({ role: "user", content });
  $("prompt").value = "";
  pending = true;
  $("status").textContent = "Generating…";
  draw();
  try {
    const r = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: $("model").value, messages: chat.slice(-12) }),
    });
    if (!r.ok) throw Error();
    chat.push({ role: "assistant", content: await r.json() });
    $("status").textContent = "Reply complete";
  } catch {
    $("status").textContent = "No reply. Check Ollama and try again.";
  } finally {
    pending = false;
    draw();
  }
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([chats[current].map((m) => "## " + m.role + "\n\n" + m.content).join("\n\n")], {
      type: "text/markdown",
    }),
  );
  a.download = "conversation.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("refresh").click();
