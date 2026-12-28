/* The rules of North vs Up, and nothing else.
 *
 * One pure function: `execute(state, command)`, which is `validate` then apply.
 * An illegal command is a value; the state handed in is never touched. Nothing
 * here reads a clock, a network or Math.random — randomness is the seed carried
 * in the state, so a run replays exactly from its seed and its command log.
 *
 * Section numbers point at rulebook.md, rules version
 * R29, which is the authority.
 */

import { behaviourOf, type BehaviourContext, type ChoiceAnswer } from "./cards/behaviours";
import {
  canFlip,
  cannotFlee,
  capReached,
  costOf,
  costOverrideSpentBy,
  drawTargetFor,
  enterableRooms,
  exhaustPreventedBy,
  exhaustXPreventedBy,
  inLastStand,
  lockedOut,
  payOptions,
  playedStats,
  stairwellsOnOffer,
  stairwellUnlocked,
  statPool,
  thresholdIsMet,
} from "./queries";
import { buildFloor, emptyTurnRecord, returnRoomsToSupply, TOP_FLOOR } from "./setup";
import type {
  HeldMoment,
  Card,
  CardId,
  Challenge,
  Character,
  Command,
  DomainEvent,
  GameState,
  GoodStuffSpread,
  LoggedPhase,
  LevelUpReveal,
  LevelUpTail,
  Pending,
  Pile,
  Rejection,
  RejectionCode,
  Result,
  Room,
  RoomEffect,
  RoomId,
  Stat,
  Threshold,
  UnfinishedPlay,
} from "./types";
import { CorruptStateError } from "./types";
import {
  CHARACTERS,
  clearFreePlays,
  clearPlayDiscount,
  dealBadStuff,
  drawOne,
  discard,
  discardFromHand,
  exhaustFromPlay,
  exhaustOne,
  goDown,
  outOfCards,
  other,
  oweExhaust,
  payCostFromHand,
  earnGoodStuff,
  gainToDiscard,
  giveGoodStuff,
  playerOf,
  scrap,
  scrapFromHand,
  inRandomOrder,
  shuffleIntoDeck,
  spendFreePlay,
  spendPlayDiscount,
  standing,
  takeFrom,
  takeFromPlay,
  withPlayer,
} from "./verbs";

/** A card effect that feeds itself would loop forever; this is the tripwire. */
const TRIGGER_LIMIT = 500;

const reject = (code: RejectionCode, message: string): Rejection => ({ code, message });

/**
 * design/web-game/spec.md: `Command` is "switched exhaustively with a `never`
 * default." TypeScript proves that at compile time; this is what backs the
 * promise up at runtime, for a command that reached here from outside the
 * type system — a saved run from before a command was renamed or removed,
 * for instance. See design/cli-sim/spec.md, replay: that is how a rules
 * change that broke a saved run is meant to show itself, not as a silent
 * no-op.
 */
function assertNever(command: never): never {
  throw new CorruptStateError(
    `Unrecognized command: ${JSON.stringify(command)}. A saved run from an older rules version may not replay.`,
  );
}

/* ==========================================================================
   Validation — "would this be legal?", asked without running anything.
   ========================================================================== */

export function validate(state: GameState, command: Command): Rejection | null {
  if (state.phase === "GameOver") {
    return reject("GameIsOver", "The run is over.");
  }
  if (state.pending) return validateAnswer(state.pending, command);

  switch (command.type) {
    case "CHOOSE_CHARACTER":
    case "CHOOSE_PILE":
    case "CHOOSE_STAT":
    case "CHOOSE_OUTCOME":
    case "CHOOSE_CARDS":
    case "CHOOSE_DRAW":
    case "ORDER_CARDS":
    case "TAKE_REWARD":
    case "CHOOSE_ROOM":
    case "EXHAUST_CARD":
      return reject("NoPendingChoice", "Nothing is waiting to be answered.");

    case "FLIP_ROOM": {
      if (state.phase !== "Turn Start") return wrongPhase(state, "flip a room");
      if (!canFlip(state)) {
        return reject("FloorDeckEmpty", "The floor deck is empty.");
      }
      return null;
    }

    case "GO_TO_STAIRWELL": {
      if (state.phase !== "Turn Start") return wrongPhase(state, "go to the Stairwell");
      const refused = stairwellRefusal(state, command.roomId);
      if (refused) return refused;
      return command.bottom.length === 0
        ? null
        : reject("NotAnOption", "No rooms are revealed: name only the Stairwell.");
    }

    case "PLAY_CARD": {
      if (state.phase !== "Play") return wrongPhase(state, "play a card");
      const c = command.character;
      const p = playerOf(state, c);
      if (p.down) return reject("CharacterIsDown", `${c} is Down.`);
      if (lockedOut(state, c)) {
        return reject("LockedOut", `Lockstep: ${c} played the last card and waits for their partner.`);
      }
      if (capReached(state)) {
        return reject("CapReached", `Cap: the play zone already holds ${String(state.rules.capLimit)} cards.`);
      }
      const card = p.hand.find((x) => x.id === command.cardId);
      if (!card) return reject("NotInHand", `That card is not in ${c}'s hand.`);

      const cost = costOf(state, c, card);
      if (command.payWith.length !== cost) {
        return reject(
          "WrongPayment",
          `${card.name} costs ${String(cost)}; ${String(command.payWith.length)} offered.`,
        );
      }
      const offered = new Set(command.payWith);
      if (offered.size !== command.payWith.length) {
        return reject("WrongPayment", "The same card was offered twice.");
      }
      if (offered.has(command.cardId)) {
        return reject("CannotPayWithThat", "A card cannot pay for itself.");
      }
      const payable = new Set(payOptions(state, c, command.cardId).map((x) => x.id));
      for (const id of command.payWith) {
        if (!payable.has(id)) return reject("CannotPayWithThat", `That card cannot pay this cost.`);
      }
      return null;
    }

    case "END_PLAY": {
      if (state.phase !== "Play") return wrongPhase(state, "end the play phase");
      return null;
    }

    default:
      return assertNever(command);
  }
}

/** Why the team may not go to this set-aside Stairwell right now, or null when they may. */
function stairwellRefusal(state: GameState, roomId: RoomId): Rejection | null {
  if (stairwellsOnOffer(state).some((r) => r.id === roomId)) return null;
  if (state.heldRoom) {
    return reject("NotAnOption", `You are still facing ${state.heldRoom.name}.`);
  }
  if (!state.stairwells.some((r) => r.id === roomId)) {
    return reject("NotAnOption", "No Stairwell by that name is set aside.");
  }
  if (!stairwellUnlocked(state)) {
    return reject(
      "NotAnOption",
      `Clear ${String(state.rules.stairwellAfterCleared)} rooms on this floor before going to the Stairwell.`,
    );
  }
  return reject("NotAnOption", "The Stairwell may be chosen once the rooms are revealed.");
}

function wrongPhase(state: GameState, what: string): Rejection {
  return reject("WrongPhase", `Cannot ${what} during the ${state.phase} phase.`);
}

function validateAnswer(pending: Pending, command: Command): Rejection | null {
  const waiting = reject("AwaitingChoice", `Waiting on: ${pending.prompt}`);
  switch (command.type) {
    case "CHOOSE_CHARACTER":
      if (pending.kind !== "ChooseCharacter") return waiting;
      return pending.options.includes(command.character)
        ? null
        : reject("NotAnOption", `${command.character} is not one of the options.`);

    case "CHOOSE_PILE":
      if (pending.kind !== "ChoosePile") return waiting;
      return pending.options.includes(command.pile)
        ? null
        : reject("NotAnOption", `${command.pile} is not one of the options.`);

    case "CHOOSE_OUTCOME":
      if (pending.kind !== "ChooseOutcome") return waiting;
      return Number.isInteger(command.index) && command.index >= 0 && command.index < pending.options.length
        ? null
        : reject("NotAnOption", `${String(command.index + 1)} is not one of the outcomes.`);

    case "CHOOSE_STAT":
      if (pending.kind !== "ChooseStat") return waiting;
      return pending.options.includes(command.stat)
        ? null
        : reject("NotAnOption", `${command.stat} is not one of the options.`);

    case "CHOOSE_CARDS": {
      if (pending.kind === "ChooseGoodStuff") {
        const [only, ...extra] = command.cardIds;
        if (only === undefined) return null;
        if (extra.length > 0) return reject("NotAnOption", "Choose 1 or none.");
        return pending.options.some((x) => x.id === only)
          ? null
          : reject("NotAnOption", "That card was not revealed.");
      }
      if (pending.kind === "ChooseBottom") {
        const shown = new Set(pending.cards.map((x) => x.id));
        if (new Set(command.cardIds).size !== command.cardIds.length) {
          return reject("NotAnOption", "The same card was chosen twice.");
        }
        return command.cardIds.every((id) => shown.has(id))
          ? null
          : reject("NotAnOption", "That card was not revealed.");
      }
      if (pending.kind !== "ChooseCards") return waiting;
      const chosen = new Set(command.cardIds);
      if (chosen.size !== command.cardIds.length) {
        return reject("NotAnOption", "The same card was chosen twice.");
      }
      const options = new Set<CardId | RoomId>(pending.options.map((x) => x.id));
      for (const id of chosen) {
        if (!options.has(id)) return reject("NotAnOption", "That card was not offered.");
      }
      const wanted = Math.min(pending.count, pending.options.length);
      if (command.cardIds.length === wanted) return null;
      if (pending.optional && command.cardIds.length === 0) return null;
      return reject("NotAnOption", `Choose ${String(wanted)}.`);
    }

    case "CHOOSE_DRAW": {
      if (pending.kind !== "ChooseDraw") return waiting;
      if (command.character === null) {
        return command.count === 0
          ? null
          : reject("NotAnOption", "To draw nothing, choose none.");
      }
      return pending.options.some(
        (o) => o.character === command.character && o.count === command.count,
      )
        ? null
        : reject("NotAnOption", "That draw is not on offer.");
    }

    case "ORDER_CARDS": {
      if (pending.kind !== "OrderCards") return waiting;
      const want = [...pending.cards.map((x) => x.id)].sort();
      const got = [...command.cardIds].sort();
      const same = want.length === got.length && want.every((id, i) => id === got[i]);
      return same ? null : reject("NotAnOption", "Order every card that was shown, once each.");
    }

    case "CHOOSE_ROOM": {
      if (pending.kind !== "ChooseRoom") return waiting;
      if (!pending.options.some((r) => r.id === command.roomId)) {
        return reject("NotAnOption", "That room was not revealed.");
      }
      const enterable = enterableRooms(pending);
      if (!enterable.some((r) => r.id === command.roomId)) {
        return reject("NotAnOption", `Ambush: enter ${enterable.map((r) => r.name).join(" or ")}.`);
      }
      if (!pending.ordersRest) {
        return command.bottom.length === 0
          ? null
          : reject("NotAnOption", "The other revealed rooms go to the bottom in a random order: name only the room to enter.");
      }
      const want = pending.options
        .filter((r) => r.id !== command.roomId)
        .map((r) => r.id)
        .sort();
      const got = [...command.bottom].sort();
      const same = want.length === got.length && want.every((id, i) => id === got[i]);
      return same
        ? null
        : reject("NotAnOption", "Put every other revealed room on the bottom, once each.");
    }

    case "GO_TO_STAIRWELL": {
      if (pending.kind !== "ChooseRoom") return waiting;
      if (!(pending.stairwells ?? []).some((r) => r.id === command.roomId)) {
        return reject("NotAnOption", "That Stairwell is not on offer.");
      }
      if (!pending.ordersRest) {
        return command.bottom.length === 0
          ? null
          : reject("NotAnOption", "The revealed rooms go to the bottom in a random order: name only the Stairwell.");
      }
      const want = pending.options.map((r) => r.id).sort();
      const got = [...command.bottom].sort();
      const same = want.length === got.length && want.every((id, i) => id === got[i]);
      return same ? null : reject("NotAnOption", "Put every revealed room on the bottom, once each.");
    }

    case "EXHAUST_CARD":
      if (pending.kind !== "ChooseExhaust") return waiting;
      if (command.cardId === null) {
        return pending.deck > 0 ? null : reject("NotAnOption", "The deck is empty.");
      }
      return pending.options.some((x) => x.id === command.cardId)
        ? null
        : reject("NotAnOption", "That card is not in the hand or the discard pile.");

    case "TAKE_REWARD":
      if (pending.kind !== "TakeReward") return waiting;
      if (command.cardId === null) return null;
      return pending.cards.some((x) => x.id === command.cardId)
        ? null
        : reject("NotOffered", "That card was not revealed.");

    default:
      return waiting;
  }
}

