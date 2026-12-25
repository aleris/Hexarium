export interface CoreRuleStep {
  lead: string;
  body: string;
}

export interface VerificationNote {
  lead: string;
  body: string;
}

export interface GameModeSpec {
  number: string;
  title: string;
  players: string;
  estimatedTime: string;
  pacing: string;
  edition: 'classic' | 'botanical';
  summary: string;
  steps: CoreRuleStep[];
  notes: VerificationNote[];
}

export interface GameCatalogEntry {
  number: string;
  title: string;
  players: string;
  estimatedTime: string;
  pacing: string;
  edition: 'classic' | 'botanical';
}

export const GAME_1_META: GameCatalogEntry = {
  number: '01',
  title: 'Real-Time Hex Race',
  players: '2–6 Players',
  estimatedTime: '10–15 min',
  pacing: 'Real-Time Simultaneous',
  edition: 'classic',
};

export const GAME_2_META: GameCatalogEntry = {
  number: '02',
  title: 'Tactical Multi-Link',
  players: '2–4 Players',
  estimatedTime: '20–25 min',
  pacing: 'Turn-Based Scoring',
  edition: 'classic',
};

export const GAME_1_STEPS: CoreRuleStep[] = [
  {
    lead: 'Equal Deal & Center Start:',
    body: 'Shuffle all 57 cards, place 1 card face up in the center of the table, and deal the remaining 56 cards evenly to each player (14 each for 4 players, 28 each for 2 players; see Deal Table for 3, 5, or 6 players).',
  },
  {
    lead: 'Personal Stash & 3 Face-Up:',
    body: 'Each player stacks their dealt cards face down as a personal stash, then flips their top 3 cards face up in front of them.',
  },
  {
    lead: 'Simultaneous Edge Matching:',
    body: 'There are no turns. At any moment, players race to speak the matching plant name aloud first, then place one of their face-up cards against an open hexagon edge on the table showing that same plant symbol. The first player to call the plant name and occupy that open edge claims the spot.',
  },
  {
    lead: 'Refill Up to 3:',
    body: 'Immediately after placing a card onto the table, flip a fresh card from your face-down stash so you keep at most 3 face-up cards active at once.',
  },
  {
    lead: 'Deadlock Recovery:',
    body: 'In the rare event that no player can legally play any face-up card, all players simultaneously pick up 1 card from the outer perimeter of the table and play resumes—you may not place that card back into the exact spot you lifted it from.',
  },
  {
    lead: 'Victory:',
    body: 'The first player to empty both their face-down stash and all face-up cards wins immediately.',
  },
];

export const GAME_1_VERIFICATION: VerificationNote[] = [
  {
    lead: '1. Multi-Neighbor Pockets:',
    body: 'Before dealing, agree on either Fast Matching (at least one touching edge must match, ignoring accidental non-matching side edges) or Strict Matching (every touching edge must match; outer perimeter single-edge spots are always available).',
  },
  {
    lead: '2. Deadlock Lift Rule:',
    body: 'When lifting a card on deadlock, take an outer edge card (never the last card on the table, and avoid splitting the board into disconnected islands). Add it face up as a temporary 4th card—do not flip from your stash until you drop below 3 again.',
  },
  {
    lead: '3. Uneven Player Counts:',
    body: '2 and 4 players use all 57 cards evenly. Set cards aside before dealing for 3 players (set 2 aside, 18 each), 5 players (set 1 aside, 11 each), or 6 players (set 2 aside, 9 each).',
  },
  {
    lead: '4. Botanical Foliage Variant:',
    body: 'Keep your active 3 cards either Bloom-side or Foliage-side up and allow cross-face matches (linking a flower edge to its own species’ leaf edge) after calling out the plant name.',
  },
];

