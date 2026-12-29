/* The domain model. One aggregate, `GameState`; one way in, `execute`.
 *
 * Every name here is a term from the rulebook, spelled the same way: discard pile,
 * Exhaust pile, Fled, Cleared, Scrapyard, Down, stat pool, play zone. Section
 * numbers in the comments point at rulebook.md, rules version R29.
 *
 * Everything is readonly. The engine never mutates; it returns a new state.
 */

import type { CardId, RoomId } from "./ids";
import type { RuleOptions } from "./rules";
import type {
  CardKind,
  CardSet,
  Challenge,
  Character,
  FleeLine,
  Rarity,
  RoomBand,
  RoomEffect,
  RoomKeyword,
  RoomKind,
  Stat,
  Threshold,
} from "./printed";

export type { Challenge, Character, Rarity, RoomEffect, Stat, Threshold, FleeLine } from "./printed";
export type { CardId, RoomId } from "./ids";
export type { RuleOptions } from "./rules";

/** The registry key for a card's behaviour. `cards.yaml` makes the name unique. */
export type CardName = string;

/* ----------------------------------------------------------- value objects */

/** One physical copy of a printed card (rulebook, Card anatomy). */
export interface Card {
  readonly id: CardId;
  readonly name: CardName;
  readonly set: CardSet;
  readonly kind: CardKind;
  /** Player cards only. There is no neutral card but Stuff. */
  readonly owner: Character | null;
  /** Purely printed: no rule reads it. */
  readonly rarity: Rarity | null;
  readonly cost: number;
  readonly oomph: number;
  readonly scramble: number;
  /** The stat is in the text, so the behaviour registry computes it. */
  readonly conditionalStat: boolean;
  readonly starter: boolean;
  readonly text: string;
}

/** One card of the floor deck, and the whole of what the players face this turn. */
export interface Room {
  readonly id: RoomId;
  readonly name: string;
  readonly kind: RoomKind;
  /** The floor the card serves, 1 to 5; `null` for the Roof. */
  readonly tier: RoomBand;
  readonly flavor: string;
  /** The printed rule text, e.g. "Dim (only draw up to 4 cards)". Empty for a plain room. */
  readonly text: string;
  readonly keywords: readonly RoomKeyword[];
  readonly challenges: readonly Challenge[];
  readonly flee: FleeLine;
}

/** A card face up in the play zone. The zone is split by character (rulebook, Setup). */
export interface PlayedCard {
  readonly owner: Character;
  readonly card: Card;
}

/** The four piles at the side of the table (rulebook, Setup). */
export interface Pools {
  readonly Red: readonly Card[];
  readonly Gray: readonly Card[];
  readonly goodStuff: readonly Card[];
  readonly badStuff: readonly Card[];
}

/** One character's three piles (rulebook, Setup). */
export interface PlayerState {
  /** Face down. This is health and energy both — the deck is stamina (rulebook, About the game). */
  readonly deck: readonly Card[];
  /** What they are holding. Draw brings this to 5; nothing else caps it. */
  readonly hand: readonly Card[];
  /** Face up. Cards spent, discarded or lost from the deck — it recycles into a new deck when the deck runs out (rulebook, Keywords: Empty deck). */
  readonly discard: readonly Card[];
  /** Face up. Cards Exhausted off the top of the deck. Permanent: nothing returns from here (rulebook, Setup; Keywords: Exhaust). */
  readonly exhaust: readonly Card[];
  /**
   * One character going Down ends the run (rulebook, Going Down; Winning and losing).
   * Under `rules.down: "outForFloor"` a Down character is out until the team ascends.
   */
  readonly down: boolean;
  /** Reset at Flip. How many cards this character has drawn this turn, for a card's own draw cap. */
  readonly drewThisTurn: number;
}

/**
 * What the turn in progress has done that no pile records. Reset at Flip.
 */
