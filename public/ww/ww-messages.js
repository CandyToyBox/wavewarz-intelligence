/* WaveWarz messages: one catalog of plain-language errors, warnings and confirmations, and the function that turns
   whatever the connector throws into one of them.

   Why: wavewarz.com's code says things like "Transaction simulation failed" and "Failed to fetch". Visitors should read
   what happened, whether any money moved, and what to do next.

   How a page uses it (nothing here is required for a page to work; without this file the page keeps its own fallback):
     WWMsg.line(err, 'That did not go through. Check your wallet before trying again.')   -> one sentence for an inline error
     WWMsg.plain(err)  -> { id, kind, title, body, raw }                                   -> for a toast, strip or dialog
   `err` can be an Error, an object with userMessage, or a plain string. The second argument of line() is a catalog id or a
   sentence; it is used when nothing in the catalog matches and the raw text looks like developer text.

   Rules for every entry (docs: design-system README, "Messages"):
   - Title: what happened, 2 to 6 words, sentence case. Body: what it means and the one next step. No codes, no stack traces,
     no "RPC", "simulation", "blockhash", "PDA", "slippage", "devnet" or "program".
   - Say whether money moved. "Nothing was charged." only where that is certain (the step failed before anything was sent).
     Where it is not certain, say "Check your wallet before trying again."
   - Running-text spelling: WaveWarz, Quick Battlez (the capital-Z forms are for logos, headlines and buttons).
   - kind: error (Danger Coral), warn (amber, a pending or caution state), ok (green), info (wave blue). */