export const GAME_2_INTRO_STEPS: CoreRuleStep[] = [
  {
    lead: 'Draw Pile & 2-Card Hands:',
    body: 'Place 1 starter card face up in the center, deal 2 cards to each player (kept hidden in hand), and place the remaining cards face down in a shared draw pile.',
  },
  {
    lead: 'Play 1, Draw 1:',
    body: 'On your turn, choose 1 card from your hand and place it onto the hexagonal grid where every touching edge matches its neighbor, then draw 1 replacement card from the draw pile.',
  },
  {
    lead: 'Multi-Edge Bonus Scoring:',
    body: 'Linking multiple matching edges with one placement awards bonus points: 1 edge = 1 pt, 2 edges = 4 pts, 3 edges = 9 pts. Collect matching +1, +4, and +9 tokens to track your score.',
  },
];

export const GAME_2_CLOSING_STEPS: CoreRuleStep[] = [
  {
    lead: 'Deadlock Placement:',
    body: 'If neither card in your hand can legally match any open edge, place 1 card flush against any outer tile for 0 points (opening fresh symbols for future turns), draw a replacement, and pass.',
  },
  {
    lead: 'End of Game:',
    body: 'Play continues until the draw pile and all players’ hands are empty. Highest total score wins (most +9/+4 bonuses breaks ties).',
  },
];

export const GAME_2_VERIFICATION: VerificationNote[] = [
  {
    lead: 'Strict Matching Rule:',
    body: 'Every touching edge of a placed card must match its adjacent neighbor. This protects open 2-edge and 3-edge pockets from being carelessly plugged for 1 point.',
  },
  {
    lead: 'Quick Single-Draw Variant:',
    body: 'For a faster, lighter game with no hand management, skip starting hands—draw the top card from the draw pile on your turn and place it immediately.',
  },
  {
    lead: 'Botanical Foliage Variant:',
    body: 'On your turn, you may place your chosen card either Bloom-side up or flipped Foliage-side up (using its mirrored edge order to unlock tight 2-edge and 3-edge pockets—any species’ flower matches its own leaf).',
  },
];