export interface TurnRecord {
  /**
   * Overcharged Battery: this many of the next cards played cost nothing,
   * whichever character plays them. The discount belongs to the team, and the
   * Play phase ending drops what is left of it.
   */
  readonly freePlays: number;
  /**
   * Crowbar: how many pieces of Good Stuff each character has already been
   * handed this turn, so an on-play "if you got any earlier this turn" check
   * has something to look back at.
   */
  readonly goodStuffTaken: Readonly<Record<Character, number>>;
  /**
   * Good Stuff each character has earned and not yet picked (rulebook,
   * Keywords: `Get Good Stuff`). Earning it only counts it here; the engine
   * turns what is owed into spreads of 3 as soon as nothing else is waiting.
   */
  readonly goodStuffOwed: Readonly<Record<Character, number>>;
  /** Whose text earned each piece owed, oldest first: one entry per piece in `goodStuffOwed`. */
  readonly goodStuffSources: Readonly<Record<Character, readonly (string | undefined)[]>>;
  /**
   * Questions a this-turn trigger (Covering Fire) raised in the middle of
   * something else. A trigger cannot suspend, so it queues its question here
   * and the engine asks it, oldest first, as soon as nothing else is waiting.
   */
  readonly questions: readonly Pending[];
  /**
   * Once-per-turn markers, so a trigger that could feed itself fires once.
   * Crowbar keys this by its own card id, so two copies each get their own
   * marker.
   */
  readonly fired: readonly string[];
  /**
   * Pivot: one-shot "-1 cost" charges banked for a character's own next play,
   * spent one per play regardless of what it saves.
   */
  readonly playDiscount: Readonly<Record<Character, number>>;
  /** Lockstep: who put the latest card into the play zone this turn; null before the first. */
  readonly lastPlayer: Character | null;
  /** Banked onto the shared pool this turn by cards that add a stat. */
  readonly poolBonus: { readonly oomph: number; readonly scramble: number };
  /** The net of those two, by the character whose card banked it: what each side's own total gains or loses. */
  readonly banked: Readonly<Record<Character, { readonly oomph: number; readonly scramble: number }>>;
  /** It Pays To Be Reckless: cards each character put in their Exhaust pile this turn, from any pile. */
  readonly exhausted: Readonly<Record<Character, number>>;
  /** Bull Rush: of those, the ones Exhausted off the top of the deck. */
  readonly exhaustedFromDeck: Readonly<Record<Character, number>>;
  /**
   * Exhausts a printed line owes and nobody has picked yet, oldest first
   * (rulebook, Keywords: `Exhaust X`). The engine takes what leaves no choice
   * and asks a `ChooseExhaust` for the rest, as soon as nothing else is waiting.
   */
  readonly exhaustOwed: readonly OwedExhaust[];
  /**
   * Cards whose `At Turn Start` line has already resolved this turn (step 1),
   * so a step that paused on a question carries on without repeating them.
   */
  readonly turnStartDone: readonly CardId[];
  /**
   * Held cards whose `At the beginning of the Play phase` line is still to
   * resolve, in order. Fixed as Play begins, so a card drawn later does not join.
   */
  readonly playStartQueue: readonly CardId[];
  /** Held cards whose Cleanup line has already resolved this turn. */
  readonly cleanupDone: readonly CardId[];
  /**
   * `rules.stairwell: "chosen"`: the set-aside Stairwell the team is going to
   * this turn instead of revealing rooms. Unset on every other turn.
   */
  readonly stairwellBound?: RoomId;
}

/** One printed Exhaust line still to be carried out. */
export interface OwedExhaust {
  readonly character: Character;
  readonly amount: number;
  /** The card or room whose line it is, for the log. */
  readonly cause: string;
  /**
   * `Exhaust X cards from your deck` (Heavy): off the top of the deck, with
   * the discard pile reshuffled when the deck runs out, and from the hand
   * only once both are empty. False for a bare `Exhaust X`.
   */
  readonly fromDeck: boolean;
  /**
   * Owed by a verb rather than by `printedExhaust`, so whether a held card
   * stops it is checked when it is carried out (`rules.badStuffPoolEmpty`).
   */
  readonly preventable?: true;
}

/* ------------------------------------------------------------ the phases */

/**
 * Rulebook, Each Turn, Turn Start: `FLIP_ROOM` resolves `At Turn Start`
 * effects (step 1; a `ChooseExhaust` may rest here first), then reveals the top
 * rooms of the floor deck (step 2) and rests at `Turn Start` on a `ChooseRoom`
 * pending; `CHOOSE_ROOM` enters one (step 3) and draws up to five (step 5),
 * moving straight to `Play`. With one room left there is no choice, and
 * `FLIP_ROOM` runs straight through to `Play`. `END_PLAY` moves the state into `Outcome`, and once the room's
 * effects are drained, into `Cleanup`. Both rest there only while a card or
 * the room has raised a `pending` choice — otherwise the transition runs
 * straight through to `Turn Start`, or to the next floor's `Turn Start` on an Ascend.
 */