(function (root) {
  'use strict';

  /* [id, group, kind, regex source (matched against the raw text), raw example, title, body]
     {1} {2} in a title or body are filled from the regex's capture groups. */
  var G = {
    wallet: 'Wallet and connection', trade: 'Buying and selling', withdraw: 'Withdrawing', vote: 'Voting, tips and feedback',
    queue: 'Quick Battlez queue and launch', audius: 'Audius', cc: 'Create a Community Battle', dj: 'DJ Wavy Breakdown',
    donate: 'Donate', admin: 'Admin', net: 'Loading and the network', steps: 'Progress while a payment runs'
  };
  var R = [
    /* ---- wallet and connection ---- */
    ['wallet-connect', 'wallet', 'error', 'connect your wallet(?! to (vote|launch|skip))|wallet not connected|wallet must have publickey|connect a wallet to pay', 'Please connect your wallet to continue', 'Connect your wallet first', 'Connect a wallet to do this. It takes a few seconds and nothing is sent yet.'],
    ['wallet-failed', 'wallet', 'error', 'wallet did not connect|failed to connect', 'The wallet did not connect.', 'Your wallet did not connect', 'Open your wallet app, unlock it and try again. Nothing was charged.'],
    ['wallet-cancelled', 'wallet', 'info', 'cancell?ed (in|by)|cancelled in wallet|user (rejected|denied|cancel)|request (was )?rejected|transaction cancel', 'Transaction cancelled in wallet. No SOL was sent.', 'You cancelled it', 'No SOL was sent. Press the button again when you are ready.'],
    ['wallet-cannot-sign', 'wallet', 'error', 'does not support (message |transaction )?signing', 'Wallet does not support transaction signing', 'This wallet cannot approve that', 'Try Phantom or Solflare. Nothing was sent.'],
    ['wallet-no-signature', 'wallet', 'warn', 'did not return a transaction signature', 'Wallet did not return a transaction signature', 'Your wallet did not confirm', 'Look for a waiting request in your wallet, then try again. Check your wallet first so you do not pay twice.'],
    ['wallet-network', 'wallet', 'warn', 'switch your wallet to devnet|wrong network', 'Please switch your wallet to Devnet network to participate in battles', 'Switch your wallet network', 'Set your wallet to the main Solana network, then try again.'],
    ['wallet-address', 'wallet', 'error', 'valid (solana )?wallet address(?! for artist)|invalid waveWarz wallet|empty waveWarz wallet|invalid .{0,20}wallet configuration|missing .{0,20}wallet configuration|wallet address not found', 'Please enter a valid wallet address for', 'That wallet address is not valid', 'Check it for a missing or extra letter or number. Wallet addresses are 32 to 44 letters and numbers.'],
    ['wallet-creator-match', 'wallet', 'error', 'creator wallet must match connected wallet', 'Creator wallet must match connected wallet', 'Use the creator wallet', 'The wallet you connected is not the creator wallet you entered. Connect the same wallet, or change the address.'],

    /* ---- withdrawing ---- */
    ['withdraw-none', 'withdraw', 'info', 'no tokens to withdraw|nothing to withdraw', 'No tokens to withdraw', 'Nothing to withdraw here', 'You do not hold shares in this battle. If you sold before it ended, there is nothing left to collect.'],
    ['withdraw-failed', 'withdraw', 'error', 'withdraw.{0,30}failed|insufficient funds for withdrawal|unable to fetch transaction details for claim|user wallet not found in transaction', 'Withdraw transaction simulation failed', 'The withdrawal did not go through', 'Your shares are still yours. Check your wallet, then try again.'],
    ['battle-live-still', 'withdraw', 'info', 'battle is still active', 'Battle is still active', 'The battle is still live', 'Withdrawals open when the timer ends.'],
    ['battle-settled', 'withdraw', 'info', 'winner has already been decided', 'Winner has already been decided', 'This battle is already settled', 'Open the battle page to see the result and withdraw.'],
    ['battle-tie', 'withdraw', 'info', 'cannot end in a tie', 'Cannot end in a tie', 'It is tied right now', 'A battle cannot end in a tie. It settles when one side is ahead.'],
    ['battle-end-failed', 'withdraw', 'error', 'failed to end battle|error ending battle|end battle transaction', 'Failed to end battle', 'The battle did not end', 'Try again in a moment. Nothing was charged.'],

    /* ---- buying and selling ---- */
    ['trade-no-sol', 'trade', 'error', 'insufficient (sol|funds)|not enough sol|insufficient balance to complete the purchase', 'Insufficient SOL to complete this purchase (including fees).', 'Not enough SOL', 'Your wallet needs a little more SOL for the amount and the network fee. Add SOL or try a smaller amount. Nothing was charged.'],
    ['trade-too-big', 'trade', 'error', 'amount too large|output too large|transaction amount too large', 'Transaction amount too large. Try a smaller amount.', 'That amount is too big', 'Try a smaller amount.'],
    ['trade-price-moved', 'trade', 'warn', 'slippage|price impact|market movement|fewer tokens than expected', 'Transaction would result in fewer tokens than expected. Try again.', 'The price moved', 'It changed while you were approving. Nothing was charged. Try again, or try a smaller amount.'],
    ['trade-timeout', 'trade', 'warn', 'blockhash|congestion|took too long to confirm|failed to confirm$|transaction failed to confirm|background finalized', 'Transaction took too long to confirm. Try again.', 'We could not confirm it yet', 'The network was slow. Check your wallet or the battle page before you try again, so you do not pay twice.'],
    ['trade-duplicate', 'trade', 'info', 'already (been )?processed', 'This transaction was already processed. Check your balance.', 'That already went through', 'Check your balance. You do not need to do it again.'],
    ['trade-checked', 'trade', 'error', 'simulat|account data is invalid|uninitialized|account not initialized|program coder|program not initialized|preflight', 'Transaction simulation failed', 'That could not be sent', 'We checked it before sending and it would not work, so nothing was charged. Wait a moment and try again.'],
    ['trade-failed', 'trade', 'error', 'transaction failed|failed to (buy|sell)|sell tokens transaction failed|program (log|error)', 'Failed to buy tokens', 'That did not go through', 'Check your wallet before trying again.'],
    ['trade-no-balance-sell', 'trade', 'info', 'insufficient balance to complete the sale|no tokens to sell', 'Insufficient balance to complete the sale', 'Nothing to sell on this side', 'You do not hold shares of this song. Buy first, then you can sell.'],

    /* ---- voting, tips and feedback ---- */
    ['vote-connect', 'vote', 'info', 'connect your wallet to vote', 'Connect your wallet to vote', 'Connect to vote', 'Voting is free. Connect your wallet so each wallet counts once.'],
    ['vote-locked', 'vote', 'info', 'poll is locked|voting is closed', 'Poll is locked', 'Voting is closed', 'The poll locks near the end of a battle. Your vote cannot be added now.'],
    ['vote-failed', 'vote', 'error', 'vote (failed|did not)', 'Vote failed: ', 'Your vote did not count', 'Nothing was charged. Try again.'],
    ['donor-save', 'donate', 'warn', 'failed to save donor', 'Failed to save donor information', 'We could not save your donor note', 'Check your wallet to see whether the donation went through before you try again.'],
    ['message-failed', 'vote', 'error', 'failed to send message|feedback failed', 'Failed to send message. Please try again.', 'That message did not send', 'Try again in a moment.'],
    ['message-ok', 'vote', 'ok', 'message sent successfully', 'Message sent successfully!', 'Message sent', 'Thank you. We read every one.'],

    /* ---- Quick Battlez queue and launch ---- */
    ['launch-connect', 'queue', 'info', 'connect your wallet to (launch|skip)', 'Please connect your wallet to launch a Quick BattleZ.', 'Connect to continue', 'Connect your wallet to launch or skip in the queue.'],
    ['queue-empty', 'queue', 'info', 'no queued quick battl|queued quick battl.{0,5} not found', 'No queued Quick BattleZ to launch.', 'Nothing is waiting in the queue', 'Reserve a matchup to start one.'],
    ['artist-wallet', 'queue', 'warn', 'missing artist wallet|failed to initialize artist wallets|artist wallet', 'Failed to initialize artist wallets for this Quick BattleZ. Please try again.', 'An artist wallet is not ready', 'We could not set this battle up. Try again in a moment. If it keeps happening, the artist may need to reconnect on Audius.'],
    ['launch-failed', 'queue', 'error', 'failed to confirm quick battl.{0,5} launch|unexpected error launching|launch intent', 'Failed to confirm Quick BattleZ launch.', 'The launch did not go through', 'Check your wallet before trying again.'],
    ['launch-ok', 'queue', 'ok', 'launched successfully', 'Quick BattleZ launched successfully!', 'Quick Battlez launched', 'Your battle is live. Share the link.'],
    ['skip-failed', 'queue', 'error', 'skip intent|locked bid|failed to create skip', 'Failed to create skip intent for this Quick BattleZ.', 'Skipping did not work', 'Nothing was charged. Try again.'],
    ['queue-load', 'queue', 'error', 'failed to load (recent )?quick battl|unexpected error loading', 'Failed to load Quick BattleZ overview.', 'The queue did not load', 'Check your connection and try again.'],
    ['reserve-ok', 'queue', 'ok', 'reserved successfully', 'Quick BattleZ reserved successfully and added to the queue.', 'You are in the queue', 'Your matchup is reserved. Your place shows on the queue page.'],
    ['reserve-failed', 'queue', 'error', 'failed to queue quick battl|unexpected error reserving|reservation did not', 'Failed to queue Quick BattleZ.', 'The reservation did not go through', 'Check your wallet before trying again.'],
    ['swap-failed', 'queue', 'error', 'failed to swap the track|unexpected error swapping', 'Failed to swap the track. Please try another one.', 'That song could not be swapped', 'Pick another song from your catalog. There is no extra fee.'],
    ['track-removed', 'queue', 'warn', 'track was removed from audius', 'That track was removed from Audius.', 'That song is gone from Audius', 'Choose another song from your catalog to use instead. There is no extra fee.'],

    /* ---- Audius ---- */
    ['audius-wallet', 'audius', 'warn', 'solana wallet that is linked to your audius profile', 'Connect the Solana wallet that is linked to your Audius profile, then try again.', 'Use your Audius wallet', 'Connect the wallet that is linked to your Audius profile, then try again.'],
    ['audius-verify', 'audius', 'error', 'failed to verify audius|unexpected error verifying', 'Failed to verify Audius profile.', 'We could not verify your Audius profile', 'Connect the wallet that is linked to your Audius account, then try again.'],
    ['audius-none', 'audius', 'info', 'returned no tracks|no tracks were found|no tracks to sync', 'Audius profile is linked, but Audius returned no tracks.', 'No public songs found', 'Make your songs public on Audius, then press Resync.'],
    ['audius-sync', 'audius', 'warn', 'could not (re)?sync|unexpected error while (re)?syncing|could not sync tracks automatically', 'Could not resync tracks right now. Please try again in a few minutes.', 'Your songs did not sync', 'Your profile is connected. Press Resync on the Battle setup page in a few minutes.'],
    ['audius-synced', 'audius', 'ok', 'tracks (re)?synced', 'Audius tracks synced. Your catalog is now battle-ready on WaveWarz.', 'Songs synced', 'Your latest releases are ready for battles.'],
    ['audius-connected', 'audius', 'ok', 'profile connected successfully', 'Audius profile connected successfully.', 'Audius connected', 'Your profile is linked to your wallet.'],
    ['audius-tracks-load', 'audius', 'error', 'failed to load audius tracks|unexpected error fetching audius', 'Failed to load Audius tracks.', 'Your songs did not load', 'Check your connection and try again.'],
    ['audius-remove', 'audius', 'error', 'failed to remove track|unexpected error removing', 'Failed to remove track.', 'That song was not removed', 'Try again in a moment.'],
    ['audius-play', 'audius', 'warn', 'could not play here', 'This song could not play here. Try it on Audius.', 'That song could not play here', 'Open it on Audius to listen.'],

    /* ---- Create a Community Battle (form fields) ---- */
    ['cc-duration-range', 'cc', 'error', 'duration must be between', 'Battle duration must be between 5 minutes and 24 hours', 'Battles run 5 minutes to 24 hours', 'Pick a length in that range using the minutes, hours or days boxes.'],
    ['cc-duration-fix', 'cc', 'error', 'correct the battle duration', 'Please correct the battle duration fields before submitting.', 'Fix the battle length first', 'One of the length boxes is not a valid number.'],
    ['cc-image-missing', 'cc', 'error', 'upload a battle image|battle image is required', 'Please upload a battle image', 'Add a battle image', 'Every battle needs a cover image.'],
    ['cc-image-type', 'cc', 'error', 'upload a jpeg, png, or webp', 'Please upload a JPEG, PNG, or WebP image', 'Use a JPEG, PNG or WebP image', 'Other file types cannot be used.'],
    ['cc-image-size', 'cc', 'error', 'smaller than 5 ?mb', 'Image must be smaller than 5MB', 'That image is over 5 MB', 'Use a smaller file.'],
    ['cc-image-width', 'cc', 'error', 'at least 800 ?px wide', 'Image must be at least 800px wide', 'That image is too small', 'Use one that is at least 800 pixels wide.'],
    ['cc-image-shape', 'cc', 'error', 'square \\(1:1\\) or portrait', 'Image must be square (1:1) or portrait up to 9:16 format', 'That image is the wrong shape', 'Use a square image, or a tall one up to 9:16.'],
    ['cc-stream', 'cc', 'error', 'enter the stream link', 'Please enter the stream link', 'Add the stream link', 'Paste the link where people can watch the battle.'],
    ['cc-music', 'cc', 'error', 'enter both music links', 'Please enter both music links', 'Add both music links', 'Paste one song link for each artist.'],
    ['cc-names', 'cc', 'error', 'enter both artist names', 'Please enter both artist names', 'Add both artist names', 'Both names show on the battle page.'],
    ['cc-artist-address', 'cc', 'error', 'valid solana wallet address for artist (\\d)', 'Please enter a valid Solana wallet address for Artist 1', 'Artist {1} needs a valid wallet address', 'Check it for a missing or extra letter or number.'],
    ['cc-terms', 'cc', 'error', 'accept the community battle terms', 'You must review and accept the Community Battle Terms & Conditions before creating a battle.', 'Accept the terms first', 'Read the Community Battle terms and tick the box to continue.'],
    ['cc-balance-creator', 'cc', 'error', 'creator wallet must have at least ([\\d.]+)', 'Creator wallet must have at least 0.017 SOL', 'The creator wallet needs more SOL', 'It needs at least {1} SOL for the setup fee and network costs.'],
    ['cc-balance-artist', 'cc', 'error', 'artist (\\d) wallet must have at least ([\\d.]+)', 'Artist 1 wallet must have at least 0.001 SOL for fees', 'Artist {1} wallet needs more SOL', 'It needs at least {2} SOL to cover network fees.'],
    ['cc-balance-check', 'cc', 'error', 'failed to check', 'Failed to check wallet balances', 'We could not check the balances', 'Try again in a moment.'],
    ['cc-init-failed', 'cc', 'error', 'failed to initialize', 'Failed to initialize Artist 1 wallet', 'That wallet could not be set up', 'Try again in a moment. Nothing was charged.'],
    ['cc-init-ok', 'cc', 'ok', 'successfully initialized', 'Successfully initialized Artist 1 wallet', 'Wallet ready', 'It can be used in a battle.'],
    ['cc-fee-buffer', 'cc', 'warn', 'network fee buffer', 'Creator wallet fell below the required network fee buffer after paying the initialization fee.', 'The creator wallet ran low', 'After the setup fee, it does not have enough SOL for the next step. Add SOL and try again.'],
    ['cc-balances-changed', 'cc', 'warn', 'balances changed during processing', 'Artist wallet balances changed during processing.', 'A wallet balance changed', 'Make sure both artist wallets hold at least 0.001 SOL, then try again.'],
    ['cc-save-failed', 'cc', 'error', 'failed to save battle', 'Failed to save battle:', 'Your battle was not saved', 'Check your wallet before trying again, in case the setup fee was taken.'],
    ['cc-created', 'cc', 'ok', 'battle created successfully', 'Battle created successfully!', 'Your battle is created', 'Open the battle page to share it.'],

    /* ---- DJ Wavy Breakdown ---- */
    ['dj-paid-nothing', 'dj', 'warn', 'payment went through but no breakdown', 'The payment went through but no breakdown was created. Do not pay again. Contact us with your wallet address.', 'Paid, but no breakdown yet', 'Do not pay again. Contact us with your wallet address and we will fix it.'],
    ['dj-pay-failed', 'dj', 'error', 'payment did not go through', 'The payment did not go through.', 'The payment did not go through', 'Check your wallet before trying again.'],
    ['dj-card', 'dj', 'warn', 'card could not', 'The card could not be made.', 'The card could not be made', 'Try again in a moment.'],

    /* ---- admin ---- */
    ['admin-login', 'admin', 'error', 'invalid password|login failed', 'Invalid password', 'That password is not right', 'Check it and try again.'],
    ['battle-extend', 'wallet', 'error', 'failed to extend battle', 'Failed to extend battle. Please try again.', 'The battle was not extended', 'Nothing was charged. Try again in a moment.'],

    /* ---- loading and the network ---- */
    ['net-offline', 'net', 'error', 'failed to fetch|networkerror|load failed|fetch failed|network request failed|failed to load', 'Failed to fetch', 'No connection', 'We could not reach WaveWarz. Check your connection and try again.'],
    ['net-busy', 'net', 'warn', 'no healthy|rpc|operation failed after|after multiple retries|\\b429\\b|too many requests|rate limit', 'Failed to complete RPC request after multiple retries', 'The network is busy', 'We could not reach Solana just now. Wait a minute and try again.'],
    ['net-battle-missing', 'net', 'error', 'battle (id )?not found|battle account|no battle id provided|battle id not found', 'Battle account not found. This battle ID (', 'We could not find that battle', 'The link may be wrong, or the battle is not on the network yet. Go to the queue to see what is live.'],
    ['net-refresh', 'net', 'warn', 'refreshing data|refresh data|load battle data|error fetching|connection or battle data', 'Failed to refresh data:', 'The numbers did not refresh', 'We will keep trying. Reload the page if it stays stuck.'],
    ['net-unknown', 'net', 'error', 'unknown error|unexpected error|something went wrong', 'Unknown error occurred during simulation. Please try again or contact support.', 'Something went wrong', 'Nothing was charged. Try again in a moment.']
  ];

  /* progress lines shown while a payment runs (not errors; no codes, no jargon) */
  var P = [
    ['Preparing transaction...', 'Getting it ready'],
    ['Simulating withdraw transaction...', 'Checking it first'],
    ['Signing transaction...', 'Approve it in your wallet'],
    ['Transaction sent, waiting for confirmation...', 'Sent. Waiting for the network'],
    ['Waiting for confirmation...', 'Waiting for the network'],
    ['Updating compute units based on simulation', 'Setting the network fee']
  ];

  var rules = R.map(function (r) { return { id: r[0], group: r[1], kind: r[2], re: new RegExp(r[3], 'i'), raw: r[4], title: r[5], body: r[6] }; });
  var byId = {}; rules.forEach(function (r) { byId[r.id] = r; });
  var GENERIC = { id: 'generic', group: 'net', kind: 'error', title: 'That did not go through', body: 'Check your wallet before trying again.' };
  var DEV = /\b(failed|error|exception|undefined|null|simulat|rpc|pda|blockhash|lamport|anchor|program|devnet|0x[0-9a-f]+|\[object)\b/i;

  function rawOf(e) {
    if (e == null) return '';
    if (typeof e === 'string') return e;
    return String(e.userMessage || e.message || e.error || '');
  }
  function fill(s, m) { return s.replace(/\{(\d)\}/g, function (_, i) { return (m && m[i]) || ''; }); }
  function hit(text) {
    for (var i = 0; i < rules.length; i++) { var m = rules[i].re.exec(text); if (m) return { r: rules[i], m: m }; }
    return null;
  }
  function plain(e, fallback) {
    var raw = rawOf(e).trim(), h = raw && hit(raw);
    if (h) return { id: h.r.id, kind: h.r.kind, title: fill(h.r.title, h.m), body: fill(h.r.body, h.m), raw: raw };
    if (raw && raw.length < 160 && !DEV.test(raw)) {            /* already plain: pass it through untouched */
      var dot = raw.indexOf('. ');
      return dot > 0 ? { id: 'passthrough', kind: 'error', title: raw.slice(0, dot), body: raw.slice(dot + 2), raw: raw } : { id: 'passthrough', kind: 'error', title: raw.replace(/\.$/, ''), body: '', raw: raw };
    }
    var f = fallback && byId[fallback];
    if (f) return { id: f.id, kind: f.kind, title: f.title, body: f.body, raw: raw };
    if (fallback) { var d = fallback.indexOf('. '); return { id: 'fallback', kind: 'error', title: d > 0 ? fallback.slice(0, d) : fallback.replace(/\.$/, ''), body: d > 0 ? fallback.slice(d + 2) : '', raw: raw }; }
    return { id: GENERIC.id, kind: GENERIC.kind, title: GENERIC.title, body: GENERIC.body, raw: raw };
  }
  function sentence(p) { return p.body ? (/[.!?]$/.test(p.title) ? p.title : p.title + '.') + ' ' + p.body : (/[.!?]$/.test(p.title) ? p.title : p.title + '.'); }
  function line(e, fallback) { return sentence(plain(e, fallback)); }
  function progress(text) {
    for (var i = 0; i < P.length; i++) if (String(text).toLowerCase().indexOf(P[i][0].toLowerCase().replace(/\.\.\.$/, '')) === 0) return P[i][1];
    return text;
  }

  root.WWMsg = { groups: G, rules: rules, byId: byId, progressLines: P, plain: plain, line: line, progress: progress, sentence: sentence, generic: GENERIC };
})(typeof window !== 'undefined' ? window : globalThis);
