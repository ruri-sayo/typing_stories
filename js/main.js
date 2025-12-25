class App {
    constructor() {
        this.scenarioMgr = window.scenarioManager;
        this.storageMgr = window.storageManager;
        this.typingEngine = new TypingEngine();

        // DOM Elements
        this.screens = document.querySelectorAll('.screen');
        this.elPlayerNameDisplay = document.getElementById('player-name-display');

        // Settings/Name Modal Elements
        this.elModalSettings = document.getElementById('modal-settings');
        this.elModalSettingsTitle = document.getElementById('modal-settings-title');
        this.elSettingRankingGroup = document.getElementById('setting-ranking-group');
        this.elBtnSettingsClose = document.getElementById('btn-settings-close');

        this.elInputPlayerName = document.getElementById('input-player-name');
        this.elContactList = document.getElementById('contact-list-container');
        this.elModalPause = document.getElementById('modal-pause');

        // Game DOM
        this.elOpponentName = document.getElementById('opponent-name');
        this.elOpponentIcon = document.getElementById('opponent-icon');
        this.elGameHP = document.getElementById('game-hp-val');
        this.elMoodBar = document.getElementById('mood-bar');
        this.elMessageArea = document.getElementById('message-area');
        this.elTimeBarInner = document.getElementById('time-bar-inner');
        this.elTargetDisplay = document.getElementById('target-display');

        // Game State
        this.currentScenario = null;
        this.currentSequenceIndex = 0;
        this.hp = 3;
        this.maxHp = 3;
        this.isPlaying = false;
        this.isPaused = false; // New
        this.inInputPhase = false; // New
        this.timerInterval = null;
        this.startTime = 0;
        this.timeLimit = 0;
        this.pauseStartTime = 0; // New: to track when pause started
        this.totalPausedTime = 0; // New: accumulate paused duration

        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;

        this.init();
    }

    init() {
        const name = this.storageMgr.getPlayerName();
        if (name) {
            this.updatePlayerNameDisplay(name);
        }

        // Global Key Listener
        document.addEventListener('keydown', (e) => this.handleKeydown(e));

        // Initial Screen is Title
        this.showScreen('screen-title');
    }

    // --- Settings / Name Modal Logic ---

    showInitialNameModal() {
        this.elModalSettingsTitle.textContent = "名前を教えてください";
        if (this.elSettingRankingGroup) this.elSettingRankingGroup.classList.add('hidden');
        if (this.elBtnSettingsClose) this.elBtnSettingsClose.classList.add('hidden');

        this.elInputPlayerName.value = '';
        this.elModalSettings.classList.remove('hidden');
    }

    openSettings() {
        // Called from UI
        this.elModalSettingsTitle.textContent = "設定";
        if (this.elSettingRankingGroup) this.elSettingRankingGroup.classList.remove('hidden');
        if (this.elBtnSettingsClose) this.elBtnSettingsClose.classList.remove('hidden');

        this.elInputPlayerName.value = this.storageMgr.getPlayerName() || '';
        this.elModalSettings.classList.remove('hidden');
    }

    saveName() {
        const name = this.elInputPlayerName.value.trim();
        if (!name) return;
        this.storageMgr.setPlayerName(name);
        this.updatePlayerNameDisplay(name);
        this.closeSettingsModal();
    }

    closeSettingsModal() {
        this.elModalSettings.classList.add('hidden');
    }

    cancelNameChange() {
        if (this.storageMgr.getPlayerName()) {
            this.closeSettingsModal();
        } else {
            alert('名前を入力してください / Please enter your name');
        }
    }

    updatePlayerNameDisplay(name) {
        this.elPlayerNameDisplay.textContent = name;
    }

    showScreen(screenId) {
        this.screens.forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    }

    // --- Routing ---

    goTitle() {
        this.stopGame();
        this.elModalPause.classList.add('hidden');
        this.showScreen('screen-title');
    }

    goRouteSelect() {
        this.showScreen('screen-route-select');
        if (!this.storageMgr.getPlayerName()) {
            this.showInitialNameModal();
        }
    }



    async selectRoute(routeId) {
        if (!this.storageMgr.getPlayerName()) {
            this.showInitialNameModal();
            return;
        }

        const data = await this.scenarioMgr.loadRoute(routeId);
        if (data.length > 0) {
            this.renderContactList(data);
            this.showScreen('screen-contact-list');
        } else {
            alert('No contacts found for this route.');
        }
    }

    // "goHome" in old context is now goRouteSelect or goTitle.
    // Kept for backward compat if needed, but renamed usage in HTML.
    goHome() {
        this.goRouteSelect();
    }

    goContactList() {
        this.stopGame();
        this.showScreen('screen-contact-list');
    }

    renderContactList(scenarios) {
        this.elContactList.innerHTML = '';
        scenarios.forEach(sc => {
            const char = sc.character;
            const stars = '★'.repeat(char.stars);

            const item = document.createElement('div');
            item.className = 'contact-item';
            item.onclick = () => this.startGame(sc.id);
            item.innerHTML = `
                <div class="contact-icon">${char.icon}</div>
                <div class="contact-info">
                    <h3>${char.name} <span class="stars">${stars}</span></h3>
                    <p>${char.description || ''}</p>
                </div>
            `;
            this.elContactList.appendChild(item);
        });
    }

    // --- Pause Logic ---
    pauseGame() {
        if (!this.isPlaying || !this.inInputPhase) return; // Only pause during active input
        this.isPaused = true;
        this.pauseStartTime = Date.now();
        this.elModalPause.classList.remove('hidden');
    }

    resumeGame() {
        if (!this.isPaused) return;
        this.isPaused = false;

        // Add duration of pause to totalPausedTime ?? 
        // No, we need to adjust startTime so that (Date.now() - startTime) reflects ACTIVE time.
        // Or simpler: add logic in timer loop.
        // Better: shift startTime forward by the pause duration.
        const pauseDuration = Date.now() - this.pauseStartTime;
        this.startTime += pauseDuration;

        this.elModalPause.classList.add('hidden');
    }

    restartScenario() {
        this.elModalPause.classList.add('hidden');
        this.stopGame();
        if (this.currentScenario) {
            this.startGame(this.currentScenario.id);
        }
    }

    // --- Game Logic ---

    startGame(scenarioId) {
        this.currentScenario = this.scenarioMgr.getScenarioById(scenarioId);
        if (!this.currentScenario) return;

        this.currentSequenceIndex = 0;
        this.maxHp = this.currentScenario.config.max_hp;
        this.hp = this.maxHp;
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;

        // Reset State
        this.isPaused = false;
        this.inInputPhase = false;

        // UI Setup
        this.elOpponentName.textContent = this.currentScenario.character.name;
        this.elOpponentIcon.textContent = this.currentScenario.character.icon;
        this.updateHPUI();
        this.elMessageArea.innerHTML = ''; // Clear chat
        this.elTargetDisplay.innerHTML = 'Connecting...';

        this.showScreen('screen-game');

        // Start Sequence
        this.isPlaying = true;
        this.nextSequence();
    }

    updateHPUI() {
        this.elGameHP.textContent = this.hp;
        const pct = (this.hp / this.maxHp) * 100;
        this.elMoodBar.style.width = pct + '%';
        if (pct < 30) this.elMoodBar.style.backgroundColor = 'red';
        else this.elMoodBar.style.backgroundColor = '#4cd964';
    }

    stopGame() {
        this.isPlaying = false;
        this.inInputPhase = false;
        this.isPaused = false;
        if (this.timerInterval) clearInterval(this.timerInterval);
    }

    nextSequence() {
        if (this.hp <= 0) {
            this.finishGame(false);
            return;
        }

        if (this.currentSequenceIndex >= this.currentScenario.sequences.length) {
            this.finishGame(true);
            return;
        }

        const seq = this.currentScenario.sequences[this.currentSequenceIndex];
        this.inInputPhase = false; // Not yet accepting input

        // 1. NPC Speaks
        setTimeout(() => {
            if (!this.isPlaying) return;
            this.addMessage(seq.npc_msg, 'npc');

            // 2. Wait for Input
            this.elTargetDisplay.style.opacity = 0;

            setTimeout(() => {
                if (!this.isPlaying) return;
                this.startInputPhase(seq);
            }, seq.npc_delay || 1000);

        }, 500);
    }

    addMessage(text, type) {
        const bubble = document.createElement('div');
        bubble.className = `message-bubble message-bubble--${type}`;
        bubble.textContent = text;
        this.elMessageArea.appendChild(bubble);
        this.elMessageArea.scrollTop = this.elMessageArea.scrollHeight;
    }

    startInputPhase(seq) {
        const kana = seq.target_kana || seq.target_text;
        this.typingEngine.setTarget(kana);

        this.updateTargetDisplay();
        this.elTargetDisplay.style.opacity = 1;

        this.timeLimit = seq.time_limit;
        this.startTime = Date.now();
        this.inInputPhase = true;

        // Timer Loop
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            if (!this.isPlaying) return;
            if (this.isPaused) return; // Do not update timer if paused

            const elapsed = Date.now() - this.startTime;
            const remaining = Math.max(0, this.timeLimit - elapsed);

            // Update Bar
            const pct = (remaining / this.timeLimit) * 100;
            this.elTimeBarInner.style.width = pct + '%';

            if (remaining <= 0) {
                this.handleTimeout();
            }
        }, 50);
    }

    updateTargetDisplay() {
        const seq = this.currentScenario.sequences[this.currentSequenceIndex];
        const displayText = seq.target_text; // Kanji mixed
        const typed = this.typingEngine.typedRomaji;
        const hint = this.typingEngine.getRemainingRomajiHint();

        this.elTargetDisplay.innerHTML = `
            <div class="target-japanese">${displayText}</div>
            <div class="target-romaji">
                <span class="romaji-typed">${typed}</span><span class="romaji-hint">${hint}</span>
            </div>
        `;
    }

    handleKeydown(e) {
        if (!this.isPlaying) return;
        if (this.isPaused) return; // Ignore input if paused
        if (!this.inInputPhase) return; // Ignore input if between sequences

        // Ignore modifiers
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.key.length !== 1) return; // Only printable chars

        const result = this.typingEngine.input(e.key);

        if (result === 'CORRECT') {
            this.combo++;
            if (this.combo > this.maxCombo) this.maxCombo = this.combo;
            this.score += 10 + Math.floor(this.combo / 10) * 5; // Simple combo bonus
            this.updateTargetDisplay();
        } else if (result === 'FINISHED') {
            this.combo++;
            this.score += 50;

            // Calculate time bonus
            const elapsed = Date.now() - this.startTime;
            const remaining = Math.max(0, this.timeLimit - elapsed);
            this.score += Math.floor(remaining / 100);

            this.updateTargetDisplay();
            this.handleSuccess(this.currentScenario.sequences[this.currentSequenceIndex].target_text);
        } else if (result === 'MISS') {
            this.combo = 0;
            this.score = Math.max(0, this.score - 5);
        }
    }

    handleSuccess(text) {
        clearInterval(this.timerInterval);
        this.inInputPhase = false;
        this.elTargetDisplay.innerHTML = '';
        this.addMessage(text, 'player');

        // NPC Reaction
        setTimeout(() => {
            const seq = this.currentScenario.sequences[this.currentSequenceIndex];
            this.addMessage(seq.reaction_success, 'npc');

            this.currentSequenceIndex++;
            setTimeout(() => this.nextSequence(), 1000);
        }, 500);
    }

    handleTimeout() {
        clearInterval(this.timerInterval);
        this.inInputPhase = false;
        this.elTargetDisplay.textContent = 'Time Up!';
        this.addMessage("...", 'player');

        // Fail Reaction
        setTimeout(() => {
            const seq = this.currentScenario.sequences[this.currentSequenceIndex];
            this.addMessage(seq.reaction_fail, 'npc');

            this.hp -= (seq.damage || 1);
            this.updateHPUI();
            this.elMessageArea.classList.add('shake');
            setTimeout(() => this.elMessageArea.classList.remove('shake'), 500);

            this.currentSequenceIndex++;
            setTimeout(() => this.nextSequence(), 1000);
        }, 500);
    }

    finishGame(isClear) {
        this.stopGame();
        this.showScreen('screen-result');

        document.querySelector('.result-content').innerHTML = `
             <div id="result-icon" class="result-icon">${isClear ? '🎉' : '💔'}</div>
             <h2 id="result-title">${isClear ? 'Stage Clear' : 'Game Over'}</h2>
             <div class="result-score">
                 <h3>Score: ${this.score}</h3>
                 <p>Max Combo: ${this.maxCombo}</p>
             </div>
             <p id="result-msg">${isClear ? 'Good Job!' : 'Don\'t give up!'}</p>
             <div class="result-actions">
                <button class="btn-primary" onclick="window.app.retryGame()">もう一度</button>
                <button class="btn-secondary" onclick="window.app.goContactList()">戻る</button>
             </div>
        `;
    }

    retryGame() {
        this.restartScenario();
    }
}

window.app = new App();