export type Phase = "Turn Start" | "Play" | "Outcome" | "Cleanup" | "GameOver";

export type Outcome = "Victory" | "Defeat" | "Aborted";

/* ------------------------------------------------------ pending choices */

/** Every face-down pile on the table (rulebook, Keywords: any deck). */
export const PILES = [
  "Red deck",
  "Gray deck",
  "Floor deck",
  "Red reward pool",
  "Gray reward pool",
  "Good Stuff pool",
  "Bad Stuff pool",
] as const;
export type Pile = (typeof PILES)[number];

/**
 * One character's spread of Good Stuff: up to 3 cards off the top of the pool,
 * face up. The cards stay in the pool until every spread revealed with it has
 * been answered (rulebook, Keywords: `Get Good Stuff`).
 */
export interface GoodStuffSpread {
  readonly character: Character;
  readonly cards: readonly Card[];
}

/** Which card asked the question, when a card did rather than a room. */
export interface PendingSource {
  readonly card: Card;
  readonly character: Character;
  /** Free-form, so a card with more than one question knows which was answered. */
  readonly tag: string;
}

/** One character's revealed Level Up cards, still in their reward pool. */
export interface LevelUpReveal {
  readonly character: Character;
  readonly cards: readonly Card[];
}

/**
 * What a Good Stuff reveal still has to do once the spread being ordered is
 * answered: `picked` holds one entry per spread answered so far, null for a
 * spread kept from none, and `bottom` the cards already ordered for the pool's
 * bottom.
 */
export interface GoodStuffTail {
  readonly spreads: readonly GoodStuffSpread[];
  readonly picked: readonly (Card | null)[];
  readonly bottom: readonly Card[];
}

/** The moments at which a held card's own line fires. */
export type HeldMoment = "turnStart" | "playStart" | "cleanup";

/** What a Level Up still has to do once its Scrap or its ordering is answered. */
export interface LevelUpTail {
  readonly character: Character;
  readonly revealed: readonly Card[];
  readonly taken: Card | null;
  readonly queue: readonly LevelUpReveal[];
}

/**
 * One way to answer a "you may draw" question: `character` draws `count`
 * cards. Declining is not an option in the list: it is always legal.
 */
export interface DrawOption {
  readonly character: Character;
  readonly count: number;
}

/**
 * A choice the engine is waiting on. While it is set, the answering command is
 * the only legal one. The UI renders exactly what is here and nothing else.
 */
