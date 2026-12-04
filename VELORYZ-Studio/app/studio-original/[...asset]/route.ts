import {serveOriginalSource} from '../../../lib/original-source-relay';
export async function GET(request:Request){return serveOriginalSource(request)}
