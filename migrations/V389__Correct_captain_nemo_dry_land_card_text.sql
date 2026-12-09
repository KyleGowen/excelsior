-- Match the printed text on Captain Nemo's ERB #030 Special.
UPDATE special_cards
SET card_effect = 'Avoid 1 attack and move Captain Nemo into Reserve for remainder of battle. Captain Nemo may attack with Special cards from Reserve. If Opponent cannot target any Front Line character, immediately return Captain Nemo to the Front Line. **One Per Deck**',
    updated_at = NOW()
WHERE set = 'ERB'
  AND set_number = '030'
  AND character_name = 'Captain Nemo'
  AND name = 'Never Set Foot on Dry Land';
