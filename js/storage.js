class StorageManager {
    constructor() {
        this.KEY_NAME = 'ts_player_name';
    }

    getPlayerName() {
        return localStorage.getItem(this.KEY_NAME);
    }

    setPlayerName(name) {
        localStorage.setItem(this.KEY_NAME, name);
    }

    // Future: Save progress per character
}

window.storageManager = new StorageManager();
