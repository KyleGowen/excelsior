-- Official Play Network release, December 2, 2026:
-- https://overpower.game/resources/errata/#op-top
-- Kyle approved replacing the original single-release numbering constraints.
-- Manual inverse: reversible/V387__December_2026_errata.sql.disabled

ALTER TABLE errata ADD COLUMN source_published_on DATE;
UPDATE errata SET source_published_on = DATE '2026-09-01';
ALTER TABLE errata ALTER COLUMN source_published_on SET NOT NULL;
ALTER TABLE errata DROP CONSTRAINT errata_source_section_key;
ALTER TABLE errata DROP CONSTRAINT errata_source_section_chk;
ALTER TABLE errata ADD CONSTRAINT errata_source_section_chk CHECK (source_section > 0);
ALTER TABLE errata ADD CONSTRAINT errata_release_section_unique
    UNIQUE (source_published_on, source_section);

INSERT INTO errata (source_published_on, source_section, entry_title, entry_text, source_url) VALUES
(
    DATE '2026-12-02', 1,
    $title$The Flaxans — Portal to Dimensional Home$title$,
    $entry$Both modes on this card send the Flaxans into Reserve for the remainder of battle.$entry$,
    'https://overpower.game/resources/errata/#rc1'
),
(
    DATE '2026-12-02', 2,
    $title$Defensive cards that “end the turn”$title$,
    $entry$Any card played as a defensive action that “ends the turn” ends the turn immediately. Any attacks played by the opponent affected by such a card do not trigger secondary effects.$entry$,
    'https://overpower.game/resources/errata/#rc2'
),
(
    DATE '2026-12-02', 3,
    $title$Michonne — Post-Apocalyptic Lawyer$title$,
    $entry$Discard mode only works against discard effects that actually use the word DISCARD.$entry$,
    'https://overpower.game/resources/errata/#rc3'
),
(
    DATE '2026-12-02', 4,
    $title$Allen the Alien — Near Death Experience$title$,
    $entry$Instead of “When Allen is KO’d, process his KO normally…”, going forward this card will act as “The first time Allen is KO’d, process his KO normally…”$entry$,
    'https://overpower.game/resources/errata/#rc4'
);

-- Resolve identities, including every foil/alternate printing, rather than UUIDs.
WITH expected (source_section, card_set, character_name, card_name) AS (
    VALUES
        (1, 'SKY', 'The Flaxans', 'Portal To Dimensional Home'),
        (2, 'ERB', 'Carson of Venus', 'Sometimes Piracy is the Best Option'),
        (2, 'ERB', 'Dejah Thoris', 'Protector of Barsoom'),
        (2, 'SKY', 'Omni-Man', 'I''m Here to Help'),
        (2, 'SKY', 'Black Samson', 'The Soul of a Hero'),
        (3, 'SKY', 'Michonne', 'Post-Apocalyptic Lawyer'),
        (4, 'SKY', 'Allen The Alien', 'Near Death Experience')
)
INSERT INTO card_errata (errata_id, card_id, card_type, display_text)
SELECT e.id, sc.id, 'special',
    E'December 2, 2026 ruling (takes precedence over earlier guidance):\n\n' || e.entry_text
FROM expected x
JOIN errata e ON e.source_published_on = DATE '2026-12-02'
    AND e.source_section = x.source_section
JOIN special_cards sc ON sc.set = x.card_set
    AND sc.character_name = x.character_name AND sc.name = x.card_name;

-- Hershel Greene is a defensive Aspect, not a Special; it has no shield column.
INSERT INTO card_errata (errata_id, card_id, card_type, display_text)
SELECT e.id, a.id, 'aspect',
    E'December 2, 2026 ruling (takes precedence over earlier guidance):\n\n' || e.entry_text
FROM errata e
JOIN aspects a ON a.set = 'SKY' AND a.name = 'Hershel Greene'
WHERE e.source_published_on = DATE '2026-12-02' AND e.source_section = 2;