export type Pending =
  | {
      readonly kind: "ChooseCharacter";
      readonly prompt: string;
      readonly options: readonly Character[];
      readonly source: PendingSource | null;
    }
  | {
      readonly kind: "ChoosePile";
      readonly prompt: string;
      readonly options: readonly Pile[];
      readonly source: PendingSource | null;
    }
  | {
      /** More than one met challenge has an outcome to resolve: the team picks which goes next. */
      readonly kind: "ChooseOutcome";
      readonly prompt: string;
      /** The printed outcome text of each waiting challenge, in printed order. */
      readonly options: readonly string[];
      readonly source: null;
    }
  | {
      readonly kind: "ChooseStat";
      readonly prompt: string;
      readonly character: Character;
      readonly options: readonly Stat[];
      readonly source: PendingSource | null;
    }
  | {
      readonly kind: "ChooseCards";
      readonly prompt: string;
      readonly character: Character;
      readonly options: readonly Card[];
      readonly count: number;
      /** An optional choice may be answered with no cards at all. */
      readonly optional: boolean;
      readonly source: PendingSource | null;
      readonly levelUp?: LevelUpTail;
      /** The team ordering held effects that fire together: the card chosen resolves next. */
      readonly heldOrder?: { readonly moment: HeldMoment };
      /** `rules.lastStand`: the cards chosen are this character's exit cost, Exhausted; the rest shuffle back. */
      readonly lastStandExit?: { readonly character: Character };
    }
  | {
      /**
       * Rulebook, Keywords: `you may draw` — a draw printed on a card is optional.
       * `options` are the draws on offer (one per count, for each character who
       * may draw); the answer is one of them, or no draw at all.
       */
      readonly kind: "ChooseDraw";
      readonly prompt: string;
      readonly options: readonly DrawOption[];
      readonly source: PendingSource | null;
    }
  | {
      /**
       * Rulebook, Keywords: `Peek X` — `cards` are the top of `pile`, still in
       * it. The answer, `CHOOSE_CARDS`, is any number of them, none to all,
       * to move to the bottom of that pile.
       */
      readonly kind: "ChooseBottom";
      readonly prompt: string;
      readonly pile: Pile;
      readonly cards: readonly (Card | Room)[];
      readonly source: PendingSource | null;
    }
  | {
      readonly kind: "OrderCards";
      readonly prompt: string;
      readonly pile: Pile;
      readonly cards: readonly (Card | Room)[];
      readonly source: PendingSource | null;
      readonly levelUp?: LevelUpTail;
      readonly goodStuff?: GoodStuffTail;
    }
  | {
      /**
       * Rulebook, Each Turn, Turn Start: the top 3 rooms of the floor deck,
       * still in the floor deck. The players enter one, answered with
       * `CHOOSE_ROOM`; the rest go to the bottom in the order they name.
       */
      readonly kind: "ChooseRoom";
      readonly prompt: string;
      readonly options: readonly Room[];
      /** Whether the answer names the order the other rooms go to the bottom; when false its `bottom` is empty. */
      readonly ordersRest: boolean;
      /**
       * `rules.stairwell: "chosen"` with `stairwellChoice: "afterReveal"`: the
       * set-aside Stairwells the team may go to instead, answered with
       * `GO_TO_STAIRWELL`. Absent when there is none on offer.
       */
      readonly stairwells?: readonly Room[];
      readonly source: null;
    }
  | {
      /**
       * Rulebook, Keywords: `Exhaust X` — the head of `exhaustOwed`, one card
       * at a time. `options` are the cards in hand and in the discard pile
       * that may go; `deck` is how many cards the deck holds, and its top card
       * is the other answer. `remaining` counts this card.
       */
      readonly kind: "ChooseExhaust";
      readonly prompt: string;
      readonly character: Character;
      readonly options: readonly Card[];
      readonly deck: number;
      readonly remaining: number;
      readonly source: null;
    }
  | {
      /**
       * Rulebook, Leveling Up — the top 3 of the character's reward pool, still
       * in the pool. `queue` holds the reveals made at the same time that wait
       * their turn.
       */
      readonly kind: "TakeReward";
      readonly prompt: string;
      readonly character: Character;
      readonly cards: readonly Card[];
      readonly queue: readonly LevelUpReveal[];
      readonly source: PendingSource | null;
    }
  | {
      /**
       * Rulebook, Keywords: `Get Good Stuff` — `character` keeps one of
       * `options` or none, answered with `CHOOSE_CARDS`. `spreads` is every
       * spread revealed at the same time, in answering order, `picked` holds
       * the answers given so far (null for none), and `bottom` the cards
       * already ordered for the bottom of the pool; the picks go to hand
       * together once the last spread is answered.
       */
      readonly kind: "ChooseGoodStuff";
      readonly prompt: string;
      readonly character: Character;
      readonly options: readonly Card[];
      readonly spreads: readonly GoodStuffSpread[];
      readonly picked: readonly (Card | null)[];
      readonly bottom: readonly Card[];
      readonly source: null;
    };

/**
 * What `END_PLAY` still owes, kept in state while the engine waits on a choice.
 * The head of `effects` is next; a `who: "one"` head is what raises the choice.
 */
export interface Resolution {
  readonly effects: readonly RoomEffect[];
  /** Met thresholds whose effects have not started resolving; the team picks the order. */
  readonly waiting: readonly Threshold[];
  /**
   * How the room ended. `Held` is a Stairwell that could not be Fled
   * (`rules.stairwellFlee: "forbidden"`): it stays the Active Room.
   */
  readonly roomEnded: "Cleared" | "Fled" | "Held";
  /**
   * `rules.lastStand`: the characters who were in last stand when the room
   * was Cleared and have not yet paid their exit cost at Cleanup.
   */
  readonly lastStand?: readonly Character[];
  /** The room that ended, so Cleanup can put a Fled one on the bottom of the Floor deck. */
  readonly room: Room;
  /** A met challenge said `Ascend`: Cleanup runs, then the Ascending steps (rulebook, Outcome). */
  readonly ascends: boolean;
  /** The Stat pool when Play ended, so a card that leaves the zone in Outcome (Riot Shield) doesn't drop out of what the table shows. */
  readonly pool?: { readonly oomph: number; readonly scramble: number };
}