/* ==========================================================================
   The engine
   ========================================================================== */

/**
 * One command's worth of events, how many of them `settle` has already
 * resolved, and the event index each card most recently arrived in hand or
 * the play zone at — unset for a card that was already there before this
 * command started.
 */
interface Run {
  readonly events: DomainEvent[];
  settled: number;
  readonly enteredAt: Map<CardId, number>;
}

/** The events a card or room produced, each marked with whose text made it happen. */
const causedBy = (events: readonly DomainEvent[], source: string): DomainEvent[] =>
  events.map((e) => (e.source === undefined ? { ...e, source } : e));

const fromSource = (source: string | undefined): { source?: string } =>
  source === undefined ? {} : { source };

/** Mark everything pushed since `from` as caused by `source`. */
function attribute(run: Run, from: number, source: string): void {
  for (let i = from; i < run.events.length; i++) {
    const e = run.events[i];
    if (e) run.events[i] = causedBy([e], source)[0] ?? e;
  }
}

export function execute(state: GameState, command: Command): Result {
  const reason = validate(state, command);
  if (reason) return { ok: false, reason };
  const run: Run = { events: [], settled: 0, enteredAt: new Map() };
  let next = settle(apply(state, command, run), run);
  // A card played during Play can earn Good Stuff (Crowbar); its spread is
  // revealed once the play has finished. Outcome's own drain does the same.
  if (next.phase === "Play") {
    next = offerQueuedQuestion(offerGoodStuff(offerExhaust(next, run), run));
  }
  if (next.phase === "GameOver") closeOpenPhase(state, run);
  else announceLastStand(state, next, run);
  return { ok: true, state: next, events: run.events };
}

/**
 * `rules.lastStand`: last stand is a state read off the piles, so entering and
 * leaving it is announced by comparing them before and after the command.
 */
function announceLastStand(before: GameState, after: GameState, run: Run): void {
  if (after.rules.lastStand === "off") return;
  for (const c of CHARACTERS) {
    const was = inLastStand(before, c);
    const is = inLastStand(after, c);
    if (was === is) continue;
    run.events.push({ type: is ? "LAST_STAND_BEGAN" : "LAST_STAND_ENDED", character: c });
  }
}

/** A run that ends mid-phase still closes that phase, just before the game-over line. */
function closeOpenPhase(before: GameState, run: Run): void {
  let open: LoggedPhase | null = before.phase === "GameOver" ? null : before.phase;
  for (const e of run.events) {
    if (e.type === "PHASE_STARTED") open = e.phase;
    else if (e.type === "CLEANUP_BEGAN") open = "Cleanup";
    else if (e.type === "PHASE_ENDED") open = null;
  }
  const over = run.events.findIndex((e) => e.type === "GAME_OVER");
  if (open === null || over < 0) return;
  run.events.splice(over, 0, { type: "PHASE_ENDED", phase: open });
}

function apply(state: GameState, command: Command, run: Run): GameState {
  switch (command.type) {
    case "FLIP_ROOM":
      return flipRoom(state, run);
    case "GO_TO_STAIRWELL":
      return state.pending
        ? enterStairwellAfterReveal(state, command.roomId, command.bottom, run)
        : flipRoom(state, run, command.roomId);
    case "PLAY_CARD":
      return playCard(state, command.character, command.cardId, command.payWith, run);
    case "END_PLAY":
      return endPlay(state, run);
    case "CHOOSE_CHARACTER":
      return answerCharacter(state, command.character, run);
    case "CHOOSE_PILE":
      return answerPile(state, command.pile, run);
    case "CHOOSE_STAT":
      return answerStat(state, command.stat, run);
    case "CHOOSE_OUTCOME":
      return answerOutcome(state, command.index, run);
    case "CHOOSE_CARDS":
      return answerCards(state, command.cardIds, "cards", run);
    case "CHOOSE_DRAW":
      return answerDraw(state, command.character, command.count, run);
    case "ORDER_CARDS":
      return answerCards(state, command.cardIds, "order", run);
    case "TAKE_REWARD":
      return answerReward(state, command.cardId, run);
    case "CHOOSE_ROOM":
      return enterRoom(state, command.roomId, command.bottom, run);
    case "EXHAUST_CARD":
      return answerExhaust(state, command.cardId, run);
    default:
      return assertNever(command);
  }
}

/* ------------------------------------------------------ this-turn triggers */

/** Every card that can hear an event: in either hand, or in the play zone. */
function listeners(state: GameState): readonly BehaviourContext[] {
  const out: BehaviourContext[] = [];
  for (const c of CHARACTERS) {
    for (const card of playerOf(state, c).hand) out.push({ card, character: c, zone: "hand" });
  }
  for (const played of state.playZone) {
    out.push({ card: played.card, character: played.owner, zone: "playZone" });
  }
  return out;
}

/**
 * Resolve every card reaction to the events emitted since the last settle,
 * in order. Each reaction finishes, along with anything it sets off, before
 * the next listener hears the event. A reaction can put a character Down,
 * which ends the run right there.
 */
function settle(state: GameState, run: Run): GameState {
  const from = run.settled;
  const to = run.events.length;
  run.settled = to;
  // Every arrival in this batch is already in `state`, so a card drawn last
  // must not hear the draws before it.
  trackEntries(run, from, to);
  let s = state;
  for (let i = from; i < to; i++) {
    if (s.phase === "GameOver") return s;
    const event = run.events[i];
    if (event) s = hear(s, run, event, (id) => heldSince(run, id, i));
  }
  return s;
}

function hear(
  state: GameState,
  run: Run,
  event: DomainEvent,
  hears: (id: CardId) => boolean,
): GameState {
  let s = state;
  for (const ctx of listeners(s)) {
    if (s.phase === "GameOver") return s;
    if (!hears(ctx.card.id) || !stillThere(s, ctx)) continue;
    const onEvent = behaviourOf(ctx.card.name)?.onEvent;
    if (!onEvent) continue;
    const step = onEvent(event, s, ctx);
    run.events.push(...causedBy(step.events, ctx.card.name));
    if (run.events.length > TRIGGER_LIMIT) {
      throw new CorruptStateError("A card trigger is feeding itself.");
    }
    s = settle(step.state, run);
  }
  return s;
}

/** Whether a listener is still where it was when the event happened. */
function stillThere(state: GameState, ctx: BehaviourContext): boolean {
  const zone =
    ctx.zone === "hand" ? playerOf(state, ctx.character).hand : state.playZone.map((p) => p.card);
  return zone.some((x) => x.id === ctx.card.id);
}

/** A card arriving in hand or the play zone — the moment a `Holding:` effect starts hearing events. */
function trackEntries(run: Run, from: number, to: number): void {
  for (let i = from; i < to; i++) {
    const event = run.events[i];
    if (
      event?.type === "CARD_DRAWN" ||
      event?.type === "CARD_TO_HAND" ||
      event?.type === "CARD_PLAYED"
    ) {
      run.enteredAt.set(event.card.id, i);
    }
  }
}

/** Whether a card was already in its zone before the event at `index` — false for the arrival itself. */
function heldSince(run: Run, cardId: CardId, index: number): boolean {
  const entered = run.enteredAt.get(cardId);
  return entered === undefined || entered < index;
}

/**
 * A bare `Exhaust X` line: X cards from that character's hand, deck or
 * discard pile, into the Exhaust pile. Rooms print it as their punishment and
 * some cards print it as their own cost. The line only owes the cards;
 * `offerExhaust` has them picked. `fromDeck` is the `Exhaust X cards from your
 * deck` shape (Heavy).
 *
 * This is the only shape a card can turn off. `Discard X cards from your
 * hand` names its zone, and so does cleanup and paying a cost — none of
 * those is an `Exhaust X` line, so a card that stops `Exhaust X` does not
 * stop them.
 */
function printedExhaust(
  state: GameState,
  c: Character,
  amount: number,
  cause: string,
  run: Run,
  fromDeck = false,
): GameState {
  const stoppedBy = exhaustXPreventedBy(state, c);
  if (stoppedBy) {
    run.events.push({ type: "EXHAUST_PREVENTED", character: c, amount, by: stoppedBy });
    return state;
  }
  return oweExhaust(state, c, amount, cause, fromDeck);
}

const withOwed = (state: GameState, exhaustOwed: GameState["thisTurn"]["exhaustOwed"]): GameState => ({
  ...state,
  thisTurn: { ...state.thisTurn, exhaustOwed },
});

/**
 * Carry out the owed Exhausts, oldest first, until one needs a decision; then
 * ask it as a `ChooseExhaust`. A card goes without asking when it is the only
 * answer: the deck alone holds cards, or everything left must go. An
 * `Exhaust X cards from your deck` line takes the top of the deck, the discard
 * pile reshuffled when it runs out, and asks for hand cards only once both are
 * empty. A character who runs out of cards goes Down (rulebook, Going Down).
 * Does nothing while another question is waiting.
 */
