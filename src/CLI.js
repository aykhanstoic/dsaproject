const readline = require('readline');
const Dispatcher = require('./Dispatcher');

const dispatcher = new Dispatcher();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
});

console.log("Campus Logistics and Emergency Dispatch Engine");
console.log("Type commands or 'EXIT' to quit.");

rl.on('line', (line) => {
    let trimmed = line.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('#')) return;
    trimmed = trimmed.split('#')[0].trim();
    if (!trimmed) return;
    if (trimmed.toUpperCase() === 'EXIT') { rl.close(); return; }

    const tokens = trimmed.split(/\s+/);
    const command = tokens[0].toUpperCase();

    try {
        let result;
        switch (command) {
            case 'ADD_ROAD':
            case 'ROAD':
                result = dispatcher.addRoad(tokens[1], tokens[2], parseInt(tokens[3]));
                if (result !== "OK") console.log("Error: " + result);
                break;
            case 'VERTEX':
                result = dispatcher.addVertex(tokens[1]);
                if (result !== "OK") console.log("Error: " + result);
                break;
            case 'ADD_VEHICLE':
                let canR = tokens[3].includes('routine');
                let canE = tokens[3].includes('emergency');
                result = dispatcher.addVehicle(tokens[1], tokens[2], canR, canE);
                if (result !== "OK") console.log("Error: " + result);
                break;
            case 'ADD_PACKAGE':
                result = dispatcher.addPackage(tokens[1], tokens[2]);
                if (result !== "OK") console.log("Error: " + result);
                break;
            case 'ADD_ROUTINE':
                result = dispatcher.addRoutineRequest(tokens[1], tokens[2]);
                if (result !== "OK") console.log("Error: " + result);
                break;
            case 'ADD_EMERGENCY':
                result = dispatcher.addEmergencyRequest(tokens[1], tokens[2], parseInt(tokens[3]));
                if (result !== "OK") console.log("Error: " + result);
                break;
            case 'DISPATCH':
                result = dispatcher.dispatch();
                if (result !== "OK") console.log(result);
                break;
            case 'COMPLETE':
                result = dispatcher.complete(tokens[1]);
                if (result !== "OK") console.log(result);
                break;
            case 'CANCEL':
                result = dispatcher.cancel(tokens[1]);
                if (result !== "OK") console.log(result);
                break;
            case 'LOG':
                console.log("--- Audit Log ---");
                const logs = dispatcher.auditLog.toLines();
                for (let i = 0; i < logs.length; i++) console.log(logs[i]);
                break;
            default:
                console.log(`Error: Unknown command '${command}'`);
        }
    } catch (error) {
        console.log(`Error: ${error.message}`);
    }
});