export const ADDITIONAL_GAME_MODES: GameModeSpec[] = [
  {
    number: '03',
    title: 'Honeycomb Territory',
    players: '2–4 Players',
    estimatedTime: '25–30 min',
    pacing: 'Turn-Based · Area Control',
    edition: 'classic',
    summary:
      'Draft from a 3-card open market, claim multi-edge tiles with tokens, and enclose empty 6-sided courtyards for a +10 Ring Bonus.',
    steps: [
      {
        lead: 'Market & Token Setup:',
        body: 'Place 1 starter card in the center, reveal 3 face-up market cards beside the draw pile, and give each player 12 colored territory tokens.',
      },
      {
        lead: 'Draft & Strict Placement:',
        body: 'On your turn, pick 1 of the 3 face-up market cards and place it so every touching edge matches its neighbor (at least 1 match required), then refill the market to 3 from the draw pile.',
      },
      {
        lead: 'Multi-Link Claims:',
        body: 'Score 1 pt for a 1-edge link, 4 pts for a 2-edge link, and 9 pts for a 3-edge link. Whenever you complete a 2+ edge link, also place one of your colored tokens onto that card (if all 12 are already placed, you still score the points).',
      },
      {
        lead: 'Courtyard Ring Enclosure:',
        body: 'If your placement completes a closed ring of 6 surrounding cards around an empty hexagonal space (a Courtyard), drop one of your tokens inside that empty space and score an instant +10 Ring Bonus. No card may later be placed inside a claimed Courtyard.',
      },
      {
        lead: 'Endgame & Cluster Scoring:',
        body: 'Once the draw pile empties, keep playing until the remaining market cards are placed (or none fit legally). Add +2 points per token you control in connected groups of 3 or more adjacent tokens (including Courtyard tokens). Highest score wins.',
      },
    ],
    notes: [
      {
        lead: 'Open Market Tension:',
        body: 'Because all 3 market cards are visible to everyone, players can spot an opponent’s 5-of-6 Courtyard setup and draft the closing card first.',
      },
      {
        lead: 'Deadlock Turn:',
        body: 'If none of the 3 market cards fit legally, tuck all 3 under the bottom of the draw pile, reveal 3 fresh market cards, and continue your turn (if the draw pile is empty, end the game immediately).',
      },
      {
        lead: 'Botanical Foliage Variant:',
        body: 'Draft any market card onto either its Bloom front or Foliage back; sealing a 6-card Courtyard with a Foliage-side card (matching leaf to bloom) scores +12 instead of +10.',
      },
    ],
  },
  {
    number: '04',
    title: 'Twin Blossom Chain',
    players: '2–5 Players',
    estimatedTime: '15–20 min',
    pacing: 'Turn-Based · Path & Loop Relay',
    edition: 'classic',
    summary:
      'Extend a single winding chain from its newest tile—curving back to touch and match an older tile closes a loop for 4 points and a bonus turn.',
    steps: [
      {
        lead: 'Chain Head & Hands:',
        body: 'Place 1 starter card in the center and put the Chain Head marker on it. Deal 3 face-up cards to each player and place the remainder face down as a draw pile.',
      },
      {
        lead: 'Extend the Active Head:',
        body: 'On your turn, attach one of your 3 cards to an open edge of the active Chain Head—every touching edge of your placed card must match its neighbor. A 1-edge attachment scores 1 point; move the Chain Head marker onto your new card and draw back up to 3.',
      },
      {
        lead: 'Closing a Loop (Bridge Bonus):',
        body: 'As the chain curves around the table, if your new card touches the active Chain Head on one edge AND also touches an older card from earlier in the chain on a second edge—matching all touching edges at once—you close a loop, score 4 points instead of 1, and take 1 immediate bonus turn.',
      },
      {
        lead: 'Twin Steering:',
        body: 'If your card shares all 6 plants with the active Chain Head (its rearranged twin), you may match any open edge of the head to bend the chain in whichever direction you choose.',
      },
      {
        lead: 'Deadlock Reset & Victory:',
        body: 'If none of your 3 cards can legally attach to the current head, place a matching card anywhere else along the chain (or flush against any outer tile if no match exists) for 0 points, move the Chain Head marker there, and draw back up to 3. Play until the draw pile and hands empty; highest score wins.',
      },
    ],
    notes: [
      {
        lead: 'Curving Toward Loops:',
        body: 'Standard attachments score only 1 point, rewarding players who steer the chain into wide arcs that bend back toward earlier tiles for 4-point Bridge Loops.',
      },
      {
        lead: 'Bonus Turn Cap:',
        body: 'To keep 4- and 5-player pacing brisk, each player may earn at most 1 bonus turn per round.',
      },
      {
        lead: 'Botanical Foliage Variant:',
        body: 'Alternate faces along the chain (Bloom, then Foliage, then Bloom); closing a loop onto an older tile matches by species regardless of face, and scores +5 instead of +4 whenever both loop seams are opposite-face (even-length loops).',
      },
    ],
  },
  {
    number: '05',
    title: 'Garden Architect',
    players: '1–2 Players',
    estimatedTime: '15–20 min',
    pacing: 'Solo or Co-op · Spatial Puzzle',
    edition: 'classic',
    summary:
      'Construct a 19-tile Grand Hexagon (1 center, 6 inner ring, 12 outer ring) while maximizing the total number of matching seams.',
    steps: [
      {
        lead: 'Grand Hexagon Setup:',
        body: 'Place 1 starter card in the center as ring 0. Deal a shared face-up hand of 4 cards and place the remaining 52 cards face down as your draw pile.',
      },
      {
        lead: 'Connected Placement:',
        body: 'On your turn, place 1 card from the shared hand into any empty space inside the 19-tile hexagonal boundary (1 center + 6 inner ring + 12 outer ring). Every placed card must match at least 1 touching neighbor; draw back up to 4.',
      },
      {
        lead: 'Optional Compost Cycling:',
        body: 'Once per turn, before placing a card, you may discard 1 card from the shared hand to a compost pile and draw a replacement from the draw pile. You still place 1 card onto the garden on that same turn—each composted card costs -1 point at final scoring.',
      },
      {
        lead: 'Multi-Seam Planning & Deadlocks:',
        body: 'Non-matching side seams are permitted when closing tight pockets, so try to leave 2-edge and 3-edge pockets open until you draw a multi-match card. If no card in hand can legally match inside the boundary, compost extra cards (-1 pt each) until one fits.',
      },
      {
        lead: 'Final Score & Rating:',
        body: 'When all 19 spaces are filled (or the draw pile runs empty), count 1 point for every matching interior seam across the garden minus 1 point per composted card. Score 26+ pts to win (30+ Master Gardener, 34+ Grand Architect).',
      },
    ],
    notes: [
      {
        lead: 'Strict Courtyard Challenge:',
        body: 'For a compact zero-mismatch puzzle, leave the center space empty and build a closed 6-card ring around it where all 6 seams strictly match, using at most 4 compost discards.',
      },
      {
        lead: '2-Player Co-op:',
        body: 'Keep all 4 hand cards face up on the table so both architects can plan pockets and compost choices together.',
      },
      {
        lead: 'Botanical Foliage Variant:',
        body: 'You may flip any card in hand to its Foliage side before placing—score 2 pts for every cross-face Bloom-to-Foliage matching seam (raise victory target to 36+ pts).',
      },
    ],
  },
  {
    number: '06',
    title: 'Hive Sabotage',
    players: '2–4 Players',
    estimatedTime: '20–30 min',
    pacing: 'Turn-Based · Convergence & Blocking',
    edition: 'classic',
    summary:
      'Grow your garden from an outer Anchor Card toward the Golden Center while blocking rival paths and scoring +4 / +9 multi-edge bridges.',
    steps: [
      {
        lead: 'Golden Center & Anchors:',
        body: 'Place 1 card in the center with the Golden Center marker on it. Give each player 1 starting Anchor Card placed outward from the center with 2 empty hex spaces in between (lay 2 temporary spacer cards edge-to-edge during setup, then shuffle them back into the deck). Deal 3 face-up cards to each player and set the rest as a draw pile.',
      },
      {
        lead: 'Expand or Block (Strict Matching):',
        body: 'On your turn, place 1 card matching every touching edge either to expand your own garden toward the Golden Center or adjacent to a rival’s frontier to block their route, then draw back up to 3. If none of your 3 cards fit legally, tuck 1 card under the draw pile, draw 1 replacement, and pass.',
      },
      {
        lead: 'First Bloom Trophy:',
        body: 'The first player whose placement on their turn completes an unbroken path of matching cards connecting their own Anchor Card to the Golden Center claims the Bloom +8 trophy marker.',
      },
      {
        lead: 'Multi-Edge Bridges:',
        body: 'Whenever your placed card touches and matches 2 or more already-placed tiles (within your own garden or bridging across two rival gardens), score bonus points immediately: collect a +4 token for matching 2 edges, or a +9 token for matching 3 edges.',
      },
      {
        lead: 'Final Tally:',
        body: 'Play until the draw pile and all hands empty (or no legal move remains). Add up your collected +4 and +9 bridge tokens, plus +8 points if you hold the Bloom trophy. Highest total score wins.',
      },
    ],
    notes: [
      {
        lead: '2-Player & 4-Player Layout:',
        body: 'For 2 players, place anchors directly opposite each other. For 4 players, place anchors along the 4 diagonal hex axes (Top-Right, Bottom-Right, Bottom-Left, Top-Left), leaving the Top and Bottom axes open—each 2 empty hex spaces from the center.',
      },
      {
        lead: 'Balanced 3-Player Setup:',
        body: 'Place the 3 Anchor Cards at equal 120° angles around the Golden Center along alternating hex axes (each separated by 2 empty hex spaces from the center).',
      },
      {
        lead: 'Botanical Foliage Variant:',
        body: 'Play blocking tiles adjacent to a rival’s frontier Foliage-side up so defensive thorns stand out clearly from blooming expansion routes.',
      },
    ],
  },
  {
    number: '07',
    title: 'Autumn Containment',
    players: '2–4 Players',
    estimatedTime: '15–25 min',
    pacing: 'Co-op · Turn-Based Survival',
    edition: 'classic',
    summary:
      'Use the parchment foliage card backs as spreading dormant roots and work together to seal every dormant tile inside a continuous living wall of blooms.',
    steps: [
      {
        lead: 'Dormant Seeds & Starting Bloom:',
        body: 'Place 2 cards parchment-side up (foliage backs showing) edge-to-edge in the center as Dormant Seeds, plus 1 bloom-side flower card touching one of them. Deal 3 bloom-up cards to each player from the draw pile and give the starting player the 1st Player marker.',
      },
      {
        lead: 'Build the Living Wall:',
        body: 'On your turn, place 1 card from your hand bloom-side up adjacent to at least 1 living bloom card, strictly matching every touching bloom edge (edges bordering dormant parchment tiles do not need to match), then draw back up to 3.',
      },
      {
        lead: 'Autumn Spread:',
        body: 'At the end of every full round (just before the 1st Player’s next turn), if any dormant parchment tile still has an empty adjacent space, place the top draw pile card foliage-side up onto the empty space touching decay that has the fewest living bloom neighbors (team breaks ties).',
      },
      {
        lead: 'Sealing Decay:',
        body: 'Once a dormant parchment tile has all 6 surrounding edges occupied by living blooms or other dormant tiles, it can no longer spread. Mark sealed tiles with a player token if helpful.',
      },
      {
        lead: 'Win & Loss:',
        body: 'The team wins immediately when zero empty spaces touch any dormant parchment tile. The team loses if 10 dormant tiles accumulate on the table or the draw pile runs empty before all decay is sealed.',
      },
    ],
    notes: [
      {
        lead: 'Difficulty Scaling:',
        body: 'Start with 1 Dormant Seed for Relaxed mode, 2 side-by-side Seeds for Standard, or 3 Seeds arranged in a loose triangle for Hard mode.',
      },
      {
        lead: 'Deadlock Turn:',
        body: 'If you cannot make a legal matching placement, discard 1 card from your hand out of the game, draw a replacement, and immediately trigger 1 extra Autumn Spread.',
      },
      {
        lead: 'Botanical Foliage Variant:',
        body: 'Instead of only sealing dormant parchment tiles, if living blooms surround a dormant tile and match at least 2 of its printed leaf edges by species, flip that dormant tile over to revive it into bloom!',
      },
    ],
  },
  {
    number: '08',
    title: 'Silent Pollination',
    players: '2–4 Players',
    estimatedTime: '20–30 min',
    pacing: 'Co-op · Limited-Communication Scoring',
    edition: 'classic',
    summary:
      'Keep hands hidden and coordinate silently with colored tokens to build high-scoring 2-edge and 3-edge pockets toward a shared team goal.',
    steps: [
      {
        lead: 'Secret Hands & Wilt Markers:',
        body: 'Place 1 starter card face up in the center, set the rest as a shared draw pile, and deal 3 cards to each player (kept hidden from teammates). Give each player 6 of their colored tokens for signaling, and place 3 spare colored tokens beside the draw pile as the team’s 3 Wilt Markers (your 3 allowed mistake turns).',
      },
      {
        lead: 'Silence Rule:',
        body: 'Players may never show their cards, point at their hand, or name any plant symbol aloud. All teamwork happens through card placement and tabletop token signals.',
      },
      {
        lead: 'Play or Signal:',
        body: 'On your turn, either Play 1 card strictly matching all touching edges (scoring 1 pt for 1 edge, 4 pts for 2 edges, or 9 pts for 3 edges into the shared team pool) and draw 1 card—OR Signal by placing 1 of your colored tokens onto any open flower edge on the table to ask teammates to keep it open or build a pocket beside it.',
      },
      {
        lead: 'Wilt Mistakes & Token Recovery:',
        body: 'Whenever any player builds onto a signaled edge (or fills the empty space facing it), return that token to its owner. If you cannot legally play and have no tokens left to signal, place a card on the outer rim for 0 points, draw 1 card, and discard 1 Wilt Marker (losing all 3 Wilt Markers ends the game in defeat).',
      },
      {
        lead: 'Team Target & Victory:',
        body: 'When the draw pile and all hands empty, tally the team’s scoring tokens: reach 55+ points to win (Standard), 70+ for Master Botanists, or 85+ for Grand Conservatory.',
      },
    ],
    notes: [
      {
        lead: 'Signal Timing:',
        body: 'You may place a signal token on any open flower edge—even one played earlier in the game—and leave multiple signals active on the board at once.',
      },
      {
        lead: 'Quick 36-Card Session:',
        body: 'For a brisk 15-minute cooperative puzzle, remove 20 cards from the draw pile before dealing (leaving 36 cards to play) and lower the Standard victory target to 36 points.',
      },
      {
        lead: 'Botanical Foliage Variant:',
        body: 'Play the table Bloom-side up while holding your 3 cards facing outward toward teammates on their Foliage side—forcing teammates to read your leaf silhouettes before signaling pockets.',
      },
    ],
  },
  {
    number: '09',
    title: 'Herbarium Match',
    players: '2–5 Players',
    estimatedTime: '15–20 min',
    pacing: 'Turn-Based · Bloom-to-Leaf Bridge',
    edition: 'botanical',
    summary:
      'Weave a living Bloom-and-Foliage tapestry where every placed card must bridge at least one white flower directly to its matching parchment leaf.',
    steps: [
      {
        lead: 'Tapestry Starter & Hands:',
        body: 'Place 1 starter card Bloom-side up in the center. Deal 3 cards to each player (players may inspect both faces of their hand) and set the remaining deck aside as a draw pile.',
      },
      {
        lead: 'Cross-Face Bridge Rule:',
        body: 'Every touching edge of a placed card must match its neighbor by species, AND at least ONE touching edge must be a Cross-Face Bridge (white Bloom touching parchment Foliage of the same species). Side seams touching a same-face neighbor are allowed as long as the species matches.',
      },
      {
        lead: 'Identify & Score:',
        body: 'On your turn, place 1 card legally, speak the matched plant’s common name aloud, and draw 1 replacement. Score 1 pt for 1 edge, 4 pts for 2 edges, or 9 pts for 3 edges—plus +1 bonus pt if 2 or more touching seams are Cross-Face Bridges.',
      },
      {
        lead: 'Linnaean Taxonomy Bonus:',
        body: 'Before setting your tile down (without peeking at the right-side italic print), also call out the species’ Latin genus or full binomial (e.g., “Nymphaea” or “Passiflora”) to claim +1 bonus point on that turn.',
      },
      {
        lead: 'Deadlock & Victory:',
        body: 'If no card in hand fits legally, place 1 card on the outer rim opposite-face to its neighbor for 0 pts, draw 1 card, and pass. When the draw pile and hands empty, highest score wins.',
      },
    ],
    notes: [
      {
        lead: 'Why Cross-Face Bridges Work:',
        body: 'Because 3 adjacent hexagons form a triangle, allowing same-face side seams while requiring at least 1 Bloom-to-Foliage bridge keeps 2-edge and 3-edge pockets open with virtually zero deadlocks.',
      },
      {
        lead: 'Verification Check:',
        body: 'Unsure if a leaf truly belongs to a flower? Read the subtle English and Latin labels tucked along the dashed dividers to settle any debate instantly.',
      },
    ],
  },
  {
    number: '10',
    title: 'Canopy & Understory',
    players: '2–4 Players',
    estimatedTime: '20–30 min',
    pacing: 'Turn-Based · Two-Stage Blooming',
    edition: 'botanical',
    summary:
      'Grow a leafy understory, align opposite 180° Sunbeam pairs, and flip mature foliage tiles cleanly onto their Bloom fronts with zero broken seams.',
    steps: [
      {
        lead: 'Foliage Seed & Hands:',
        body: 'Place 1 starter card Foliage-side up (parchment face) in the center. Deal 3 cards to each player and keep the draw pile Foliage-side up so the upcoming canopy stays mysterious.',
      },
      {
        lead: 'Action A — Plant Understory:',
        body: 'Place 1 card from your hand Foliage-side up strictly matching every touching edge (leaf-to-leaf or leaf-to-bloom of the same species), score 1 pt for 1 edge (or 3 pts for 2+ edges), and draw back up to 3. If deadlocked, tuck 1 card under the draw pile, draw 1 replacement, and pass.',
      },
      {
        lead: 'Action B — 180° Sunbeam Bloom:',
        body: 'Instead of placing a card, choose any Foliage-side tile on the table touching exactly 2 directly opposite neighbors (180° apart, e.g., Top & Bottom) and no side neighbors. Name 1 matched species and flip that tile across its opposite-edge axis onto its white Bloom front for +4 pts!',
      },
      {
        lead: 'Exact Mirror Symmetry:',
        body: 'Because each leaf prints directly behind its own flower, flipping a tile across an opposite-edge axis keeps both 180° neighbors 100% matched with zero broken seams—while reversing its 4 open side wedges for future plays.',
      },
      {
        lead: 'Endgame & Scoring:',
        body: 'Play ends when the draw pile and all hands empty, followed by 1 final Sunbeam Bloom action per player if available. Highest total score wins.',
      },
    ],
    notes: [
      {
        lead: 'Tactical Shading:',
        body: 'A Foliage tile can only flip cleanly along one of its 3 opposite-edge axes when no 3rd side neighbor blocks it—plant beside a rival’s Foliage tile to shade it and deny their +4 pt Bloom flip!',
      },
      {
        lead: 'Latin Bloom Bonus:',
        body: 'Naming the Latin genus of BOTH opposite matched species before flipping a tile into Bloom earns +2 extra points (+6 pts total).',
      },
    ],
  },
  {
    number: '11',
    title: 'Field Botanist’s Sprint',
    players: '2–6 Players',
    estimatedTime: '10–15 min',
    pacing: 'Real-Time · Foliage-Only Race',
    edition: 'botanical',
    summary:
      'High-speed simultaneous matching played strictly on the parchment Foliage backs—identify plants by leaf silhouette alone with zero flower colors.',
    steps: [
      {
        lead: 'Foliage-Side Deal:',
        body: 'Place 1 starter card Foliage-side up in the center. Deal the remaining cards evenly to all players as personal draw stashes (keeping Bloom sides hidden underneath) and flip 3 personal active cards Foliage-side up.',
      },
      {
        lead: 'Call & Snap by Leaf Alone:',
        body: 'There are no turns. At any moment, race to spot a matching leaf silhouette between one of your 3 active Foliage cards and any open edge on the table. Shout the plant’s name FIRST, then snap your card into place!',
      },
      {
        lead: 'Instant Bloom Challenge:',
        body: 'If any opponent doubts your plant name, they shout “Check!” and flip your placed card over to its Bloom front. If you named it correctly, the challenger takes 1 card from the outer perimeter into their stash; if you were wrong, you take your card back plus 1 penalty card from the outer rim.',
      },
      {
        lead: 'Refill & Deadlock:',
        body: 'Keep up to 3 Foliage cards active at once. If nobody can legally play, all players lift 1 outer perimeter tile simultaneously and resume racing.',
      },
      {
        lead: 'Victory:',
        body: 'The first botanist to empty both their stash and active cards wins immediately.',
      },
    ],
    notes: [
      {
        lead: 'Deal Counts & Pocket Rule:',
        body: 'Matches Game 1’s exact deal table (2P: 28 ea, 3P: 18 ea + 2 aside, 4P: 14 ea, 5P: 11 ea + 1 aside, 6P: 9 ea + 2 aside). Agree on Fast or Strict multi-neighbor pockets before starting.',
      },
      {
        lead: 'Linnaean Hard Mode:',
        body: 'For veteran plant enthusiasts, require calling the Latin genus (e.g., “Taraxacum”, “Opuntia”, “Trifolium”) instead of the English common name before placing.',
      },
    ],
  },
  {
    number: '12',
    title: 'Seasonal Harvest',
    players: '1–4 Players',
    estimatedTime: '20–25 min',
    pacing: 'Co-op · Two-Season Flip Engine',
    edition: 'botanical',
    summary:
      'Work together with a tight 22-card Conservatory Deck across Spring and Summer to cluster 15 foliage tiles and trigger cascading species blooms.',
    steps: [
      {
        lead: '22-Card Conservatory Setup:',
        body: 'Shuffle all 57 cards, count out a 22-card Conservatory Deck, and return the remaining 35 cards to the box. Place 1 card Foliage-side up in the center, deal 3 cards to each player (4 cards in Solo; keep hands open), and stack the rest face down as your Seasonal Deck.',
      },
      {
        lead: 'Phase 1 — Spring Growth:',
        body: 'Play cards Foliage-side up strictly matching all touching leaf edges—drawing back up to your hand limit after each play—until 15 connected Foliage tiles cover the table. Cluster shared species onto adjacent tiles so Summer cascades can chain! (If stuck in Spring, compost 1 card out of the game and draw 1 replacement.)',
      },
      {
        lead: 'Phase 2 — Summer Bloom Cascades:',
        body: 'Once 15 tiles are planted, on each turn discard 1 card from your hand showing a species on the table and flip ONE Foliage tile bearing that species onto its Bloom front. Every connected Foliage tile adjacent to it (and transitively along adjacent tiles) that ALSO contains that named species flips into Bloom in one chain reaction!',
      },
      {
        lead: 'Cross-Pollination Draw:',
        body: 'After resolving a Summer cascade, draw 1 card from the Seasonal Deck if any remain. Whenever a single cascade flips 3 or more tiles at once, immediately recycle 1 discarded card to the bottom of the Seasonal Deck.',
      },
      {
        lead: 'Harvest Victory:',
        body: 'When the Seasonal Deck and all hands run empty (or all 15 tiles bloom), count blooming white tiles: 12+ wins Standard, 14 earns Master Conservatory, and all 15 wins Grand Herbarium!',
      },
    ],
    notes: [
      {
        lead: 'Difficulty Scaling:',
        body: 'Use 22 cards for Standard tension (cascades are essential to reach 14–15 blooms), 23 cards for Relaxed play, or 21 cards for Hard Conservatory.',
      },
      {
        lead: 'Why Spring Clustering Matters:',
        body: 'With 22 total cards (1 starter + 14 Spring placements), only 7 cards remain for Summer—so single-tile flips cannot win alone; deliberate 2- and 3-tile species clusters make victory possible.',
      },
    ],
  },
];

export const ALL_GAME_CATALOG: GameCatalogEntry[] = [
  GAME_1_META,
  GAME_2_META,
  ...ADDITIONAL_GAME_MODES.map((m) => ({
    number: m.number,
    title: m.title,
    players: m.players,
    estimatedTime: m.estimatedTime,
    pacing: m.pacing,
    edition: m.edition,
  })),
];

export const GAME_CREATOR_NAME = 'Adrian Tosca';
export const GAME_TAGLINE = 'A Botanical Hexagonal Pattern-Matching Tabletop Game';
export const RULEBOOK_PAGE_COUNT = 6;