function offerExhaust(state: GameState, run: Run): GameState {
  let s = state;
  for (;;) {
    if (s.pending || s.phase === "GameOver") return s;
    const [head, ...rest] = s.thisTurn.exhaustOwed;
    if (!head) return s;
    const c = head.character;
    const p = playerOf(s, c);
    if (p.down || head.amount <= 0) {
      s = withOwed(s, rest);
      continue;
    }
    if (head.preventable) {
      const stoppedBy = exhaustXPreventedBy(s, c);
      if (stoppedBy) {
        run.events.push({ type: "EXHAUST_PREVENTED", character: c, amount: head.amount, by: stoppedBy, source: head.cause });
        s = withOwed(s, rest);
        continue;
      }
    }
    if (inLastStand(s, c) && s.rules.lastStandExhaust === "down") {
      // `rules.lastStand` (ticket 17 as amended): "A character is Down when
      // something would Exhaust a card from their empty deck".
      s = goDown(withOwed(s, rest), c, `${head.cause}: Exhausted in last stand`, run.events);
      continue;
    }
    if (outOfCards(s, c)) {
      s = goDown(withOwed(s, rest), c, `${head.cause}: no cards left to Exhaust`, run.events);
      continue;
    }

    const loose = head.fromDeck ? p.hand : [...p.hand, ...p.discard];
    const deck = head.fromDeck ? p.deck.length + p.discard.length : p.deck.length;
    const forced: Card | "deck" | null =
      deck > 0 && (head.fromDeck || loose.length === 0)
        ? "deck"
        : loose.length + deck <= head.amount
          ? (loose[0] ?? "deck")
          : null;
    if (forced === null) {
      const remaining = head.amount;
      return {
        ...s,
        pending: {
          kind: "ChooseExhaust",
          prompt: `${c}: Exhaust ${String(remaining)} (${head.cause}). Pick a card from your hand or discard pile, or the top of your deck.`,
          character: c,
          options: loose,
          deck: p.deck.length,
          remaining,
          source: null,
        },
      };
    }
    s = exhaustOwedCard(s, forced, run);
  }
}

/** Exhaust one card for the head of `exhaustOwed`, and put its character Down if that was their last. */
function exhaustOwedCard(state: GameState, from: Card | "deck", run: Run): GameState {
  const [head, ...rest] = state.thisTurn.exhaustOwed;
  if (!head) throw new CorruptStateError("Exhausted a card nobody owed.");
  const at = run.events.length;
  let s = exhaustOne(state, head.character, from, head.cause, run.events);
  attribute(run, at, head.cause);
  s = withOwed(s, head.amount > 1 ? [{ ...head, amount: head.amount - 1 }, ...rest] : rest);
  if (s.phase !== "GameOver" && outOfCards(s, head.character)) {
    s = goDown(s, head.character, `${head.cause}: Exhausted the last card`, run.events);
  }
  return s;
}

/** Answer a `ChooseExhaust`: that card, or the top of the deck for null; then carry on with what was waiting. */
function answerExhaust(state: GameState, cardId: CardId | null, run: Run): GameState {
  const pending = state.pending;
  if (pending?.kind !== "ChooseExhaust") {
    throw new CorruptStateError("No Exhaust is waiting on that answer.");
  }
  const card = cardId === null ? "deck" : pending.options.find((x) => x.id === cardId);
  if (!card) throw new CorruptStateError("Exhausted a card that was not offered.");
  const s = exhaustOwedCard({ ...state, pending: null }, card, run);
  if (s.phase === "GameOver") return s;
  const drained = drain(settle(s, run), run);
  const askedInStepOne = state.phase === "Turn Start";
  if (askedInStepOne && drained.phase === "Turn Start" && !drained.pending) {
    return finishTurnStart(drained, run);
  }
  return drained;
}

/* ------------------------------------------------------------ Turn Start */

/**
 * Rulebook, Each Turn, Turn Start, step 1: resolve `At Turn Start` effects
 * (Corrosive Acid) of the cards held now. If an Exhaust asks which card, the
 * state rests on that question and `answerExhaust` carries on to `revealRooms`
 * once it is answered.
 */
function flipRoom(state: GameState, run: Run, stairwell?: RoomId): GameState {
  if (stairwell === undefined && !canFlip(state)) throw new CorruptStateError("Flipped an empty floor deck.");

  run.events.push({ type: "PHASE_STARTED", phase: "Turn Start" });
  // `rules.badStuffPoolEmpty`: an Exhaust owed for the empty pool at Cleanup is carried into the turn, not dropped.
  const carried =
    state.rules.badStuffPoolEmpty === "nothing" ? [] : state.thisTurn.exhaustOwed.filter((o) => o.preventable);
  const reset: GameState = {
    ...state,
    turn: state.turn + 1,
    Red: { ...state.Red, drewThisTurn: 0 },
    Gray: { ...state.Gray, drewThisTurn: 0 },
    thisTurn: {
      ...emptyTurnRecord(),
      ...(carried.length > 0 ? { exhaustOwed: carried } : {}),
      ...(stairwell === undefined ? {} : { stairwellBound: stairwell }),
    },
  };
  return finishTurnStart(reset, run);
}

/**
 * Step 1 to the reveal: each held `At Turn Start` line, then any Exhaust that
 * line owes, then step 2. Stops on a question; the answer calls this again and
 * `turnStartDone` keeps the lines already resolved from firing twice.
 */
function finishTurnStart(state: GameState, run: Run): GameState {
  const held = heldLines(state, "turnStart", run);
  if (held.phase === "GameOver" || held.pending) return held;
  const owed = offerExhaust(held, run);
  if (owed.phase === "GameOver" || owed.pending) return owed;
  return revealRooms(owed, run);
}

/**
 * Rulebook, Each Turn, Turn Start, step 2: reveal the top 3 rooms of the floor
 * deck, or all that remain. With one left there is nothing to choose, so it is
 * entered at once; this is how a Stairwell left alone must be fought.
 */
function revealRooms(started: GameState, run: Run): GameState {
  // `rules.stairwellFlee: "forbidden"`: a Stairwell the team did not beat is faced again; nothing is revealed.
  if (started.heldRoom) {
    const held = started.heldRoom;
    run.events.push({ type: "ROOM_FLIPPED", room: held });
    return faceRoom({ ...started, heldRoom: null, activeRoom: held, phase: "Play" }, held, false, run);
  }
  // Issue #344, `rules.stairwell: "chosen"`: the team goes to the Stairwell instead of revealing rooms.
  const bound = started.thisTurn.stairwellBound;
  if (bound !== undefined) return enterStairwell(started, bound, run);

  const revealed = started.floorDeck.slice(0, started.rules.roomsRevealed);
  const [only] = revealed;
  if (!only) throw new CorruptStateError("Flipped an empty floor deck.");
  // `stairwellChoice: "afterReveal"`: the set-aside Stairwell is one more card to enter, unless an Ambush room takes the choice away.
  const offered =
    started.rules.stairwellChoice === "afterReveal" &&
    stairwellUnlocked(started) &&
    !revealed.some((r) => r.keywords.includes("Ambush"))
      ? started.stairwells
      : [];
  if (revealed.length === 1 && offered.length === 0) return enterRoom(started, only.id, [], run);

  run.events.push({ type: "ROOMS_REVEALED", rooms: revealed });
  return {
    ...started,
    pending: {
      kind: "ChooseRoom",
      prompt: offered.length > 0 ? "Enter which room, or go to the Stairwell?" : "Enter which room?",
      options: revealed,
      ordersRest: !started.simplified,
      ...(offered.length > 0 ? { stairwells: offered } : {}),
      source: null,
    },
  };
}

/**
 * Rulebook, Each Turn, Turn Start, steps 3 to 5: enter the chosen room, put
 * the other revealed rooms on the bottom of the floor deck in the order
 * given, then draw both hands to 5.
 */
function enterRoom(
  state: GameState,
  roomId: RoomId,
  bottom: readonly RoomId[],
  run: Run,
): GameState {
  const revealedCount = Math.min(state.rules.roomsRevealed, state.floorDeck.length);
  const revealed = state.floorDeck.slice(0, revealedCount);
  const room = revealed.find((r) => r.id === roomId);
  if (!room) throw new CorruptStateError("Entered a room that was not revealed.");
  const [toBottom, ordered] = passRooms(state, revealed.filter((r) => r.id !== roomId), bottom);

  run.events.push({ type: "ROOM_FLIPPED", room });
  if (toBottom.length > 0) run.events.push({ type: "ROOMS_TO_BOTTOM", rooms: toBottom });
  const entered: GameState = {
    ...ordered,
    pending: null,
    floorDeck: [...state.floorDeck.slice(revealedCount), ...toBottom],
    activeRoom: room,
    phase: "Play",
  };
  return faceRoom(entered, room, true, run);
}

/** Step 4, Pass the rest: the rooms not entered, in the order named, or in an order from the seed in a simplified game. */
function passRooms(
  state: GameState,
  passed: readonly Room[],
  named: readonly RoomId[],
): readonly [readonly Room[], GameState] {
  if (state.simplified) return inRandomOrder(state, passed);
  const inOrder = named.map((id) => {
    const r = passed.find((x) => x.id === id);
    if (!r) throw new CorruptStateError("Put a room on the bottom that was not revealed.");
    return r;
  });
  return [inOrder, state];
}

/** Issue #344, `rules.stairwell: "chosen"`: take a set-aside Stairwell as the Active Room. */
function enterStairwell(state: GameState, roomId: RoomId, run: Run): GameState {
  const room = state.stairwells.find((r) => r.id === roomId);
  if (!room) throw new CorruptStateError("Went to a Stairwell that is not set aside.");
  run.events.push({ type: "ROOM_FLIPPED", room });
  const entered: GameState = {
    ...state,
    pending: null,
    stairwells: state.stairwells.filter((r) => r.id !== roomId),
    activeRoom: room,
    phase: "Play",
  };
  return faceRoom(entered, room, true, run);
}

/** `stairwellChoice: "afterReveal"`: the team passes every revealed room and goes to the Stairwell. */
function enterStairwellAfterReveal(
  state: GameState,
  roomId: RoomId,
  bottom: readonly RoomId[],
  run: Run,
): GameState {
  const pending = state.pending;
  if (pending?.kind !== "ChooseRoom") throw new CorruptStateError("No rooms are revealed to pass.");
  const revealed = pending.options;
  const [toBottom, ordered] = passRooms(state, revealed, bottom);
  if (toBottom.length > 0) run.events.push({ type: "ROOMS_TO_BOTTOM", rooms: toBottom });
  const passedOn: GameState = {
    ...ordered,
    pending: null,
    floorDeck: [...state.floorDeck.slice(revealed.length), ...toBottom],
  };
  return enterStairwell(passedOn, roomId, run);
}

/**
 * The rest of Turn Start once a room is the Active Room: its On Enter line
 * (`entering` is false for a held Stairwell faced again, which is not entered
 * twice), then step 5, the draw, and on into Play.
 */
function faceRoom(entered: GameState, room: Room, entering: boolean, run: Run): GameState {
  const faced = settle(entered, run);
  if (faced.phase === "GameOver") return faced;
  const toxic = entering ? settle(enterToxic(faced, room, run), run) : faced;
  if (toxic.phase === "GameOver") return toxic;
  const drawn = settle(drawPhase(toxic, run), run);
  if (drawn.phase === "GameOver") return drawn;
  run.events.push({ type: "PHASE_ENDED", phase: "Turn Start" });
  run.events.push({ type: "PHASE_STARTED", phase: "Play" });
  return heldLines(queuePlayStart(drawn), "playStart", run);
}

function queuePlayStart(state: GameState): GameState {
  const queue = CHARACTERS.flatMap((c) =>
    playerOf(state, c)
      .hand.filter((x) => behaviourOf(x.name)?.onPlayStart)
      .map((x) => x.id),
  );
  return { ...state, thisTurn: { ...state.thisTurn, playStartQueue: queue } };
}

/**
 * Toxic (On Enter: Both players get Bad Stuff.): a room is entered when it is chosen as the
 * Active Room, so this lands in step 3, before the draw, and each Bad Stuff counts toward the hand.
 */
