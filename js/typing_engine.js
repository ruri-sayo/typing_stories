/**
 * TypingEngine.js
 * Handles flexible Japanese Romanization typing logic.
 */

const ROMA_TABLE = {
    'あ': ['a'], 'い': ['i', 'yi'], 'う': ['u', 'wu', 'whu'], 'え': ['e'], 'お': ['o'],
    'か': ['ka', 'ca'], 'き': ['ki'], 'く': ['ku', 'cu', 'qu'], 'け': ['ke'], 'こ': ['ko', 'co'],
    'さ': ['sa'], 'し': ['si', 'shi', 'ci'], 'す': ['su'], 'せ': ['se', 'ce'], 'そ': ['so'],
    'た': ['ta'], 'ち': ['ti', 'chi'], 'つ': ['tu', 'tsu'], 'て': ['te'], 'と': ['to'],
    'な': ['na'], 'に': ['ni'], 'ぬ': ['nu'], 'ね': ['ne'], 'の': ['no'],
    'は': ['ha'], 'ひ': ['hi'], 'ふ': ['hu', 'fu'], 'へ': ['he'], 'ほ': ['ho'],
    'ま': ['ma'], 'み': ['mi'], 'む': ['mu'], 'め': ['me'], 'も': ['mo'],
    'や': ['ya'], 'ゆ': ['yu'], 'よ': ['yo'],
    'ら': ['ra'], 'り': ['ri'], 'る': ['ru'], 'れ': ['re'], 'ろ': ['ro'],
    'わ': ['wa'], 'を': ['wo'], 'ん': ['n', 'nn', "n'"],
    'が': ['ga'], 'ぎ': ['gi'], 'ぐ': ['gu'], 'げ': ['ge'], 'ご': ['go'],
    'ざ': ['za'], 'じ': ['zi', 'ji'], 'ず': ['zu'], 'ぜ': ['ze'], 'ぞ': ['zo'],
    'だ': ['da'], 'ぢ': ['di'], 'づ': ['du'], 'で': ['de'], 'ど': ['do'],
    'ば': ['ba'], 'び': ['bi'], 'ぶ': ['bu'], 'べ': ['be'], 'ぼ': ['bo'],
    'ぱ': ['pa'], 'ぴ': ['pi'], 'ぷ': ['pu'], 'ぺ': ['pe'], 'ぽ': ['po'],

    // Small kana
    'ぁ': ['la', 'xa'], 'ぃ': ['li', 'xi'], 'ぅ': ['lu', 'xu'], 'ぇ': ['le', 'xe'], 'ぉ': ['lo', 'xo'],
    'ゃ': ['lya', 'xya'], 'ゅ': ['lyu', 'xyu'], 'ょ': ['lyo', 'xyo'],
    'っ': ['ltu', 'xtu'], // Special case handling for double consonants later

    // Combined sounds
    'きゃ': ['kya'], 'きゅ': ['kyu'], 'きょ': ['kyo'],
    'しゃ': ['sya', 'sha'], 'しゅ': ['syu', 'shu'], 'しょ': ['syo', 'sho'],
    'ちゃ': ['tya', 'cha'], 'ちゅ': ['tyu', 'chu'], 'ちょ': ['tyo', 'cho'],
    'にゃ': ['nya'], 'にゅ': ['nyu'], 'にょ': ['nyo'],
    'ひゃ': ['hya'], 'ひゅ': ['hyu'], 'ひょ': ['hyo'],
    'みゃ': ['mya'], 'みゅ': ['myu'], 'みょ': ['myo'],
    'りゃ': ['rya'], 'りゅ': ['ryu'], 'りょ': ['ryo'],
    'ぎゃ': ['gya'], 'ぎゅ': ['gyu'], 'ぎょ': ['gyo'],
    'じゃ': ['ja', 'zya', 'jya'], 'じゅ': ['ju', 'zyu', 'jyu'], 'じょ': ['jo', 'zyo', 'jyo'],
    'びゃ': ['bya'], 'びゅ': ['byu'], 'びょ': ['byo'],
    'ぴゃ': ['pya'], 'ぴゅ': ['pyu'], 'ぴょ': ['pyo'],
    'ふぁ': ['fa'], 'ふぃ': ['fi'], 'ふぇ': ['fe'], 'ふぉ': ['fo'],
    'ゔ': ['vu'],
    'ー': ['-']
};

class TypingEngine {
    constructor() {
        this.reset();
    }

    reset() {
        this.targetKana = '';
        this.currentIndex = 0; // Index in targetKana
        this.pendingNodes = []; // List of possible next romaji sequences
        // Structure of a node: { remaining: "omaji", typed: "r" } to track what was typed for display

        // For display
        this.typedRomaji = ''; // Full string of what user typed successfully
        this.displayTargetRomaji = ''; // A canonical romaji representation for display
    }

    setTarget(kanaText) {
        this.reset();
        this.targetKana = kanaText;

        // Initialize pending nodes with the first character(s)
        this.updatePendingNodes();

        // Generate a simple default romaji string for display (just picked first options)
        this.displayTargetRomaji = this.generateCanonicalRomaji(kanaText);
    }

    generateCanonicalRomaji(text) {
        let result = '';
        for (let i = 0; i < text.length; i++) {
            // Simple lookahead for small tsu and compound sounds could go here
            const char = text[i];
            const next = text[i + 1];

            // Check compound
            if (next && ROMA_TABLE[char + next]) {
                result += ROMA_TABLE[char + next][0];
                i++;
                continue;
            }

            // Check small tsu
            if (char === 'っ' && next) {
                const nextRomaji = this.generateCanonicalRomaji(next);
                if (nextRomaji) {
                    result += nextRomaji[0]; // Take first char of next consonant
                    continue;
                }
            }

            if (ROMA_TABLE[char]) {
                result += ROMA_TABLE[char][0];
            } else {
                result += char;
            }
        }
        return result;
    }

