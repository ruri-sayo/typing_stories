class ScenarioManager {
    constructor() {
        this.currentRouteData = [];
    }

    async loadRoute(routeId) {
        let path = '';
        if (routeId === 'cognition') {
            path = 'assets/scenarios/route_cognition.json';
        } else if (routeId === 'simulation') {
            path = 'assets/scenarios/route_simulation.json';
        }

        try {
            const response = await fetch(path);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            this.currentRouteData = await response.json();
            return this.currentRouteData;
        } catch (e) {
            console.error('Failed to load scenarios', e);
            return [];
        }
    }

    getScenarioById(id) {
        return this.currentRouteData.find(s => s.id === id);
    }
}

window.scenarioManager = new ScenarioManager();