function enterToxic(state: GameState, room: Room, run: Run): GameState {
  if (!room.keywords.includes("Toxic")) return state;
  const from = run.events.length;
  const [order, shuffled] = bothInOrder(state);
  let s = shuffled;
  for (const c of order) s = dealBadStuff(s, punished(s, c), 1, run.events);
  attribute(run, from, room.name);
  return s;
}

const HELD_HOOK = {
  turnStart: (name: string) => behaviourOf(name)?.onTurnStart,
  playStart: (name: string) => behaviourOf(name)?.onPlayStart,
  cleanup: (name: string) => behaviourOf(name)?.onCleanup,
} as const;

interface HeldEffect {
  readonly card: Card;
  readonly character: Character;
}

/**
 * Who takes a punishment printed for `c`. `rules.downShare: "survivor"`
 * (design archive, ticket 14: "every room punishment falls on the survivor")
 * hands a Down character's share to their partner; otherwise it is `c`, and a
 * Down character's share is skipped by the verb that would carry it out.
 */
const punished = (state: GameState, c: Character): Character =>
  state.rules.down === "outForFloor" && state.rules.downShare === "survivor" && playerOf(state, c).down
    ? other(c)
    : c;

const isPunishment = (effect: RoomEffect): boolean =>
  effect.type === "ExhaustFromDeck" || effect.type === "DealBadStuff";

/** Red then Gray, or either order from the seed in a simplified game. */
const bothInOrder = (state: GameState): readonly [readonly Character[], GameState] =>
  state.simplified ? inRandomOrder(state, CHARACTERS) : [CHARACTERS, state];

/** Held cards whose line for this moment is still to resolve, Red's hand then Gray's. */
function heldEffects(state: GameState, moment: HeldMoment): readonly HeldEffect[] {
  const t = state.thisTurn;
  return CHARACTERS.flatMap((character) =>
    playerOf(state, character)
      .hand.filter((x) => {
        if (!HELD_HOOK[moment](x.name)) return false;
        if (moment === "turnStart") return !t.turnStartDone.includes(x.id);
        if (moment === "playStart") return t.playStartQueue.includes(x.id);
        return !t.cleanupDone.includes(x.id);
      })
      .map((card) => ({ card, character })),
  );
}

function fireHeld(state: GameState, moment: HeldMoment, effect: HeldEffect, run: Run): GameState {
  const t = state.thisTurn;
  const id = effect.card.id;
  const thisTurn =
    moment === "turnStart"
      ? { ...t, turnStartDone: [...t.turnStartDone, id] }
      : moment === "playStart"
        ? { ...t, playStartQueue: t.playStartQueue.filter((x) => x !== id) }
        : { ...t, cleanupDone: [...t.cleanupDone, id] };
  const hook = HELD_HOOK[moment](effect.card.name);
  const marked = { ...state, thisTurn };
  if (!hook) return marked;
  const step = hook(marked, { card: effect.card, character: effect.character, zone: "hand" });
  run.events.push(...causedBy(step.events, effect.card.name));
  return settle(step.state, run);
}

/**
 * Rulebook, Each Turn: when two or more effects would resolve at the same time, the
 * players choose the order. Fires held lines one at a time, asking the team which
 * is next while two or more different cards are waiting, in either hand. Stops on a
 * question; the answer calls the moment's walker again.
 */
function heldLines(state: GameState, moment: HeldMoment, run: Run): GameState {
  let s = state;
  for (;;) {
    const effects = heldEffects(s, moment);
    const [first] = effects;
    if (!first) {
      if (moment === "playStart" && s.thisTurn.playStartQueue.length > 0) {
        return { ...s, thisTurn: { ...s.thisTurn, playStartQueue: [] } };
      }
      return s;
    }
    const seen = new Set<string>();
    const options = effects.filter((e) => {
      if (seen.has(e.card.name)) return false;
      seen.add(e.card.name);
      return true;
    });
    if (effects.length > 1 && s.simplified) {
      const [[next], advanced] = inRandomOrder(s, effects);
      if (!next) throw new CorruptStateError("No held effect is waiting to fire.");
      s = fireHeld(advanced, moment, next, run);
      if (s.phase === "GameOver" || s.pending) return s;
      continue;
    }
    if (options.length > 1) {
      const names = options.map((e) => `${e.card.name} (${e.character})`).join(", ");
      return {
        ...s,
        pending: {
          kind: "ChooseCards",
          prompt: `Which resolves next: ${names}?`,
          character: first.character,
          options: options.map((e) => e.card),
          count: 1,
          optional: false,
          source: null,
          heldOrder: { moment },
        },
      };
    }
    s = fireHeld(s, moment, first, run);
    if (s.phase === "GameOver" || s.pending) return s;
  }
}

function resumeHeld(state: GameState, moment: HeldMoment, run: Run): GameState {
  if (moment === "turnStart") return finishTurnStart(state, run);
  if (moment === "playStart") return heldLines(state, "playStart", run);
  return cleanupHands(state, run);
}

function answerHeldOrder(
  state: GameState,
  moment: HeldMoment,
  options: readonly Card[],
  ids: readonly (CardId | RoomId)[],
  run: Run,
): GameState {
  const chosen = options.find((x) => x.id === ids[0]);
  const character = chosen && CHARACTERS.find((c) => playerOf(state, c).hand.some((x) => x.id === chosen.id));
  if (!chosen || !character) throw new CorruptStateError("Ordered a held card that is not in hand.");
  const s = fireHeld({ ...state, pending: null }, moment, { card: chosen, character }, run);
  if (s.phase === "GameOver" || s.pending) return s;
  return resumeHeld(s, moment, run);
}

/**
 * Step 5, Draw up to five: both characters draw until holding 5, all at once —
 * no opening draw, no alternating turns, no decision to make, so this never
 * pauses on its own (see `types.ts`, `Phase`: `Turn Start` covers all the steps).
 * Nothing here settles: effects triggered by these draws resolve after both have drawn.
 */
function drawPhase(state: GameState, run: Run): GameState {
  let s = state;
  for (const c of CHARACTERS) {
    s = drawToCap(s, c, run);
    if (s.phase === "GameOver") return s;
  }
  return s;
}

function drawToCap(state: GameState, c: Character, run: Run): GameState {
  let s = state;
  for (;;) {
    const p = playerOf(s, c);
    // A Down character is skipped by the draw (rulebook, Going Down; `rules.down: "outForFloor"`).
    if (p.down) return s;
    if (p.hand.length >= drawTargetFor(s)) return s;
    // With cards in hand and none left to draw, the draw stops short (rulebook, Going Down).
    if (p.hand.length > 0 && p.deck.length === 0 && p.discard.length === 0) return s;
    s = drawOne(s, c, run.events, false, true);
    if (s.phase === "GameOver") return s;
  }
}

/* ------------------------------------------------------------ Play */

function playCard(
  state: GameState,
  c: Character,
  cardId: Card["id"],
  payWith: readonly Card["id"][],
  run: Run,
): GameState {
  const p = playerOf(state, c);
  const card = p.hand.find((x) => x.id === cardId);
  if (!card) throw new CorruptStateError("Played a card that is not in hand.");
  const payment = payWith.flatMap((id) =>
    CHARACTERS.flatMap((owner) => {
      const found = playerOf(state, owner).hand.find((x) => x.id === id);
      return found ? [{ owner, card: found }] : [];
    }),
  );

  let s = state;
  // A one-shot cost override is used up here: Overcharged Battery's free play,
  // and nothing else — a card that already cost nothing never burns it.
  if (costOverrideSpentBy(s, c, card)) {
    s = spendFreePlay(s);
  }
  // Pivot: the very next card this character plays spends the charge.
  if (s.thisTurn.playDiscount[c] > 0) {
    s = spendPlayDiscount(s, c);
  }

  // Each payment card goes to its owner's discard pile (Scrapped under Corrosive). Paying is not Exhausting, so Zen Mode has nothing to stop.
  const from = run.events.length;
  const paid: Card[] = [];
  const corrosive = s.activeRoom?.keywords.includes("Corrosive") ?? false;
  for (const owner of CHARACTERS) {
    const cards = payment.filter((x) => x.owner === owner).map((x) => x.card);
    if (cards.length === 0) continue;
    s = payCostFromHand(s, owner, cards);
    paid.push(...cards);
  }
  if (paid.length > 0) {
    run.events.push({ type: "COST_PAID", character: c, cards: paid, scrapped: corrosive });
  }

  // Bad Stuff is never put in the play zone and is not a played card: it stays in hand until its Play line has resolved, then is Scrapped from there.
  const inZone = card.kind !== "bad_stuff";
  if (inZone) {
    const after = playerOf(s, c);
    s = withPlayer(s, c, { ...after, hand: after.hand.filter((x) => x.id !== cardId) });
    s = { ...s, playZone: [...s.playZone, { owner: c, card }], thisTurn: { ...s.thisTurn, lastPlayer: c } };
    run.events.push({ type: "CARD_PLAYED", character: c, card });
  }
  const to = run.events.length;
  trackEntries(run, from, to);
  run.settled = to;

  const behaviour = behaviourOf(card.name);
  if (behaviour?.exhaustX !== undefined) {
    const at = run.events.length;
    const exhausted = printedExhaust(
      s,
      c,
      behaviour.exhaustX,
      card.name,
      run,
      behaviour.exhaustFromDeck === true,
    );
    attribute(run, at, card.name);
    s = settle(exhausted, run);
  }
  const onPlay = behaviour?.onPlay;
  if (onPlay && s.phase !== "GameOver") {
    const step = onPlay(s, { card, character: c, zone: inZone ? "playZone" : "hand" });
    run.events.push(...causedBy(step.events, card.name));
    s = settle(step.state, run);
  }
  s = scrapBadStuff(s, c, card, run);
  s = heavyExhaust(s, c, card, run);
  return finishPlay(s, run, {
    events: run.events.slice(from, to),
    listeners: presentSince(s, run, from),
  });
}

/**
 * Heavy (Whenever you play a card, Exhaust 1 from the top of your deck.): once the card's own
 * text has resolved, nothing left to ask. Every play counts, free ones and Stuff included.
 */
function heavyExhaust(state: GameState, c: Character, card: Card, run: Run): GameState {
  if (state.pending || state.phase === "GameOver") return state;
  if (!state.activeRoom?.keywords.includes("Heavy")) return state;
  const at = run.events.length;
  const next = printedExhaust(state, c, state.rules.heavyExhaust, "Heavy", run, true);
  attribute(run, at, card.name);
  return settle(next, run);
}

/** Bad Stuff prints "Play: Scrap this card.": it goes once nothing of its Play line is left to ask. */
function scrapBadStuff(state: GameState, c: Character, card: Card, run: Run): GameState {
  if (card.kind !== "bad_stuff" || state.pending || state.phase === "GameOver") return state;
  return scrapFromHand(state, c, card, run.events);
}

/** Every card that can hear events and has been where it is since before the event at `index`. */
function presentSince(state: GameState, run: Run, index: number): readonly CardId[] {
  return listeners(state)
    .filter((ctx) => heldSince(run, ctx.card.id, index))
    .map((ctx) => ctx.card.id);
}

