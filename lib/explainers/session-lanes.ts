// Steps of "refresh-race" and "token-reuse": two actors send a refresh token to the session kept in Redis.
// Source: backendTesis auth/sessions.py (ROTATE_SCRIPT). Revoking on reuse is RFC 9700 4.14.2, not implemented there.
import { UI, type Locale } from "./common.ts";

export type Lane = {
  /** 0 at the client, 1 waiting on the way, 2 at Redis */
  at: 0 | 1 | 2;
  token: string;
  mark: "" | "pass" | "fail";
  status: "" | "200" | "401";
};

export type LaneStep = {
  id: string;
  caption: string;
  top: Lane;
  bottom: Lane;
  /** jti that Redis holds as current; null when the session was deleted */
  stored: string | null;
};

const lane = (at: Lane["at"], token: string, mark: Lane["mark"] = "", status: Lane["status"] = ""): Lane => ({ at, token, mark, status });

export const RACE = {
  en: {
    ...UI.en,
    legend: "Two requests renew with the same refresh token at once",
    cover: "Two refreshes, one token",
    switchLabel: "Lua script",
    lanes: ["Request 1", "Request 2"],
    stored: "current jti",
    deleted: "deleted",
    note: "Illustration. With the script off you see the race written with separate commands, which is not the API code.",
    captions: {
      start: "Two requests arrive with the same refresh token, A.",
      readOff: "Both read Redis and see that A is current.",
      passOff: "Both pass the check before either one writes.",
      writeOff: "The first saves B and the second overwrites it with C.",
      endOff: "Both get 200, but B is already useless.",
      readOn: "Redis runs the script for one request at a time.",
      passOn: "The first compares A, matches and saves B.",
      writeOn: "The second compares A against B and fails.",
      endOn: "One gets 200 and the other 401.",
    },
  },
  es: {
    ...UI.es,
    legend: "Dos peticiones renuevan a la vez con el mismo refresh token",
    cover: "Dos refresh, un token",
    switchLabel: "Script Lua",
    lanes: ["Petición 1", "Petición 2"],
    stored: "jti vigente",
    deleted: "borrada",
    note: "Ilustración. Con el script apagado ves la carrera escrita con comandos separados, que no es el código de la API.",
    captions: {
      start: "Dos peticiones llegan con el mismo refresh token, A.",
      readOff: "Las dos leen Redis y ven que A está vigente.",
      passOff: "Las dos pasan la comparación antes de que alguna escriba.",
      writeOff: "La primera guarda B y la segunda lo pisa con C.",
      endOff: "Las dos reciben 200, pero B ya quedó inservible.",
      readOn: "Redis ejecuta el script de una petición a la vez.",
      passOn: "La primera compara A, coincide y guarda B.",
      writeOn: "La segunda compara A contra B y no coincide.",
      endOn: "Una recibe 200 y la otra 401.",
    },
  },
} as const;

export function refreshRaceSteps(locale: Locale, script: boolean): LaneStep[] {
  const c = RACE[locale].captions;
  const start: LaneStep = { id: "start", caption: c.start, top: lane(0, "A"), bottom: lane(0, "A"), stored: "A" };
  if (!script) {
    return [
      start,
      { id: "read", caption: c.readOff, top: lane(2, "A"), bottom: lane(2, "A"), stored: "A" },
      { id: "pass", caption: c.passOff, top: lane(2, "A", "pass"), bottom: lane(2, "A", "pass"), stored: "A" },
      { id: "write", caption: c.writeOff, top: lane(2, "A", "pass"), bottom: lane(2, "A", "pass"), stored: "C" },
      { id: "end", caption: c.endOff, top: lane(0, "B", "fail", "200"), bottom: lane(0, "C", "pass", "200"), stored: "C" },
    ];
  }
  return [
    start,
    { id: "read", caption: c.readOn, top: lane(2, "A"), bottom: lane(1, "A"), stored: "A" },
    { id: "pass", caption: c.passOn, top: lane(2, "A", "pass"), bottom: lane(1, "A"), stored: "B" },
    { id: "write", caption: c.writeOn, top: lane(0, "B", "pass", "200"), bottom: lane(2, "A", "fail"), stored: "B" },
    { id: "end", caption: c.endOn, top: lane(0, "B", "pass", "200"), bottom: lane(0, "A", "fail", "401"), stored: "B" },
  ];
}

export const REUSE = {
  en: {
    ...UI.en,
    legend: "What happens when a stolen refresh token is used twice",
    cover: "A stolen, reused token",
    switchLabel: "Revoke on reuse",
    lanes: ["Owner", "Attacker"],
    stored: "current jti",
    deleted: "deleted",
    note: "Illustration. Off is how the API works today; revoking on reuse is what RFC 9700 asks for and is not implemented.",
    captions: {
      start: "Someone copies the owner's refresh token A.",
      steal: "The attacker renews first and gets B.",
      reuse: "The owner renews with A, already used.",
      answerOff: "The API answers 401 and the session stays alive.",
      endOff: "The attacker keeps renewing: the session is theirs.",
      answerOn: "Seeing the reuse, the script deletes the session.",
      endOn: "Both are out and must sign in again.",
    },
  },
  es: {
    ...UI.es,
    legend: "Qué pasa cuando un refresh token robado se usa dos veces",
    cover: "Token robado y reusado",
    switchLabel: "Revocar ante reuso",
    lanes: ["Dueño", "Atacante"],
    stored: "jti vigente",
    deleted: "borrada",
    note: "Ilustración. Apagado es como funciona hoy la API; revocar ante reuso es lo que pide la RFC 9700 y no está implementado.",
    captions: {
      start: "Alguien copia el refresh token A del dueño.",
      steal: "El atacante renueva primero y recibe B.",
      reuse: "El dueño renueva con A, que ya se usó.",
      answerOff: "La API responde 401 y la sesión sigue viva.",
      endOff: "El atacante sigue renovando: ya tiene la sesión.",
      answerOn: "Al ver el reuso, el script borra la sesión.",
      endOn: "Los dos quedan fuera y toca iniciar sesión.",
    },
  },
} as const;

export function tokenReuseSteps(locale: Locale, revoke: boolean): LaneStep[] {
  const c = REUSE[locale].captions;
  const owner401 = lane(0, "A", "fail", "401");
  const common: LaneStep[] = [
    { id: "start", caption: c.start, top: lane(0, "A"), bottom: lane(0, "A"), stored: "A" },
    { id: "steal", caption: c.steal, top: lane(0, "A"), bottom: lane(2, "A", "pass"), stored: "B" },
    { id: "reuse", caption: c.reuse, top: lane(2, "A"), bottom: lane(0, "B", "pass", "200"), stored: "B" },
  ];
  if (!revoke) {
    return [
      ...common,
      { id: "answer", caption: c.answerOff, top: owner401, bottom: lane(0, "B", "pass", "200"), stored: "B" },
      { id: "end", caption: c.endOff, top: owner401, bottom: lane(2, "B", "pass"), stored: "C" },
    ];
  }
  return [
    ...common,
    { id: "answer", caption: c.answerOn, top: lane(2, "A", "fail"), bottom: lane(0, "B", "pass", "200"), stored: null },
    { id: "end", caption: c.endOn, top: owner401, bottom: lane(0, "B", "fail", "401"), stored: null },
  ];
}
