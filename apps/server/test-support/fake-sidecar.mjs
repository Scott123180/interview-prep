// A Node stand-in for the sidecars (016 sidecars/stt, 017 /synthesize of sidecars/tts) used by the process tests: real spawn,
// same handshake and endpoints, no Python and no model. FAKE_SIDECAR picks the behaviour.
import { createServer } from 'node:http';

const mode = process.env.FAKE_SIDECAR ?? 'ok';
const emit = (event) => process.stdout.write(`${JSON.stringify(event)}\n`);
process.stdin.resume();
process.stdin.on('end', () => process.exit(0));

if (mode === 'not-installed') {
  emit({ event: 'error', kind: 'not_installed', message: 'faster-whisper is not installed.' });
  process.exit(3);
}
if (mode === 'crash-at-start') {
  process.stderr.write('Traceback: something broke\n');
  process.exit(1);
}

const transcript = { text: 'hello', duration: 1, segments: [{ start: 0, end: 1, text: 'hello' }], words: [{ start: 0, end: 1, word: 'hello' }], model: 'small', device: 'cpu' };

const server = createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    if (req.url === '/transcribe' && mode === 'crash-on-transcribe') {
      process.stderr.write('Segmentation fault\n');
      process.exit(139);
    }
    if (req.url === '/synthesize') {
      res.writeHead(200, { 'content-type': 'audio/wav' });
      return res.end(`RIFF:${req.headers['content-type']}:${Buffer.concat(chunks).toString()}`);
    }
    const body = req.url === '/health' ? { state: 'idle', model: 'small', device: null, error: null } : { ...transcript, bytes: Buffer.concat(chunks).length };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  });
});

if (mode !== 'silent') server.listen(0, '127.0.0.1', () => emit({ event: 'listening', port: server.address().port }));