/**
 * Paying for a card and playing it are heard once its own effect is done. An
 * effect waiting on a question keeps them in the state until it is answered.
 */
function finishPlay(state: GameState, run: Run, play: UnfinishedPlay): GameState {
  if (state.phase === "GameOver") return state;
  if (state.pending) return { ...state, unfinishedPlay: play };
  const since = run.events.length;
  const hears = (id: CardId) => play.listeners.includes(id) && heldSince(run, id, since);
  let s = state;
  for (const event of play.events) {
    if (s.phase === "GameOver") return s;
    s = hear(s, run, event, hears);
  }
  return s;
}

/* ------------------------------------------------------------ Outcome */

/**
 * A challenge is met when any of its thresholds is met (rulebook, Outcome).
 * When more than one is, only the lowest-printed met one resolves — the last
 * threshold in printed order that the pool still meets.
 */
function resolvedThresholdOf(state: GameState, challenge: Challenge): Threshold | null {
  let resolved: Threshold | null = null;
  for (const t of challenge.thresholds) if (thresholdIsMet(state, t)) resolved = t;
  return resolved;
}

interface RoomOutcome {
  readonly met: readonly Threshold[];
  readonly cleared: boolean;
  readonly ascends: boolean;
  readonly effects: readonly RoomEffect[];
  readonly waiting: readonly Threshold[];
}

/**
 * Each Turn, Outcome: the room is checked once, when both characters have stopped playing,
 * the same way whatever the room's printed type. Every met challenge resolves, but only
 * through its one chosen threshold — a Hazard's higher tier replaces its lower tier's
 * outcome, on that challenge, rather than adding to it. A different challenge on the same
 * card is untouched by that and resolves on its own.
 */
function roomOutcome(state: GameState, room: Room): RoomOutcome {
  const met = room.challenges
    .map((c) => resolvedThresholdOf(state, c))
    .filter((t): t is Threshold => t !== null);

  if (met.length === 0) {
    // Each Turn, Outcome: if no challenge is met, the characters Flee. Resolve the Flee line.
    // A room with no Flee line of its own Flees empty-handed, and does not Clear.
    return { met, cleared: room.flee.clears, ascends: false, effects: room.flee.effects, waiting: [] };
  }
  // A line that says "Flee this room for free" cannot un-Clear a room another
  // met challenge Cleared: Outcome's first sentence is that any met challenge Clears it.
  return {
    met,
    cleared: met.some((t) => t.clears),
    ascends: met.some((t) => t.ascends),
    effects: [],
    waiting: met.filter((t) => t.effects.length > 0),
  };
}

function endPlay(state: GameState, run: Run): GameState {
  const room = state.activeRoom;
  if (!room) throw new CorruptStateError("Ended a play phase with no room in the zone.");

  run.events.push({ type: "PHASE_ENDED", phase: "Play" });
  run.events.push({ type: "PHASE_STARTED", phase: "Outcome" });
  const outcome = roomOutcome(state, room);
  for (const threshold of outcome.met) {
    run.events.push({ type: "THRESHOLD_MET", room, threshold });
  }

  // Issue #344, `rules.stairwellFlee: "forbidden"`: "what if you couldn't flee the boss?"
  const stands = !outcome.cleared && outcome.met.length === 0 && cannotFlee(state, room);
  if (stands) {
    run.events.push({ type: "FLEE_FORBIDDEN", room });
    if (state.rules.stairwellStand === "runLost") {
      run.events.push({ type: "GAME_OVER", outcome: "Defeat" });
      return { ...state, phase: "GameOver", outcome: "Defeat" };
    }
  }

  let s: GameState = { ...state, activeRoom: null, phase: "Outcome" };
  if (outcome.cleared) {
    // A Cleared room is out of the game. Nobody counts that heap.
    run.events.push({ type: "ROOM_CLEARED", room });
    s = { ...s, cleared: [...s.cleared, room] };
  } else if (!stands) {
    run.events.push({ type: "ROOM_FLED", room });
    // `rules.lastStand` (ticket 17 as amended): a character is Down "when the
    // team Flees the room while that character is in last stand".
    for (const c of CHARACTERS) {
      if (s.phase !== "GameOver" && inLastStand(state, c)) s = goDown(s, c, "Fled while in last stand", run.events);
    }
  }
  // `rules.lastStand`: whoever is in last stand as the room is Cleared survives, and pays the exit cost at Cleanup.
  const survivors = outcome.cleared ? CHARACTERS.filter((c) => inLastStand(state, c)) : [];

  s = {
    ...s,
    resolution: {
      // `stairwellStand: "stay"` resolves nothing; `payFleeAndStay` resolves the Flee line as the price.
      effects: stands && state.rules.stairwellStand === "stay" ? [] : outcome.effects,
      waiting: outcome.waiting,
      roomEnded: outcome.cleared ? "Cleared" : stands ? "Held" : "Fled",
      room,
      ascends: outcome.ascends,
      pool: statPool(state),
      ...(survivors.length > 0 ? { lastStand: survivors } : {}),
    },
  };
  if (s.phase === "GameOver") return s;
  s = playEndEffects(s, run);
  if (s.phase === "GameOver") return s;
  s = settle(unstablePenalty(s, room, outcome, run), run);
  if (s.phase === "GameOver") return s;
  return drain(s, run);
}

/**
 * Unstable (Outcome phase: if you didn't meet the Scramble challenge, Exhaust 2.): both players,
 * on a Clear or a Flee alike. A Scramble challenge is one whose thresholds ask only for Scramble.
 * It is an `Exhaust X` line, so it follows the Empty deck rule and any card that prevents it.
 */
function unstablePenalty(state: GameState, room: Room, outcome: RoomOutcome, run: Run): GameState {
  if (!room.keywords.includes("Unstable")) return state;
  const scrambleOnly = (t: Threshold) => t.requires.oomph === 0 && t.requires.scramble > 0;
  const met = room.challenges.some(
    (c) => c.thresholds.every(scrambleOnly) && c.thresholds.some((t) => outcome.met.includes(t)),
  );
  if (met) return state;
  const from = run.events.length;
  const [order, shuffled] = bothInOrder(state);
  let s = shuffled;
  for (const c of order) s = printedExhaust(s, punished(s, c), state.rules.unstableExhaust, room.name, run);
  attribute(run, from, room.name);
  return s;
}

/**
 * A played card's own end-of-Play-phase line (Catch Your Breath): resolved once the
 * room's Clear/Flee is known, before Outcome's own effects and well before
 * Cleanup — see `onPlayEnd`.
 */
function playEndEffects(state: GameState, run: Run): GameState {
  let s = state;
  for (const played of s.playZone) {
    const onPlayEnd = behaviourOf(played.card.name)?.onPlayEnd;
    if (!onPlayEnd) continue;
    const step = onPlayEnd(s, { card: played.card, character: played.owner, zone: "playZone" });
    run.events.push(...causedBy(step.events, played.card.name));
    s = settle(step.state, run);
    if (s.phase === "GameOver") return s;
  }
  return offerQueuedQuestion(s);
}

/** Moves one waiting threshold's effects into the resolving list. */
function startOutcome(state: GameState, index: number): GameState {
  const resolution = state.resolution;
  const chosen = resolution?.waiting[index];
  if (!resolution || !chosen) throw new CorruptStateError("No outcome is waiting to resolve.");
  return {
    ...state,
    resolution: {
      ...resolution,
      effects: chosen.effects,
      waiting: resolution.waiting.filter((_, i) => i !== index),
    },
  };
}

const withEffects = (state: GameState, effects: readonly RoomEffect[]): GameState =>
  state.resolution ? { ...state, resolution: { ...state.resolution, effects } } : state;

function retarget(effect: RoomEffect, who: Character): RoomEffect {
  switch (effect.type) {
    case "ExhaustFromDeck":
      return { type: "ExhaustFromDeck", who, amount: effect.amount };
    case "DealBadStuff":
      return { type: "DealBadStuff", who, count: effect.count };
    case "TakeGoodStuff":
      return { type: "TakeGoodStuff", who, count: effect.count };
    case "LevelUp":
      return { type: "LevelUp", who };
    case "ScrapFromHandOrDiscard":
      return { type: "ScrapFromHandOrDiscard", who };
  }
}

/** Where "one" lands on a character, the effect printed as "the other" lands on the opposite one. */
function chosenOne(effects: readonly RoomEffect[], who: Character): readonly RoomEffect[] {
  const [head, next, ...rest] = effects;
  if (!head) return effects;
  const other = CHARACTERS.find((c) => c !== who);
  const after = next && next.who === "other" && other ? [retarget(next, other)] : next ? [next] : [];
  return [retarget(head, who), ...after, ...rest];
}

const scrapOptions = (state: GameState, c: Character): readonly Card[] => {
  const p = playerOf(state, c);
  return [...p.hand, ...p.discard];
};

/** Rulebook, Leveling Up: the Scrap may also come from the player's own side of the play zone. */
const levelUpScrapOptions = (state: GameState, c: Character): readonly Card[] => [
  ...scrapOptions(state, c),
  ...state.playZone.filter((p) => p.owner === c).map((p) => p.card),
];

const promptFor = (effect: RoomEffect): string => {
  switch (effect.type) {
    case "ExhaustFromDeck":
      return `Who Exhausts ${String(effect.amount)} from their deck?`;
    case "DealBadStuff":
      return "Who takes the Bad Stuff?";
    case "TakeGoodStuff":
      return "Who takes the Good Stuff?";
    case "LevelUp":
      return "Who Levels Up?";
    case "ScrapFromHandOrDiscard":
      return "Who may Scrap a card from their hand or discard pile?";
  }
};

function applyEffect(state: GameState, effect: RoomEffect, who: Character, run: Run): GameState {
  switch (effect.type) {
    case "ExhaustFromDeck":
      return printedExhaust(state, who, effect.amount, state.resolution?.room.name ?? "the room", run);
    case "DealBadStuff":
      return dealBadStuff(state, who, effect.count, run.events);
    case "TakeGoodStuff":
      return earnGoodStuff(state, who, effect.count, state.resolution?.room.name);
    case "LevelUp":
      throw new CorruptStateError("A Level Up is a pending choice, not an effect.");
    case "ScrapFromHandOrDiscard":
      throw new CorruptStateError("A Scrap offer is a pending choice, not an effect.");
  }
}

/**
 * Work through what the room owes, stopping at the first thing that needs a
 * decision. Where a line says *1 character*, the team chooses which one and
 * they take all of it — there is no splitting. A room's printed punishment can
 * Exhaust a character's deck and discard pile both empty, which ends the run
 * (rulebook, Going Down); the loop stops there rather than draining the rest
 * of a room's effects into a game that is already over.
 */