    updatePendingNodes() {
        // If we are starting a new character, populate pendingNodes from ROMA_TABLE
        if (this.pendingNodes.length === 0) {
            if (this.currentIndex >= this.targetKana.length) return;

            // Try to match longest key first (for compounds like 'kya')
            let found = false;

            // Check 2 chars (compound)
            if (this.currentIndex + 1 < this.targetKana.length) {
                const twoChars = this.targetKana.substring(this.currentIndex, this.currentIndex + 2);
                if (ROMA_TABLE[twoChars]) {
                    this.pendingNodes = ROMA_TABLE[twoChars].map(r => ({ remaining: r, charLength: 2 }));
                    found = true;
                }
            }

            const oneChar = this.targetKana[this.currentIndex];

            // Special case: 'っ' (small tsu) behaves as a double consonant for the NEXT char
            if (oneChar === 'っ') {
                if (this.currentIndex + 1 < this.targetKana.length) {
                    const nextChar = this.targetKana[this.currentIndex + 1];

                    // Add standard mappings (ltu, xtu)
                    if (ROMA_TABLE[oneChar]) {
                        ROMA_TABLE[oneChar].forEach(r => {
                            this.pendingNodes.push({ remaining: r, charLength: 1 });
                        });
                    }

                    // Add doubling mapping
                    let nextPatterns = [];
                    // Check 2 char compound for next
                    if (this.currentIndex + 2 < this.targetKana.length) {
                        const nextTwo = this.targetKana.substring(this.currentIndex + 1, this.currentIndex + 3);
                        if (ROMA_TABLE[nextTwo]) {
                            nextPatterns = nextPatterns.concat(ROMA_TABLE[nextTwo].map(s => ({ str: s, len: 2 })));
                        }
                    }
                    if (ROMA_TABLE[nextChar]) {
                        nextPatterns = nextPatterns.concat(ROMA_TABLE[nextChar].map(s => ({ str: s, len: 1 })));
                    }

                    nextPatterns.forEach(p => {
                        const firstLat = p.str[0];
                        // Only if it is a consonant (roughly)
                        if (!['a', 'i', 'u', 'e', 'o', 'n'].includes(firstLat)) {
                            this.pendingNodes.push({ remaining: firstLat, charLength: 1, isSokuon: true });
                        }
                    });
                } else {
                    // End of string sokuon, only xtu/ltu
                    if (ROMA_TABLE[oneChar]) {
                        this.pendingNodes = ROMA_TABLE[oneChar].map(r => ({ remaining: r, charLength: 1 }));
                    }
                }
            } else if (!found) {
                if (ROMA_TABLE[oneChar]) {
                    this.pendingNodes = ROMA_TABLE[oneChar].map(r => ({ remaining: r, charLength: 1 }));

                    // Also check if we matched a compound but want to allow single char typing
                    // (e.g. typing 'k' 'i' 'y' 'a' for 'kya' instead of 'kya')
                    // Not strictly necessary for MVP flexible typing but good to have.
                } else {
                    // symbols?
                    this.pendingNodes.push({ remaining: oneChar, charLength: 1 });
                }
            } else {
                // Compound found. Also add single char option.
                if (ROMA_TABLE[oneChar]) {
                    ROMA_TABLE[oneChar].forEach(r => {
                        this.pendingNodes.push({ remaining: r, charLength: 1 });
                    });
                }
            }
        }
    }

    input(key) {
        key = key.toLowerCase();

        // Filter pendingNodes that match the key
        const nextNodes = [];
        let matched = false;

        for (const node of this.pendingNodes) {
            if (node.remaining.startsWith(key)) {
                matched = true;
                const newRemaining = node.remaining.substring(1);

                if (newRemaining.length === 0) {
                    if (node.isSokuon) {
                        // Sokuon consumed by typing the doubling consonant
                        // The user logic is: we typed 'k' for 'っ'. 
                        // But for 'kka', we actually typed the first 'k' of 'ka' conceptually?
                        // No, typically sokuon consumes 1 char input.
                        this.currentIndex += node.charLength;
                        this.pendingNodes = [];
                        this.updatePendingNodes();
                    } else {
                        this.currentIndex += node.charLength;
                        this.pendingNodes = []; // Clear current
                        this.updatePendingNodes(); // Load next
                    }
                } else {
                    // Still incomplete romaji
                    nextNodes.push({ ...node, remaining: newRemaining });
                }
            }
        }

        if (matched) {
            if (nextNodes.length > 0) {
                // In middle of romaji
                this.pendingNodes = nextNodes;
            }
            this.typedRomaji += key;

            // Check if full text is done
            if (this.currentIndex >= this.targetKana.length && this.pendingNodes.length === 0) {
                return 'FINISHED';
            }
            return 'CORRECT';
        } else {
            return 'MISS';
        }
    }

    // For display: Get the rest of the hinted romaji based on the *first* valid pending node
    getRemainingRomajiHint() {
        if (this.currentIndex >= this.targetKana.length && this.pendingNodes.length === 0) return '';

        if (this.pendingNodes.length > 0) {
            // Just show the first path as a hint
            const node = this.pendingNodes[0];
            let hint = node.remaining;

            // We also need the REST of the string
            // This is expensive to calc every keypress but ok for MVP
            const remainingKana = this.targetKana.substring(this.currentIndex + node.charLength);
            hint += this.generateCanonicalRomaji(remainingKana);
            return hint;
        }
        return '';
    }
}
