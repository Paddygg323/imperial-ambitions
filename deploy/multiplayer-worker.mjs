import {serveGame} from './proxy-worker.mjs';
import {multiplayerFetch} from '../server/api.mjs';
export default {fetch(request,env){
 if(new URL(request.url).pathname.startsWith('/api/multiplayer/v1/'))return multiplayerFetch(request,env);
 return serveGame(request);
}};