function drain(state: GameState, run: Run): GameState {
  let s = state;
  for (;;) {
    if (s.phase === "GameOver") return s;
    s = offerGoodStuff(offerExhaust(s, run), run);
    if (s.pending || s.phase === "GameOver") return s;
    const resolution = s.resolution;
    if (!resolution) return s;
    const head = resolution.effects[0];
    if (!head) {
      const [next, ...others] = resolution.waiting;
      if (!next) return finishTurn(s, run);
      if (others.every((t) => t.outcome === next.outcome)) {
        s = startOutcome(s, 0);
        continue;
      }
      if (s.simplified) {
        const [[first], advanced] = inRandomOrder(s, resolution.waiting);
        s = startOutcome(advanced, first ? resolution.waiting.indexOf(first) : 0);
        continue;
      }
      const options = resolution.waiting.map((t) => t.outcome);
      const list = options.map((o, i) => `${String(i + 1)}) ${o}`).join(" ");
      return {
        ...s,
        pending: { kind: "ChooseOutcome", prompt: `Which outcome resolves next: ${list}?`, options, source: null },
      };
    }
    const rest = resolution.effects.slice(1);

    if (head.type === "TakeGoodStuff" && head.who === "both") {
      // Rulebook, Keywords: `Get Good Stuff` — when both players get it from
      // the same outcome, both spreads are revealed before either chooses.
      for (const c of CHARACTERS) s = earnGoodStuff(s, c, head.count, resolution.room.name);
      s = withEffects(s, rest);
      continue;
    }

    if (head.type === "LevelUp" && head.who === "both") {
      const [order, advanced] = bothInOrder(withEffects(s, rest));
      s = advanced;
      const reveals = order.flatMap((c) => revealLevelUp(s, c, resolution.room.name, run));
      if (reveals.length === 0) continue;
      return askLevelUp(s, reveals, run);
    }

    if (head.who === "both") {
      const [order, advanced] = bothInOrder(s);
      const targets = isPunishment(head) ? order.map((c) => punished(advanced, c)) : order;
      s = withEffects(advanced, [...targets.map((c) => retarget(head, c)), ...rest]);
      continue;
    }
    if (head.who === "other") {
      s = withEffects(s, rest);
      continue;
    }
    if (head.who === "leastOomph" || head.who === "leastScramble") {
      // Whoever played less takes it without being asked; on a tie the team
      // picks among the players still standing, as for a "one" target.
      const stat = head.who === "leastOomph" ? "oomph" : "scramble";
      const red = playedStats(s, "Red")[stat];
      const gray = playedStats(s, "Gray")[stat];
      // With one character Down there is nobody to compare: it lands on the survivor (`rules.down: "outForFloor"`).
      if (red !== gray && standing(s).length === CHARACTERS.length) {
        s = withEffects(s, [retarget(head, red < gray ? "Red" : "Gray"), ...rest]);
        continue;
      }
      const options = standing(s);
      const only = options[0];
      if (!only) {
        s = withEffects(s, rest);
        continue;
      }
      if (options.length > 1) {
        return {
          ...s,
          pending: { kind: "ChooseCharacter", prompt: promptFor(head), options, source: null },
        };
      }
      s = withEffects(s, chosenOne(resolution.effects, only));
      continue;
    }
    if (head.who === "one") {
      const options = standing(s);
      const only = options[0];
      if (!only) {
        s = withEffects(s, rest);
        continue;
      }
      // Asking "who" is pointless when either answer reveals or offers
      // nothing: every standing character's reward pool is already empty,
      // or nobody standing holds a card to Scrap.
      const moot =
        (head.type === "LevelUp" && options.every((c) => s.pools[c].length === 0)) ||
        (head.type === "ScrapFromHandOrDiscard" &&
          options.every((c) => scrapOptions(s, c).length === 0));
      if (options.length > 1 && !moot) {
        return {
          ...s,
          pending: { kind: "ChooseCharacter", prompt: promptFor(head), options, source: null },
        };
      }
      s = withEffects(s, chosenOne(resolution.effects, only));
      continue;
    }

    if (head.type === "LevelUp") {
      s = withEffects(s, rest);
      const reveals = revealLevelUp(s, head.who as Character, resolution.room.name, run);
      if (reveals.length === 0) continue;
      return askLevelUp(s, reveals, run);
    }

    if (head.type === "ScrapFromHandOrDiscard") {
      const character = head.who;
      const options = playerOf(s, character).down ? [] : scrapOptions(s, character);
      s = withEffects(s, rest);
      if (options.length === 0) continue;
      return {
        ...s,
        pending: {
          kind: "ChooseCards",
          prompt: `${character} may Scrap a card from hand or discard pile?`,
          character,
          options,
          count: 1,
          optional: true,
          source: null,
        },
      };
    }

    const at = run.events.length;
    const applied = applyEffect(s, head, head.who, run);
    attribute(run, at, resolution.room.name);
    s = settle(applied, run);
    if (s.phase === "GameOver") return s;
    s = withEffects(s, rest);
  }
}

/* ------------------------------------------------------------ Cleanup */

/**
 * Cleanup's own one-time steps run once, guarded by the move into `Cleanup`
 * itself — a held card's own Cleanup question (Spore Cloud) can pause the
 * rest of cleanup on a `pending` and this is re-entered to resume, already
 * in `Cleanup`, so nothing before that guard may run twice.
 */
function finishTurn(state: GameState, run: Run): GameState {
  let s: GameState = state;
  if (s.phase !== "Cleanup") {
    s = outcomeEndEffects(s, run);
    if (s.phase === "GameOver") return s;
    // The resolution stays readable through cleanup: a card that asks whether the
    // room was Cleared reads it there. It is cleared at the end of the turn.
    s = { ...s, phase: "Cleanup", pending: null };

    // The Play phase is over, so a free play nobody used is gone: it discounts a
    // card played this turn or nothing at all.
    s = clearFreePlays(s);
    s = clearPlayDiscount(s);

    run.events.push({ type: "PHASE_ENDED", phase: "Outcome" });
    run.events.push({ type: "CLEANUP_BEGAN" });
    s = settle(s, run);
    if (s.phase === "GameOver") return s;
  }
  return cleanupHands(s, run);
}

/** A played card's own end-of-Outcome line (Riot Shield), once every Outcome effect has resolved. */
function outcomeEndEffects(state: GameState, run: Run): GameState {
  let s = state;
  for (const played of s.playZone) {
    const onOutcomeEnd = behaviourOf(played.card.name)?.onOutcomeEnd;
    if (!onOutcomeEnd) continue;
    const step = onOutcomeEnd(s, { card: played.card, character: played.owner, zone: "playZone" });
    run.events.push(...causedBy(step.events, played.card.name));
    s = settle(step.state, run);
    if (s.phase === "GameOver") return s;
  }
  return s;
}

/** A held card's own Cleanup line (Spore Cloud's discard, Faceful Of Slime), in the order the team chooses. */
function cleanupHands(state: GameState, run: Run): GameState {
  const s = heldLines(state, "cleanup", run);
  if (s.phase === "GameOver" || s.pending) return s;
  return finishCleanup(s, run);
}

/** The rest of Cleanup, once nothing held is still asking a question. */
function finishCleanup(state: GameState, run: Run): GameState {
  // `rules.lastStand`: surviving characters pay their exit cost first; this rests on a question while one has cards to pick.
  const survived = lastStandExit(state, run);
  if (survived.pending || survived.phase === "GameOver") return survived;

  const resolution = survived.resolution;
  const ascends = resolution?.ascends ?? false;
  let s = cleanupPiles(survived, run);
  if (s.phase === "GameOver") return s;
  s = fleeHand(s, run);
  if (s.phase === "GameOver") return s;

  if (resolution?.roomEnded === "Held") {
    // `rules.stairwellFlee: "forbidden"`: the Stairwell stays where it is, and is faced again next turn.
    run.events.push({ type: "ROOM_HELD", room: resolution.room });
    s = { ...s, heldRoom: resolution.room };
  }

  // Outcome: "then put the room card on the bottom of the Floor deck."
  if (resolution?.roomEnded === "Fled") {
    const relentless = resolution.room.keywords.includes("Relentless");
    const backAside =
      s.rules.stairwell === "chosen" &&
      resolution.room.kind === "stairwell" &&
      !(relentless && s.rules.stairwellRelentless === "floorDeck");
    if (backAside) {
      // Issue #344, `rules.stairwell: "chosen"`: a Fled Stairwell goes back where it was set aside.
      run.events.push({ type: "FLED_TO_SET_ASIDE", room: resolution.room });
      s = { ...s, stairwells: [...s.stairwells, resolution.room] };
    } else if (relentless) {
      // Relentless: a fled room goes on top of the Floor deck, not to the bottom.
      run.events.push({ type: "FLED_TO_TOP", room: resolution.room });
      s = { ...s, floorDeck: [resolution.room, ...s.floorDeck] };
    } else if (s.rules.fledRoom === "removed" && resolution.room.kind === "room") {
      // `rules.fledRoom: "removed"` (MACHINE-MADE proposal, rules.ts): a Fled Room is out of the floor.
      run.events.push({ type: "FLED_OUT_OF_FLOOR", room: resolution.room });
      s = { ...s, roomSupply: [...s.roomSupply, resolution.room] };
    } else {
      run.events.push({ type: "FLED_TO_BOTTOM", room: resolution.room });
      s = { ...s, floorDeck: [...s.floorDeck, resolution.room] };
    }
  }

  s = { ...s, resolution: null };
  run.events.push({ type: "PHASE_ENDED", phase: "Cleanup" });
  run.events.push({ type: "TURN_ENDED", turn: s.turn });

  // Each Turn, Outcome: an outcome that says Ascend runs Cleanup as normal first, then ends
  // the floor — a met threshold triggers this, whichever room printed it.
  if (ascends) {
    run.events.push({ type: "FLOOR_CLEARED", floor: s.floor });
    // "You win by clearing the final room on the Roof" (Winning and losing):
    // the Roof's Stairwell reads "You Win!" as an Ascend.
    if (s.floor >= TOP_FLOOR) {
      run.events.push({ type: "GAME_OVER", outcome: "Victory" });
      return { ...s, phase: "GameOver", outcome: "Victory", playZone: [] };
    }
    return ascend(s, run);
  }
  // `rules.down: "outForFloor"` (design archive, ticket 14): "If both characters are Down at
  // the beginning of a turn, there is no flip — the game ends there." Nothing happens between
  // the end of Cleanup and that check, so it is made here.
  if (s.rules.down === "outForFloor" && standing(s).length === 0) {
    run.events.push({ type: "GAME_OVER", outcome: "Defeat" });
    return { ...s, phase: "GameOver", outcome: "Defeat", playZone: [] };
  }
  return { ...s, phase: "Turn Start", playZone: [] };
}

/**
 * `rules.lastStand` (design archive, tickets 17 and 07): a character in last
 * stand when the room is Cleared survives. "At that cleanup, the cards that
 * would have been exhausted are instead shuffled back into their deck", less
 * the exit cost: "exiting a last stand costs 2 cards, taken off the
 * would-be-shuffled cards rather than paid on entry, so it is never
 * unpayable". The player picks the cards; with no more cards than the cost,
 * all of them go. Which cards "would have been exhausted" is
 * `rules.lastStandReturns`.
 */
function lastStandExit(state: GameState, run: Run): GameState {
  let s = state;
  for (;;) {
    const [c] = s.resolution?.lastStand ?? [];
    if (c === undefined) return s;
    if (playerOf(s, c).down) {
      s = withoutSurvivor(s, c);
      continue;
    }
    const returning = lastStandCards(s, c);
    const cost = Math.min(s.rules.lastStandExitCost, returning.length);
    if (cost === 0 || cost === returning.length) {
      s = payLastStandExit(s, c, cost === 0 ? [] : returning, run);
      continue;
    }
    return {
      ...s,
      pending: {
        kind: "ChooseCards",
        prompt: `${c} survives their last stand: Exhaust which ${String(cost)} of the cards coming back?`,
        character: c,
        options: returning,
        count: cost,
        optional: false,
        source: null,
        lastStandExit: { character: c },
      },
    };
  }
}

