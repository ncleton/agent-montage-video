#!/usr/bin/env node
// La réponse du chargé d'affaires à une demande de feu vert, pendant un tournage (Nicolas, 27/11/2026) : le chargé
// d'affaires du client Dubois Promotion dans le studio (celui que seed_gold_client.py a nommé dans
// data/studio-owners.json, Gaël Verger par défaut) autorise l'appel par l'action de Bigup qu'il aurait cliquée
// (« Autoriser l'appel », set_colleague_request go), avec son propre compte du studio.
//   node seed/feu_vert.mjs [go|intro|later]
// Échoue s'il n'a aucune demande en attente : le tournage s'arrête au lieu de filmer une fiche sans feu vert.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { as } from "./as.mjs";

const DATA = fileURLToPath(new URL("../data/", import.meta.url));
const answer = process.argv[2] ?? "go";
if (!["go", "intro", "later"].includes(answer)) { console.error("usage : node seed/feu_vert.mjs [go|intro|later]"); process.exit(2); }
const named = [...new Set(Object.values(JSON.parse(readFileSync(DATA + "studio-owners.json", "utf8")).companies ?? {}))];
if (named.length !== 1) { console.error("data/studio-owners.json doit nommer un seul chargé d'affaires : relancer seed/seed_gold_client.py."); process.exit(1); }
const manager = JSON.parse(readFileSync(DATA + "team.json", "utf8")).members.find((m) => m.sub === named[0]);
if (!manager) { console.error(named[0] + " absent de data/team.json."); process.exit(1); }
const who = manager.first_name + " " + manager.last_name;
const { requests } = await as(manager, "get_colleague_requests", { data: {} });
const request = requests.find((r) => r.answer === "waiting");
if (!request) { console.error("Aucune demande de feu vert en attente pour " + who + "."); process.exit(1); }
await as(manager, "set_colleague_request", { idempotency_key: crypto.randomUUID(),
  data: { siren: request.siren, client_row_id: request.client_row_id, action: answer, expected: request.id } });
console.log("Feu vert de " + who + " pour " + request.prospect + " (" + request.client + ") : " + answer);