/**
 * A played card whose effect is waiting on `pending`. Once the effect
 * finishes, the cards in `listeners` that are still where they were hear
 * `events`: paying for the card and playing it.
 */
export interface UnfinishedPlay {
  readonly events: readonly DomainEvent[];
  readonly listeners: readonly CardId[];
}

/* --------------------------------------------------------- the aggregate */

export interface GameState {
  /** Randomness is data: same seed and commands, same game. */
  readonly seed: number;
  /** The simplified playthrough option: an order the players would name is picked from the seed instead. */
  readonly simplified: boolean;
  /** The rules this run is played under: rulebook R46 unless set otherwise at setup (rules.ts). */
  readonly rules: RuleOptions;
  readonly floor: number;
  readonly turn: number;
  readonly phase: Phase;

  /** The floor deck's draw pile and the Cleared heap (rulebook, Setup). */
  readonly floorDeck: readonly Room[];
  readonly activeRoom: Room | null;
  readonly cleared: readonly Room[];
  /** Every printed room copy not currently built into a floor (Setup). */
  readonly roomSupply: readonly Room[];
  /**
   * `rules.stairwell: "chosen"`: this floor's Stairwells, set aside face up
   * until the team goes to one. Empty under the rulebook's own rules.
   */
  readonly stairwells: readonly Room[];
  /**
   * `rules.stairwellFlee: "forbidden"`: the Stairwell the team faced and did
   * not beat. The next turn is fought against it; no rooms are revealed.
   */
  readonly heldRoom: Room | null;

  readonly Red: PlayerState;
  readonly Gray: PlayerState;
  readonly playZone: readonly PlayedCard[];

  /** One shared heap. Nothing ever leaves it (rulebook, Setup). */
  readonly scrapyard: readonly Card[];
  readonly pools: Pools;

  readonly pending: Pending | null;
  readonly unfinishedPlay: UnfinishedPlay | null;
  readonly resolution: Resolution | null;
  readonly thisTurn: TurnRecord;
  readonly outcome: Outcome | null;
}

/* ------------------------------------------------------------- commands */

export type Command =
  | { readonly type: "FLIP_ROOM" }
  /**
   * `rules.stairwell: "chosen"`: go to the set-aside Stairwell `roomId`. With
   * nothing pending it starts the turn in place of `FLIP_ROOM`, and `bottom`
   * is empty. As an answer to a `ChooseRoom` that offers Stairwells, every
   * revealed room goes to the bottom, in the order `bottom` names when the
   * pending `ordersRest`.
   */
  | { readonly type: "GO_TO_STAIRWELL"; readonly roomId: RoomId; readonly bottom: readonly RoomId[] }
  /** Enter `roomId`; `bottom` is every other revealed room, in the order they go under the floor deck. */
  | { readonly type: "CHOOSE_ROOM"; readonly roomId: RoomId; readonly bottom: readonly RoomId[] }
  /** Answers a `ChooseExhaust`: a card from hand or the discard pile, or null for the top of the deck. */
  | { readonly type: "EXHAUST_CARD"; readonly cardId: CardId | null }
  | {
      readonly type: "PLAY_CARD";
      readonly character: Character;
      readonly cardId: CardId;
      readonly payWith: readonly CardId[];
    }
  | { readonly type: "END_PLAY" }
  | { readonly type: "CHOOSE_CHARACTER"; readonly character: Character }
  | { readonly type: "CHOOSE_PILE"; readonly pile: Pile }
  | { readonly type: "CHOOSE_STAT"; readonly stat: Stat }
  /** Answers a `ChooseOutcome`: the 0-based index of the outcome that resolves next. */
  | { readonly type: "CHOOSE_OUTCOME"; readonly index: number }
  | { readonly type: "CHOOSE_CARDS"; readonly cardIds: readonly (CardId | RoomId)[] }
  | {
      /** One of the draws on offer, or `{ character: null, count: 0 }` to draw nothing. */
      readonly type: "CHOOSE_DRAW";
      readonly character: Character | null;
      readonly count: number;
    }
  | { readonly type: "ORDER_CARDS"; readonly cardIds: readonly (CardId | RoomId)[] }
  | {
      /** One of the revealed Level Up cards, or null to take none. */
      readonly type: "TAKE_REWARD";
      readonly cardId: CardId | null;
    };