/** The cards a surviving character's last stand shuffles back, before the exit cost: `rules.lastStandReturns`. */
function lastStandCards(state: GameState, c: Character): readonly Card[] {
  const played = state.playZone.filter((p) => p.owner === c).map((p) => p.card);
  return state.rules.lastStandReturns === "handAndPlayZone" ? [...playerOf(state, c).hand, ...played] : played;
}

function withoutSurvivor(state: GameState, c: Character): GameState {
  const resolution = state.resolution;
  if (!resolution) return state;
  const { lastStand, ...rest } = resolution;
  const left = (lastStand ?? []).filter((x) => x !== c);
  return { ...state, resolution: left.length > 0 ? { ...rest, lastStand: left } : rest };
}

function payLastStandExit(state: GameState, c: Character, cost: readonly Card[], run: Run): GameState {
  const returning = lastStandCards(state, c);
  const paid = new Set(cost.map((x) => x.id));
  const back = returning.filter((x) => !paid.has(x.id));
  let s = takeFromPlay(takeFrom(state, c, "hand", returning), returning);
  run.events.push({ type: "LAST_STAND_SURVIVED", character: c, exhausted: cost, returned: back });
  const p = playerOf(s, c);
  for (const card of cost) run.events.push({ type: "CARD_EXHAUSTED", character: c, card });
  s = withPlayer(s, c, { ...p, exhaust: [...p.exhaust, ...cost] });
  s = shuffleIntoDeck(s, c, back, run.events);
  return settle(withoutSurvivor(s, c), run);
}

/**
 * `rules.fleeHand` (MACHINE-MADE proposal, rules.ts): "When you Flee, discard
 * your hand." Run at Cleanup once every held card's own Cleanup line has
 * resolved. A Stairwell that could not be Fled (`Held`) counts as a Flee.
 */
function fleeHand(state: GameState, run: Run): GameState {
  const rule = state.rules.fleeHand;
  const ended = state.resolution?.roomEnded;
  if (rule === "kept" || (ended !== "Fled" && ended !== "Held")) return state;
  let s = state;
  for (const c of CHARACTERS) {
    const hand = playerOf(s, c).hand;
    const thrown = rule === "discardedButBadStuff" ? hand.filter((x) => x.kind !== "bad_stuff") : hand;
    if (thrown.length > 0) s = discardFromHand(s, c, thrown, run.events);
  }
  return settle(s, run);
}

/** Each Turn, Cleanup: discard the play zone. The hand carries over untouched. */
function cleanupPiles(state: GameState, run: Run): GameState {
  let s = state;

  // Any played card that takes itself somewhere else. It has to happen
  // before the play zone is discarded, or a card returning to hand would be
  // discarded straight back out of it.
  for (const played of s.playZone) {
    const onCleanup = behaviourOf(played.card.name)?.onCleanup;
    if (!onCleanup) continue;
    const step = onCleanup(s, {
      card: played.card,
      character: played.owner,
      zone: "playZone",
    });
    run.events.push(...causedBy(step.events, played.card.name));
    s = settle(step.state, run);
    if (s.phase === "GameOver") return s;
  }

  // Then the play zone itself. Draining: Exhausted, not discarded. The room
  // is read from the resolution: endPlay has already taken it off the table.
  const draining = s.resolution?.room.keywords.includes("Draining") ?? false;
  for (const c of CHARACTERS) {
    const played = s.playZone.filter((x) => x.owner === c).map((x) => x.card);
    const stoppedBy = draining ? exhaustPreventedBy(s, c) : null;
    if (stoppedBy && played.length > 0) {
      run.events.push({ type: "EXHAUST_PREVENTED", character: c, amount: played.length, by: stoppedBy });
    }
    for (const card of played) {
      s = draining && !stoppedBy
        ? exhaustFromPlay(s, c, card, run.events)
        : discard(s, c, card, "playZone", run.events);
    }
  }
  return settle({ ...s, playZone: [] }, run);
}

/* ------------------------------------------------------ answering a choice */

function contextFor(state: GameState, pending: Pending): BehaviourContext | null {
  const source = pending.source;
  if (!source) return null;
  const zone = state.playZone.some((p) => p.card.id === source.card.id) ? "playZone" : "hand";
  return { card: source.card, character: source.character, zone };
}

function runChoice(state: GameState, answer: ChoiceAnswer, run: Run): GameState {
  const pending = state.pending;
  if (!pending) throw new CorruptStateError("Answered a choice that was not being asked.");
  const ctx = contextFor(state, pending);
  const play = state.unfinishedPlay;
  const cleared: GameState = { ...state, pending: null, unfinishedPlay: null };
  if (!ctx) return drain(cleared, run);

  const onChoice = behaviourOf(ctx.card.name)?.onChoice;
  if (!onChoice) throw new CorruptStateError(`${ctx.card.name} asked a question it cannot answer.`);
  const step = onChoice(answer, cleared, ctx);
  run.events.push(...causedBy(step.events, ctx.card.name));
  let s = settle(step.state, run);
  if (play) {
    s = scrapBadStuff(s, ctx.character, ctx.card, run);
    s = heavyExhaust(s, ctx.character, ctx.card, run);
    const stayed = new Set(presentSince(s, run, 0));
    s = finishPlay(s, run, { ...play, listeners: play.listeners.filter((id) => stayed.has(id)) });
  }
  if (s.pending || s.phase === "GameOver") return s;
  if (s.phase === "Play" && !s.resolution && s.thisTurn.playStartQueue.length > 0) {
    s = heldLines(s, "playStart", run);
    if (s.pending || s.phase === "GameOver") return s;
  }
  return drain(s, run);
}

function answerCharacter(state: GameState, character: Character, run: Run): GameState {
  const pending = state.pending;
  if (pending?.kind !== "ChooseCharacter") {
    throw new CorruptStateError("Answered a character choice that was not being asked.");
  }
  if (pending.source) {
    return runChoice(state, { kind: "character", tag: pending.source.tag, character }, run);
  }
  // A room asked, so the answer retargets the effect the drain stopped on.
  const resolution = state.resolution;
  const head = resolution?.effects[0];
  if (!resolution || !head) throw new CorruptStateError("No room effect is waiting for a target.");
  return drain(
    {
      ...state,
      pending: null,
      resolution: {
        ...resolution,
        effects: chosenOne(resolution.effects, character),
      },
    },
    run,
  );
}

function answerDraw(
  state: GameState,
  character: Character | null,
  count: number,
  run: Run,
): GameState {
  const pending = state.pending;
  if (pending?.kind !== "ChooseDraw") {
    throw new CorruptStateError("Answered a draw choice that was not being asked.");
  }
  if (!pending.source) throw new CorruptStateError("No card is waiting on a draw answer.");
  return runChoice(state, { kind: "draw", tag: pending.source.tag, character, count }, run);
}

function answerPile(state: GameState, pile: Pile, run: Run): GameState {
  const pending = state.pending;
  if (pending?.kind !== "ChoosePile") {
    throw new CorruptStateError("Answered a pile choice that was not being asked.");
  }
  if (!pending.source) throw new CorruptStateError("No card is waiting on a pile answer.");
  return runChoice(state, { kind: "pile", tag: pending.source.tag, pile }, run);
}

function answerOutcome(state: GameState, index: number, run: Run): GameState {
  if (state.pending?.kind !== "ChooseOutcome") {
    throw new CorruptStateError("Answered an outcome choice that was not being asked.");
  }
  return drain(startOutcome({ ...state, pending: null }, index), run);
}

function answerStat(state: GameState, stat: Stat, run: Run): GameState {
  const pending = state.pending;
  if (pending?.kind !== "ChooseStat") {
    throw new CorruptStateError("Answered a stat choice that was not being asked.");
  }
  if (!pending.source) throw new CorruptStateError("No card is waiting on a stat answer.");
  return runChoice(state, { kind: "stat", tag: pending.source.tag, stat }, run);
}

/** The one thing a room-asked (not card-asked) `ChooseCards` answers today. */
function answerRoomCards(
  state: GameState,
  pending: Pending,
  cardIds: readonly Card["id"][],
  run: Run,
): GameState {
  if (pending.kind !== "ChooseCards")
    throw new CorruptStateError("No card is waiting on that answer.");
  const chosen = cardIds.flatMap((id) => {
    const found = pending.options.find((x) => x.id === id);
    return found ? [found] : [];
  });
  let s: GameState = { ...state, pending: null };
  if (chosen.length > 0) {
    s = takeFrom(s, pending.character, "hand", chosen);
    s = takeFrom(s, pending.character, "discard", chosen);
    for (const c of chosen) s = scrap(s, pending.character, c, run.events);
  }
  return drain(s, run);
}

function answerCards(
  state: GameState,
  ids: readonly (CardId | RoomId)[],
  kind: "cards" | "order",
  run: Run,
): GameState {
  const pending = state.pending;
  if (!pending) throw new CorruptStateError("No card is waiting on that answer.");
  if (kind === "cards" && pending.kind === "ChooseGoodStuff") {
    const [only] = ids as readonly CardId[];
    return answerGoodStuff(state, only ?? null, run);
  }
  if (kind === "cards" && pending.kind === "ChooseBottom") {
    if (!pending.source) throw new CorruptStateError("No card is waiting on that answer.");
    const cards = ids.flatMap((id) => {
      const found = pending.cards.find((x) => x.id === id);
      return found ? [found] : [];
    });
    return runChoice(state, { kind: "order", tag: pending.source.tag, cards }, run);
  }
  if (kind === "cards" && pending.kind === "ChooseCards" && pending.heldOrder) {
    return answerHeldOrder(state, pending.heldOrder.moment, pending.options, ids, run);
  }
  if (kind === "cards" && pending.kind === "ChooseCards" && pending.lastStandExit) {
    const cost = ids.flatMap((id) => pending.options.filter((x) => x.id === id));
    const paid = payLastStandExit({ ...state, pending: null }, pending.lastStandExit.character, cost, run);
    return paid.phase === "GameOver" ? paid : finishCleanup(paid, run);
  }
  if (kind === "cards" && pending.kind === "ChooseCards" && pending.levelUp) {
    const chosen = ids.flatMap((id) => pending.options.filter((x) => x.id === id));
    return answerLevelUpScrap(state, pending.levelUp, chosen, run);
  }
  if (kind === "order" && pending.kind === "OrderCards" && pending.goodStuff) {
    const ordered = ids.flatMap((id) => pending.cards.filter((x) => x.id === id)) as readonly Card[];
    const tail = pending.goodStuff;
    const s = askGoodStuff({ ...state, pending: null }, tail.spreads, tail.picked, [...tail.bottom, ...ordered], run);
    return s.pending || s.phase === "GameOver" ? s : drain(s, run);
  }
  if (kind === "order" && pending.kind === "OrderCards" && pending.levelUp) {
    const ordered = ids.flatMap((id) => pending.cards.filter((x) => x.id === id)) as readonly Card[];
    return finishLevelUp({ ...state, pending: null }, pending.levelUp, ordered, run);
  }
  if (kind === "cards") {
    if (!pending.source) return answerRoomCards(state, pending, ids as readonly CardId[], run);
    if (pending.kind !== "ChooseCards") throw new CorruptStateError("No card choice is waiting on that answer.");
    const cards = ids.flatMap((id) => {
      const found = pending.options.find((x) => x.id === id);
      return found ? [found] : [];
    });
    return runChoice(state, { kind: "cards", tag: pending.source.tag, cards }, run);
  }
  if (!pending.source) throw new CorruptStateError("No card is waiting on that order.");
  if (pending.kind !== "OrderCards") throw new CorruptStateError("No order is waiting on that answer.");
  const cards = ids.flatMap((id) => {
    const found = pending.cards.find((x) => x.id === id);
    return found ? [found] : [];
  });
  return runChoice(state, { kind: "order", tag: pending.source.tag, cards }, run);
}

