-- Kyle approved these transcription repairs after comparison with the printed
-- ERB #045 and #051 faces. These are data corrections, not new official errata.
-- Evidence: src/resources/cards/images/erb/specials/045_network_of_thieves.png
--           src/resources/cards/images/erb/specials/051_distracting_intervention.png
-- Match every printing, including 045F and 051F.

UPDATE special_cards
SET card_effect = $effect$Acts as a level 6 Intelligence attack. If successful, target character must discard 2 cards of Opponent's choice. Cards must be placed to target or in hand.$effect$,
    updated_at = NOW()
WHERE set = 'ERB' AND character_name = 'Count of Monte Cristo' AND name = 'Network of Thieves';

UPDATE special_cards
SET card_effect = $effect$Play this card in front of Cthulhu or teammate. For remainder of game, target character may not be attacked until this card is attacked. This card may not be defended and is KO'd after 1 hit. May be played from Reserve.$effect$,
    updated_at = NOW()
WHERE set = 'ERB' AND character_name = 'Cthulhu' AND name = 'Distracting Intervention';

DO $$
BEGIN
    IF EXISTS (
        WITH expected (character_name, name, set_number, effect) AS (
            VALUES
                ('Count of Monte Cristo', 'Network of Thieves', '045',
                    $effect$Acts as a level 6 Intelligence attack. If successful, target character must discard 2 cards of Opponent's choice. Cards must be placed to target or in hand.$effect$),
                ('Count of Monte Cristo', 'Network of Thieves', '045F',
                    $effect$Acts as a level 6 Intelligence attack. If successful, target character must discard 2 cards of Opponent's choice. Cards must be placed to target or in hand.$effect$),
                ('Cthulhu', 'Distracting Intervention', '051',
                    $effect$Play this card in front of Cthulhu or teammate. For remainder of game, target character may not be attacked until this card is attacked. This card may not be defended and is KO'd after 1 hit. May be played from Reserve.$effect$),
                ('Cthulhu', 'Distracting Intervention', '051F',
                    $effect$Play this card in front of Cthulhu or teammate. For remainder of game, target character may not be attacked until this card is attacked. This card may not be defended and is KO'd after 1 hit. May be played from Reserve.$effect$)
        )
        SELECT 1 FROM expected x WHERE NOT EXISTS (
            SELECT 1 FROM special_cards sc
            WHERE sc.set = 'ERB' AND sc.character_name = x.character_name
                AND sc.name = x.name AND sc.set_number = x.set_number AND sc.card_effect = x.effect
        )
    ) THEN
        RAISE EXCEPTION 'Verified ERB text corrections must reach both normal and foil printings';
    END IF;
END $$;