export type CommandType = Command["type"];

/* --------------------------------------------------------------- events */

/** Where a card was when it was discarded (rulebook, Card anatomy: Keywords). */
export type DiscardedFrom = "hand" | "playZone" | "deck";

/**
 * An event, and the card or room whose text made it happen when one did.
 * A player's own action (playing a card, paying its cost) has no source.
 */
export type DomainEvent = DomainEventBody & { readonly source?: string };

/** The phases that open and close in the log. */
export type LoggedPhase = Exclude<Phase, "GameOver">;

type DomainEventBody =
  | { readonly type: "PHASE_STARTED"; readonly phase: LoggedPhase }
  | { readonly type: "PHASE_ENDED"; readonly phase: LoggedPhase }
  | { readonly type: "FLOOR_BUILT"; readonly floor: number; readonly rooms: number }
  /** `rules.stairwell: "chosen"`: the floor's Stairwells were set aside instead of shuffled in. */
  | { readonly type: "STAIRWELL_SET_ASIDE"; readonly rooms: readonly Room[] }
  /** `rules.stairwell: "chosen"`: a Fled Stairwell went back to where it was set aside. */
  | { readonly type: "FLED_TO_SET_ASIDE"; readonly room: Room }
  /** `rules.stairwellFlee: "forbidden"`: no challenge was met on a Stairwell that cannot be Fled. */
  | { readonly type: "FLEE_FORBIDDEN"; readonly room: Room }
  /** `rules.stairwellFlee: "forbidden"`: the Stairwell stays the Active Room for the next turn. */
  | { readonly type: "ROOM_HELD"; readonly room: Room }
  /** `rules.lastStand`: this character's deck ran out; their cards are free while it lasts. */
  | { readonly type: "LAST_STAND_BEGAN"; readonly character: Character }
  /** `rules.lastStand`: this character is no longer in last stand (cards came back, or they are Down). */
  | { readonly type: "LAST_STAND_ENDED"; readonly character: Character }
  /** `rules.lastStand`: the room was Cleared; `exhausted` is the exit cost and `returned` shuffled back into the deck. */
  | {
      readonly type: "LAST_STAND_SURVIVED";
      readonly character: Character;
      readonly exhausted: readonly Card[];
      readonly returned: readonly Card[];
    }
  /** `rules.badStuffPoolEmpty`: the Bad Stuff in the Scrapyard was shuffled into a new pool. */
  | { readonly type: "BAD_STUFF_RESHUFFLED"; readonly cards: number }
  | { readonly type: "ROOMS_REVEALED"; readonly rooms: readonly Room[] }
  | { readonly type: "ROOM_FLIPPED"; readonly room: Room }
  | { readonly type: "ROOMS_TO_BOTTOM"; readonly rooms: readonly Room[] }
  | {
      readonly type: "CARD_DRAWN";
      readonly character: Character;
      readonly card: Card;
      /** True for a draw a card's text forced on someone else — see `drawOne`. */
      readonly forced?: boolean;
      /** True for one of Turn Start's own automatic draws, as opposed to a card-driven draw during Play. */
      readonly turnStart?: boolean;
      /** True for the extra draw a held Grav Harness makes. */
      readonly additional?: boolean;
    }
  /** A draw took fewer cards than asked because the deck and discard pile ran out; the character had cards in hand, so did not go Down. */
  | {
      readonly type: "DRAW_CAME_UP_SHORT";
      readonly character: Character;
      readonly asked: number;
      readonly took: number;
    }
  | { readonly type: "CARD_PLAYED"; readonly character: Character; readonly card: Card }
  /** `scrapped`: a Corrosive room took the payment to the Scrapyard, not the discard pile. */
  | {
      readonly type: "COST_PAID";
      readonly character: Character;
      readonly cards: readonly Card[];
      readonly scrapped: boolean;
    }
  | {
      readonly type: "CARD_DISCARDED";
      readonly character: Character;
      readonly card: Card;
      readonly from: DiscardedFrom;
    }
  | { readonly type: "CARD_SCRAPPED"; readonly character: Character | null; readonly card: Card }
  | {
      readonly type: "CARD_EXHAUSTED";
      readonly character: Character;
      readonly card: Card;
    }
  | {
      readonly type: "EXHAUST_PREVENTED";
      readonly character: Character;
      readonly amount: number;
      readonly by: Card;
    }
  | {
      readonly type: "CARDS_SHUFFLED_IN";
      readonly character: Character;
      readonly cards: readonly Card[];
    }
  | {
      /** Rulebook, Keywords: Empty deck — the discard pile became a new deck. */
      readonly type: "DISCARD_RESHUFFLED";
      readonly character: Character;
      readonly cards: number;
    }
  | { readonly type: "CARD_TO_HAND"; readonly character: Character; readonly card: Card }
  | {
      readonly type: "CARD_MOVED";
      readonly character: Character;
      readonly card: Card;
      readonly to: "deck" | "hand" | "discard";
    }
  | {
      readonly type: "CARDS_PEEKED";
      readonly character: Character;
      readonly pile: Pile;
      readonly cards: readonly (Card | Room)[];
    }
  | {
      /** Rulebook, Keywords: `Peek X` — these peeked cards were moved to the bottom of `pile`. */
      readonly type: "CARDS_TO_BOTTOM";
      readonly character: Character;
      readonly pile: Pile;
      readonly cards: readonly (Card | Room)[];
    }
  | { readonly type: "THRESHOLD_MET"; readonly room: Room; readonly threshold: Threshold }
  | { readonly type: "STUFF_TAKEN"; readonly character: Character; readonly card: Card }
  | {
      readonly type: "STUFF_POOL_EMPTY";
      readonly character: Character;
      readonly pool: "good_stuff" | "bad_stuff";
      /** `rules.badStuffPoolEmpty`: how many cards the character Exhausts instead. Absent under the rulebook's rule. */
      readonly exhausts?: number;
    }
  | { readonly type: "ROOM_CLEARED"; readonly room: Room }
  | { readonly type: "ROOM_FLED"; readonly room: Room }
  | { readonly type: "FLED_TO_BOTTOM"; readonly room: Room }
  | { readonly type: "FLED_TO_TOP"; readonly room: Room }
  /** `rules.fledRoom: "removed"`: a Fled Room left the floor instead of going under the Floor deck. */
  | { readonly type: "FLED_OUT_OF_FLOOR"; readonly room: Room }
  | {
      readonly type: "WENT_DOWN";
      readonly character: Character;
      readonly cause: string;
      /** `rules.down: "outForFloor"`: the character is out until the team ascends, and the run goes on. Absent when going Down ends the run. */
      readonly out?: true;
    }
  | { readonly type: "REWARD_REVEALED"; readonly character: Character; readonly cards: readonly Card[] }
  | {
      readonly type: "GOOD_STUFF_REVEALED";
      readonly character: Character;
      readonly cards: readonly Card[];
    }
  | { readonly type: "REWARD_POOL_EMPTY"; readonly character: Character }
  | { readonly type: "REWARD_TAKEN"; readonly character: Character; readonly card: Card }
  | { readonly type: "REWARD_DECLINED"; readonly character: Character }
  | { readonly type: "CLEANUP_BEGAN" }
  | { readonly type: "TURN_ENDED"; readonly turn: number }
  | { readonly type: "FLOOR_CLEARED"; readonly floor: number }
  | { readonly type: "GAME_OVER"; readonly outcome: Outcome }
  | { readonly type: "RUN_ABORTED"; readonly reason: string };

export type DomainEventType = DomainEvent["type"];

/* --------------------------------------------------------------- results */

export type RejectionCode =
  | "WrongPhase"
  | "AwaitingChoice"
  | "NoPendingChoice"
  | "GameIsOver"
  | "CharacterIsDown"
  | "LockedOut"
  | "CapReached"
  | "NotInHand"
  | "WrongPayment"
  | "CannotPayWithThat"
  | "NotAnOption"
  | "NotOffered"
  | "FloorDeckEmpty";

/** An illegal command is a value, not a throw. */
export interface Rejection {
  readonly code: RejectionCode;
  readonly message: string;
}

export type Result =
  | { readonly ok: true; readonly state: GameState; readonly events: readonly DomainEvent[] }
  | { readonly ok: false; readonly reason: Rejection };

/**
 * The engine's internal shape. A pending choice is a field of the state, so a
 * step that needs an answer returns a state with `pending` set and stops there.
 */
export interface StepResult {
  readonly state: GameState;
  readonly events: readonly DomainEvent[];
}

/** Thrown only for a corrupted state, which is a bug and not a rule. */
export class CorruptStateError extends Error {}
