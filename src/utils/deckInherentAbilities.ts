export function baseCharacterName(name: string): string {
    return name.split(' (')[0].trim().toLowerCase();
}

export function teamHasCharacterNamed(characterNames: string[], expectedName: string): boolean {
    const normalizedExpected = expectedName.toLowerCase();
    return characterNames.some(name => baseCharacterName(name) === normalizedExpected);
}

/** Negan's attack-only Combat 8 applies to Combat Power, Basic Universe, and Teamwork. */
export function hasNeganCombatAttackAllowance(name: string, type: string, value: number): boolean {
    return type === 'Combat' && value > 0 && value <= 8 && baseCharacterName(name) === 'negan';
}

/** Cecil can block for himself or a teammate with any Ally, even when he is alone. */
export function hasCecilAllyDefenseAllowance(characterNames: string[]): boolean {
    return teamHasCharacterNamed(characterNames, 'Cecil And The G.D.A.');
}

/** Power-card permissions that leave the character's grid unchanged. */
export function hasInherentPowerCardAllowance(
    name: string,
    startingCharacterNames: string[],
    powerType: string,
    value: number
): boolean {
    if (powerType !== 'Intelligence') return hasNeganCombatAttackAllowance(name, powerType, value);

    switch (baseCharacterName(name)) {
        case 'time traveler':
            // Time Traveler may use these two levels defensively.
            return value === 7 || value === 8;
        case 'alpha and the whisperers':
            return (value === 6 || value === 7) && teamHasCharacterNamed(startingCharacterNames, 'Walkers: Herd');
        default:
            return false;
    }
}
