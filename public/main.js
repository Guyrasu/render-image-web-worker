
import { io } from './socket.io.esm.min.js'

class GameEngine {
    #canvas = document.getElementById('game');
    #ctx = this.#canvas.getContext('2d');
    #worker = new Worker('./Processor.js', { type: 'module' });
    #socket = io();



    constructor() {
        this.#setupWorkerListener();
    }



    #setupWorkerListener() {
        this.#worker.onmessage = ({ data }) => {
            const { processed, alias, ext } = data;
            console.log(`Rendering: ${alias} (Original format: ${ext})`);
            
            // Final render to the DOM canvas
            this.#ctx.drawImage(processed, 50, 50);
        };
    }



    loadAsset(alias) {
        // Step 1: Request permission ticket via Socket
        this.#socket.emit('request-ticket', alias, async (ticket) => {
            if (!ticket) return console.error("Access Denied");

            const { hash, token } = ticket;

            // Step 2: Fetch extensionless binary via HTTP
            const response = await fetch(`/cdn/${hash}?t=${token}`);
            const ext = response.headers.get('X-Asset-Ext');
            
            const blob = await response.blob();
            const bitmap = await createImageBitmap(blob);

            // Step 3: Offload to Worker
            this.#worker.postMessage({ bitmap, alias, ext }, [bitmap]);
        });
    }
}

const engine = new GameEngine();
// Trigger load
engine.loadAsset("PLAYER_HERO");