-- Only #4 changes catalog wording. #1–3 are interpretive clarifications.
UPDATE special_cards
SET card_effect = REPLACE(card_effect, 'When Allen is KO''d,', 'The first time Allen is KO''d,'),
    updated_at = NOW()
WHERE set = 'SKY' AND character_name = 'Allen The Alien' AND name = 'Near Death Experience';

DO $$
BEGIN
    IF (SELECT COUNT(*) FROM errata WHERE source_published_on = DATE '2026-09-01') <> 23
       OR (SELECT COUNT(*) FROM errata WHERE source_published_on = DATE '2026-12-02') <> 4 THEN
        RAISE EXCEPTION 'Expected all 23 September rulings and 4 December rulings';
    END IF;

    -- Fail if even one canonical target is missing; association counts alone can
    -- hide a missing card behind a foil of a different identity.
    IF EXISTS (
        WITH expected (section, card_set, set_number, character_name, name) AS (
            VALUES
                (1, 'SKY', '057', 'The Flaxans', 'Portal To Dimensional Home'),
                (2, 'ERB', '039', 'Carson of Venus', 'Sometimes Piracy is the Best Option'),
                (2, 'ERB', '060', 'Dejah Thoris', 'Protector of Barsoom'),
                (2, 'SKY', '009', 'Omni-Man', 'I''m Here to Help'),
                (2, 'SKY', '124', 'Black Samson', 'The Soul of a Hero'),
                (3, 'SKY', '146', 'Michonne', 'Post-Apocalyptic Lawyer'),
                (4, 'SKY', '048', 'Allen The Alien', 'Near Death Experience')
        )
        SELECT 1 FROM expected x WHERE NOT EXISTS (
            SELECT 1 FROM special_cards sc
            JOIN card_errata ce ON ce.card_id = sc.id AND ce.card_type = 'special'
            JOIN errata e ON e.id = ce.errata_id
            WHERE sc.set = x.card_set AND sc.set_number = x.set_number
                AND sc.character_name = x.character_name AND sc.name = x.name
                AND e.source_published_on = DATE '2026-12-02' AND e.source_section = x.section
        )
    ) OR NOT EXISTS (
        SELECT 1 FROM aspects a
        JOIN card_errata ce ON ce.card_id = a.id AND ce.card_type = 'aspect'
        JOIN errata e ON e.id = ce.errata_id
        WHERE a.set = 'SKY' AND a.set_number = '378' AND a.name = 'Hershel Greene'
            AND e.source_published_on = DATE '2026-12-02' AND e.source_section = 2
    ) THEN
        RAISE EXCEPTION 'Missing a December ruling card association';
    END IF;

    -- Audit the entire current defensive catalog, including foil printings.
    -- An additional match must be reviewed and linked, never silently skipped.
    IF EXISTS (
        SELECT 1 FROM (
            SELECT id, 'special' AS card_type FROM special_cards
            WHERE icon_defensive_shield AND card_effect ~* 'turn[[:space:]]+immediately[[:space:]]+ends'
            UNION ALL
            SELECT id, 'aspect' FROM aspects
            WHERE aspect_description ~* 'turn[[:space:]]+immediately[[:space:]]+ends'
        ) candidate
        WHERE NOT EXISTS (
            SELECT 1 FROM card_errata ce JOIN errata e ON e.id = ce.errata_id
            WHERE ce.card_id = candidate.id AND ce.card_type = candidate.card_type
                AND e.source_published_on = DATE '2026-12-02' AND e.source_section = 2
        )
    ) THEN
        RAISE EXCEPTION 'Unlinked defensive end-turn card: review December ruling 2 coverage';
    END IF;

    IF EXISTS (
        SELECT 1 FROM special_cards
        WHERE set = 'SKY' AND character_name = 'Allen The Alien' AND name = 'Near Death Experience'
            AND card_effect NOT LIKE 'Play during battle. The first time Allen is KO''d,%'
    ) THEN
        RAISE EXCEPTION 'Near Death Experience must resurrect Allen only the first time';
    END IF;
END $$;

COMMENT ON COLUMN errata.source_published_on IS
    'Official publication date; section numbering is local to each release; newer rulings take precedence';