/** Rulebook, Leveling Up: reveal the top 3 of a reward pool; they stay in the pool until the choice is made. */
function revealLevelUp(
  state: GameState,
  character: Character,
  source: string,
  run: Run,
): readonly LevelUpReveal[] {
  // A Down character gets no rewards (rulebook, Going Down; `rules.down: "outForFloor"`).
  if (playerOf(state, character).down) return [];
  const cards = state.pools[character].slice(0, state.rules.levelUpReveal);
  if (cards.length === 0) {
    run.events.push({ type: "REWARD_POOL_EMPTY", character, source });
    return [];
  }
  run.events.push({ type: "REWARD_REVEALED", character, cards, source });
  return [{ character, cards }];
}

function askLevelUp(state: GameState, reveals: readonly LevelUpReveal[], run: Run): GameState {
  const s = settle(state, run);
  if (s.phase === "GameOver") return s;
  const [first, ...queue] = reveals;
  if (!first) return drain(s, run);
  return {
    ...s,
    pending: {
      kind: "TakeReward",
      prompt: `${first.character} Levels Up: take one of ${first.cards.map((x) => x.name).join(", ")}, or none?`,
      character: first.character,
      cards: first.cards,
      queue,
      source: null,
    },
  };
}

/**
 * Rulebook, Leveling Up: the player takes one revealed card or none. When they
 * take one they may first Scrap a card from their hand, their discard pile or
 * their side of the play zone, and the taken card then goes onto the discard pile.
 */
function answerReward(state: GameState, cardId: CardId | null, run: Run): GameState {
  const pending = state.pending;
  if (pending?.kind !== "TakeReward") {
    throw new CorruptStateError("No Level Up is waiting for an answer.");
  }
  const { character, cards, queue } = pending;
  const taken = cards.find((x) => x.id === cardId) ?? null;
  const tail: LevelUpTail = { character, revealed: cards, taken, queue };
  const s: GameState = { ...state, pending: null };
  if (!taken) {
    run.events.push({ type: "REWARD_DECLINED", character });
    return orderLevelUp(s, tail, run);
  }
  run.events.push({ type: "REWARD_TAKEN", character, card: taken });
  const options = levelUpScrapOptions(s, character);
  if (options.length === 0) return orderLevelUp(gainToDiscard(s, character, taken), tail, run);
  return {
    ...s,
    pending: {
      kind: "ChooseCards",
      prompt: `${character} Levels Up: Scrap a card from hand, discard pile or play zone before gaining ${taken.name}, or none?`,
      character,
      options,
      count: 1,
      optional: true,
      source: null,
      levelUp: tail,
    },
  };
}

function answerLevelUpScrap(
  state: GameState,
  tail: LevelUpTail,
  chosen: readonly Card[],
  run: Run,
): GameState {
  let s: GameState = { ...state, pending: null };
  s = takeFrom(s, tail.character, "hand", chosen);
  s = takeFrom(s, tail.character, "discard", chosen);
  s = takeFromPlay(s, chosen);
  for (const c of chosen) s = scrap(s, tail.character, c, run.events);
  if (tail.taken) s = gainToDiscard(s, tail.character, tail.taken);
  return orderLevelUp(s, tail, run);
}

/** The cards not taken go on the bottom of the reward pool in an order the player names; one card needs no asking. */
function orderLevelUp(state: GameState, tail: LevelUpTail, run: Run): GameState {
  const rest = tail.revealed.filter((x) => x.id !== tail.taken?.id);
  if (rest.length < 2) return finishLevelUp(state, tail, rest, run);
  if (state.simplified) {
    const [bottom, advanced] = inRandomOrder(state, rest);
    return finishLevelUp(advanced, tail, bottom, run);
  }
  return {
    ...state,
    pending: {
      kind: "OrderCards",
      prompt: `${tail.character} Levels Up: put ${rest.map((x) => x.name).join(", ")} on the bottom of the reward pool in what order?`,
      pile: tail.character === "Red" ? "Red reward pool" : "Gray reward pool",
      cards: rest,
      source: null,
      levelUp: tail,
    },
  };
}

function finishLevelUp(
  state: GameState,
  tail: LevelUpTail,
  bottom: readonly Card[],
  run: Run,
): GameState {
  const s = setPool(state, tail.character, [
    ...state.pools[tail.character].slice(tail.revealed.length),
    ...bottom,
  ]);
  return askLevelUp(s, tail.queue, run);
}

/* ------------------------------------------------------------ Good Stuff */

/**
 * A this-turn trigger (Covering Fire) cannot suspend in the middle of what set
 * it off, so it queues its question on the turn record. Ask the oldest one as
 * soon as nothing else is waiting; the next goes up when this one is answered.
 */
function offerQueuedQuestion(state: GameState): GameState {
  if (state.pending || state.phase === "GameOver") return state;
  const [next, ...rest] = state.thisTurn.questions;
  if (!next) return state;
  return { ...state, pending: next, thisTurn: { ...state.thisTurn, questions: rest } };
}

/**
 * Rulebook, Keywords: `Get Good Stuff`. Every standing character still owed
 * Good Stuff reveals one spread of up to 3 at the same time, the first
 * character off the top of the pool and the next off the cards below. A
 * character who finds the pool empty gains nothing for that piece. Does
 * nothing while another question is waiting.
 */
function offerGoodStuff(state: GameState, run: Run): GameState {
  if (state.pending || state.phase === "GameOver") return state;
  const owedTo = standing(state).filter((c) => state.thisTurn.goodStuffOwed[c] > 0);
  if (owedTo.length === 0) return state;
  const [owing, advanced] = state.simplified ? inRandomOrder(state, owedTo) : [owedTo, state];

  const owed = { ...state.thisTurn.goodStuffOwed };
  const sources = { ...state.thisTurn.goodStuffSources };
  const spreads: GoodStuffSpread[] = [];
  let pool = state.pools.goodStuff;
  for (const c of owing) {
    owed[c] -= 1;
    const [source, ...later] = sources[c];
    sources[c] = later;
    const cards = pool.slice(0, state.rules.goodStuffReveal);
    pool = pool.slice(cards.length);
    if (cards.length === 0) {
      run.events.push({ type: "STUFF_POOL_EMPTY", character: c, pool: "good_stuff", ...fromSource(source) });
      continue;
    }
    run.events.push({ type: "GOOD_STUFF_REVEALED", character: c, cards, ...fromSource(source) });
    spreads.push({ character: c, cards });
  }
  const s: GameState = {
    ...advanced,
    thisTurn: { ...state.thisTurn, goodStuffOwed: owed, goodStuffSources: sources },
  };
  if (spreads.length === 0) return offerGoodStuff(s, run);
  return askGoodStuff(s, spreads, [], [], run);
}

/**
 * Ask the next spread still unanswered, even a spread of one: it may be
 * declined. Once every spread is answered, the picks go to hand together, and
 * anything they set off (Crowbar) may owe another spread.
 */
function askGoodStuff(
  state: GameState,
  spreads: readonly GoodStuffSpread[],
  picked: readonly (Card | null)[],
  bottom: readonly Card[],
  run: Run,
): GameState {
  const next = spreads[picked.length];
  if (!next) {
    const s = settle(giveGoodStuff(state, spreads, picked, bottom, run.events), run);
    return offerGoodStuff(s, run);
  }
  return {
    ...state,
    pending: {
      kind: "ChooseGoodStuff",
      prompt: `${next.character}: keep which Good Stuff, if any?`,
      character: next.character,
      options: next.cards,
      spreads,
      picked,
      bottom,
      source: null,
    },
  };
}

function answerGoodStuff(state: GameState, cardId: CardId | null, run: Run): GameState {
  const pending = state.pending;
  if (pending?.kind !== "ChooseGoodStuff") {
    throw new CorruptStateError("No Good Stuff spread is waiting for an answer.");
  }
  const card = cardId === null ? null : (pending.options.find((x) => x.id === cardId) ?? null);
  if (cardId !== null && !card) throw new CorruptStateError("Kept a card that was not revealed.");
  const picked = [...pending.picked, card];
  const rest = pending.options.filter((x) => x.id !== card?.id);
  const [returned, cleared] = state.simplified
    ? inRandomOrder<Card>({ ...state, pending: null }, rest)
    : [rest, { ...state, pending: null }];
  const s =
    rest.length < 2 || state.simplified
      ? askGoodStuff(cleared, pending.spreads, picked, [...pending.bottom, ...returned], run)
      : {
          ...cleared,
          pending: {
            kind: "OrderCards" as const,
            prompt: `${pending.character}: put ${rest.map((x) => x.name).join(", ")} on the bottom of the Good Stuff pool in what order?`,
            pile: "Good Stuff pool" as const,
            cards: rest,
            source: null,
            goodStuff: { spreads: pending.spreads, picked, bottom: pending.bottom },
          },
        };
  // Back to whatever earned it: a room's Outcome still draining, or Play.
  return s.pending || s.phase === "GameOver" ? s : drain(s, run);
}

const setPool = (state: GameState, c: Character, cards: readonly Card[]): GameState =>
  c === "Red"
    ? { ...state, pools: { ...state.pools, Red: cards } }
    : { ...state, pools: { ...state.pools, Gray: cards } };

/* ------------------------------------------------------------ Rulebook, Ascending */

function ascend(state: GameState, run: Run): GameState {
  let s = state;
  for (const c of CHARACTERS) s = shuffleAllIntoDeck(s, c, run);

  // Setup: build the next floor's deck from every card printed for its tier.
  s = returnRoomsToSupply(s);
  s = buildFloor({ ...s, floor: s.floor + 1 }, run.events);
  if (s.phase === "GameOver") return s;
  return { ...s, phase: "Turn Start", playZone: [], thisTurn: emptyTurnRecord() };
}

/** Rulebook, Ascending, step 1: Heal and Reset. */
function shuffleAllIntoDeck(state: GameState, c: Character, run: Run): GameState {
  const p = playerOf(state, c);
  const s = shuffleIntoDeck(state, c, [...p.hand, ...p.discard, ...p.exhaust], run.events);
  // "Clearing a floor heals both characters to full, including one who was down" (design archive, ticket 07).
  return withPlayer(s, c, { ...playerOf(s, c), hand: [], discard: [], exhaust: [], down: false });
}
