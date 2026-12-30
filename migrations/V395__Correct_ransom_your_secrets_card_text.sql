-- Match the printed ability on erb/specials/013_ransom_your_secrets.png.
UPDATE special_cards
SET card_effect = 'Opponent must immediately, and after each Venture Phase, reveal hand and play open handed for remainder of game. On their turn, Opponent may discard any 2 cards, placed or in hand, to negate this card. **One Per Deck**',
    updated_at = NOW()
WHERE set = 'ERB'
  AND set_number = '013'
  AND character_name = 'Angry Mob: Modern Age'
  AND name = 'Ransom Your Secrets';
