"use strict";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

async function load() {
  const res = await fetch("data/status.json");
  if (!res.ok) throw new Error("status.json: " + res.status);
  const data = await res.json();

  document.getElementById("updated").textContent =
    "Last updated " + data.updated + " · " + data.headline;

  const books = document.getElementById("books");
  for (const book of data.books) {
    const card = el("article", "card");
    card.append(el("h3", null, book.name));
    card.append(el("p", "big", book.equity));
    card.append(el("p", null, "Benchmark: " + book.benchmark));
    card.append(el("p", null, book.note));
    books.append(card);
  }

  const skills = document.getElementById("skills");
  for (const skill of data.skills) {
    const row = document.createElement("tr");
    row.append(el("td", null, skill.name));
    row.append(el("td", null, skill.source));
    const statusCell = document.createElement("td");
    statusCell.append(el("span", "badge " + skill.badge, skill.status));
    row.append(statusCell);
    row.append(el("td", null, skill.verdict));
    skills.append(row);
  }

  const phases = document.getElementById("phases");
  for (const phase of data.phases) {
    const card = el("article", "card");
    card.append(el("h3", null, phase.name));
    card.append(el("p", null, phase.detail));
    phases.append(card);
  }
}

load().catch((err) => {
  document.getElementById("updated").textContent =
    "Could not load status data (" + err.message + ").";
});
