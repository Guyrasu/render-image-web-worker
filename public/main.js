
import { io } from './socket.io.esm.min.js'

class GameEngine {
    #canvas = document.getElementById('game');
    #ctx = this.#canvas.getContext('2d');
    #worker = new Worker('./Processor.js', { type: 'module' });
    #socket = io();



    constructor() {
        this.#worker.onmessage = ( {data} ) => {
            // The final 3x3 merged image
            this.#ctx.drawImage( data.mergedBitmap, 0, 0 )
            console.log('Tileset merged and rendered')
        }
    }



    async loadMap() {
        this.#socket.emit( 'request-tileset', async (tokens) => {
            // Fetch all 9 tiles simutaneously
            const fetchPromises = tokens.map(async (t) => {
                const res = await fetch( `/cdn/${t.hash}?t=${t.token}` )
                const blob = await res.blob()
                return createImageBitmap(blob)
            })

            const bitmaps = await Promise.all(fetchPromises)
            console.log(bitmaps)
            // Send all 9 bitmaps to the worker at once
            // Note: We include all bitmaps in the transfer list (2nd argument)
            this.#worker.postMessage( {bitmaps}, bitmaps )
        } )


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
            console.log(token)
            console.log(ticket)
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
engine.loadMap();