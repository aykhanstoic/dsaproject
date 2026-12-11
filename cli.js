const readline = require('readline');
const Dispatcher = require('./dispatcher');

const dispatcher = new Dispatcher();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
});

console.log("Campus Logistics and Emergency Dispatch Engine");
console.log("Type commands (e.g., ADD_VEHICLE V1 A routine,emergency). Type EXIT to quit.");

rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (trimmed.toUpperCase() === 'EXIT') {
        rl.close();
        return;
    }

    const tokens = trimmed.split(/\s+/);
    const command = tokens[0].toUpperCase();

    try {
        switch (command) {
            case 'ADD_EDGE':
                dispatcher.addEdge(tokens[1], tokens[2], parseInt(tokens[3]));
                break;
            case 'ADD_VEHICLE':
                dispatcher.addVehicle(tokens[1], tokens[2], tokens[3].split(','));
                break;
            case 'ADD_PACKAGE':
                dispatcher.addPackage(tokens[1], tokens[2]);
                break;
            case 'ADD_ROUTINE':
                dispatcher.addRoutineRequest(tokens[1], tokens[2]);
                break;
            case 'ADD_EMERGENCY':
                dispatcher.addEmergencyRequest(tokens[1], tokens[2], parseInt(tokens[3]));
                break;
            case 'DISPATCH':
                dispatcher.dispatch();
                break;
            case 'COMPLETE':
                dispatcher.complete(tokens[1]);
                break;
            case 'CANCEL':
                dispatcher.cancel(tokens[1]);
                break;
            case 'LOG':
                dispatcher.auditLog.printAll();
                break;
            default:
                console.log(`Error: Unknown command '${command}'`);
        }
    } catch (error) {
        console.log(`Error: ${error.message}`);
        dispatcher.log(`ERROR: ${error.message}`);
    }
});